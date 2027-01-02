import { readFileSync } from "node:fs";
import { composeWindowChrome } from "@khawkins98/scriptoscope";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
	createImage,
	crop,
	differingPixels,
	equalImages,
	type Image,
	paste,
	type Rect,
} from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { FRAME_SIZES, type FrameSamples, sampleWindow } from "../sample.ts";
import {
	withAddedWindowType,
	withBoxPieces,
	withRolledUpPicture,
	withSideBoxPieces,
	withTallSides,
	withTallSidesUntitled,
	withWindowType,
} from "../testing/sources.ts";
import {
	type SyntheticCell,
	type SyntheticSpec,
	syntheticSamples,
} from "../testing/syntheticFrame.ts";
import { drawFrameState } from "./drawFrame.ts";
import {
	asPageDraws,
	classifyCells,
	type FillMode,
	type FrameState,
	fillLengths,
	fillMode,
	fitFrameState,
	fitWindow,
	orList,
	roomBefore,
	type Side,
	tiledFill,
} from "./frame.ts";

// The real compositor, wrapped so that a test can change what it returns.
vi.mock("@khawkins98/scriptoscope", async (importOriginal) => {
	const original =
		await importOriginal<typeof import("@khawkins98/scriptoscope")>();
	return {
		...original,
		composeWindowChrome: vi.fn(original.composeWindowChrome),
	};
});

let source: SchemeSource;
beforeAll(async () => {
	source = await readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
});

type WindowType = SchemeSource["loaded"]["manifest"]["windowTypes"][string];

/** The scheme with the record of one of its windows changed. */
function withWindow(
	typeName: string,
	change: (type: WindowType) => Partial<WindowType>,
): SchemeSource {
	const { loaded } = source;
	const { manifest } = loaded;
	const type = manifest.windowTypes[typeName];
	const windowTypes = {
		...manifest.windowTypes,
		[typeName]: { ...type, ...change(type) },
	};
	return {
		...source,
		loaded: { ...loaded, manifest: { ...manifest, windowTypes } },
	};
}

/** The scheme with a window's art for one state left out. */
const withoutArt = (typeName: string, state: "active" | "inactive") =>
	withWindow(typeName, ({ chrome }) => ({
		chrome: { ...chrome, [state]: undefined },
	}));

const EXACT = {
	status: "exact",
	differingPixels: 0,
	checkedSizes: ["405x300", "521x375", "200x120", "640x333"],
};
/**
 * One that is exact but for a title as wide as its bar: Scriptoscope centers it
 * by half pixels first, and cuts a pixel off it.
 */
const EXACT_BUT_FULL = {
	...EXACT,
	status: "approximate",
	differingPixels: expect.any(Number),
	reason: "a title that fills its bar is cut elsewhere",
};
/** A check that says something no count of pixels does. */
const note = (reason: string) => ({
	status: "approximate",
	differingPixels: 0,
	checkedSizes: [],
	reason,
});

/** A share of the free space that breaks the equal-share rule. */
const twoThirds: SyntheticSpec["share"] = (free, count) => {
	const first = count === 2 ? Math.floor((free * 2) / 3) : free;
	return [first, free - first].slice(0, count);
};

/** A side's lengths: its two ends, its fills and what is between them. */
const shapeOf = (side: Side | null) =>
	side && {
		lead: side.lead?.length ?? 0,
		trail: side.trail?.length ?? 0,
		fills: side.fills.map(({ mode, period }) => [mode, period]),
		between: side.between.length,
	};

const cell = (
	kind: SyntheticCell["kind"],
	length: number,
	mode?: FillMode,
): SyntheticCell => ({
	kind,
	length,
	pixels: length === 1 ? "solid" : "ramp",
	mode,
});

/** The insets of the example scheme `1138`'s window with its bar at the side. */
const SIDE_INSETS = { top: 5, right: 5, bottom: 5, left: 13 };
/** The left side of such a window: a box near its top and one near its bottom. */
const SIDE_BAR: SyntheticSpec = {
	left: [
		cell("lead", 10),
		cell("grow", 1),
		cell("float", 10),
		cell("grow", 1),
		cell("trail", 12),
	],
	widgets: [
		{ role: "close", from: "top", at: 6, size: 8 },
		{ role: "collapse", from: "bottom", at: 7, size: 8 },
	],
};

/** A title bar with a cap on each side of its title. */
const CAPPED: SyntheticCell[] = [
	cell("lead", 10),
	cell("grow", 4),
	cell("float", 3),
	cell("plate", 1),
	cell("float", 5),
	cell("grow", 7),
	cell("trail", 12),
];

const pixel = (image: Image, x: number, y: number) => [
	...image.data.slice((y * image.width + x) * 4, (y * image.width + x + 1) * 4),
];

/** The kinds of a side's pieces, in order. */
const kindsOf = (samples: FrameSamples, edge: "top" | "bottom" | "left") => {
	const vertical = edge === "left";
	return classifyCells(
		samples.cells.filter((each) => each.edge === edge),
		vertical ? "y" : "x",
		vertical ? samples.a.fullHeight : samples.a.fullWidth,
		vertical ? samples.b.fullHeight : samples.b.fullWidth,
	).map(({ kind, start, length }) => [kind, start, length]);
};

/** The fill of a bottom side that is one `grow`, and the frame's samples. */
const bottomFill = (mode: FillMode, length: number) => {
	const samples = syntheticSamples({
		bottom: [cell("lead", 6), cell("grow", length, mode), cell("trail", 9)],
	});
	const side = fitFrameState(samples).bottom;
	expect(side?.approximate).toBeUndefined();
	expect(side?.fills).toHaveLength(1);
	// The runs are cut from the composition.
	const inA = (x: number, w: number) =>
		crop(samples.a.image, { x, y: 220, w, h: 8 });
	expect(equalImages(side?.lead?.image as Image, inA(0, 6))).toBe(true);
	expect(equalImages(side?.trail?.image as Image, inA(302, 9))).toBe(true);
	return { samples, fill: side?.fills[0] };
};

describe("syntheticSamples", () => {
	it("draws what its spec says", () => {
		const samples = syntheticSamples({
			top: [
				cell("lead", 10),
				cell("grow", 4, "tile"),
				cell("plate", 1),
				cell("grow", 4, "tile"),
				cell("trail", 12),
			],
		});
		const { a, b, wide, odd, template, cells } = samples;
		expect([a.fullWidth, a.fullHeight]).toEqual([311, 228]);
		expect([b.fullWidth, b.fullHeight]).toEqual([531, 368]);
		// The lead's first pixel and the trail's last.
		expect(pixel(a.image, 0, 0)).toEqual(pixel(template, 0, 0));
		expect(pixel(a.image, 0, 0)).toEqual([250, 10, 0, 255]);
		expect(pixel(a.image, a.fullWidth - 1, 0)).toEqual(
			pixel(template, template.width - 1, 0),
		);
		expect(pixel(a.image, a.fullWidth - 1, 0)).toEqual([30, 100, 55, 255]);
		// 311 - 10 - 60 - 12 is 229 free pixels. The content is 300 wide, an even
		// number: 115 before the title.
		expect(cells.map((each) => [each.a.x, each.a.w])).toEqual([
			[0, 10],
			[10, 115],
			[125, 60],
			[185, 114],
			[299, 12],
		]);
		expect(cells[2].wide).toEqual({ x: 110, y: 0, w: 90, h: 20 });
		expect(cells[2].odd).toEqual({ x: 125, y: 0, w: 60, h: 20 });
		expect(wide.titleRect.w).toBe(90);
		expect(odd.fullWidth).toBe(312);
		// The content is clear.
		expect(pixel(a.image, 100, 100)).toEqual([0, 0, 0, 0]);
	});
});

describe("classifyCells", () => {
	it("classifies a cell that stays at the start as lead and one that stays at the end as trail", () => {
		const samples = syntheticSamples({
			bottom: [cell("lead", 6), cell("grow", 1), cell("trail", 9)],
			left: [cell("lead", 4), cell("grow", 1), cell("trail", 7)],
		});
		expect(kindsOf(samples, "bottom")).toEqual([
			["lead", 0, 6],
			["grow", 6, 296],
			["trail", 302, 9],
		]);
		// A left side starts under the title bar and ends over the bottom side.
		expect(kindsOf(samples, "left")).toEqual([
			["lead", 20, 4],
			["grow", 24, 189],
			["trail", 213, 7],
		]);
	});

	it("classifies a cell whose length follows the window as grow and one whose length follows the title as plate", () => {
		const samples = syntheticSamples({
			top: [cell("grow", 1), cell("plate", 1), cell("grow", 1)],
		});
		expect(kindsOf(samples, "top")).toEqual([
			["grow", 0, 126],
			["plate", 126, 60],
			["grow", 186, 125],
		]);
	});

	it("classifies a fixed cell beside the plate as float", () => {
		expect(kindsOf(syntheticSamples({ top: CAPPED }), "top")).toEqual([
			["lead", 0, 10],
			["grow", 10, 111],
			["float", 121, 3],
			["plate", 124, 60],
			["float", 184, 5],
			["grow", 189, 110],
			["trail", 299, 12],
		]);
	});

	it("classifies a cap that only a wider title moves as float", () => {
		const atStart = syntheticSamples({
			top: [
				cell("lead", 10),
				cell("plate", 1),
				cell("float", 5),
				cell("grow", 1),
			],
		});
		expect(kindsOf(atStart, "top").map(([kind]) => kind)).toEqual([
			"lead",
			"plate",
			"float",
			"grow",
		]);
		const atEnd = syntheticSamples({
			top: [
				cell("grow", 1),
				cell("float", 5),
				cell("plate", 1),
				cell("trail", 10),
			],
		});
		expect(kindsOf(atEnd, "top").map(([kind]) => kind)).toEqual([
			"grow",
			"float",
			"plate",
			"trail",
		]);
	});

	it("drops a cell with no length", () => {
		const samples = syntheticSamples({
			bottom: [cell("lead", 6), cell("lead", 0), cell("grow", 1)],
		});
		expect(kindsOf(samples, "bottom")).toEqual([
			["lead", 0, 6],
			["grow", 6, 305],
		]);
	});
});

