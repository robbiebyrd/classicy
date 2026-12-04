import {
	createContext,
	type ReactElement,
	type RefObject,
	useEffect,
	useRef,
} from "react";
import {
	isClassicyContextualPress,
	isClassicyControlPress,
	openClassicyControlPressContextMenu,
	swallowClassicyPressClick,
} from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualPress.internal";
import {
	classicyIconMarqueeSelection,
	classicyRectsIntersect,
} from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserIconSelection";
import { CLASSICY_FILE_PATH_ATTRIBUTE } from "@/SystemFolder/SystemResources/File/ClassicyFileDrag";
import { onClassicyPointerStreamLost } from "@/SystemFolder/SystemResources/File/ClassicyPointerStreamLost.internal";
import {
	type ClassicyMarqueeBounds,
	type ClassicyMarqueeItem,
	useClassicyMarqueeSelection,
} from "@/SystemFolder/SystemResources/File/useClassicyMarqueeSelection.internal";
import { onClassicyEscapeCancel } from "@/SystemFolder/SystemResources/Keyboard/useClassicyEscapeCancel.internal";
import { CLASSICY_PRESS_REPEAT_INTERVAL_MS } from "@/SystemFolder/SystemResources/LittleArrows/useClassicyPressRepeat.internal";
import {
	type ClassicyScrollAxisMetrics,
	classicyScrollAxisEnds,
} from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollAreaMetrics";
import { classicyScrollViewportOf } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollViewportRegistry.internal";
/**
 * True inside a `ClassicyFileBrowser` showing its list: the browser starts a
 * selection rectangle from a press beside a row's icon and name, so the row
 * does not drag from there. A `ClassicyFileBrowserViewTable` used alone has
 * no rectangle, and its rows still drag from anywhere in the name cell.
 * @internal
 */
export const ClassicyFileBrowserListMarqueeContext = createContext(false);

/**
 * The window contents a file browser scrolls in (a `ClassicyScrollArea`'s
 * viewport), which a selection rectangle held past its edge scrolls, or null
 * when the browser does not scroll in one.
 * @internal
 */
export const classicyFileBrowserScroller = (
	el: Element | null,
): HTMLElement | null =>
	el?.closest<HTMLElement>(
		".classicyScrollAreaViewport:not(.classicyScrollAreaViewportClipped)",
	) ?? null;

/**
 * Whether a press on `target`, inside `area` (the window contents), is on the
 * empty space around `surface` rather than on anything in it: the surface
 * itself, or an element it lies in (the window contents below it, once they
 * scroll past its box).
 * @internal
 */
export const isClassicyFileBrowserBackground = (
	target: Element,
	surface: Element,
	area: Element,
): boolean => area.contains(target) && target.contains(surface);

// Whether a client point lies in an element's box. An element with no box
// (not laid out) is taken to hold it: the press is on the item.
const holds = (el: Element | null, x: number, y: number): boolean => {
	if (!el) return false;
	const r = el.getBoundingClientRect();
	if (r.width <= 0 || r.height <= 0) return true;
	return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
};

/**
 * Whether a press in the list view, at client `x`, `y` on `target`, is on a
 * row's empty space, where the Mac OS 8.1 Finder starts a selection
 * rectangle: the name column beside the item's icon and name (the cell's
 * padding, an empty disclosure gutter, the space after the name). A press on
 * the icon, the name, a disclosure triangle or another column is on the row.
 * @internal
 */
export const isClassicyFileBrowserListBlank = (
	target: Element,
	x: number,
	y: number,
): boolean => {
	if (target.matches(".classicyFileBrowserViewTableDisclosure")) return true;
	if (target.matches("td"))
		return (
			target.querySelector(
				":scope > .classicyFileBrowserViewTableRowContainer",
			) !== null
		);
	if (!target.matches(".classicyFileBrowserViewTableRowContainer"))
		return false;
	return (
		!holds(target.querySelector("img"), x, y) &&
		!holds(
			target.querySelector(".classicyFileBrowserViewTableRowIconLabel"),
			x,
			y,
		)
	);
};

