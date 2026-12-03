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
	// Not in id order, with ties: item i has item i + 97's name (7919 and
	// 97 are coprime), so every list past 97 items holds equal names.
	name: `n${String((i * 7919) % 97).padStart(2, "0")}`,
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

	it("has equal names to keep in their order (the fixture's ties)", () => {
		const names = Array.from({ length: 240 }, (_, i) => item(i).name);
		expect(new Set(names).size).toBe(97);
		expect(new Set(names.slice(0, 97)).size).toBe(97);
	});

	it("reads the items again when a new array of the same length comes", () => {
		const rows = [
			{ id: "a", name: "a", size: 1 },
			{ id: "b", name: "b", size: 2 },
			{ id: "c", name: "c", size: 3 },
		];
		const { rerender } = render(table(rows));
		fireEvent.click(screen.getByText("Size"));
		expect(order()).toEqual(["a", "b", "c"]);
		(rows[0] as Item).size = 9;
		rerender(table([...rows]));
		expect(order()).toEqual(["b", "c", "a"]);
	});
});

/** Rows with no `compare`: TanStack's own comparison of the values. */
type Named = { id: string; name: string };
const DEFAULT_COLUMNS = [
	{ id: "name", title: "Name", accessor: (r: Named) => r.name },
];
const defaultTable = (rows: Named[]) => (
	<ClassicyTable<Named>
		columns={DEFAULT_COLUMNS}
		rows={rows}
		getRowId={(r) => r.id}
		defaultSort={{ columnId: "name" }}
	/>
);
const named = (names: string[]) => names.map((name) => ({ id: name, name }));

/** The order a table built at once from `rows` gives (TanStack's sort). */
const freshOrder = (rows: Named[]) => {
	const { unmount } = render(defaultTable(rows));
	const ids = order();
	unmount();
	return ids;
};

describe("ClassicyTable rows that grow, under TanStack's comparison", () => {
	// TanStack's "auto" comparison is chosen from the rows past the tenth:
	// basic (case-sensitive) with ten rows or fewer, text (case-insensitive)
	// past them, alphanumeric once a value has digits. The rows sorted under
	// one cannot take new rows merged under another.
	it("sorts the whole list again when growing past ten rows changes the comparison", () => {
		const items = named([
			"beta",
			"Zeta",
			"alpha",
			"Delta",
			"Echo",
			"fox",
			"Golf",
			"hotel",
			"India",
			"juliet",
			"Kilo",
		]);
		const { rerender, unmount } = render(defaultTable(items.slice(0, 4)));
		const seen: (string | null)[][] = [];
		for (let n = 5; n <= items.length; n++) {
			rerender(defaultTable(items.slice(0, n)));
			seen.push(order());
		}
		unmount();
		expect(seen.at(-1)).toEqual([
			"alpha",
			"beta",
			"Delta",
			"Echo",
			"fox",
			"Golf",
			"hotel",
			"India",
			"juliet",
			"Kilo",
			"Zeta",
		]);
		for (let n = 5; n <= items.length; n++)
			expect(seen[n - 5]).toEqual(freshOrder(items.slice(0, n)));
	});

	it("sorts the whole list again when a value with digits changes the comparison", () => {
		const items = named([
			"Gamma 2.txt",
			"Gamma 11.txt",
			"alpha",
			"beta",
			"Delta",
			"echo",
			"foxtrot",
			"golf",
			"hotel",
			"india",
			"juliet",
			"kilo",
			"File 3.txt",
			"lima",
		]);
		const { rerender, unmount } = render(defaultTable(items.slice(0, 4)));
		const seen: (string | null)[][] = [];
		for (let n = 5; n <= items.length; n++) {
			rerender(defaultTable(items.slice(0, n)));
			seen.push(order());
		}
		unmount();
		const last = seen.at(-1) as string[];
		expect(last.indexOf("Gamma 2.txt")).toBeLessThan(
			last.indexOf("Gamma 11.txt"),
		);
		for (let n = 5; n <= items.length; n++)
			expect(seen[n - 5]).toEqual(freshOrder(items.slice(0, n)));
	});

	it("keeps a list growing past ten rows of one case in TanStack's order", () => {
		// Past ten rows, all lowercase letters: text throughout.
		const items = named(
			Array.from({ length: 40 }, (_, i) =>
				`${String.fromCharCode(97 + ((i * 7) % 26))}${String.fromCharCode(97 + ((i * 11) % 26))}${i}`.replace(
					/\d+$/,
					(d) => "q".repeat((Number(d) % 5) + 1),
				),
			),
		);
		const expected = Array.from({ length: 21 }, (_, k) =>
			freshOrder(items.slice(0, 20 + k)),
		);
		const { rerender, unmount } = render(defaultTable(items.slice(0, 20)));
		for (let n = 21; n <= 40; n++) {
			rerender(defaultTable(items.slice(0, n)));
			expect(order()).toEqual(expected[n - 20]);
		}
		unmount();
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
