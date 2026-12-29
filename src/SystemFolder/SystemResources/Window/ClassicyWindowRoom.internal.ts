/**
 * The room a window is placed in: the part of its desktop that can show.
 * The desktop is measured by `classicyDesktopBox` (the one definition of the
 * desktop's box, `Desktop/ClassicyDesktopBox.internal.ts`): the box of the
 * desktop the window is on, which a host may embed smaller than the browser
 * window (800 × 500 at (100, 60) of a 1100 × 760 page, say). Every symbolic
 * position (`"center"`, `"alert"`, `"bottom"`, …), the clamp that keeps a
 * window on screen and Apple Guide's corner count from that desktop's
 * corner, and reach no further than this room.
 */

import { classicyDesktopBox } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";
import { classicyMenuInkBox } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuPlacement.internal";
import { hasClassicySideTitleBar } from "@/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal";

/** Whether a computed `overflow-x`/`-y` value clips what the user cannot scroll to. */
const clipsUnscrolled = (value: string) =>
	value === "hidden" || value === "clip";

/**
 * An element's computed overflow on each axis, `[x, y]`: the longhands, or
 * the shorthand where a style engine reports them `visible` or empty while
 * the shorthand is set (jsdom); a browser's agree.
 */
const overflowOf = (style: CSSStyleDeclaration): [string, string] => {
	const [x, y = x] = (style.overflow || "visible").split(/\s+/);
	const pick = (longhand: string, shorthand: string) =>
		longhand && longhand !== "visible" ? longhand : shorthand;
	return [pick(style.overflowX, x), pick(style.overflowY, y)];
};

/**
 * The edges past which the user can never bring `desktop` into view, in
 * viewport coordinates (`[start, end]` across, then down; infinite where
 * nothing cuts): the browser window's edges where the page cannot scroll
 * on that axis (the viewport's overflow, the root's or the body's it takes,
 * `hidden` or `clip`), and the padding box of every ancestor that clips
 * the desktop without scrolling (`hidden` or `clip`). An ancestor that
 * scrolls (`auto`, `scroll`), and a page that does, cut nothing: the user
 * can scroll any part of the desktop into view, so where the page happens
 * to be scrolled never changes the room.
 */
function classicyUnscrollableClip(
	desktop: Element | null,
): [[number, number], [number, number]] {
	const across: [number, number] = [
		Number.NEGATIVE_INFINITY,
		Number.POSITIVE_INFINITY,
	];
	const down: [number, number] = [
		Number.NEGATIVE_INFINITY,
		Number.POSITIVE_INFINITY,
	];
	const cut = (axis: [number, number], start: number, end: number): void => {
		axis[0] = Math.max(axis[0], start);
		axis[1] = Math.min(axis[1], end);
	};
	const root = document.documentElement;
	const rootStyle = getComputedStyle(root);
	// CSS Overflow 3 §3.3: the root's overflow is the viewport's, unless it
	// is `visible` both ways and the body's is taken instead.
	const [rootX, rootY] = overflowOf(rootStyle);
	const viewportSource =
		rootX === "visible" && rootY === "visible" && document.body
			? document.body
			: root;
	for (
		let el = desktop?.parentElement ?? null;
		el && el !== root;
		el = el.parentElement
	) {
		if (el === viewportSource) continue;
		const [x, y] = overflowOf(getComputedStyle(el));
		const clipsX = clipsUnscrolled(x);
		const clipsY = clipsUnscrolled(y);
		if (!clipsX && !clipsY) continue;
		const rect = el.getBoundingClientRect();
		const left = rect.left + el.clientLeft;
		const top = rect.top + el.clientTop;
		if (clipsX) cut(across, left, left + el.clientWidth);
		if (clipsY) cut(down, top, top + el.clientHeight);
	}
	const [viewportX, viewportY] = overflowOf(
		viewportSource === root ? rootStyle : getComputedStyle(viewportSource),
	);
	if (clipsUnscrolled(viewportX)) cut(across, 0, window.innerWidth);
	if (clipsUnscrolled(viewportY)) cut(down, 0, window.innerHeight);
	return [across, down];
}