describe("fillMode", () => {
	it("reads a one-pixel grower as solid", () => {
		const { samples, fill } = bottomFill("solid", 1);
		expect(fill).toMatchObject({ mode: "solid", period: 1 });
		expect([fill?.image.width, fill?.image.height]).toEqual([1, 8]);
		expect(pixel(fill?.image as Image, 0, 0)).toEqual(
			pixel(samples.a.image, 6, 220),
		);
	});

	// The fill is 296 pixels long, so 7 leaves 2 over.
	it("reads a grower tiled from its start as tile", () => {
		const { samples, fill } = bottomFill("tile", 7);
		expect(fill).toMatchObject({ mode: "tile", period: 7 });
		expect(
			equalImages(
				fill?.image as Image,
				crop(samples.a.image, { x: 6, y: 220, w: 7, h: 8 }),
			),
		).toBe(true);
	});

	it("reads a grower whose last tile is whole as tile-end", () => {
		const { samples, fill } = bottomFill("tile-end", 7);
		expect(fill).toMatchObject({ mode: "tile-end", period: 7 });
		expect(
			equalImages(
				fill?.image as Image,
				crop(samples.a.image, { x: 295, y: 220, w: 7, h: 8 }),
			),
		).toBe(true);
	});

	it("reads a grower sampled by floor(x * period / length) as stretch", () => {
		const { fill } = bottomFill("stretch", 7);
		expect(fill).toMatchObject({ mode: "stretch", period: 7 });
	});

	it("reads a grower down a side", () => {
		const samples = syntheticSamples({
			left: [cell("lead", 5), cell("grow", 7, "tile-end")],
			right: [cell("grow", 7, "stretch"), cell("trail", 5)],
		});
		const { left, right } = fitFrameState(samples);
		expect(left?.fills[0]).toMatchObject({ mode: "tile-end", period: 7 });
		expect(right?.fills[0]).toMatchObject({ mode: "stretch", period: 7 });
		expect(left?.lead?.length).toBe(5);
		expect(left?.trail).toBeNull();
		expect(right?.lead).toBeNull();
		expect(right?.trail?.length).toBe(5);
		const inA = (x: number, y: number, w: number) =>
			crop(samples.a.image, { x, y, w, h: 5 });
		expect(equalImages(left?.lead?.image as Image, inA(0, 20, 5))).toBe(true);
		expect(equalImages(right?.trail?.image as Image, inA(305, 215, 6))).toBe(
			true,
		);
	});

	it.each([
		[7, "tile"],
		[1, "solid"],
	])("returns null for a cell %i long that no way of filling draws", (length, mode) => {
		const samples = syntheticSamples({ bottom: [cell("grow", length)] });
		const [bottom] = samples.cells;
		expect(fillMode(samples.a.image, samples.template, bottom, "x")).toBe(mode);
		samples.a.image.data[(220 * samples.a.fullWidth + 100) * 4] ^= 1;
		expect(fillMode(samples.a.image, samples.template, bottom, "x")).toBeNull();
	});

	it("tells tiles apart that one sample shows as whole tiles", () => {
		// 296 is 37 whole tiles of 8 in `a`, where both ways draw the same.
		const samples = syntheticSamples({
			bottom: [cell("lead", 6), cell("grow", 8, "tile-end"), cell("trail", 9)],
		});
		expect(
			fillMode(samples.a.image, samples.template, samples.cells[1], "x"),
		).toBe("tile");
		expect(fitFrameState(samples).bottom?.fills[0].mode).toBe("tile-end");
	});
});

describe("fillLengths", () => {
	it("shares the free space equally and gives the remainder to the last fills", () => {
		expect(fillLengths(10, 3)).toEqual([3, 3, 4]);
		expect(fillLengths(11, 3)).toEqual([3, 4, 4]);
		expect(fillLengths(9, 3)).toEqual([3, 3, 3]);
		expect(fillLengths(0, 2)).toEqual([0, 0]);
	});
});

