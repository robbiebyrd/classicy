import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	type KeyboardEvent as ReactKeyboardEvent,
	type MouseEvent as ReactMouseEvent,
	type RefObject,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { classicyStateClasses } from "@/Appearance/vocabulary/ClassicyVocabulary";
import { ClassicyIconImage } from "@/SystemFolder/SystemResources/Icon/ClassicyIconImage.internal";
import { ClassicyScrollArea } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea";
import { ClassicyTriangle } from "@/SystemFolder/SystemResources/Triangle/ClassicyTriangle";
import type { ClassicyFileDialogSort } from "./ClassicyFileDialogMemory.internal";
import { classicyNavigationDateLabel } from "./ClassicyNavigationDates.internal";

/** One row of a Navigation Services browser list, in the order shown. */
export type ClassicyNavigationRow = {
	/** The row's id: a folder's cache key, a file's node id. */
	id: string;
	name: string;
	icon?: string;
	/** A folder (or a volume): Open shows a disclosure triangle beside it. */
	folder: boolean;
	/** How deep in the tree (0 = the folder shown). */
	depth: number;
	/** Disclosed (tree mode). */
	expanded?: boolean;
	/** Dimmed: a file the Show pop-up filters out, a file in Save. */
	disabled?: boolean;
	/** Not an item: "Loading…", a folder that could not be read. */
	placeholder?: boolean;
	modified?: Date;
};

type Props = {
	id: string;
	rows: ClassicyNavigationRow[];
	/** Open's tree: folders disclose in place. Save's list shows one folder. */
	tree: boolean;
	sort: ClassicyFileDialogSort;
	onSort: (column: ClassicyFileDialogSort["column"]) => void;
	onReverse: () => void;
	selectedIds: string[];
	onSelect: (
		id: string,
		e: ReactMouseEvent | ReactKeyboardEvent | null,
	) => void;
	onActivate: (id: string) => void;
	onToggle: (id: string, open: boolean) => void;
	/** The virtual clock's now, for "Today" and "Yesterday". */
	now: Date;
	/** Keys the dialog handles first (its chords); `true` when it did. */
	onDialogKey?: (e: ReactKeyboardEvent) => boolean;
	focusRef?: RefObject<HTMLDivElement | null>;
	/** A Retry for a folder that could not be read. */
	onRetry?: (id: string) => void;
};

/**
 * The browser list of Mac OS 8.5's Navigation Services dialogs (NavSvcs.5,
 * NavSvcs.6; Infinite Mac): a header of Name and Date Modified, the sorted
 * column's header and body shaded, a sort-order button at the header's
 * right end, 20 px rows divided by white lines, a vertical scroll bar always
 * drawn. Open shows disclosure triangles and expands folders in place; Save
 * shows one folder's contents. The package draws it; this lays it out and
 * keeps its keyboard: Up and Down (Down with nothing selected picks the last
 * row, 8.5), Home and End, Control-Right and Control-Left to disclose and
 * close (8.5's Command-arrows; the browser keeps Command), and typing a
 * name's first letters.
 */
