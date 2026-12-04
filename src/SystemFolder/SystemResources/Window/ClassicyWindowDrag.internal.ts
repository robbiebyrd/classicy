/**
 * How far a window may be dragged, as Mac OS 8.1 has it (measured on
 * Infinite Mac with Note Pad's window on a 640 x 480 screen, menu bar 20
 * high; captures in the window-core report). The Window Manager's
 * `DragWindow` takes a bounds rectangle "four pixels in from the menu bar
 * and from the other edges of the screen" (Inside Macintosh: Macintosh
 * Toolbox Essentials, "Window Manager", `DragWindow`), and the rule is the
 * pointer's, never the window's:
 *
 * - while the pointer is inside the bounds the window goes wherever the
 *   pointer takes it, so it may hang past any edge and slide under the menu
 *   bar (released at y 24 by a point 10 down its title bar, the window's top
 *   was at 14; dragged up by its bottom frame edge, all of it but that edge
 *   was above the screen);
 * - with the pointer outside them (within four pixels of an edge, or in the
 *   menu bar) the outline is gone, and a release there moves nothing: the
 *   window is where it was before the drag. 8.1 moved Note Pad for a release
 *   at x 4 and 635, y 24 and 475, and left it for one at x 3 and 636, y 23
 *   and 476.
 *
 * A Mac's pointer cannot leave its screen; a page's pointer leaves the
 * desktop for the rest of the page and the browser's own frame, which is
 * outside the bounds like the screen's last four pixels.
 */

import type { ClassicyDesktopBox } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";

/** `DragWindow`'s bounds lie this many pixels inside the screen's edges. */
export const CLASSICY_WINDOW_DRAG_INSET = 4;

/** A QuickDraw rectangle: `right` and `bottom` are the first pixels out. */
export type ClassicyWindowDragBounds = {
	left: number;
	top: number;
	right: number;
	bottom: number;
};

/**
 * The bounds a drag keeps the pointer's say in: `desktop` under its menu
 * bar, four pixels in from each edge. `menuBarUnderside` is how far down
 * the desktop's top the bar is drawn (`classicyScreenMenuBarUnderside`: the
 * bar the screen shows, which under Platinum is not its 30 px
 * `--menu-bar-height` band; 0 when the bar is in the windows). In
 * `desktop`'s coordinates: the viewport's for a box read off the page, the
 * desktop's own for a box at `[0, 0]`.
 */
export function classicyWindowDragBounds(
	desktop: ClassicyDesktopBox,
	menuBarUnderside: number,
): ClassicyWindowDragBounds {
	return {
		left: desktop.left + CLASSICY_WINDOW_DRAG_INSET,
		top: desktop.top + menuBarUnderside + CLASSICY_WINDOW_DRAG_INSET,
		right: desktop.left + desktop.width - CLASSICY_WINDOW_DRAG_INSET,
		bottom: desktop.top + desktop.height - CLASSICY_WINDOW_DRAG_INSET,
	};
}

/** Whether `point` lies in `bounds` (`PtInRect`: the far edges are out). */
export function isClassicyPointInWindowDragBounds(
	point: readonly [number, number],
	bounds: ClassicyWindowDragBounds,
): boolean {
	return (
		point[0] >= bounds.left &&
		point[0] < bounds.right &&
		point[1] >= bounds.top &&
		point[1] < bounds.bottom
	);
}

/**
 * Where a dragged window is while the pointer is at `pointer`: carried by
 * the pointer (`pointer - grab`, `grab` being the pressed point's place in
 * the window plus the corner its `left`/`top` count from) inside the
 * bounds, and back at `origin`, where the drag found it, outside them.
 */
export function classicyDraggedWindowPosition(
	pointer: readonly [number, number],
	grab: readonly [number, number],
	origin: readonly [number, number],
	bounds: ClassicyWindowDragBounds,
): [number, number] {
	if (!isClassicyPointInWindowDragBounds(pointer, bounds))
		return [origin[0], origin[1]];
	return [pointer[0] - grab[0], pointer[1] - grab[1]];
}

/**
 * Whether a drag could have left a window at `position`: some point of its
 * frame (`size`, the border box) lies in the bounds, since any point of the
 * frame the pointer holds may be let go anywhere in them. A window there is
 * drawn where it is stored, however far past an edge it hangs; one that is
 * not (the desktop shrank since, or the position was saved by a larger one)
 * is out of the pointer's reach and is brought back into view.
 */
export function isClassicyWindowWithinDragReach(
	position: readonly [number, number],
	size: readonly [number, number],
	bounds: ClassicyWindowDragBounds,
): boolean {
	// A window with no size yet (auto, not laid out) still has its corner.
	const width = Math.max(1, size[0]);
	const height = Math.max(1, size[1]);
	return (
		position[0] < bounds.right &&
		position[0] + width > bounds.left &&
		position[1] < bounds.bottom &&
		position[1] + height > bounds.top
	);
}

/**
 * Whether `event`, a mouse move heard while a press is being followed, says
 * the press is over: a real (trusted) move with no button down. The release
 * went somewhere the page never heard it (over the browser's own frame,
 * another window, a native dialog), and Firefox reports a pointer past the
 * viewport that way too; followed further, the window would trail a pointer
 * nobody is holding. A scripted event says nothing about the buttons (its
 * `buttons` is 0 unless set), so it is never read that way.
 */
export function isClassicyPressReleaseMissed(event: {
	isTrusted: boolean;
	buttons: number;
}): boolean {
	return event.isTrusted && event.buttons === 0;
}
