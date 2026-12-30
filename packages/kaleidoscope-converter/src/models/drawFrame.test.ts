import { readFileSync } from "node:fs";
import type { WindowType } from "@khawkins98/scriptoscope";
import { beforeAll, describe, expect, it } from "vitest";
import {
	createImage,
	crop,
	differingPixels,
	equalImages,
	type Image,
} from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { type Composition, sampleWindow } from "../sample.ts";
import { withAddedWindowType } from "../testing/sources.ts";
import {
	type SyntheticCell,
	type SyntheticSpec,
	syntheticSamples,
} from "../testing/syntheticFrame.ts";
import { drawFrameState } from "./drawFrame.ts";
import { type FillMode, type FrameState, fitFrameState } from "./frame.ts";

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

/** A frame with every kind of piece, but no stretched fill. */
const SPEC: SyntheticSpec = {
	top: [
		cell("lead", 10),
		cell("grow", 7, "tile-end"),
		cell("float", 3),
		cell("plate", 1),
		cell("float", 5),
		cell("grow", 4, "tile"),
		cell("trail", 12),
	],
	lean: -9,
	bottom: [
		cell("lead", 6),
		cell("grow", 5, "tile"),
		cell("float", 8),
		cell("grow", 1),
		cell("float", 2),
		cell("grow", 7, "tile-end"),
		cell("trail", 9),
	],
	left: [cell("grow", 6, "tile-end")],
	right: [cell("lead", 4), cell("grow", 5, "tile"), cell("trail", 7)],
};

const pixel = (image: Image, x: number, y: number) => [
	...image.data.slice((y * image.width + x) * 4, (y * image.width + x + 1) * 4),
];

/** The pixels of a drawing that are not Scriptoscope's, under the masks. */
const wrongPixels = (
	drawn: Image,
	{ image, insets, fullWidth, fullHeight, titleRect }: Composition,
) =>
	differingPixels(drawn, image, [
		{
			x: insets.left,
			y: insets.top,
			w: fullWidth - insets.left - insets.right,
			h: fullHeight - insets.top - insets.bottom,
		},
		titleRect,
	]);

/** A picture whose columns are the given reds; a negative one is clear. */
const columns = (reds: number[], height: number): Image => {
	const image = createImage(reds.length, height);
	for (let y = 0; y < height; y++)
		for (const [x, red] of reds.entries())
			if (red >= 0) image.data.set([red, 0, 0, 255], (y * reds.length + x) * 4);
	return image;
};

/** The reds of a picture's first row; -1 where it is clear. */
const reds = (image: Image) =>
	Array.from({ length: image.width }, (_, x) => {
		const [red, , , alpha] = pixel(image, x, 0);
		return alpha === 0 ? -1 : red;
	});

/** A frame that is a top side one pixel high, with no other side. */
const barOf = (top: Partial<FrameState["top"]>): FrameState => ({
	insets: { top: 1, right: 0, bottom: 0, left: 0 },
	barHeight: 1,
	titleRect: { x: 0, y: 0, w: 0, h: 0 },
	top: {
		lead: null,
		trail: null,
		before: null,
		after: null,
		title: null,
		...top,
	},
	bottom: null,
	left: null,
	right: null,
	widgets: [],
});

const run = (...pixels: number[]) => ({
	image: columns(pixels, 1),
	length: pixels.length,
});
const fill = (mode: FillMode, ...pixels: number[]) => ({
	image: columns(pixels, 1),
	mode,
	period: pixels.length,
});
const sideOf = (...fills: ReturnType<typeof fill>[]) => ({
	lead: null,
	trail: null,
	fills,
	between: fills.slice(1).map(() => run(99)),
});

