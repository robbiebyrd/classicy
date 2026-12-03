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
// (an item gone or moved, another sort, new columns, a tree of rows) is
// TanStack's own model, rebuilt as before.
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
 * columns): only the new items get rows.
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
					startsWith(prev.data, data)
				) {
					if (data.length === prev.data.length) {
						model = prev.model;
					} else {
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
					}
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

/**
 * TanStack's comparison of two rows under `sorting`, as its
 * `getSortedRowModel` sorts (`sortUndefined`, `invertSorting`, descending
 * columns, and the rows' indexes last, so it never calls two rows equal).
 */
const classicyRowComparator = <T extends RowData>(
	table: Table<T>,
	sorting: SortingState,
): ((a: Row<T>, b: Row<T>) => number) => {
	const sorts = sorting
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
 * its end into the rows it sorted last, under the same sort.
 */
export function classicyAppendingSortedRowModel<T extends RowData>(): (
	table: Table<T>,
) => () => RowModel<T> {
	return (table) => {
		const resort = getSortedRowModel<T>()(table);
		let last:
			| { sorting: SortingState; pre: RowModel<T>; model: RowModel<T> }
			| undefined;
		return memo(
			() => [table.getState().sorting, table.getPreSortedRowModel()],
			(sorting, pre) => {
				const prev = last;
				const appended = appendedModels.get(pre);
				let model: RowModel<T>;
				if (
					prev &&
					appended &&
					appended.base === prev.pre &&
					prev.sorting === sorting &&
					sorting.length > 0 &&
					prev.model !== prev.pre
				) {
					const compare = classicyRowComparator(table, sorting);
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
				last = { sorting, pre, model };
				return model;
			},
			getMemoOptions(table.options, "debugTable", "getSortedRowModel", () =>
				table._autoResetPageIndex(),
			),
		);
	};
}
