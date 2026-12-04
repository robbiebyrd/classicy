import {
	invokeClassicyAdapterHook,
	settleClassicyAdapterHooks,
} from "@/SystemFolder/SystemResources/Utils/ClassicySyncAdapterHook.internal";
/**
 * ClassicyFileSystem sync adapter API — lets a host application mirror the
 * browser-local filesystem to a backend of its choosing. Capability-based:
 * implement any combination of onChange (journal mode), onSnapshot (snapshot
 * mode), and reconcile (two-way boot sync). Register at app entry, before
 * rendering, mirroring registerClassicyIcons / registerHyperCardSaveProvider.
 * With no adapters registered the filesystem behaves as before; localStorage
 * remains the primary store either way.
 *
 * Design: docs/superpowers/specs/2026-07-20-filesystem-adapter-design.md
 */

import type {
	ClassicyFileSystemEntry,
	ClassicyFileSystemEntryMetadata,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

export interface ClassicyFileSystemJournalEntry {
	/** Monotonic sequence number, persisted across sessions (gap = missed delivery). */
	seq: number;
	op: "write" | "mkdir" | "rmdir" | "meta" | "load" | "move" | "copy";
	/**
	 * Colon-separated path; '' for 'load' (wholesale replacement). For 'move',
	 * the entry's path before the move; for 'copy', the original's path.
	 */
	path: string;
	/**
	 * For op 'move': the entry's new colon-separated path (its name may
	 * change). For op 'copy': the copy's path (`ClassicyFileSystem.copy`).
	 */
	to?: string;
	/** File contents, for op 'write'. */
	data?: string;
	/**
	 * Metadata patch, for op 'meta' — and for 'move', the keys it set. For
	 * 'copy', the `_createdOn` (an ISO 8601 string) the copy and every entry
	 * inside it took: replay a copy as a deep copy of `path` to `to`, each of
	 * its entries given `metadata`, the copy itself without `unsetMetadata`.
	 */
	metadata?: Partial<ClassicyFileSystemEntryMetadata>;
	/**
	 * For op 'move': metadata keys the move removed from the entry (e.g. the
	 * Trash markers on Restore); for op 'meta', those the patch removed
	 * (given `undefined`: a startup disk's cleared `_volumeName`); for op 'copy', those the copy left off (the
	 * Trash markers, a placeholder's mark). Listed by name, so the removal
	 * survives JSON.
	 */
	unsetMetadata?: string[];
	/** ISO 8601. */
	timestamp: string;
}

export interface ClassicyFileSystemSnapshot {
	/** Full tree — the same shape localStorage holds. */
	tree: ClassicyFileSystemEntry;
	/** sha256 hex of the serialized tree (divergence check). */
	hash: string;
	/** Last journal seq included in this snapshot. */
	seq: number;
	storageKey: string;
	/** ISO 8601. */
	timestamp: string;
}

export type ClassicyFileSystemReconcileResult =
	| { action: "useLocal" }
	| { action: "replace"; tree: ClassicyFileSystemEntry };

export interface ClassicyFileSystemAdapter {
	id: string;
	/** Journal mode: called synchronously for every mutation. */
	onChange?(entry: ClassicyFileSystemJournalEntry): void | Promise<void>;
	/** Snapshot mode: called after the debounced persist settles. */
	onSnapshot?(snapshot: ClassicyFileSystemSnapshot): void | Promise<void>;
	/** Two-way boot sync: return useLocal to keep local, or replace with a tree. */
	reconcile?(
		local: ClassicyFileSystemSnapshot,
	): Promise<ClassicyFileSystemReconcileResult>;
}

const DEFAULT_SNAPSHOT_DEBOUNCE_MS = 500;

type RegisteredAdapter = {
	adapter: ClassicyFileSystemAdapter;
	snapshotDebounceMs: number;
};

const registry = new Map<string, RegisteredAdapter>();

export function registerClassicyFileSystemAdapter(
	adapter: ClassicyFileSystemAdapter,
	options?: { snapshotDebounceMs?: number },
): void {
	registry.set(adapter.id, {
		adapter,
		snapshotDebounceMs:
			options?.snapshotDebounceMs ?? DEFAULT_SNAPSHOT_DEBOUNCE_MS,
	});
}

export function unregisterClassicyFileSystemAdapter(id: string): void {
	registry.delete(id);
}

export function getClassicyFileSystemAdapters(): ClassicyFileSystemAdapter[] {
	return [...registry.values()].map((entry) => entry.adapter);
}

/** Effective delay for the shared persist/snapshot debounce timer. */
export function getClassicyFileSystemSnapshotDebounceMs(): number {
	const delays = [...registry.values()].map(
		(entry) => entry.snapshotDebounceMs,
	);
	return delays.length ? Math.min(...delays) : DEFAULT_SNAPSHOT_DEBOUNCE_MS;
}

/**
 * Run an adapter hook, isolating synchronous throws and async rejections so a
 * faulty adapter can never block local filesystem operation or other adapters.
 *
 * Resolves true when the hook completed (or the adapter doesn't implement it),
 * false when it threw or rejected. Callers that must not outlive the hook —
 * see ClassicyFileSystem.flushNowAsync — await this; the debounced and
 * pagehide paths deliberately drop it on the floor and stay non-blocking.
 */
export function invokeClassicyFileSystemAdapterHook(
	adapter: ClassicyFileSystemAdapter,
	hook: "onChange" | "onSnapshot",
	payload: ClassicyFileSystemJournalEntry | ClassicyFileSystemSnapshot,
): Promise<boolean> {
	return invokeClassicyAdapterHook(
		"ClassicyFileSystem",
		adapter,
		hook,
		adapter[hook] as ((payload: unknown) => void | Promise<void>) | undefined,
		payload,
	);
}

/** Resolves once every adapter call running now has settled, the file
 * system's and the desktop state's (`settleClassicyAdapterHooks`): a tab
 * handing the desktop to another (ClassicySessionLock) waits for them, so
 * none lands after the new owner's. */
export function settleClassicyFileSystemAdapterHooks(): Promise<void> {
	return settleClassicyAdapterHooks();
}

// ---------------------------------------------------------------------------
// pagehide flush — a debounced persist could otherwise be lost when the tab
// closes inside the debounce window. Instances register their pending flush;
// a single lazily-attached pagehide listener drains the set synchronously.
// ---------------------------------------------------------------------------

const pendingFlushes = new Map<() => boolean, string>();
let pagehideListenerAttached = false;

export function registerClassicyFileSystemPendingFlush(
	flush: () => boolean,
	storageKey: string,
): void {
	pendingFlushes.set(flush, storageKey);
	if (!pagehideListenerAttached && typeof window !== "undefined") {
		pagehideListenerAttached = true;
		window.addEventListener("pagehide", flushClassicyFileSystemPending);
	}
}

/**
 * Run every pending flush, whatever its storage key: what `pagehide` does.
 * A test harness runs it before it gives the next case a fresh
 * `localStorage`, so one case's debounced write lands in its own storage
 * and never seeds the next case's tree (the next case's first instance
 * drains whatever is still pending into the storage it reads).
 */
export function flushClassicyFileSystemPending(): void {
	for (const pending of [...pendingFlushes.keys()]) {
		pending();
	}
}

export function unregisterClassicyFileSystemPendingFlush(
	flush: () => boolean,
): void {
	pendingFlushes.delete(flush);
}

/** Run every pending flush now (before this tab hands the desktop to another,
 * ClassicySessionLock); false when one could not write. */
export function flushAllClassicyFileSystemPending(): boolean {
	let written = true;
	for (const pending of [...pendingFlushes.keys()]) {
		if (pending() === false) written = false;
	}
	return written;
}

/**
 * Run any pending flushes for one storage key. Called by the
 * ClassicyFileSystem constructor so a rebuilt instance never seeds from
 * localStorage while a predecessor still holds unpersisted mutations.
 */
export function flushClassicyFileSystemPendingForStorageKey(
	storageKey: string,
): void {
	for (const [pending, key] of [...pendingFlushes.entries()]) {
		if (key === storageKey) {
			pending();
		}
	}
}
