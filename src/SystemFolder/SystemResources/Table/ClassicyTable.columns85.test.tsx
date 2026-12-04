// Mac OS 8.5's list-view columns in the generic table (finder round 4, the
// 8.5 audit's F6 and F8): a column's minimum width, the last column filling
// the list, the order and widths kept and re-applied, and a header dragged
// to another place, never before a fixed column.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@/__tests__/test-utils";
import {
	ClassicyTable,
	type ClassicyTableColumn,
	classicyTableColumnDropOrder,
} from "@/SystemFolder/SystemResources/Table/ClassicyTable";

vi.mock("@/SystemFolder/SystemResources/Table/ClassicyTable.scss", () => ({}));

type File = { id: string; name: string; date: number; kind: string };
const rows: File[] = [
	{ id: "a", name: "Apple Extras", date: 1, kind: "folder" },
	{ id: "b", name: "Utilities", date: 2, kind: "folder" },
];
const columns: ClassicyTableColumn<File>[] = [
	{
		id: "name",
		title: "Name",
		accessor: (f) => f.name,
		width: 215,
		reorderable: false,
	},
	{
		id: "date",
		title: "Date Modified",
		accessor: (f) => f.date,
		width: 178,
		minWidth: 83,
	},
	{ id: "kind", title: "Kind", accessor: (f) => f.kind, width: 170 },
];

const headers = (container: HTMLElement) =>
	Array.from(container.querySelectorAll<HTMLElement>("thead th"));
const titles = (container: HTMLElement) =>
	headers(container).map((th) => th.textContent?.replace("Up Arrow", ""));

afterEach(() => {
	vi.restoreAllMocks();
});

describe("classicyTableColumnDropOrder", () => {
	const edges = [
		{ id: "name", left: 0, width: 215 },
		{ id: "date", left: 215, width: 178 },
		{ id: "kind", left: 393, width: 74 },
	];
	const movable = (id: string) => id !== "name";

	it("puts a column before the first whose middle lies past the pointer", () => {
		expect(
			classicyTableColumnDropOrder(
				["name", "date", "kind"],
				"kind",
				230,
				edges,
				movable,
			),
		).toEqual(["name", "kind", "date"]);
	});

	it("leaves the order as it was for a drop before a fixed column, or in place", () => {
		expect(
			classicyTableColumnDropOrder(
				["name", "date", "kind"],
				"date",
				20,
				edges,
				movable,
			),
		).toBeUndefined();
		expect(
			classicyTableColumnDropOrder(
				["name", "date", "kind"],
				"date",
				300,
				edges,
				movable,
			),
		).toBeUndefined();
	});
});