/**
 * Whether a press on `target` is on the list view's own empty space outside
 * its table: below the rows, or beside a table narrower than the window.
 * That is the list's container, outside the table; a press on the
 * browser's root itself is the background already
 * (`isClassicyFileBrowserBackground`: the root contains itself).
 * The list fills the window contents (the root and the table's container
 * are as tall as the window), so in a browser such a press lands on them
 * rather than on the window contents around the browser.
 * @internal
 */
export const isClassicyFileBrowserListOutsideTable = (
	target: Element,
	root: Element,
): boolean =>
	root.contains(target) &&
	target.matches(".classicyTableContainer") &&
	target.closest("table") === null;

/**
 * Where a list's rows show in its scroller: the scroller's box, less the
 * column titles where they lie inside it (Platinum's, `inList`, sticky at its
 * top), so the rectangle is cut under them and scrolls up past them. Null
 * when the list scrolls in nothing.
 * @internal
 */
export const classicyFileBrowserListBounds = (
	root: Element | null,
): ClassicyMarqueeBounds | null => {
	const scroller = classicyFileBrowserScroller(root);
	if (!scroller) return null;
	const r = scroller.getBoundingClientRect();
	const head = root
		?.querySelector(".classicyTableHeader:not(.classicyTableHeaderHidden)")
		?.getBoundingClientRect();
	const top =
		head && head.height > 0 && head.bottom > r.top && head.top < r.bottom
			? Math.max(r.top, head.bottom)
			: r.top;
	return { left: r.left, top, right: r.right, bottom: r.bottom };
};

/**
 * The list view's selection rectangle (the Mac OS 8.1 Finder has one there
 * too): a press on a row's empty space or below the rows starts it, and it
 * selects the rows whose icon or name it touches, through the table's
 * selection. `root` is the browser's own element, which the rectangle is
 * drawn in; render the returned element inside it.
 * @internal
 */
