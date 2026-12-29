import { afterEach, describe, expect, it } from "vitest";
import { classicyWindowTitleBarDepth } from "@/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal";

// The title bar's depth places a movable Finder alert (A2: Mac OS 8.5's at
// (133, 66) on 640 × 480, its content where 8.1's fixed box was): jsdom lays
// nothing out, so the rects are stubbed as Platinum draws them, the window's
// top at 66 and its title bar's 20 rows from 67, the line under it at 87.

const rect = (top: number, height: number, width = 374) =>
	({
		top,
		bottom: top + height,
		left: 133,
		right: 133 + width,
		width,
		height,
		x: 133,
		y: top,
		toJSON: () => ({}),
	}) as DOMRect;

const windowWith = (bar?: { top: number; height: number; width?: number }) => {
	const win = document.createElement("div");
	win.className = "classicyWindow";
	win.getBoundingClientRect = () => rect(66, 125);
	if (bar) {
		const title = document.createElement("div");
		title.className = "classicyWindowTitleBar";
		title.getBoundingClientRect = () => rect(bar.top, bar.height, bar.width);
		win.append(title);
	}
	document.body.append(win);
	return win;
};

afterEach(() => {
	document.body.replaceChildren();
});

describe("classicyWindowTitleBarDepth", () => {
	it("is 21 for Platinum's movable alert: the 20-row bar from the frame's row, its bottom 21 below the window's top", () => {
		expect(
			classicyWindowTitleBarDepth(windowWith({ top: 67, height: 20 })),
		).toBe(21);
	});

	it("measures from the window's top, not the content's", () => {
		const win = windowWith({ top: 67, height: 20 });
		const content = document.createElement("div");
		content.className = "classicyWindowContentsModal";
		content.getBoundingClientRect = () => rect(87, 104);
		win.append(content);
		expect(classicyWindowTitleBarDepth(win)).toBe(21);
	});

	it("rounds a fractional bottom to whole pixels", () => {
		expect(
			classicyWindowTitleBarDepth(windowWith({ top: 67, height: 19.6 })),
		).toBe(21);
	});

	it("is 0 with no title bar, or a title bar drawn with no height (a fixed alert's)", () => {
		expect(classicyWindowTitleBarDepth(windowWith())).toBe(0);
		expect(
			classicyWindowTitleBarDepth(windowWith({ top: 66, height: 0 })),
		).toBe(0);
	});

	it("is nothing for a bar down the side", () => {
		const win = windowWith({ top: 66, height: 60, width: 10 });
		expect(classicyWindowTitleBarDepth(win)).toBe(60);
		win.classList.add("classicyWindowUtility", "classicyWindowUtilitySide");
		expect(classicyWindowTitleBarDepth(win)).toBe(0);
	});

	it("reads only the window's own title bar, never a nested window's", () => {
		const win = windowWith();
		const inner = document.createElement("div");
		const nested = document.createElement("div");
		nested.className = "classicyWindowTitleBar";
		nested.getBoundingClientRect = () => rect(120, 20);
		inner.append(nested);
		win.append(inner);
		expect(classicyWindowTitleBarDepth(win)).toBe(0);
	});
});
