// Find File's "in the Finder selection" (Mac OS 8.1, observed on Infinite
// Mac): it searches each selected folder or disk, the folder itself and
// everything in it at any depth, and nothing beside it ("games" with Games
// selected found Games, Multi Player Games, Saved Games and the two FAQs in
// it, not the "Alt Games" or "Games ƒ" found on local disks); a selected
// file is not searched (Scrapbook File beside Fonts was not found by "c";
// alone it left the choice dimmed); with no folder selected the choice is
// dimmed.
import { describe, expect, it } from "vitest";
import type { ClassicyFindCriterion } from "@/SystemFolder/FindFile/ClassicyFindCriteria";
import {
	classicyFindLocationChoices,
	classicyFindSelectionFolders,
	classicyFindUsableLocation,
	searchClassicyFileSystem,
} from "@/SystemFolder/FindFile/ClassicyFindFileSearch";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

let counter = 0;
const makeFs = () =>
	new ClassicyFileSystem(`test-find-selection-${++counter}`, {
		"Macintosh HD": {
			_type: T.Drive,
			Games: {
				_type: T.Directory,
				"Multi Player Games": { _type: T.Directory },
				Warcraft: {
					_type: T.Directory,
					"Saved Games": { _type: T.Directory },
					"rec.games FAQ": { _type: T.TextFile },
				},
			},
			"Alt Games": { _type: T.Directory },
			System: {
				_type: T.Directory,
				Fonts: {
					_type: T.Directory,
					Charcoal: { _type: T.File },
					Chicago: { _type: T.File },
				},
				"Scrapbook File": { _type: T.File },
			},
		},
		Backup: {
			_type: T.Drive,
			"Games Backup": { _type: T.Directory },
		},
		Trash: {
			_type: T.Directory,
			_invisible: true,
			_system: true,
			"Old Games": {
				_type: T.Directory,
				_trashed: true,
				_trashedFrom: "Backup",
			},
		},
	});

const nameContains = (value: string): ClassicyFindCriterion[] => [
	{ key: "name", operator: "contains", value },
];
const paths = (results: { path: string }[]) => results.map((r) => r.path);

describe("in the Finder selection", () => {
	it("finds a selected folder itself and what is in it, at any depth, and nothing beside it", async () => {
		const results = await searchClassicyFileSystem(makeFs(), {
			location: "selection",
			selection: ["Macintosh HD:Games"],
			criteria: nameContains("games"),
		});
		expect(paths(results)).toEqual([
			"Macintosh HD:Games",
			"Macintosh HD:Games:Multi Player Games",
			"Macintosh HD:Games:Warcraft:rec.games FAQ",
			"Macintosh HD:Games:Warcraft:Saved Games",
		]);
	});

	it("leaves out a selected file, and searches the folder beside it", async () => {
		const results = await searchClassicyFileSystem(makeFs(), {
			location: "selection",
			selection: [
				"Macintosh HD:System:Scrapbook File",
				"Macintosh HD:System:Fonts",
			],
			criteria: nameContains("c"),
		});
		expect(paths(results)).toEqual([
			"Macintosh HD:System:Fonts:Charcoal",
			"Macintosh HD:System:Fonts:Chicago",
		]);
	});

	it("finds nothing with no folder or disk selected", async () => {
		const fs = makeFs();
		for (const selection of [
			[],
			["Macintosh HD:System:Scrapbook File"],
			["Gone"],
		]) {
			await expect(
				searchClassicyFileSystem(fs, {
					location: "selection",
					selection,
					criteria: nameContains("a"),
				}),
			).resolves.toEqual([]);
		}
	});

	it("searches a selected disk as on that disk, its Trash items included", async () => {
		const results = await searchClassicyFileSystem(makeFs(), {
			location: "selection",
			selection: ["Backup"],
			criteria: nameContains("games"),
		});
		expect(paths(results)).toEqual(["Backup:Games Backup", "Trash:Old Games"]);
	});

	it("searches the selected Trash", async () => {
		const results = await searchClassicyFileSystem(makeFs(), {
			location: "selection",
			selection: ["Trash"],
			criteria: nameContains("games"),
		});
		expect(paths(results)).toEqual(["Trash:Old Games"]);
	});

	it("lists an item once when two selected places hold it", async () => {
		const results = await searchClassicyFileSystem(makeFs(), {
			location: "selection",
			selection: [
				"Macintosh HD:Games",
				"Macintosh HD:Games:Warcraft",
				"Backup",
				"Trash",
			],
			criteria: nameContains("games"),
		});
		const found = paths(results);
		expect(found).toEqual([...new Set(found)]);
		expect(found).toContain("Trash:Old Games");
		expect(found).toContain("Macintosh HD:Games:Warcraft:Saved Games");
	});

	it("names the folders and disks a selection searches", () => {
		const fs = makeFs();
		expect(
			classicyFindSelectionFolders(fs, [
				"Macintosh HD:System:Scrapbook File",
				"Macintosh HD:Games:Warcraft",
				"Macintosh HD:Games",
				"Macintosh HD:Games",
				"Backup",
				"Nowhere:At All",
			]),
		).toEqual(["Macintosh HD:Games", "Backup"]);
	});

	it("is offered only with a folder or disk selected, dimmed otherwise", () => {
		const fs = makeFs();
		const choice = (selection: string[]) =>
			classicyFindLocationChoices(fs, selection).find(
				(c) => c?.value === "selection",
			);
		expect(choice([])).toEqual({
			value: "selection",
			label: "in the Finder selection",
			disabled: true,
		});
		expect(choice(["Macintosh HD:System:Scrapbook File"])?.disabled).toBe(true);
		expect(choice(["Macintosh HD:Games"])).toEqual({
			value: "selection",
			label: "in the Finder selection",
		});
		expect(classicyFindUsableLocation(fs, "selection")).toBe("selection");
	});
});
