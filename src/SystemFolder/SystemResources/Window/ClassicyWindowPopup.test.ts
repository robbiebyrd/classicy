// The decisions of a pop-up window's move, by the numbers measured in Mac OS
// 8.5's Finder on a 640 x 480 screen (the `platinum-85-popup-drag-*` captures
// in Platinum's resources).
import { describe, expect, it } from "vitest";
import {
	type ClassicyPopupMove,
	type ClassicyPopupPress,
	classicyPopupHeldLeft,
	classicyPopupInDockBand,
	classicyPopupMove,
	classicyPopupRelease,
	classicyPopupTabTop,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal";

type Point = [number, number];

const bounds = { left: 4, top: 24, right: 636, bottom: 476 };
const closed: ClassicyPopupPress = {
	closed: true,
	point: [330, 470],
	tabTop: 461,
	closedTabTop: 461,
	fullTabTop: 236,
	canFree: true,
};
const open: ClassicyPopupPress = {
	...closed,
	closed: false,
	point: [390, 246],
	tabTop: 236,
};
const NONE: ClassicyPopupMove = { axis: null, free: false };
const SLIDE: ClassicyPopupMove = { axis: "slide", free: false };
const LIFT: ClassicyPopupMove = { axis: "lift", free: false };
const FREE: ClassicyPopupMove = { axis: "lift", free: true };

describe("classicyPopupMove", () => {
	const axisAt = (press: ClassicyPopupPress, pointer: Point) =>
		classicyPopupMove(press, NONE, pointer).axis;
	const freeAt = (press: ClassicyPopupPress, pointer: Point) =>
		classicyPopupMove(press, NONE, pointer).free;

	it("takes an axis only past its tolerance", () => {
		expect(axisAt(closed, [336, 470])).toBeNull();
		expect(axisAt(closed, [324, 470])).toBeNull();
		expect(axisAt(closed, [330, 465])).toBeNull();
		expect(axisAt(closed, [330, 475])).toBeNull();
		expect(axisAt(closed, [337, 470])).toBe("slide");
		expect(axisAt(closed, [323, 470])).toBe("slide");
		expect(axisAt(closed, [330, 464])).toBe("lift");
		expect(axisAt(closed, [330, 476])).toBe("lift");
		// Both tolerances at once.
		expect(axisAt(closed, [342, 460])).toBe("lift");
	});

	it("keeps the axis it took", () => {
		expect(classicyPopupMove(closed, SLIDE, [340, 40])).toEqual(SLIDE);
		expect(classicyPopupMove(closed, LIFT, [400, 460])).toEqual(LIFT);
	});

	it("has no tolerance on an open tab", () => {
		expect(axisAt(open, [390, 246])).toBeNull();
		expect(axisAt(open, [391, 246])).toBe("lift");
		expect(axisAt(open, [390, 247])).toBe("lift");
		expect(axisAt(open, [390, 245])).toBe("lift");
	});

	it("comes free at its full height", () => {
		expect(freeAt(closed, [330, 246])).toBe(false);
		expect(freeAt(closed, [330, 245])).toBe(true);
		expect(freeAt(open, [390, 246])).toBe(false);
		expect(freeAt(open, [390, 247])).toBe(false);
		expect(freeAt(open, [390, 245])).toBe(true);
		// Pressed while it is docked at a smaller height.
		const lowered: ClassicyPopupPress = {
			...open,
			point: [390, 300],
			tabTop: 290,
		};
		expect(freeAt(lowered, [390, 247])).toBe(false);
		expect(freeAt(lowered, [390, 246])).toBe(true);
	});

	it("stays free on the way back", () => {
		expect(classicyPopupMove(open, FREE, [390, 465])).toEqual(FREE);
	});

	it("never comes free without its app", () => {
		const refused: ClassicyPopupPress = { ...closed, canFree: false };
		expect(freeAt(refused, [330, 100])).toBe(false);
		expect(classicyPopupTabTop(refused, [330, 100])).toBe(236);
	});
});

describe("classicyPopupInDockBand", () => {
	it("has the band 20 pixels high", () => {
		const inBand = (pointer: Point) => classicyPopupInDockBand(pointer, bounds);
		expect(inBand([300, 459])).toBe(false);
		expect(inBand([3, 470])).toBe(false);
		expect(inBand([636, 470])).toBe(false);
		expect(inBand([300, 460])).toBe(true);
		expect(inBand([300, 478])).toBe(true);
		expect(inBand([300, 900])).toBe(true);
	});
});

describe("classicyPopupRelease", () => {
	const release = (
		press: ClassicyPopupPress,
		move: ClassicyPopupMove,
		pointer: Point,
	) => classicyPopupRelease(press, move, pointer, bounds);

	it("says what a release does", () => {
		expect(release(closed, NONE, [330, 470])).toEqual({ to: "toggle" });
		expect(release(closed, SLIDE, [330, 470])).toEqual({ to: "toggle" });
		expect(release(closed, SLIDE, [400, 470])).toEqual({ to: "slide" });
		expect(release(open, LIFT, [390, 470])).toEqual({
			to: "open",
			tabTop: 460,
		});
		expect(release(open, LIFT, [390, 471])).toEqual({ to: "closed" });
		expect(release(open, LIFT, [460, 246])).toEqual({ to: "toggle" });
		expect(release(open, FREE, [390, 459])).toEqual({ to: "window" });
		expect(release(open, FREE, [390, 460])).toEqual({
			to: "open",
			tabTop: 450,
		});
		// A closed tab lifted and brought back.
		expect(release(closed, LIFT, [330, 470])).toEqual({ to: "closed" });
	});

	it.each<[string, ClassicyPopupPress, ClassicyPopupMove]>([
		["a slide", closed, SLIDE],
		["a lift", open, LIFT],
		["a free window", open, FREE],
	])("counts a release outside the bounds as a click (%s)", (_, press, move) => {
		for (const pointer of [
			[636, 300],
			[3, 300],
			[300, 23],
		] satisfies Point[])
			expect(release(press, move, pointer)).toEqual({ to: "toggle" });
	});

	it("holds the pointer at the foot of the desktop", () => {
		const lowered: ClassicyPopupPress = { ...open, point: [390, 266] };
		expect(release(open, LIFT, [390, 900])).toEqual(
			release(open, LIFT, [390, 475]),
		);
		// By a grab 30 below the tab's top, 475 leaves the window open.
		expect(release(lowered, LIFT, [390, 475])).toEqual({
			to: "open",
			tabTop: 445,
		});
		expect(release(lowered, LIFT, [390, 900])).toEqual({
			to: "open",
			tabTop: 445,
		});
	});

	// The last rows of a closed tab are under the hold: a press there is not
	// itself a movement up.
	it("does not count a press at the foot as a lift", () => {
		const low: ClassicyPopupPress = { ...closed, point: [330, 478] };
		expect(release(low, LIFT, [360, 478])).toEqual({ to: "closed" });
		expect(release(low, SLIDE, [330, 478])).toEqual({ to: "toggle" });
	});
});

describe("classicyPopupHeldLeft", () => {
	it("holds the tab on the desktop", () => {
		expect(classicyPopupHeldLeft(-60, 118, bounds)).toBe(-2);
		expect(classicyPopupHeldLeft(558, 118, bounds)).toBe(518);
		expect(classicyPopupHeldLeft(515, 118, bounds)).toBe(515);
	});
});
