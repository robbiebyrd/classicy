import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { CHECK_SIZES, checkFrameState } from "./check.ts";
import { type FrameState, fitFrameState } from "./models/frame.ts";
import { createImage, type Image, paste } from "./pixels.ts";
import { readScheme, type SchemeSource } from "./read.ts";
import {
	type FrameSamples,
	sampleWindow,
	type WindowStateName,
} from "./sample.ts";
import { syntheticSamples } from "./testing/syntheticFrame.ts";

const SIZES = ["405x300", "521x375", "200x120", "640x333"];

let source: SchemeSource;
beforeAll(async () => {
	source = await readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
});

/** The samples of a window the scheme has art for. */
function samplesOf(typeName: string, state: WindowStateName): FrameSamples {
	const collapsed = typeName.startsWith("collapsed-");
	const samples = sampleWindow(source, typeName, state, collapsed);
	if (!samples || "builtIn" in samples) throw new Error("no samples");
	return samples;
}

/** A picture of one color. */
const plain = (width: number, height: number, color: number[]): Image => {
	const image = createImage(width, height);
	for (let i = 0; i < width * height; i++) image.data.set(color, i * 4);
	return image;
};

describe("checkFrameState", () => {
	it("finds the fixture's document window exact", () => {
		expect(CHECK_SIZES.map((size) => size.join("x"))).toEqual(SIZES);
		for (const state of ["active", "inactive"] as const) {
			const samples = samplesOf("document-window", state);
			expect(checkFrameState(fitFrameState(samples), samples)).toEqual({
				status: "exact",
				differingPixels: 0,
				checkedSizes: SIZES,
			});
		}
	});

	it("finds every window of the fixture exact, collapsed or not", () => {
		for (const typeName of [
			"collapsed-document-window",
			"movable-modal",
			"dialog",
			"alert",
			"movable-alert",
			"titled-utility-window",
			"collapsed-titled-utility",
		])
			for (const state of ["active", "inactive"] as const) {
				const samples = samplesOf(typeName, state);
				const check = checkFrameState(fitFrameState(samples), samples);
				expect([typeName, state, check]).toEqual([
					typeName,
					state,
					{ status: "exact", differingPixels: 0, checkedSizes: SIZES },
				]);
			}
	});

	it("counts the pixels of a model that is wrong", () => {
		const samples = samplesOf("document-window", "active");
		const model = fitFrameState(samples);
		const { bottom } = model;
		if (!bottom) throw new Error("no bottom side");
		const [fill] = bottom.fills;
		const { width, height } = fill.image;
		const wrong: FrameState = {
			...model,
			bottom: {
				...bottom,
				fills: [{ ...fill, image: plain(width, height, [255, 0, 255, 255]) }],
			},
		};
		// The bottom fill is 14 pixels high, and as long as the window less its
		// two runs, 26 pixels: 395, 511, 190 and 630.
		expect(checkFrameState(wrong, samples)).toEqual({
			status: "approximate",
			differingPixels: 14 * (395 + 511 + 190 + 630),
			checkedSizes: SIZES,
		});
	});

	it("leaves out what is drawn in the content area and in the title's text", () => {
		const samples = samplesOf("document-window", "active");
		const painted: FrameSamples = {
			...samples,
			compose: (...args) => {
				const composed = samples.compose(...args);
				const { image, insets, titleRect } = composed;
				const { width, height } = image;
				const { top, right, bottom, left } = insets;
				const content = plain(
					width - left - right,
					height - top - bottom,
					[255, 0, 255, 255],
				);
				paste(image, content, left, top);
				const text = plain(titleRect.w, titleRect.h, [255, 0, 255, 255]);
				paste(image, text, titleRect.x, titleRect.y);
				return composed;
			},
		};
		expect(checkFrameState(fitFrameState(samples), painted)).toEqual({
			status: "exact",
			differingPixels: 0,
			checkedSizes: SIZES,
		});
	});

	it("reports a side that did not fit with its reason, whatever the count", () => {
		const samples = samplesOf("document-window", "active");
		const model = fitFrameState(samples);
		for (const edge of ["top", "bottom", "left", "right"] as const) {
			const side = model[edge];
			if (!side) throw new Error(`no ${edge} side`);
			const state = { ...model, [edge]: { ...side, approximate: "a reason" } };
			expect(checkFrameState(state, samples)).toEqual({
				status: "approximate",
				differingPixels: 0,
				checkedSizes: SIZES,
				reason: "a reason",
			});
		}
	});

	it("counts the pixels where a browser stretches a fill another way", () => {
		const samples = syntheticSamples({
			bottom: [
				{ kind: "lead", length: 6, pixels: "ramp" },
				{ kind: "grow", length: 7, pixels: "ramp", mode: "stretch" },
				{ kind: "trail", length: 9, pixels: "ramp" },
			],
		});
		// The fill's lengths are the full widths, 11 more than the content's,
		// less 15; the two ways of sampling differ in some of its columns.
		const differing = [401, 517, 196, 636].map((length) => {
			let columns = 0;
			for (let x = 0; x < length; x++)
				if (
					Math.floor((x * 7) / length) !== Math.floor(((x + 0.5) * 7) / length)
				)
					columns++;
			return columns;
		});
		expect(differing).toEqual([3, 3, 0, 3]);
		expect(checkFrameState(fitFrameState(samples), samples)).toEqual({
			status: "approximate",
			differingPixels: 8 * 9,
			checkedSizes: SIZES,
		});
	});
});
