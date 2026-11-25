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

/**
 * The size and position for a resize drag whose grow box sits in `corner`.
 * The corner opposite the grow box is the anchor: the size is the pointer's
 * distance from it plus `fudge` (default 5, which keeps the grow box under
 * the pointer), and the position keeps it fixed. `rect` is
 * the window's bounding rect at the start of the gesture and `chrome` its
 * frame padding plus border (`classicyWindowChromeSize`), which the rect
 * includes but the applied size does not.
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
 * may reach: the desktop's edge less the window's drop shadow and the zoom
 * margin, where a zoom's standard state ends. Past it the size stops, so a
 * resize never stores more than the window's size caps draw (windowStyle):
 * the window is drawn at the size it stores, its frame and grow box on the
 * desktop.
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
 */
export const computeClassicyWindowResize = (
	corner: ClassicyAppearanceLayout["window"]["growBoxCorner"],
	rect: ClassicyWindowRect,
	pointer: [number, number],
	chrome: [number, number],
	fudge = CLASSICY_WINDOW_RESIZE_FUDGE,
	minimum: [number, number] = [0, 0],
	floor: [number, number] = [0, 0],
	smallest: [number, number] = [0, 0],
	limit: [number, number] = [
		Number.POSITIVE_INFINITY,
		Number.POSITIVE_INFINITY,
	],
): ClassicyWindowResizeResult => {
	const flipped = [
		corner === "bottom-left" || corner === "top-left",
		corner === "top-right" || corner === "top-left",
	];
	const near = [rect.left, rect.top];
	const far = [rect.right, rect.bottom];
	const size: [number, number] = [0, 0];
	const position: [number, number] = [rect.left, rect.top];
	for (const i of [0, 1]) {
		const anchor = flipped[i] ? far[i] : near[i];
		// Past the anchor the size is the smallest, never the distance the
		// other way: 8.1's GrowWindow stops the outline at the window's
		// smallest size however far past it the pointer goes.
		size[i] =
			Math.max(0, flipped[i] ? anchor - pointer[i] : pointer[i] - anchor) +
			fudge;
		if (flipped[i] && anchor - (size[i] + chrome[i]) < floor[i]) {
			size[i] = anchor - chrome[i] - floor[i];
		}
		if (!flipped[i]) size[i] = Math.min(size[i], limit[i] - anchor - chrome[i]);
		size[i] = Math.max(size[i], smallest[i]);
		if (!flipped[i]) continue;
		position[i] = anchor - (Math.max(size[i], minimum[i]) + chrome[i]);
	}
	return { size, position };
};
