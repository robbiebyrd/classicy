import { describe, expect, it } from "vitest";
import { ClassicyIcons } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons";
import {
	type ClassicyFileSystemEntry,
	ClassicyFileSystemEntryFileType,
	withoutDerivedEntries,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import {
	buildRecentApplicationsFolder,
	buildRecentDocumentsFolder,
	RECENT_APPLICATIONS_FOLDER_NAME,
	RECENT_DOCUMENTS_FOLDER_NAME,
	withRecentItemsFolders,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemRecentItems";
import {
	type ClassicyStoreRecentItems,
	defaultClassicyRecentItemsState,
} from "@/SystemFolder/SystemResources/RecentItems/ClassicyRecentItems";

const recents = (
	items: ClassicyStoreRecentItems["items"],
	enabled?: boolean,
): ClassicyStoreRecentItems => ({
	...defaultClassicyRecentItemsState(),
	...(enabled === undefined ? {} : { enabled }),
	items,
});

const APPS = recents([
	{ kind: "application", appId: "Calculator.app", name: "Calculator", at: 3 },
	{ kind: "application", appId: "SimpleText.app", name: "SimpleText", at: 2 },
]);
const DOCS = recents([
	{
		kind: "document",
		path: "Macintosh HD:Documents:Memo",
		name: "Memo",
		at: 3,
	},
	{ kind: "document", path: "Macintosh HD:Desktop:Memo", name: "Memo", at: 2 },
]);

const driveTree = (): ClassicyFileSystemEntry => ({
	_type: ClassicyFileSystemEntryFileType.Directory,
	"Macintosh HD": { _type: ClassicyFileSystemEntryFileType.Drive },
});

describe("the Recent folders' icons", () => {
	it("gives each folder its own icon, stored as the core's URL for its key", () => {
		expect(buildRecentApplicationsFolder(APPS)._icon).toBe(
			ClassicyIcons.system.folders.recentApplications,
		);
		expect(buildRecentDocumentsFolder(DOCS)._icon).toBe(
			ClassicyIcons.system.folders.recentDocuments,
		);
	});

	// A core URL stands for its key (resolveClassicyIconImage), so Recent
	// Applications, drawn with the Applications folder's art, needs a file
	// of its own: one URL for both would draw a package's Applications
	// folder for it.
	it("names Recent Applications by a URL of its own, not the Applications folder's", () => {
		expect(ClassicyIcons.system.folders.recentApplications).not.toBe(
			ClassicyIcons.system.folders.applications,
		);
	});
});

describe("buildRecentApplicationsFolder", () => {
	it("lists each recent application as an app shortcut opening it, with no icon", () => {
		const folder = buildRecentApplicationsFolder(APPS);
		expect(folder._type).toBe(ClassicyFileSystemEntryFileType.Directory);
		expect(folder._readOnly).toBe(true);
		const calc = folder.Calculator as ClassicyFileSystemEntry;
		expect(calc._type).toBe(ClassicyFileSystemEntryFileType.AppShortcut);
		expect(calc._creator).toBe("Calculator.app");
		expect(calc._derived).toBe(true);
		// Placeholder: no own icon, so the browser draws the generic by-type one.
		expect("_icon" in calc).toBe(false);
		expect((folder.SimpleText as ClassicyFileSystemEntry)._creator).toBe(
			"SimpleText.app",
		);
	});

	it("ignores items of the other kind", () => {
		const folder = buildRecentApplicationsFolder(DOCS);
		expect(Object.keys(folder).filter((k) => !k.startsWith("_"))).toHaveLength(
			0,
		);
	});
});

describe("buildRecentDocumentsFolder", () => {
	it("lists each recent document as a file shortcut to its path, with no icon", () => {
		const folder = buildRecentDocumentsFolder(DOCS);
		const memo = folder.Memo as ClassicyFileSystemEntry;
		expect(memo._type).toBe(ClassicyFileSystemEntryFileType.FileShortcut);
		expect(memo._targetPath).toBe("Macintosh HD:Documents:Memo");
		expect(memo._derived).toBe(true);
		expect("_icon" in memo).toBe(false);
	});

	it("de-duplicates documents that share a name so none is lost", () => {
		const folder = buildRecentDocumentsFolder(DOCS);
		const names = Object.keys(folder).filter((k) => !k.startsWith("_"));
		expect(names).toHaveLength(2);
		const targets = names.map(
			(n) => (folder[n] as ClassicyFileSystemEntry)._targetPath,
		);
		expect(new Set(targets)).toEqual(
			new Set(["Macintosh HD:Documents:Memo", "Macintosh HD:Desktop:Memo"]),
		);
	});
});

describe("withRecentItemsFolders", () => {
	it("merges both folders into the first drive when each has items", () => {
		const both = recents([...APPS.items, ...DOCS.items]);
		const drive = withRecentItemsFolders(driveTree(), both)["Macintosh HD"];
		expect(
			(drive[RECENT_APPLICATIONS_FOLDER_NAME] as ClassicyFileSystemEntry)._type,
		).toBe(ClassicyFileSystemEntryFileType.Directory);
		expect(
			(drive[RECENT_DOCUMENTS_FOLDER_NAME] as ClassicyFileSystemEntry)._type,
		).toBe(ClassicyFileSystemEntryFileType.Directory);
		expect(
			(drive[RECENT_APPLICATIONS_FOLDER_NAME] as ClassicyFileSystemEntry)
				.Calculator,
		).toBeDefined();
	});

	it("adds only the folders that have items", () => {
		const drive = withRecentItemsFolders(driveTree(), APPS)["Macintosh HD"];
		expect(drive[RECENT_APPLICATIONS_FOLDER_NAME]).toBeDefined();
		// No recent documents in this fixture, so no Recent Documents folder.
		expect(drive[RECENT_DOCUMENTS_FOLDER_NAME]).toBeUndefined();
	});

	it("adds no folders when tracking is off", () => {
		const both = recents([...APPS.items, ...DOCS.items], false);
		const out = withRecentItemsFolders(driveTree(), both);
		expect(
			out["Macintosh HD"][RECENT_APPLICATIONS_FOLDER_NAME],
		).toBeUndefined();
		expect(out["Macintosh HD"][RECENT_DOCUMENTS_FOLDER_NAME]).toBeUndefined();
	});

	it("passes a tree through unchanged when there are no recent items", () => {
		expect(withRecentItemsFolders(driveTree(), recents([]))).toEqual(
			driveTree(),
		);
	});

	it("passes a tree with no drive through unchanged", () => {
		const tree: ClassicyFileSystemEntry = {
			_type: ClassicyFileSystemEntryFileType.Directory,
		};
		expect(withRecentItemsFolders(tree, APPS)).toBe(tree);
	});

	it("does not mutate the input tree", () => {
		const tree = driveTree();
		const before = structuredClone(tree);
		withRecentItemsFolders(tree, APPS);
		// The whole input tree is unchanged, not merely the derived folders:
		// any field the overlay touched by reference would show here.
		expect(tree).toEqual(before);
	});

	// A user's own (non-derived) Recent Applications folder with a real file
	// must survive the save: the overlay merges its derived entries in, but
	// the folder itself must stay non-derived, or `withoutDerivedEntries`
	// (the save) drops the whole folder and the user's file with it (#363).
	const treeWithUserRecentFolder = (): ClassicyFileSystemEntry => {
		const t = driveTree();
		t["Macintosh HD"][RECENT_APPLICATIONS_FOLDER_NAME] = {
			_type: ClassicyFileSystemEntryFileType.Directory,
			"My Notes.txt": { _type: ClassicyFileSystemEntryFileType.File },
		};
		return t;
	};

	it("keeps a user's own Recent folder and its files through the overlay and a save", () => {
		const folder = withRecentItemsFolders(treeWithUserRecentFolder(), APPS)[
			"Macintosh HD"
		][RECENT_APPLICATIONS_FOLDER_NAME] as ClassicyFileSystemEntry;
		// Non-derived, so the save keeps it; holds both the user's file and the
		// derived recent entries.
		expect(folder._derived).not.toBe(true);
		expect("My Notes.txt" in folder).toBe(true);
		expect("Calculator" in folder).toBe(true);
		// The save (strips derived entries): the folder and the user's file
		// remain, the derived recent entries are gone.
		const saved = withoutDerivedEntries(folder) as ClassicyFileSystemEntry;
		expect("My Notes.txt" in saved).toBe(true);
		expect("Calculator" in saved).toBe(false);
	});

	// A derived Recent folder already in the drive must be removed when its
	// list empties or tracking goes off, since applyDerivedTree only swaps the
	// whole tree in and does not strip stale derived entries itself.
	const treeWithDerivedRecent = (): ClassicyFileSystemEntry => {
		const t = driveTree();
		t["Macintosh HD"][RECENT_APPLICATIONS_FOLDER_NAME] = {
			_type: ClassicyFileSystemEntryFileType.Directory,
			_derived: true,
			Calculator: {
				_type: ClassicyFileSystemEntryFileType.AppShortcut,
				_derived: true,
			},
		};
		return t;
	};

	it("removes a stale derived Recent folder when the list is now empty", () => {
		const drive = withRecentItemsFolders(treeWithDerivedRecent(), recents([]))[
			"Macintosh HD"
		];
		expect(drive[RECENT_APPLICATIONS_FOLDER_NAME]).toBeUndefined();
	});

	it("removes a stale derived Recent folder when tracking is turned off", () => {
		const drive = withRecentItemsFolders(
			treeWithDerivedRecent(),
			recents([...APPS.items], false),
		)["Macintosh HD"];
		expect(drive[RECENT_APPLICATIONS_FOLDER_NAME]).toBeUndefined();
	});

	it("keeps a user's own non-derived folder of the same name, merging recents in", () => {
		const tree = driveTree();
		tree["Macintosh HD"][RECENT_DOCUMENTS_FOLDER_NAME] = {
			_type: ClassicyFileSystemEntryFileType.Directory,
			"My note": { _type: ClassicyFileSystemEntryFileType.File },
		};
		const folder = withRecentItemsFolders(tree, DOCS)["Macintosh HD"][
			RECENT_DOCUMENTS_FOLDER_NAME
		] as ClassicyFileSystemEntry;
		// The user's own file stays, and a recent document is added beside it.
		expect(folder["My note"]).toBeDefined();
		expect(folder.Memo).toBeDefined();
	});

	it("never hides a user's real file behind a same-named recent entry", () => {
		const tree = driveTree();
		tree["Macintosh HD"][RECENT_DOCUMENTS_FOLDER_NAME] = {
			_type: ClassicyFileSystemEntryFileType.Directory,
			Memo: { _type: ClassicyFileSystemEntryFileType.File },
		};
		const folder = withRecentItemsFolders(tree, DOCS)["Macintosh HD"][
			RECENT_DOCUMENTS_FOLDER_NAME
		] as ClassicyFileSystemEntry;
		// The user's real file wins over a recent shortcut of the same name.
		expect((folder.Memo as ClassicyFileSystemEntry)._type).toBe(
			ClassicyFileSystemEntryFileType.File,
		);
	});
});

describe("recent entry names that are not usable as child keys", () => {
	it("skips an application whose display name starts with _, holds the separator, or names a prototype member", () => {
		const folder = buildRecentApplicationsFolder(
			recents([
				{ kind: "application", appId: "a", name: "__proto__", at: 4 },
				{ kind: "application", appId: "b", name: "_hidden", at: 3 },
				{ kind: "application", appId: "c", name: "A:B", at: 2 },
				{ kind: "application", appId: "d", name: "Fine", at: 1 },
			]),
		);
		expect(Object.getPrototypeOf(folder)).toBe(Object.prototype);
		expect(Object.keys(folder).filter((k) => !k.startsWith("_"))).toEqual([
			"Fine",
		]);
	});

	it("skips a document whose name is unusable", () => {
		const folder = buildRecentDocumentsFolder(
			recents([
				{ kind: "document", path: "HD:x", name: "constructor", at: 2 },
				{ kind: "document", path: "HD:y", name: "ok.txt", at: 1 },
			]),
		);
		expect(Object.keys(folder).filter((k) => !k.startsWith("_"))).toEqual([
			"ok.txt",
		]);
	});
});