/**
 * The room, `[width, height]` in px, on the desktop `from` is on (the page's
 * desktop with no `from`; the viewport with none laid out): the desktop's
 * width and height, each cut where the user can never bring it into view
 * (`classicyUnscrollableClip`: the browser window's edge where the page
 * cannot scroll, an ancestor that clips without scrolling), measured from
 * where the desktop's corner sits. So a desktop larger than the browser
 * window on a page that hides its overflow keeps its windows and icons
 * where it shows: a 2000 × 1500 desktop at (100, 60) of such an
 * 1100 × 760 page has 1000 × 700 of room. A desktop on a page that scrolls,
 * below its fold or partly in view, has its whole box, however the page is
 * scrolled, so nothing placed on it depends on the scroll position. A
 * desktop whose corner lies before a cut counts from its corner, as a
 * screen does, so its room is the clip's width and height at most.
 */
export function classicyWindowRoom(from?: Element | null): [number, number] {
	const desktop = classicyDesktopBox(from);
	if (typeof window === "undefined" || typeof document === "undefined")
		return [desktop.width, desktop.height];
	const el =
		from?.closest(".classicyDesktop") ??
		document.getElementById("classicyDesktop");
	const [across, down] = classicyUnscrollableClip(el);
	const reach = (
		size: number,
		start: number,
		[cutStart, cutEnd]: [number, number],
	) =>
		Number.isFinite(cutEnd)
			? Math.max(0, Math.min(size, cutEnd - Math.max(cutStart, start)))
			: size;
	return [
		reach(desktop.width, desktop.left, across),
		reach(desktop.height, desktop.top, down),
	];
}

/**
 * How far the window `el` paints past its frame, `[right, bottom]` in whole
 * px: the shadow its frame casts, which Mac OS counts as part of a window it
 * places at the alert or Standard File position. Read from what `el` and its
 * contents paint (their outer `box-shadow` and absolutely placed
 * `::before`/`::after`, `classicyMenuInkBox`; a modal's frame is its
 * contents', `.classicyWindowContentsModal`), so it follows the package's
 * stylesheet and the theme's border size: 1 px under Platinum's default
 * theme, none under System 7.
 */
export function classicyWindowStructureShadow(
	el: HTMLElement,
): [number, number] {
	const frame = el.getBoundingClientRect();
	const ink = classicyMenuInkBox(
		el,
		el.querySelector(
			":scope > .classicyWindowContentsModal, :scope > .classicyWindowContents",
		),
	);
	if (!ink) return [0, 0];
	return [
		Math.max(0, Math.round(ink.right - frame.right)),
		Math.max(0, Math.round(ink.bottom - frame.bottom)),
	];
}

/**
 * How far down from the window `el`'s top its content region's frame
 * starts, in whole px: the rows of the title bar it draws above it (the
 * title bar's bottom edge less the window's top), 0 for a window that
 * draws none (a fixed alert's or dialog's, `display: none`) and for one
 * whose bar runs down its left side (`hasClassicySideTitleBar`), whose
 * content starts beside the bar. A movable alert box under Platinum draws
 * 21: Mac OS 8.5's 20-row red title bar and the line under it. The Finder
 * places such an alert's content where Mac OS 8.1 placed its fixed box
 * (`resolvePosition`'s `"finderAlert"`).
 */
export function classicyWindowTitleBarDepth(el: HTMLElement): number {
	if (hasClassicySideTitleBar(el)) return 0;
	const bar = el.querySelector<HTMLElement>(":scope > .classicyWindowTitleBar");
	if (!bar) return 0;
	const box = bar.getBoundingClientRect();
	if (!(box.height > 0)) return 0;
	return Math.max(0, Math.round(box.bottom - el.getBoundingClientRect().top));
}
