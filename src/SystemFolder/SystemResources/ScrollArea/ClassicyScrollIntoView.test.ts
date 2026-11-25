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

	it("stops after the scroller it is given, and passes over clipping boxes", () => {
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
