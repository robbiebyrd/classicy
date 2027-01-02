import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
	type ClassicyWindowRect,
	type ClassicyWindowSizingEdges,
	computeClassicyWindowEdgeResize,
	computeClassicyWindowGrabOffset,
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

// The limit (the desktop's right and bottom less the shadow and the cap
// margin) stops a resize there, but never shrinks a window below the size it
// had at the press: one whose frame already ends past the limit (a drag left
// it there) keeps its size under a pointer that grows it.
describe("computeClassicyWindowResize's limit", () => {
	// The rect's content is 190 x 120 (200 x 150 less the chrome).
	const limited = (pointer: [number, number], limit: [number, number]) =>
		computeClassicyWindowResize(
			"bottom-right",
			rect,
			pointer,
			chrome,
			CLASSICY_WINDOW_RESIZE_FUDGE,
			[0, 0],
			[0, 0],
			[0, 0],
			limit,
		);

	it("stops the size where the frame reaches the limit", () =>
		expect(limited([400, 400], [350, 300]).size).toEqual([240, 170]));

	it("keeps the press's size under a pointer growing a window past the limit", () => {
		// The frame already ends at 300 x 250, past a 280 x 240 limit; the
		// pointer moves 1, 2 and 4 px outward from the grow box.
		for (const d of [1, 2, 4]) {
			expect(limited([300 - 5 + d, 250 - 5 + d], [280, 240]).size).toEqual([
				190, 120,
			]);
		}
	});

	it("still shrinks such a window under a pointer that shrinks it", () =>
		expect(limited([250, 200], [280, 240]).size).toEqual([155, 105]));
});

// Plan 0020-w98 §2 "Sizing": the largest right/bottom a moving far edge may
// reach, measured as the release clamp measures (left or top plus the
// content size). ClassicyWindow passes the taskbar's top while one is
// mounted, so a grow-box drag into the taskbar stops at its top.
describe("computeClassicyWindowResize's ceiling", () => {
	const corners = [
		"bottom-right",
		"bottom-left",
		"top-right",
		"top-left",
	] as const;

	// Every case above passes no ceiling; the default sets no limit, so it
	// gives the same numbers as one that is not passed.
	it.each(corners)("an unlimited ceiling changes nothing (%s)", (corner) => {
		for (const pointer of [
			[310, 260],
			[110, 110],
			[2, 900],
			[5000, 5000],
		] as [number, number][]) {
			expect(
				computeClassicyWindowResize(
					corner,
					rect,
					pointer,
					chrome,
					CLASSICY_WINDOW_RESIZE_FUDGE,
					[0, 0],
					[0, 30],
					[0, 0],
					[Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY],
					[Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY],
				),
			).toEqual(
				computeClassicyWindowResize(
					corner,
					rect,
					pointer,
					chrome,
					CLASSICY_WINDOW_RESIZE_FUDGE,
					[0, 0],
					[0, 30],
				),
			);
		}
	});

	it("stops the bottom edge at the ceiling", () =>
		// A drag to y 900 into a 28 px taskbar at the bottom of 768: the top
		// (100) plus the size reaches 740, the taskbar's top, and no further.
		expect(
			computeClassicyWindowResize(
				"bottom-right",
				rect,
				[310, 900],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[0, 0],
				[0, 0],
				[0, 0],
				[Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY],
				[Number.POSITIVE_INFINITY, 740],
			),
		).toEqual({ size: [215, 640], position: [100, 100] }));

	it("stops the right edge at the ceiling", () =>
		expect(
			computeClassicyWindowResize(
				"bottom-right",
				rect,
				[900, 260],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[0, 0],
				[0, 0],
				[0, 0],
				[Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY],
				[600, Number.POSITIVE_INFINITY],
			),
		).toEqual({ size: [500, 165], position: [100, 100] }));

	it("leaves a drag that stays inside it alone", () =>
		expect(
			computeClassicyWindowResize(
				"bottom-right",
				rect,
				[310, 260],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[0, 0],
				[0, 0],
				[0, 0],
				[Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY],
				[Number.POSITIVE_INFINITY, 740],
			),
		).toEqual({ size: [215, 165], position: [100, 100] }));

	it("stops only the far edge an axis moves (bottom-left)", () =>
		// The bottom edge moves and stops at 740; across, the left edge
		// moves, so the right edge's ceiling of 200 does not apply.
		expect(
			computeClassicyWindowResize(
				"bottom-left",
				rect,
				[110, 900],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[0, 0],
				[0, 0],
				[0, 0],
				[Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY],
				[200, 740],
			),
		).toEqual({ size: [195, 640], position: [95, 100] }));

	it("a top grip ignores the ceiling (the bottom edge is the anchor)", () =>
		expect(
			computeClassicyWindowResize(
				"top-left",
				rect,
				[110, 110],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[0, 0],
				[0, 0],
				[0, 0],
				[Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY],
				[0, 0],
			),
		).toEqual({ size: [195, 145], position: [95, 75] }));

	it("never gives a negative size for a press already past the ceiling", () =>
		expect(
			computeClassicyWindowResize(
				"bottom-right",
				rect,
				[310, 900],
				chrome,
				CLASSICY_WINDOW_RESIZE_FUDGE,
				[0, 0],
				[0, 0],
				[0, 0],
				[Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY],
				[Number.POSITIVE_INFINITY, 80],
			),
		).toEqual({ size: [215, 0], position: [100, 100] }));
});

