// Bringing a row into view scrolls its own scrollers only: never the desktop
// or the host's page. With a window left past the bottom of a desktop
// embedded in a taller page, `scrollIntoView({ block: "nearest" })` scrolled
// the page to rows the desktop clips (the window-core review: scrollY 0, 48,
// 67, 86, 105 in Chromium for ArrowDown three times and End).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scrollClassicyIntoViewWithin } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollIntoView.internal";

type Box = { left: number; top: number; width: number; height: number };
const rect = ({ left, top, width, height }: Box) =>
	({
		left,
		top,
		width,
		height,
		right: left + width,
		bottom: top + height,
		x: left,
		y: top,
		toJSON: () => ({}),
	}) as DOMRect;

/**
 * An element laid out at `box` (in its parent's unscrolled coordinates),
 * moved up and left by every scroll of its scrolling ancestors, as a
 * browser draws it.
 */
const laidOut = <T extends HTMLElement>(el: T, box: Box): T => {
	el.getBoundingClientRect = () => {
		let { left, top } = box;
		for (let p = el.parentElement; p; p = p.parentElement) {
			left -= p.scrollLeft;
			top -= p.scrollTop;
		}
		return rect({ ...box, left, top });
	};
	return el;
};

/** A scroller of `w` × `h` client pixels (its scrollTop free to move). */
const scroller = (box: Box, overflow = "auto") => {
	const el = laidOut(document.createElement("div"), box);
	// The longhands: jsdom's computed style does not expand the shorthand.
	el.style.overflowX = overflow;
	el.style.overflowY = overflow;
	Object.defineProperty(el, "clientWidth", { value: box.width });
	Object.defineProperty(el, "clientHeight", { value: box.height });
	return el;
};

let desktop: HTMLElement;
let pageScrolls: ReturnType<typeof vi.fn>;

beforeEach(() => {
	// An embedded desktop at +120+90, itself a clipping scroll container.
	desktop = scroller({ left: 120, top: 90, width: 800, height: 500 }, "hidden");
	desktop.className = "classicyDesktop";
	document.body.append(desktop);
	pageScrolls = vi.fn();
	window.scrollTo = pageScrolls as unknown as typeof window.scrollTo;
	window.scrollBy = pageScrolls as unknown as typeof window.scrollBy;
	Element.prototype.scrollIntoView =
		pageScrolls as unknown as Element["scrollIntoView"];
});

afterEach(() => {
	desktop.remove();
	delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
	vi.restoreAllMocks();
});

