import { useCallback, useSyncExternalStore } from "react";
import { subscribeClassicyActiveAppearancePackage } from "@/Appearance/ClassicyActiveAppearancePackage.internal";
import { getClassicyAssetPackageSource } from "@/Appearance/ClassicyAssetPackageSource.internal";
import {
	classicyDriveForLetter,
	classicyDriveKeys,
	classicyDriveLetter,
	getClassicyPathDisplayDeclaration,
} from "@/SystemFolder/SystemResources/File/ClassicyDriveLetters.internal";
import {
	type ClassicyFileSystem,
	subscribeClassicyFileSystem,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { classicyDriveDisplayName } from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";
import { CLASSICY_TRASH_PATH } from "@/SystemFolder/SystemResources/File/ClassicyTrash";
import { classicyTrashDisplayName } from "@/SystemFolder/SystemResources/File/ClassicyTrashName";

// How a path is written where a person reads it (the package's
// `pathDisplay`), and read back from what a person types. Display only:
// every stored path, action, window id, journal entry and analytics payload
// keeps the file system's own form (`Macintosh HD:Documents:Report.txt`,
// `fs.separator`). Store-free, so message writers and reducers may import
// it: the active package id comes through the `.internal` source the store
// connects.

/** What a shown path's first part is: a drive's root, or another root entry's shown name. */
const shownRoot = (
	fs: ClassicyFileSystem,
	head: string,
	packageId: string | undefined,
): string =>
	head === CLASSICY_TRASH_PATH
		? classicyTrashDisplayName(packageId)
		: classicyDriveDisplayName(fs, head, packageId);

/**
 * `path` (the file system's form) as `packageId`'s package (the active one
 * by default) writes it for a person: its parts apart by the package's
 * `pathDisplay.separator` (else `fs.separator`), starting with the drive's
 * shown name (`classicyDriveDisplayName`: Platinum's and System 7's
 * `Macintosh HD:Documents:Report.txt`, a renamed disk's `Work:Documents`),
 * or, under `pathDisplay.root` `"driveLetter"`, with its letter and a
 * colon (Windows 98's `C:\Documents\Report.txt`; a drive alone `C:\`). The
 * Trash's root is its shown name. Pure.
 */
export const formatClassicyDisplayPath = (
	fs: ClassicyFileSystem,
	path: string,
	packageId?: string,
): string => {
	if (path === "") return path;
	const declaration = getClassicyPathDisplayDeclaration(packageId);
	const separator = declaration.separator ?? fs.separator;
	const parts = path.split(fs.separator);
	const head = parts[0] ?? "";
	const letter =
		declaration.root === "driveLetter"
			? classicyDriveLetter(fs, head)
			: undefined;
	if (letter !== undefined)
		return parts.length === 1
			? `${letter}${separator}`
			: [letter, ...parts.slice(1)].join(separator);
	parts[0] = shownRoot(fs, head, packageId);
	return parts.join(separator);
};

/** `text` split on each of `separators`, empty parts dropped. */
const splitOn = (text: string, separators: readonly string[]): string[] => {
	let parts = [text];
	for (const separator of separators)
		parts = parts.flatMap((part) => part.split(separator));
	return parts.filter((part) => part !== "");
};

/** The root entry (a drive, the Trash) a shown first part names, in any case, an exact match first. */
const rootNamed = (
	fs: ClassicyFileSystem,
	shown: string,
	packageId: string | undefined,
): string | undefined => {
	const roots = [...classicyDriveKeys(fs)];
	if (fs.resolve(CLASSICY_TRASH_PATH)) roots.push(CLASSICY_TRASH_PATH);
	const names = (root: string) => [shownRoot(fs, root, packageId), root];
	const exact = roots.find((root) => names(root).includes(shown));
	if (exact !== undefined) return exact;
	const lower = shown.toLocaleLowerCase();
	return roots.find((root) =>
		names(root).some((name) => name.toLocaleLowerCase() === lower),
	);
};

/**
 * The file system's path for `text`, a path typed as `packageId`'s package
 * (the active one by default) writes one (`formatClassicyDisplayPath`):
 * under `pathDisplay.root` `"driveLetter"`, a drive letter and a colon,
 * either case, then the parts apart by the package's separator or `/`
 * (`c:\documents\Report.txt`, `C:` and `C:\` the drive alone); otherwise
 * the root's shown name (or its key, in any case) and the parts apart by
 * the package's separator. Surrounding spaces and double quotes are
 * dropped. Undefined when the text names no root, or a part holds the file
 * system's separator. Whether the item exists is the caller's to check
 * (`fs.resolve` finds it in any case). Pure.
 */
export const parseClassicyDisplayPath = (
	fs: ClassicyFileSystem,
	text: string,
	packageId?: string,
): string | undefined => {
	let trimmed = text.trim();
	if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"'))
		trimmed = trimmed.slice(1, -1).trim();
	if (trimmed === "") return undefined;
	const declaration = getClassicyPathDisplayDeclaration(packageId);
	const separator = declaration.separator ?? fs.separator;
	let root: string | undefined;
	let rest: string[];
	const lettered =
		declaration.root === "driveLetter"
			? /^([A-Za-z]:)(.*)$/s.exec(trimmed)
			: null;
	if (lettered) {
		root = classicyDriveForLetter(fs, lettered[1] as string);
		rest = splitOn(lettered[2] as string, [separator, "/"]);
	} else {
		const parts = splitOn(trimmed, [separator]);
		root =
			parts[0] === undefined ? undefined : rootNamed(fs, parts[0], packageId);
		rest = parts.slice(1);
	}
	if (root === undefined) return undefined;
	if (separator !== fs.separator && rest.some((p) => p.includes(fs.separator)))
		return undefined;
	return [root, ...rest].join(fs.separator);
};

const getActivePackageId = (): string | undefined =>
	getClassicyAssetPackageSource()?.getId();

/**
 * `formatClassicyDisplayPath` for `fs` and the active package, live: a new
 * function when the package changes or the drives' shown names do (a
 * rename, a drive added), so a component re-renders its shown paths.
 */
export const useClassicyDisplayPath = (
	fs: ClassicyFileSystem,
): ((path: string) => string) => {
	const packageId = useSyncExternalStore(
		subscribeClassicyActiveAppearancePackage,
		getActivePackageId,
		getActivePackageId,
	);
	const subscribeTree = useCallback(
		(listener: () => void) =>
			subscribeClassicyFileSystem(fs.storageKey, listener),
		[fs.storageKey],
	);
	// The roots as shown, one string, so a change elsewhere in the tree
	// keeps the function.
	const readRoots = useCallback(
		() =>
			classicyDriveKeys(fs)
				.map((drive) => formatClassicyDisplayPath(fs, drive, packageId))
				.join("\u0000"),
		[fs, packageId],
	);
	const roots = useSyncExternalStore(subscribeTree, readRoots, readRoots);
	// biome-ignore lint/correctness/useExhaustiveDependencies: `roots` re-makes it when a drive's shown root changes
	return useCallback(
		(path: string) => formatClassicyDisplayPath(fs, path, packageId),
		[fs, packageId, roots],
	);
};
