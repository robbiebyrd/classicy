// A table whose rows grow at their end (Find: All Files' items as they are
// found, finder round 7, finding 1) makes rows for the new items alone and
// merges them into the rows it sorted, so each listing costs what its batch
// does, not the whole list; any other change sorts everything as before.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ClassicyTable } from "@/SystemFolder/SystemResources/Table/ClassicyTable";
import { classicyMergeSortedRows } from "@/SystemFolder/SystemResources/Table/ClassicyTableRowModels.internal";

type Item = { id: string; name: string; size: number };

const item = (i: number): Item => ({
	id: `item-${i}`,
	// Not in id order, with ties: every seventh name repeats.
	name: `n${String((i * 7919) % 1000).padStart(3, "0")}`,
	size: (i * 31) % 17,
});

const order = () =>
	Array.from(document.querySelectorAll("tbody tr[data-row-id]")).map((tr) =>
		tr.getAttribute("data-row-id"),
	);

/** The order a full sort gives: the column, then the rows' places. */
const sortedIds = (
	items: Item[],
	compare: (a: Item, b: Item) => number,
	desc = false,
) =>
	items
		.map((it, index) => ({ it, index }))
		.sort((a, b) => (desc ? -1 : 1) * compare(a.it, b.it) || a.index - b.index)
		.map(({ it }) => it.id);

const byName = (a: Item, b: Item) =>
	a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
const bySize = (a: Item, b: Item) => a.size - b.size;

const table = (
	rows: Item[],
	spies: {
		getRowId?: (r: Item) => string;
		compareName?: (a: Item, b: Item) => number;
	} = {},
) => (
	<ClassicyTable<Item>
		columns={COLUMNS(spies.compareName ?? byName)}
		rows={rows}
		getRowId={spies.getRowId ?? ((r) => r.id)}
		defaultSort={{ columnId: "name" }}
	/>
);

const columnsCache = new Map<unknown, unknown>();
// Stable columns per comparator, as a caller's memoized columns are.
const COLUMNS = (compareName: (a: Item, b: Item) => number) => {
	const cached = columnsCache.get(compareName);
	if (cached) return cached as never;
	const columns = [
		{
			id: "name",
			title: "Name",
			accessor: (r: Item) => r.name,
			compare: compareName,
		},
		{
			id: "size",
			title: "Size",
			accessor: (r: Item) => r.size,
			compare: bySize,
		},
	];
	columnsCache.set(compareName, columns);
	return columns as never;
};

describe("ClassicyTable rows that grow at their end", () => {
	it("makes rows for the new items alone", () => {
		const items = Array.from({ length: 300 }, (_, i) => item(i));
		const getRowId = vi.fn((r: Item) => r.id);
		const { rerender } = render(table(items.slice(0, 200), { getRowId }));
		getRowId.mockClear();
		rerender(table(items.slice(0, 250), { getRowId }));
		expect(getRowId).toHaveBeenCalledTimes(50);
		expect(new Set(getRowId.mock.calls.map(([r]) => r.id)).size).toBe(50);
		expect(order()).toEqual(sortedIds(items.slice(0, 250), byName));
	});

	it("merges a batch into the sorted rows with a search per new row, not a sort of them all", () => {
		const items = Array.from({ length: 1025 }, (_, i) => item(i));
		const compareName = vi.fn(byName);
		const { rerender } = render(table(items.slice(0, 1024), { compareName }));
		compareName.mockClear();
		rerender(table(items, { compareName }));
		// log2(1024) + 1 comparisons to place one row (a full sort of 1,025
		// rows makes about ten thousand).
		expect(compareName.mock.calls.length).toBeLessThanOrEqual(11);
		expect(order()).toEqual(sortedIds(items, byName));
	});

	it("keeps every listing in the order a full sort gives, by any column and either way", () => {
		const items = Array.from({ length: 240 }, (_, i) => item(i));
		const { rerender } = render(table(items.slice(0, 10)));
		for (let n = 10; n <= 120; n += 37) {
			rerender(table(items.slice(0, n)));
			expect(order()).toEqual(sortedIds(items.slice(0, n), byName));
		}
		// Size, ascending then descending, still growing.
		fireEvent.click(screen.getByText("Size"));
		rerender(table(items.slice(0, 160)));
		expect(order()).toEqual(sortedIds(items.slice(0, 160), bySize));
		fireEvent.click(screen.getByText("Size"));
		rerender(table(items.slice(0, 200)));
		expect(order()).toEqual(sortedIds(items.slice(0, 200), bySize, true));
		// An item gone (no longer the same start): sorted again as a whole.
		const fewer = [...items.slice(0, 50), ...items.slice(51, 240)];
		rerender(table(fewer));
		expect(order()).toEqual(sortedIds(fewer, bySize, true));
		// The same items, a new array: nothing changes.
		act(() => rerender(table([...fewer])));
		expect(order()).toEqual(sortedIds(fewer, bySize, true));
	});
});

describe("classicyMergeSortedRows", () => {
	it("puts each added row after every row that sorts before or with it", () => {
		const cmp = (a: [number, string], b: [number, string]) => a[0] - b[0];
		expect(
			classicyMergeSortedRows<[number, string]>(
				[
					[1, "a"],
					[3, "b"],
					[3, "c"],
					[7, "d"],
				],
				[
					[0, "x"],
					[3, "y"],
					[9, "z"],
				],
				cmp,
			).map(([, s]) => s),
		).toEqual(["x", "a", "b", "c", "y", "d", "z"]);
		expect(classicyMergeSortedRows([], [1, 2], (a, b) => a - b)).toEqual([
			1, 2,
		]);
		expect(classicyMergeSortedRows([1, 2], [], (a, b) => a - b)).toEqual([
			1, 2,
		]);
	});
});