describe("fitFrameState", () => {
	it("fits a title bar with a title, its caps and a fill on each side", () => {
		const samples = syntheticSamples({ top: CAPPED });
		const { insets, barHeight, titleRect, top, bottom, left, right } =
			fitFrameState(samples);
		expect(insets).toEqual({ top: 20, right: 6, bottom: 8, left: 5 });
		expect(barHeight).toBe(20);
		expect(titleRect).toEqual({ x: 124, y: 3, w: 60, h: 14 });
		expect(top.approximate).toBeUndefined();
		expect(top.lead?.length).toBe(10);
		expect(top.trail?.length).toBe(12);
		expect(
			equalImages(
				top.trail?.image as Image,
				crop(samples.a.image, { x: 299, y: 0, w: 12, h: 20 }),
			),
		).toBe(true);
		expect(top.before).toMatchObject({ lead: null, trail: null, between: [] });
		expect(top.before?.fills).toMatchObject([{ mode: "tile", period: 4 }]);
		expect(top.after?.fills).toMatchObject([{ mode: "tile", period: 7 }]);
		expect(top.title).toMatchObject({
			anchor: "center",
			plate: { mode: "solid", period: 1 },
		});
		expect(top.title?.capBefore?.length).toBe(3);
		expect(top.title?.capAfter?.length).toBe(5);
		expect(
			equalImages(
				top.title?.capAfter?.image as Image,
				crop(samples.a.image, { x: 184, y: 0, w: 5, h: 20 }),
			),
		).toBe(true);
		// A side with no pieces is no side.
		expect([bottom, left, right]).toEqual([null, null, null]);
	});

	it("cuts the lead run from the composition, not from the template", () => {
		const samples = syntheticSamples({ topStart: 1, top: CAPPED });
		const { lead } = fitFrameState(samples).top;
		expect(lead?.length).toBe(11);
		const image = lead?.image as Image;
		expect(
			equalImages(image, crop(samples.a.image, { x: 0, y: 0, w: 11, h: 20 })),
		).toBe(true);
		expect(pixel(image, 0, 0)).toEqual([0, 0, 0, 0]);
		expect(pixel(image, 1, 0)).toEqual([250, 10, 0, 255]);
	});

	it.each([
		// 221 free pixels in `a`, 222 in `odd`.
		[0, [111, 110], [111, 111]],
		[-12, [105, 116], [105, 117]],
		[7, [114, 107], [114, 108]],
	])("measures the title's lean in the window of odd width, whichever way half a title is rounded (%i)", (lean, inA, inOdd) => {
		const samples = syntheticSamples({ lean, top: CAPPED });
		const [, before, , , , after] = samples.cells;
		expect([before.a.w, after.a.w]).toEqual(inA);
		expect([before.odd.w, after.odd.w]).toEqual(inOdd);
		expect(fitFrameState(samples).top.title?.lean).toBe(lean);
	});

	it('gives the title group the anchor "start" when no grower precedes it', () => {
		const samples = syntheticSamples({
			top: [
				cell("lead", 10),
				cell("plate", 1),
				cell("float", 5),
				cell("grow", 4),
				cell("trail", 12),
			],
		});
		const { top } = fitFrameState(samples);
		expect(top.approximate).toBeUndefined();
		expect(top.lead?.length).toBe(10);
		expect(top.before).toBeNull();
		expect(top.after?.fills).toHaveLength(1);
		expect(top.title).toMatchObject({
			anchor: "start",
			lean: 0,
			capBefore: null,
		});
		expect(top.title?.capAfter?.length).toBe(5);
	});

	it("fits a top side with no plate as one plain side with title null", () => {
		const samples = syntheticSamples({
			top: [cell("lead", 10), cell("grow", 4), cell("trail", 12)],
		});
		const { top, titleRect } = fitFrameState(samples);
		expect(top.approximate).toBeUndefined();
		expect(top.lead?.length).toBe(10);
		expect(top.trail?.length).toBe(12);
		expect(top.before).toMatchObject({ lead: null, trail: null, between: [] });
		expect(top.before?.fills).toMatchObject([{ mode: "tile", period: 4 }]);
		expect(top.after).toBeNull();
		expect(top.title).toBeNull();
		expect(titleRect).toEqual({ x: 0, y: 0, w: 0, h: 0 });
	});

	it("takes each control box's place and the end it follows", () => {
		const samples = syntheticSamples({
			top: CAPPED,
			widgets: [
				{ role: "close", from: "start", at: 8 },
				{ role: "zoom", from: "end", at: 24 },
			],
		});
		const { widgets, top } = fitFrameState(samples);
		expect(top.approximate).toBeUndefined();
		expect(widgets).toMatchObject([
			{
				role: "close",
				rect: { x: 8, y: 4, w: 12, h: 12 },
				pinned: "start",
				fromEnd: 291,
			},
			{
				role: "zoom",
				rect: { x: 275, y: 4, w: 12, h: 12 },
				pinned: "end",
				fromEnd: 24,
			},
		]);
		for (const { pressed } of widgets) {
			expect([pressed.width, pressed.height]).toEqual([12, 12]);
			expect(pixel(pressed, 0, 0)).toEqual([0, 0, 255, 255]);
			expect(pixel(pressed, 11, 11)).toEqual([0, 0, 255, 255]);
		}
	});

	it("pins a widget to the bottom when it follows the height", () => {
		const open = syntheticSamples({
			...SIDE_BAR,
			insets: SIDE_INSETS,
			top: [cell("lead", 13), cell("grow", 1), cell("trail", 6)],
			bottom: [cell("lead", 13), cell("grow", 1), cell("trail", 6)],
			right: [cell("grow", 1)],
		});
		const collapsed = syntheticSamples({
			...SIDE_BAR,
			insets: { ...SIDE_INSETS, right: 0 },
			collapses: "width",
		});
		expect([open.a.fullWidth, open.a.fullHeight]).toEqual([318, 210]);
		expect([collapsed.a.fullWidth, collapsed.a.fullHeight]).toEqual([13, 210]);
		for (const samples of [open, collapsed]) {
			const { widgets, top, bottom, left, right } = fitFrameState(samples);
			expect(widgets).toMatchObject([
				{
					role: "close",
					rect: { x: 4, y: 6, w: 8, h: 8 },
					pinned: "start",
					pinnedY: "start",
					fromBottom: 196,
				},
				{
					role: "collapse",
					rect: { x: 4, y: 195, w: 8, h: 8 },
					pinned: "start",
					pinnedY: "end",
					fromBottom: 7,
				},
			]);
			expect(top.title).toBeNull();
			for (const side of [top, bottom, left, right])
				expect(side?.approximate).toBeUndefined();
			expect(shapeOf(left)).toEqual({
				lead: 10,
				trail: 12,
				fills: [
					["solid", 1],
					["solid", 1],
				],
				between: 1,
			});
		}
		// Collapsed, the left side is all there is.
		const { top, bottom, right } = fitFrameState(collapsed);
		expect([top.lead, top.trail, top.before, bottom, right]).toEqual([
			null,
			null,
			null,
			null,
			null,
		]);
	});

	it("keeps a box in a bar on top at the start of the height", () => {
		const { widgets } = fitFrameState(
			syntheticSamples({
				top: CAPPED,
				widgets: [{ role: "zoom", from: "end", at: 24 }],
			}),
		);
		expect(widgets).toMatchObject([
			{ pinned: "end", pinnedY: "start", fromBottom: 212 },
		]);
	});

	it("says so when a box in a side bar follows neither its top nor its bottom", () => {
		const samples = syntheticSamples({ ...SIDE_BAR, insets: SIDE_INSETS });
		const [close, collapse] = samples.b.widgets;
		const moved = { ...close, rect: { ...close.rect, y: close.rect.y + 9 } };
		const state = fitFrameState({
			...samples,
			b: { ...samples.b, widgets: [moved, collapse] },
		});
		expect(state.top.approximate).toBe("its close box follows neither end");
	});

	it("has a box follow the title it stands beside", () => {
		// The title starts where the lead ends, so only its width moves the box.
		const atStart = [
			cell("lead", 10),
			cell("plate", 1),
			cell("float", 25),
			cell("grow", 4),
			cell("trail", 12),
		];
		const samples = syntheticSamples({
			top: atStart,
			widgets: [
				{ role: "close", from: "start", at: 8 },
				{ role: "zoom", from: "title", at: 5 },
				{ role: "collapse", from: "end", at: 3 },
			],
		});
		const { widgets, top } = fitFrameState(samples);
		expect(top.approximate).toBeUndefined();
		expect(
			widgets.map(({ role, pinned, fromTitle }) => [role, pinned, fromTitle]),
		).toEqual([
			["close", "start", -62],
			["zoom", "title", 5],
			["collapse", "end", 226],
		]);
	});

	it("says so when a box follows a title that is centered", () => {
		const samples = syntheticSamples({
			top: CAPPED,
			widgets: [{ role: "zoom", from: "title", at: 5 }],
		});
		const { top, widgets } = fitFrameState(samples);
		expect(top.approximate).toBe("its zoom box follows neither end");
		expect(widgets[0]).toMatchObject({ pinned: "start" });
	});

	it("fits a side with two fills and a fixed piece between", () => {
		const samples = syntheticSamples({
			left: [
				cell("lead", 8),
				cell("grow", 1, "solid"),
				cell("float", 6),
				cell("grow", 1, "solid"),
				cell("trail", 8),
			],
		});
		const { left } = fitFrameState(samples);
		expect(left?.approximate).toBeUndefined();
		expect([left?.lead?.length, left?.trail?.length]).toEqual([8, 8]);
		expect(left?.fills).toHaveLength(2);
		expect(left?.fills).toMatchObject([{ mode: "solid" }, { mode: "solid" }]);
		expect(left?.between).toHaveLength(1);
		expect(left?.between[0].length).toBe(6);
		// 200 - 8 - 6 - 8 is 178 free pixels: 89 for each fill.
		expect(
			equalImages(
				left?.between[0].image as Image,
				crop(samples.a.image, { x: 0, y: 20 + 8 + 89, w: 5, h: 6 }),
			),
		).toBe(true);
	});

	it("fits three fills whose lengths differ by the remainder", () => {
		const samples = syntheticSamples({
			bottom: [
				cell("lead", 6),
				cell("grow", 4),
				cell("float", 5),
				cell("grow", 7, "stretch"),
				// Two pieces with no fill between them are one run.
				cell("float", 3),
				cell("float", 2),
				cell("grow", 6, "tile-end"),
				cell("trail", 9),
			],
		});
		// 286 free pixels in `a`, 506 in `b`, 287 in `odd`.
		const growers = [samples.cells[1], samples.cells[3], samples.cells[6]];
		expect(growers.map((each) => each.a.w)).toEqual([95, 95, 96]);
		expect(growers.map((each) => each.b.w)).toEqual([168, 169, 169]);
		expect(growers.map((each) => each.odd.w)).toEqual([95, 96, 96]);
		const { bottom } = fitFrameState(samples);
		expect(bottom?.approximate).toBeUndefined();
		expect(bottom?.fills).toMatchObject([
			{ mode: "tile", period: 4 },
			{ mode: "stretch", period: 7 },
			{ mode: "tile-end", period: 6 },
		]);
		expect(bottom?.between.map(({ length }) => length)).toEqual([5, 5]);
	});

	it("fits several fills on each side of the title", () => {
		const samples = syntheticSamples({
			lean: 4,
			top: [
				cell("lead", 10),
				cell("grow", 4),
				cell("float", 9),
				cell("grow", 1),
				cell("float", 3),
				cell("plate", 1),
				cell("float", 5),
				cell("grow", 1),
				cell("float", 2),
				cell("grow", 7),
				cell("trail", 12),
			],
		});
		const { top } = fitFrameState(samples);
		expect(top.approximate).toBeUndefined();
		expect([top.lead?.length, top.trail?.length]).toEqual([10, 12]);
		expect(top.before).toMatchObject({
			lead: null,
			trail: null,
			fills: [{ mode: "tile", period: 4 }, { mode: "solid" }],
			between: [{ length: 9 }],
		});
		expect(top.after).toMatchObject({
			lead: null,
			trail: null,
			fills: [{ mode: "solid" }, { mode: "tile", period: 7 }],
			between: [{ length: 2 }],
		});
		// The fixed pieces count: 4 more free pixels, and 9 against 2.
		expect(top.title).toMatchObject({
			anchor: "center",
			lean: 11,
			capBefore: { length: 3 },
			capAfter: { length: 5 },
		});
	});

	it("fits several fills after a title at the start, or in a bar with none", () => {
		const fills = [
			cell("grow", 4),
			cell("float", 6),
			cell("grow", 1),
			cell("trail", 12),
		];
		const expected = {
			fills: [{ mode: "tile", period: 4 }, { mode: "solid" }],
			between: [{ length: 6 }],
		};
		const titled = fitFrameState(
			syntheticSamples({
				top: [cell("lead", 10), cell("plate", 1), cell("float", 5), ...fills],
			}),
		).top;
		expect(titled.approximate).toBeUndefined();
		expect(titled.before).toBeNull();
		expect(titled.after).toMatchObject(expected);
		expect(titled.title).toMatchObject({
			anchor: "start",
			lean: 0,
			capAfter: { length: 5 },
		});
		const plain = fitFrameState(
			syntheticSamples({ top: [cell("lead", 10), ...fills] }),
		).top;
		expect(plain.approximate).toBeUndefined();
		expect(plain.before).toMatchObject(expected);
		expect(plain.after).toBeNull();
		expect(plain.title).toBeNull();
	});

	it.each<[string, SyntheticSpec["share"]]>([
		["takes two thirds", twoThirds],
		[
			"takes the remainder",
			(free, count) => [...fillLengths(free, count)].reverse(),
		],
	])("marks a side whose fills do not follow the equal-share rule: its first %s", (_, share) => {
		const reason = "its fills do not share the space equally";
		const fills = [cell("grow", 1), cell("float", 6), cell("grow", 1)];
		const { bottom, top } = fitFrameState(
			syntheticSamples({
				share,
				bottom: [cell("lead", 8), ...fills, cell("trail", 8)],
				top: [cell("grow", 1), cell("plate", 1), ...fills],
			}),
		);
		expect(bottom?.approximate).toBe(reason);
		expect(top.approximate).toBe(reason);
	});

	it("marks a title that does not keep to the middle of the bar", () => {
		// As if the title moved 20 pixels to the end when the window grew.
		const samples = syntheticSamples({ top: CAPPED });
		const moved = syntheticSamples({ top: CAPPED, lean: 40 });
		const cells = samples.cells.map((each, i) => ({
			...each,
			b: moved.cells[i].b,
		}));
		const { top } = fitFrameState({ ...samples, b: moved.b, cells });
		expect(top.approximate).toBe("its fills do not share the space equally");
	});

	it("does not fit a side whose fills and fixed pieces do not take turns", () => {
		const reason = "its pieces are in an order the model does not have";
		const adjacent = [cell("grow", 1), cell("grow", 4)];
		const plain = syntheticSamples({ bottom: [cell("lead", 6), ...adjacent] });
		expect(fitFrameState(plain).bottom).toMatchObject({
			lead: { length: 6 },
			fills: [{ mode: "tile", period: 305 }],
			between: [],
			approximate: reason,
		});

		// The first piece follows neither end, and no fill is before it.
		const loose = syntheticSamples({ bottom: [cell("lead", 6), adjacent[0]] });
		loose.cells[0].b.x += 1;
		expect(fitFrameState(loose).bottom?.approximate).toBe(reason);

		const plate = cell("plate", 1);
		for (const top of [
			[...adjacent, plate, adjacent[0]],
			[adjacent[0], plate, ...adjacent],
		])
			expect(fitFrameState(syntheticSamples({ top })).top.approximate).toBe(
				reason,
			);
	});

	it.each<[string, SyntheticSpec, string]>([
		[
			"has no piece that grows",
			{ top: [cell("lead", 10), cell("trail", 12)] },
			"its pieces are in an order the model does not have",
		],
		[
			"has a title that follows the end of the bar",
			{ top: [cell("grow", 1), cell("plate", 1), cell("trail", 12)] },
			"its title follows the end of the bar",
		],
	])("says why a top side that %s does not fit", (_, spec, reason) => {
		const { top } = fitFrameState(syntheticSamples(spec));
		expect(top.approximate).toBe(reason);
		expect(top.trail?.length).toBe(12);
	});

	it("says why a plain side does not fit", () => {
		const bottom = [cell("lead", 6), cell("grow", 7), cell("trail", 9)];
		const at = (samples: FrameSamples, x: number) =>
			(220 * samples.a.fullWidth + x) * 4;

		const shape = syntheticSamples({
			bottom: [cell("lead", 6), cell("trail", 9)],
		});
		expect(fitFrameState(shape).bottom).toMatchObject({
			lead: { length: 6 },
			trail: { length: 9 },
			fills: [{ mode: "tile", period: 296 }],
			between: [],
			approximate: "its pieces are in an order the model does not have",
		});

		const fill = syntheticSamples({ bottom });
		fill.a.image.data[at(fill, 100)] ^= 1;
		expect(fitFrameState(fill).bottom).toMatchObject({
			lead: { length: 6 },
			fills: [{ mode: "tile", period: 296 }],
			approximate: "its fill is neither tiled nor stretched",
		});

		for (const x of [0, 310]) {
			const run = syntheticSamples({ bottom });
			run.a.image.data[at(run, x)] ^= 1;
			expect(fitFrameState(run).bottom?.approximate).toBe(
				"its fixed ends change with the window's size",
			);
		}
	});

	it("leaves out what a side draws over the frame's corners", () => {
		const samples = syntheticSamples({
			left: [cell("lead", 5), cell("grow", 1), cell("trail", 4)],
		});
		const fitted = fitFrameState(samples).left;
		// The first piece starts 3 pixels up, under the title bar.
		for (const sample of ["a", "b", "wide", "odd"] as const) {
			const rect = samples.cells[0][sample];
			samples.cells[0][sample] = { ...rect, y: rect.y - 3, h: rect.h + 3 };
		}
		const { left } = fitFrameState(samples);
		expect(left).toEqual(fitted);
		expect(left?.lead?.length).toBe(5);
		expect(left?.approximate).toBeUndefined();
	});

	it("cuts a fill as thick as its side", () => {
		const samples = syntheticSamples({
			bottom: [cell("lead", 6), cell("grow", 7), cell("trail", 9)],
		});
		const fitted = fitFrameState(samples).bottom;
		// A template with 3 empty rows at its bottom, which no frame draws.
		const { width, height } = samples.template;
		const padded = createImage(width, height + 3);
		paste(padded, samples.template, 0, 0);
		const cells = samples.cells.map((each) => {
			const taller = (rect: Rect) => ({ ...rect, h: rect.h + 3 });
			const { edge, code, src, a, b, wide, odd } = each;
			return {
				edge,
				code,
				src: taller(src),
				a: taller(a),
				b: taller(b),
				wide: taller(wide),
				odd: taller(odd),
			};
		});
		const { bottom } = fitFrameState({ ...samples, template: padded, cells });
		expect(bottom).toEqual(fitted);
		expect(bottom?.fills[0].image.height).toBe(8);
		expect(bottom?.approximate).toBeUndefined();
	});

	it("says so when a control box follows neither end", () => {
		const samples = syntheticSamples({
			top: CAPPED,
			widgets: [{ role: "zoom", from: "start", at: 100 }],
		});
		samples.b.widgets[0].rect.x += 50;
		const { top, widgets } = fitFrameState(samples);
		expect(top.approximate).toBe("its zoom box follows neither end");
		expect(widgets[0]).toMatchObject({ pinned: "start" });
	});

	it("keeps the ends of a side it cannot fit and tiles its middle", () => {
		const samples = syntheticSamples({
			share: twoThirds,
			bottom: [
				cell("lead", 10),
				cell("grow", 4, "tile"),
				cell("float", 5),
				cell("grow", 7, "stretch"),
				cell("trail", 10),
			],
		});
		const state = fitFrameState(samples);
		const { bottom } = state;
		if (!bottom) throw new Error("no bottom side");
		// 311 less the two ends.
		expect(shapeOf(bottom)).toEqual({
			lead: 10,
			trail: 10,
			fills: [["tile", 291]],
			between: 0,
		});
		expect(bottom.approximate).toBe("its fills do not share the space equally");
		const inA = (x: number, w: number) =>
			crop(samples.a.image, { x, y: 220, w, h: 8 });
		expect(equalImages(bottom.lead?.image as Image, inA(0, 10))).toBe(true);
		expect(equalImages(bottom.trail?.image as Image, inA(301, 10))).toBe(true);
		expect(equalImages(bottom.fills[0].image, inA(10, 291))).toBe(true);
	});

	it("keeps only the pixels of an end that stay when the window grows", () => {
		const samples = syntheticSamples({
			bottom: [cell("lead", 6), cell("grow", 7), cell("trail", 9)],
		});
		// The lead's fifth column and the trail's third from its end.
		for (const x of [4, 308])
			samples.a.image.data[(220 * samples.a.fullWidth + x) * 4] ^= 1;
		expect(shapeOf(fitFrameState(samples).bottom)).toEqual({
			lead: 4,
			trail: 2,
			fills: [["tile", 305]],
			between: 0,
		});
	});

	it("keeps the title bar's ends when its middle does not fit", () => {
		const samples = syntheticSamples({
			share: twoThirds,
			top: [
				cell("lead", 10),
				cell("grow", 4),
				cell("float", 3),
				cell("plate", 1),
				cell("float", 5),
				cell("grow", 4),
				cell("float", 6),
				cell("grow", 7),
				cell("trail", 12),
			],
		});
		const state = fitFrameState(samples);
		const { top } = state;
		expect([top.lead?.length, top.trail?.length]).toEqual([10, 12]);
		expect(top.approximate).toBe("its fills do not share the space equally");
		// 215 free pixels, 108 of them before the title, and the caps.
		expect(samples.a.titleRect).toMatchObject({ x: 121, w: 60 });
		expect(shapeOf(top.before)).toEqual({
			lead: 0,
			trail: 0,
			fills: [["tile", 111]],
			between: 0,
		});
		expect(shapeOf(top.after)).toEqual({
			lead: 0,
			trail: 0,
			fills: [["tile", 118]],
			between: 0,
		});
		const { title } = top;
		expect(title).toMatchObject({
			anchor: "center",
			lean: -8,
			capBefore: null,
			capAfter: null,
			plate: { mode: "tile", period: 60 },
		});
		const untitled = samples.compose(...FRAME_SIZES.a, { titleWidthPx: 0 });
		expect(
			equalImages(
				title?.plate.image as Image,
				crop(untitled.image, { x: 121, y: 0, w: 60, h: 20 }),
			),
		).toBe(true);
		// At the size it was cut from, only the plate is not Scriptoscope's.
		const plate = { x: 121, y: 0, w: 60, h: 20 };
		expect(
			differingPixels(drawFrameState(state, 300, 200, 60), samples.a.image, [
				plate,
			]),
		).toBe(0);
	});

	it("centers a title of odd width in a bar that does not fit as the scheme does", () => {
		const samples = syntheticSamples({
			lean: 7,
			share: twoThirds,
			top: [
				cell("lead", 10),
				cell("grow", 4),
				cell("float", 6),
				cell("grow", 7),
				cell("plate", 1),
				cell("grow", 4),
				cell("trail", 12),
			],
		});
		const { top } = fitFrameState(samples);
		expect(top.approximate).toBe("its fills do not share the space equally");
		expect([top.lead?.length, top.trail?.length]).toEqual([10, 12]);
		// 7 more free pixels before the title, and the 6 between its two fills.
		expect(top.title?.lean).toBe(13);
		for (const [width, height] of [FRAME_SIZES.a, FRAME_SIZES.odd])
			for (const titleWidthPx of [60, 61]) {
				const scheme = samples.compose(width, height, { titleWidthPx });
				const free = scheme.fullWidth - 10 - 12 - titleWidthPx;
				expect(
					10 + roomBefore(free, top.title?.lean ?? 0, width),
					`a title ${titleWidthPx} wide, ${width}x${height}`,
				).toBe(scheme.titleRect.x);
			}
	});

	it("keeps the place of a title at the start of a bar that does not fit", () => {
		const samples = syntheticSamples({
			share: twoThirds,
			top: [
				cell("lead", 10),
				cell("plate", 1),
				cell("grow", 1),
				cell("float", 6),
				cell("grow", 1),
				cell("trail", 12),
			],
		});
		// The lead changes with the size, and the title still starts after it.
		samples.a.image.data[4 * 4] ^= 1;
		const { top } = fitFrameState(samples);
		expect(top).toMatchObject({
			lead: { length: 10 },
			trail: { length: 12 },
			before: null,
			after: { fills: [{ mode: "tile", period: 229 }] },
			title: { anchor: "start", lean: 0, capBefore: null },
		});
	});

	it("tiles the middle of a bar with no title that does not fit", () => {
		const { top } = fitFrameState(
			syntheticSamples({ top: [cell("lead", 10), cell("trail", 12)] }),
		);
		expect(shapeOf(top.before)).toEqual({
			lead: 0,
			trail: 0,
			fills: [["tile", 289]],
			between: 0,
		});
		expect([top.after, top.title]).toEqual([null, null]);
	});

	it("does not throw for a fill the scheme's picture has no pixels for", () => {
		const samples = syntheticSamples({
			bottom: [cell("lead", 6), cell("grow", 7), cell("trail", 9)],
		});
		samples.cells[1].src = { ...samples.cells[1].src, x: 1000 };
		expect(fitFrameState(samples).bottom).toMatchObject({
			lead: { length: 6 },
			trail: { length: 9 },
			fills: [{ mode: "tile", period: 296 }],
			approximate: "its fill is neither tiled nor stretched",
		});
	});

	it("finds the ends of the sides by their pixels when no piece is known", () => {
		const reason = "its pieces change with the window's size";
		const samples = syntheticSamples({
			top: CAPPED,
			bottom: [cell("lead", 10), cell("grow", 4), cell("trail", 10)],
			left: [cell("grow", 1)],
		});
		const { top, bottom, left, right } = fitFrameState({
			...samples,
			cells: [],
		});
		expect([top, bottom, left].map((side) => side?.approximate)).toEqual([
			reason,
			reason,
			reason,
		]);
		expect([top.lead?.length, top.trail?.length]).toEqual([10, 12]);
		expect(shapeOf(bottom)).toEqual({
			lead: 10,
			trail: 10,
			fills: [["tile", 291]],
			between: 0,
		});
		// Every pixel of a side of one color stays, and it is still a fill.
		expect(shapeOf(left)).toEqual({
			lead: 0,
			trail: 0,
			fills: [["tile", 200]],
			between: 0,
		});
		// A side with nothing drawn on it is no side.
		expect(right).toBeNull();
	});

	it("does not let the ends found by their pixels overlap", () => {
		const samples = syntheticSamples({});
		// The left side of `b` starts as that of `a` does and ends in all of it.
		const paint = ({ image }: { image: Image }, y: number, step: number) => {
			for (let x = 0; x < 5; x++)
				image.data.set([step, 99, 0, 255], ((20 + y) * image.width + x) * 4);
		};
		for (let y = 0; y < 200; y++) paint(samples.a, y, y);
		for (let y = 0; y < 340; y++) paint(samples.b, y, y < 140 ? y : y - 140);
		expect(shapeOf(fitFrameState(samples).left)).toEqual({
			lead: 140,
			trail: 60,
			fills: [],
			between: 0,
		});
	});

	it("leaves out a side with no pieces, whatever is drawn there", () => {
		const samples = syntheticSamples({ bottom: [cell("grow", 1)] });
		samples.a.image.data.set([9, 9, 9, 255], 50 * samples.a.fullWidth * 4);
		expect(fitFrameState(samples).left).toBeNull();
	});

	it("fits every window of the Reference scheme", () => {
		const fit = (typeName: string, state: "active" | "inactive") => {
			const samples = sampleWindow(
				source,
				typeName,
				state,
				typeName.startsWith("collapsed"),
			);
			if (!samples || "builtIn" in samples) throw new Error("no samples");
			return fitFrameState(samples);
		};
		for (const typeName of Object.keys(source.loaded.manifest.windowTypes))
			for (const state of ["active", "inactive"] as const) {
				const { top, bottom, left, right } = fit(typeName, state);
				expect(
					[top, bottom, left, right].map((side) => side?.approximate),
					`${typeName}, ${state}`,
				).toEqual([undefined, undefined, undefined, undefined]);
			}

		const { top, bottom, left, right, widgets } = fit(
			"document-window",
			"active",
		);
		expect([top.lead?.length, top.trail?.length]).toEqual([78, 66]);
		expect(top.before?.fills).toMatchObject([{ mode: "tile-end", period: 8 }]);
		expect(top.after?.fills).toMatchObject([{ mode: "tile", period: 8 }]);
		expect(top.title).toMatchObject({
			anchor: "center",
			lean: -12,
			capBefore: { length: 5 },
			capAfter: { length: 5 },
			plate: { mode: "solid", period: 1 },
		});
		expect(bottom).toMatchObject({
			lead: { length: 8 },
			trail: { length: 18 },
			fills: [{ mode: "tile", period: 16 }],
		});
		for (const side of [left, right])
			expect(side).toMatchObject({
				lead: null,
				trail: null,
				fills: [{ mode: "solid", period: 1 }],
			});
		expect(
			widgets.map(({ role, pinned, fromEnd }) => [role, pinned, fromEnd]),
		).toEqual([
			["close", "start", 247],
			["zoom", "end", 38],
			["collapse", "end", 12],
		]);
	});

	it("cuts the pictures of a title bar's middle, each from its own piece", () => {
		const samples = syntheticSamples({ top: CAPPED });
		const { before, after, title } = fitFrameState(samples).top;
		const art = (index: number) =>
			crop(samples.template, samples.cells[index].src);
		const cap = crop(samples.a.image, { x: 121, y: 0, w: 3, h: 20 });
		for (const [image, expected] of [
			[title?.capBefore?.image, cap],
			[title?.plate.image, art(3)],
			[before?.fills[0].image, art(1)],
			[after?.fills[0].image, art(5)],
		])
			expect(equalImages(image as Image, expected as Image)).toBe(true);
	});

	it.each([
		["fill", 50, "its fill is neither tiled nor stretched"],
		["cap", 121, "its fixed ends change with the window's size"],
		["lead", 4, "its fixed ends change with the window's size"],
	])("says why a top side does not fit whose %s changes", (_, x, reason) => {
		const samples = syntheticSamples({ top: CAPPED });
		samples.a.image.data[x * 4] ^= 1;
		expect(fitFrameState(samples).top.approximate).toBe(reason);
	});

	it.each<[string, SyntheticCell[]]>([
		// 288 free pixels in `a` and 508 in `b`: the shares are equal there.
		["odd", [cell("trail", 9)]],
		// 284 in `a`, and 504 and 285 in the others, which three fills share.
		["small", [cell("float", 5), cell("grow", 1), cell("trail", 8)]],
	])("finds a remainder on the first fill that only the %s size has", (_, rest) => {
		const { bottom } = fitFrameState(
			syntheticSamples({
				share: (free, count) => fillLengths(free, count).reverse(),
				bottom: [
					cell("lead", 8),
					cell("grow", 1),
					cell("float", 6),
					cell("grow", 1),
					...rest,
				],
			}),
		);
		expect(bottom?.approximate).toBe(
			"its fills do not share the space equally",
		);
	});

	it("does not fit a plain side with a plate in it, or with a loose piece after its fills", () => {
		const reason = "its pieces are in an order the model does not have";
		const [lead, grow, trail] = [
			cell("lead", 8),
			cell("grow", 1),
			cell("trail", 8),
		];
		const plated = syntheticSamples({
			bottom: [lead, grow, cell("plate", 1), grow, trail],
		});
		expect(fitFrameState(plated).bottom?.approximate).toBe(reason);
		const loose = syntheticSamples({ bottom: [lead, grow, trail] });
		loose.cells[2].b.x -= 1;
		expect(fitFrameState(loose).bottom?.approximate).toBe(reason);
	});
});

