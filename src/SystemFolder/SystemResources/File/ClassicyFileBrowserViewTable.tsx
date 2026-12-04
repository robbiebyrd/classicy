import {
	iconImageByType,
	useClassicyFileTypeDisplayName,
} from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserUtils";
import { useClassicyDisplayFileName } from "@/SystemFolder/SystemResources/File/useClassicyDisplayFileName";
import "./ClassicyFileBrowserViewTable.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	type MouseEvent,
	memo,
	type RefObject,
	useCallback,
	useContext,
	useEffect,
	useImperativeHandle,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	classicyClockDay,
	classicyClockOffsetHours,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils";
import type { FinderListViewOptions } from "@/SystemFolder/Finder/FinderContext";
import {
	asFinderDate,
	classicyClockDate,
	FINDER_DATE_FORMS,
	type FinderDateForm,
	formatFinderClockDateForm,
	pickFinderDateForm,
} from "@/SystemFolder/Finder/FinderViewOptions";
import { isAliasKind } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconKinds";
import {
	ClassicyFileBrowserListMarqueeContext,
	isClassicyFileBrowserListBlank,
} from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserMarquee.internal";
import type {
	ClassicyFileBrowserArrangeKey,
	ClassicyFileBrowserMoveItems,
	ClassicyFileBrowserViewCommands,
} from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserViewIcons";
import { useClassicyFileCutPaths } from "@/SystemFolder/SystemResources/File/ClassicyFileClipboard";
import {
	CLASSICY_DROP_FOLDER_ATTRIBUTE,
	CLASSICY_FILE_PATH_ATTRIBUTE,
	type ClassicyFileDropEffect,
	type ClassicyFileDropTarget,
	startClassicyFileDrag,
} from "@/SystemFolder/SystemResources/File/ClassicyFileDrag";
import {
	classicyFileDragAppearanceCallbacks,
	useClassicyFileDragEndOnUnmount,
} from "@/SystemFolder/SystemResources/File/ClassicyFileDragAppearance.internal";
import {
	classicyFileDropEffects,
	useClassicyFileDropMenu,
} from "@/SystemFolder/SystemResources/File/ClassicyFileDropMenu";
import type { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import {
	ClassicyFileSystemEntryFileType,
	type ClassicyFileSystemEntryMetadata,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { listClassicyTrashItems } from "@/SystemFolder/SystemResources/File/ClassicyTrash";
import {
	isClassicyTrashFolder,
	useClassicyTrashIcon,
} from "@/SystemFolder/SystemResources/File/ClassicyTrashIcon.internal";
import { ClassicyIconImage } from "@/SystemFolder/SystemResources/Icon/ClassicyIconImage.internal";
import { ClassicyRenameField } from "@/SystemFolder/SystemResources/Icon/ClassicyRenameField.internal";
import {
	ClassicyTable,
	type ClassicyTableCellContext,
	type ClassicyTableColumn,
	type ClassicyTableColumnLayout,
	type ClassicyTableSelectionApi,
} from "@/SystemFolder/SystemResources/Table/ClassicyTable";
import { ClassicyTriangle } from "@/SystemFolder/SystemResources/Triangle/ClassicyTriangle";
import {
	type ClassicyZoomOrigin,
	classicyZoomOriginForPath,
} from "@/SystemFolder/SystemResources/Window/ClassicyZoomRects";

/**
 * A directory-list row. Mirrors the file-system metadata but adds `subRows`,
 * which is populated only for directories the user has disclosed (expanded) so
 * the tree is materialized lazily rather than all at once.
 */
type FileRow = ClassicyFileSystemEntryMetadata & {
	subRows?: FileRow[];
};

/** Folders (and drives) 0, files 1: the list's groups under `foldersFirst`. */
const folderRowGroup = (row: FileRow): number =>
	row._type === ClassicyFileSystemEntryFileType.Directory ||
	row._type === ClassicyFileSystemEntryFileType.Drive
		? 0
		: 1;

// Hoisted so its identity is stable across renders: the columns useMemo below
// keys on this object, and a fresh literal on every render (the omitted-prop
// case, when the component still re-renders on every size resolution) would
// invalidate the memo constantly — the same DOM-remount hazard fixed for
// renderers by 99fc5dd2.
/** The list's column for each Arrange Icons order. */
const ARRANGE_COLUMNS: Record<ClassicyFileBrowserArrangeKey, string> = {
	name: "_name",
	kind: "_type",
	size: "_size",
	modified: "_modifiedOn",
};

/** Every row path listed, disclosed folders' rows included. */
const listedRowPaths = (rows: FileRow[], into = new Set<string>()) => {
	for (const row of rows) {
		if (row._path) into.add(row._path);
		if (row.subRows) listedRowPaths(row.subRows, into);
	}
	return into;
};

const DEFAULT_LIST_COLUMN_FLAGS: FinderListViewOptions["columns"] = {
	modified: false,
	created: false,
	size: true,
	kind: true,
	label: false,
	comments: false,
	version: false,
};

type ClassicyFileBrowserViewTableProps = {
	fs: ClassicyFileSystem;
	path: string;
	appId: string;
	iconSize?: number;
	dirOnClickFunc?: (path: string, origin?: ClassicyZoomOrigin) => void;
	fileOnClickFunc?: (path: string, origin?: ClassicyZoomOrigin) => void;
	/**
	 * Opens every selected item at once, when a double-click opens the
	 * selection (ClassicyTable's `onActivateSelection`, under
	 * `layout.selection.modifiers: "windows"`). Omitted, a double-click
	 * opens its own row through `dirOnClickFunc` / `fileOnClickFunc`.
	 */
	openItemsFunc?: (paths: string[]) => void;
	holderRef?: RefObject<HTMLDivElement | null>;
	hideFilesCreatedAfter?: Date | string | number | null;
	/** List entries marked `_invisible`. Defaults to true. */
	showInvisible?: boolean;
	listViewOptions?: FinderListViewOptions;
	/** The in-world "now" for relative dates, already converted to the
	 *  virtual clock's local frame (`toLocalDate`: its UTC fields read the
	 *  clock's wall time). Omitted means Classicy's clock. Dates show in
	 *  Classicy's clock zone, as the menu bar's clock reads. */
	now?: Date;
	selectionApiRef?: RefObject<ClassicyTableSelectionApi | null>;
	/** Controlled selection by row path. Omit for uncontrolled. */
	selectedPaths?: string[];
	/**
	 * Called with the selected rows' paths whenever the selection changes,
	 * a row whose item left the folder dropped from it included.
	 */
	onSelectionChange?: (paths: string[]) => void;
	/**
	 * Called with the selection when a selection gesture leaves it as it was
	 * (a click on the row already selected alone), instead of
	 * `onSelectionChange`.
	 */
	onSelectionTouch?: (paths: string[]) => void;
	/** Receives the list's focusable keyboard target (see ClassicyTable's
	 *  `containerRef`), e.g. for a window's `initialFocusRef`. */
	focusTargetRef?: RefObject<HTMLDivElement | null>;
	/** Move items dragged out of the list (see `ClassicyFileBrowser`). */
	onMoveItems?: ClassicyFileBrowserMoveItems;
	/**
	 * Rename an item: called with its path and the name typed when a rename
	 * begun through `viewCommandsRef` (Explorer's Rename, New, F2) is
	 * committed. Return the item's new path when it was renamed, so the
	 * list keeps it selected. Without it, names are not editable.
	 */
	onRenameItem?: (path: string, name: string) => string | undefined;
	/**
	 * Receives the list's commands (`ClassicyFileBrowserViewCommands`):
	 * select, rename in place, and sort by a column (Arrange Icons); it
	 * places nothing and lines nothing up.
	 */
	viewCommandsRef?: RefObject<ClassicyFileBrowserViewCommands | null>;
	/** Extra class names, merged onto the table's root after the component's own. */
	className?: string;
	/** Inline style for the table's root. */
	style?: CSSProperties;
	/** The package's column metrics (`ClassicyFileBrowser` reads them). */
	columnMetrics?: ClassicyFileBrowserListColumnMetrics;
	/** The columns' order and widths kept for this list (a Finder window's). */
	columnLayout?: ClassicyFileBrowserListColumnLayout;
	/** Told the columns' order and widths when a resize or a move ends. */
	onColumnLayoutChange?: (layout: ClassicyTableColumnLayout) => void;
};

/**
 * A list view's column metrics, from the active package's optional
 * `fileBrowserList` knobs (Platinum: Mac OS 8.5's; the 8.5 audit's F4, F6
 * and F7). With `nameColumnWidth` set, the list is 8.5's: the columns take
 * these widths, the last one fills the list, the headers but Name move,
 * and the dates pick their form by their column's width. Without, the
 * columns keep the table's own widths and the dates one form.
 */
export type ClassicyFileBrowserListColumnMetrics = {
	/** Name's width, px (8.5: 215). */
	nameColumnWidth?: number;
	/** Date Modified's and Date Created's width, px (8.5: 178). */
	dateColumnWidth?: number;
	/** Size's width, px (8.5: 66). */
	sizeColumnWidth?: number;
	/** Kind's own width, px, wherever it stands (8.5: about 170). */
	kindColumnWidth?: number;
	/** The narrowest a date column resizes to, px (8.5: 83). */
	dateColumnMinWidth?: number;
	/** The room a date form needs past its text, px (8.5: 21-25 past its ink; Platinum: 11, for Classicy's wider type). */
	dateFitPadding?: number;
};

/** A list's column order and widths, as a Finder window keeps them. */
export type ClassicyFileBrowserListColumnLayout = {
	order?: readonly string[];
	widths?: Readonly<Record<string, number>>;
};

/** A canvas context for measuring text, made on first use (none in jsdom). */
let measureContext: CanvasRenderingContext2D | null | undefined;
const measureText = (font: string, text: string): number | undefined => {
	if (measureContext === undefined) {
		try {
			measureContext =
				typeof document === "undefined" ||
				typeof navigator === "undefined" ||
				navigator.userAgent.includes("jsdom")
					? null
					: document.createElement("canvas").getContext("2d");
		} catch {
			measureContext = null;
		}
	}
	if (!measureContext) return undefined;
	measureContext.font = font;
	return measureContext.measureText(text).width;
};

/**
 * A list view's date, in the longest of Mac OS 8.5's forms that fits its
 * column (`width`, the column as drawn; the 8.5 audit's F7), else the
 * abbreviated form: with no width or padding known, or no way to measure.
 *
 * Its props are primitives (`value` and `now` in epoch ms, already on
 * Classicy's clock) and it is memoized, so a row re-rendered for a selection
 * change (a click, an arrow key, each move of the selection rectangle)
 * renders no date cell and measures no text: the forms are measured again
 * only when the date, the clock's minute, the column width or the padding
 * changes.
 */
const FinderListDate = memo(
	({
		value,
		now,
		relative,
		width,
		padding,
	}: {
		value: number | undefined;
		now: number;
		relative: boolean;
		width: number | undefined;
		padding: number | undefined;
	}) => {
		const ref = useRef<HTMLSpanElement | null>(null);
		const texts = useMemo(() => {
			const date = value === undefined ? undefined : new Date(value);
			const today = new Date(now);
			return Object.fromEntries(
				FINDER_DATE_FORMS.map((form) => [
					form,
					formatFinderClockDateForm(date, today, relative, form),
				]),
			) as Record<FinderDateForm, string>;
		}, [value, now, relative]);
		const [form, setForm] = useState<FinderDateForm>("abbreviated");
		useLayoutEffect(() => {
			const span = ref.current;
			const font = span ? getComputedStyle(span).font : "";
			if (
				!span ||
				!width ||
				padding === undefined ||
				measureText(font, texts.long) === undefined
			) {
				setForm("abbreviated");
				return;
			}
			setForm(
				pickFinderDateForm(
					texts,
					width,
					padding,
					(text) => measureText(font, text) ?? 0,
				),
			);
		}, [texts, width, padding]);
		return <span ref={ref}>{texts[form]}</span>;
	},
);

// Marks a row's name cell with its path, so a drag can find every dragged
// row's icon and name to outline them.

export const ClassicyFileBrowserViewTable: FunctionalComponent<ClassicyFileBrowserViewTableProps> =
	memo(
		({
			fs,
			path,
			iconSize = 64,
			appId,
			dirOnClickFunc = () => {},
			fileOnClickFunc = () => {},
			openItemsFunc,
			hideFilesCreatedAfter = null,
			showInvisible = true,
			listViewOptions,
			now,
			selectionApiRef,
			selectedPaths,
			onSelectionChange,
			onSelectionTouch,
			focusTargetRef,
			onMoveItems,
			onRenameItem,
			viewCommandsRef,
			className,
			style,
			columnMetrics,
			columnLayout,
			onColumnLayoutChange,
		}) => {
			// The latest selection, so a drag that starts on a selected row
			// carries every selected row (Mac OS 8 list views did).
			const selectionRef = useRef<string[]>(selectedPaths ?? []);
			useEffect(() => {
				if (selectedPaths) selectionRef.current = selectedPaths;
			}, [selectedPaths]);
			// The table commits on every selection gesture: one that leaves
			// the selection as it was is a touch, not a change.
			const trackSelection = useCallback(
				(paths: string[]) => {
					const before = selectionRef.current;
					if (
						paths.length === before.length &&
						paths.every((p, i) => p === before[i])
					) {
						onSelectionTouch?.(paths);
						return;
					}
					selectionRef.current = paths;
					onSelectionChange?.(paths);
				},
				[onSelectionChange, onSelectionTouch],
			);
			// The table's own selection and sort handle, forwarded to the
			// caller's `selectionApiRef` (Explorer's commands below use it too).
			const tableApiRef = useRef<ClassicyTableSelectionApi | null>(null);
			useImperativeHandle(
				selectionApiRef,
				() => ({
					selectAll: () => tableApiRef.current?.selectAll(),
					select: (ids) => tableApiRef.current?.select?.(ids),
					sortBy: (columnId, desc) =>
						tableApiRef.current?.sortBy?.(columnId, desc),
				}),
				[],
			);
			// A row whose item left this folder (moved, trashed, renamed,
			// removed) leaves the selection, as an icon leaves the icon view's,
			// through the table, so the change is reported. Keyed on `fs`,
			// whose identity changes with every mutation: idempotent.
			useEffect(() => {
				const selection = selectionRef.current;
				if (selection.length === 0) return;
				const prefix = `${path}:`;
				const kept = selection.filter(
					(p) => p.startsWith(prefix) && !!fs.resolve(p),
				);
				if (kept.length !== selection.length)
					tableApiRef.current?.select?.(kept);
			}, [fs, path]);

			// A row drag in progress ends (canceled) before the list unmounts.
			const endFileDragOnUnmount = useClassicyFileDragEndOnUnmount();
			// Button 2 drags too, ending in Windows 98 SE's transfer menu
			// (`layout.transfer.secondaryButton` "menu").
			const dropMenu = useClassicyFileDropMenu();
			const startRowDrag = useCallback(
				(
					e: MouseEvent<HTMLDivElement>,
					rowPath: string,
					emitDrag: ClassicyTableCellContext["emitDrag"],
				) => {
					if (!dropMenu.startsDrag(e) || !onMoveItems) return;
					const table = (e.currentTarget as HTMLElement).closest(
						".classicyFileBrowserViewTableContainer",
					);
					// What the drag carries: the selection when the row is in it,
					// else the row alone, read once, when the drag begins (the
					// pointer past the threshold) or ends, rather than at this
					// press, which the table's own handler (below this cell's)
					// may still select with (`selection.selectOn` "press";
					// comctl32 begins a drag from the selection the press made).
					// Under a package that selects at the click the press changes
					// nothing, so it is the selection the press found either way.
					let dragged: string[] | null = null;
					const draggedPaths = () => {
						if (!dragged) {
							const selection = selectionRef.current;
							dragged = selection.includes(rowPath) ? selection : [rowPath];
						}
						return dragged;
					};
					const cellsOf = (paths: string[]) =>
						paths
							.map((p) =>
								Array.from(
									table?.querySelectorAll(
										`[${CLASSICY_FILE_PATH_ATTRIBUTE}]`,
									) ?? [],
								).find(
									(el) => el.getAttribute(CLASSICY_FILE_PATH_ATTRIBUTE) === p,
								),
							)
							.filter((el): el is Element => el !== undefined);
					// The drop: into another folder or the desktop, by its effect;
					// let go in the list's own folder, a move does nothing, a copy
					// or shortcut is made beside its item ("Copy of", "Shortcut
					// to").
					const transferAt =
						(
							target: ClassicyFileDropTarget,
							_point: [number, number],
							outlineTopLeft: [number, number],
						) =>
						(effect: ClassicyFileDropEffect) => {
							if (
								effect === "move" &&
								target.destination.kind === "folder" &&
								target.destination.path === path
							) {
								return;
							}
							onMoveItems(
								draggedPaths(),
								target.destination,
								outlineTopLeft,
								target,
								effect,
							);
						};
					const appearanceCallbacks =
						emitDrag && classicyFileDragAppearanceCallbacks(emitDrag);
					const abandon = startClassicyFileDrag({
						start: {
							clientX: e.clientX,
							clientY: e.clientY,
							ctrlKey: e.ctrlKey,
							shiftKey: e.shiftKey,
						},
						// Read when the outline is first drawn.
						get parts() {
							return cellsOf(draggedPaths()).map((cell) => ({
								image: cell.querySelector("img"),
								label: cell.querySelector(
									".classicyFileBrowserViewTableRowIconLabel",
								),
							}));
						},
						source: e.currentTarget,
						...appearanceCallbacks,
						...dropMenu.dragOptions(e, {
							effects: (target) =>
								classicyFileDropEffects(fs, draggedPaths(), target.destination),
							onStart: appearanceCallbacks?.onStart,
							transferAt,
						}),
						onDrop: (target, point, outlineTopLeft, effect) => {
							if (target) transferAt(target, point, outlineTopLeft)(effect);
						},
					});
					endFileDragOnUnmount(abandon);
				},
				[onMoveItems, path, endFileDragOnUnmount, dropMenu, fs],
			);
			// Derive the effective options once, so an omitted prop reproduces
			// today's rendering — three columns, sizes computed, no dates.
			// Where the package draws the column titles: in the list (Mac OS 8)
			// or above it, over the window's scroll bar (System 7).
			const layout = useClassicyAppearanceLayout();
			const headerPlacement = layout.fileBrowser?.listColumnTitles ?? "inList";
			// Folders before files, whatever the sort (Windows Explorer), under
			// a package that says so; else sorted together (the Finder).
			const foldersFirst = layout.fileList?.foldersFirst === true;
			// Under Windows' mouse a Control-press drags a copy; on the Mac it is
			// the contextual-menu click.
			const windowsMouse = layout.mouse === "windows";
			// A shortcut's row icon takes the badge where the package draws one
			// in windows too (`layout.icon.aliasBadge` "everywhere"; WIG Ch.11
			// "Displaying Objects", p.230): the same art at the row's size.
			const badgeAliases = layout.icon?.aliasBadge === "everywhere";
			const aliasBadge = useClassicyAsset("systemArt", "aliasBadge") ?? "";
			const columnFlags = listViewOptions?.columns ?? DEFAULT_LIST_COLUMN_FLAGS;
			const computeFolderSizes = listViewOptions?.calculateFolderSizes ?? true;
			const relativeDates = listViewOptions?.useRelativeDate ?? true;
			// Dates show in Classicy's clock, as the menu bar's clock and Find
			// File's Items Found read it, never the browser's zone. With no
			// `now`, "now" is the clock's day, selected as a day, so the clock's
			// minute ticks redraw nothing until it changes.
			const clockOffsetHours = useAppManager((s) =>
				classicyClockOffsetHours(s.System.Manager.DateAndTime.timeZoneOffset),
			);
			const clockDay = useAppManager((s) =>
				classicyClockDay(
					s.System.Manager.DateAndTime.dateTime,
					classicyClockOffsetHours(s.System.Manager.DateAndTime.timeZoneOffset),
				),
			);
			// A fresh `Date` on every render would invalidate the columns
			// useMemo constantly — see 99fc5dd2. Guard it to a stable Date keyed
			// only on the caller-supplied instant, or the clock's day.
			const nowMs = now?.getTime();
			const effectiveNow = useMemo(
				() =>
					nowMs === undefined
						? new Date(`${clockDay}T12:00:00.000Z`)
						: new Date(nowMs),
				[nowMs, clockDay],
			);

			// Which directories are disclosed, keyed by full path. Controlled here
			// (not inside ClassicyTable) because the lazily-materialized `subRows`
			// below depend on it.
			const [expandedPaths, setExpandedPaths] = useState<string[]>([]);
			// The active package's Trash art, for a listing of the root.
			const trashIcon = useClassicyTrashIcon(
				listClassicyTrashItems(fs).length > 0,
			);

			// Takes the row's own full path rather than rebuilding one from the
			// table's `path` prop: disclosed rows can sit several levels below it,
			// and rebuilding would drop the intervening directories.
			//
			// The row's icon is its zoom origin, for a window it opens: the
			// row the table activated, found by its path in this list (in the
			// document, for a table given no container ref).
			const openFileOrFolder = (
				properties: ClassicyFileSystemEntryMetadata,
				entryPath: string,
			) => {
				const scope =
					focusTargetRef?.current ??
					(typeof document === "undefined" ? null : document);
				const origin = scope
					? classicyZoomOriginForPath(scope, entryPath)
					: undefined;
				const open =
					properties._type === "directory" ? dirOnClickFunc : fileOnClickFunc;
				return origin ? open(entryPath, origin) : open(entryPath);
			};

			// Folder sizes resolve asynchronously; cache them by path so a rebuild of
			// the (lazily materialized) tree keeps the sizes we've already computed.
			const [sizes, setSizes] = useState<Map<string, number>>(new Map());

			const expandedPathSet = useMemo(
				() => new Set(expandedPaths),
				[expandedPaths],
			);

			// Build the currently-visible rows for a directory. A disclosed directory
			// recursively contributes its children as `subRows`, one depth deeper.
			const data = useMemo(() => {
				const buildRows = (dirPath: string): FileRow[] => {
					// Thread the virtual-clock cutoff through every level so files
					// "created in the future" stay hidden in disclosed subfolders too.
					const directoryItems = fs.filterByType(
						dirPath,
						undefined,
						showInvisible,
						hideFilesCreatedAfter,
					);
					return Object.entries(directoryItems).map(([filename, metadata]) => {
						const rowPath = `${dirPath}:${filename}`;
						const filtered = {} as Record<string, unknown>;
						for (const [key, value] of Object.entries(metadata)) {
							if (key.startsWith("_")) {
								filtered[key] = value;
							}
						}
						filtered._name = filename;
						filtered._path = rowPath;
						// A listing of the root shows the Trash (when invisibles
						// show): drawn with the active package's art, not its
						// stored `_icon` (kept when no package has Trash art).
						if (trashIcon && isClassicyTrashFolder(fs, dirPath, filename)) {
							filtered._icon = trashIcon;
						}
						filtered._size = sizes.has(rowPath)
							? sizes.get(rowPath)
							: typeof metadata._size === "number"
								? metadata._size
								: undefined;
						const row = filtered as FileRow;
						if (
							metadata._type === ClassicyFileSystemEntryFileType.Directory &&
							expandedPathSet.has(rowPath)
						) {
							row.subRows = buildRows(rowPath);
						}
						return row;
					});
				};
				return buildRows(path);
			}, [
				fs,
				path,
				sizes,
				expandedPathSet,
				hideFilesCreatedAfter,
				showInvisible,
				trashIcon,
			]);

			// Resolve sizes for any visible row we don't have a size for yet, keyed by
			// path so newly-disclosed folders pick up their sizes too.
			useEffect(() => {
				if (!computeFolderSizes) return;
				let canceled = false;
				const pending: string[] = [];
				const collect = (rows: FileRow[]) => {
					rows.forEach((row) => {
						if (
							typeof row._size !== "number" &&
							row._path &&
							!sizes.has(row._path)
						) {
							pending.push(row._path);
						}
						if (row.subRows) collect(row.subRows);
					});
				};
				collect(data);

				pending.forEach((rowPath) => {
					fs.size(rowPath).then((resolvedSize) => {
						if (canceled) return;
						setSizes((prev) => {
							if (prev.has(rowPath)) return prev;
							const next = new Map(prev);
							next.set(rowPath, resolvedSize);
							return next;
						});
					});
				});

				return () => {
					canceled = true;
				};
			}, [data, fs, sizes, computeFolderSizes]);

			// Inside a ClassicyFileBrowser, which starts its selection
			// rectangle from a press beside a row's icon and name.
			const marqueeBesideNames = useContext(
				ClassicyFileBrowserListMarqueeContext,
			);
			// Explorer's commands (`viewCommandsRef`): the table's own selection
			// and sort, through a handle forwarded to the caller's
			// `selectionApiRef`; a selection or a rename asked for a row not
			// listed yet (New makes the item, then asks) waits for the listing
			// that shows it.
			const [renaming, setRenaming] = useState<string | null>(null);
			const pendingCommandsRef = useRef<{
				select?: string[];
				rename?: string;
			}>({});
			const renamable = (rowPath: string): boolean => {
				if (!onRenameItem) return false;
				const entry = fs.resolve(rowPath);
				const parent = fs.resolve(
					rowPath.split(fs.separator).slice(0, -1).join(fs.separator),
				);
				return (
					!!entry &&
					entry._type !== ClassicyFileSystemEntryFileType.Drive &&
					entry._system !== true &&
					entry._readOnly !== true &&
					entry._derived !== true &&
					parent?._readOnly !== true
				);
			};
			const applyPendingCommands = () => {
				const listed = listedRowPaths(data);
				const pending = pendingCommandsRef.current;
				if (pending.select?.every((p) => listed.has(p))) {
					const paths = pending.select;
					pending.select = undefined;
					tableApiRef.current?.select?.(paths);
				}
				if (pending.rename !== undefined && listed.has(pending.rename)) {
					const target = pending.rename;
					pending.rename = undefined;
					if (renamable(target)) setRenaming(target);
				}
			};
			// biome-ignore lint/correctness/useExhaustiveDependencies: the listing is the trigger; the pending commands are read from a ref
			useEffect(() => {
				applyPendingCommands();
			}, [data]);
			useImperativeHandle(viewCommandsRef, () => ({
				select: (paths) => {
					pendingCommandsRef.current.select = [...paths];
					applyPendingCommands();
				},
				rename: (rowPath) => {
					pendingCommandsRef.current.rename = rowPath;
					applyPendingCommands();
				},
				place: () => {},
				arrange: (key) =>
					tableApiRef.current?.sortBy?.(ARRANGE_COLUMNS[key], false),
				lineUp: () => {},
			}));
			// The Kind column's names (the package's `fileTypeNames`) and the
			// shown names (`layout.files.extensions` "hideRegistered": a
			// registered type's extension hidden, a rename keeping it).
			const typeName = useClassicyFileTypeDisplayName();
			const shownNames = useClassicyDisplayFileName();
			// The items cut and waiting for a Paste (Explorer's Cut): each row's
			// container carries `classicyFileCut`.
			const cutPaths = useClassicyFileCutPaths(fs.storageKey);
			const commitRename = useCallback(
				(rowPath: string, typed: string) => {
					setRenaming(null);
					const oldName = rowPath.split(fs.separator).pop() ?? "";
					const name =
						typed + shownNames.hiddenExtension(oldName, fs.resolve(rowPath));
					if (name === oldName) return;
					const renamed = onRenameItem?.(rowPath, name);
					if (typeof renamed === "string" && renamed !== rowPath) {
						pendingCommandsRef.current.select = [renamed];
					}
				},
				[fs, onRenameItem, shownNames],
			);

			const columns = useMemo<ClassicyTableColumn<FileRow>[]>(() => {
				// A file's date, an instant, as Classicy's clock reads it.
				// In epoch ms, so an unchanged date compares equal across
				// renders (FinderListDate is memoized).
				const inClock = (date: Date | undefined) =>
					date && classicyClockDate(date, clockOffsetHours).getTime();
				const todayMs = effectiveNow.getTime();
				// Mac OS 8.5's widths, when the package gives them (F4, F6).
				const m = columnMetrics ?? {};
				const width = (w: number | undefined) =>
					w !== undefined && w > 0 ? { width: w } : {};
				const dateColumn = {
					...width(m.dateColumnWidth),
					...(m.dateColumnMinWidth ? { minWidth: m.dateColumnMinWidth } : {}),
				};
				const fitPadding = m.nameColumnWidth ? m.dateFitPadding : undefined;
				const cols: ClassicyTableColumn<FileRow>[] = [
					{
						id: "_name",
						title: "Filename",
						...width(m.nameColumnWidth),
						// Name stays first (8.5).
						reorderable: false,
						accessor: (row) => row._name ?? "",
						render: (row, expansion) => {
							const iconSrc = row._icon || iconImageByType(row._type);
							return (
								// biome-ignore lint/a11y/noStaticElementInteractions: a press here may start a drag; keyboard users move items through the table's own selection
								<div
									className={classNames(
										"classicyFileBrowserViewTableRowContainer",
										row._path !== undefined &&
											cutPaths.has(row._path) &&
											"classicyFileCut",
									)}
									{...{ [CLASSICY_FILE_PATH_ATTRIBUTE]: row._path }}
									{...(row._type ===
										ClassicyFileSystemEntryFileType.Directory && row._path
										? { [CLASSICY_DROP_FOLDER_ATTRIBUTE]: row._path }
										: {})}
									onMouseDown={(e) => {
										// A press beside the icon and name starts the
										// browser's selection rectangle, not a drag (alone,
										// with no browser around it, it drags), and a
										// Control-press is the Mac's contextual-menu click,
										// never a drag (under Windows' mouse Control drags a
										// copy).
										if (
											marqueeBesideNames &&
											((e.ctrlKey && !windowsMouse) ||
												(e.target instanceof Element &&
													isClassicyFileBrowserListBlank(
														e.target,
														e.clientX,
														e.clientY,
													)))
										)
											return;
										if (row._path)
											startRowDrag(e, row._path, expansion.emitDrag);
									}}
									style={
										{
											paddingLeft: `calc(var(--window-control-size) * ${expansion.depth})`,
											// The row's icon as a mask, for a package that draws
											// a selected icon through its own shape (Windows 98's
											// dither), as ClassicyIcon publishes its own.
											"--classicy-icon-mask": `url("${iconSrc}")`,
										} as CSSProperties
									}
								>
									{/* Fixed-width gutter so files line up with folders at the
								    same depth; only folders put a triangle in it. */}
									<span className={"classicyFileBrowserViewTableDisclosure"}>
										{expansion.canExpand && (
											// biome-ignore lint/a11y/noStaticElementInteractions: swallows the click so toggling disclosure never doubles as a row selection
											// biome-ignore lint/a11y/useKeyWithClickEvents: the triangle itself owns keyboard toggling; this wrapper only stops mouse bubbling
											<span
												className={
													"classicyFileBrowserViewTableDisclosureTriangle"
												}
												onClick={(e) => e.stopPropagation()}
												// A press on the triangle toggles; it never starts a drag.
												onMouseDown={(e) => e.stopPropagation()}
											>
												<ClassicyTriangle
													direction={"right"}
													open={expansion.isExpanded}
													onToggle={expansion.toggle}
												/>
											</span>
										)}
									</span>
									{/* The Finder draws a selected item's icon selected: the
									active package's selected image when it has one,
									else the stylesheet's darkening. */}
									{(() => {
										const rowIcon = (
											<ClassicyIconImage
												src={iconSrc}
												drawnAt={iconSize}
												width={iconSize}
												alt={row._path}
												className={"classicyFileBrowserViewTableRowIcon"}
												// Firefox would start an HTML drag of the image
												// and stop the row drag's mousemoves.
												draggable={false}
												selectable
												selected={expansion.selected === true}
											/>
										);
										return badgeAliases && isAliasKind(row._type) ? (
											<span className={"classicyIconImage"}>
												{rowIcon}
												<span
													className={"classicyIconAliasBadge"}
													aria-hidden={true}
												>
													<img src={aliasBadge} alt="" />
												</span>
											</span>
										) : (
											rowIcon
										);
									})()}
									{renaming !== null && row._path === renaming ? (
										<ClassicyRenameField
											className={"classicyFileBrowserViewTableRename"}
											name={shownNames.display(row._name ?? "", row)}
											onCommit={(name) => commitRename(renaming, name)}
											onCancel={() => setRenaming(null)}
										/>
									) : (
										<span
											className={"classicyFileBrowserViewTableRowIconLabel"}
										>
											{shownNames.display(row._name ?? "", row)}
										</span>
									)}
								</div>
							);
						},
					},
				];
				if (columnFlags.modified) {
					cols.push({
						id: "_modifiedOn",
						title: "Date Modified",
						// asFinderDate on BOTH paths: the tree round-trips through JSON,
						// so this field is an ISO string at runtime, not a Date.
						accessor: (row) => asFinderDate(row._modifiedOn)?.getTime() ?? 0,
						...dateColumn,
						render: (row, cell) => (
							<FinderListDate
								value={inClock(asFinderDate(row._modifiedOn))}
								now={todayMs}
								relative={relativeDates}
								width={cell.width}
								padding={fitPadding}
							/>
						),
					});
				}
				if (columnFlags.created) {
					cols.push({
						id: "_createdOn",
						title: "Date Created",
						accessor: (row) => asFinderDate(row._createdOn)?.getTime() ?? 0,
						...dateColumn,
						render: (row, cell) => (
							<FinderListDate
								value={inClock(asFinderDate(row._createdOn))}
								now={todayMs}
								relative={relativeDates}
								width={cell.width}
								padding={fitPadding}
							/>
						),
					});
				}
				if (columnFlags.size) {
					cols.push({
						id: "_size",
						title: "Size",
						...width(m.sizeColumnWidth),
						accessor: (row) => row._size,
						render: (row) => (
							<span>
								{row._size === undefined
									? computeFolderSizes
										? "Calculating…"
										: "—"
									: row._size === -1
										? "—"
										: fs.formatSize(row._size)}
							</span>
						),
					});
				}
				if (columnFlags.kind) {
					cols.push({
						id: "_type",
						title: "Kind",
						...width(m.kindColumnWidth),
						accessor: (row) => row._type,
						render: (row) => <span>{typeName(row._type)}</span>,
					});
				}
				if (columnFlags.label) {
					cols.push({
						id: "_label",
						title: "Label",
						accessor: (row) => row._label ?? "",
						render: (row) => <span>{row._label ?? "—"}</span>,
					});
				}
				if (columnFlags.comments) {
					cols.push({
						id: "_comments",
						title: "Comments",
						accessor: (row) => row._comments ?? "",
						render: (row) => <span>{row._comments ?? "—"}</span>,
					});
				}
				if (columnFlags.version) {
					cols.push({
						id: "_version",
						title: "Version",
						accessor: (row) => row._version ?? "",
						render: (row) => <span>{row._version ?? "—"}</span>,
					});
				}
				return cols;
			}, [
				fs,
				iconSize,
				columnFlags,
				effectiveNow,
				clockOffsetHours,
				relativeDates,
				computeFolderSizes,
				startRowDrag,
				marqueeBesideNames,
				windowsMouse,
				columnMetrics,
				renaming,
				commitRename,
				typeName,
				shownNames,
				cutPaths,
				badgeAliases,
				aliasBadge,
			]);
			// 8.5's list (the package gives Name's width): the last column
			// fills, the headers move, the kept layout applies.
			const listOf85 = !!columnMetrics?.nameColumnWidth;

			return (
				<ClassicyTable<FileRow>
					key={`${appId}_filebrowser_${path}`}
					className={classNames(
						"classicyFileBrowserViewTableContainer",
						// The rows keep clear of the sticky column header only
						// where it is drawn in the list's own scroller (its
						// stylesheet); above the list there is none to clear.
						headerPlacement === "inList"
							? "classicyFileBrowserViewTableHeaderInList"
							: "",
						className,
					)}
					// The rows' icon size, for a package that places the name
					// column's title over the names (System 7's, above the list).
					style={
						{
							"--classicy-file-browser-icon-size": `${iconSize}px`,
							...style,
						} as CSSProperties
					}
					columns={columns}
					rows={data}
					getRowId={(row) => row._path ?? ""}
					getSubRows={(row) => row.subRows}
					rowCanExpand={(row) =>
						row._type === ClassicyFileSystemEntryFileType.Directory
					}
					expanded={expandedPaths}
					onToggleRow={(rowPath, open) =>
						setExpandedPaths((prev) =>
							open ? [...prev, rowPath] : prev.filter((p) => p !== rowPath),
						)
					}
					defaultSort={{ columnId: "_name" }}
					headerPlacement={headerPlacement}
					sortGroup={foldersFirst ? folderRowGroup : undefined}
					onActivateRow={(_, row) => openFileOrFolder(row, row._path ?? "")}
					onActivateSelection={openItemsFunc}
					// Rows drag as Finder items when they can be moved, so a
					// press dragged across them never selects a range.
					rowsDrag={onMoveItems !== undefined}
					// ClassicyTable puts `selected` on a selected row itself.
					rowClassName={() => "classicyFileBrowserViewTableRow"}
					selectionMode={"multi"}
					selectionApiRef={tableApiRef}
					selected={selectedPaths}
					onSelectionChange={trackSelection}
					containerRef={focusTargetRef}
					// The window is the list's only scroller (#271; see the
					// stylesheet).
					scrollable={false}
					fillLastColumn={listOf85}
					reorderColumns={listOf85}
					// A kept layout is the 8.5 list's alone: a package without
					// its knobs (System 7) draws its own columns, whatever
					// another package stored (finder round 5, finding 7).
					columnWidths={listOf85 ? columnLayout?.widths : undefined}
					columnOrder={listOf85 ? columnLayout?.order : undefined}
					onColumnLayoutChange={listOf85 ? onColumnLayoutChange : undefined}
				/>
			);
		},
	);

ClassicyFileBrowserViewTable.displayName = "ClassicyFileBrowserViewTable";