export function useClassicyFileBrowserListMarquee({
	rootRef,
	enabled,
	getSelection,
	select,
	windowsKeys = false,
	secondarySelects = false,
}: {
	rootRef: RefObject<HTMLElement | null>;
	enabled: boolean;
	getSelection: () => string[];
	select: (paths: string[]) => void;
	/**
	 * Windows Explorer's rules (`layout.fileBrowser.keys` "windows"; WIG
	 * Ch.5 "Region Selection", p.42): Shift adds the rows the rectangle
	 * touches and Control (or ⌘) toggles them (`classicyIconMarqueeSelection`),
	 * and a Control-press is no contextual-menu click. Else the Mac OS 8.1
	 * Finder's: Shift toggles them.
	 */
	windowsKeys?: boolean;
	/**
	 * Button 2 starts the rectangle too, clearing the selection
	 * (`selection.secondaryButton` "select", comctl32's LISTVIEW_RButtonDown).
	 */
	secondarySelects?: boolean;
}): ReactElement {
	const selectionRef = useRef({ getSelection, select });
	selectionRef.current = { getSelection, select };
	const { start, marquee } = useClassicyMarqueeSelection({
		surfaceRef: rootRef,
		getItems: () =>
			Array.from(
				rootRef.current?.querySelectorAll<HTMLElement>(
					`.classicyFileBrowserViewTableRowContainer[${CLASSICY_FILE_PATH_ATTRIBUTE}]`,
				) ?? [],
				(el): ClassicyMarqueeItem => ({
					id: el.getAttribute(CLASSICY_FILE_PATH_ATTRIBUTE) ?? "",
					image: el.querySelector<HTMLImageElement>(
						"img.classicyFileBrowserViewTableRowIcon",
					),
					label: el.querySelector(".classicyFileBrowserViewTableRowIconLabel"),
				}),
			),
		getSelection,
		onSelect: select,
		getScroller: () => classicyFileBrowserScroller(rootRef.current),
		getVisibleBounds: () => classicyFileBrowserListBounds(rootRef.current),
		// The file browser's rectangle, which a package may draw apart from
		// the desktop's (Windows 98's DrawFocusRect dots).
		className: "classicyFileBrowserSelect",
		...(windowsKeys
			? {
					keepsSelection: (press) =>
						press.shiftKey || press.ctrlKey === true || press.metaKey === true,
					combine: (base, hits, press) =>
						classicyIconMarqueeSelection("windows", base, hits, {
							shiftKey: press.shiftKey,
							ctrlKey: press.ctrlKey === true,
							metaKey: press.metaKey === true,
						}),
				}
			: {}),
	});
	useEffect(() => {
		const root = rootRef.current;
		if (!enabled || !root) return;
		const area = classicyFileBrowserScroller(root) ?? root;
		const onDown = (e: MouseEvent) => {
			if (e.defaultPrevented) return;
			// The contextual-menu click: a Control-press or a right-press
			// (under Windows' keys, button 2 alone, which starts a rectangle
			// with `secondarySelects`).
			const secondary = windowsKeys && secondarySelects && e.button === 2;
			const contextual =
				!secondary &&
				(windowsKeys ? e.button === 2 : isClassicyContextualPress(e));
			if (e.button !== 0 && !contextual && !secondary) return;
			const target = e.target;
			if (!(target instanceof Element)) return;
			const current = selectionRef.current;
			const onRow =
				root.contains(target) &&
				isClassicyFileBrowserListBlank(target, e.clientX, e.clientY);
			if (
				!onRow &&
				!isClassicyFileBrowserListOutsideTable(target, root) &&
				!isClassicyFileBrowserBackground(target, root, area)
			) {
				// On a row's icon, name or other column, the contextual-menu
				// click selects the row as 8.1 selects an item: alone, unless
				// it is selected already (then the selection is kept). The row
				// starts no drag (the row itself leaves it) and the menu opens.
				if (!contextual || !root.contains(target)) return;
				const row = target
					.closest("tr[data-row-id]")
					?.getAttribute("data-row-id");
				if (!row) return;
				if (!current.getSelection().includes(row)) current.select([row]);
				if (isClassicyControlPress(e)) openClassicyControlPressContextMenu(e);
				return;
			}
			// The keyboard to the list (a press on a row focuses it already;
			// one below the rows does not), for its arrows and Select All.
			// The browser's own focus would follow this handler and land on
			// the nearest focusable ancestor, so it is prevented.
			e.preventDefault();
			root
				.querySelector<HTMLElement>(".classicyTableContainer")
				?.focus({ preventScroll: true });
			// The contextual-menu click: it deselects and opens the menu,
			// never a rectangle.
			if (contextual) {
				if (current.getSelection().length > 0) current.select([]);
				if (isClassicyControlPress(e)) openClassicyControlPressContextMenu(e);
				return;
			}
			// The click and double-click ending a rectangle on a row are
			// not the row's: they neither select nor open it.
			if (onRow) swallowClassicyPressClick();
			// Button 2's rectangle starts from no selection, whatever is held.
			start(
				secondary
					? { clientX: e.clientX, clientY: e.clientY, shiftKey: false }
					: e,
			);
		};
		area.addEventListener("mousedown", onDown);
		return () => area.removeEventListener("mousedown", onDown);
	}, [enabled, rootRef, start, windowsKeys, secondarySelects]);
	return marquee;
}

