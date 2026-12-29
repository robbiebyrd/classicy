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
 * is `[0, 0]`.
 */

/** `el`'s own descendants matching `selector`: none inside a nested window. */
const own = (el: HTMLElement, selector: string): Element[] =>
	Array.from(el.querySelectorAll(selector)).filter(
		(part) => part.closest(".classicyWindow") === el,
	);

/** Laid out: a box with an area (a part a package hides has none). */
const drawn = (rect: DOMRect): boolean => rect.width > 0 && rect.height > 0;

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
 */
export function classicyWindowSmallestSize(
	el: HTMLElement,
	chrome: [number, number],
): [number, number] {
	const win = el.getBoundingClientRect();
	if (!drawn(win)) return [0, 0];
	const style = getComputedStyle(el);
	const px = (value: string) => Number.parseFloat(value) || 0;
	const frame = {
		left: px(style.paddingLeft) + px(style.borderLeftWidth),
		right: px(style.paddingRight) + px(style.borderRightWidth),
		bottom: px(style.paddingBottom) + px(style.borderBottomWidth),
	};

	const top = own(
		el,
		'.classicyWindowTitleBar, [data-classicy-part="window-menu-bar"]',
	)
		.map((part) => part.getBoundingClientRect())
		.filter(drawn);
	const topEnd = Math.max(0, ...top.map((rect) => rect.bottom - win.top));

	const centerX = (win.left + win.right) / 2;
	const centerY = (win.top + win.bottom) / 2;

	let height = topEnd + frame.bottom;
	// How far the grow boxes reach in from the window's left and right edges.
	let growLeft = 0;
	let growRight = 0;
	for (const growEl of own(el, ".classicyWindowResizer")) {
		const grow = growEl.getBoundingClientRect();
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
	for (const box of own(el, ".classicyWindowTitleBar [data-classicy-control]")
		.map((part) => part.getBoundingClientRect())
		.filter(drawn)) {
		if ((box.left + box.right) / 2 < centerX)
			leftEnd = Math.max(leftEnd, box.right - win.left);
		else rightEnd = Math.max(rightEnd, win.right - box.left);
	}
	width = Math.max(width, leftEnd + rightEnd);

	// Whole pixels, up (a thousandth of slack for the rects' float noise).
	return [
		Math.max(0, Math.ceil(width - chrome[0] - 0.001)),
		Math.max(0, Math.ceil(height - chrome[1] - 0.001)),
	];
}
