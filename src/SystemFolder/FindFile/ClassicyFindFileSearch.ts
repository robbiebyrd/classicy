/**
 * Find File's search of the Classicy file system (story 0227-815): the live
 * shared tree of the desktop's storage key, walked under the chosen
 * location, each item checked against every row (`ClassicyFindCriteria.ts`).
 * Asynchronous, so a search of a large tree never blocks the desktop, and
 * canceled by its `AbortSignal` (a new search aborts the last).
 *
 * As in Mac OS 8.1: an invisible item is never found unless a visibility row
 * asks for it, but the search still looks inside invisible folders (an item
 * in the Trash is found); drives are where a search starts, not results.
 */
import {
	type ClassicyFindChoice,
	type ClassicyFindCriterion,
	type ClassicyFindItem,
	classicyFindCriterionMatches,
	classicyFindItemMatches,
	classicyFindRowNeedsRead,
	classicyFindRowsNeedSize,
	classicyFindRowsNeedText,
	isClassicyFindFolder,
} from "@/SystemFolder/FindFile/ClassicyFindCriteria";
import {
	type ClassicyFindLookupMemory,
	classicyFindEachBounded,
	classicyFindKnownSize,
	classicyFindReadSize,
	classicyFindReadText,
	classicyFindWithLookupPlace,
} from "@/SystemFolder/FindFile/ClassicyFindLookups.internal";
import { classicyDesktopFolderPath } from "@/SystemFolder/SystemResources/File/ClassicyFileMove";
import type { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import {
	type ClassicyFileSystemEntry,
	ClassicyFileSystemEntryFileType,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { classicyDriveDisplayName } from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";
import { CLASSICY_TRASH_PATH } from "@/SystemFolder/SystemResources/File/ClassicyTrash";

/**
 * Where to search: every disk (`all`, `local`: Classicy's disks are all
 * local, and it has no file servers), the desktop, the folders and disks
 * selected in the Finder (`selection`), or one disk (`disk:<name>`).
 */
export type ClassicyFindLocation =
	| "all"
	| "local"
	| "desktop"
	| "selection"
	| `disk:${string}`
	| `folder:${string}`;

/** 8.1's default location. */
export const CLASSICY_FIND_DEFAULT_LOCATION: ClassicyFindLocation = "local";

const DISK_PREFIX = "disk:";

/** The location that searches the disk `name`. */
export const classicyFindDiskLocation = (name: string): ClassicyFindLocation =>
	`${DISK_PREFIX}${name}`;

const FOLDER_PREFIX = "folder:";

/**
 * The location that searches the folder at `path` and, with `subfolders`,
 * what is inside its folders (Windows 98's Look in, a folder Browse... or
 * F3 chose).
 */
export const classicyFindFolderLocation = (
	path: string,
): ClassicyFindLocation => `${FOLDER_PREFIX}${path}`;

/** The folder a `folder:` location names, else undefined. */
export const classicyFindLocationFolder = (
	location: string,
): string | undefined =>
	location.startsWith(FOLDER_PREFIX)
		? location.slice(FOLDER_PREFIX.length)
		: undefined;

/** The disks of `fs`, in the tree's order. */
export const classicyFindDisks = (fs: ClassicyFileSystem): string[] =>
	Object.keys(fs.filterByType("", ClassicyFileSystemEntryFileType.Drive));

/**
 * What "in the Finder selection" searches among the selected `paths`: each
 * folder or disk (the Trash too), in order, once; a file, an item that is
 * gone and an item inside another one listed are left out (Mac OS 8.1:
 * with only a file selected the choice is dimmed, and a selected file
 * beside a folder is not found).
 */
export const classicyFindSelectionFolders = (
	fs: ClassicyFileSystem,
	paths: readonly string[],
): string[] => {
	const folders = paths.filter((path, i) => {
		if (paths.indexOf(path) !== i) return false;
		const entry = fs.resolve(path);
		return !!entry && typeof entry === "object" && isClassicyFindFolder(entry);
	});
	const inside = (path: string, folder: string) =>
		path.startsWith(`${folder}${fs.separator}`);
	return folders.filter(
		(path) => !folders.some((other) => other !== path && inside(path, other)),
	);
};

/**
 * The location pop-up's choices, in 8.1's order: all disks, local disks, the
 * desktop, the Finder selection (dimmed while it holds no folder or disk:
 * `selection` is the Finder selection's paths), then each disk by name (its
 * icon beside it). `null` entries are the pop-up's dividers.
 */
export const classicyFindLocationChoices = (
	fs: ClassicyFileSystem,
	selection: readonly string[] = [],
): (ClassicyFindChoice | null)[] => [
	{ value: "all", label: "on all disks" },
	{ value: "local", label: "on local disks" },
	null,
	{ value: "desktop", label: "on the desktop" },
	// In the desktop's group, dimmed with no folder or disk selected
	// (`81-location-popup.png`; with only a file selected too).
	{
		value: "selection",
		label: "in the Finder selection",
		...(classicyFindSelectionFolders(fs, selection).length === 0
			? { disabled: true }
			: {}),
	},
	null,
	...classicyFindDisks(fs).map((disk) => ({
		value: classicyFindDiskLocation(disk),
		// The disk by its shown name (the startup disk's own, else the
		// active package's default).
		label: `on “${classicyDriveDisplayName(fs, disk)}”`,
	})),
];

/**
 * `location` if `fs` can still search it (a disk that is gone falls back to
 * the default), else the default.
 */
export const classicyFindUsableLocation = (
	fs: ClassicyFileSystem,
	location: unknown,
): ClassicyFindLocation => {
	if (
		location === "all" ||
		location === "local" ||
		location === "desktop" ||
		location === "selection"
	) {
		return location;
	}
	if (
		typeof location === "string" &&
		location.startsWith(DISK_PREFIX) &&
		classicyFindDisks(fs).includes(location.slice(DISK_PREFIX.length))
	) {
		return location as ClassicyFindLocation;
	}
	return CLASSICY_FIND_DEFAULT_LOCATION;
};

/** One item found. */
export interface ClassicyFindFileResult {
	/** Its path in the tree. */
	path: string;
	/** Its name (its key in its folder). */
	name: string;
	entry: ClassicyFileSystemEntry;
	/**
	 * A file's size in bytes, when the search had it: recorded, or read for a
	 * size row (-1 when unknown). Items Found reads the others as it draws
	 * them; the search never waits on a size it does not need.
	 */
	size?: number;
}

export interface ClassicyFindFileSearchOptions {
	location: ClassicyFindLocation;
	/**
	 * The Finder selection's paths, for `location` `selection`: each folder
	 * or disk among them is searched, itself and everything in it
	 * (`classicyFindSelectionFolders`); with none, nothing is found.
	 */
	selection?: readonly string[];
	criteria: readonly ClassicyFindCriterion[];
	/** Aborting it rejects the search with the signal's reason. */
	signal?: AbortSignal;
	/** Minutes east of UTC that dates are compared in (Classicy's clock). */
	timeZoneOffsetMinutes?: number;
	/**
	 * Told the number of items found so far, as they are found (8.1's "Items
	 * Found: N" beside Stop while it searches).
	 */
	onProgress?: (found: number) => void;
	/**
	 * Told each item as it is found, in the order found (Windows 98's Find
	 * lists its items as it finds them, and keeps them when Stop ends the
	 * search, which the rejection of an aborted search would lose).
	 */
	onResult?: (result: ClassicyFindFileResult) => void;
	/** What the session remembers between reads (sizes that could not be had). */
	memory?: ClassicyFindLookupMemory;
	/**
	 * Whether what is inside the location's folders is searched too
	 * (Windows 98's Include subfolders). Defaults to `true`, as Find File
	 * always searched at any depth; `false` searches the items directly in
	 * each place searched.
	 */
	subfolders?: boolean;
}

/** How many items are checked between yields to the event loop. */
const ITEMS_PER_SLICE = 250;

/** How long the read phase runs before it yields to the event loop. */
const READ_SLICE_MS = 8;

const isChild = (
	key: string,
	value: unknown,
): value is ClassicyFileSystemEntry =>
	!key.startsWith("_") && typeof value === "object" && value !== null;

const hasVisibleChild = (folder: ClassicyFileSystemEntry): boolean =>
	Object.entries(folder).some(
		([key, value]) => isChild(key, value) && value._invisible !== true,
	);

// The comparisons `localeCompare` makes with these options, made once: a
// search may sort tens of thousands of results.
const compareNames = new Intl.Collator(undefined, { sensitivity: "base" })
	.compare;
const comparePaths = new Intl.Collator().compare;

/** Find File's result order: by name, as the Finder sorts, then by path. */
export const compareClassicyFindFileResults = (
	a: ClassicyFindFileResult,
	b: ClassicyFindFileResult,
): number => compareNames(a.name, b.name) || comparePaths(a.path, b.path);

const throwIfAborted = (signal: AbortSignal | undefined) => {
	if (!signal?.aborted) return;
	throw (
		signal.reason ?? new DOMException("The search was aborted.", "AbortError")
	);
};

/**
 * Search `fs` for the items that match every row under `location`, sorted
 * by name. Rejects with the signal's reason once `signal` aborts.
 *
 * Rows that need a read (size, contents) are checked last, and only for an
 * item every other row already matched: a recorded size answers at once,
 * anything else is one read per candidate, `CLASSICY_FIND_LOOKUPS` at a
 * time, under `signal`. No other size is read: Items Found reads a result's
 * size as it draws its row.
 */
export async function searchClassicyFileSystem(
	fs: ClassicyFileSystem,
	{
		location,
		selection = [],
		criteria,
		signal,
		timeZoneOffsetMinutes = 0,
		onProgress,
		onResult,
		memory,
		subfolders = true,
	}: ClassicyFindFileSearchOptions,
): Promise<ClassicyFindFileResult[]> {
	throwIfAborted(signal);
	const separator = fs.separator;
	const desktopFolder = classicyDesktopFolderPath(fs);
	const disks = classicyFindDisks(fs);
	const startupDisk = disks[0];
	const firstRows = criteria.filter((row) => !classicyFindRowNeedsRead(row));
	const lastRows = criteria.filter(classicyFindRowNeedsRead);
	const needSize = classicyFindRowsNeedSize(lastRows);
	const needText = classicyFindRowsNeedText(lastRows);
	const results: ClassicyFindFileResult[] = [];
	/** Files every other row matched, waiting on a read. */
	const candidates: { path: string; item: ClassicyFindItem }[] = [];
	let checked = 0;

	const sizeRows = lastRows.filter((row) => row.key === "size");
	/** Every row matches (the visibility rule is the first rows' to apply). */
	const matchesEvery = (
		item: ClassicyFindItem,
		rows: readonly ClassicyFindCriterion[],
	) => rows.every((row) => classicyFindCriterionMatches(item, row));

	const found = (path: string, item: ClassicyFindItem) => {
		const result: ClassicyFindFileResult = {
			path,
			name: item.name,
			entry: item.entry,
			...(item.size === undefined ? {} : { size: item.size }),
		};
		results.push(result);
		onResult?.(result);
		onProgress?.(results.length);
	};

	/** Each item once, however many selected places hold it (the Trash). */
	const considered = new Set<string>();
	const consider = async (
		path: string,
		name: string,
		entry: ClassicyFileSystemEntry,
	) => {
		if (considered.has(path)) return;
		considered.add(path);
		checked += 1;
		if (checked % ITEMS_PER_SLICE === 0) {
			await new Promise((resolve) => setTimeout(resolve, 0));
		}
		throwIfAborted(signal);
		const folder = isClassicyFindFolder(entry);
		const item: ClassicyFindItem = {
			name,
			entry,
			// The Desktop Folder is Classicy's invisible stand-in for the Mac's
			// visible one: 8.1 found it by name, and lists what is in it.
			visible: path === desktopFolder,
			empty: folder ? !hasVisibleChild(entry) : undefined,
			timeZoneOffsetMinutes,
		};
		if (!classicyFindItemMatches(item, firstRows)) return;
		// A folder fails a size or contents row (files only) without a read.
		if (lastRows.length === 0 || folder) {
			if (matchesEvery(item, lastRows)) found(path, item);
			return;
		}
		const known = needSize ? classicyFindKnownSize(entry) : undefined;
		const sized = known === undefined ? item : { ...item, size: known };
		// A size already known answers the size rows at once.
		if (known !== undefined && !matchesEvery(sized, sizeRows)) return;
		if (!needText && (!needSize || known !== undefined)) {
			found(path, sized);
			return;
		}
		candidates.push({ path, item: sized });
	};

	/** Every item inside `folder`, at any depth, invisible folders included. */
	const walk = async (
		folderPath: string,
		folder: ClassicyFileSystemEntry,
		keep: (name: string, entry: ClassicyFileSystemEntry) => boolean = () =>
			true,
	) => {
		for (const [name, value] of Object.entries(folder)) {
			if (!isChild(name, value) || !keep(name, value)) continue;
			const path = `${folderPath}${separator}${name}`;
			await consider(path, name, value);
			if (subfolders && isClassicyFindFolder(value)) await walk(path, value);
		}
	};

	const trash = fs.resolve(CLASSICY_TRASH_PATH);
	/** The Trash itself, then what in it came from `disk` (any disk when unset). */
	const walkTrash = async (disk?: string) => {
		if (!trash || typeof trash !== "object") return;
		if (disk === undefined || disk === startupDisk) {
			await consider(CLASSICY_TRASH_PATH, CLASSICY_TRASH_PATH, trash);
		}
		await walk(CLASSICY_TRASH_PATH, trash, (_name, entry) => {
			if (disk === undefined) return true;
			const from =
				typeof entry._trashedFrom === "string" ? entry._trashedFrom : "";
			// An item with no origin was trashed from the startup disk.
			if (from === "") return disk === startupDisk;
			return from === disk || from.startsWith(`${disk}${separator}`);
		});
	};

	if (location === "desktop") {
		const folder = desktopFolder ? fs.resolve(desktopFolder) : undefined;
		if (desktopFolder && folder) {
			// 8.1's "on the desktop" lists the Desktop Folder itself too.
			const name = desktopFolder.slice(
				desktopFolder.lastIndexOf(separator) + 1,
			);
			await consider(desktopFolder, name, folder);
			await walk(desktopFolder, folder);
		}
	} else if (location === "selection") {
		// Mac OS 8.1 found a selected folder itself (Games, by "games") and
		// what is inside it at any depth, and nothing beside it; a selected
		// disk is searched as "on" that disk is.
		for (const path of classicyFindSelectionFolders(fs, selection)) {
			const entry = fs.resolve(path);
			if (!entry || typeof entry !== "object") continue;
			if (disks.includes(path)) {
				await walk(path, entry);
				await walkTrash(path);
				continue;
			}
			if (path === CLASSICY_TRASH_PATH) {
				await walkTrash();
				continue;
			}
			const name = path.slice(path.lastIndexOf(separator) + 1);
			await consider(path, name, entry);
			await walk(path, entry);
		}
	} else if (classicyFindLocationFolder(location) !== undefined) {
		// A folder: what is in it (Windows 98's Look in names the folder to
		// search in, not an item to find); the Trash, what was trashed.
		const path = classicyFindLocationFolder(location) ?? "";
		const entry = fs.resolve(path);
		if (path === CLASSICY_TRASH_PATH) {
			if (entry && typeof entry === "object") await walk(path, entry);
		} else if (
			entry &&
			typeof entry === "object" &&
			isClassicyFindFolder(entry)
		) {
			await walk(path, entry);
			if (disks.includes(path) && subfolders) await walkTrash(path);
		}
	} else if (location.startsWith(DISK_PREFIX)) {
		const disk = location.slice(DISK_PREFIX.length);
		const root = disks.includes(disk) ? fs.resolve(disk) : undefined;
		if (root) {
			await walk(disk, root);
			await walkTrash(disk);
		}
	} else {
		for (const disk of disks) {
			const root = fs.resolve(disk);
			if (root) await walk(disk, root);
		}
		await walkTrash();
	}

	// The reads, last: one per candidate, a few at a time, under the signal,
	// handing the event loop a turn every few milliseconds (an abort lands,
	// the page draws) however fast the reads answer.
	let sliceStart = performance.now();
	await classicyFindEachBounded(
		candidates,
		async ({ path, item }) => {
			if (performance.now() - sliceStart >= READ_SLICE_MS) {
				await new Promise((resolve) => setTimeout(resolve, 0));
				sliceStart = performance.now();
			}
			if (signal?.aborted) return;
			let read = item;
			if (needSize && item.size === undefined) {
				const size =
					(await classicyFindReadSize(fs, item.entry, {
						signal,
						memory,
					})) ?? -1;
				if (signal?.aborted) return;
				read = { ...item, size };
				// A size that does not fit spares the contents read.
				if (!matchesEvery(read, sizeRows)) return;
			}
			if (needText) {
				const text = await classicyFindWithLookupPlace(memory, signal, () =>
					classicyFindReadText(item.entry, signal),
				);
				if (signal?.aborted) return;
				if (text !== undefined) read = { ...read, text };
			}
			if (matchesEvery(read, lastRows)) found(path, read);
		},
		{ signal },
	);

	throwIfAborted(signal);
	return results.sort(compareClassicyFindFileResults);
}