describe("drawFrameState", () => {
	it("draws a synthetic frame it was fitted from, at the fitted size", () => {
		const samples = syntheticSamples(SPEC);
		const state = fitFrameState(samples);
		const drawn = drawFrameState(state, 300, 200, 60);
		expect([drawn.width, drawn.height]).toEqual([311, 228]);
		expect(wrongPixels(drawn, samples.a)).toBe(0);
		expect(wrongPixels(drawFrameState(state, 300, 200, 90), samples.wide)).toBe(
			0,
		);
	});

	it("draws it at a size it was not fitted from", () => {
		const samples = syntheticSamples(SPEC);
		const state = fitFrameState(samples);
		for (const [width, height, title] of [
			[405, 300, 60],
			[404, 299, 60],
			[403, 298, 71],
			[404, 299, 71],
		]) {
			const composed = samples.compose(width, height, { titleWidthPx: title });
			const drawn = drawFrameState(state, width, height, title);
			expect(wrongPixels(drawn, composed)).toBe(0);
		}
	});

	it("draws a frame of no content width as its sides at full height", () => {
		const samples = syntheticSamples({
			insets: { top: 5, right: 4, bottom: 6, left: 13 },
			collapses: "width",
			left: [
				cell("lead", 10),
				cell("grow", 1),
				cell("float", 10),
				cell("grow", 1),
				cell("trail", 12),
			],
			right: [cell("lead", 3), cell("grow", 5, "tile"), cell("trail", 7)],
		});
		const state = fitFrameState(samples);
		for (const [height, composed] of [
			[200, samples.a],
			[340, samples.b],
			[301, samples.compose(405, 301)],
		] as const) {
			const drawn = drawFrameState(state, 0, height, 60);
			expect([drawn.width, drawn.height]).toEqual([13 + 4, 5 + height + 6]);
			expect(equalImages(drawn, composed.image)).toBe(true);
			// The sides start and end with the frame.
			expect(pixel(drawn, 0, 0)[3]).toBe(255);
			expect(pixel(drawn, 16, drawn.height - 1)[3]).toBe(255);
		}
	});

	it("leaves the content area and the title's text clear", () => {
		const samples = syntheticSamples(SPEC);
		const drawn = drawFrameState(fitFrameState(samples), 300, 200, 60);
		const isClear = (image: Image) =>
			equalImages(image, createImage(image.width, image.height));
		const { titleRect } = samples.a;
		expect(isClear(crop(drawn, { x: 5, y: 20, w: 300, h: 200 }))).toBe(true);
		expect(isClear(crop(drawn, titleRect))).toBe(true);
		// The plate shows above the text, and the caps beside it.
		const { x, y, w } = titleRect;
		expect(pixel(drawn, x, y - 1)[3]).toBe(255);
		expect(pixel(drawn, x - 1, y)[3]).toBe(255);
		expect(pixel(drawn, x + w, y)[3]).toBe(255);
	});

	it("draws a title at the start of the bar right after the lead run", () => {
		const samples = syntheticSamples({
			top: [
				cell("lead", 10),
				cell("plate", 1),
				cell("float", 5),
				cell("grow", 4),
				cell("trail", 12),
			],
		});
		const state = fitFrameState(samples);
		expect(state.top.title?.anchor).toBe("start");
		expect(
			wrongPixels(
				drawFrameState(state, 405, 300, 60),
				samples.compose(405, 300),
			),
		).toBe(0);
	});

	it.each([
		["centered", [cell("grow", 1), cell("float", 9), cell("grow", 1)]],
		["at the start", []],
	])("cuts a title %s before the fixed pieces between the fills beside it", (_, before) => {
		const samples = syntheticSamples({
			top: [
				cell("lead", 10),
				...before,
				cell("plate", 1),
				cell("float", 5),
				cell("grow", 1),
				cell("float", 40),
				cell("grow", 1),
				cell("trail", 12),
			],
		});
		const state = fitFrameState(samples);
		expect(state.top.approximate).toBeUndefined();
		for (let title = 10; title <= 240; title += 1) {
			const composed = samples.compose(200, 20, { titleWidthPx: title });
			const drawn = drawFrameState(state, 200, 20, title);
			expect([title, wrongPixels(drawn, composed)]).toEqual([title, 0]);
		}
	});

	it("samples a stretched fill at pixel centers, as a browser does", () => {
		const state = barOf({ before: sideOf(fill("stretch", 1, 2, 3)) });
		// By floor(x * period / length) it would be 1 1 1 2 2 2 3 3 at 8.
		expect(reds(drawFrameState(state, 5, 0, 0))).toEqual([1, 1, 2, 3, 3]);
		expect(reds(drawFrameState(state, 8, 0, 0))).toEqual([
			1, 1, 1, 2, 2, 3, 3, 3,
		]);
	});

	it("draws no fill under a run, whose clear pixels stay clear", () => {
		const state = barOf({
			lead: run(10, -1),
			trail: run(-1, 20),
			before: {
				...sideOf(fill("tile", 1, 2), fill("tile-end", 3, 4)),
				between: [run(-1)],
			},
		});
		expect(reds(drawFrameState(state, 12, 0, 0))).toEqual([
			10, -1, 1, 2, 1, -1, 3, 4, 3, 4, -1, 20,
		]);
	});

	it.each([
		["before", -12, [10, 99, 5, 5, 3, 3, 3, 3, 20]],
		["after", 12, [10, 1, 1, 1, 1, 5, 5, 99, 20]],
	])("draws the fixed piece %s a title that leans over its place", (at, lean, drawn) => {
		const side = (mark: string, ...reds: number[]) => {
			const fills = reds.map((red) => fill("solid", red));
			return sideOf(...(at === mark ? fills : fills.slice(0, 1)));
		};
		const state = barOf({
			lead: run(10),
			trail: run(20),
			before: side("before", 1, 2),
			after: side("after", 3, 4),
			title: {
				anchor: "center",
				lean,
				capBefore: null,
				capAfter: null,
				plate: fill("solid", 5),
			},
		});
		expect(reds(drawFrameState(state, 9, 0, 2))).toEqual(drawn);
	});

	it("keeps the title between the runs where the lean is more than the free space", () => {
		const state = (lean: number) =>
			barOf({
				lead: run(10),
				trail: run(20),
				before: sideOf(fill("solid", 1)),
				after: sideOf(fill("solid", 2)),
				title: {
					anchor: "center",
					lean,
					capBefore: run(30),
					capAfter: run(40),
					plate: fill("solid", 5),
				},
			});
		const draw = (lean: number, width: number) =>
			reds(drawFrameState(state(lean), width, 0, 2));
		expect(draw(0, 9)).toEqual([10, 1, 30, 5, 5, 40, 2, 2, 20]);
		expect(draw(-12, 9)).toEqual([10, 30, 5, 5, 40, 2, 2, 2, 20]);
		expect(draw(12, 9)).toEqual([10, 1, 1, 1, 30, 5, 5, 40, 20]);
		// With no room for the title's whole width, the title is narrower.
		expect(draw(0, 5)).toEqual([10, 30, 5, 40, 20]);
	});
});

