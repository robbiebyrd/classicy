import {
	CLASSICY_NO_APP_IDENTITY_OVERRIDES,
	type ClassicyAppIdentityOverrides,
	classicyAppIdentityFrom,
} from "@/Appearance/ClassicyAppIdentity";
import { classicyFreeDerivedEntryName } from "@/SystemFolder/SystemResources/File/ClassicyDerivedFolderPlaceholders.internal";
import { classicyCoreIcon } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemCoreIcon.internal";
import {
	type ClassicyFileSystemEntry,
	ClassicyFileSystemEntryFileType,
	withoutDerivedEntries,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import type {
	ClassicyRecentItem,
	ClassicyStoreRecentItems,
} from "@/SystemFolder/SystemResources/RecentItems/ClassicyRecentItems";

/**
 * The virtual "Recent Applications" and "Recent Documents" folders: derived
 * at read time from `System.Manager.Desktop.recentItems` (the same lists the
 * Apple menu's Recent Applications / Recent Documents submenus draw), merged
 * into the live file-system tree like the Applications and Extensions folders
 * (see `withApplicationsFolder`), and never persisted, so each always mirrors
 * the current lists. They sit at the drive root beside Applications, as the
 * issue asks ("a virtual filesystem folder, like the Applications Folder").
 *
 * The entries carry no `_icon`, so the file browser draws each the generic
 * by-type icon (`iconImageByType`) rather than the item's own icon — the
 * issue's "don't display the actual icons … but allow for that feature in the
 * future": setting `_icon` later is all a real-icon pass would need. An
 * application entry opens its app through `_creator` (as an Applications-folder
 * entry does); a document entry is a file shortcut to the document's path
 * (`_targetPath`), which Finder opens as it opens any shortcut.
 */
export const RECENT_APPLICATIONS_FOLDER_NAME = "Recent Applications";
export const RECENT_DOCUMENTS_FOLDER_NAME = "Recent Documents";

const recentItemsOfKind = (
	recentItems: ClassicyStoreRecentItems | undefined,
	kind: ClassicyRecentItem["kind"],
): ClassicyRecentItem[] =>
	(recentItems?.items ?? []).filter((item) => item.kind === kind);

/**
 * Whether a display name is usable as a child key in the tree. An entry's
 * children live beside its metadata on one object, so a name that starts with
 * `_` would read as metadata (and be skipped by the folder's own child scan),
 * one that holds the path separator would break Finder's pathing, and a name
 * that names an `Object.prototype` member (`__proto__`, `constructor`,
 * `prototype`) would write to the prototype rather than create a child. A
 * recent item whose name is one of those is simply left out of the folder.
 */
const isUsableRecentEntryName = (name: string, separator: string): boolean =>
	name.length > 0 &&
	!name.startsWith("_") &&
	!name.includes(separator) &&
	name !== "__proto__" &&
	name !== "constructor" &&
	name !== "prototype";

/** A directory entry with its own folder icon, read-only and derived. */
const recentFolder = (
	iconKey:
		| "system.folders.recentApplications"
		| "system.folders.recentDocuments",
): ClassicyFileSystemEntry => ({
	_type: ClassicyFileSystemEntryFileType.Directory,
	_icon: classicyCoreIcon(iconKey),
	_readOnly: true,
	_derived: true,
});

/**
 * The "Recent Applications" folder: one app-shortcut per recently opened
 * application, most recent first, keyed by the app's display name under
 * `overrides` (the active package's `apps`), de-duplicated so none drops out.
 */
export const buildRecentApplicationsFolder = (
	recentItems: ClassicyStoreRecentItems | undefined,
	overrides: ClassicyAppIdentityOverrides = CLASSICY_NO_APP_IDENTITY_OVERRIDES,
	separator = ":",
): ClassicyFileSystemEntry => {
	const folder = recentFolder("system.folders.recentApplications");
	const taken = new Set<string>();
	for (const item of recentItemsOfKind(recentItems, "application")) {
		if (item.appId === undefined) continue;
		const displayName = classicyAppIdentityFrom(overrides, item.appId, {
			name: item.name,
			icon: "",
		}).name;
		if (!isUsableRecentEntryName(displayName, separator)) continue;
		const name = classicyFreeDerivedEntryName(displayName, (candidate) =>
			taken.has(candidate),
		);
		taken.add(name);
		folder[name] = {
			_type: ClassicyFileSystemEntryFileType.AppShortcut,
			_creator: item.appId,
			_readOnly: true,
			_nameLocked: true,
			_derived: true,
		};
	}
	return folder;
};

/**
 * The "Recent Documents" folder: one file shortcut per recently opened
 * document, most recent first, keyed by the name it was opened under and
 * pointing at its path (`_targetPath`).
 */
export const buildRecentDocumentsFolder = (
	recentItems: ClassicyStoreRecentItems | undefined,
	separator = ":",
): ClassicyFileSystemEntry => {
	const folder = recentFolder("system.folders.recentDocuments");
	const taken = new Set<string>();
	for (const item of recentItemsOfKind(recentItems, "document")) {
		if (item.path === undefined) continue;
		if (!isUsableRecentEntryName(item.name, separator)) continue;
		const name = classicyFreeDerivedEntryName(item.name, (candidate) =>
			taken.has(candidate),
		);
		taken.add(name);
		folder[name] = {
			_type: ClassicyFileSystemEntryFileType.FileShortcut,
			_targetPath: item.path,
			_readOnly: true,
			_nameLocked: true,
			_derived: true,
		};
	}
	return folder;
};

/**
 * Returns a copy of `tree` with the derived Recent Applications and Recent
 * Documents folders merged into its first drive, beside Applications. Any
 * non-derived children of a folder of the same name (a user's own files)
 * are kept. With recent-items tracking off (`recentItems.enabled === false`)
 * the folders are dropped. The input tree is not mutated; a tree with no
 * drive passes through unchanged.
 */
export const withRecentItemsFolders = (
	tree: ClassicyFileSystemEntry,
	recentItems: ClassicyStoreRecentItems | undefined,
	overrides: ClassicyAppIdentityOverrides = CLASSICY_NO_APP_IDENTITY_OVERRIDES,
	separator = ":",
): ClassicyFileSystemEntry => {
	const driveKey = Object.keys(tree).find(
		(key) => tree[key]?._type === ClassicyFileSystemEntryFileType.Drive,
	);
	if (!driveKey) return tree;
	const drive = tree[driveKey];

	// Start from the drive with any previously-derived Recent folder removed:
	// `applyDerivedTree` only swaps the whole tree in, it does not itself strip
	// stale derived entries, so turning tracking off or emptying a list must
	// remove the folder here, or it would linger. A user's own non-derived
	// folder of the same name is kept and merged into below.
	const baseDrive: ClassicyFileSystemEntry = { ...drive };
	let removed = false;
	for (const folderName of [
		RECENT_APPLICATIONS_FOLDER_NAME,
		RECENT_DOCUMENTS_FOLDER_NAME,
	]) {
		if (baseDrive[folderName]?._derived === true) {
			delete baseDrive[folderName];
			removed = true;
		}
	}
	const strippedTree = (): ClassicyFileSystemEntry =>
		removed ? { ...tree, [driveKey]: baseDrive } : tree;

	// Tracking off: add no folders (only the strip above applies).
	if (recentItems?.enabled === false) return strippedTree();

	// Each folder is added only when it would list something (or a user's own
	// non-derived children of the same name are there to keep), like the
	// Applications folder — so a desktop with no recent items keeps its tree.
	const hasChildren = (entry: ClassicyFileSystemEntry): boolean =>
		Object.keys(entry).some((key) => !key.startsWith("_"));
	const folderOrNone = (
		folderName: string,
		built: ClassicyFileSystemEntry,
	): ClassicyFileSystemEntry | undefined => {
		// The user's own (non-derived) children spread last, so a real file is
		// never hidden by a recent entry that happens to share its name.
		// A non-derived user folder of this name survived the strip above
		// (undefined means none).
		const userFolder = baseDrive[folderName];
		const merged = {
			...built,
			...(withoutDerivedEntries(userFolder) ?? {}),
		};
		// `built` carries `_derived: true` and a user folder has no `_derived`
		// key to override it, so when the user has their own folder of this
		// name clear the flag, or the save drops the whole folder (the user's
		// real files included) as a derived entry; the derived recent entries
		// inside are still stripped on save, and a pure overlay stays derived
		// and is stripped whole (#363).
		if (userFolder !== undefined) delete merged._derived;
		return hasChildren(merged) ? merged : undefined;
	};

	const apps = folderOrNone(
		RECENT_APPLICATIONS_FOLDER_NAME,
		buildRecentApplicationsFolder(recentItems, overrides, separator),
	);
	const docs = folderOrNone(
		RECENT_DOCUMENTS_FOLDER_NAME,
		buildRecentDocumentsFolder(recentItems, separator),
	);
	if (apps === undefined && docs === undefined) return strippedTree();

	const nextDrive: ClassicyFileSystemEntry = { ...baseDrive };
	if (apps !== undefined) nextDrive[RECENT_APPLICATIONS_FOLDER_NAME] = apps;
	if (docs !== undefined) nextDrive[RECENT_DOCUMENTS_FOLDER_NAME] = docs;
	return { ...tree, [driveKey]: nextDrive };
};
