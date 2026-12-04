import { useCallback, useMemo, useSyncExternalStore } from "react";
import { subscribeClassicyActiveAppearancePackage } from "@/Appearance/ClassicyActiveAppearancePackage.internal";
import type { ClassicyStartupDiskNameDeclaration } from "@/Appearance/ClassicyAppearancePackage";
import { getRegisteredClassicyAppearancePackageOrDefault } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { getClassicyAssetPackageSource } from "@/Appearance/ClassicyAssetPackageSource.internal";
import {
	type ClassicyFileSystem,
	subscribeClassicyFileSystem,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

// Store-free, so reducers and message writers may import it (the rule of
// ClassicyAppIdentity.ts): the active package id comes through the
// `.internal` source the store connects.

/**
 * The startup disk's key in the default file system (`DefaultFSContent`).
 * Paths keep it whatever the disk is called: `"Macintosh HD:Documents"`.
 * While the disk is stored under this key and carries no
 * `_volumeName`, it has no name of its own, and the active package's
 * default is shown (`startupDiskName`).
 */
export const CLASSICY_STARTUP_DISK_KEY = "Macintosh HD";

/** The startup disk's name while it has none and no package declares one. */
export const CLASSICY_DEFAULT_STARTUP_DISK_NAME = "Macintosh HD";

/** The `{name}` placeholder in a package's `startupDiskName.labeled`. */
export const CLASSICY_STARTUP_DISK_NAME_PLACEHOLDER = "{name}";

const CORE_DECLARATION: Readonly<ClassicyStartupDiskNameDeclaration> =
	Object.freeze({ default: CLASSICY_DEFAULT_STARTUP_DISK_NAME });

/**
 * The active (or given) package's `startupDiskName`, else the core's
 * (`"Macintosh HD"`, the user's name shown as typed). Store-free.
 */
export const getClassicyStartupDiskNameDeclaration = (
	packageId?: string,
): Readonly<ClassicyStartupDiskNameDeclaration> =>
	getRegisteredClassicyAppearancePackageOrDefault(
		packageId ?? getClassicyAssetPackageSource()?.getId(),
	)?.startupDiskName ?? CORE_DECLARATION;

/** The startup disk's key: the first drive at the root of the tree, if any. */
const startupDiskKey = (fs: ClassicyFileSystem): string | undefined =>
	Object.keys(fs.filterByType("", ClassicyFileSystemEntryFileType.Drive))[0];

/**
 * The name the user (or the host) gave the startup disk, or undefined while
 * it has none. Its `_volumeName` when set (a rename stores it there, never
 * moving the entry; `""` is a name cleared on a disk stored under another
 * key), else its key when that is not `CLASSICY_STARTUP_DISK_KEY`: a host's
 * `defaultFileSystem` that names its disk otherwise, or a disk renamed by an
 * older build, which moved the entry. Pure.
 */
export const classicyStartupDiskOwnName = (
	fs: ClassicyFileSystem,
	disk: string | undefined = startupDiskKey(fs),
): string | undefined => {
	if (disk === undefined) return undefined;
	const stored = (fs.resolve(disk) as { _volumeName?: unknown } | undefined)
		?._volumeName;
	if (typeof stored === "string") return stored === "" ? undefined : stored;
	return disk === CLASSICY_STARTUP_DISK_KEY ? undefined : disk;
};

/** `own` as `declaration` shows it: its default while unnamed, else `labeled`. */
export const classicyStartupDiskNameFrom = (
	declaration: Readonly<ClassicyStartupDiskNameDeclaration>,
	own: string | undefined,
): string => {
	if (own === undefined) return declaration.default;
	return declaration.labeled === undefined
		? own
		: declaration.labeled.replace(CLASSICY_STARTUP_DISK_NAME_PLACEHOLDER, own);
};

/**
 * How a drive is named where it is shown: the startup disk by its own name
 * (`classicyStartupDiskOwnName`) as the active (or given) package shows it,
 * or the package's default while it has none (Platinum's and System 7's
 * "Macintosh HD", Windows 98's "(C:)", a named one "<name> (C:)"); any
 * other drive by its key. Display only: paths, analytics and stored state
 * keep the key. Store-free; components use `useClassicyVolumeNames`.
 */
export const classicyDriveDisplayName = (
	fs: ClassicyFileSystem,
	drive: string,
	packageId?: string,
): string => {
	const disk = startupDiskKey(fs);
	if (drive !== disk) return drive;
	return classicyStartupDiskNameFrom(
		getClassicyStartupDiskNameDeclaration(packageId),
		classicyStartupDiskOwnName(fs, disk),
	);
};

/**
 * The name of the item at `path` as shown: its last component, or the
 * drive's shown name for a drive's path (`classicyDriveDisplayName`).
 */
export const classicyItemDisplayName = (
	fs: ClassicyFileSystem,
	path: string,
	packageId?: string,
): string => {
	const parts = path.split(fs.separator);
	return parts.length === 1
		? classicyDriveDisplayName(fs, path, packageId)
		: (parts[parts.length - 1] ?? path);
};

/**
 * `path` as shown: its first component the drive's shown name
 * (`classicyDriveDisplayName`), the rest as stored, joined by `separator`
 * (the file system's by default).
 */
export const classicyDisplayPath = (
	fs: ClassicyFileSystem,
	path: string,
	packageId?: string,
	separator: string = fs.separator,
): string => {
	if (path === "") return path;
	const parts = path.split(fs.separator);
	parts[0] = classicyDriveDisplayName(fs, parts[0] ?? "", packageId);
	return parts.join(separator);
};

/**
 * The text a rename of the startup disk starts from: its own name, else,
 * under a package that shows a name labeled (Windows 98's "<name> (C:)"),
 * nothing, as Windows edits an unlabeled drive's label from empty; else the
 * package's default.
 */
export const classicyStartupDiskEditName = (
	fs: ClassicyFileSystem,
	packageId?: string,
): string => {
	const own = classicyStartupDiskOwnName(fs);
	if (own !== undefined) return own;
	const declaration = getClassicyStartupDiskNameDeclaration(packageId);
	return declaration.labeled === undefined ? declaration.default : "";
};

/** Whether `path` is the startup disk's own path. */
export const isClassicyStartupDiskPath = (
	fs: ClassicyFileSystem,
	path: string,
): boolean => path !== "" && path === startupDiskKey(fs);

/**
 * Name the startup disk `name`: stored as its `_volumeName` through
 * `fs.setMetadata` (journaled), never moving the entry, so no path changes
 * and the name stays with the file system's storage, whatever the theme or
 * package. An empty name, or the active package's default name, clears it:
 * the key is removed on a disk stored under `CLASSICY_STARTUP_DISK_KEY`,
 * and `""` is stored on one under another key (whose key would otherwise
 * be its name). Returns whether the shown name may have changed. The name's
 * rules are the caller's (`renameClassicyFileSystemItem`).
 */
export const setClassicyStartupDiskName = (
	fs: ClassicyFileSystem,
	name: string,
	packageId?: string,
): boolean => {
	const disk = startupDiskKey(fs);
	if (disk === undefined) return false;
	const trimmed = name.trim();
	const clears =
		trimmed === "" ||
		trimmed === getClassicyStartupDiskNameDeclaration(packageId).default;
	const next = clears ? undefined : name;
	if (classicyStartupDiskOwnName(fs, disk) === next) return false;
	return fs.setMetadata(disk, {
		_volumeName: clears
			? disk === CLASSICY_STARTUP_DISK_KEY
				? undefined
				: ""
			: name,
	});
};

const getActivePackageId = (): string | undefined =>
	getClassicyAssetPackageSource()?.getId();

/** What `useClassicyVolumeNames` hands back, bound to one file system. */
export type ClassicyVolumeNames = {
	/** `classicyDriveDisplayName` for the active package. */
	drive: (drive: string) => string;
	/** `classicyItemDisplayName` for the active package. */
	item: (path: string) => string;
	/** `classicyDisplayPath` for the active package. */
	path: (path: string, separator?: string) => string;
	/** The startup disk's shown name. */
	startupDisk: string | undefined;
};

/**
 * The volume names as the active package shows them, live: re-made when
 * the package changes, when `fs` changes, and when the startup disk's shown
 * name changes in its tree (a rename through any instance).
 */
export const useClassicyVolumeNames = (
	fs: ClassicyFileSystem,
): ClassicyVolumeNames => {
	const packageId = useSyncExternalStore(
		subscribeClassicyActiveAppearancePackage,
		getActivePackageId,
		getActivePackageId,
	);
	// The startup disk's shown name, read again when the tree changes (a
	// rename through any instance), so a view handed the same `fs` follows.
	const subscribeTree = useCallback(
		(listener: () => void) =>
			subscribeClassicyFileSystem(fs.storageKey, listener),
		[fs.storageKey],
	);
	const readStartupDisk = useCallback(() => {
		const key = startupDiskKey(fs);
		return key === undefined
			? undefined
			: classicyDriveDisplayName(fs, key, packageId);
	}, [fs, packageId]);
	const startupDisk = useSyncExternalStore(
		subscribeTree,
		readStartupDisk,
		readStartupDisk,
	);
	const disk = startupDiskKey(fs);
	const drive = useCallback(
		(d: string) =>
			d === disk && startupDisk !== undefined
				? startupDisk
				: classicyDriveDisplayName(fs, d, packageId),
		[fs, disk, startupDisk, packageId],
	);
	return useMemo(
		() => ({
			drive,
			item: (path: string) => {
				const parts = path.split(fs.separator);
				return parts.length === 1
					? drive(path)
					: (parts[parts.length - 1] ?? path);
			},
			path: (path: string, separator: string = fs.separator) => {
				if (path === "") return path;
				const parts = path.split(fs.separator);
				parts[0] = drive(parts[0] ?? "");
				return parts.join(separator);
			},
			startupDisk,
		}),
		[drive, fs.separator, startupDisk],
	);
};
