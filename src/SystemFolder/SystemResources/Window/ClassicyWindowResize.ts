import type { ClassicyAppearanceLayout } from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_WINDOW_RESIZE_FUDGE } from "@/SystemFolder/SystemResources/Window/ClassicyWindowResize.internal";

/**
 * A window's bounding rect in viewport pixels (frame padding and border
 * included), as captured when the resize gesture starts: the `rect` argument
 * of `computeClassicyWindowResize`.
 */
export type ClassicyWindowRect = {
	left: number;
	top: number;
	right: number;
	bottom: number;
};

/** What `computeClassicyWindowResize` returns for one pointer position. */
export type ClassicyWindowResizeResult = {
	/** The new content-box size, applied as the window's inline width/height. */
	size: [number, number];
	/** The new outer left/top that keeps the anchored corner where it was. */
	position: [number, number];
};

/** Whether a grow box in `corner` moves the window's left edge, and its top. */
const growBoxFlips = (
	corner: ClassicyAppearanceLayout["window"]["growBoxCorner"],
): [boolean, boolean] => [
	corner === "bottom-left" || corner === "top-left",
	corner === "top-right" || corner === "top-left",
];

/**
 * The size and position for a resize drag whose grow box sits in `corner`.
 * The corner opposite the grow box is the anchor: the size is the pointer's
 * distance from it plus `fudge` (default 5, which keeps the grow box under
 * the pointer), and the position keeps it fixed. `rect` is
 * the window's bounding rect at the start of the gesture and `chrome` its
 * frame padding plus border (`classicyWindowChromeSize`), which the rect
 * includes but the applied size does not.
 *
 * `fudge` is one number, the inset of both axes, or a pair, `[x, y]`, for a
 * window whose grow box sits at a different distance from the content's
 * corner on each axis. The pair `computeClassicyWindowGrabOffset` returns is
 * the one `ClassicyWindow` passes under `layout.window.resizeOffset: "grab"`:
 * the window then keeps its size at the press and follows the pointer by its
 * travel, wherever in the grow box it was pressed.
 *
 * On an axis whose grow box moves the window's left or top edge, two limits
 * keep the anchor fixed through the release:
 * - `floor` is the lowest left/top a moved edge may take (the desktop's left
 *   edge and the menu bar's band, where a window opens; not where a drag
 *   stops, which may leave a window past it); past it the size shrinks so
 *   the edge stops there.
 * - `minimum` is the window's minimum content size, which CSS draws however
 *   small the size; the position comes from the drawn size, so the edge stops
 *   at the minimum. The returned size stays raw. The minimum wins when both
 *   bind, which happens when `anchor − (minimum + chrome) < floor`: a window
 *   a drag left with its edge past the floor (or under the band) and then
 *   resized from that corner. Its edge then stays where the minimum puts it,
 *   past the floor, as the window already was.
 * Bottom-right moves no edge, so it ignores both.
 *
 * On an axis whose grow box moves the window's right or bottom edge,
 * `limit` is the farthest right/bottom (viewport pixels) that edge's frame
 * may reach: `ClassicyWindow` passes the desktop's edge less a taskbar's
 * band on that edge, the window's drop shadow and the cap margin (the zoom margin, where a zoom's standard
 * state ends; none under the Windows shell). Past it the size stops, so a
 * resize stores no more than the window's size caps draw (windowStyle):
 * the window is drawn at the size it stores, its frame and grow box on the
 * desktop. A window whose frame already ends past the limit at the press
 * (`rect`) keeps that size on the axis as long as the pointer would grow
 * it: the limit never shrinks a window below where the gesture started.
 * Past the anchored corner the size on that axis is `smallest` (the fudge
 * alone with none given), never the distance the other way.
 *
 * `smallest` is the least size the window can still be used at
 * (`classicyWindowSmallestSize`: its title bar whole above its grow box, its
 * boxes clear of one another), and every corner's size is at least it, on
 * both axes, as 8.1's GrowWindow keeps the outline at its sizeRect minimum.
 * Unlike `minimum`, it is the returned size itself, so a window resized past
 * its anchor is stored usable. It beats `floor` as `minimum` does: a moved
 * edge then stops where the smallest size puts it.
 *
 * `ceiling` (the Windows shell's taskbar) is the largest right/bottom the
 * far edge may reach, measured as the release clamp measures it: the left or
 * top plus the content size. Past it the size shrinks so the edge stops
 * there. The default, `[Infinity, Infinity]`, sets no limit, so a caller that
 * passes none gets today's numbers; `ClassicyWindow` passes the taskbar's top
 * (`[Infinity, innerHeight − band]`) only while a taskbar's band is
 * published, so a grow-box drag into the taskbar stops at its top instead of
 * being moved back up by the release clamp. Unlike `limit` it may take the
 * size below `smallest`; the smallest size still wins.
 */
