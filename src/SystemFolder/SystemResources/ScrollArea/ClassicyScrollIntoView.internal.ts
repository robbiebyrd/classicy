/**
 * Brings an element into view inside the scrollers it is in, and never
 * scrolls the page or the desktop. `Element.scrollIntoView` scrolls every
 * scrolling box up the chain, the document's included: with a window left
 * past the bottom of a desktop embedded in a taller page, moving the
 * selection down a list scrolled the host's page to rows the desktop clips,
 * which stayed out of sight (the window-core review). A Mac's screen never
 * scrolls, so only the element's own scrollers (a `ClassicyScrollArea`'s
 * viewport, a list box, a table) are moved, by the least that shows the
 * element, as `block: "nearest"` and `inline: "nearest"` do, its scroll
 * margin and each scroller's scroll padding honored as they do.
 *
 * The exception: a pop-up menu's and a combo box's list
 * (`ClassicyPopUpMenu`, `ClassicyComboBox`) keep `scrollIntoView({ block:
 * "nearest" })` for their active row. Each list is a fixed-position portal
 * placed inside the desktop's bounds and the viewport, so the call scrolls
 * only the list (inside its scroll padding, which keeps the rows clear of
 * its scroll indicators); their tests pin each call (`ClassicyPopUpMenu.test
 * .tsx`, `ClassicyComboBox.test.tsx`).
 */

// A box the user can scroll: its overflow on that axis is `auto` or
// `scroll`. A `hidden` or `clip` one is a clip, not a scroller.
const scrolls = (value: string) => value === "auto" || value === "scroll";

/**
 * How far to scroll a box whose visible span is `[start, end)` so that the
 * span `[itemStart, itemEnd)` shows: nothing while it does, else the least
 * that brings it in, its start first when it is larger than the box.
 */
const nearestDelta = (
	itemStart: number,
	itemEnd: number,
	start: number,
	end: number,
): number => {
	if (itemStart >= start && itemEnd <= end) return 0;
	if (itemStart < start || itemEnd - itemStart > end - start)
		return itemStart - start;
	return itemEnd - end;
};

/**
 * Scrolls the scrolling boxes `el` is in, innermost first, so that `el`'s
 * border box, grown by its scroll margin, shows in each (inside its scroll
 * padding), by the least that does on each axis. It stops
 * at the desktop (`.classicyDesktop`), the document, or after `scroller`
 * when one is given; neither the desktop nor the page is ever scrolled.
 *
 * The scroll margin is how a row keeps clear of a sticky part of its
 * scroller: the Finder's list rows carry a `scroll-margin-top` of the column
 * header's height while the header is drawn in the list's own scroller
 * (`ClassicyFileBrowserViewTable.scss`), so Up Arrow and Home never stop with
 * the selected row under the header, as `scrollIntoView` honors it.
 */
export function scrollClassicyIntoViewWithin(
	el: Element | null | undefined,
	scroller?: Element | null,
): void {
	if (!el) return;
	const doc = el.ownerDocument;
	const view = doc.defaultView;
	if (!view) return;
	// The element's scroll margin, read once: it grows the box that must
	// show on each side, as the scroll-into-view of CSSOM View does.
	const elStyle = view.getComputedStyle(el);
	const margin = (side: "Top" | "Right" | "Bottom" | "Left") =>
		Number.parseFloat(elStyle[`scrollMargin${side}`]) || 0;
	for (
		let box = el.parentElement;
		box && box !== doc.body && box !== doc.documentElement;
		box = box.parentElement
	) {
		if (box.classList.contains("classicyDesktop")) return;
		const style = view.getComputedStyle(box);
		const scrollsY = scrolls(style.overflowY);
		const scrollsX = scrolls(style.overflowX);
		if (scrollsY || scrollsX) {
			const item = el.getBoundingClientRect();
			const rect = box.getBoundingClientRect();
			// The box's scrollport (its padding box, less its scroll bars),
			// less its scroll padding, as `scrollIntoView` honors it (a pop-up
			// list keeps its rows clear of its scroll indicators that way).
			const pad = (side: "Top" | "Right" | "Bottom" | "Left") =>
				Number.parseFloat(style[`scrollPadding${side}`]) || 0;
			const top = rect.top + box.clientTop;
			const left = rect.left + box.clientLeft;
			if (scrollsY) {
				const dy = nearestDelta(
					item.top - margin("Top"),
					item.bottom + margin("Bottom"),
					top + pad("Top"),
					top + box.clientHeight - pad("Bottom"),
				);
				if (dy !== 0) box.scrollTop += dy;
			}
			if (scrollsX) {
				const dx = nearestDelta(
					item.left - margin("Left"),
					item.right + margin("Right"),
					left + pad("Left"),
					left + box.clientWidth - pad("Right"),
				);
				if (dx !== 0) box.scrollLeft += dx;
			}
		}
		if (box === scroller) return;
	}
}
