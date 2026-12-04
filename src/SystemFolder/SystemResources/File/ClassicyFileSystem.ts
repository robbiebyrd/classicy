import {
	type ClassicyFileSystemJournalEntry,
	type ClassicyFileSystemSnapshot,
	flushAllClassicyFileSystemPending,
	flushClassicyFileSystemPendingForStorageKey,
	getClassicyFileSystemAdapters,
	getClassicyFileSystemSnapshotDebounceMs,
	invokeClassicyFileSystemAdapterHook,
	registerClassicyFileSystemPendingFlush,
	settleClassicyFileSystemAdapterHooks,
	unregisterClassicyFileSystemPendingFlush,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemAdapter";
import { classicyFileSystemNow } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemClock.internal";
import { classicyCoreIcon } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemCoreIcon.internal";
import {
	type ClassicyFileSystemEntry,
	ClassicyFileSystemEntryFileType,
	type ClassicyFileSystemEntryMetadata,
	type ClassicyFileSystemTree,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { copyClassicyFileSystemSeed } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemSeedCopy.internal";
import {
	applyClassicyFileSystemSeedMigrations,
	type ClassicyFileSystemSeedMigration,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemSeedMigrations";
import { isValidFileSystemEntry } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemValidation";
import { DefaultFSContent } from "@/SystemFolder/SystemResources/File/DefaultClassicyFileSystem";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import {
	getClassicySessionStatus,
	isClassicySessionWritable,
	onClassicySessionHandoff,
	onClassicySessionOwned,
	onClassicySessionReleasing,
} from "@/SystemFolder/SystemResources/Session/ClassicySessionLock";
import { decompressFromBase64 } from "@/SystemFolder/SystemResources/Utils/base64Compression";
import { classicySha256Hex } from "@/SystemFolder/SystemResources/Utils/ClassicySyncAdapterHook.internal";
import { deepMergeReplacingArrays } from "@/SystemFolder/SystemResources/Utils/deepMerge";

// filterByType's default allow-list: every ClassicyFileSystemEntryFileType
// except Drive, derived from the enum so a newly added type is included
// automatically — no per-type hand-listing to forget (see 5762949a, which
// fixed exactly that failure mode for Shortcut). Drive stays excluded
// deliberately: drives live at the filesystem root and are surfaced as
// desktop icons through a dedicated call (Finder.tsx, ClassicyDriveSetupUtils.ts
// both pass byType: "drive"/ClassicyFileSystemEntryFileType.Drive explicitly),
// not as rows inside a folder listing. Do not "fix" this by adding Drive back.
// Object.values() is safe here only because ClassicyFileSystemEntryFileType is
// a string enum — Object.values on a numeric enum also returns the
// reverse-mapped member names, which would silently double the list.
// Frozen because every default call shares this one array instance (not a
// fresh literal per call); nothing mutates it today, but an unfrozen shared
// array is one stray `byType.push(...)` away from poisoning every default
// listing process-wide.
const DEFAULT_FILTER_BY_TYPES: string[] = Object.freeze(
	Object.values(ClassicyFileSystemEntryFileType).filter(
		(type) => type !== ClassicyFileSystemEntryFileType.Drive,
	),
) as string[];

const SUMMABLE_FILE_TYPES = new Set<string>([
	ClassicyFileSystemEntryFileType.File,
	ClassicyFileSystemEntryFileType.TextFile,
	ClassicyFileSystemEntryFileType.Markdown,
	ClassicyFileSystemEntryFileType.Pdf,
	ClassicyFileSystemEntryFileType.Stack,
]);

// Path segments that, if traversed as an object key, can reach or rewrite
// Object.prototype (prototype pollution). pathArray() is the single
// chokepoint that rejects them — every path-consuming method (resolve,
// writeFile, mkDir) routes through it, so none of them need their own copy
// of this check.
const FORBIDDEN_PATH_SEGMENTS = new Set([
	"__proto__",
	"constructor",
	"prototype",
]);

export type ClassicyPathOrFileSystemEntry = string | ClassicyFileSystemEntry;

/**
 * A name folded for comparison: names that differ only by case are the same
 * name, as on HFS (Mac OS 8, System 7) and FAT (Windows 95/98), which both
 * kept the name as typed.
 */
const foldClassicyFileSystemName = (name: string): string => name.toLowerCase();

/**
 * The key `name` is stored under in `parent`, a folder (or drive, or the
 * root) of a `ClassicyFileSystem` tree: `name` itself when the folder holds
 * it, else the first entry, in the folder's order, whose name differs from
 * it only by case, else undefined. The exact spelling always wins, so a tree
 * saved before names were compared without case, which may hold case-only
 * twins ("Plan.txt" beside "plan.txt"), keeps every entry reachable by its
 * own name. Metadata keys (a leading `_`) and non-entry values match only
 * exactly.
 */
export const classicyFileSystemEntryKey = (
	parent: unknown,
	name: string,
): string | undefined => {
	if (parent === null || parent === undefined) return undefined;
	if (Object.hasOwn(parent as object, name)) return name;
	if (typeof parent !== "object" || name.startsWith("_")) return undefined;
	const folded = foldClassicyFileSystemName(name);
	for (const [key, value] of Object.entries(parent)) {
		if (key.startsWith("_") || value === null || typeof value !== "object") {
			continue;
		}
		if (foldClassicyFileSystemName(key) === folded) return key;
	}
	return undefined;
};

/** Why `ClassicyFileSystem.move` refused a move (see its documentation). */
export type ClassicyFileSystemMoveRefusal =
	| "missing"
	| "not-a-folder"
	| "same-folder"
	| "into-itself"
	| "locked"
	| "exists";

/** The outcome of `ClassicyFileSystem.move`: the entry's new path, or why not. */
export type ClassicyFileSystemMoveResult =
	| { ok: true; path: string }
	| { ok: false; reason: ClassicyFileSystemMoveRefusal };

/** Why `ClassicyFileSystem.copy` refused a copy (see its documentation). */
export type ClassicyFileSystemCopyRefusal =
	| "missing"
	| "not-a-folder"
	| "into-itself"
	| "locked"
	| "exists";

/** The outcome of `ClassicyFileSystem.copy`: the copy's path, or why not. */
export type ClassicyFileSystemCopyResult =
	| { ok: true; path: string }
	| { ok: false; reason: ClassicyFileSystemCopyRefusal };

/**
 * Metadata a copy never takes from its original
 * (`ClassicyFileSystem.copy`): the Trash's markers (a copy is no trashed
 * item) and a seeded placeholder's mark (a copy is a user's file, which no
 * derived app's entry gives way to).
 */
export const CLASSICY_COPY_DROPPED_METADATA: readonly string[] = Object.freeze([
	"_trashed",
	"_trashedFrom",
	"_trashedName",
	"_trashedLocation",
	"_placeholder",
]);

/**
 * The name a copy of `name` takes among `taken` (a folder's names): `name`
 * itself when it is free, else Windows 95's "Copy of <name>", then "Copy
 * (2) of <name>", "Copy (3) of <name>"… (shell32.dll's "Copy () of "
 * template; WIG Ch.10 "System Naming Conventions", p.210, wrote "Copy 2 of
 * Sample"), the first that is free, names compared without case.
 */
export const classicyFirstFreeCopyName = (
	taken: Iterable<string>,
	name: string,
): string => {
	const folded = new Set<string>();
	for (const key of taken) folded.add(foldClassicyFileSystemName(key));
	if (!folded.has(foldClassicyFileSystemName(name))) return name;
	for (let n = 1; ; n++) {
		const candidate = n === 1 ? `Copy of ${name}` : `Copy (${n}) of ${name}`;
		if (!folded.has(foldClassicyFileSystemName(candidate))) return candidate;
	}
};

/**
 * A deep copy of a metadata value, or the value itself where
 * `structuredClone` refuses it (a `_badge`'s React element, which nothing
 * edits in place).
 */
const cloneValue = (value: unknown): unknown => {
	try {
		return structuredClone(value);
	} catch {
		return value;
	}
};

/**
 * A copy of `entry` for `ClassicyFileSystem.copy`: every entry in it (the
 * entry and each one inside, all the way down) a new object stamped with
 * `createdOn`, the entries a derived overlay generated (`_derived`) left
 * out, as they are the overlay's, not the folder's, and the entry itself
 * without `CLASSICY_COPY_DROPPED_METADATA`. A value that is no entry (a
 * string, a number, a metadata array or object) is copied as it is, an
 * object or array deeply, so the copy shares nothing it could be edited
 * through.
 */
const copyClassicyFileSystemEntry = (
	entry: ClassicyFileSystemEntry,
	createdOn: string,
	root: boolean,
): ClassicyFileSystemEntry => {
	const copy: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(entry)) {
		// A stored tree is parsed JSON, which can hold an own "__proto__" key;
		// writing it onto the copy would set the copy's prototype.
		if (key === "__proto__" || key === "constructor" || key === "prototype")
			continue;
		if (root && CLASSICY_COPY_DROPPED_METADATA.includes(key)) continue;
		if (
			!key.startsWith("_") &&
			value !== null &&
			typeof value === "object" &&
			!Array.isArray(value)
		) {
			if ((value as ClassicyFileSystemEntry)._derived === true) continue;
			copy[key] = copyClassicyFileSystemEntry(
				value as ClassicyFileSystemEntry,
				createdOn,
				false,
			);
			continue;
		}
		copy[key] =
			value !== null && typeof value === "object" ? cloneValue(value) : value;
	}
	copy._createdOn = createdOn;
	return copy as ClassicyFileSystemEntry;
};

/**
 * One live tree per storage key, shared by every `ClassicyFileSystem` built for
 * that key — so a change made through one (a Finder drag, a Save dialog's New
 * Folder) is at once visible through all of them, and subscribers hear of it.
 * `version` counts journaled mutations; `epoch` is the reload token the tree
 * was last read from localStorage under (see the constructor).
 */
type ClassicyFileSystemSharedTree = {
	tree: ClassicyFileSystemEntry;
	version: number;
	epoch?: number;
};

const sharedTrees = new Map<string, ClassicyFileSystemSharedTree>();
const treeListeners = new Map<string, Set<() => void>>();

// One tab writes the file system at a time (ClassicySessionLock). A write
// made while this tab may not (the lock's answer pending, or another tab
// holding it) waits here, the latest per key, and runs once this tab has
// the session; pending flushes run before it hands the session over.
const writesAwaitingSession = new Map<string, () => void>();
// Journal entries made while the lock's answer is pending, delivered to the
// adapters (`onChange`) once this tab has the session; a tab another holds
// delivers none.
const journalAwaitingSession: (() => void)[] = [];
onClassicySessionOwned(() => {
	for (const deliver of journalAwaitingSession.splice(0)) deliver();
	const writes = [...writesAwaitingSession.values()];
	writesAwaitingSession.clear();
	for (const write of writes) write();
});
onClassicySessionReleasing(flushAllClassicyFileSystemPending);
onClassicySessionHandoff(settleClassicyFileSystemAdapterHooks);

/**
 * Be told whenever the tree stored under `storageKey` changes (every journaled
 * mutation: write, mkdir, rmdir, meta, move, copy, load). Returns an unsubscribe
 * function. Shaped for `useSyncExternalStore`, with
 * `getClassicyFileSystemVersion` as the snapshot.
 */
export function subscribeClassicyFileSystem(
	storageKey: string,
	listener: () => void,
): () => void {
	let listeners = treeListeners.get(storageKey);
	if (!listeners) {
		listeners = new Set();
		treeListeners.set(storageKey, listeners);
	}
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

/** The number of mutations the tree under `storageKey` has seen (0 if none yet). */
export function getClassicyFileSystemVersion(storageKey: string): number {
	return sharedTrees.get(storageKey)?.version ?? 0;
}

/**
 * The entry at `path` in the live tree for `storageKey`, read without
 * building a `ClassicyFileSystem` (so without touching localStorage): for
 * reducers, which may ask whether a path names something but hold no file
 * system. Undefined when nothing is there, when no file system for that key
 * exists yet, or for a path with a forbidden segment (as `resolve`).
 */
export function peekClassicyFileSystemEntry(
	path: string,
	storageKey: string = "classicyStorage",
	separator: string = ":",
): ClassicyFileSystemEntry | undefined {
	const shared = sharedTrees.get(storageKey);
	if (!shared || typeof path !== "string") return undefined;
	const segments = path.split(separator).filter((v) => v !== "");
	if (
		segments.length === 0 ||
		segments.some((segment) => FORBIDDEN_PATH_SEGMENTS.has(segment))
	) {
		return undefined;
	}
	let entry: ClassicyFileSystemEntry | undefined = shared.tree;
	for (const segment of segments) {
		if (!entry || !Object.hasOwn(entry, segment)) return undefined;
		entry = entry[segment] as ClassicyFileSystemEntry | undefined;
	}
	return entry && typeof entry === "object" ? entry : undefined;
}

/**
 * Forget every shared tree, so the next `ClassicyFileSystem` reads its
 * storage afresh. For tests, which reset localStorage between cases.
 */
export function resetClassicyFileSystemSharedTrees(): void {
	sharedTrees.clear();
}

/**
 * A `ClassicyFileSystem` on the live tree already shared under
 * `storageKey` (the default key, Finder's, when omitted), or undefined while
 * no instance has read one: a store-free reader for code outside a
 * component, such as a reducer (Finder's open of a file shortcut resolves
 * its `_targetPath` here). It never seeds, reloads or persists a tree.
 */
export function getClassicySharedFileSystem(
	storageKey = "classicyStorage",
	separator = ":",
): ClassicyFileSystem | undefined {
	if (!sharedTrees.has(storageKey)) return undefined;
	// An instance for a key whose tree is shared, given no epoch, attaches
	// to that tree, reading only its journal's sequence number (see the
	// constructor).
	return new ClassicyFileSystem(storageKey, undefined, separator);
}

/**
 * `JSON.stringify` replacer for the persisted tree: drops every entry a
 * derived overlay generated (`_derived: true`). A metadata key's own value
 * is always kept, but `JSON.stringify` still runs the replacer on what is
 * nested inside it, so a value tagged `_derived: true` under a non-`_` key
 * there is dropped too (an object property omitted, an array element written
 * as `null`). No metadata field holds such values today (`_data` is a
 * string).
 */
const omitDerivedEntries = (key: string, value: unknown): unknown =>
	key !== "" &&
	!key.startsWith("_") &&
	typeof value === "object" &&
	value !== null &&
	(value as ClassicyFileSystemEntry)._derived === true
		? undefined
		: value;

export class ClassicyFileSystem {
	storageKey: string;
	separator: string;
	private seq: number = 0;
	private flushTimer: ReturnType<typeof setTimeout> | null = null;
	private shared!: ClassicyFileSystemSharedTree;

	/** The live tree — shared with every instance for this storage key. */
	get fs(): ClassicyFileSystemEntry {
		return this.shared.tree;
	}

	set fs(tree: ClassicyFileSystemEntry) {
		this.shared.tree = tree;
	}

	/**
	 * The first instance for a storage key reads the tree from localStorage (or
	 * seeds it from a deep copy of `defaultFS`, which is never changed); later
	 * ones attach to that same live tree and
	 * ignore `defaultFS`. `epoch` forces a fresh read when it differs from the
	 * one the tree was read under — `useClassicyFileSystem` passes the store's
	 * `fsVersion`, bumped after the tree is replaced behind the instances' backs
	 * (adapter reconcile, Drive Setup's Initialize). Omit it to just attach.
	 */
	constructor(
		storageKey: string = "classicyStorage",
		// biome-ignore lint/suspicious/noExplicitAny: DefaultFSContent doesn't conform to ClassicyFileSystemEntry at root level
		defaultFS: any = DefaultFSContent,
		separator: string = ":",
		// One-time, idempotent corrections for stale content already persisted
		// in a returning visitor's localStorage tree — see
		// ClassicyFileSystemSeedMigrations.ts. Applied unconditionally below
		// (not just when loaded from storage): every op is a guarded no-op once
		// it no longer applies, so running it against an already-current tree
		// is harmless.
		seedMigrations: ClassicyFileSystemSeedMigration[] = [],
		epoch?: number,
	) {
		this.storageKey = storageKey;
		this.separator = separator;
		try {
			const storedSeq = Number(localStorage.getItem(`${this.storageKey}:seq`));
			if (Number.isFinite(storedSeq) && storedSeq > 0) {
				this.seq = storedSeq;
			}
		} catch {
			// non-browser environment — seq stays in-memory
		}

		const existing = sharedTrees.get(storageKey);
		if (existing && (epoch === undefined || existing.epoch === epoch)) {
			this.shared = existing;
			return;
		}

		// Drain any predecessor instance's pending debounced flush so we never
		// seed from a localStorage snapshot that is about to be overwritten.
		flushClassicyFileSystemPendingForStorageKey(storageKey);

		// A reload replaces the tree in place, so instances already holding this
		// record see the reloaded tree too.
		const stored = this.readStoredTree();
		const tree = stored ?? copyClassicyFileSystemSeed(defaultFS);
		this.shared = existing ?? { tree, version: 0 };
		this.shared.epoch = epoch;
		sharedTrees.set(storageKey, this.shared);
		this.fs = tree;

		// Run-once migrations (those with an `id`): a fresh seed is already
		// current, so it records them without running them.
		const applied = this.readAppliedSeedMigrations();
		const appliedBefore = applied.size;
		if (!stored) {
			for (const migration of seedMigrations) {
				if (migration.id !== undefined) applied.add(migration.id);
			}
		}
		applyClassicyFileSystemSeedMigrations(
			this.fs,
			seedMigrations,
			separator,
			applied,
		);
		if (applied.size !== appliedBefore) {
			this.writeAppliedSeedMigrations(applied);
		}
		this.persist();
	}

	/** Ids of the run-once seed migrations already applied under this key. */
	private readAppliedSeedMigrations(): Set<string> {
		try {
			const parsed: unknown = JSON.parse(
				localStorage.getItem(`${this.storageKey}:seedMigrations`) ?? "[]",
			);
			return new Set(
				Array.isArray(parsed)
					? parsed.filter((id): id is string => typeof id === "string")
					: [],
			);
		} catch {
			// no localStorage, or an unreadable value: nothing recorded
			return new Set();
		}
	}

	private writeAppliedSeedMigrations(applied: Set<string>): void {
		if (!isClassicySessionWritable()) {
			writesAwaitingSession.set(`${this.storageKey}:seedMigrations`, () =>
				this.writeAppliedSeedMigrations(applied),
			);
			return;
		}
		try {
			localStorage.setItem(
				`${this.storageKey}:seedMigrations`,
				JSON.stringify([...applied]),
			);
		} catch {
			// non-browser environment, or storage full: ids stay unrecorded
		}
	}

	/**
	 * The tree stored under this storage key, or undefined when there is none
	 * (or no window) or it cannot be used, in which case the defaults seed it.
	 */
	private readStoredTree(): ClassicyFileSystemEntry | undefined {
		if (typeof window === "undefined") return undefined;
		const retrieved = localStorage.getItem(this.storageKey);
		if (!retrieved) return undefined;
		try {
			const parsed = JSON.parse(retrieved);
			if (isValidFileSystemEntry(parsed)) return parsed;
			classicyLog(
				"warn",
				"ClassicyFileSystem",
				"localStorage data failed validation, using defaults",
			);
		} catch (e) {
			classicyLog(
				"error",
				"ClassicyFileSystem",
				"Failed to parse localStorage data, using defaults:",
				e,
			);
		}
		return undefined;
	}

	load(data: string) {
		try {
			const parsed = JSON.parse(data) as ClassicyFileSystemEntry;
			this.fs = parsed;
			this.notifyMutation("load", "");
		} catch (error) {
			classicyLog(
				"error",
				"ClassicyFileSystem",
				"Failed to parse data in load()",
				error,
			);
			throw error;
		}
	}

	/**
	 * The tree as it is persisted: serialized without the entries a derived
	 * overlay generated (`_derived`, at any depth), which are rebuilt on every
	 * load (K-R5). So nothing an Appearance Package shows reaches localStorage
	 * or an adapter, and switching packages never changes a snapshot's bytes or
	 * hash. Loading a snapshot back drops the overlay until it is rebuilt.
	 */
	snapshot(): string {
		return JSON.stringify(this.fs, omitDerivedEntries, 2);
	}

	/** Centralized localStorage persistence — the only place the tree is written. */
	persist(): boolean {
		if (!isClassicySessionWritable()) {
			// Written (and handed to the adapters) once this tab has the session.
			writesAwaitingSession.set(this.storageKey, () => this.flushNow());
			return false;
		}
		try {
			localStorage.setItem(this.storageKey, this.snapshot());
			return true;
		} catch (error) {
			classicyLog(
				"error",
				"ClassicyFileSystem",
				"Failed to persist filesystem to localStorage.",
				error,
			);
			return false;
		}
	}

	private nextSeq(): number {
		let stored = 0;
		try {
			const parsed = Number(localStorage.getItem(`${this.storageKey}:seq`));
			if (Number.isFinite(parsed) && parsed > 0) {
				stored = parsed;
			}
		} catch {
			// non-browser environment — seq stays in-memory
		}
		this.seq = Math.max(this.seq, stored) + 1;
		this.writeSeq();
		return this.seq;
	}

	private writeSeq(): void {
		// Written once this tab has the session, so a reload never reuses a
		// count the tree already carries.
		if (!isClassicySessionWritable()) {
			writesAwaitingSession.set(`${this.storageKey}:seq`, () =>
				this.writeSeq(),
			);
			return;
		}
		try {
			localStorage.setItem(`${this.storageKey}:seq`, String(this.seq));
		} catch {
			// non-browser environment — seq stays in-memory
		}
	}

	/**
	 * Journal a mutation: sequence it, deliver to onChange adapters immediately.
	 * Every mutating method funnels through here — the sync choke point.
	 */
	private notifyMutation(
		op: ClassicyFileSystemJournalEntry["op"],
		path: string,
		extra: Pick<
			ClassicyFileSystemJournalEntry,
			"data" | "metadata" | "to" | "unsetMetadata"
		> = {},
	) {
		const entry: ClassicyFileSystemJournalEntry = {
			seq: this.nextSeq(),
			op,
			path,
			timestamp: new Date().toISOString(),
			...extra,
		};
		const deliver = () => {
			for (const adapter of getClassicyFileSystemAdapters()) {
				// Journal delivery is fire-and-forget by design; the hook swallows its
				// own failures, so there is never a rejection to handle here.
				void invokeClassicyFileSystemAdapterHook(adapter, "onChange", entry);
			}
		};
		// Only the tab holding the desktop reports to the adapters; while the
		// lock's answer is pending the entry waits for it.
		if (isClassicySessionWritable()) deliver();
		else if (getClassicySessionStatus() === "pending")
			journalAwaitingSession.push(deliver);
		this.scheduleFlush();
		// Every view of this tree re-reads it (useClassicyFileSystem subscribes).
		this.shared.version += 1;
		for (const listener of treeListeners.get(this.storageKey) ?? []) {
			listener();
		}
	}

	/**
	 * Patch an entry's metadata through the journaled mutation path. A key
	 * given `undefined` is removed from the entry and journaled by name in
	 * `unsetMetadata` (an `undefined` patch value would vanish when an
	 * adapter JSON-serializes the entry), as `move` journals its removals.
	 * Returns false (journaling nothing) when the path does not resolve.
	 */
	setMetadata(
		path: string,
		patch: Partial<ClassicyFileSystemEntryMetadata>,
	): boolean {
		const entry = this.resolve(path);
		if (!entry) return false;
		const metadata: Partial<ClassicyFileSystemEntryMetadata> = {};
		const unsetMetadata: string[] = [];
		for (const [key, value] of Object.entries(patch)) {
			if (value === undefined) {
				delete entry[key];
				unsetMetadata.push(key);
			} else {
				entry[key] = value;
				(metadata as Record<string, unknown>)[key] = value;
			}
		}
		this.notifyMutation("meta", this.storedPath(path) ?? path, {
			metadata,
			...(unsetMetadata.length > 0 ? { unsetMetadata } : {}),
		});
		return true;
	}

	/**
	 * Replace the tree with a derived overlay (Applications / Extensions
	 * folders). Derived state regenerates from the app store every boot, so
	 * this intentionally neither journals nor notifies adapters, and its
	 * `_derived` entries are left out of every snapshot.
	 */
	applyDerivedTree(tree: ClassicyFileSystemEntry) {
		this.fs = tree;
	}

	private scheduleFlush() {
		if (this.flushTimer !== null) {
			clearTimeout(this.flushTimer);
		}
		this.flushTimer = setTimeout(
			this.flushNow,
			getClassicyFileSystemSnapshotDebounceMs(),
		);
		registerClassicyFileSystemPendingFlush(this.flushNow, this.storageKey);
	}

	/**
	 * Cancel any pending debounce, persist to localStorage, and return the
	 * snapshot to hand to adapters. The synchronous half shared by flushNow and
	 * flushNowAsync, so localStorage is written identically either way.
	 */
	private prepareFlush(): {
		snapshot: ClassicyFileSystemSnapshot;
		persisted: boolean;
	} {
		if (this.flushTimer !== null) {
			clearTimeout(this.flushTimer);
			this.flushTimer = null;
		}
		unregisterClassicyFileSystemPendingFlush(this.flushNow);
		const persisted = this.persist();
		return { snapshot: this.buildSnapshot(), persisted };
	}

	/**
	 * Persist to localStorage and deliver onSnapshot immediately, canceling any
	 * pending debounce. Adapter delivery is fire-and-forget — a slow or broken
	 * backend must never stall the filesystem. Arrow property so pagehide can
	 * call it detached. True when the tree reached localStorage.
	 */
	flushNow = (): boolean => {
		const { snapshot, persisted } = this.prepareFlush();
		if (!isClassicySessionWritable()) return false;
		for (const adapter of getClassicyFileSystemAdapters()) {
			void invokeClassicyFileSystemAdapterHook(adapter, "onSnapshot", snapshot);
		}
		return persisted;
	};

	/**
	 * flushNow, but resolving only once every adapter's onSnapshot has settled;
	 * false if any of them failed. For the rare caller that is about to destroy
	 * the page — Drive Setup's Initialize reloads the window, and a fire-and-
	 * forget push would be aborted in flight, letting the next boot's reconcile
	 * pull the pre-erase tree back. Everything else should keep using flushNow.
	 */
	flushNowAsync = async (): Promise<boolean> => {
		const { snapshot } = this.prepareFlush();
		if (!isClassicySessionWritable()) return false;
		const results = await Promise.all(
			getClassicyFileSystemAdapters().map((adapter) =>
				invokeClassicyFileSystemAdapterHook(adapter, "onSnapshot", snapshot),
			),
		);
		return results.every(Boolean);
	};

	/** Deep-copied tree + sha256 hash + seq — the consistency envelope. */
	buildSnapshot(): ClassicyFileSystemSnapshot {
		const serialized = this.snapshot();
		return {
			tree: JSON.parse(serialized) as ClassicyFileSystemEntry,
			hash: classicySha256Hex(serialized),
			seq: this.seq,
			storageKey: this.storageKey,
			timestamp: new Date().toISOString(),
		};
	}

	/**
	 * Two-way boot sync: offer the local snapshot to each adapter implementing
	 * reconcile (registration order). The first 'replace' verdict wins: the
	 * validated tree is loaded, journaled as 'load', and flushed immediately.
	 * Returns true iff the tree was replaced. Errors and invalid trees degrade
	 * to keeping local — localStorage stays primary.
	 */
	async reconcileWithAdapters(): Promise<boolean> {
		const local = this.buildSnapshot();
		for (const adapter of getClassicyFileSystemAdapters()) {
			if (!adapter.reconcile) continue;
			try {
				const result = await adapter.reconcile(local);
				if (result?.action !== "replace") continue;
				if (!isValidFileSystemEntry(result.tree)) {
					classicyLog(
						"error",
						"ClassicyFileSystem",
						`adapter "${adapter.id}" reconcile returned an invalid tree; keeping local`,
					);
					continue;
				}
				this.load(JSON.stringify(result.tree));
				this.flushNow();
				return true;
			} catch (error) {
				classicyLog(
					"error",
					"ClassicyFileSystem",
					`adapter "${adapter.id}" failed in reconcile`,
					error,
				);
			}
		}
		return false;
	}

	/**
	 * Split a colon-separated path into segments, dropping empty ones.
	 * Returns null — rejecting the whole path — if any segment is a
	 * prototype-pollution vector (__proto__, constructor, prototype), rather
	 * than silently dropping just that segment (which would let the
	 * remainder of the path still resolve to something real).
	 */
	pathArray = (path: string): string[] | null => {
		const segments = path.split(this.separator).filter((v) => v !== "");
		if (segments.some((segment) => FORBIDDEN_PATH_SEGMENTS.has(segment))) {
			return null;
		}
		return segments;
	};

	resolve(path: string): ClassicyFileSystemEntry {
		const parts = this.pathArray(path);
		// undefined, NOT {}: every caller guards with `if (!entry)` or `?.`, so a
		// truthy empty object makes a rejected path look like a real entry —
		// setMetadata would report success for a write it never performed, and
		// writeFile's parent-existence check would silently pass. A missing path
		// already resolves to undefined via the reduce below, so returning
		// undefined here keeps one consistent contract for "no such entry".
		//
		// The declared return type omits `| undefined` — pre-existing, and only
		// compiles because `strict` is off. Widening it belongs to the strict-mode
		// subtask, which has to fix every call site at once.
		if (parts === null) return undefined as unknown as ClassicyFileSystemEntry;
		// Object.hasOwn (inside classicyFileSystemEntryKey, rather than
		// `prev?.[curr]`) guarantees the reduce can only step onto own,
		// enumerable properties of the tree — never up the prototype chain —
		// even for a segment that isn't in FORBIDDEN_PATH_SEGMENTS but happens
		// to be inherited (e.g. toString). A segment finds its entry whatever
		// its case, the exact spelling first (classicyFileSystemEntryKey).
		return parts.reduce((prev, curr) => {
			if (!prev) return undefined;
			const key = classicyFileSystemEntryKey(prev, curr);
			return key === undefined ? undefined : prev[key];
		}, this.fs);
	}

	/**
	 * The stored spelling of each of `parts`, from the root, as far as they
	 * resolve: `keys` holds the stored names of the resolved prefix
	 * (`resolved` of them), then the rest of `parts` as given.
	 */
	private storedParts(parts: string[]): { keys: string[]; resolved: number } {
		const keys: string[] = [];
		let current: unknown = this.fs;
		let resolved = 0;
		for (const part of parts) {
			const key =
				current && resolved === keys.length
					? classicyFileSystemEntryKey(current, part)
					: undefined;
			keys.push(key ?? part);
			if (key === undefined) {
				current = undefined;
				continue;
			}
			resolved += 1;
			current = (current as Record<string, unknown>)[key];
		}
		return { keys, resolved };
	}

	/**
	 * The path of the entry at `path` as stored, each name spelled as the
	 * tree holds it ("Macintosh HD:Documents:Plan.txt" for
	 * "macintosh hd:documents:PLAN.TXT"), or undefined when nothing is
	 * there. Names are compared without case, the exact spelling first, as
	 * `resolve` does.
	 */
	storedPath(path: string): string | undefined {
		const parts = this.pathArray(path);
		if (parts === null) return undefined;
		const { keys, resolved } = this.storedParts(parts);
		return resolved === parts.length ? keys.join(this.separator) : undefined;
	}

	formatSize(
		bytes: number,
		measure: "bits" | "bytes" = "bytes",
		decimals: number = 2,
	): string {
		if (!+bytes) {
			return `0 ${measure}`;
		}
		const sizes =
			measure === "bits"
				? ["Bits", "Kb", "Mb", "Gb", "Tb", "Pb", "Eb", "Zb", "Yb"]
				: ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];

		const i = Math.floor(Math.log(bytes) / Math.log(1024));
		bytes = measure === "bits" ? bytes * 8 : bytes;

		return `${parseFloat((bytes / 1024 ** i).toFixed(Math.max(0, decimals)))} ${sizes[i]}`;
	}

	filterMetadata(
		content: ClassicyFileSystemEntry,
		mode: "only" | "remove" = "remove",
	) {
		const items = {} as ClassicyFileSystemEntry;

		Object.entries(content).forEach(([key, value]) => {
			switch (mode) {
				case "only": {
					if (key.startsWith("_")) {
						items[key] = value;
					}
					break;
				}
				default: {
					if (!key.startsWith("_")) {
						items[key] = value;
					}
					break;
				}
			}
		});
		return items;
	}

	filterByType(
		path: string,
		byType: string | string[] = DEFAULT_FILTER_BY_TYPES,
		showInvisible: boolean = true,
		// When set, entries whose `_createdOn` is strictly after this moment are
		// omitted from the listing. Apps pass the current Classicy date/time here
		// so files "created in the future" (relative to the virtual clock) stay
		// hidden until that time is reached. Entries without a valid `_createdOn`
		// are always shown. Accepts a Date, an ISO string, or epoch millis.
		notCreatedAfter: Date | string | number | null = null,
	): ClassicyFileSystemEntry {
		const filteredItems = {} as ClassicyFileSystemEntry;
		if (!this.resolve(path)) return filteredItems;
		// `byType` accepts a bare string for callers that only need one type.
		// Array.prototype.includes is exact-match, but String.prototype.includes
		// is a *substring* match — so testing a bare string directly against
		// `a._type` would let unrelated types leak through wherever one enum
		// value is a substring of another, e.g. "app_shortcut".includes("shortcut")
		// or "text_file".includes("file"). Normalizing to an array up front makes
		// every check go through the exact-match Array.prototype.includes.
		const types = Array.isArray(byType) ? byType : [byType];
		Object.entries(this.resolve(path)).forEach(([b, a]) => {
			if (a._invisible === true && !showInvisible) {
				return;
			}
			if (this.isCreatedAfter(a, notCreatedAfter)) {
				return;
			}
			if (types.includes(a._type)) {
				filteredItems[b] = a;
			}
		});
		return filteredItems;
	}

	/**
	 * Returns true when `entry` was created strictly after `cutoff`. Used to hide
	 * files created "in the future" relative to the current Classicy date/time.
	 * A null/absent cutoff (feature off) or a missing/unparseable `_createdOn`
	 * both return false, so the entry is kept.
	 */
	private isCreatedAfter(
		entry: ClassicyFileSystemEntry,
		cutoff: Date | string | number | null,
	): boolean {
		if (cutoff === null || cutoff === undefined) return false;

		const createdOn = entry?._createdOn;
		if (createdOn === null || createdOn === undefined) return false;

		const createdMs = new Date(createdOn as Date | string | number).getTime();
		if (Number.isNaN(createdMs)) return false;

		const cutoffMs = new Date(cutoff).getTime();
		if (Number.isNaN(cutoffMs)) return false;

		return createdMs > cutoffMs;
	}

	async statFile(path: string): Promise<ClassicyFileSystemEntry | undefined> {
		const item = this.resolve(path);
		if (!item) return undefined;
		item._size = await this.size(path);
		return item;
	}

	/**
	 * The item's size in bytes, or -1 when it cannot be known: its decoded
	 * `_data`, its recorded `_size`, a HEAD request for its `_url` (8 s at
	 * most; cached onto the entry when it answers, never when it fails), a
	 * folder's total. `signal` ends a HEAD request early (a search
	 * superseded, a window closed): the size is then -1, and nothing is cached.
	 */
	async size(
		path: ClassicyPathOrFileSystemEntry,
		options?: { signal?: AbortSignal },
	): Promise<number> {
		const entry = typeof path === "string" ? this.resolve(path) : path;

		if (!entry) return -1;

		if ("_data" in entry) {
			// Gzip data is measured inflated; anything else (plain text, the
			// usual case, so no log) is its text's UTF-8 bytes (one Blob part:
			// a part per character split an emoji's surrogate pair in two).
			try {
				const bytes = await decompressFromBase64(String(entry._data));
				return bytes.byteLength;
			} catch {
				return new Blob([String(entry._data)]).size;
			}
		}

		// A Shortcut's `_url` is the thing it points at, not where its own
		// bytes live — unlike every other type that sets `_url` (File,
		// TextFile, Markdown, Pdf, Image, Video, Audio, Extension), where
		// `_url` genuinely is the content location. This has to come before
		// the `_size` check below, not just before the `_url` fetch branch:
		// the pre-fix code cached a resolved HEAD size back onto `entry._size`
		// (and `statFile` writes that onto the live filesystem node, which
		// persists to localStorage), so a Shortcut that was fetched once under
		// the old code carries a stale, meaningless cached _size — the actual
		// source of the "666 Bytes" symptom users saw for rt911's SPA-routed
		// shortcuts. A shortcut has no content of its own, so its size is
		// always 0, regardless of any `_size` a prior run may have recorded.
		if (entry._type === ClassicyFileSystemEntryFileType.Shortcut) {
			return 0;
		}

		if (typeof entry._size === "number") {
			return entry._size;
		}

		if (typeof entry._url === "string") {
			const caller = options?.signal;
			if (caller?.aborted) return -1;
			const timeout = AbortSignal.timeout(8000);
			// The caller's signal and the timeout, whichever ends first
			// (`AbortSignal.any` is too new for the oldest browsers supported).
			let both: AbortController | undefined;
			let release = () => {};
			if (caller) {
				const combined = new AbortController();
				both = combined;
				const end = (reason: unknown) => {
					if (!combined.signal.aborted) combined.abort(reason);
				};
				const onCaller = () => end(caller.reason);
				const onTimeout = () => end(timeout.reason);
				caller.addEventListener("abort", onCaller, { once: true });
				timeout.addEventListener("abort", onTimeout, { once: true });
				release = () => {
					caller.removeEventListener("abort", onCaller);
					timeout.removeEventListener("abort", onTimeout);
				};
			}
			try {
				const response = await fetch(entry._url, {
					method: "HEAD",
					signal: both?.signal ?? timeout,
				});
				if (caller?.aborted) return -1;
				const contentLength = response.headers.get("Content-Length");
				if (response.ok && contentLength !== null) {
					const resolvedSize = Number(contentLength);
					if (!Number.isNaN(resolvedSize)) {
						entry._size = resolvedSize;
						return resolvedSize;
					}
				}
			} catch {
				// network error, CORS block, timeout or the caller's abort — fall
				// through to -1, uncached
			} finally {
				release();
			}
			return -1;
		}

		if (entry._type === ClassicyFileSystemEntryFileType.Directory) {
			return this.calculateSizeDir(entry);
		}

		return -1;
	}

	hash(path: ClassicyPathOrFileSystemEntry): string | undefined {
		if (typeof path === "string") {
			const contents = this.readFile(path);
			if (contents === undefined) {
				return;
			}
			return classicySha256Hex(contents);
		}

		if ("_data" in path) {
			return classicySha256Hex(String(path._data));
		}
		return;
	}

	readFile(path: ClassicyPathOrFileSystemEntry): string | undefined {
		if (typeof path === "string") {
			const item: ClassicyFileSystemEntry = this.resolve(path);
			return this.readFile(item);
		}

		if ("_data" in path) {
			return path._data as string;
		}

		return;
	}

	/**
	 * Create or replace a file entry. Returns true on success, false when the
	 * path was refused (empty name, or a prototype-pollution-prone segment
	 * such as `__proto__`/`constructor`/`prototype`) — nothing is written and
	 * no mutation is journaled in that case. Callers must check the return
	 * value rather than assume a resolved call means the write happened.
	 */
	writeFile(
		path: string,
		data: string,
		metaData?: Partial<ClassicyFileSystemEntryMetadata>,
	): boolean {
		// pathArray() is the chokepoint: it returns null for a path containing
		// __proto__/constructor/prototype anywhere, so no separate guard is
		// needed here.
		const parts = this.pathArray(path);
		if (parts === null) return false;
		const typedName = parts.pop();
		if (!typedName) return false;

		if (parts.length > 0 && !this.resolve(parts.join(this.separator))) {
			this.mkDir(parts.join(this.separator));
		}
		// The folders as stored (mkDir created any missing ones as typed).
		const parentKeys = this.storedParts(parts).keys;
		const parent = (
			parts.length === 0
				? this.fs
				: this.resolve(parentKeys.join(this.separator))
		) as Record<string, unknown>;
		// A name that differs from an entry's only by case is that entry's
		// name: the write replaces it and keeps its stored spelling, as HFS
		// and FAT replaced a file saved over under another case.
		const name = classicyFileSystemEntryKey(parent, typedName) ?? typedName;

		// A file is a full entry object, not a raw string: type and icon metadata
		// ride along with the data so listings and readFile() both work. Date
		// Created is on Classicy's clock (`classicyFileSystemNow`), as a save's
		// Date Modified is, unless the writer gives one.
		parent[name] = {
			_type: ClassicyFileSystemEntryFileType.TextFile,
			_createdOn: classicyFileSystemNow().toISOString(),
			...metaData,
			_data: data,
		} as ClassicyFileSystemEntry;

		this.notifyMutation("write", [...parentKeys, name].join(this.separator), {
			data,
			metadata: metaData,
		});
		return true;
	}

	/**
	 * Move the entry at `fromPath` into the folder (or drive) at `toFolderPath`,
	 * keeping its name — the Finder's drag-to-move. Journaled as one 'move'
	 * mutation. Nothing changes when the move is refused:
	 *
	 * - `missing`: the source or the destination does not exist;
	 * - `not-a-folder`: the destination is a file;
	 * - `same-folder`: the entry is already there (a no-op, not an error);
	 * - `into-itself`: a folder dropped on itself or one of its own folders;
	 * - `locked`: a drive, a system file, a read-only entry (such as the derived
	 *   Applications/Extensions items), or anything inside a read-only folder,
	 *   moving out — and any read-only destination;
	 * - `exists`: the destination already holds an entry with that name, or
	 *   one whose name differs from it only by case.
	 *
	 * `options.name` gives the entry a new name in the destination (the Trash
	 * renames clashing items, a rename gives one in its own folder, a change
	 * of case alone included); `options.metadata` is patched onto the entry in
	 * the same journaled mutation, a key set to `undefined` being removed (the
	 * Trash records, and later clears, where an item came from). Both paths
	 * find their entries whatever their case (`resolve`); the entry keeps its
	 * stored name unless `options.name` gives one, and the journal and the
	 * returned path spell every name as stored.
	 */
	move(
		fromPath: string,
		toFolderPath: string,
		options: {
			name?: string;
			metadata?: Partial<ClassicyFileSystemEntryMetadata>;
		} = {},
	): ClassicyFileSystemMoveResult {
		const typedFromParts = this.pathArray(fromPath);
		const typedToParts = this.pathArray(toFolderPath);
		if (
			typedFromParts === null ||
			typedToParts === null ||
			typedFromParts.length < 1
		) {
			return { ok: false, reason: "missing" };
		}
		// Every name as the tree stores it (a missing one stays as typed, and
		// resolves to nothing below).
		const fromParts = this.storedParts(typedFromParts).keys;
		const toParts = this.storedParts(typedToParts).keys;
		const oldName = fromParts[fromParts.length - 1];
		const name = options.name ?? oldName;
		if (
			name === "" ||
			name.startsWith("_") ||
			name.includes(this.separator) ||
			FORBIDDEN_PATH_SEGMENTS.has(name)
		) {
			return { ok: false, reason: "missing" };
		}
		const fromParentParts = fromParts.slice(0, -1);
		const entry = this.resolve(fromParts.join(this.separator));
		const fromParent =
			fromParentParts.length === 0
				? this.fs
				: this.resolve(fromParentParts.join(this.separator));
		const target =
			toParts.length === 0
				? undefined
				: this.resolve(toParts.join(this.separator));
		if (!entry || !fromParent || !target) {
			return { ok: false, reason: "missing" };
		}
		if (
			target._type !== ClassicyFileSystemEntryFileType.Directory &&
			target._type !== ClassicyFileSystemEntryFileType.Drive
		) {
			return { ok: false, reason: "not-a-folder" };
		}
		const fromParentPath = fromParentParts.join(this.separator);
		const toPath = toParts.join(this.separator);
		if (fromParentPath === toPath && name === oldName) {
			return { ok: false, reason: "same-folder" };
		}
		if (
			toParts.length >= fromParts.length &&
			fromParts.every((part, i) => toParts[i] === part)
		) {
			return { ok: false, reason: "into-itself" };
		}
		if (
			entry._type === ClassicyFileSystemEntryFileType.Drive ||
			entry._system === true ||
			entry._readOnly === true ||
			fromParent._readOnly === true ||
			target._readOnly === true
		) {
			return { ok: false, reason: "locked" };
		}
		// The name taken, whatever its case, by another entry: the entry
		// itself is renamed in place by a change of case alone.
		const self = target === fromParent ? oldName : undefined;
		const taken = Object.keys(target).some(
			(key) =>
				key !== self &&
				classicyFileSystemEntryKey({ [key]: target[key] }, name) === key,
		);
		if (taken) {
			return { ok: false, reason: "exists" };
		}

		delete fromParent[oldName];
		target[name] = entry;
		// Removals are journaled by name: an `undefined` patch value would
		// vanish when an adapter JSON-serializes the entry.
		const setMetadata: Partial<ClassicyFileSystemEntryMetadata> = {};
		const unsetMetadata: string[] = [];
		for (const [key, value] of Object.entries(options.metadata ?? {})) {
			if (value === undefined) {
				delete entry[key];
				unsetMetadata.push(key);
			} else {
				entry[key] = value;
				(setMetadata as Record<string, unknown>)[key] = value;
			}
		}
		const newPath = [...toParts, name].join(this.separator);
		this.notifyMutation("move", fromParts.join(this.separator), {
			to: newPath,
			...(Object.keys(setMetadata).length > 0 ? { metadata: setMetadata } : {}),
			...(unsetMetadata.length > 0 ? { unsetMetadata } : {}),
		});
		return { ok: true, path: newPath };
	}

	/**
	 * Copy the entry at `fromPath` into the folder (or drive) at
	 * `toFolderPath`: Windows Explorer's Copy and Paste (WIG Ch.5 "Command
	 * Method", pp.59-61; Finder's, under `layout.finder.commands`
	 * "windows"). The copy is deep (a folder's contents come with it, less
	 * the entries a derived overlay generated), each entry in it a new one
	 * created now (`_createdOn`), every other field as the original holds it
	 * (`_modifiedOn`, `_readOnly` and `_icon` included), less the Trash's
	 * markers and a placeholder's mark (`CLASSICY_COPY_DROPPED_METADATA`).
	 * It takes the original's name, as stored, when the destination holds no
	 * entry of that name in any case, else the first free of "Copy of
	 * <name>", "Copy (2) of <name>"… (`classicyFirstFreeCopyName`), so a copy
	 * never replaces anything; `options.name` names it instead. Journaled as
	 * one 'copy' mutation: `path` the original's, `to` the copy's, `metadata`
	 * the `_createdOn` every entry of the copy took, `unsetMetadata` the
	 * dropped keys the original held. Both paths find their entries whatever
	 * their case, and the journal and the returned path spell every name as
	 * stored. Nothing changes when the copy is refused:
	 *
	 * - `missing`: the original or the destination does not exist, or
	 *   `options.name` is no usable name (empty, a leading `_`, the
	 *   separator);
	 * - `not-a-folder`: the destination is a file;
	 * - `into-itself`: a folder copied into itself or one of its own folders;
	 * - `locked`: a drive, a system file or an entry a derived overlay
	 *   generated (an item of the Applications, Extensions or Control Strip
	 *   Modules folders, rebuilt from the app store), or a read-only, system
	 *   (the Trash) or derived destination;
	 * - `exists`: `options.name` is taken in the destination, in any case.
	 */
	copy(
		fromPath: string,
		toFolderPath: string,
		options: { name?: string } = {},
	): ClassicyFileSystemCopyResult {
		const typedFromParts = this.pathArray(fromPath);
		const typedToParts = this.pathArray(toFolderPath);
		if (
			typedFromParts === null ||
			typedToParts === null ||
			typedFromParts.length < 1 ||
			typedToParts.length < 1
		) {
			return { ok: false, reason: "missing" };
		}
		// Every name as the tree stores it (a missing one stays as typed, and
		// resolves to nothing below).
		const fromParts = this.storedParts(typedFromParts).keys;
		const toParts = this.storedParts(typedToParts).keys;
		const entry = this.resolve(fromParts.join(this.separator));
		const target = this.resolve(toParts.join(this.separator));
		if (!entry || !target) return { ok: false, reason: "missing" };
		if (
			target._type !== ClassicyFileSystemEntryFileType.Directory &&
			target._type !== ClassicyFileSystemEntryFileType.Drive
		) {
			return { ok: false, reason: "not-a-folder" };
		}
		if (
			toParts.length >= fromParts.length &&
			fromParts.every((part, i) => toParts[i] === part)
		) {
			return { ok: false, reason: "into-itself" };
		}
		if (
			entry._type === ClassicyFileSystemEntryFileType.Drive ||
			entry._system === true ||
			entry._derived === true ||
			target._readOnly === true ||
			target._system === true ||
			target._derived === true
		) {
			return { ok: false, reason: "locked" };
		}
		const oldName = fromParts[fromParts.length - 1];
		let name: string;
		if (options.name !== undefined) {
			name = options.name;
			if (
				name === "" ||
				name.startsWith("_") ||
				name.includes(this.separator) ||
				FORBIDDEN_PATH_SEGMENTS.has(name)
			) {
				return { ok: false, reason: "missing" };
			}
			if (classicyFileSystemEntryKey(target, name) !== undefined) {
				return { ok: false, reason: "exists" };
			}
		} else {
			name = classicyFirstFreeCopyName(
				Object.keys(target).filter(
					(key) =>
						!key.startsWith("_") &&
						target[key] !== null &&
						typeof target[key] === "object",
				),
				oldName,
			);
		}
		const createdOn = new Date().toISOString();
		target[name] = copyClassicyFileSystemEntry(entry, createdOn, true);
		const unsetMetadata = CLASSICY_COPY_DROPPED_METADATA.filter((key) =>
			Object.hasOwn(entry, key),
		);
		const newPath = [...toParts, name].join(this.separator);
		this.notifyMutation("copy", fromParts.join(this.separator), {
			to: newPath,
			// Stored as the ISO string `writeFile` stores, as persisted.
			metadata: {
				_createdOn: createdOn,
			} as unknown as Partial<ClassicyFileSystemEntryMetadata>,
			...(unsetMetadata.length > 0 ? { unsetMetadata } : {}),
		});
		return { ok: true, path: newPath };
	}

	/**
	 * Remove the entry at `path`, found whatever the case of its names
	 * (`resolve`); journaled with the path as stored.
	 */
	rmDir(path: string) {
		const stored = this.storedPath(path) ?? path;
		const result = this.deletePropertyPath(this.fs, stored);
		this.notifyMutation("rmdir", stored);
		return result;
	}

	/**
	 * Create the folder at `path` and any missing folders above it. A folder
	 * already there, under any case of its name, is kept as it is (folders
	 * differing only by case are one folder, as on HFS and FAT), so a new
	 * folder never sits beside a case-only twin; one created takes its name
	 * as typed. Journaled with the path as stored.
	 */
	mkDir(path: string) {
		// pathArray() is the chokepoint: it returns null for a path containing
		// __proto__/constructor/prototype anywhere, so nothing is built or
		// journaled for a forbidden path.
		const typedParts = this.pathArray(path);
		if (typedParts === null) return;
		// The existing folders as stored, so the merge below lands on them.
		const parts = this.storedParts(typedParts).keys;

		// The core's folder icon, never the active package's, so the stored
		// tree is the same under every package (`classicyCoreIcon`).
		const newDirectoryObject = () => {
			return {
				_type: "directory",
				_icon: classicyCoreIcon("system.folders.directory"),
			} as ClassicyFileSystemEntry;
		};

		let current = {} as ClassicyFileSystemEntry;
		let reference: ClassicyFileSystemEntry;

		for (let i = parts.length - 1; i >= 0; i--) {
			reference = current;
			current =
				i === 0 ? ({} as ClassicyFileSystemEntry) : newDirectoryObject();
			current[parts[i]] =
				i === parts.length - 1 ? newDirectoryObject() : reference;
		}

		this.fs = this.deepMerge(current, this.fs);
		this.notifyMutation("mkdir", parts.join(this.separator));
	}

	async calculateSizeDir(
		path: ClassicyPathOrFileSystemEntry | string,
	): Promise<number> {
		const gatherEntries = (
			entry: ClassicyFileSystemEntry,
		): ClassicyFileSystemEntry[] => {
			let results: ClassicyFileSystemEntry[] = [];
			for (const key of Object.keys(entry)) {
				if (key === "_type" && SUMMABLE_FILE_TYPES.has(entry[key])) {
					results.push(entry);
				} else if (typeof entry[key] === "object" && entry[key] !== null) {
					results = results.concat(
						gatherEntries(entry[key] as ClassicyFileSystemEntry),
					);
				}
			}
			return results;
		};

		const resolvedPath = typeof path === "string" ? this.resolve(path) : path;

		const matchingEntries = gatherEntries(resolvedPath);
		const sizes = await Promise.all(
			matchingEntries.map((entry) => this.size(entry)),
		);
		return sizes.reduce(
			(total, entrySize) => (entrySize > 0 ? total + entrySize : total),
			0,
		);
	}

	countVisibleFiles(path: string): number {
		const resolved = this.resolve(path);
		if (!resolved) return 0;
		const visibleFiles: boolean[] = Object.entries(
			this.filterMetadata(resolved),
		)
			.map(([_, b]) => {
				return !b._invisible;
			})
			.filter((element) => element || undefined);
		return visibleFiles.length;
	}

	countInvisibleFilesInDir(path: string): number {
		const resolved = this.resolve(path);
		if (!resolved) return 0;
		const invisibleFiles: boolean[] = Object.entries(
			this.filterMetadata(resolved),
		)
			.map(([_a, b]) => {
				return b._invisible;
			})
			.filter((element) => element === true);
		return invisibleFiles.length;
	}

	statDirShell(path: string): ClassicyFileSystemEntry | undefined {
		const current: ClassicyFileSystemEntry = this.resolve(path);
		if (!current) {
			return undefined;
		}
		const metaData = this.filterMetadata(current, "only");

		const name = path.split(this.separator).slice(-1);

		const returnValue: ClassicyFileSystemEntry = {
			_count: this.countVisibleFiles(path),
			_countHidden: this.countInvisibleFilesInDir(path),
			_name: name[0],
			_path: path,
			_type: ClassicyFileSystemEntryFileType.Directory,
		};

		Object.entries(metaData).forEach(([key, value]) => {
			returnValue[key] = value;
		});

		return returnValue;
	}

	async statDir(path: string): Promise<ClassicyFileSystemEntry | undefined> {
		const shell = this.statDirShell(path);
		if (!shell) return undefined;
		const current = this.resolve(path);
		shell._size = await this.calculateSizeDir(current);
		return shell;
	}

	private deepMerge(
		source: ClassicyFileSystemEntry,
		target: ClassicyFileSystemEntry,
	): ClassicyFileSystemEntry {
		Object.keys(target).forEach((key) => {
			if (key === "__proto__" || key === "constructor" || key === "prototype")
				return;
			const sourceKeyIsObject = source[key] instanceof Object;
			const targetKeyIsObject = target[key] instanceof Object;

			if (sourceKeyIsObject && targetKeyIsObject) {
				const sourceKeyIsArray = Array.isArray(source[key]);
				const targetKeyIsArray = Array.isArray(target[key]);

				if (sourceKeyIsArray && targetKeyIsArray) {
					source[key] = Array.from(new Set(source[key].concat(target[key])));
				} else if (!sourceKeyIsArray && !targetKeyIsArray) {
					this.deepMerge(source[key], target[key]);
				} else {
					source[key] = target[key];
				}
			} else {
				source[key] = target[key];
			}
		});
		return source;
	}

	private deletePropertyPath(
		fileSystem: ClassicyFileSystemEntry,
		path: string,
	): ClassicyFileSystemEntry | undefined {
		const pathToArray = path.split(":");

		for (let i = 0; i < pathToArray.length - 1; i++) {
			const segment = pathToArray[i];
			if (
				segment === "__proto__" ||
				segment === "constructor" ||
				segment === "prototype"
			) {
				// Avoid traversing into object prototypes
				return;
			}
			fileSystem = fileSystem[segment];
			if (typeof fileSystem === "undefined") {
				return;
			}
		}

		const updatedPath = pathToArray.pop();
		if (
			updatedPath &&
			updatedPath !== "__proto__" &&
			updatedPath !== "constructor" &&
			updatedPath !== "prototype"
		) {
			delete fileSystem[updatedPath];
		}

		return fileSystem;
	}
}

/**
 * Deep-merge `overrides` onto a structural clone of `base`. Used to resolve
 * the effective default filesystem tree in "merge" mode — see
 * useClassicyFileSystem in ClassicyFileSystemContext.tsx.
 */
export function mergeClassicyFileSystemEntries(
	base: ClassicyFileSystemTree,
	overrides: ClassicyFileSystemTree,
): ClassicyFileSystemTree {
	return deepMergeReplacingArrays(base, overrides);
}
