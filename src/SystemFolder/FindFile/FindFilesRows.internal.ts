// Find: All Files' rows, from the items a search found (finder round 7,
// finding 1). A running search lists its items a few times a second, each
// listing the whole list so far: the rows are kept from one listing to the
// next, so a listing makes rows for its new items alone, and a row whose
// item and entry draw the same keeps its object, which lets the results
// table add the new rows to those it made and sorted before
// (`ClassicyTableRowModels.internal.ts`) instead of rebuilding them all.
import {
	asFinderDate,
	classicyClockDate,
} from "@/SystemFolder/Finder/FinderViewOptions";
import { isClassicyFindFolder } from "@/SystemFolder/FindFile/ClassicyFindCriteria";
import type { ClassicyFindFileResult } from "@/SystemFolder/FindFile/ClassicyFindFileSearch";
import { fileTypeDisplayName } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserUtils";
import type { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import type { ClassicyFileSystemEntry } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

/** One found item, as the results list draws it. */
export type FindFilesRow = {
	path: string;
	name: string;
	folder: string;
	icon: string;
	isFolder: boolean;
	type: string;
	size: number | undefined;
	modified: Date | undefined;
};

/** What a row reads besides its item and entry. */
export type FindFilesRowContext = {
	fs: ClassicyFileSystem;
	/** Sizes read since (a file held by URL), by path. */
	sizes: Readonly<Record<string, number>>;
	packageId: string | undefined;
	offsetHours: number;
	folderIcon: string;
	fileIcon: string;
	/**
	 * The startup disk's key and shown name (`classicyDriveDisplayName`),
	 * read once for the list: Name and In Folder show it in place of the key.
	 * Absent, paths are shown as stored.
	 */
	startupDisk?: { key: string; name: string };
	/**
	 * A folder's path as In Folder shows it (`formatClassicyDisplayPath`:
	 * Windows 98's `C:\Documents`). Absent, `startupDisk` names the startup
	 * disk and the rest is shown as stored.
	 */
	displayPath?: (path: string) => string;
};

/** The parent folder of a path, as In Folder shows it. */
const parentOf = (path: string, separator: string): string =>
	path.split(separator).slice(0, -1).join(separator);

/** `path` with the startup disk's key shown as its name (`ctx.startupDisk`). */
const shownPath = (path: string, ctx: FindFilesRowContext): string => {
	const disk = ctx.startupDisk;
	if (disk === undefined || disk.key === disk.name) return path;
	if (path === disk.key) return disk.name;
	return path.startsWith(`${disk.key}${ctx.fs.separator}`)
		? `${disk.name}${path.slice(disk.key.length)}`
		: path;
};

/** The row for `result`, from its entry now; undefined once it is gone. */
const rowOf = (
	result: ClassicyFindFileResult,
	ctx: FindFilesRowContext,
	resolve: (path: string) => unknown,
): FindFilesRow | undefined => {
	const entry = resolve(result.path) as ClassicyFileSystemEntry | undefined;
	if (!entry) return undefined;
	const isFolder = isClassicyFindFolder(entry);
	const known =
		typeof entry._size === "number"
			? entry._size
			: typeof entry._data === "string"
				? entry._data.length
				: result.size;
	const date = asFinderDate(entry._modifiedOn);
	return {
		path: result.path,
		// The startup disk by its shown name, and every path on it.
		name:
			ctx.startupDisk !== undefined && result.path === ctx.startupDisk.key
				? ctx.startupDisk.name
				: result.name,
		folder: (ctx.displayPath ?? ((path: string) => shownPath(path, ctx)))(
			parentOf(result.path, ctx.fs.separator),
		),
		icon:
			typeof entry._icon === "string" && entry._icon !== ""
				? entry._icon
				: isFolder
					? ctx.folderIcon
					: ctx.fileIcon,
		isFolder,
		type: fileTypeDisplayName(String(entry._type ?? ""), ctx.packageId),
		size: isFolder ? undefined : (ctx.sizes[result.path] ?? known),
		modified: date ? classicyClockDate(date, ctx.offsetHours) : undefined,
	};
};

const sameRow = (a: FindFilesRow, b: FindFilesRow): boolean =>
	a.path === b.path &&
	a.name === b.name &&
	a.folder === b.folder &&
	a.icon === b.icon &&
	a.isFolder === b.isFolder &&
	a.type === b.type &&
	a.size === b.size &&
	a.modified?.getTime() === b.modified?.getTime();

/** Whether `next` starts with every item of `prev`, in its order. */
const startsWith = <T>(prev: readonly T[], next: readonly T[]): boolean => {
	if (next.length < prev.length) return false;
	for (let i = 0; i < prev.length; i++) if (prev[i] !== next[i]) return false;
	return true;
};

/**
 * A row maker for one results list: called with the items found so far and
 * what the rows read, it returns their rows (an item whose entry is gone has
 * none). When the items start with the last call's, in its order, and
 * nothing else changed, it makes rows for the new items alone; otherwise it
 * makes every row again, keeping the object of each row that draws the same.
 * `resolve` is how it reads an entry (the file system's, by default).
 */
export const createClassicyFindFilesRows = () => {
	let last:
		| {
				results: readonly ClassicyFindFileResult[];
				rows: FindFilesRow[];
				ctx: FindFilesRowContext;
		  }
		| undefined;
	let byPath = new Map<string, FindFilesRow>();
	return (
		results: readonly ClassicyFindFileResult[],
		ctx: FindFilesRowContext,
	): FindFilesRow[] => {
		const resolve = (path: string) => ctx.fs.resolve(path);
		const prev = last;
		const sameContext =
			!!prev &&
			prev.ctx.fs === ctx.fs &&
			prev.ctx.sizes === ctx.sizes &&
			prev.ctx.packageId === ctx.packageId &&
			prev.ctx.offsetHours === ctx.offsetHours &&
			prev.ctx.folderIcon === ctx.folderIcon &&
			prev.ctx.fileIcon === ctx.fileIcon &&
			prev.ctx.startupDisk?.key === ctx.startupDisk?.key &&
			prev.ctx.startupDisk?.name === ctx.startupDisk?.name &&
			prev.ctx.displayPath === ctx.displayPath;
		let rows: FindFilesRow[];
		if (prev && sameContext && startsWith(prev.results, results)) {
			if (results.length === prev.results.length) return prev.rows;
			rows = prev.rows.slice();
			for (let i = prev.results.length; i < results.length; i++) {
				const row = rowOf(results[i] as ClassicyFindFileResult, ctx, resolve);
				if (!row) continue;
				rows.push(row);
				byPath.set(row.path, row);
			}
		} else {
			const kept = new Map<string, FindFilesRow>();
			rows = [];
			for (const result of results) {
				const made = rowOf(result, ctx, resolve);
				if (!made) continue;
				const before = byPath.get(made.path);
				const row = before && sameRow(before, made) ? before : made;
				rows.push(row);
				kept.set(row.path, row);
			}
			byPath = kept;
		}
		last = { results, rows, ctx };
		return rows;
	};
};

/**
 * A finished search's items in the order the list had them: those still
 * found where they were, then the new ones, so a search run again as the
 * tree changes adds to the rows it had rather than reordering them all.
 */
export const classicyFindFilesKeepOrder = (
	before: readonly ClassicyFindFileResult[] | undefined,
	found: readonly ClassicyFindFileResult[],
): ClassicyFindFileResult[] => {
	if (!before || before.length === 0) return [...found];
	const byPath = new Map(found.map((r) => [r.path, r]));
	const kept: ClassicyFindFileResult[] = [];
	// The rows keep their objects by path (`createClassicyFindFilesRows`).
	for (const old of before) {
		const now = byPath.get(old.path);
		if (!now) continue;
		kept.push(now);
		byPath.delete(old.path);
	}
	for (const r of found) if (byPath.has(r.path)) kept.push(r);
	return kept;
};
