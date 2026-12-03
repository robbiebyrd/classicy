// Find: All Files' rows (finder round 7, finding 1): a listing makes rows for
// its new items alone, and a row that draws the same keeps its object, so the
// results table adds to the rows it sorted instead of rebuilding them all.
import { describe, expect, it, vi } from "vitest";
import type { ClassicyFindFileResult } from "@/SystemFolder/FindFile/ClassicyFindFileSearch";
import {
	classicyFindFilesKeepOrder,
	createClassicyFindFilesRows,
	type FindFilesRowContext,
} from "@/SystemFolder/FindFile/FindFilesRows.internal";
import type { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";

const entries: Record<string, Record<string, unknown>> = {};
const path = (i: number) => `Macintosh HD:Big:Note ${i}.txt`;
for (let i = 0; i < 100; i++)
	entries[path(i)] = { _type: "text", _data: `hello ${i}` };

const fsOf = () => {
	const resolve = vi.fn((p: string) => entries[p]);
	return {
		fs: { separator: ":", resolve } as unknown as ClassicyFileSystem,
		resolve,
	};
};

const result = (i: number): ClassicyFindFileResult =>
	({ path: path(i), name: `Note ${i}.txt` }) as ClassicyFindFileResult;

const ctxOf = (fs: ClassicyFileSystem): FindFilesRowContext => ({
	fs,
	sizes: {},
	packageId: undefined,
	offsetHours: 0,
	folderIcon: "folder",
	fileIcon: "file",
});

describe("createClassicyFindFilesRows", () => {
	it("makes rows for a listing's new items alone, keeping the others' objects", () => {
		const { fs, resolve } = fsOf();
		const ctx = ctxOf(fs);
		const rowsFor = createClassicyFindFilesRows();
		const found = Array.from({ length: 100 }, (_, i) => result(i));
		const first = rowsFor(found.slice(0, 60), ctx);
		expect(first).toHaveLength(60);
		expect(first[3]).toMatchObject({
			name: "Note 3.txt",
			folder: "Macintosh HD:Big",
			size: 7,
		});
		resolve.mockClear();
		const second = rowsFor(found.slice(0, 100), ctx);
		expect(resolve).toHaveBeenCalledTimes(40);
		expect(second).toHaveLength(100);
		for (let i = 0; i < 60; i++) expect(second[i]).toBe(first[i]);
		// The same listing again: the same rows.
		expect(rowsFor(found.slice(0, 100), ctx)).toBe(second);
	});

	it("after a change to the tree, keeps the object of each row that draws the same", () => {
		const { fs } = fsOf();
		const rowsFor = createClassicyFindFilesRows();
		const found = Array.from({ length: 10 }, (_, i) => result(i));
		const before = rowsFor(found, ctxOf(fs));
		const saved = entries[path(4)];
		entries[path(4)] = { _type: "text", _data: "a longer text now" };
		try {
			// A new tree (the file system's object changes on each write).
			const after = rowsFor(found, ctxOf(fsOf().fs));
			for (let i = 0; i < 10; i++)
				if (i === 4) expect(after[i]).not.toBe(before[i]);
				else expect(after[i]).toBe(before[i]);
			expect(after[4]?.size).toBe(17);
		} finally {
			entries[path(4)] = saved as Record<string, unknown>;
		}
	});
});

describe("classicyFindFilesKeepOrder", () => {
	it("keeps the listed order of the items still found, then adds the new ones", () => {
		const listed = [result(5), result(1), result(9)];
		const found = [result(0), result(1), result(5), result(7)];
		expect(
			classicyFindFilesKeepOrder(listed, found).map((r) => r.path),
		).toEqual([path(5), path(1), path(0), path(7)]);
		expect(classicyFindFilesKeepOrder(undefined, found)).toEqual(found);
	});
});