describe("the place of a title, against Scriptoscope", () => {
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

	/** The movable modal with a lead of `lead` pixels: its trail has 66. */
	const withLead =
		(lead: number, insetLeft = 8) =>
		(type: WindowType): WindowType => {
			const { edges, parts } = type;
			if (!edges) throw new Error("no edges");
			return {
				...type,
				parts: {
					...parts,
					"part-0": { ...parts["part-0"], rect: [insetLeft, 36, 163, 37] },
				},
				edges: {
					...edges,
					top: edges.top.map((border) =>
						border.at === 78 ? { ...border, at: lead } : border,
					),
				},
			};
		};

	/**
	 * The title's start from the exact middle of the content, in halves of a
	 * pixel, by the parity of the content's width and of the title's. With more
	 * fixed pieces before the title than after it, an odd title's half is
	 * rounded down, and up in any other bar.
	 */
	const MORE_BEFORE = { "0,0": 0, "0,1": 1, "1,0": -1, "1,1": 0 };
	const NOT_MORE = { "0,0": 0, "0,1": -1, "1,0": -1, "1,1": -2 };

	it.each<
		[
			name: string,
			typeName: string,
			change: ((type: WindowType) => WindowType) | null,
			halves: Record<string, number>,
			lean: number,
		]
	>([
		["a document window", "document-window", null, MORE_BEFORE, -12],
		["a movable modal", "movable-modal", null, MORE_BEFORE, -12],
		["a utility window", "titled-utility-window", null, MORE_BEFORE, -10],
		["a longer trail", "longer-trail", withLead(64), NOT_MORE, 1],
		["equal ends", "equal-ends", withLead(66), NOT_MORE, -1],
		["one side thicker", "thicker", withLead(78, 9), MORE_BEFORE, -11],
		[
			"one side thicker and a longer trail",
			"thicker-longer-trail",
			withLead(64, 9),
			NOT_MORE,
			2,
		],
	])("puts it where the scheme does, whatever is odd: %s", (_, typeName, change, halves, lean) => {
		const samples = sampleWindow(
			change
				? withAddedWindowType(source, typeName, "movable-modal", change)
				: source,
			typeName,
			"active",
			false,
		);
		if (!samples || "builtIn" in samples) throw new Error("no samples");
		const state = fitFrameState(samples);
		expect(state.top.approximate).toBeUndefined();
		expect(state.top.title?.lean).toBe(lean);
		for (const width of [300, 301, 404, 405, 640])
			for (const title of [46, 47, 60, 61]) {
				const composed = samples.compose(width, 20, { titleWidthPx: title });
				const { insets, titleRect } = composed;
				expect([
					width,
					title,
					2 * (titleRect.x - insets.left) - (width - title),
				]).toEqual([width, title, halves[`${width % 2},${title % 2}`]]);
				const drawn = drawFrameState(state, width, 20, title);
				expect([width, title, wrongPixels(drawn, composed)]).toEqual([
					width,
					title,
					0,
				]);
			}
	});
});
