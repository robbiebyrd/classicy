/**
 * The smallest content-box size at which a window can still be used: its
 * title bar (and its own menu bar, where it has one) whole and clear of the
 * grow box, and the title bar's boxes clear of one another, so each can be
 * pressed. A resize never gives less, however far past the anchored corner
 * the grow box is taken (HIG7 p.155: never leave a window where it cannot be
 * used; Mac OS 8.1's GrowWindow keeps the outline at its sizeRect minimum).
 * Without it, an overshoot past the top-left corner left a System 7 window
 * 7 px high, its title bar a sliver and its grow box above its top, out of
 * reach (fix round 2, finding 3).
 *
 * Measured off the drawn window, since each package draws its own title bar
 * and grow box (Platinum's 20 px title bar runs into the frame's padding,
 * System 7's 18 px one has none, and neither matches a theme variable). The
 * parts sit at fixed distances from the window's edges whatever its size, so
 * one measurement holds for every size. Where nothing is laid out (jsdom) it
 * is `[0, 0]`. Every length is in layout pixels, as the computed styles it adds
 * up and the size it gives are (`boxOf`).
 */

import { classicyActiveUiScale } from "@/SystemFolder/SystemResources/Desktop/ClassicyUiScale";
import { hasClassicySideTitleBar } from "@/SystemFolder/SystemResources/Window/ClassicyWindowSideTitleBar.internal";

/** `el`'s own descendants matching `selector`: none inside a nested window. */
const own = (el: HTMLElement, selector: string): Element[] =>
	Array.from(el.querySelectorAll(selector)).filter(
		(part) => part.closest(".classicyWindow") === el,
	);

/**
 * `el`'s box in layout pixels: its bounding rect is the viewport's, drawn at
 * the interface's scale (#365). At life size, the rect itself.
 */
const boxOf = (el: Element): DOMRect => {
	const rect = el.getBoundingClientRect();
	const scale = classicyActiveUiScale();
	return scale === 1
		? rect
		: new DOMRect(
				rect.left / scale,
				rect.top / scale,
				rect.width / scale,
				rect.height / scale,
			);
};

/** Laid out: a box with an area (a part a package hides has none). */
const drawn = (rect: DOMRect): boolean => rect.width > 0 && rect.height > 0;

/** A computed length in pixels (`auto` and the like are none). */
const px = (value: string): number => Number.parseFloat(value) || 0;

const CONTROLS = ".classicyWindowTitleBar [data-classicy-control]";

/** The drawn boxes of `el`'s title bar (close, zoom, collapse, help). */
const controlBoxes = (el: HTMLElement): DOMRect[] =>
	own(el, CONTROLS).map(boxOf).filter(drawn);

/** The width of a window's frame (padding plus border) on each side. */
type Frame = { left: number; right: number; top: number; bottom: number };

/**
 * The border-box height a side bar's column needs: from the window's top to
 * the end of the last part in it, less what the title area has over its own
 * minimum (it alone gives way), then what lies under that part (its margin,
 * the bar's padding, the frame). The gaps between the parts are in the drawn
 * distances, and the end is counted from the parts and not from the window's
 * bottom edge, so a window too short for its column, whose lower boxes lie
 * past that edge, gives the height an open one does.
 */
function sideColumnHeight(
	el: HTMLElement,
	win: DOMRect,
	frame: Frame,
	bar: Element,
	title: Element,
): number {
	const titleRect = boxOf(title);
	let last = title;
	let lastEnd = titleRect.bottom;
	for (const control of own(el, CONTROLS)) {
		const box = boxOf(control);
		if (!drawn(box) || box.bottom <= lastEnd) continue;
		last = control;
		lastEnd = box.bottom;
	}
	const spare = Math.max(
		0,
		titleRect.height - px(getComputedStyle(title).minHeight),
	);
	const barStyle = getComputedStyle(bar);
	const under =
		px(getComputedStyle(last).marginBottom) +
		px(barStyle.paddingBottom) +
		px(barStyle.borderBottomWidth) +
		(win.bottom - boxOf(bar).bottom);
	return lastEnd - win.top - spare + Math.max(frame.bottom, under);
}

/**
 * The same height for a bar with no title area: the boxes above the window's
 * center and those below it, one group over the other.
 */
function sideBoxesHeight(el: HTMLElement, win: DOMRect, frame: Frame): number {
	const middle = (win.top + win.bottom) / 2;
	let topEnd = frame.top;
	let bottomEnd = frame.bottom;
	for (const box of controlBoxes(el)) {
		if ((box.top + box.bottom) / 2 < middle)
			topEnd = Math.max(topEnd, box.bottom - win.top);
		else bottomEnd = Math.max(bottomEnd, win.bottom - box.top);
	}
	return topEnd + bottomEnd;
}

/**
 * The smallest border-box `[width, height]` of the window `el`, whose title
 * bar runs down its left side (`hasClassicySideTitleBar`), drawn at `win`.
 */