// A window with a thick frame, whose content is 300 x 200 (the rect less the
// chrome): the case one inset for both axes gets wrong.
const thickRect: ClassicyWindowRect = {
	left: 100,
	top: 100,
	right: 408,
	bottom: 345,
};
const thickChrome: [number, number] = [8, 45];

describe("computeClassicyWindowResize's inset", () => {
	it("takes one inset per axis", () =>
		expect(
			computeClassicyWindowResize(
				"bottom-right",
				thickRect,
				[445, 361],
				thickChrome,
				[0, 8],
			).size,
		).toEqual([345, 269]));

	it("reads one number as the inset of both axes", () =>
		expect(
			computeClassicyWindowResize(
				"bottom-right",
				thickRect,
				[445, 361],
				thickChrome,
				5,
			),
		).toEqual(
			computeClassicyWindowResize(
				"bottom-right",
				thickRect,
				[445, 361],
				thickChrome,
				[5, 5],
			),
		));
});

describe("computeClassicyWindowGrabOffset", () => {
	const size: [number, number] = [300, 200];

	// The pointer is 6 px inside the corner that moves.
	it.each<
		[
			"bottom-right" | "bottom-left" | "top-right" | "top-left",
			[number, number],
		]
	>([
		["bottom-right", [402, 339]],
		["bottom-left", [106, 339]],
		["top-right", [402, 106]],
		["top-left", [106, 106]],
	])("%s: a grab that has not moved keeps the window's size and place", (corner, pointer) =>
		expect(
			computeClassicyWindowResize(
				corner,
				thickRect,
				pointer,
				thickChrome,
				computeClassicyWindowGrabOffset(corner, thickRect, pointer, size),
			),
		).toEqual({ size: [300, 200], position: [100, 100] }));

	it("returns a negative offset when the pointer is past the content", () =>
		expect(
			computeClassicyWindowGrabOffset(
				"bottom-right",
				thickRect,
				[402, 339],
				size,
			),
		).toEqual([-2, -39]));

	it("follows the pointer by its travel", () =>
		expect(
			computeClassicyWindowResize(
				"bottom-right",
				thickRect,
				[447, 370],
				thickChrome,
				computeClassicyWindowGrabOffset(
					"bottom-right",
					thickRect,
					[402, 339],
					size,
				),
			).size,
		).toEqual([345, 231]));

	it("counts a pointer past the anchored corner as on it", () =>
		expect(
			computeClassicyWindowGrabOffset(
				"bottom-right",
				thickRect,
				[90, 90],
				size,
			),
		).toEqual([300, 200]));
});

