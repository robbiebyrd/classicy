import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
	type ClassicyWindowRect,
	computeClassicyWindowResize,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowResize";
import { CLASSICY_WINDOW_RESIZE_FUDGE } from "@/SystemFolder/SystemResources/Window/ClassicyWindowResize.internal";

// Each corner's pointer is that corner of the rect plus (10, 10).
const rect: ClassicyWindowRect = {
	left: 100,
	top: 100,
	right: 300,
	bottom: 250,
};
const chrome: [number, number] = [10, 30];

describe("computeClassicyWindowResize", () => {
	it("bottom-right keeps today's numbers", () =>
		expect(
			computeClassicyWindowResize("bottom-right", rect, [310, 260], chrome),
		).toEqual({ size: [215, 165], position: [100, 100] }));
	it("bottom-left anchors the top-right corner", () =>
		expect(
			computeClassicyWindowResize("bottom-left", rect, [110, 260], chrome),
		).toEqual({ size: [195, 165], position: [95, 100] }));
	it("top-right anchors the bottom-left corner", () =>
		expect(
			computeClassicyWindowResize("top-right", rect, [310, 110], chrome),
		).toEqual({ size: [215, 145], position: [100, 75] }));
	it("top-left anchors the bottom-right corner", () =>
		expect(
			computeClassicyWindowResize("top-left", rect, [110, 110], chrome),
		).toEqual({ size: [195, 145], position: [95, 75] }));
	// Mac OS 8.1's GrowWindow: the outline stops at the window's smallest
	// size however far past its anchored corner the pointer goes. The size
	// was the distance either way, so the window grew again past it; then
	// the fudge alone (5 x 5), which left a System 7 window 7 px high, its
	// title bar a sliver and its grow box above its top (fix round 2,
	// finding 3). Past the anchor it is the smallest size the window can be
	// used at (`classicyWindowSmallestSize`; here 60 x 38).
	const smallest: [number, number] = [60, 38];
	it.each([
		["bottom-right", [40, 30], [100, 100]],
		["bottom-left", [380, 30], [300 - 60 - 10, 100]],
		["top-right", [40, 320], [100, 250 - 38 - 30]],
		["top-left", [380, 320], [300 - 60 - 10, 250 - 38 - 30]],
	] as const)("%s: a pointer past the anchored corner gives the smallest usable size, not a mirrored one", (corner, pointer, position) =>
		expect(
			computeClassicyWindowResize(
				corner,
				rect,
				pointer as unknown as [number, number],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[0, 0],
				[0, 0],
				smallest,
			),
		).toEqual({ size: smallest, position }));
	it.each([
		"bottom-right",
		"bottom-left",
		"top-right",
		"top-left",
	] as const)("%s: the smallest size changes nothing above it", (corner) => {
		const pointer: [number, number] = [
			corner.endsWith("left") ? 110 : 310,
			corner.startsWith("top") ? 110 : 260,
		];
		expect(
			computeClassicyWindowResize(
				corner,
				rect,
				pointer,
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[0, 0],
				[0, 0],
				smallest,
			),
		).toEqual(computeClassicyWindowResize(corner, rect, pointer, chrome));
	});
	// A top grow box taken up past the floor stops the edge at the floor,
	// unless the window would be smaller than it can be used at: the
	// smallest size wins, as the minimum does, and the edge stays past. (A
	// window a drag left with its top under the band, 40 high in content.)
	it("the smallest size beats the floor", () =>
		expect(
			computeClassicyWindowResize(
				"top-right",
				{ left: 100, top: 10, right: 300, bottom: 80 },
				[310, 0],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[0, 0],
				[0, 30],
				smallest,
			),
		).toEqual({ size: [215, 38], position: [100, 80 - 38 - 30] }));
	it("the fudge is 5 until Part G measures it", () =>
		expect(CLASSICY_WINDOW_RESIZE_FUDGE).toBe(5));
	// The fudge is internal: the library barrel exports the function and its
	// types, never the constant, so a measured value can replace it.
	it("keeps the fudge out of the library barrel", () => {
		const barrel = readFileSync("src/index.ts", "utf8");
		expect(barrel).toContain(
			'export * from "./SystemFolder/SystemResources/Window/ClassicyWindowResize";',
		);
		expect(barrel).not.toContain("ClassicyWindowResize.internal");
	});
	it("defaults the fudge to the internal constant", () =>
		expect(
			computeClassicyWindowResize("bottom-right", rect, [310, 260], chrome),
		).toEqual(
			computeClassicyWindowResize(
				"bottom-right",
				rect,
				[310, 260],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
			),
		));

	// F 4.1 review: CSS draws at least the minimum size, so a flipped axis
	// positions from the drawn size; the returned size stays raw.
	it("a flipped axis positions from the minimum size", () =>
		expect(
			computeClassicyWindowResize(
				"bottom-left",
				rect,
				[290, 260],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[150, 0],
			),
		).toEqual({ size: [15, 165], position: [140, 100] }));
	it("a top grip stops at the viewport floor", () =>
		expect(
			computeClassicyWindowResize(
				"top-right",
				rect,
				[310, 20],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[0, 0],
				[0, 30],
			),
		).toEqual({ size: [215, 190], position: [100, 30] }));
	it("a left grip stops at the viewport floor", () =>
		expect(
			computeClassicyWindowResize(
				"bottom-left",
				rect,
				[2, 260],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[0, 0],
				[0, 30],
			),
		).toEqual({ size: [290, 165], position: [0, 100] }));
	// Unreachable from a real press: both limits bind only when a window drawn
	// at least its minimum starts with its edge past the floor (this rect's
	// content is 190 under a 400 minimum), and the release clamp forbids that
	// press rect. Were it reached, the clamp would still move the window onto
	// the floor after the release.
	it("the minimum wins when it and the floor both bind", () =>
		expect(
			computeClassicyWindowResize(
				"bottom-left",
				rect,
				[2, 260],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[400, 0],
				[0, 30],
			),
		).toEqual({ size: [290, 165], position: [-110, 100] }));
	it("bottom-right ignores the minimum and the floor", () =>
		expect(
			computeClassicyWindowResize(
				"bottom-right",
				rect,
				[50, 20],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[300, 0],
				[0, 30],
			),
			// The pointer is past the anchored top-left corner on both axes:
			// the fudge alone with no smallest size given (it was the mirrored
			// distance, 55 x 85, before; the window passes its smallest).
		).toEqual({ size: [5, 5], position: [100, 100] }));
});