describe("scrollClassicyIntoViewWithin", () => {
	it("scrolls the row's own list by the least that shows it, and neither the desktop nor the page", () => {
		// A list of 20-px rows, 100 px of it showing, in a window whose top is
		// at the desktop's bottom minus 31 (the list itself cut off by the
		// desktop, as the review's Finder window was).
		const list = scroller({ left: 200, top: 560, width: 300, height: 100 });
		desktop.append(list);
		const rows = Array.from({ length: 10 }, (_, i) => {
			const row = laidOut(document.createElement("div"), {
				left: 200,
				top: 560 + i * 20,
				width: 300,
				height: 20,
			});
			list.append(row);
			return row;
		});

		scrollClassicyIntoViewWithin(rows[2]);
		expect(list.scrollTop).toBe(0);
		scrollClassicyIntoViewWithin(rows[5]);
		expect(list.scrollTop).toBe(20);
		scrollClassicyIntoViewWithin(rows[9]);
		expect(list.scrollTop).toBe(100);
		scrollClassicyIntoViewWithin(rows[1]);
		expect(list.scrollTop).toBe(20);

		expect(desktop.scrollTop).toBe(0);
		expect(desktop.scrollLeft).toBe(0);
		expect(window.scrollY).toBe(0);
		expect(document.documentElement.scrollTop).toBe(0);
		expect(pageScrolls).not.toHaveBeenCalled();
	});

	it("brings a row in on both axes, inside the list's scroll padding", () => {
		const list = scroller({ left: 0, top: 0, width: 100, height: 100 });
		list.style.scrollPaddingTop = "20px";
		list.style.scrollPaddingBottom = "20px";
		desktop.append(list);
		const row = laidOut(document.createElement("div"), {
			left: 150,
			top: 90,
			width: 40,
			height: 20,
		});
		list.append(row);

		scrollClassicyIntoViewWithin(row);

		// Its bottom at the padding's edge (100 - 20), its right at the list's.
		expect(list.scrollTop).toBe(90 + 20 - 80);
		expect(list.scrollLeft).toBe(190 - 100);
		const above = laidOut(document.createElement("div"), {
			left: 0,
			top: 20,
			width: 40,
			height: 20,
		});
		list.append(above);
		scrollClassicyIntoViewWithin(above);
		// Its top at the padding's edge.
		expect(list.scrollTop).toBe(0);
	});

	it("scrolls every scroller the row is in, innermost first, up to the desktop", () => {
		// A list box inside a window's scrolling contents.
		const contents = scroller({ left: 0, top: 0, width: 400, height: 200 });
		const list = scroller({ left: 0, top: 300, width: 400, height: 100 });
		desktop.append(contents);
		contents.append(list);
		const row = laidOut(document.createElement("div"), {
			left: 0,
			top: 450,
			width: 400,
			height: 20,
		});
		list.append(row);

		scrollClassicyIntoViewWithin(row);

		expect(list.scrollTop).toBe(470 - 400);
		// The row is at 380..400 of the page now: the contents bring it in.
		expect(contents.scrollTop).toBe(400 - 200);
		expect(desktop.scrollTop).toBe(0);
		expect(pageScrolls).not.toHaveBeenCalled();
	});

	// The walk ends at `list`: the scrollers above it (a clip and an `auto`
	// box that could still scroll the row further) are left alone. Passing
	// over a clip is the test below.
	it("stops after the scroller it is given", () => {
		const outer = scroller({ left: 0, top: 0, width: 400, height: 50 });
		const clip = scroller(
			{ left: 0, top: 0, width: 400, height: 50 },
			"hidden",
		);
		const list = scroller({ left: 0, top: 0, width: 400, height: 100 });
		desktop.append(outer);
		outer.append(clip);
		clip.append(list);
		const row = laidOut(document.createElement("div"), {
			left: 0,
			top: 150,
			width: 400,
			height: 20,
		});
		list.append(row);

		scrollClassicyIntoViewWithin(row, list);

		expect(list.scrollTop).toBe(70);
		expect(clip.scrollTop).toBe(0);
		expect(outer.scrollTop).toBe(0);
	});

	// The Finder's list rows carry a `scroll-margin-top` of the sticky column
	// header's height, so a row brought into view stops below the header, as
	// `scrollIntoView` honored it. Without it, End then Up Arrow to the first
	// row in a list showing four rows left the list at scrollTop 24 and the
	// selected row wholly under the header (fix round 2, finding 2).
	it("keeps a row's scroll margin clear: a row comes to rest below a sticky header", () => {
		// The list's sticky header is 26 px; the rows follow it in the flow.
		const list = scroller({ left: 0, top: 100, width: 300, height: 96 });
		desktop.append(list);
		const rows = Array.from({ length: 5 }, (_, i) => {
			const row = laidOut(document.createElement("div"), {
				left: 0,
				top: 126 + i * 19,
				width: 300,
				height: 19,
			});
			row.style.scrollMarginTop = "26px";
			list.append(row);
			return row;
		});
		expect(getComputedStyle(rows[0]).scrollMarginTop).toBe("26px");

		// The last row: its bottom at the list's bottom (no bottom margin).
		scrollClassicyIntoViewWithin(rows[4]);
		expect(list.scrollTop).toBe(126 + 5 * 19 - 196);
		// Up to the first: its top 26 px below the list's top, clear of the
		// header, where its border box alone (2..21 of the list) "showed".
		scrollClassicyIntoViewWithin(rows[0]);
		expect(list.scrollTop).toBe(0);
		expect(rows[0].getBoundingClientRect().top - 26).toBe(100);
		// A row the header covers in part (its top at 119, the header's
		// bottom at 126) comes out from under it.
		list.scrollTop = 45;
		scrollClassicyIntoViewWithin(rows[2]);
		expect(rows[2].getBoundingClientRect().top).toBe(100 + 26);
	});

	it("grows the row by its scroll margin on every side", () => {
		const list = scroller({ left: 0, top: 0, width: 100, height: 100 });
		desktop.append(list);
		const row = laidOut(document.createElement("div"), {
			left: 150,
			top: 150,
			width: 20,
			height: 20,
		});
		row.style.scrollMarginBottom = "10px";
		row.style.scrollMarginRight = "5px";
		list.append(row);

		scrollClassicyIntoViewWithin(row);
		expect(list.scrollTop).toBe(170 + 10 - 100);
		expect(list.scrollLeft).toBe(170 + 5 - 100);

		const first = laidOut(document.createElement("div"), {
			left: 30,
			top: 30,
			width: 20,
			height: 20,
		});
		first.style.scrollMarginTop = "8px";
		first.style.scrollMarginLeft = "4px";
		list.append(first);
		scrollClassicyIntoViewWithin(first);
		expect(list.scrollTop).toBe(30 - 8);
		expect(list.scrollLeft).toBe(30 - 4);
	});

	// A clipping box (`overflow: hidden` or `clip`) is no scroller the user
	// can move, so it is passed over on the way to the next one: here no
	// `scroller` is given, so the walk reaches the clip and goes on past it.
	it.each([
		"hidden",
		"clip",
	])("passes over a box that clips (%s) and scrolls the scroller above it", (overflow) => {
		const outer = scroller({ left: 0, top: 0, width: 400, height: 50 });
		// The row is below the clip's bottom too: a clip taken for a scroller
		// would be scrolled by 70 and leave the outer box only 50 to go.
		const clip = scroller(
			{ left: 0, top: 0, width: 400, height: 100 },
			overflow,
		);
		desktop.append(outer);
		outer.append(clip);
		const row = laidOut(document.createElement("div"), {
			left: 0,
			top: 150,
			width: 400,
			height: 20,
		});
		clip.append(row);

		scrollClassicyIntoViewWithin(row);

		expect(clip.scrollTop).toBe(0);
		expect(outer.scrollTop).toBe(170 - 50);
		expect(desktop.scrollTop).toBe(0);
	});

	// The walk stops at the desktop: a host's own scrolling box above an
	// embedded desktop is never scrolled to a row the desktop clips.
	it("never scrolls a host's scroller above an embedded desktop", () => {
		const host = scroller({ left: 0, top: 0, width: 1100, height: 300 });
		document.body.append(host);
		host.append(desktop);
		const list = scroller({ left: 200, top: 560, width: 300, height: 100 });
		desktop.append(list);
		const row = laidOut(document.createElement("div"), {
			left: 200,
			top: 740,
			width: 300,
			height: 20,
		});
		list.append(row);

		scrollClassicyIntoViewWithin(row);

		// The list brings it in (at 640..660 of the page, below the host's
		// 300 px), and nothing above the desktop moves.
		expect(list.scrollTop).toBe(760 - 660);
		expect(host.scrollTop).toBe(0);
		expect(host.scrollLeft).toBe(0);
		expect(desktop.scrollTop).toBe(0);
		expect(pageScrolls).not.toHaveBeenCalled();
		host.remove();
	});

	it("does nothing for no element, or one outside any scroller", () => {
		expect(() => scrollClassicyIntoViewWithin(null)).not.toThrow();
		const loose = laidOut(document.createElement("div"), {
			left: 0,
			top: 2000,
			width: 10,
			height: 10,
		});
		desktop.append(loose);
		scrollClassicyIntoViewWithin(loose);
		expect(desktop.scrollTop).toBe(0);
		expect(pageScrolls).not.toHaveBeenCalled();
	});
});
