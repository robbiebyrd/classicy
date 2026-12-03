// The table's row models for a list that grows at its end (finder round 7,
// finding 1): Find: All Files lists its items as it finds them, a few times
// a second, each listing the whole list so far plus a batch. TanStack's own
// models rebuild every row (a `Row` per item, its id in `rowsById`) and sort
// them all again on each new `data`, so each listing cost grew with the list
// (at 30,000 items, over a second of a frozen page per listing in Firefox).
// These two keep what the last listing built when the new `data` starts
// with the same items, in the same order, as the last: the core model makes
// rows for the new items alone, and the sorted model sorts the new items and
// merges them into the rows it sorted last (a binary search per new row,
// then one pass), so a listing's sorting grows with its batch. Anything else
// (an item gone or moved, a new array of the same items, another sort, new
// columns, a tree of rows, or a sorted column whose comparison is no longer
// the one the kept rows were sorted with: TanStack's "auto" comparison is
// chosen from the rows past the tenth, finder round 8, finding 1) is
// TanStack's own model, rebuilt as before. An item kept is read once: its
// values are not read again (a changed item takes a new object).
import {
	createRow,
	getCoreRowModel,
	getMemoOptions,
	getSortedRowModel,
	memo,
	type Row,
	type RowData,
	type RowModel,
	type SortingFn,
	type SortingState,
	type Table,
} from "@tanstack/react-table";

/** A core model made from the one before it, by rows added at its end. */
type ClassicyAppendedRowModel = {
	/** The core model it extends. */
	base: RowModel<unknown>;
	/** The index of its first added row. */
	from: number;
};

const appendedModels = new WeakMap<object, ClassicyAppendedRowModel>();

/** Whether `next` starts with every item of `prev`, in its order. */
const startsWith = <T>(prev: readonly T[], next: readonly T[]): boolean => {
	if (next.length < prev.length) return false;
	for (let i = 0; i < prev.length; i++) if (prev[i] !== next[i]) return false;
	return true;
};

/**
 * TanStack's `getCoreRowModel`, keeping the rows it made when the new data
 * adds items at its end (a flat table: no `getSubRows`, and the same
 * columns): only the new items get rows. A new array of the same length is
 * rebuilt, so its items' values are read again (finder round 8, finding 3).
 */
export function classicyAppendingCoreRowModel<T extends RowData>(): (
	table: Table<T>,
) => () => RowModel<T> {
	return (table) => {
		const rebuild = getCoreRowModel<T>()(table);
		let last:
			| { data: readonly T[]; model: RowModel<T>; columns: unknown }
			| undefined;
		return memo(
			() => [table.options.data],
			(data) => {
				const prev = last;
				const columns = table.options.columns;
				let model: RowModel<T>;
				if (
					prev &&
					!table.options.getSubRows &&
					prev.columns === columns &&
					data.length > prev.data.length &&
					startsWith(prev.data, data)
				) {
					const from = prev.data.length;
					const rows = prev.model.rows.slice();
					const flatRows = prev.model.flatRows.slice();
					// Shared with the model it replaces, which nothing reads again.
					const rowsById = prev.model.rowsById;
					for (let i = from; i < data.length; i++) {
						const original = data[i] as T;
						const row = createRow(
							table,
							table._getRowId(original, i),
							original,
							i,
							0,
						);
						rows.push(row);
						flatRows.push(row);
						rowsById[row.id] = row;
					}
					model = { rows, flatRows, rowsById };
					appendedModels.set(model, {
						base: prev.model as RowModel<unknown>,
						from,
					});
				} else {
					model = rebuild();
				}
				last = { data, model, columns };
				return model;
			},
			getMemoOptions(table.options, "debugTable", "getRowModel", () =>
				table._autoResetPageIndex(),
			),
		);
	};
}

/** One sorted column, as TanStack's `getSortedRowModel` resolves it now. */
type ClassicyResolvedSort<T extends RowData> = {
	id: string;
	desc: boolean;
	sortUndefined: false | -1 | 1 | "first" | "last" | undefined;
	invert: boolean;
	sortingFn: SortingFn<T>;
};

/**
 * The sorted columns of `sorting` as TanStack's `getSortedRowModel` sorts
 * them: each column's comparison resolved now (`column.getSortingFn()`; an
 * "auto" column's changes with the rows).
 */
