// The smallest size a window can still be used at, measured off its drawn
// parts (fix round 2, finding 3): its title bar (and its own menu bar) whole
// above its grow box, and its title bar's boxes clear of one another. jsdom
// lays nothing out, so each part's box is given here; the geometry is what
// Chromium drew for SimpleText's Read Me.txt window under each package.
import { afterEach, describe, expect, it } from "vitest";
import { setClassicyUiScaleReader } from "@/SystemFolder/SystemResources/Desktop/ClassicyUiScale";
import { classicyWindowSmallestSize } from "@/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.internal";

type Box = [left: number, top: number, width: number, height: number];

const at = (el: Element, [left, top, width, height]: Box) => {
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

const part = (
	parent: Element,
	className: string,
	box: Box,
	attrs: Record<string, string> = {},
) => {
	const el = document.createElement("div");
	el.className = className;
	for (const [name, value] of Object.entries(attrs))
		el.setAttribute(name, value);
	parent.append(at(el, box));
	return el;
};

/**
 * A window at `win` whose frame is `pad` of padding and 1 px of border on
 * every side, with a title bar at `title` (from the window's top) and its
 * boxes, and a grow box at `grow`.
 */
const windowWith = ({
	win,
	pad,
	title,
	controls,
	grow,
}: {
	win: Box;
	pad: number;
	title?: [top: number, height: number];
	controls?: [kind: string, left: number, width: number][];
	grow?: Box;
}) => {
	const el = document.createElement("div");
	el.className = "classicyWindow";
	el.style.padding = `${pad}px`;
	el.style.border = "1px solid";
	at(el, win);
	document.body.append(el);
	if (title) {
		const bar = part(el, "classicyWindowTitleBar", [
			win[0] + 1 + pad,
			win[1] + title[0],
			win[2] - 2 - 2 * pad,
			title[1],
		]);
		for (const [kind, left, width] of controls ?? [])
			part(
				bar,
				"classicyWindowControlBox",
				[left, win[1] + title[0] + 3, width, width],
				{
					"data-classicy-control": kind,
				},
			);
	}
	if (grow) part(el, "classicyWindowResizer", grow);
	return el;
};

/**
 * A utility window of 200 by 60 at the origin, its frame 1 px on every side,
 * with its title bar 10 px wide down its left side: the close box at the top,
 * the zoom and collapse boxes at the bottom.
 */
const sideWindowWith = ({
	grow,
	height = 60,
	title,
	boxes = [
		["close", 0],
		["zoom", height - 22],
		["collapse", height - 11],
	],
}: {
	grow?: Box;
	height?: number;
	title?: Box;
	boxes?: [kind: string, top: number][];
} = {}) => {
	const el = document.createElement("div");
	el.className =
		"classicyWindow classicyWindowUtility classicyWindowUtilitySide";
	el.style.border = "1px solid";
	at(el, [0, 0, 200, height]);
	document.body.append(el);
	const bar = part(el, "classicyWindowTitleBar", [0, 0, 10, height]);
	if (title) part(bar, "classicyWindowTitle", title);
	for (const [kind, top] of boxes)
		part(bar, "classicyWindowControlBox", [0, top, 10, 10], {
			"data-classicy-control": kind,
		});
	if (grow) part(el, "classicyWindowResizer", grow);
	return el;
};

/**
 * The same window with its bar laid out as the sheet's column lays it, at any
 * height: inside the frame, 4 px between the parts, a title area that takes
 * the free room and never less than 12, boxes of 10 that do not shrink, 2 px
 * of margin under the last and 3 of padding under them all. Below 61 high
 * (frame 1, 10 + 4 + 12 + 4 + 10 + 4 + 10, then 2 + 3, frame 1) the column
 * runs past the window's bottom edge.
 */
const sideColumnOf = (height: number) => {
	const room = Math.max(12, height - 2 - 42 - 5);
	const zoom = 1 + 10 + 4 + room + 4;
	const el = sideWindowWith({
		height,
		title: [1, 15, 10, room],
		boxes: [
			["close", 1],
			["zoom", zoom],
			["collapse", zoom + 14],
		],
	});
	const own = <T extends HTMLElement>(selector: string) =>
		el.querySelector<T>(selector) as T;
	at(own(".classicyWindowTitleBar"), [1, 1, 10, height - 2]);
	own(".classicyWindowTitleBar").style.paddingBottom = "3px";
	own(".classicyWindowTitle").style.minHeight = "12px";
	own('[data-classicy-control="collapse"]').style.marginBottom = "2px";
	return el;
};

const chrome = (pad: number): [number, number] => [2 * pad + 2, 2 * pad + 2];

afterEach(() => {
	setClassicyUiScaleReader(() => 1);
	document.body.replaceChildren();
});

describe("classicyWindowSmallestSize", () => {
	it("under Platinum: the 20-px title bar whole above the 21.8-px grow box", () => {
		// 411.6 x 361.6 at (200, 100); the title bar from 5.8 to 25.8 of it;
		// the grow box 2 px in from its bottom-right corner.
		const win = windowWith({
			win: [200, 100, 411.59375, 361.59375],
			pad: 4.8,
			title: [5.796875, 20],
			controls: [
				["close", 210, 13],
				["zoom", 571, 13],
				["collapse", 589, 13],
			],
			grow: [587.796875, 437.796875, 21.796875, 21.796875],
		});
		const [width, height] = classicyWindowSmallestSize(win, chrome(4.8));
		// 25.8 + (461.6 - 437.8) = 49.6 high, less the frame's 11.6.
		expect(height).toBe(38);
		// The close box's right (23) and the zoom box's left (40.6 from the
		// right), side by side, less the frame.
		expect(width).toBe(Math.ceil(23 + (611.59375 - 571) - 11.6));
	});

	it("under System 7: the 18-px title bar whole above the 15-px grow box", () => {
		const win = windowWith({
			win: [200, 100, 402, 352],
			pad: 0,
			title: [1, 18],
			controls: [
				["close", 208, 11],
				["zoom", 583, 11],
			],
			grow: [586, 436, 15, 15],
		});
		// 19 + (452 - 436) = 35 high, less the 2-px border.
		expect(classicyWindowSmallestSize(win, chrome(0))).toEqual([
			Math.ceil(19 + (602 - 583) - 2),
			33,
		]);
	});

	it("keeps a window's own menu bar above the grow box too", () => {
		const win = windowWith({
			win: [0, 0, 300, 200],
			pad: 0,
			title: [1, 18],
			grow: [284, 184, 15, 15],
		});
		part(win, "classicyWindowMenuBar", [1, 19, 298, 20], {
			"data-classicy-part": "window-menu-bar",
		});
		expect(classicyWindowSmallestSize(win, chrome(0))[1]).toBe(39 + 16 - 2);
	});

	it("a grow box in the bottom-left corner: the frame on its right", () => {
		const win = windowWith({
			win: [0, 0, 300, 200],
			pad: 4,
			title: [5, 20],
			grow: [1, 178, 21, 21],
		});
		// 22 to the grow box's right, then the right frame (4 + 1).
		expect(classicyWindowSmallestSize(win, chrome(4))[0]).toBe(22 + 5 - 10);
	});

	it("a grow box in a top corner shares the title bar's band: both whole above the bottom frame", () => {
		const win = windowWith({
			win: [0, 0, 300, 200],
			pad: 4,
			title: [5, 20],
			grow: [278, 1, 21, 30],
		});
		// The grow box's bottom (31), past the title bar's (25), then the
		// bottom frame (5).
		expect(classicyWindowSmallestSize(win, chrome(4))[1]).toBe(31 + 5 - 10);
	});

	it("a pop-up window's grow box is a top one however low the window is", () => {
		const win = windowWith({
			win: [0, 0, 300, 48],
			pad: 2,
			title: [3, 20],
			grow: [1, 20, 21, 21],
		});
		// Its middle (30.5) is under the window's (24).
		win
			.querySelector(".classicyWindowResizer")
			?.setAttribute("data-classicy-corner", "top-left");
		// The grow box's bottom (41), then the bottom frame (3).
		expect(classicyWindowSmallestSize(win, chrome(2))[1]).toBe(41 + 3 - 6);
	});

	it.each([
		["a wide window", 300],
		// Narrower than one grow box: the two overlap, and the middle of each
		// is on the wrong side of the window's.
		["a window too narrow for them", 20],
	])("keeps a pop-up window's two grow boxes side by side (%s)", (_, wide) => {
		const win = windowWith({ win: [100, 0, wide, 200], pad: 2 });
		// 1 px in from the left edge and 2 from the right.
		for (const [corner, left] of [
			["top-left", 101],
			["top-right", 100 + wide - 2 - 21],
		] as const)
			part(win, "classicyWindowResizer", [left, 20, 21, 21], {
				"data-classicy-corner": corner,
			});
		expect(classicyWindowSmallestSize(win, chrome(2))).toEqual([
			22 + 23 - 6,
			41 + 3 - 6,
		]);
	});

	it("passes over a box a package hides and the parts of a window inside it", () => {
		const win = windowWith({
			win: [0, 0, 300, 200],
			pad: 0,
			title: [1, 18],
			controls: [
				["close", 8, 11],
				["zoom", 270, 11],
				// System 7's collapse box: not drawn.
				["collapse", 0, 0],
			],
			grow: [284, 184, 15, 15],
		});
		const inner = windowWith({
			win: [10, 30, 200, 100],
			pad: 0,
			title: [1, 60],
			controls: [["zoom", 20, 11]],
			grow: [11, 31, 150, 60],
		});
		win.append(inner);
		expect(classicyWindowSmallestSize(win, chrome(0))).toEqual([
			19 + 30 - 2,
			19 + 16 - 2,
		]);
	});

	// Round 3, round 2's finding 6: every frame above is the same on both
	// sides, so a width counted with the left and right frames swapped went
	// unseen. A package with a wider frame on one side (here 7 + 1 on the
	// left, 2 + 1 on the right) counts the frame on the grow box's far side.
	it.each([
		// Bottom-right: the grow box 30 px from the right edge, then the left
		// frame (8) beyond it.
		["bottom-right", [270, 178, 21, 21] as Box, 30 + 8],
		// Bottom-left: the grow box's right 29 px in, then the right frame (3).
		["bottom-left", [8, 178, 21, 21] as Box, 29 + 3],
	])("counts the frame on the grow box's far side when the sides differ (%s)", (_corner, grow, reach) => {
		const win = windowWith({
			win: [0, 0, 300, 200],
			pad: 0,
			title: [1, 18],
			grow,
		});
		win.style.paddingLeft = "7px";
		win.style.paddingRight = "2px";
		const sides: [number, number] = [7 + 2 + 2, 2];
		expect(classicyWindowSmallestSize(win, sides)[0]).toBe(reach - sides[0]);
	});

	// A package that hides the grow box (none drawn): the title bar whole
	// above the bottom frame.
	it("keeps the title bar whole above the bottom frame with no grow box drawn", () => {
		const win = windowWith({
			win: [0, 0, 300, 200],
			pad: 4,
			title: [5, 20],
		});
		// The title bar's bottom (25), then the bottom frame (4 + 1), less
		// the chrome.
		expect(classicyWindowSmallestSize(win, chrome(4))[1]).toBe(25 + 5 - 10);
	});

	it("stacks a side bar's boxes for the height and adds the grow box to the bar's width", () => {
		const win = sideWindowWith({ grow: [185, 45, 15, 15] });
		// The bar (10) and the grow box (15); the close box (10) and the two
		// boxes at the bottom (60 - 38), each less the frame.
		expect(classicyWindowSmallestSize(win, [2, 2])).toEqual([23, 30]);
	});

	it("counts the frame beside a side bar with no grow box", () => {
		expect(classicyWindowSmallestSize(sideWindowWith(), [2, 2])).toEqual([
			9, 30,
		]);
	});

	// 32 high, the smallest height itself: the zoom box's center (15) is above
	// the window's (16), and it still counts below the title area.
	it("counts a side bar's boxes around a title area squeezed to no height", () => {
		const win = sideWindowWith({ height: 32, title: [0, 10, 10, 0] });
		expect(classicyWindowSmallestSize(win, [2, 2])).toEqual([9, 30]);
	});

	// Open, at the smallest height itself, and at one too small for the column
	// (a size stored under another package), where its lower boxes lie past
	// the window's bottom edge.
	it.each([
		200, 61, 34, 14,
	])("holds a side bar's whole column, whatever the window's height (%i)", (height) => {
		expect(classicyWindowSmallestSize(sideColumnOf(height), [2, 2])).toEqual([
			10, 59,
		]);
	});

	it("keeps a side-titled window as tall as a grow box taller than its boxes", () => {
		// The close box (10) and the frame (1) come to less than the grow
		// box's reach from the bottom edge (15).
		expect(
			classicyWindowSmallestSize(
				sideWindowWith({ boxes: [["close", 0]], grow: [185, 45, 15, 15] }),
				[2, 2],
			),
		).toEqual([23, 13]);
	});

	it("counts the frame at the end of a side bar that has no box", () => {
		// No box at the bottom: the close box (10), then the frame (1).
		expect(
			classicyWindowSmallestSize(
				sideWindowWith({ boxes: [["close", 0]] }),
				[2, 2],
			),
		).toEqual([9, 9]);
		// None at the top: the frame (1), then the collapse box (60 - 49).
		expect(
			classicyWindowSmallestSize(
				sideWindowWith({ boxes: [["collapse", 49]] }),
				[2, 2],
			),
		).toEqual([9, 10]);
	});

	// A package's grow box may be in any corner (`layout.window.growBoxCorner`).
	it.each([
		// On the bar's side: past the bar's right (10), then the right frame.
		["bottom-left", [0, 45, 15, 15] as Box, [15 + 1 - 2, 30]],
		// At the top, taller than the boxes: its bottom, then the frame.
		["top-right", [185, 0, 15, 40] as Box, [10 + 15 - 2, 40 + 1 - 2]],
	])("measures a side-titled window's grow box from its own corner (%s)", (_corner, grow, size) => {
		expect(
			classicyWindowSmallestSize(sideWindowWith({ grow }), [2, 2]),
		).toEqual(size);
	});

	it("measures a top-titled window as before", () => {
		const win = windowWith({
			win: [200, 100, 411.59375, 361.59375],
			pad: 4.8,
			title: [5.796875, 20],
			controls: [
				["close", 210, 13],
				["zoom", 571, 13],
				["collapse", 589, 13],
			],
			grow: [587.796875, 437.796875, 21.796875, 21.796875],
		});
		expect(win.classList.contains("classicyWindowUtilitySide")).toBe(false);
		expect(classicyWindowSmallestSize(win, chrome(4.8))).toEqual([
			Math.ceil(23 + (611.59375 - 571) - 11.6),
			38,
		]);
	});

	// Every box is drawn at the interface's scale, and no computed length or
	// stored size knows of it.
	it.each<[string, () => HTMLElement, [number, number], [number, number]]>([
		["a side bar", () => sideColumnOf(200), [2, 2], [10, 59]],
		[
			"a side bar with no title area",
			() => sideWindowWith({ grow: [185, 45, 15, 15] }),
			[2, 2],
			[23, 30],
		],
		[
			"a bar on top",
			() =>
				windowWith({
					win: [0, 0, 200, 100],
					pad: 4,
					title: [5, 20],
					controls: [
						["close", 10, 13],
						["zoom", 170, 13],
					],
					grow: [180, 80, 15, 15],
				}),
			chrome(4),
			[43, 35],
		],
	])("counts in layout pixels under an interface scale (%s)", (_, draw, frame, size) => {
		const win = draw();
		expect(classicyWindowSmallestSize(win, frame)).toEqual(size);
		const scale = 1.5;
		setClassicyUiScaleReader(() => scale);
		for (const el of [win, ...win.querySelectorAll("*")]) {
			const { left, top, width, height } = el.getBoundingClientRect();
			at(el, [left * scale, top * scale, width * scale, height * scale]);
		}
		expect(classicyWindowSmallestSize(win, frame)).toEqual(size);
	});

	it("is nothing where nothing is laid out", () => {
		const win = document.createElement("div");
		win.className = "classicyWindow";
		document.body.append(win);
		expect(classicyWindowSmallestSize(win, [0, 0])).toEqual([0, 0]);
	});
});