describe("ClassicyTable's 8.5 columns", () => {
	it("lets the last column take the rest of the list, down to its own width", () => {
		const { container } = render(
			<ClassicyTable
				columns={columns}
				rows={rows}
				getRowId={(f) => f.id}
				fillLastColumn
			/>,
		);
		const [name, date, kind] = headers(container);
		expect(name.style.width).toBe("215px");
		expect(date.style.width).toBe("178px");
		// The last column takes what is left: no width of its own, and no
		// resize handle at its edge.
		expect(kind.style.width).toBe("");
		expect(kind.querySelector(".resizer")).toBeNull();
		expect(date.querySelector(".resizer")).toBeTruthy();
		const table = container.querySelector("table") as HTMLElement;
		expect(table.classList.contains("classicyTableFillLast")).toBe(true);
		// Never narrower than every column at its own width: past the list,
		// the last column keeps its own 170 and the list scrolls sideways.
		expect(table.style.getPropertyValue("--classicy-table-columns-width")).toBe(
			"563px",
		);
		// Its cells too.
		const cells = container.querySelectorAll<HTMLElement>("tbody tr td");
		expect(cells[2].style.width).toBe("");
	});

	it("stops a resize at the column's minimum and reports the layout when it ends", () => {
		const onLayout = vi.fn();
		const { container } = render(
			<ClassicyTable
				columns={columns}
				rows={rows}
				getRowId={(f) => f.id}
				onColumnLayoutChange={onLayout}
			/>,
		);
		const date = headers(container)[1];
		const resizer = date.querySelector(".resizer") as HTMLElement;
		fireEvent.mouseDown(resizer, { clientX: 400 });
		fireEvent.mouseMove(document, { clientX: 200 });
		expect(date.style.width).toBe("83px");
		expect(onLayout).not.toHaveBeenCalled();
		fireEvent.mouseUp(document, { clientX: 200 });
		expect(onLayout).toHaveBeenCalledTimes(1);
		expect(onLayout).toHaveBeenLastCalledWith({
			order: ["name", "date", "kind"],
			widths: { name: 215, date: 83, kind: 170 },
		});
	});

	it("takes the kept order and widths, and again when they change", () => {
		const { container, rerender } = render(
			<ClassicyTable
				columns={columns}
				rows={rows}
				getRowId={(f) => f.id}
				columnOrder={["name", "kind", "date"]}
				columnWidths={{ date: 138 }}
			/>,
		);
		expect(titles(container)).toEqual(["Name", "Kind", "Date Modified"]);
		expect(headers(container)[2].style.width).toBe("138px");
		// Reset Column Positions: nothing kept.
		rerender(
			<ClassicyTable columns={columns} rows={rows} getRowId={(f) => f.id} />,
		);
		expect(titles(container)).toEqual(["Name", "Date Modified", "Kind"]);
		expect(headers(container)[1].style.width).toBe("178px");
	});

	it("moves a dragged header, outlines its column, and never sorts on the release", () => {
		const onLayout = vi.fn();
		const onSort = vi.fn();
		const { container } = render(
			<div className="classicyDesktop">
				<ClassicyTable
					columns={columns}
					rows={rows}
					getRowId={(f) => f.id}
					reorderColumns
					onColumnLayoutChange={onLayout}
					onSortChange={onSort}
				/>
			</div>,
		);
		const boxes: Record<string, [number, number]> = {
			Name: [0, 215],
			"Date Modified": [215, 178],
			Kind: [393, 170],
		};
		for (const th of headers(container)) {
			const [left, width] = boxes[
				th.textContent?.replace("Up Arrow", "") ?? ""
			] ?? [0, 0];
			vi.spyOn(th, "getBoundingClientRect").mockReturnValue({
				left,
				width,
				right: left + width,
				top: 0,
				bottom: 20,
				height: 20,
				x: left,
				y: 0,
				toJSON: () => ({}),
			} as DOMRect);
		}
		const kind = headers(container)[2];
		fireEvent.mouseDown(kind, { button: 0, clientX: 450 });
		fireEvent.mouseMove(document, { clientX: 300 });
		// The column's outline, its header following the pointer.
		const outline = document.querySelector(
			".classicyTableColumnDragOutline",
		) as HTMLElement;
		expect(outline).toBeTruthy();
		expect(outline.style.width).toBe("170px");
		expect(outline.textContent).toBe("Kind");
		expect(kind.classList.contains("dragging")).toBe(true);
		fireEvent.mouseMove(document, { clientX: 250 });
		fireEvent.mouseUp(document, { clientX: 250 });
		fireEvent.click(kind);
		expect(titles(container)).toEqual(["Name", "Kind", "Date Modified"]);
		expect(
			document.querySelector(".classicyTableColumnDragOutline"),
		).toBeNull();
		expect(onLayout).toHaveBeenLastCalledWith(
			expect.objectContaining({ order: ["name", "kind", "date"] }),
		);
		expect(onSort).not.toHaveBeenCalled();
	});

	it("sorts on the next header click after a drag whose release reached no header", () => {
		const onSort = vi.fn();
		const { container } = render(
			<div className="classicyDesktop">
				<ClassicyTable
					columns={columns}
					rows={rows}
					getRowId={(f) => f.id}
					reorderColumns
					onSortChange={onSort}
				/>
			</div>,
		);
		const [name, date, kind] = headers(container);
		// A drag released away from its header: a browser sends that
		// release's click to the common ancestor (here, none reaches a th).
		fireEvent.mouseDown(kind, { button: 0, clientX: 450 });
		fireEvent.mouseMove(document, { clientX: 300 });
		fireEvent.mouseUp(document, { clientX: 300 });
		// The user's next click on a header sorts.
		fireEvent.mouseDown(date, { button: 0, clientX: 300 });
		fireEvent.mouseUp(date, { button: 0, clientX: 300 });
		fireEvent.click(date);
		expect(onSort).toHaveBeenCalledTimes(1);
		// So does one after a drag canceled with Escape and released elsewhere.
		fireEvent.mouseDown(kind, { button: 0, clientX: 450 });
		fireEvent.mouseMove(document, { clientX: 300 });
		act(() => {
			document.dispatchEvent(
				new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
			);
		});
		fireEvent.mouseUp(document, { clientX: 300 });
		fireEvent.mouseDown(name, { button: 0, clientX: 100 });
		fireEvent.mouseUp(name, { button: 0, clientX: 100 });
		fireEvent.click(name);
		expect(onSort).toHaveBeenCalledTimes(2);
	});

	it("leaves the order on Escape, and Name never moves", () => {
		const onLayout = vi.fn();
		const { container } = render(
			<ClassicyTable
				columns={columns}
				rows={rows}
				getRowId={(f) => f.id}
				reorderColumns
				onColumnLayoutChange={onLayout}
			/>,
		);
		const [name, date] = headers(container);
		fireEvent.mouseDown(date, { button: 0, clientX: 300 });
		fireEvent.mouseMove(document, { clientX: 500 });
		act(() => {
			document.dispatchEvent(
				new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
			);
		});
		fireEvent.mouseUp(document, { clientX: 500 });
		expect(titles(container)).toEqual(["Name", "Date Modified", "Kind"]);
		fireEvent.mouseDown(name, { button: 0, clientX: 100 });
		fireEvent.mouseMove(document, { clientX: 500 });
		expect(
			document.querySelector(".classicyTableColumnDragOutline"),
		).toBeNull();
		fireEvent.mouseUp(document, { clientX: 500 });
		expect(titles(container)).toEqual(["Name", "Date Modified", "Kind"]);
		expect(onLayout).not.toHaveBeenCalled();
	});
});