describe("fitWindow", () => {
	it("fits and checks a window in its states, collapsed or not", () => {
		const model = fitWindow(
			source,
			"document-window",
			"collapsed-document-window",
		);
		expect(model).toMatchObject({
			typeName: "document-window",
			builtIn: false,
			active: { insets: { top: 36, right: 8, bottom: 14, left: 8 } },
			inactive: { insets: { top: 36 } },
			collapsed: {
				active: { insets: { bottom: 0 }, left: null, right: null },
				inactive: { insets: { bottom: 0 } },
			},
		});
		expect(model.checks).toEqual([EXACT, EXACT, EXACT, EXACT]);
		// Only an active window's boxes can be pressed.
		expect(model.active?.widgets).toHaveLength(3);
		expect(model.inactive?.widgets).toEqual([]);
	});

	it("fits a window that rolls up to a picture of its own", () => {
		const fit = (from: SchemeSource) =>
			fitWindow(from, "document-window", "collapsed-document-window");
		const model = fit(withRolledUpPicture(source));
		expect(model.checks).toEqual([EXACT, EXACT, EXACT, EXACT]);
		for (const state of ["active", "inactive"] as const) {
			const frame = model.collapsed?.[state];
			expect(frame?.fixed?.at).toEqual({ x: 0, y: 0, w: 171, h: 36 });
		}
		expect(model.collapsed?.active.widgets).toMatchObject([
			{ role: "close", pinned: "start", rect: { x: 49, y: 8 } },
			{ role: "zoom", pinned: "start", rect: { x: 113, y: 8 } },
			{ role: "collapse", pinned: "start", rect: { x: 139, y: 8 } },
		]);
		// An open window is never one, nor a bar that is as wide as its window.
		expect(model.active).not.toHaveProperty("fixed");
		expect(fit(source).collapsed?.active).not.toHaveProperty("fixed");
	});

	it("rolls a window up to a picture only with a box to open it by", () => {
		const short = withWindowType(
			withRolledUpPicture(source),
			"collapsed-document-window",
			(type) => ({
				...type,
				edges: type.edges && {
					...type.edges,
					// The picture ends before the collapse box.
					top: [
						{ at: 0, part: "part-0" },
						{ at: 90, part: "part-1" },
					],
				},
			}),
		);
		const { collapsed } = fitWindow(
			short,
			"document-window",
			"collapsed-document-window",
		);
		expect(collapsed?.active).not.toHaveProperty("fixed");
		expect(collapsed?.inactive).not.toHaveProperty("fixed");
	});

	it("draws bars where a window that lacks a box would be no picture", () => {
		// The last piece is drawn on a window with no zoom box only, and its
		// inactive art is clear: that window has two pictures of two sizes.
		const type = "collapsed-document-window";
		const pieces = withWindowType(source, type, (record) => ({
			...record,
			edges: record.edges && {
				...record.edges,
				top: [
					{ at: 0, part: "part-0" },
					{ at: 110, part: "part-1" },
					{ at: 134, part: "part-3" },
					{ at: 161, part: "part-1" },
					{ at: 171, part: "part-16" },
				],
			},
		}));
		const { chrome } = pieces.loaded.manifest.windowTypes[type];
		const cleared: SchemeSource = {
			...pieces,
			asset(path) {
				const image = pieces.asset(path);
				if (image && path === chrome.inactive)
					paste(image, createImage(image.width - 161, image.height), 161, 0);
				return image;
			},
		};
		const fixedIn = (from: SchemeSource) => {
			const { collapsed, lacking } = fitWindow(from, "document-window", type);
			return [collapsed, ...(lacking ?? []).map((each) => each.collapsed)].map(
				(each) => Boolean(each?.active.fixed),
			);
		};
		expect(new Set(fixedIn(pieces))).toEqual(new Set([true]));
		expect(new Set(fixedIn(cleared))).toEqual(new Set([false]));
	});

	it("keeps the color of the title in each state", () => {
		const { active, inactive } = fitWindow(source, "document-window", null);
		expect(active?.titleColor).toEqual([26, 24, 19]);
		expect(inactive?.titleColor).toEqual([77, 73, 63]);
		const plain = withWindow("document-window", () => ({
			titleSamples: undefined,
		}));
		expect(fitWindow(plain, "document-window", null).active).not.toHaveProperty(
			"titleColor",
		);
	});

	it("does not call a frame exact that the page cannot draw as it is", () => {
		// The bottom side's tiles twice, with a fixed piece between them: each
		// entry says what the pixels up to its place are.
		const twice = withWindow("document-window", ({ edges }) => ({
			edges: edges && {
				...edges,
				bottom: [
					{ at: 0, part: "part-0" },
					{ at: 8, part: "part-1" },
					{ at: 24, part: "part-8" },
					{ at: 30, part: "part-1" },
					{ at: 46, part: "part-8" },
					{ at: 153, part: "part-0" },
					{ at: 171, part: "part-1" },
				],
			},
		}));
		const { active, checks } = fitWindow(twice, "document-window", null);
		expect(active?.bottom?.fills.map(({ mode }) => mode)).toEqual([
			"stretch",
			"stretch",
		]);
		expect(checks[0].status).toBe("approximate");
		expect(checks[0].reason).toBe("its tiled fills are drawn stretched");
		expect(checks[0].differingPixels).toBeGreaterThan(0);
	});

	it("does not have a pop-up window's tiles show through its top side", () => {
		const popup = withAddedWindowType(
			source,
			"popup-window",
			"document-window",
			(type) => ({
				...type,
				// The sides tiled too, three rows of the art at a time.
				edges: type.edges && {
					...type.edges,
					left: [
						{ at: 36, part: "part-0" },
						{ at: 39, part: "part-8" },
					],
				},
			}),
		);
		const clearCornered: SchemeSource = {
			...popup,
			asset(path) {
				const art = popup.asset(path);
				if (!art || !path.includes("document-window")) return art;
				const data = art.data.slice();
				data.fill(0, 0, 4);
				return { ...art, data };
			},
		};
		const { active } = fitWindow(clearCornered, "popup-window", null);
		if (!active) throw new Error("no model");
		expect(tiledFill(active.top.before)).not.toBeNull();
		expect(tiledFill(active.left)).not.toBeNull();
		expect(active.top.approximate).toBeUndefined();
		// Any other window's would.
		expect(asPageDraws(active).top.approximate).toBe(
			"its tiles show through its ends",
		);
	});

	it("leaves out a collapsed form the scheme does not have", () => {
		const model = fitWindow(source, "dialog", null);
		expect(model.collapsed).toBeNull();
		expect(model.checks).toEqual([EXACT, EXACT]);
	});

	it("checks the open frame rolled up where the scheme has no collapsed form", () => {
		const absent = "collapsed-side-utility";
		const model = fitWindow(source, "document-window", absent);
		expect(model.collapsed).toBeNull();
		expect(model.checks).toEqual([EXACT, EXACT, EXACT, EXACT]);

		// Open, the upright sides are drawn over the bar's ends. Rolled up, there
		// are none, and the bar that the page keeps still shows them.
		const { checks } = fitWindow(
			withTallSides(source),
			"document-window",
			absent,
		);
		expect(checks.slice(0, 2)).toEqual([EXACT_BUT_FULL, EXACT_BUT_FULL]);
		for (const { status, differingPixels, reason } of checks.slice(2)) {
			expect(status).toBe("approximate");
			expect(differingPixels).toBeGreaterThan(0);
			// Shorter titles differ too.
			expect(reason).toBeUndefined();
		}
		expect(checks).toHaveLength(4);
	});

	it("fits the frame of a window for each choice of boxes it lacks", () => {
		const { lacking, checks } = fitWindow(
			withBoxPieces(source),
			"document-window",
			"collapsed-document-window",
		);
		expect(checks).toEqual([EXACT, EXACT, EXACT, EXACT]);
		const ends = (state: FrameState | null | undefined) => [
			state?.top.lead?.length,
			state?.top.trail?.length,
		];
		expect(
			lacking?.map(({ lacks, active, inactive, collapsed }) => {
				for (const state of [inactive, collapsed?.active, collapsed?.inactive])
					expect(ends(state)).toEqual(ends(active));
				return [
					lacks.join(),
					...ends(active),
					active?.widgets.map(({ role, fromEnd }) => [role, fromEnd]),
				];
			}),
		).toEqual([
			[
				"close",
				57,
				66,
				[
					["zoom", 38],
					["collapse", 12],
				],
			],
			[
				"zoom",
				69,
				42,
				[
					["close", 256],
					["collapse", 12],
				],
			],
			["close,zoom", 57, 42, [["collapse", 12]]],
			[
				"collapse",
				69,
				40,
				[
					["close", 256],
					["zoom", 12],
				],
			],
			["close,collapse", 57, 40, [["zoom", 12]]],
			["zoom,collapse", 69, 16, [["close", 256]]],
			["close,zoom,collapse", 57, 16, []],
		]);
	});

	it("fits a side-titled window for each choice of boxes it lacks", () => {
		const { typeName, active, collapsed, lacking, checks } = fitWindow(
			withSideBoxPieces(source),
			"side-floating-utility-window",
			"collapsed-side-utility",
		);
		expect(typeName).toBe("side-floating-utility-window");
		const shape = (state: FrameState | null | undefined) => [
			state?.left?.lead?.length,
			state?.left?.trail?.length,
			state?.widgets.map(({ role, pinnedY }) => [role, pinnedY]),
		];
		const boxes = [
			["close", "start"],
			["zoom", "end"],
		];
		expect(shape(active)).toEqual([23, 15, boxes]);
		expect(
			lacking?.map(({ lacks, active }) => [lacks.join(), ...shape(active)]),
		).toEqual([
			["close", 15, 15, [boxes[1]]],
			["zoom", 23, 11, [boxes[0]]],
			["close,zoom", 15, 11, []],
		]);
		// With no art of its own for it, a collapsed one is the left and the right
		// side of the open form's art, and is fitted and checked like any other.
		for (const frames of [
			collapsed,
			...(lacking ?? []).map((each) => each.collapsed),
		]) {
			expect(frames?.active?.left).not.toBeNull();
			for (const side of [frames?.active?.bottom, frames?.active?.top.lead])
				expect(side).toBeNull();
		}
		expect(checks).toEqual([EXACT, EXACT, EXACT, EXACT]);
	});

	it("fits a pop-up window once, whatever boxes its frame has pieces for", () => {
		const popup = withAddedWindowType(
			withBoxPieces(source),
			"popup-window",
			"document-window",
		);
		const model = fitWindow(popup, "popup-window", null);
		// The core draws no box on it.
		expect(model).not.toHaveProperty("lacking");
		expect(model.active?.widgets).toEqual([]);
	});

	it("fits a frame once whose boxes are in its fixed pieces", () => {
		expect(fitWindow(source, "document-window", null)).not.toHaveProperty(
			"lacking",
		);
	});

	it("says so when a frame does not fit without a box", () => {
		// A box between two fills: without it, nothing parts them.
		const parted = withWindow("document-window", ({ edges, parts }) => ({
			parts: { "part-0": parts["part-0"], "part-4": parts["part-4"] },
			edges: edges && {
				...edges,
				top: [
					{ at: 0, part: "part-0" },
					{ at: 40, part: "part-1" },
					{ at: 41, part: "part-11" },
					{ at: 62, part: "part-2" },
					{ at: 63, part: "part-11" },
					{ at: 171, part: "part-1" },
				],
			},
		}));
		const { checks, lacking } = fitWindow(parted, "document-window", null);
		expect(lacking?.map(({ lacks }) => lacks)).toEqual([["close"]]);
		expect(checks.map(({ status, reason }) => [status, reason])).toEqual([
			["exact", undefined],
			["exact", undefined],
			...["active", "inactive"].map(() => [
				"approximate",
				"its pieces are in an order the model does not have, in a window with no close box",
			]),
		]);
	});

	it("says so when only the collapsed form does not fit without a box", () => {
		// The open form's boxes are in fixed pieces.
		const parted = withWindow(
			"collapsed-document-window",
			({ edges, parts }) => ({
				parts: { "part-0": parts["part-0"], "part-4": parts["part-4"] },
				edges: edges && {
					...edges,
					top: [
						{ at: 0, part: "part-0" },
						{ at: 40, part: "part-1" },
						{ at: 41, part: "part-11" },
						{ at: 62, part: "part-2" },
						{ at: 63, part: "part-11" },
						{ at: 171, part: "part-1" },
					],
				},
			}),
		);
		const { checks, lacking } = fitWindow(
			parted,
			"document-window",
			"collapsed-document-window",
		);
		expect(lacking?.map(({ boxes, lacks }) => [boxes, lacks])).toEqual([
			[["close"], ["close"]],
		]);
		expect(checks.map(({ status, reason }) => [status, reason])).toEqual([
			...Array(4).fill(["exact", undefined]),
			...["active", "inactive"].map(() => [
				"approximate",
				"its pieces are in an order the model does not have, in a window with no close box",
			]),
		]);
	});

	it("says so when a window does not fit without a box only where it is rolled up", () => {
		// The close box makes the bar's end as long as the upright side is wide.
		// Without it, the side is drawn over the bar, and is not there rolled up.
		const boxed = withWindowType(
			withTallSides(source),
			"document-window",
			(type) => ({
				...type,
				edges: type.edges && {
					...type.edges,
					top: [
						{ at: 0, part: "part-0" },
						{ at: 3, part: "part-1" },
						{ at: 24, part: "part-2" },
						{ at: 86, part: "part-11" },
						{ at: 91, part: "part-6" },
						{ at: 92, part: "part-5" },
						{ at: 97, part: "part-6" },
						{ at: 160, part: "part-8" },
						{ at: 171, part: "part-1" },
					],
				},
			}),
		);
		const reasonsOf = (collapsedTypeName: string | null) =>
			fitWindow(boxed, "document-window", collapsedTypeName)
				.checks.map(({ reason }) => reason)
				.filter((reason) => reason?.endsWith("in a window with no close box"));
		const CUT =
			"a title that fills its bar is cut elsewhere, in a window with no close box";
		const ROLLED_UP = "some pixels differ, in a window with no close box";
		expect(reasonsOf(null)).toEqual([CUT, CUT]);
		expect(reasonsOf("collapsed-side-utility")).toEqual([
			CUT,
			CUT,
			ROLLED_UP,
			ROLLED_UP,
		]);
	});

	it("fits the frames of a window whose collapsed form alone has pieces for boxes", () => {
		const { lacking, active } = fitWindow(
			withBoxPieces(source, ["collapsed-document-window"]),
			"document-window",
			"collapsed-document-window",
		);
		expect(lacking).toHaveLength(7);
		const [close] = lacking ?? [];
		expect(close.lacks).toEqual(["close"]);
		expect(close.active?.top).toEqual(active?.top);
		expect(close.collapsed?.active.top.lead?.length).toBe(57);
	});

	it("draws the upright sides over a title bar whose own ends are shorter", () => {
		const { active, checks } = fitWindow(
			withTallSides(source),
			"document-window",
			null,
		);
		expect(checks).toEqual([EXACT_BUT_FULL, EXACT_BUT_FULL]);
		const { lead, trail, before, after } = active?.top ?? {};
		expect([lead, before?.lead, after?.trail, trail]).toMatchObject([
			{ length: 3 },
			{ length: 5 },
			{ length: 5 },
			{ length: 3 },
		]);
	});

	it("draws the upright sides over a bar with no title", () => {
		const untitled = withTallSidesUntitled(source);
		const { active, checks } = fitWindow(untitled, "document-window", null);
		expect(active?.top.title).toBeNull();
		expect(checks).toEqual([EXACT, EXACT]);
		expect(active?.top.before).toMatchObject({
			lead: { length: 5 },
			trail: { length: 5 },
		});
	});

	it("draws a bar with no title without the upright sides where it is rolled up", () => {
		// The page draws such a bar anew, and not as it is open.
		const { checks } = fitWindow(
			withTallSidesUntitled(source),
			"document-window",
			"collapsed-side-utility",
		);
		expect(checks).toEqual([EXACT, EXACT, EXACT, EXACT]);
	});

	it("says why a window fits worse without a box than the whole one does", () => {
		// Two tiled fills are never exact, and without the box nothing parts them.
		const parted = withWindow("document-window", ({ edges, parts }) => ({
			parts: { "part-0": parts["part-0"], "part-4": parts["part-4"] },
			edges: edges && {
				...edges,
				top: [
					{ at: 0, part: "part-0" },
					{ at: 40, part: "part-1" },
					{ at: 60, part: "part-11" },
					{ at: 80, part: "part-2" },
					{ at: 100, part: "part-11" },
					{ at: 171, part: "part-1" },
				],
			},
		}));
		const { checks } = fitWindow(parted, "document-window", null);
		expect(checks.map(({ reason }) => reason)).toEqual([
			...["active", "inactive"].map(
				() => "its tiled fills are drawn stretched",
			),
			...["active", "inactive"].map(
				() =>
					"its pieces are in an order the model does not have, in a window with no close box",
			),
		]);
	});

	it("falls back when the cell list changes with the size", () => {
		const compose = vi.mocked(composeWindowChrome);
		const original = compose.getMockImplementation();
		if (!original) throw new Error("no compositor");
		compose.mockImplementation((...args) => {
			const chrome = original(...args);
			return args[2] === 520
				? { ...chrome, placement: chrome.placement.slice(1) }
				: chrome;
		});
		try {
			expect(() =>
				sampleWindow(source, "document-window", "active", false),
			).toThrow("the cell list changes with the window size");
			const { active, inactive, checks } = fitWindow(
				source,
				"document-window",
				null,
			);
			const reason = "its pieces change with the window's size";
			for (const state of [active, inactive]) {
				if (!state) throw new Error("no model");
				const { top, bottom, left, right } = state;
				for (const side of [top, bottom, left, right])
					expect(side?.approximate).toBe(reason);
				for (const side of [top.before, top.after, bottom, left, right]) {
					expect(side?.fills).toHaveLength(1);
					expect(side?.fills[0].mode).toBe("tile");
					expect(side?.between).toEqual([]);
				}
				expect(top.title).toMatchObject({ capBefore: null, capAfter: null });
			}
			expect(checks).toMatchObject([
				{ status: "approximate", reason },
				{ status: "approximate", reason },
			]);
		} finally {
			compose.mockImplementation(original);
		}
	});

	it("does not hide another error of the compositor", () => {
		const broken = withWindow("document-window", () => ({ parts: {} }));
		expect(() => fitWindow(broken, "document-window", null)).toThrow();
	});

	it("uses the active art for a state the scheme has no art for", () => {
		const whole = fitWindow(source, "document-window", null);
		const model = fitWindow(
			withoutArt("document-window", "inactive"),
			"document-window",
			null,
		);
		expect(model.inactive).toBeNull();
		expect(model.active).toEqual(whole.active);
		expect(model.checks).toEqual([
			EXACT,
			note("the scheme has no inactive art for this window"),
		]);
	});

	it("uses the inactive art where the scheme has no active art", () => {
		const whole = fitWindow(source, "dialog", null);
		const model = fitWindow(withoutArt("dialog", "active"), "dialog", null);
		expect(model.active).toEqual(whole.inactive);
		expect(model.inactive).toBeNull();
		expect(model.checks).toEqual([
			EXACT,
			note("the scheme has no active art for this window"),
		]);
	});

	it("uses the active art for a collapsed window with no inactive art", () => {
		const collapsed = "collapsed-document-window";
		const model = fitWindow(
			withoutArt(collapsed, "inactive"),
			"document-window",
			collapsed,
		);
		expect(model.collapsed?.active.insets.bottom).toBe(0);
		expect(model.collapsed?.inactive).toBeNull();
		expect(model.checks).toEqual([
			EXACT,
			EXACT,
			EXACT,
			note("the scheme has no inactive art for this window, collapsed"),
		]);
	});

	it("says so when the scheme has no art for the window at all", () => {
		const bare = withWindow("dialog", () => ({ chrome: {} }));
		expect(fitWindow(bare, "dialog", null)).toEqual({
			typeName: "dialog",
			builtIn: false,
			active: null,
			inactive: null,
			collapsed: null,
			checks: [note("the scheme has no art for this window")],
		});
	});

	it("models a built-in frame as no frame", () => {
		const builtIn = withWindow("document-window", () => ({
			model: "corner-sprite",
		}));
		expect(
			fitWindow(builtIn, "document-window", "collapsed-document-window"),
		).toEqual({
			typeName: "document-window",
			builtIn: true,
			active: null,
			inactive: null,
			collapsed: null,
			checks: [note("Kaleidoscope's built-in frame")],
		});
	});

	it("keeps a window's own frame when its collapsed form is built in", () => {
		const collapsed = "collapsed-document-window";
		const model = fitWindow(
			withWindow(collapsed, () => ({ model: "corner-sprite" })),
			"document-window",
			collapsed,
		);
		expect(model.builtIn).toBe(false);
		expect(model.active).not.toBeNull();
		expect(model.collapsed).toBeNull();
		expect(model.checks).toEqual([
			EXACT,
			EXACT,
			note("Kaleidoscope's built-in frame, collapsed"),
		]);
	});

	it("samples the collapsed form as collapsed", () => {
		// A collapsed type with a whole window's pieces: its sides have no length.
		const { windowTypes } = source.loaded.manifest;
		const collapsed = "collapsed-document-window";
		const model = fitWindow(
			withWindow(collapsed, () => windowTypes["document-window"]),
			"document-window",
			collapsed,
		);
		expect(model.active?.left).not.toBeNull();
		expect(model.collapsed?.active).toMatchObject({ left: null, right: null });
		expect(model.collapsed?.inactive).toMatchObject({
			left: null,
			right: null,
		});
	});
});

