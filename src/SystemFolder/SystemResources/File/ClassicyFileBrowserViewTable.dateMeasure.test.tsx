// A list view's date cells measure their text to pick the longest Mac OS 8.5
// form that fits (FinderListDate). A selection change (a click, an arrow
// key, each move of the selection rectangle) re-renders the rows, and with a
// fresh `Date` for every cell each re-render re-measured every date: about
// 300 ms per rectangle move in a 1500-file folder. The cells now measure only
// when their date, the clock, the column width or the padding changes.
import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
// Registers Platinum's sound pack, which the core default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { ClassicyFileBrowserViewTable } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserViewTable";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import type { ClassicyTableSelectionApi } from "@/SystemFolder/SystemResources/Table/ClassicyTable";

const FILES = 60;

const makeFs = () => {
	const documents: Record<string, unknown> = {
		_type: ClassicyFileSystemEntryFileType.Directory,
	};
	for (let i = 0; i < FILES; i++)
		documents[`file ${String(i).padStart(3, "0")}.txt`] = {
			_type: ClassicyFileSystemEntryFileType.TextFile,
			_data: "x",
			_modifiedOn: `2001-09-${String((i % 28) + 1).padStart(2, "0")}T12:46:00.000Z`,
			_createdOn: "2001-08-01T09:00:00.000Z",
		};
	return new ClassicyFileSystem("test-table-date-measure", {
		_type: "directory",
		Documents: documents,
	} as never);
};

describe("a list view's date cells and a selection change", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("measures no date when only the selection changes", async () => {
		const apiRef = createRef<ClassicyTableSelectionApi>();
		const { container } = render(
			<ClassicyFileBrowserViewTable
				fs={makeFs()}
				path="Documents"
				appId="Finder.app"
				selectionApiRef={apiRef}
				listViewOptions={{
					useRelativeDate: true,
					calculateFolderSizes: false,
					iconSize: "medium",
					columns: {
						modified: true,
						created: true,
						size: false,
						kind: false,
						label: false,
						comments: false,
						version: false,
					},
				}}
				now={new Date("2001-09-11T14:03:00.000Z")}
			/>,
		);
		await screen.findByText("file 000.txt");
		const ids = Array.from(container.querySelectorAll("tr[data-row-id]")).map(
			(row) => row.getAttribute("data-row-id") as string,
		);
		expect(ids.length).toBe(FILES);
		// Every date cell's span: what FinderListDate measures.
		const dateCells = new Set(
			Array.from(container.querySelectorAll("tr[data-row-id] td span")).filter(
				(span) => /\d{1,2}:\d{2}|2001/.test(span.textContent ?? ""),
			),
		);
		expect(dateCells.size).toBe(FILES * 2);
		const measured = vi.spyOn(window, "getComputedStyle");
		const dateMeasures = () =>
			measured.mock.calls.filter(([el]) => dateCells.has(el)).length;

		act(() => apiRef.current?.select?.(ids.slice(0, 10)));
		act(() => apiRef.current?.select?.([ids[3], ids[4]]));
		act(() => apiRef.current?.selectAll());
		expect(container.querySelectorAll("tr[data-row-id].selected").length).toBe(
			FILES,
		);
		expect(dateMeasures()).toBe(0);
	});
});