export const computeClassicyWindowResize = (
	corner: ClassicyAppearanceLayout["window"]["growBoxCorner"],
	rect: ClassicyWindowRect,
	pointer: [number, number],
	chrome: [number, number],
	fudge: number | readonly [number, number] = CLASSICY_WINDOW_RESIZE_FUDGE,
	minimum: [number, number] = [0, 0],
	floor: [number, number] = [0, 0],
	smallest: [number, number] = [0, 0],
	limit: [number, number] = [
		Number.POSITIVE_INFINITY,
		Number.POSITIVE_INFINITY,
	],
	ceiling: [number, number] = [Infinity, Infinity],
): ClassicyWindowResizeResult => {
	const flipped = growBoxFlips(corner);
	const near = [rect.left, rect.top];
	const far = [rect.right, rect.bottom];
	const size: [number, number] = [0, 0];
	const position: [number, number] = [rect.left, rect.top];
	for (const i of [0, 1]) {
		const anchor = flipped[i] ? far[i] : near[i];
		const inset = typeof fudge === "number" ? fudge : fudge[i];
		// Past the anchor the size is the smallest, never the distance the
		// other way: 8.1's GrowWindow stops the outline at the window's
		// smallest size however far past it the pointer goes.
		size[i] =
			Math.max(0, flipped[i] ? anchor - pointer[i] : pointer[i] - anchor) +
			inset;
		if (flipped[i] && anchor - (size[i] + chrome[i]) < floor[i]) {
			size[i] = anchor - chrome[i] - floor[i];
		}
		if (!flipped[i]) {
			// Never past the limit, but never below the size the window had
			// at the press on account of it: a window whose frame already
			// ends past the limit (a drag left it there) keeps its size under
			// a pointer that grows it, and shrinks only under one that
			// shrinks it.
			size[i] = Math.min(
				size[i],
				Math.max(limit[i] - anchor - chrome[i], far[i] - near[i] - chrome[i]),
			);
			// The far edge moves; the anchor is the left or top. Never below
			// 0, even for a press whose left or top is already past it.
			if (anchor + size[i] > ceiling[i]) {
				size[i] = Math.max(0, ceiling[i] - anchor);
			}
		}
		size[i] = Math.max(size[i], smallest[i]);
		if (!flipped[i]) continue;
		position[i] = anchor - (Math.max(size[i], minimum[i]) + chrome[i]);
	}
	return { size, position };
};

/**
 * How far a press on the grow box in `corner` is from the content size it
 * grabs: per axis, `size` less the pointer's distance from the anchored
 * corner. Passed to `computeClassicyWindowResize` as its `fudge`, it gives
 * `size` back while the pointer has not moved, so the window does not jump
 * when its grow box is pressed. `rect` is the window's bounding rect at the
 * press and `size` its content size then. The offset is negative where the
 * pointer is farther from the anchor than the content is long, as it is in a
 * thick frame.
 */
export const computeClassicyWindowGrabOffset = (
	corner: ClassicyAppearanceLayout["window"]["growBoxCorner"],
	rect: ClassicyWindowRect,
	pointer: readonly [number, number],
	size: readonly [number, number],
): [number, number] => {
	const flipped = growBoxFlips(corner);
	const near = [rect.left, rect.top];
	const far = [rect.right, rect.bottom];
	const offset: [number, number] = [0, 0];
	for (const i of [0, 1]) {
		const anchor = flipped[i] ? far[i] : near[i];
		offset[i] =
			size[i] -
			Math.max(0, flipped[i] ? anchor - pointer[i] : pointer[i] - anchor);
	}
	return offset;
};