/**
 * Windows Explorer's rectangle engine, as Windows 98 merged it: the views
 * draw theirs with `useClassicyMarqueeSelection` (above) since the merge
 * with the Mac OS 8.1 rectangle; kept, with its tests, for a caller of its
 * own. The file browser's selection rectangle (the icon view's, every package;
 * the list view's under `layout.fileBrowser.regionSelect`): a press on a
 * view's empty space, dragged, draws a dotted rectangle in the view's
 * coordinates, and the items it touches are reported each time the pointer
 * moves (and each time the window scrolls under it), the release or a lost
 * pointer stream removing it and keeping the selection (WIG Ch.5 "Region
 * Selection", p.42; HIG7 "Selection by Dragging", p.289). One
 * implementation for both views; the caller turns the items touched into a
 * selection (`classicyIconMarqueeSelection`).
 */

/** The rectangle, in px from the holder's top-left corner. */
export type ClassicyFileBrowserMarqueeBox = {
	left: number;
	top: number;
	width: number;
	height: number;
};

/**
 * Pixels the pointer travels from the press, on either axis, before the
 * rectangle is drawn: a press with no travel only clears the selection.
 */
export const CLASSICY_FILE_BROWSER_MARQUEE_THRESHOLD = 2;

/**
 * The scroll a selection rectangle asks of the viewport it is drawn in
 * while its pointer is at `x`, `y` (client px): on each axis, a line step
 * (`step`) toward an edge the pointer is within a line step of, or past,
 * when the viewport can still scroll that way (`classicyScrollAxisEnds`),
 * else 0. As a file drag's automatic scrolling (`findClassicyFileDragAutoScroll`)
 * measures its band, but past the edge too: the rectangle follows the
 * pointer out of the window, as comctl32's marquee scrolls while the
 * pointer is outside the list (`LISTVIEW_ScrollTimer`).
 */
export const classicyFileBrowserMarqueeScroll = (
	x: number,
	y: number,
	rect: { left: number; top: number; right: number; bottom: number },
	axes: { x: ClassicyScrollAxisMetrics; y: ClassicyScrollAxisMetrics },
	step: number,
): { dx: number; dy: number } => {
	const toward = (
		at: number,
		start: number,
		end: number,
		axis: ClassicyScrollAxisMetrics,
	) => {
		const ends = classicyScrollAxisEnds(axis);
		if (at < start + step && !ends.start) return -step;
		if (at >= end - step && !ends.end) return step;
		return 0;
	};
	return {
		dx: toward(x, rect.left, rect.right, axes.x),
		dy: toward(y, rect.top, rect.bottom, axes.y),
	};
};

export type ClassicyFileBrowserMarqueeOptions = {
	/** The element the rectangle is measured in and drawn in (positioned). */
	holder: HTMLElement;
	/** The press. */
	start: { clientX: number; clientY: number };
	/** The items the rectangle may touch, each carrying `data-classicy-file-path`. */
	items: () => Iterable<Element>;
	/** Draws the rectangle (`null`: removes it). */
	onBox: (box: ClassicyFileBrowserMarqueeBox | null) => void;
	/** The paths of the items the rectangle touches now, in `items`' order. */
	onTouched: (paths: string[]) => void;
	/**
	 * Scroll the holder's scroll area toward an edge the pointer is near or
	 * past (`classicyFileBrowserMarqueeScroll`), a line per press-repeat
	 * interval, the first after one interval.
	 */
	autoScroll?: boolean;
	/**
	 * Escape, under a package whose layout says `input.escapeCancels`: the
	 * rectangle is removed and the caller puts back the selection the press
	 * found.
	 */
	onCancel?: () => void;
	/** However it ended (released, lost, canceled), after the rectangle went. */
	onEnd?: () => void;
};

/**
 * Track a press on a view's empty space as a selection rectangle. Returns
 * the function that stops it (on unmount), removing the rectangle and
 * reporting nothing more.
 */