const classicyResolveSorts = <T extends RowData>(
	table: Table<T>,
	sorting: SortingState,
): ClassicyResolvedSort<T>[] =>
	sorting
		.filter((sort) => table.getColumn(sort.id)?.getCanSort())
		.flatMap((sort) => {
			const column = table.getColumn(sort.id);
			if (!column) return [];
			return [
				{
					id: sort.id,
					desc: sort.desc ?? false,
					sortUndefined: column.columnDef.sortUndefined,
					invert: column.columnDef.invertSorting ?? false,
					sortingFn: column.getSortingFn() as SortingFn<T>,
				},
			];
		});

/** Whether two resolutions compare with the same functions, column by column. */
const sameSortingFns = <T extends RowData>(
	a: readonly ClassicyResolvedSort<T>[],
	b: readonly ClassicyResolvedSort<T>[],
): boolean =>
	a.length === b.length &&
	a.every(
		(sort, i) => sort.id === b[i]?.id && sort.sortingFn === b[i]?.sortingFn,
	);

/**
 * TanStack's comparison of two rows under `sorts`, as its
 * `getSortedRowModel` sorts (`sortUndefined`, `invertSorting`, descending
 * columns, and the rows' indexes last, so it never calls two rows equal).
 */
const classicyRowComparator = <T extends RowData>(
	sorts: readonly ClassicyResolvedSort<T>[],
): ((a: Row<T>, b: Row<T>) => number) => {
	return (a, b) => {
		for (const sort of sorts) {
			let order = 0;
			if (sort.sortUndefined) {
				const aUndefined = a.getValue(sort.id) === undefined;
				const bUndefined = b.getValue(sort.id) === undefined;
				if (aUndefined || bUndefined) {
					if (sort.sortUndefined === "first") return aUndefined ? -1 : 1;
					if (sort.sortUndefined === "last") return aUndefined ? 1 : -1;
					order =
						aUndefined && bUndefined
							? 0
							: aUndefined
								? sort.sortUndefined
								: -sort.sortUndefined;
				}
			}
			if (order === 0) order = sort.sortingFn(a, b, sort.id);
			if (order !== 0) {
				if (sort.desc) order *= -1;
				if (sort.invert) order *= -1;
				return order;
			}
		}
		return a.index - b.index;
	};
};

/**
 * Merges `added` (sorted) into `sorted` (sorted the same way): each added
 * row goes after every row that sorts before it, found by a binary search.
 */
export const classicyMergeSortedRows = <R>(
	sorted: readonly R[],
	added: readonly R[],
	compare: (a: R, b: R) => number,
): R[] => {
	const merged: R[] = [];
	let at = 0;
	for (const row of added) {
		let low = at;
		let high = sorted.length;
		while (low < high) {
			const mid = (low + high) >>> 1;
			if (compare(sorted[mid] as R, row) <= 0) low = mid + 1;
			else high = mid;
		}
		for (; at < low; at++) merged.push(sorted[at] as R);
		merged.push(row);
	}
	for (; at < sorted.length; at++) merged.push(sorted[at] as R);
	return merged;
};

/**
 * TanStack's `getSortedRowModel`, merging the rows a core model added at
 * its end into the rows it sorted last, under the same sort and the same
 * comparison functions (else it sorts them all again).
 */
export function classicyAppendingSortedRowModel<T extends RowData>(): (
	table: Table<T>,
) => () => RowModel<T> {
	return (table) => {
		const resort = getSortedRowModel<T>()(table);
		let last:
			| {
					sorting: SortingState;
					sorts: ClassicyResolvedSort<T>[];
					pre: RowModel<T>;
					model: RowModel<T>;
			  }
			| undefined;
		return memo(
			() => [table.getState().sorting, table.getPreSortedRowModel()],
			(sorting, pre) => {
				const prev = last;
				const appended = appendedModels.get(pre);
				// Resolved after the core model took the new rows, as
				// TanStack's own sort resolves them.
				const sorts = classicyResolveSorts(table, sorting);
				let model: RowModel<T>;
				if (
					prev &&
					appended &&
					appended.base === prev.pre &&
					prev.sorting === sorting &&
					sorting.length > 0 &&
					prev.model !== prev.pre &&
					sameSortingFns(prev.sorts, sorts)
				) {
					const compare = classicyRowComparator(sorts);
					// Copied as TanStack's sort copies its rows.
					const added = pre.rows
						.slice(appended.from)
						.map((row) => ({ ...row }))
						.sort(compare);
					const rows = classicyMergeSortedRows(prev.model.rows, added, compare);
					model = { rows, flatRows: rows, rowsById: pre.rowsById };
				} else {
					model = resort();
				}
				last = { sorting, sorts, pre, model };
				return model;
			},
			getMemoOptions(table.options, "debugTable", "getSortedRowModel", () =>
				table._autoResetPageIndex(),
			),
		);
	};
}