describe("orList", () => {
	it("names one, two or three", () => {
		expect(
			[["close"], ["close", "zoom"], ["close", "zoom", "collapse"]].map(orList),
		).toEqual(["close", "close or zoom", "close, zoom or collapse"]);
	});
});

describe("asPageDraws", () => {
	const picture = (width: number, height: number, alpha = 255): Image => {
		const image = createImage(width, height);
		image.data.fill(alpha);
		return image;
	};
	const run = (length: number, alpha?: number) => ({
		image: picture(length, 4, alpha),
		length,
	});
	const side = (modes: FillMode[], rest: Partial<Side> = {}): Side => ({
		lead: null,
		trail: null,
		between: modes.slice(1).map(() => run(2)),
		...rest,
		fills: modes.map((mode) => ({ image: picture(4, 4), mode, period: 4 })),
	});
	const plain = side(["solid"]);
	const frame = (change: Partial<FrameState>): FrameState => ({
		insets: { top: 4, right: 4, bottom: 4, left: 4 },
		barHeight: 4,
		titleRect: { x: 0, y: 0, w: 0, h: 0 },
		top: { lead: null, trail: null, before: plain, after: null, title: null },
		bottom: plain,
		left: plain,
		right: plain,
		widgets: [],
		...change,
	});
	const reasons = (change: Partial<FrameState>) => {
		const { top, bottom, left, right } = asPageDraws(frame(change));
		return [top, bottom, left, right].map((each) => each?.approximate);
	};
	const NONE = undefined;

	it("leaves a frame alone that the page draws as it is", () => {
		const state = frame({
			bottom: side(["tile"], { lead: run(3), trail: run(5) }),
			left: side(["stretch", "solid"]),
		});
		expect(asPageDraws(state)).toEqual(state);
	});

	it("stretches a tiled fill that shares its side", () => {
		const reason = "its tiled fills are drawn stretched";
		const both = side(["tile", "tile-end", "solid"]);
		const state = asPageDraws(
			frame({
				top: {
					lead: null,
					trail: null,
					before: plain,
					after: both,
					title: null,
				},
				bottom: both,
				left: both,
				right: { ...both, approximate: "it said so before" },
			}),
		);
		for (const each of [state.top.after, state.bottom, state.left, state.right])
			expect(each?.fills.map(({ mode }) => mode)).toEqual([
				"stretch",
				"stretch",
				"solid",
			]);
		expect(state.top.approximate).toBe(reason);
		expect(state.bottom?.approximate).toBe(reason);
		expect(state.left?.approximate).toBe(reason);
		expect(state.right?.approximate).toBe("it said so before");
	});

	it("says so when tiles run past the end the other side has", () => {
		const reason = "its tiles do not meet its shorter end";
		const tiled = (mode: FillMode, lead: number, trail: number) =>
			side([mode], { lead: run(lead), trail: run(trail) });
		// The pixels before a shorter end depend on the window's height.
		expect(
			reasons({ left: tiled("tile", 2, 3), right: tiled("tile", 9, 5) }),
		).toEqual([NONE, NONE, reason, NONE]);
		expect(
			reasons({
				left: tiled("tile-end", 9, 3),
				right: tiled("tile-end", 2, 5),
			}),
		).toEqual([NONE, NONE, NONE, reason]);
		// A side that is not tiled has no part in it.
		expect(
			reasons({
				left: tiled("tile", 2, 3),
				right: { ...plain, trail: run(5) },
			}),
		).toEqual([NONE, NONE, NONE, NONE]);
	});

	it("says so when a tiled top side shows through its ends", () => {
		const reason = "its tiles show through its ends";
		const topOf = (lead: number, trail = 255) => ({
			lead: run(3, lead),
			trail: run(3, trail),
			before: side(["tile"]),
			after: null,
			title: null,
		});
		const left = side(["tile"]);
		for (const top of [topOf(0), topOf(255, 0)])
			expect(reasons({ top, left })).toEqual([reason, NONE, NONE, NONE]);
		for (const change of [{ top: topOf(255), left }, { top: topOf(0) }])
			expect(reasons(change)).toEqual([NONE, NONE, NONE, NONE]);
	});
});