export const ClassicyNavigationBrowser: FunctionalComponent<Props> = ({
	id,
	rows,
	tree,
	sort,
	onSort,
	onReverse,
	selectedIds,
	onSelect,
	onActivate,
	onToggle,
	now,
	onDialogKey,
	focusRef,
	onRetry,
}) => {
	const ownRef = useRef<HTMLDivElement | null>(null);
	const listRef = focusRef ?? ownRef;
	const dateCellRef = useRef<HTMLDivElement | null>(null);
	// The Date Modified column's width, which picks the date's form.
	const [dateWidth, setDateWidth] = useState(0);
	useLayoutEffect(() => {
		const el = dateCellRef.current;
		if (!el) return;
		const measure = () => setDateWidth(el.clientWidth);
		measure();
		if (typeof ResizeObserver !== "function") return;
		const observer = new ResizeObserver(measure);
		observer.observe(el);
		return () => observer.disconnect();
	}, []);
	const fontRef = useRef<string>("");
	useEffect(() => {
		const el = dateCellRef.current;
		if (el && typeof getComputedStyle === "function")
			fontRef.current = getComputedStyle(el).font;
	});

	const selectable = rows.filter((r) => !r.placeholder && !r.disabled);
	const indexOf = (rowId: string) =>
		selectable.findIndex((r) => r.id === rowId);
	const typed = useRef({ text: "", at: 0 });

	const scrollIntoView = (rowId: string) => {
		const el = [
			...(listRef.current?.querySelectorAll<HTMLElement>("[data-nav-row]") ??
				[]),
		].find((row) => row.dataset.navRow === rowId);
		el?.scrollIntoView?.({ block: "nearest" });
	};

	const pick = (
		row: ClassicyNavigationRow | undefined,
		e: ReactKeyboardEvent,
	) => {
		if (!row) return;
		onSelect(row.id, e);
		scrollIntoView(row.id);
	};

	const onKeyDown = (e: ReactKeyboardEvent) => {
		if (onDialogKey?.(e)) return;
		const current = selectedIds[selectedIds.length - 1];
		const at = current === undefined ? -1 : indexOf(current);
		const row = at >= 0 ? selectable[at] : undefined;
		if (e.key === "ArrowDown" && !e.ctrlKey && !e.altKey && !e.metaKey) {
			e.preventDefault();
			// Mac OS 8.5: Down with nothing selected selects the last row.
			pick(
				at < 0
					? selectable[selectable.length - 1]
					: selectable[Math.min(at + 1, selectable.length - 1)],
				e,
			);
			return;
		}
		if (e.key === "ArrowUp" && !e.ctrlKey && !e.altKey && !e.metaKey) {
			e.preventDefault();
			pick(
				at < 0
					? selectable[selectable.length - 1]
					: selectable[Math.max(at - 1, 0)],
				e,
			);
			return;
		}
		// Page Up and Page Down scroll the list a screen and move nothing
		// (NavSvcs.7: "Scrolls the browser list up one screen").
		if (
			(e.key === "PageUp" || e.key === "PageDown") &&
			!e.ctrlKey &&
			!e.altKey &&
			!e.metaKey
		) {
			e.preventDefault();
			const viewport = listRef.current?.closest<HTMLElement>(
				".classicyNavBrowserViewport",
			);
			if (viewport) {
				const page = viewport.clientHeight;
				viewport.scrollTop = Math.max(
					0,
					Math.min(
						viewport.scrollHeight - page,
						viewport.scrollTop + (e.key === "PageDown" ? page : -page),
					),
				);
			}
			return;
		}
		if (e.key === "Home") {
			e.preventDefault();
			pick(selectable[0], e);
			return;
		}
		if (e.key === "End") {
			e.preventDefault();
			pick(selectable[selectable.length - 1], e);
			return;
		}
		if (
			tree &&
			e.ctrlKey &&
			(e.key === "ArrowRight" || e.key === "ArrowLeft")
		) {
			if (row?.folder) {
				e.preventDefault();
				onToggle(row.id, e.key === "ArrowRight");
			}
			return;
		}
		// Type-select: the first row whose name starts with what was typed
		// within the last second.
		if (
			e.key.length === 1 &&
			!e.ctrlKey &&
			!e.metaKey &&
			!e.altKey &&
			e.key !== " "
		) {
			const nowMs = Date.now();
			const text =
				(nowMs - typed.current.at < 1000 ? typed.current.text : "") +
				e.key.toLowerCase();
			typed.current = { text, at: nowMs };
			const match = selectable.find((r) =>
				r.name.toLowerCase().startsWith(text),
			);
			if (match) {
				e.preventDefault();
				pick(match, e);
			}
		}
	};

	const dateLabel = (date: Date | undefined) =>
		date
			? classicyNavigationDateLabel(date, now, dateWidth, fontRef.current)
			: "";

	return (
		<div className={"classicyNavBrowser"} data-classicy-part={undefined}>
			<div className={"classicyNavBrowserHeader"} role={"presentation"}>
				<button
					type={"button"}
					tabIndex={-1}
					className={classNames(
						"classicyNavBrowserColumnName",
						classicyStateClasses({ selected: sort.column === "name" }),
					)}
					onMouseDown={(e) => e.preventDefault()}
					onClick={() => onSort("name")}
				>
					Name
				</button>
				<button
					type={"button"}
					tabIndex={-1}
					className={classNames(
						"classicyNavBrowserColumnDate",
						classicyStateClasses({ selected: sort.column === "modified" }),
					)}
					onMouseDown={(e) => e.preventDefault()}
					onClick={() => onSort("modified")}
				>
					Date Modified
				</button>
				<button
					type={"button"}
					tabIndex={-1}
					aria-label={sort.descending ? "Sort ascending" : "Sort descending"}
					className={classNames(
						"classicyNavBrowserOrder",
						sort.descending && "classicyNavBrowserOrderDescending",
					)}
					onMouseDown={(e) => e.preventDefault()}
					onClick={onReverse}
				/>
			</div>
			<ClassicyScrollArea
				className={"classicyNavBrowserWell"}
				viewportClassName={"classicyNavBrowserViewport"}
				vertical={"always"}
				horizontal={"never"}
			>
				<div
					ref={listRef}
					id={`${id}-list`}
					className={classNames(
						"classicyNavBrowserRows",
						sort.column === "modified"
							? "classicyNavBrowserSortedDate"
							: "classicyNavBrowserSortedName",
					)}
					// A tree of rows (one level in Save's list).
					role={"tree"}
					aria-label={"Items"}
					tabIndex={0}
					onKeyDown={onKeyDown}
				>
					{rows.map((row) => {
						const selected = selectedIds.includes(row.id);
						return (
							<div
								key={row.id}
								data-nav-row={row.id}
								role={"treeitem"}
								// The list holds the keyboard; a row is focusable by script only.
								tabIndex={-1}
								aria-selected={row.placeholder ? undefined : selected}
								aria-expanded={
									tree && row.folder ? row.expanded === true : undefined
								}
								aria-level={row.depth + 1}
								aria-disabled={row.disabled || undefined}
								className={classNames(
									"classicyNavBrowserRow",
									classicyStateClasses({
										selected,
										disabled: row.disabled === true || row.placeholder === true,
										expanded: row.expanded === true,
									}),
								)}
								style={{ "--classicy-nav-depth": row.depth } as CSSProperties}
								onMouseDown={(e) => {
									if (row.placeholder || row.disabled) return;
									listRef.current?.focus({ preventScroll: true });
									onSelect(row.id, e);
								}}
								onDoubleClick={() => {
									if (!row.placeholder && !row.disabled) onActivate(row.id);
								}}
							>
								<span className={"classicyNavBrowserNameCell"}>
									<span className={"classicyNavBrowserDisclosure"}>
										{tree && row.folder && !row.placeholder && (
											// biome-ignore lint/a11y/noStaticElementInteractions: the keyboard discloses with Control-Right and Control-Left
											// biome-ignore lint/a11y/useKeyWithClickEvents: see above
											<span
												onMouseDown={(e) => e.stopPropagation()}
												onClick={() => onToggle(row.id, !row.expanded)}
											>
												<ClassicyTriangle
													direction={"right"}
													open={row.expanded === true}
													interactive={false}
												/>
											</span>
										)}
									</span>
									{row.icon && (
										<ClassicyIconImage
											className={"classicyNavBrowserIcon"}
											src={row.icon}
											drawnAt={16}
											width={16}
											alt={""}
											aria-hidden={true}
											dimmed={row.disabled ? "disabledItem" : false}
										/>
									)}
									<span className={"classicyNavBrowserName"}>{row.name}</span>
									{row.placeholder && onRetry && row.id.endsWith("#error") && (
										<button
											type={"button"}
											className={"classicyNavBrowserRetry"}
											onClick={() => onRetry(row.id)}
										>
											Retry
										</button>
									)}
								</span>
								<span className={"classicyNavBrowserDateCell"}>
									{dateLabel(row.modified)}
								</span>
							</div>
						);
					})}
					{/* The Date Modified column's width, measured where the rows draw it. */}
					<div
						className={"classicyNavBrowserRow classicyNavBrowserMeasure"}
						aria-hidden={true}
					>
						<span className={"classicyNavBrowserNameCell"} />
						<span className={"classicyNavBrowserDateCell"} ref={dateCellRef} />
					</div>
				</div>
			</ClassicyScrollArea>
		</div>
	);
};