/**
 * What a frame-edge sizing gesture moves (`layout.window.frameEdges:
 * "resize"`, the Windows shell): one of the four edges, or a corner, which
 * moves both of its edges. These are Windows' eight sizing hit-test codes,
 * `HTTOP` to `HTBOTTOMRIGHT` (Wine's `NC_HandleNCHitTest`).
 */
export type ClassicyWindowSizingEdges =
	| "top"
	| "right"
	| "bottom"
	| "left"
	| "top-left"
	| "top-right"
	| "bottom-left"
	| "bottom-right";

/**
 * The size and position for a frame-edge sizing drag (`layout.window.frameEdges:
 * "resize"`, WIG Ch.6 "Sizing Borders", p.83): the edges `edges` names move by
 * the pointer's travel since the press (`pointer − startPointer`, rounded to
 * whole pixels), and every other edge stays where it was, so a left or top
 * drag keeps the right or bottom edge in place. `startRect` is the window's
 * bounding rect when the drag started (frame included) and `chrome` its frame
 * padding plus border, which the rect includes and the returned size does not.
 *
 * Each moving edge stops at a limit, as Windows confines the pointer of a
 * sizing drag to the work area and stops the edge at the window's minimum
 * and maximum tracking size (Wine's `sys_command_size_move`):
 * - a left or top edge at `floor`, the lowest left/top the window may take
 *   (the floor `clampWindowPositionToViewport` re-applies after the gesture);
 * - a right or bottom edge at `ceiling`, the largest right/bottom it may
 *   reach, measured as the release clamp measures it, the left or top plus
 *   the content size;
 * - any moving edge where the content would pass `minimum` or `maximum`
 *   (the content size CSS draws at least and at most: `ClassicyWindow`
 *   passes its `minimumSize` and the room its size caps give it, less its
 *   frame, shadow and cap margin, counted from its place on an axis whose
 *   right or bottom edge moves and from the floor on one whose left or top
 *   edge moves, the caps lifted while it sizes; so the size it stores is
 *   the size it draws, and a fixed edge never moves).
 *
 * The returned size is never below 0. The minimum wins over every other
 * limit, as CSS's `min-height` beats `max-height`; it conflicts with the
 * floor or the ceiling only for a window stored below its minimum (which CSS
 * draws at the minimum anyway), because the release clamp keeps every
 * window's stored rect between the floor and the ceiling. So the window ends
 * the gesture where the user left it, and the release clamp never moves a
 * window the user has just sized. Returns `{ size, position }`, as
 * `computeClassicyWindowResize` does: the content size and the outer
 * left/top.
 */
export const computeClassicyWindowEdgeResize = (
	edges: ClassicyWindowSizingEdges,
	startRect: ClassicyWindowRect,
	startPointer: [number, number],
	pointer: [number, number],
	chrome: [number, number],
	minimum: [number, number] = [0, 0],
	floor: [number, number] = [0, 0],
	ceiling: [number, number] = [Infinity, Infinity],
	maximum: [number, number] = [Infinity, Infinity],
): ClassicyWindowResizeResult => {
	const near = [startRect.left, startRect.top];
	const far = [startRect.right, startRect.bottom];
	const movesNear = [edges.includes("left"), edges.startsWith("top")];
	const movesFar = [edges.includes("right"), edges.startsWith("bottom")];
	const size: [number, number] = [0, 0];
	const position: [number, number] = [startRect.left, startRect.top];
	for (const i of [0, 1]) {
		const startSize = Math.max(0, far[i] - near[i] - chrome[i]);
		const travel = Math.round(pointer[i] - startPointer[i]);
		// Never below 0, nor past the maximum; the minimum wins over both.
		const bounded = (next: number) =>
			Math.max(minimum[i], 0, Math.min(next, maximum[i]));
		if (movesFar[i]) {
			// The right or bottom edge moves; the left or top stays.
			size[i] = bounded(Math.min(startSize + travel, ceiling[i] - near[i]));
		} else if (movesNear[i]) {
			// The left or top edge moves; the right or bottom stays.
			size[i] = bounded(
				Math.min(startSize - travel, far[i] - chrome[i] - floor[i]),
			);
			position[i] = far[i] - chrome[i] - size[i];
		} else {
			size[i] = startSize;
		}
	}
	return { size, position };
};
