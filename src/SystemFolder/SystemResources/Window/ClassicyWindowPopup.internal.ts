/**
 * What a drag of a pop-up window's tab is, and what letting go does, as Mac
 * OS 8.5's Finder has it (measured on 2026-12-29 on a 640 x 480 and a 1024 x
 * 768 screen by stepping the pointer; the captures are Platinum's
 * `platinum-85-popup-drag-*`):
 *
 * - a closed tab moved across first slides along the desktop's bottom edge
 *   and stays closed, at any pointer height; moved up or down first it
 *   lifts, and its left stays;
 * - an open window's tab has no tolerance and only lifts: across never
 *   counts;
 * - a lifted window is docked and open with its tab where the pointer took
 *   it, and closed once the tab is back at its closed place;
 * - a tab lifted to the place it has with the window open in full comes
 *   free, a document window at the pointer, for the rest of the gesture;
 *   within the dock band at the desktop's bottom it is a pop-up window's
 *   again;
 * - outside the drag's bounds at a side or the top nothing has moved, and a
 *   release there is a click.
 *
 * Every length is in the desktop's own (layout) pixels.
 */

import {
	CLASSICY_WINDOW_DRAG_INSET,
	type ClassicyWindowDragBounds,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowDrag.internal";

/**
 * The band at the desktop's bottom in which a window is a pop-up window's
 * while it is dragged: from row 460 of 480 and row 748 of 768, whatever the
 * grab (`platinum-85-popup-drag-window-459.png`, `-460.png`).
 */
export const CLASSICY_POPUP_DOCK_BAND = 20;

/** How far across a closed tab goes before it slides: 6 does nothing. */
export const CLASSICY_POPUP_SLIDE_START = 7;

/** How far up or down a closed tab goes before it lifts: 5 does nothing. */
export const CLASSICY_POPUP_LIFT_START = 6;

/**
 * How far past the desktop's left edge a tab may lie: a tab slid to x -60
 * landed at x -2. At the right its far edge stops at the drag's bounds (its
 * last column at 635 of 640).
 */
export const CLASSICY_POPUP_TAB_OVERHANG = 2;

type Point = readonly [number, number];

/** A press on a pop-up window's tab, which every decision counts from. */
export type ClassicyPopupPress = {
	/** Whether the window was closed to its tab. */
	closed: boolean;
	/** Where the press was. */
	point: Point;
	/** The tab's top row then. */
	tabTop: number;
	/** Its top row when closed: the desktop's bottom less the tab's height. */
	closedTabTop: number;
	/** Its top row with the window open at its full height. */
	fullTabTop: number;
	/** Whether the window may come free (its app passed `onPopupChange`). */
	canFree: boolean;
};

/** What a press has become; both parts are kept for the rest of it. */
export type ClassicyPopupMove = {
	axis: "slide" | "lift" | null;
	free: boolean;
};

/** What letting a tab go does. */
export type ClassicyPopupRelease =
	/** What a click does: opens a closed window, closes an open one. */
	| { to: "toggle" }
	/** Closed, moved along the edge. */
	| { to: "slide" }
	/** Docked and open, the tab's top there. */
	| { to: "open"; tabTop: number }
	| { to: "closed" }
	/** A document window, at the pointer. */
	| { to: "window" };

// Where the pointer's travel puts the tab's top, whatever holds it.
const traveledTabTop = (press: ClassicyPopupPress, pointer: Point): number =>
	press.tabTop + pointer[1] - press.point[1];

/** What the press is with the pointer at `pointer`, having been `was`. */
export function classicyPopupMove(
	press: ClassicyPopupPress,
	was: ClassicyPopupMove,
	pointer: Point,
): ClassicyPopupMove {
	const across = Math.abs(pointer[0] - press.point[0]);
	const down = pointer[1] - press.point[1];
	const upOrDown = Math.abs(down);
	let axis = was.axis;
	if (!axis && press.closed) {
		// One movement past both tolerances lifts: which of the two 8.5 takes
		// could not be seen.
		if (upOrDown >= CLASSICY_POPUP_LIFT_START) axis = "lift";
		else if (across >= CLASSICY_POPUP_SLIDE_START) axis = "slide";
	} else if (!axis && (across > 0 || upOrDown > 0)) axis = "lift";
	return {
		axis,
		free:
			was.free ||
			(axis === "lift" &&
				press.canFree &&
				down < 0 &&
				traveledTabTop(press, pointer) <= press.fullTabTop),
	};
}

/**
 * The tab's top row with the pointer at `pointer`: moved by its travel, and
 * never above its place at the full height for a window that may not come
 * free.
 */
export function classicyPopupTabTop(
	press: ClassicyPopupPress,
	pointer: Point,
): number {
	const top = traveledTabTop(press, pointer);
	return press.canFree ? top : Math.max(top, press.fullTabTop);
}

/**
 * Whether the pointer has a say: inside the drag's bounds at the sides and
 * the top. Below them counts as inside (`classicyPopupHeldPointer`).
 */
export function classicyPopupReaches(
	pointer: Point,
	bounds: ClassicyWindowDragBounds,
): boolean {
	return (
		pointer[0] >= bounds.left &&
		pointer[0] < bounds.right &&
		pointer[1] >= bounds.top
	);
}

/** Whether a window let go with the pointer there is docked. */
export function classicyPopupInDockBand(
	pointer: Point,
	bounds: ClassicyWindowDragBounds,
): boolean {
	return (
		classicyPopupReaches(pointer, bounds) &&
		pointer[1] >=
			bounds.bottom + CLASSICY_WINDOW_DRAG_INSET - CLASSICY_POPUP_DOCK_BAND
	);
}

/**
 * The pointer held at the foot of the drag's bounds, their last row (475 of
 * 480), or at the press's own row where that is lower, as the last rows of a
 * closed tab are, so that the hold is never itself a movement.
 */
export function classicyPopupHeldPointer(
	press: ClassicyPopupPress,
	pointer: Point,
	bounds: ClassicyWindowDragBounds,
): [number, number] {
	const foot = Math.max(bounds.bottom - 1, press.point[1]);
	return [pointer[0], Math.min(pointer[1], foot)];
}

/** What letting go at `pointer` does to a press that has become `move`. */
export function classicyPopupRelease(
	press: ClassicyPopupPress,
	move: ClassicyPopupMove,
	pointer: Point,
	bounds: ClassicyWindowDragBounds,
): ClassicyPopupRelease {
	if (!move.axis || !classicyPopupReaches(pointer, bounds))
		return { to: "toggle" };
	const held = classicyPopupHeldPointer(press, pointer, bounds);
	const level = held[1] === press.point[1];
	if (move.axis === "slide")
		return { to: level && held[0] === press.point[0] ? "toggle" : "slide" };
	if (move.free) {
		if (!classicyPopupInDockBand(pointer, bounds)) return { to: "window" };
	} else if (level && !press.closed) {
		return { to: "toggle" };
	}
	const tabTop = classicyPopupTabTop(press, held);
	return tabTop >= press.closedTabTop
		? { to: "closed" }
		: { to: "open", tabTop };
}

/**
 * A tab's left, held so that the tab stays on the desktop: 2 pixels past its
 * left edge at most, and inside the drag's bounds at its right.
 */
export function classicyPopupHeldLeft(
	tabLeft: number,
	tabWidth: number,
	bounds: ClassicyWindowDragBounds,
): number {
	return Math.max(
		bounds.left - CLASSICY_WINDOW_DRAG_INSET - CLASSICY_POPUP_TAB_OVERHANG,
		Math.min(tabLeft, bounds.right - tabWidth),
	);
}