function sideTitledSmallestSize(
	el: HTMLElement,
	win: DOMRect,
	frame: Frame,
	grow: DOMRect | undefined,
): [number, number] {
	const bar = own(el, ".classicyWindowTitleBar")[0];
	const barRect = bar && boxOf(bar);
	const barEnd =
		barRect && drawn(barRect)
			? Math.max(frame.left, barRect.right - win.left)
			: frame.left;

	// A title area squeezed to no height still has its place in the column.
	const title = own(el, ".classicyWindowTitle")[0];
	const titleRect = title && boxOf(title);
	const height =
		bar && titleRect && (titleRect.width > 0 || titleRect.height > 0)
			? sideColumnHeight(el, win, frame, bar, title)
			: sideBoxesHeight(el, win, frame);
	if (!grow) return [barEnd + frame.right, height];

	return [
		(grow.left + grow.right) / 2 > (win.left + win.right) / 2
			? barEnd + (win.right - grow.left)
			: Math.max(barEnd, grow.right - win.left) + frame.right,
		Math.max(
			height,
			(grow.top + grow.bottom) / 2 > (win.top + win.bottom) / 2
				? win.bottom - grow.top
				: grow.bottom - win.top + frame.bottom,
		),
	];
}

/**
 * The smallest content-box `[width, height]` of the window `el`, whose frame
 * (padding plus border, both sides) is `chrome` (`classicyWindowChromeSize`).
 *
 * - Height: the top chrome's bottom (the title bar, a window menu bar) plus
 *   the grow box's reach from the window's bottom edge, so the grow box sits
 *   wholly below them. A grow box in a top corner shares the title bar's band
 *   and cannot be moved off it by a size: the window then keeps its title bar
 *   and grow box whole above its bottom frame. A pop-up window's two are
 *   told by their corner, being under the bar, past the middle of a low one.
 * - Width: the title bar's boxes nearest each side (close on the left; zoom
 *   and collapse on the right under Platinum), side by side, and the grow box
 *   with the frame on its other side. A pop-up window's two grow boxes are
 *   side by side.
 *
 * With its title bar down its left side (`hasClassicySideTitleBar`) the two
 * axes change places:
 *
 * - Height: the bar's whole column, its boxes (close above the title area,
 *   zoom and collapse below it), the title area at its own minimum height
 *   and the gaps between them, and never less than the grow box with the
 *   frame.
 * - Width: the bar, and the grow box clear of it; the right frame in the grow
 *   box's place where there is none. A grow box in a left corner shares the
 *   bar's band, as one in a top corner does above.
 */
export function classicyWindowSmallestSize(
	el: HTMLElement,
	chrome: [number, number],
): [number, number] {
	const win = boxOf(el);
	if (!drawn(win)) return [0, 0];
	const style = getComputedStyle(el);
	const frame: Frame = {
		left: px(style.paddingLeft) + px(style.borderLeftWidth),
		right: px(style.paddingRight) + px(style.borderRightWidth),
		top: px(style.paddingTop) + px(style.borderTopWidth),
		bottom: px(style.paddingBottom) + px(style.borderBottomWidth),
	};
	const growEl = own(el, ".classicyWindowResizer")[0];
	const growRect = growEl && boxOf(growEl);
	const grow = growRect && drawn(growRect) ? growRect : undefined;

	// Whole pixels, up (a thousandth of slack for the rects' float noise).
	const content = (width: number, height: number): [number, number] => [
		Math.max(0, Math.ceil(width - chrome[0] - 0.001)),
		Math.max(0, Math.ceil(height - chrome[1] - 0.001)),
	];

	if (hasClassicySideTitleBar(el))
		return content(...sideTitledSmallestSize(el, win, frame, grow));

	const top = own(
		el,
		'.classicyWindowTitleBar, [data-classicy-part="window-menu-bar"]',
	)
		.map(boxOf)
		.filter(drawn);
	const topEnd = Math.max(0, ...top.map((rect) => rect.bottom - win.top));

	const centerX = (win.left + win.right) / 2;
	const centerY = (win.top + win.bottom) / 2;

	let height = topEnd + frame.bottom;
	// How far the grow boxes reach in from the window's left and right edges.
	let growLeft = 0;
	let growRight = 0;
	for (const growEl of own(el, ".classicyWindowResizer")) {
		const grow = boxOf(growEl);
		if (!drawn(grow)) continue;
		const corner = growEl.getAttribute("data-classicy-corner");
		height =
			!corner && (grow.top + grow.bottom) / 2 > centerY
				? Math.max(height, topEnd + (win.bottom - grow.top))
				: Math.max(height, grow.bottom - win.top + frame.bottom);
		if (
			corner ? corner.endsWith("right") : (grow.left + grow.right) / 2 > centerX
		)
			growRight = win.right - grow.left;
		else growLeft = grow.right - win.left;
	}
	let width =
		growLeft || growRight
			? (growLeft || frame.left) + (growRight || frame.right)
			: 0;

	// The boxes on each side of the title bar, by the side they are nearer.
	let leftEnd = 0;
	let rightEnd = 0;
	for (const box of controlBoxes(el)) {
		if ((box.left + box.right) / 2 < centerX)
			leftEnd = Math.max(leftEnd, box.right - win.left);
		else rightEnd = Math.max(rightEnd, win.right - box.left);
	}
	width = Math.max(width, leftEnd + rightEnd);

	return content(width, height);
}