export function startClassicyFileBrowserMarquee(
	options: ClassicyFileBrowserMarqueeOptions,
): () => void {
	const { holder } = options;
	const pressRect = holder.getBoundingClientRect();
	const origin: [number, number] = [
		options.start.clientX - pressRect.left,
		options.start.clientY - pressRect.top,
	];
	let pointer: [number, number] = [
		options.start.clientX,
		options.start.clientY,
	];
	let drawn = false;
	let done = false;

	const measure = () => {
		const rect = holder.getBoundingClientRect();
		const now: [number, number] = [
			pointer[0] - rect.left,
			pointer[1] - rect.top,
		];
		if (
			!drawn &&
			Math.abs(now[0] - origin[0]) < CLASSICY_FILE_BROWSER_MARQUEE_THRESHOLD &&
			Math.abs(now[1] - origin[1]) < CLASSICY_FILE_BROWSER_MARQUEE_THRESHOLD
		) {
			return;
		}
		drawn = true;
		const box = {
			left: Math.min(origin[0], now[0]),
			top: Math.min(origin[1], now[1]),
			width: Math.abs(now[0] - origin[0]),
			height: Math.abs(now[1] - origin[1]),
		};
		options.onBox(box);
		const client = {
			left: box.left + rect.left,
			top: box.top + rect.top,
			right: box.left + box.width + rect.left,
			bottom: box.top + box.height + rect.top,
		};
		const touched: string[] = [];
		for (const el of options.items()) {
			const path = el.getAttribute(CLASSICY_FILE_PATH_ATTRIBUTE);
			if (path && classicyRectsIntersect(client, el.getBoundingClientRect()))
				touched.push(path);
		}
		options.onTouched(touched);
	};

	// Automatic scrolling, while the rectangle is drawn.
	let autoScroll: ReturnType<typeof setInterval> | null = null;
	const stopAutoScroll = () => {
		if (autoScroll !== null) clearInterval(autoScroll);
		autoScroll = null;
	};
	const scrollNow = () => {
		const found = classicyScrollViewportOf(holder);
		if (!found) return null;
		const { element: viewport, entry } = found;
		const scroll = classicyFileBrowserMarqueeScroll(
			pointer[0],
			pointer[1],
			viewport.getBoundingClientRect(),
			{
				x: {
					total: viewport.scrollWidth,
					visible: viewport.clientWidth,
					position: viewport.scrollLeft,
				},
				y: {
					total: viewport.scrollHeight,
					visible: viewport.clientHeight,
					position: viewport.scrollTop,
				},
			},
			entry.lineStep(),
		);
		return scroll.dx || scroll.dy ? { entry, ...scroll } : null;
	};
	const followAutoScroll = () => {
		if (!options.autoScroll || !drawn) return;
		if (!scrollNow()) {
			stopAutoScroll();
			return;
		}
		if (autoScroll !== null) return;
		autoScroll = setInterval(() => {
			const scroll = scrollNow();
			if (!scroll) {
				stopAutoScroll();
				return;
			}
			scroll.entry.scrollBy(scroll.dx, scroll.dy);
			// The content moved under a still pointer: the rectangle grows.
			measure();
		}, CLASSICY_PRESS_REPEAT_INTERVAL_MS);
	};

	const onMove = (e: MouseEvent) => {
		pointer = [e.clientX, e.clientY];
		measure();
		followAutoScroll();
	};

	let stopWatchingPointerStream = () => {};
	let stopWatchingEscape = () => {};
	const cleanup = () => {
		if (done) return false;
		done = true;
		stopAutoScroll();
		stopWatchingPointerStream();
		stopWatchingEscape();
		document.removeEventListener("mousemove", onMove);
		document.removeEventListener("mouseup", onUp);
		options.onBox(null);
		return true;
	};
	const onUp = () => {
		if (cleanup()) options.onEnd?.();
	};

	document.addEventListener("mousemove", onMove);
	document.addEventListener("mouseup", onUp);
	stopWatchingPointerStream = onClassicyPointerStreamLost(onUp);
	stopWatchingEscape = onClassicyEscapeCancel(() => {
		if (!cleanup()) return;
		options.onCancel?.();
		options.onEnd?.();
	});
	return () => {
		cleanup();
	};
}
