import type { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import {
	type ClassicyFileSystemEntry,
	ClassicyFileSystemEntryFileType,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { listClassicyTrashItems } from "@/SystemFolder/SystemResources/File/ClassicyTrash";

/**
 * How long the Empty Trash alert waits for the size of an item it must ask
 * a server for (a `_url` file's HEAD request) before counting it as
 * nothing, in ms: the alert opens once the Trash's size is known, as Mac OS
 * draws it with its size in place.
 */
export const CLASSICY_TRASH_SIZE_WAIT_MS = 1000;

// Every entry under the Trash, its items and everything inside a folder
// among them.
const gatherClassicyTrashEntries = (
	fs: ClassicyFileSystem,
): { files: ClassicyFileSystemEntry[]; count: number } => {
	const files: ClassicyFileSystemEntry[] = [];
	let count = 0;
	const gather = (entry: ClassicyFileSystemEntry | undefined) => {
		if (!entry || typeof entry !== "object") return;
		count += 1;
		if (entry._type !== ClassicyFileSystemEntryFileType.Directory) {
			files.push(entry);
			return;
		}
		for (const [key, child] of Object.entries(entry)) {
			if (!key.startsWith("_")) gather(child as ClassicyFileSystemEntry);
		}
	};
	for (const path of listClassicyTrashItems(fs)) gather(fs.resolve(path));
	return { files, count };
};

/**
 * How many items the Empty Trash alert counts, as Mac OS 8.1 counts them:
 * every file and folder in the Trash, those inside its folders included (a
 * trashed folder holding 723 items is "724 items"; one empty folder is "1
 * item"; Infinite Mac).
 */
export function classicyTrashItemCount(fs: ClassicyFileSystem): number {
	return gatherClassicyTrashEntries(fs).count;
}

/**
 * The bytes the items in the Trash hold: each file's size (`fs.size`), a
 * folder's files counted inside it. An item whose size cannot be known (a
 * server that does not answer within `CLASSICY_TRASH_SIZE_WAIT_MS`, or
 * answers with no length) counts as nothing.
 */
export async function classicyTrashSize(
	fs: ClassicyFileSystem,
	waitMs: number = CLASSICY_TRASH_SIZE_WAIT_MS,
): Promise<number> {
	const signal = AbortSignal.timeout(waitMs);
	const { files } = gatherClassicyTrashEntries(fs);
	const sizes = await Promise.all(
		files.map((entry) => fs.size(entry, { signal })),
	);
	return sizes.reduce((total, size) => (size > 0 ? total + size : total), 0);
}

/**
 * Disk space as the Mac OS 8.1 Finder's alerts give it (Infinite Mac, Empty
 * Trash): "zero K" for none, whole K up to a megabyte with no space ("504K";
 * a part of a K is a K used), then megabytes to one decimal ("60.1 MB"),
 * then gigabytes.
 */
export function classicyFinderDiskSpace(bytes: number): string {
	if (!(bytes > 0)) return "zero K";
	const K = 1024;
	if (bytes < K * K) return `${Math.ceil(bytes / K)}K`;
	if (bytes < K * K * K) return `${(bytes / (K * K)).toFixed(1)} MB`;
	return `${(bytes / (K * K * K)).toFixed(1)} GB`;
}