// Plan 0020-w98 §5 "Frame-edge sizing" (`layout.window.frameEdges:
// "resize"`; WIG Ch.6 "Sizing Borders", p.83): the named edges move by the
// pointer's travel since the press, the others stay. The same rect as above:
// its content is 190 x 120 (the rect less the chrome).
describe("computeClassicyWindowEdgeResize", () => {
	const INF = Number.POSITIVE_INFINITY;
	const edge = (
		edges: ClassicyWindowSizingEdges,
		from: [number, number],
		to: [number, number],
		minimum?: [number, number],
		floor?: [number, number],
		ceiling?: [number, number],
		maximum?: [number, number],
	) =>
		computeClassicyWindowEdgeResize(
			edges,
			rect,
			from,
			to,
			chrome,
			minimum,
			floor,
			ceiling,
			maximum,
		);

	// Each edge alone: the opposite edge and the other axis stay put, and a
	// left or top edge follows the pointer exactly (pressed on the frame's
	// outer pixel, the window's outer left or top lands under it).
	it.each<
		[
			ClassicyWindowSizingEdges,
			[number, number],
			[number, number],
			{ size: [number, number]; position: [number, number] },
		]
	>([
		[
			"right",
			[300, 175],
			[340, 200],
			{ size: [230, 120], position: [100, 100] },
		],
		["left", [100, 175], [60, 150], { size: [230, 120], position: [60, 100] }],
		[
			"bottom",
			[200, 250],
			[230, 300],
			{ size: [190, 170], position: [100, 100] },
		],
		["top", [200, 100], [170, 70], { size: [190, 150], position: [100, 70] }],
	])("the %s edge moves alone", (edges, from, to, expected) =>
		expect(edge(edges, from, to)).toEqual(expected));

	// Each corner moves both of its edges; the opposite corner stays.
	it.each<
		[
			ClassicyWindowSizingEdges,
			[number, number],
			[number, number],
			{ size: [number, number]; position: [number, number] },
		]
	>([
		[
			"top-left",
			[100, 100],
			[80, 90],
			{ size: [210, 130], position: [80, 90] },
		],
		[
			"top-right",
			[300, 100],
			[320, 90],
			{ size: [210, 130], position: [100, 90] },
		],
		[
			"bottom-left",
			[100, 250],
			[80, 260],
			{ size: [210, 130], position: [80, 100] },
		],
		[
			"bottom-right",
			[300, 250],
			[320, 260],
			{ size: [210, 130], position: [100, 100] },
		],
	])("the %s corner moves both its edges", (edges, from, to, expected) =>
		expect(edge(edges, from, to)).toEqual(expected));

	it("a press that never moves keeps the rect", () => {
		for (const edges of [
			"top",
			"right",
			"bottom",
			"left",
			"top-left",
			"top-right",
			"bottom-left",
			"bottom-right",
		] as const)
			expect(edge(edges, [150, 150], [150, 150])).toEqual({
				size: [190, 120],
				position: [100, 100],
			});
	});

	it("moves by whole pixels", () => {
		expect(edge("right", [300, 175], [310.4, 175]).size).toEqual([200, 120]);
		expect(edge("left", [100, 175], [89.4, 175])).toEqual({
			size: [201, 120],
			position: [89, 100],
		});
	});

	describe("the minimum", () => {
		it("stops a left edge where the content reaches it, the right edge kept", () =>
			expect(edge("left", [100, 175], [200, 175], [150, 0])).toEqual({
				size: [150, 120],
				position: [140, 100],
			}));
		it("stops a right edge", () =>
			expect(edge("right", [300, 175], [150, 175], [150, 0])).toEqual({
				size: [150, 120],
				position: [100, 100],
			}));
		it("stops a top edge, the bottom edge kept", () =>
			expect(edge("top", [200, 100], [200, 200], [0, 100])).toEqual({
				size: [190, 100],
				position: [100, 120],
			}));
		it("stops a bottom edge", () =>
			expect(edge("bottom", [200, 250], [200, 120], [0, 100])).toEqual({
				size: [190, 100],
				position: [100, 100],
			}));
		it("never gives a negative size with no minimum", () => {
			expect(edge("right", [300, 175], [0, 175])).toEqual({
				size: [0, 120],
				position: [100, 100],
			});
			expect(edge("top", [200, 100], [200, 600])).toEqual({
				size: [190, 0],
				position: [100, 220],
			});
		});
	});

	describe("the floor", () => {
		it("stops a top edge at the menu bar's underside", () =>
			expect(edge("top", [200, 100], [200, 10], [0, 0], [0, 30])).toEqual({
				size: [190, 190],
				position: [100, 30],
			}));
		it("stops a left edge at the screen's left", () =>
			expect(edge("left", [100, 175], [-50, 175], [0, 0], [0, 30])).toEqual({
				size: [290, 120],
				position: [0, 100],
			}));
		it("leaves a right or bottom edge alone", () =>
			expect(
				edge("bottom-right", [300, 250], [320, 260], [0, 0], [500, 500]),
			).toEqual({ size: [210, 130], position: [100, 100] }));
		// Reached only by a window stored below its minimum: the release
		// clamp keeps every stored rect above the floor.
		it("gives way to the minimum", () =>
			expect(edge("left", [100, 175], [2, 175], [400, 0], [0, 30])).toEqual({
				size: [400, 120],
				position: [-110, 100],
			}));
	});

	// Measured as the release clamp measures (the left or top plus the
	// content size), so the clamp never moves the window after the release.
	describe("the ceiling", () => {
		it("stops a bottom edge at the taskbar's top", () =>
			expect(
				edge("bottom", [200, 250], [200, 900], [0, 0], [0, 0], [INF, 740]),
			).toEqual({ size: [190, 640], position: [100, 100] }));
		it("stops a right edge at the work area's right", () =>
			expect(
				edge("right", [300, 175], [900, 175], [0, 0], [0, 0], [600, INF]),
			).toEqual({ size: [500, 120], position: [100, 100] }));
		it("leaves a left or top edge alone", () =>
			expect(
				edge("top-left", [100, 100], [80, 90], [0, 0], [0, 0], [0, 0]),
			).toEqual({ size: [210, 130], position: [80, 90] }));
		it("never gives a negative size for a press already past it", () =>
			expect(
				edge("bottom", [200, 250], [200, 900], [0, 0], [0, 0], [INF, 80]),
			).toEqual({ size: [190, 0], position: [100, 100] }));
		it("gives way to the minimum", () =>
			expect(
				edge("right", [300, 175], [900, 175], [150, 0], [0, 0], [200, INF]),
			).toEqual({ size: [150, 120], position: [100, 100] }));
		it("an unlimited ceiling changes nothing", () =>
			expect(
				edge(
					"bottom-right",
					[300, 250],
					[5000, 5000],
					[0, 0],
					[0, 0],
					[INF, INF],
				),
			).toEqual(edge("bottom-right", [300, 250], [5000, 5000])));
	});

	// The content size CSS draws at most: past it the drawn window would stop
	// and a fixed edge move, so the moving edge stops instead.
	describe("the maximum", () => {
		it("stops a bottom edge", () =>
			expect(
				edge(
					"bottom",
					[200, 250],
					[200, 400],
					[0, 0],
					[0, 0],
					[INF, INF],
					[INF, 200],
				),
			).toEqual({ size: [190, 200], position: [100, 100] }));
		it("stops a top edge with the bottom edge kept", () =>
			expect(
				edge(
					"top",
					[200, 100],
					[200, 0],
					[0, 0],
					[0, 0],
					[INF, INF],
					[INF, 200],
				),
			).toEqual({ size: [190, 200], position: [100, 20] }));
		it("gives way to the minimum, as CSS's min-height beats max-height", () =>
			expect(
				edge(
					"bottom",
					[200, 250],
					[200, 400],
					[0, 300],
					[0, 0],
					[INF, INF],
					[INF, 200],
				),
			).toEqual({ size: [190, 300], position: [100, 100] }));
	});

	it("never reads a negative start size off a rect smaller than its chrome", () =>
		expect(
			computeClassicyWindowEdgeResize(
				"right",
				{ left: 0, top: 0, right: 5, bottom: 5 },
				[5, 2],
				[25, 2],
				[10, 30],
			),
		).toEqual({ size: [20, 0], position: [0, 0] }));
});
