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

/** A directory entry with the generic folder icon, read-only and derived. */
const recentFolder = (): ClassicyFileSystemEntry => ({
	_type: ClassicyFileSystemEntryFileType.Directory,
	_icon: classicyCoreIcon("system.folders.directory"),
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
): ClassicyFileSystemEntry => {
	const folder = recentFolder();
	const taken = new Set<string>();
	for (const item of recentItemsOfKind(recentItems, "application")) {
		if (item.appId === undefined) continue;
		const displayName = classicyAppIdentityFrom(overrides, item.appId, {
			name: item.name,
			icon: "",
		}).name;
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
): ClassicyFileSystemEntry => {
	const folder = recentFolder();
	const taken = new Set<string>();
	for (const item of recentItemsOfKind(recentItems, "document")) {
		if (item.path === undefined) continue;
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
): ClassicyFileSystemEntry => {
	// Tracking off: add no folders. Derived entries are never persisted and
	// each build starts from the stored tree, so nothing stale is left behind.
	if (recentItems?.enabled === false) return tree;
	const driveKey = Object.keys(tree).find(
		(key) => tree[key]?._type === ClassicyFileSystemEntryFileType.Drive,
	);
	if (!driveKey) return tree;
	const drive = tree[driveKey];

	// Each folder is added only when it would list something (or a user's own
	// non-derived children of the same name are there to keep), like the
	// Applications folder — so a desktop with no recent items keeps its tree.
	const hasChildren = (entry: ClassicyFileSystemEntry): boolean =>
		Object.keys(entry).some((key) => !key.startsWith("_"));
	const folderOrNone = (
		folderName: string,
		built: ClassicyFileSystemEntry,
	): ClassicyFileSystemEntry | undefined => {
		const merged = {
			...(withoutDerivedEntries(drive[folderName]) ?? {}),
			...built,
		};
		return hasChildren(merged) ? merged : undefined;
	};

	const apps = folderOrNone(
		RECENT_APPLICATIONS_FOLDER_NAME,
		buildRecentApplicationsFolder(recentItems, overrides),
	);
	const docs = folderOrNone(
		RECENT_DOCUMENTS_FOLDER_NAME,
		buildRecentDocumentsFolder(recentItems),
	);
	if (apps === undefined && docs === undefined) return tree;

	const nextDrive: ClassicyFileSystemEntry = { ...drive };
	if (apps !== undefined) nextDrive[RECENT_APPLICATIONS_FOLDER_NAME] = apps;
	if (docs !== undefined) nextDrive[RECENT_DOCUMENTS_FOLDER_NAME] = docs;
	return { ...tree, [driveKey]: nextDrive };
};
