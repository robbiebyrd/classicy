import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
	createImage,
	crop,
	equalImages,
	type Image,
	paste,
	type Rect,
} from "../pixels.ts";
import { readScheme } from "../read.ts";
import { type FrameSamples, sampleWindow } from "../sample.ts";
import {
	type SyntheticCell,
	type SyntheticSpec,
	syntheticSamples,
} from "../testing/syntheticFrame.ts";
import {
	classifyCells,
	type FillMode,
	fillLengths,
	fillMode,
	fitFrameState,
} from "./frame.ts";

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
		// 311 - 10 - 60 - 12 is 229 free pixels: 114 before the title.
		expect(cells.map((each) => [each.a.x, each.a.w])).toEqual([
			[0, 10],
			[10, 114],
			[124, 60],
			[184, 115],
			[299, 12],
		]);
		expect(cells[2].wide).toEqual({ x: 109, y: 0, w: 90, h: 20 });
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
			["grow", 0, 125],
			["plate", 125, 60],
			["grow", 185, 126],
		]);
	});

	it("classifies a fixed cell beside the plate as float", () => {
		expect(kindsOf(syntheticSamples({ top: CAPPED }), "top")).toEqual([
			["lead", 0, 10],
			["grow", 10, 110],
			["float", 120, 3],
			["plate", 123, 60],
			["float", 183, 5],
			["grow", 188, 111],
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
	});

	it("returns null for a cell that no way of filling draws", () => {
		const samples = syntheticSamples({ bottom: [cell("grow", 7)] });
		const [bottom] = samples.cells;
		expect(fillMode(samples.a.image, samples.template, bottom, "x")).toBe(
			"tile",
		);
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
		expect(titleRect).toEqual({ x: 123, y: 3, w: 60, h: 14 });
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
				crop(samples.a.image, { x: 183, y: 0, w: 5, h: 20 }),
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
		[0, [110, 111], [111, 111], 0],
		[-12, [104, 117], [105, 117], -12],
		[7, [114, 107], [114, 108], 7],
	])("measures the title's lean from the even and the odd width and keeps the larger (%i)", (lean, inA, inOdd, measured) => {
		const samples = syntheticSamples({ lean, top: CAPPED });
		const [, before, , , , after] = samples.cells;
		expect([before.a.w, after.a.w]).toEqual(inA);
		expect([before.odd.w, after.odd.w]).toEqual(inOdd);
		expect(fitFrameState(samples).top.title?.lean).toBe(measured);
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
		[
			"takes two thirds",
			(free, count) => {
				const first = count === 2 ? Math.floor((free * 2) / 3) : free;
				return [first, free - first].slice(0, count);
			},
		],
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
		expect(bottom?.fills).toHaveLength(2);
		expect(bottom?.between).toMatchObject([{ length: 6 }]);
		expect(top.approximate).toBe(reason);
		expect(top.after?.fills).toHaveLength(2);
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
			fills: [],
			between: [],
			approximate: reason,
		});

		// The first piece follows neither end, and no fill is before it.
		const loose = syntheticSamples({ bottom: [cell("lead", 6), adjacent[0]] });
		loose.cells[0].b.x += 1;
		expect(fitFrameState(loose).bottom).toMatchObject({
			fills: [],
			approximate: reason,
		});

		const plate = cell("plate", 1);
		for (const top of [
			[...adjacent, plate, adjacent[0]],
			[adjacent[0], plate, ...adjacent],
		])
			expect(fitFrameState(syntheticSamples({ top })).top).toMatchObject({
				before: null,
				after: null,
				title: null,
				approximate: reason,
			});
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
		expect(top).toMatchObject({
			before: null,
			after: null,
			title: null,
			approximate: reason,
		});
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
			fills: [],
			between: [],
			approximate: "its pieces are in an order the model does not have",
		});

		const fill = syntheticSamples({ bottom });
		fill.a.image.data[at(fill, 100)] ^= 1;
		expect(fitFrameState(fill).bottom).toMatchObject({
			lead: { length: 6 },
			fills: [{ mode: "tile", period: 7 }],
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
			const { edge, src, a, b, wide, odd } = each;
			return {
				edge,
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

	it("fits every window of the Reference scheme", async () => {
		const source = await readScheme(
			new Uint8Array(
				readFileSync(
					new URL(
						"../../test/fixtures/scriptoscope-reference/scheme.rsrc",
						import.meta.url,
					),
				),
			),
		);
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
});
