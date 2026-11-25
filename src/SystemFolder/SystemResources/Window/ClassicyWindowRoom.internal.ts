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

/**
 * The room, `[width, height]` in px, on the desktop `from` is on (the page's
 * desktop with no `from`; the viewport with none laid out): the desktop's
 * width and height, each cut where the browser window ends, measured from
 * where the desktop's corner sits in it. So a desktop larger than the
 * browser window, wherever the page puts it, keeps its windows where it
 * shows: a 2000 × 1500 desktop at (100, 60) of a 1100 × 760 page has
 * 1000 × 700 of room. A desktop whose corner the page has scrolled above or
 * left of the browser window counts from its corner, as a screen does, so
 * its room is the browser window's width and height at most.
 */
export function classicyWindowRoom(from?: Element | null): [number, number] {
	const desktop = classicyDesktopBox(from);
	if (typeof window === "undefined") return [desktop.width, desktop.height];
	const reach = (size: number, start: number, view: number) =>
		Math.max(0, Math.min(size, view - Math.max(0, start)));
	return [
		reach(desktop.width, desktop.left, window.innerWidth),
		reach(desktop.height, desktop.top, window.innerHeight),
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
