import { CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID } from "@/Appearance/ClassicyAppearanceDefaults";
import { iconImageByType } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserUtils";
import {
	type ClassicyFileSystem,
	classicyFileSystemEntryKey,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { classicyCoreIcon } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemCoreIcon.internal";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { classicyDriveDisplayName } from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";

export type ClassicyFileDialogEntry = {
	/** Stable identifier within the volume. */
	id: string;
	/** Its name in the volume: the path segment that reaches it. */
	name: string;
	/**
	 * What the dialog shows in place of `name`, when it differs (a drive's
	 * shown name, `classicyDriveDisplayName`); `name` stays the segment.
	 */
	label?: string;
	kind: "folder" | "file";
	/** A ClassicyFileSystemEntryFileType value, or any app-specific string. */
	fileType?: string;
	icon?: string;
	/**
	 * When it was last modified, for Navigation Services' Date Modified
	 * column (Mac OS 8.5); a `Date`, or an ISO string or epoch milliseconds
	 * as a JSON-stored tree holds it. Optional: the column is empty without
	 * it.
	 */
	modified?: Date | string | number;
	/** Opaque payload handed back to the dialog's caller on selection. */
	meta?: Record<string, unknown>;
};

export type ClassicyFileDialogSaveFile = {
	data: string;
	/** A ClassicyFileSystemEntryFileType value, or any app-specific string. */
	fileType: string;
	icon?: string;
};

/** Options for {@link ClassicyFileDialogVolume.write}. */
export type ClassicyFileWriteOptions = {
	/**
	 * When false, the write is refused with a {@link ClassicyFileExistsError}
	 * if an entry already exists at the target path (the caller should prompt
	 * to replace). Defaults to true. A folder is never replaceable regardless.
	 */
	overwrite?: boolean;
};

/**
 * Thrown by a volume's `write` when it would clobber an existing entry it was
 * not allowed to: any folder, or a file when `overwrite` is false. The dialog
 * catches it to raise the Replace prompt instead of silently overwriting — the
 * check and the write happen synchronously inside `write`, so this also closes
 * the race where a second save creates the file between the listing and the
 * write.
 */
export class ClassicyFileExistsError extends Error {
	readonly entryKind: "file" | "folder";
	readonly entryName: string;
	constructor(name: string, entryKind: "file" | "folder") {
		super(`"${name}" already exists`);
		this.name = "ClassicyFileExistsError";
		this.entryKind = entryKind;
		this.entryName = name;
	}
}

export type ClassicyFileDialogVolume = {
	id: string;
	label: string;
	icon?: string;
	/**
	 * The shown name of the folder at `path` (non-empty), when it differs
	 * from its last segment (a drive's, `classicyDriveDisplayName`). Absent,
	 * the segment is shown.
	 */
	displayName?(path: string[]): string;
	/** Lazy listing of one folder; called on expand. */
	list(path: string[]): Promise<ClassicyFileDialogEntry[]>;
	/**
	 * Create or replace a file. Absent on read-only volumes. Rejects with a
	 * {@link ClassicyFileExistsError} when it may not overwrite the target.
	 */
	write?(
		path: string[],
		name: string,
		file: ClassicyFileDialogSaveFile,
		options?: ClassicyFileWriteOptions,
	): Promise<void>;
	/** Create a folder. Absent on read-only volumes. */
	mkDir?(path: string[], name: string): Promise<void>;
};

const FOLDER_TYPES = new Set<string>([
	ClassicyFileSystemEntryFileType.Drive,
	ClassicyFileSystemEntryFileType.Directory,
]);

const validDate = (value: unknown): value is Date | string | number =>
	(value instanceof Date ||
		typeof value === "string" ||
		typeof value === "number") &&
	!Number.isNaN(new Date(value).getTime());

function listFsChildren(
	fs: ClassicyFileSystem,
	segments: string[],
): ClassicyFileDialogEntry[] {
	const target =
		segments.length === 0 ? fs.fs : fs.resolve(segments.join(fs.separator));
	if (!target || typeof target !== "object") {
		return [];
	}
	return Object.entries(target)
		.filter(
			([name, value]) =>
				!name.startsWith("_") &&
				value !== null &&
				typeof value === "object" &&
				"_type" in value &&
				!value._invisible,
		)
		.map(([name, value]) => {
			const path = [...segments, name].join(fs.separator);
			// A drive is shown by its shown name (the startup disk's own,
			// else the active package's default); its key stays the segment.
			const label =
				segments.length === 0 ? classicyDriveDisplayName(fs, name) : name;
			return {
				id: path,
				name,
				...(label === name ? {} : { label }),
				kind: (FOLDER_TYPES.has(value._type) ? "folder" : "file") as
					| "folder"
					| "file",
				fileType: value._type as string,
				// The core's icon, drawn as the active package's by the list.
				icon:
					(value._icon as string) ??
					iconImageByType(value._type, CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID),
				// The file's own modified date, else its created one, as stored
				// (an ISO string once the tree round-trips through JSON).
				...(validDate(value._modifiedOn ?? value._createdOn)
					? { modified: value._modifiedOn ?? value._createdOn }
					: {}),
				meta: { classicyPath: path },
			};
		})
		.sort((a, b) =>
			a.kind === b.kind
				? (a.label ?? a.name).localeCompare(b.label ?? b.name)
				: a.kind === "folder"
					? -1
					: 1,
		);
}

function writeFsFile(
	fs: ClassicyFileSystem,
	segments: string[],
	name: string,
	file: ClassicyFileDialogSaveFile,
	overwrite: boolean,
) {
	const fullPath = [...segments, name].join(fs.separator);
	// Atomic collision check: fs.resolve and fs.writeFile below run
	// synchronously with no await between them, so no other save committing
	// concurrently can create the entry in the gap. This is what makes the
	// check-and-write race-free even though the dialog's earlier listing-based
	// check is not. A folder is never replaceable (writeFile would overwrite
	// the whole subtree with a file); a file is replaced only on overwrite.
	const existing = fs.resolve(fullPath);
	if (existing && typeof existing === "object" && "_type" in existing) {
		if (FOLDER_TYPES.has(existing._type as string)) {
			throw new ClassicyFileExistsError(name, "folder");
		}
		if (!overwrite) {
			throw new ClassicyFileExistsError(name, "file");
		}
	}
	const wrote = fs.writeFile(fullPath, file.data, {
		_type: file.fileType as ClassicyFileSystemEntryFileType,
		// The core's icon, so the stored file is the same under every package.
		_icon:
			file.icon ??
			iconImageByType(file.fileType, CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID),
	});
	if (!wrote) {
		// writeFile() refused the path (empty name, or a prototype-pollution-
		// prone segment) and silently wrote nothing — surface that as a
		// rejection so the dialog's error handling fires instead of treating
		// this as a successful save.
		throw new Error(`write refused for "${name}"`);
	}
}

/**
 * Confirm a folder actually landed as an own, enumerable child of its parent
 * after fs.mkDir(). fs.mkDir() has no name validation of its own: a segment
 * like "__proto__" makes ClassicyFileSystem's deepMerge assign it as the
 * child object's *prototype* (via the `__proto__` accessor) rather than an
 * own property, so the folder never actually becomes reachable — even though
 * a plain `fs.resolve(path)` would still (mis)resolve it through that same
 * accessor and look truthy. Checking hasOwnProperty on the parent avoids that
 * trap.
 */
function verifyDirCreated(
	fs: ClassicyFileSystem,
	parentSegments: string[],
	name: string,
) {
	const parent =
		parentSegments.length === 0
			? fs.fs
			: fs.resolve(parentSegments.join(fs.separator));
	// Own keys only (classicyFileSystemEntryKey checks Object.hasOwn first),
	// whatever the name's case: fs.mkDir keeps a folder already there under
	// another case. A file of that name is no folder: mkDir leaves it alone,
	// and the dialog must not enter it.
	const key =
		parent && typeof parent === "object"
			? classicyFileSystemEntryKey(parent, name)
			: undefined;
	const created = key === undefined ? undefined : parent[key];
	if (
		!created ||
		typeof created !== "object" ||
		!FOLDER_TYPES.has(created._type as string)
	) {
		throw new Error(`mkDir failed to create "${name}"`);
	}
}

/** The classic Desktop level: all mounted drives, then their contents. */
export function desktopVolume(
	fs: ClassicyFileSystem,
): ClassicyFileDialogVolume {
	return {
		id: "desktop",
		label: "Desktop",
		icon: classicyCoreIcon("system.mac"),
		displayName: (path) =>
			path.length === 1
				? classicyDriveDisplayName(fs, path[0] ?? "")
				: (path[path.length - 1] ?? ""),
		list: (path) => Promise.resolve(listFsChildren(fs, path)),
		write: async (path, name, file, options) => {
			writeFsFile(fs, path, name, file, options?.overwrite ?? true);
		},
		mkDir: async (path, name) => {
			fs.mkDir([...path, name].join(fs.separator));
			verifyDirCreated(fs, path, name);
		},
	};
}

/** A single classic drive rooted at its own top level. */
export function fileSystemVolume(
	fs: ClassicyFileSystem,
	drive: string,
): ClassicyFileDialogVolume {
	return {
		id: `fs-${drive}`,
		// Read when shown, so a rename or a package switch is followed.
		get label() {
			return classicyDriveDisplayName(fs, drive);
		},
		icon:
			(fs.resolve(drive)?._icon as string) ??
			classicyCoreIcon("system.drives.disk"),
		list: (path) => Promise.resolve(listFsChildren(fs, [drive, ...path])),
		write: async (path, name, file, options) => {
			writeFsFile(fs, [drive, ...path], name, file, options?.overwrite ?? true);
		},
		mkDir: async (path, name) => {
			fs.mkDir([drive, ...path, name].join(fs.separator));
			verifyDirCreated(fs, [drive, ...path], name);
		},
	};
}
