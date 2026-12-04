// The engine pieces Windows 98's Find: All Files adds to Find File's
// (finder round 5): the Named field's names and wildcards, Containing text
// with Options ▸ Case Sensitive, a date range, Size is At least / At most,
// and Look in a folder with or without its subfolders.
import { describe, expect, it } from "vitest";
import {
	type ClassicyFindCriterion,
	classicyFindCriterionMatches,
	classicyFindNameSpecMatches,
	classicyFindNameSpecs,
} from "@/SystemFolder/FindFile/ClassicyFindCriteria";
import {
	classicyFindFolderLocation,
	classicyFindLocationFolder,
	searchClassicyFileSystem,
} from "@/SystemFolder/FindFile/ClassicyFindFileSearch";
import {
	type ClassicyFindFilesForm,
	classicyFindFilesCriteria,
	classicyFindFilesDate,
	classicyFindFilesFound,
	classicyFindFilesLocalDrives,
	classicyFindFilesSize,
	classicyFindFilesTitle,
} from "@/SystemFolder/FindFile/ClassicyFindFilesOrFolders";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import {
	type ClassicyFileSystemEntry,
	ClassicyFileSystemEntryFileType as T,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

const file = (extra: Partial<ClassicyFileSystemEntry> = {}) =>
	({ _type: T.TextFile, ...extra }) as ClassicyFileSystemEntry;
const row = (
	key: ClassicyFindCriterion["key"],
	operator: string,
	value: string,
): ClassicyFindCriterion => ({ key, operator, value });

describe("a Named field's names", () => {
	it("splits at semicolons and commas, keeping a quoted name whole", () => {
		expect(classicyFindNameSpecs(" plan; *.txt , read me ")).toEqual([
			"plan",
			"*.txt",
			"read me",
		]);
		expect(classicyFindNameSpecs('"a;b", c')).toEqual(["a;b", "c"]);
		expect(classicyFindNameSpecs(" ; ")).toEqual([]);
	});

	it("finds a plain name within an item's name, case aside", () => {
		expect(classicyFindNameSpecMatches("Project Plan.txt", "plan")).toBe(true);
		expect(classicyFindNameSpecMatches("Read Me.txt", "plan")).toBe(false);
	});

	it("matches a wildcard name against the whole name", () => {
		expect(classicyFindNameSpecMatches("Plan.txt", "*.TXT")).toBe(true);
		expect(classicyFindNameSpecMatches("Plan.txt.bak", "*.txt")).toBe(false);
		expect(classicyFindNameSpecMatches("Plan1.txt", "plan?.txt")).toBe(true);
		expect(classicyFindNameSpecMatches("Plan12.txt", "plan?.txt")).toBe(false);
		// Regular-expression characters are themselves.
		expect(classicyFindNameSpecMatches("a+b (1).txt", "a+b (?).txt")).toBe(
			true,
		);
		// MS-DOS's *.* is every name, one with no period too.
		expect(classicyFindNameSpecMatches("Utilities", "*.*")).toBe(true);
	});

	it("matches any of several names, and every item with none", () => {
		expect(classicyFindNameSpecMatches("Notes.doc", "*.txt;*.doc")).toBe(true);
		expect(classicyFindNameSpecMatches("Notes.doc", "")).toBe(true);
	});

	it("is the name row's matchesSpec operator", () => {
		const item = { name: "Plan.txt", entry: file() };
		expect(
			classicyFindCriterionMatches(item, row("name", "matchesSpec", "*.txt")),
		).toBe(true);
		expect(
			classicyFindCriterionMatches(item, row("name", "matchesSpec", "*.doc")),
		).toBe(false);
	});
});

describe("Containing text, Size is and the date range", () => {
	it("contains text case aside, or as typed under Case Sensitive", () => {
		const item = { name: "a.txt", entry: file(), text: "Hello World" };
		expect(
			classicyFindCriterionMatches(item, row("contents", "contain", "hello")),
		).toBe(true);
		expect(
			classicyFindCriterionMatches(
				item,
				row("contents", "containCase", "hello"),
			),
		).toBe(false);
		expect(
			classicyFindCriterionMatches(
				item,
				row("contents", "containCase", "Hello"),
			),
		).toBe(true);
	});

	it("takes At least and At most as inclusive limits in KB", () => {
		const item = { name: "a.txt", entry: file(), size: 2048 };
		expect(
			classicyFindCriterionMatches(item, row("size", "atLeast", "2")),
		).toBe(true);
		expect(classicyFindCriterionMatches(item, row("size", "atMost", "2"))).toBe(
			true,
		);
		expect(
			classicyFindCriterionMatches(item, row("size", "atLeast", "3")),
		).toBe(false);
		expect(classicyFindCriterionMatches(item, row("size", "atMost", "1"))).toBe(
			false,
		);
	});

	it("finds a date between two days, both included", () => {
		const on = (iso: string) => ({
			name: "a.txt",
			entry: file({ _modifiedOn: iso as unknown as Date }),
			timeZoneOffsetMinutes: 0,
		});
		const between = row("dateModified", "between", "2023-03-10..2023-03-15");
		expect(
			classicyFindCriterionMatches(on("2023-03-10T00:00:00Z"), between),
		).toBe(true);
		expect(
			classicyFindCriterionMatches(on("2023-03-15T23:59:00Z"), between),
		).toBe(true);
		expect(
			classicyFindCriterionMatches(on("2023-03-16T00:00:00Z"), between),
		).toBe(false);
		expect(
			classicyFindCriterionMatches(on("2023-03-09T23:59:00Z"), between),
		).toBe(false);
	});
});

let counter = 0;
const makeFs = () =>
	new ClassicyFileSystem(`test-find-windows-${++counter}`, {
		"Macintosh HD": {
			_type: T.Drive,
			Documents: {
				_type: T.Directory,
				"Plan.txt": { _type: T.TextFile },
				Projects: {
					_type: T.Directory,
					"Plan.txt": { _type: T.TextFile },
				},
			},
			"Plan.txt": { _type: T.TextFile },
		},
	} as never);

describe("Look in a folder", () => {
	it("names the folder", () => {
		const location = classicyFindFolderLocation("Macintosh HD:Documents");
		expect(classicyFindLocationFolder(location)).toBe("Macintosh HD:Documents");
		expect(classicyFindLocationFolder("all")).toBeUndefined();
	});

	it("searches what is in it, with its subfolders or without", async () => {
		const fs = makeFs();
		const criteria = [row("name", "matchesSpec", "plan")];
		const location = classicyFindFolderLocation("Macintosh HD:Documents");
		const deep = await searchClassicyFileSystem(fs, { location, criteria });
		expect(deep.map((r) => r.path).sort()).toEqual([
			"Macintosh HD:Documents:Plan.txt",
			"Macintosh HD:Documents:Projects:Plan.txt",
		]);
		const flat = await searchClassicyFileSystem(fs, {
			location,
			criteria,
			subfolders: false,
		});
		expect(flat.map((r) => r.path)).toEqual([
			"Macintosh HD:Documents:Plan.txt",
		]);
	});

	it("finds nothing in a folder that is gone", async () => {
		const results = await searchClassicyFileSystem(makeFs(), {
			location: classicyFindFolderLocation("Macintosh HD:Nowhere"),
			criteria: [row("name", "matchesSpec", "")],
		});
		expect(results).toEqual([]);
	});
});

describe("Find: All Files' text and rows", () => {
	const form = (
		over: Partial<ClassicyFindFilesForm> = {},
	): ClassicyFindFilesForm => ({
		named: "",
		containing: "",
		caseSensitive: false,
		byDate: false,
		dateField: "modified",
		dateRange: "months",
		from: "2026-12-01",
		to: "2026-12-02",
		months: 1,
		days: 1,
		ofType: "",
		sizeOperator: "",
		sizeKb: 0,
		...over,
	});

	it("titles the window as shell32's strings 9236 to 9246 do", () => {
		expect(classicyFindFilesTitle(form(), "")).toBe("Find: All Files");
		expect(classicyFindFilesTitle(form({ named: "plan" }), "")).toBe(
			"Find: Files named plan",
		);
		expect(
			classicyFindFilesTitle(form({ named: "plan", containing: "big" }), ""),
		).toBe("Find: Files named plan containing text big");
		expect(
			classicyFindFilesTitle(form({ ofType: "text_file" }), "Text Document"),
		).toBe("Find: Files of type Text Document");
		expect(classicyFindFilesTitle(form({ containing: "x" }), "")).toBe(
			"Find: Files containing text x",
		);
	});

	it("asks for the names, text, dates, type and size the pages hold", () => {
		expect(classicyFindFilesCriteria(form(), "2026-12-02")).toEqual([
			{ key: "name", operator: "matchesSpec", value: "" },
		]);
		expect(
			classicyFindFilesCriteria(
				form({
					named: "*.txt",
					containing: "Big",
					caseSensitive: true,
					byDate: true,
					dateField: "created",
					dateRange: "months",
					months: 1,
					ofType: "text_file",
					sizeOperator: "atLeast",
					sizeKb: 4,
				}),
				"2026-03-31",
			),
		).toEqual([
			{ key: "name", operator: "matchesSpec", value: "*.txt" },
			{ key: "contents", operator: "containCase", value: "Big" },
			// A month before March 31: the end of February.
			{
				key: "dateCreated",
				operator: "between",
				value: "2026-02-28..2026-03-31",
			},
			{ key: "fileType", operator: "is", value: "text_file" },
			{ key: "size", operator: "atLeast", value: "4" },
		]);
		expect(
			classicyFindFilesCriteria(
				form({ byDate: true, dateRange: "days", days: 3 }),
				"2026-12-02",
			),
		).toContainEqual({
			key: "dateModified",
			operator: "between",
			value: "2026-11-29..2026-12-02",
		});
		// between, either order; Last accessed asks for nothing.
		expect(
			classicyFindFilesCriteria(
				form({
					byDate: true,
					dateRange: "between",
					from: "2026-12-05",
					to: "2026-12-01",
				}),
				"2026-12-02",
			),
		).toContainEqual({
			key: "dateModified",
			operator: "between",
			value: "2026-12-01..2026-12-05",
		});
		expect(
			classicyFindFilesCriteria(
				form({ byDate: true, dateField: "accessed" }),
				"2026-12-02",
			),
		).toHaveLength(1);
	});

	it("writes Explorer's Size and Modified", () => {
		expect(classicyFindFilesSize(0)).toBe("0 KB");
		expect(classicyFindFilesSize(1)).toBe("1 KB");
		expect(classicyFindFilesSize(1024)).toBe("1 KB");
		expect(classicyFindFilesSize(1025)).toBe("2 KB");
		expect(classicyFindFilesSize(2_000_000)).toBe("1,954 KB");
		expect(classicyFindFilesSize(undefined)).toBe("");
		expect(classicyFindFilesDate(new Date("2023-03-15T23:21:00Z"))).toBe(
			"3/15/23 11:21 PM",
		);
		expect(classicyFindFilesDate(new Date("2023-03-05T00:05:00Z"))).toBe(
			"3/5/23 12:05 AM",
		);
		expect(classicyFindFilesFound(3)).toBe("3 file(s) found");
		expect(classicyFindFilesLocalDrives(["Macintosh HD", "Backup"])).toBe(
			"Local hard drives (Macintosh HD;Backup)",
		);
	});
});
