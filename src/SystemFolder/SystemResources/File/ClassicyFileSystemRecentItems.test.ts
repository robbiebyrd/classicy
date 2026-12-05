import { describe, expect, it } from "vitest";
import {
	type ClassicyFileSystemEntry,
	ClassicyFileSystemEntryFileType,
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
		withRecentItemsFolders(tree, APPS);
		expect(
			tree["Macintosh HD"][RECENT_APPLICATIONS_FOLDER_NAME],
		).toBeUndefined();
	});
});
