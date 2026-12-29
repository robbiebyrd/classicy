// The window outlines' parts (ClassicyWindowOutline.ts): where the core
// places the drag outline and the grow image, which the active package
// draws. jsdom lays nothing out, so each box is given here.
import { afterEach, describe, expect, it } from "vitest";
import {
	CLASSICY_WINDOW_OUTLINE_PARTS,
	CLASSICY_WINDOW_OUTLINES_CLASS,
	measureClassicyWindowOutline,
	startClassicyWindowOutline,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowOutline";

type Box = [left: number, top: number, width: number, height: number];

const at = <T extends Element>(el: T, [left, top, width, height]: Box): T => {
	el.getBoundingClientRect = () =>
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
	return el;
};

/**
 * A desktop embedded at (120, 90) and a window on it whose border box is
 * at `win` (viewport pixels), with a one-pixel drop shadow, a 20-px title
 * bar and 5-px frames (its contents from 6 in at the left and right and 4
 * from the bottom), and a 15-px grow box in the contents' bottom-right
 * corner, as Mac OS 8.5's Note Pad.
 */
const windowOnDesktop = (win: Box = [149, 119, 232, 298]) => {
	const desktop = at(document.createElement("div"), [120, 90, 800, 500]);
	desktop.className = "classicyDesktop";
	document.body.append(desktop);
	const el = at(document.createElement("div"), win);
	el.className = "classicyWindow";
	el.style.boxShadow = "1px 1px 0px 0px black";
	// Its containing block is the desktop.
	Object.defineProperty(el, "offsetParent", { get: () => desktop });
	desktop.append(el);
	const contents = at(document.createElement("div"), [
		win[0] + 5,
		win[1] + 21,
		win[2] - 11,
		win[3] - 25,
	]);
	contents.className = "classicyWindowContents";
	el.append(contents);
	const grow = at(document.createElement("div"), [
		win[0] + win[2] - 21,
		win[1] + win[3] - 19,
		15,
		15,
	]);
	grow.className = "classicyWindowResizer";
	el.append(grow);
	return { desktop, el };
};

const px = (el: Element | null | undefined, name: string) =>
	(el as HTMLElement | null)?.style.getPropertyValue(name);
const box = (el: Element | null | undefined) => {
	const style = (el as HTMLElement).style;
	return [style.left, style.top, style.width, style.height].map((v) =>
		Number.parseFloat(v),
	);
};
const partOf = (name: string) =>
	document.querySelector(`[data-classicy-part="${name}"]`);

afterEach(() => {
	document.body.replaceChildren();
});

describe("measureClassicyWindowOutline", () => {
	it("reads the shadow past the frame, the content region and the grow box", () => {
		const { desktop, el } = windowOnDesktop();
		expect(measureClassicyWindowOutline(el, desktop)).toEqual({
			ink: { left: 0, top: 0, right: 1, bottom: 1 },
			content: { left: 5, top: 21, right: 6, bottom: 4 },
			growBox: [15, 15],
			// The window's left/top count from the desktop's corner, as the
			// outline's do.
			offset: [0, 0],
		});
	});
});

describe("startClassicyWindowOutline", () => {
	it("draws nothing for a window on no desktop", () => {
		const el = document.createElement("div");
		document.body.append(el);
		expect(startClassicyWindowOutline(el, "drag")).toBeNull();
	});

	it("draws the drag outline over the frame and its shadow, in a layer on the desktop, hidden until placed", () => {
		const { desktop, el } = windowOnDesktop();
		const outline = startClassicyWindowOutline(el, "drag");
		const layer = desktop.querySelector(`.${CLASSICY_WINDOW_OUTLINES_CLASS}`);
		expect(layer?.parentElement).toBe(desktop);
		expect(layer?.getAttribute("aria-hidden")).toBe("true");
		const part = partOf(CLASSICY_WINDOW_OUTLINE_PARTS.drag) as HTMLElement;
		expect(part.classList.contains("classicyDragOutline")).toBe(true);
		expect(part.hidden).toBe(true);

		// The window's border box at (179, 149) on the desktop, 232 x 298:
		// the outline is its structure region, one more on the right and at
		// the bottom (its shadow), on whole pixels.
		outline?.place([179.4, 149.6], [232, 298]);
		expect(part.hidden).toBe(false);
		expect(box(part)).toEqual([179, 150, 233, 299]);
		// The desktop's corner from the outline's own: the pattern is laid
		// from the desktop.
		expect(px(part, "--classicy-pattern-origin-x")).toBe("-179px");
		expect(px(part, "--classicy-pattern-origin-y")).toBe("-150px");

		// Outside the drag's bounds: gone.
		outline?.place(null, [232, 298]);
		expect(part.hidden).toBe(true);

		outline?.remove();
		expect(
			desktop.querySelector(`.${CLASSICY_WINDOW_OUTLINES_CLASS}`),
		).toBeNull();
	});

	// The body of a pop-up window and its tab (Mac OS 8.5,
	// platinum-85-popup-drag-tab-lift.png).
	it("draws a tab over the outline when it is given one", () => {
		const { desktop, el } = windowOnDesktop();
		const outline = startClassicyWindowOutline(el, "drag");
		const body = partOf(CLASSICY_WINDOW_OUTLINE_PARTS.drag) as HTMLElement;
		// A window with no tab has no such part.
		outline?.place([170, 100], [412, 250]);
		expect(partOf("drag-outline-tab")).toBeNull();

		outline?.place([170, 360], [412, 120], {
			left: 310,
			width: 124,
			height: 19,
		});
		const tab = partOf("drag-outline-tab") as HTMLElement;
		// Beside the body in the layer, so a package may mask either.
		expect(tab.parentElement).toBe(
			desktop.querySelector(`.${CLASSICY_WINDOW_OUTLINES_CLASS}`),
		);
		expect(box(body)).toEqual([170, 360, 413, 121]);
		expect(tab.hidden).toBe(false);
		expect(box(tab)).toEqual([310, 341, 124, 19]);
		expect(px(tab, "--classicy-pattern-origin-x")).toBe("-310px");
		expect(px(tab, "--classicy-pattern-origin-y")).toBe("-341px");
		// The line between the two, from the body's corner.
		expect(px(body, "--classicy-drag-outline-tab-left")).toBe("140px");
		expect(px(body, "--classicy-drag-outline-tab-width")).toBe("124px");

		outline?.place([170, 100], [412, 250]);
		expect(tab.hidden).toBe(true);
		expect(px(body, "--classicy-drag-outline-tab-left")).toBe("");
		expect(px(body, "--classicy-drag-outline-tab-width")).toBe("");

		outline?.place([170, 360], [412, 120], {
			left: 310,
			width: 124,
			height: 19,
		});
		outline?.place(null, [412, 120]);
		expect(body.hidden).toBe(true);
		expect(tab.hidden).toBe(true);
		outline?.remove();
	});

	it("draws the grow image: the new frame, its content region, and the grow box at the content's corner", () => {
		const { el } = windowOnDesktop();
		const outline = startClassicyWindowOutline(el, "grow", "bottom-right");
		// The new frame at (29, 29) on the desktop, 300 x 200.
		outline?.place([29, 29], [300, 200]);
		const root = partOf(CLASSICY_WINDOW_OUTLINE_PARTS.grow) as HTMLElement;
		const content = partOf(CLASSICY_WINDOW_OUTLINE_PARTS.growContent);
		const growBox = partOf(CLASSICY_WINDOW_OUTLINE_PARTS.growBox);
		expect(root.classList.contains("classicyGrowOutline")).toBe(true);
		expect(box(root)).toEqual([29, 29, 301, 201]);
		// Side by side inside the root, never nested (a package may mask each).
		expect(content?.parentElement).toBe(root);
		expect(growBox?.parentElement).toBe(root);
		// The content region, 5 in at the left, 21 down, 6 in at the right,
		// 4 up from the bottom.
		expect(box(content)).toEqual([5, 21, 289, 175]);
		// Its pattern laid from the desktop's corner, as the frame's and the
		// grow box's are, so the parts drawn over the same pixels in XOR
		// cancel (Platinum's notch).
		expect(px(content, "--classicy-pattern-origin-x")).toBe(`${-(29 + 5)}px`);
		expect(px(content, "--classicy-pattern-origin-y")).toBe(`${-(29 + 21)}px`);
		expect(px(root, "--classicy-pattern-origin-x")).toBe("-29px");
		expect(px(root, "--classicy-pattern-origin-y")).toBe("-29px");
		// The grow box in its bottom-right corner.
		expect(box(growBox)).toEqual([5 + 289 - 15, 21 + 175 - 15, 15, 15]);
		expect(px(growBox, "--classicy-pattern-origin-x")).toBe(`${-(29 + 279)}px`);
		expect(px(growBox, "--classicy-pattern-origin-y")).toBe(`${-(29 + 181)}px`);
		// The places a package draws lines across, from the root's corner.
		expect(px(root, "--classicy-grow-outline-content-left")).toBe("5px");
		expect(px(root, "--classicy-grow-outline-content-top")).toBe("21px");
		expect(px(root, "--classicy-grow-outline-content-width")).toBe("289px");
		expect(px(root, "--classicy-grow-outline-content-height")).toBe("175px");
		expect(px(root, "--classicy-grow-outline-box-width")).toBe("15px");
		expect(px(root, "--classicy-grow-outline-box-height")).toBe("15px");
		outline?.remove();
	});

	it("puts the grow box in the corner the package names", () => {
		const { el } = windowOnDesktop();
		const outline = startClassicyWindowOutline(el, "grow", "top-left");
		outline?.place([29, 29], [300, 200]);
		expect(box(partOf(CLASSICY_WINDOW_OUTLINE_PARTS.growBox))).toEqual([
			5, 21, 15, 15,
		]);
		outline?.remove();
	});

	it("draws no notch for a window with no grow box drawn", () => {
		const { el } = windowOnDesktop();
		el.querySelector(".classicyWindowResizer")?.remove();
		const outline = startClassicyWindowOutline(el, "grow");
		outline?.place([29, 29], [300, 200]);
		expect(
			(partOf(CLASSICY_WINDOW_OUTLINE_PARTS.growBox) as HTMLElement).hidden,
		).toBe(true);
		outline?.remove();
	});
});
