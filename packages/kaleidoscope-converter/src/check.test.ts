import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
	CHECK_SIZES,
	checkDrawn,
	checkFrameState,
	tryCompose,
	UNCHECKED_REASON,
} from "./check.ts";
import { drawFrameState } from "./models/drawFrame.ts";
import { type FrameState, fitFrameState } from "./models/frame.ts";
import { createImage, differingPixels, type Image, paste } from "./pixels.ts";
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

	it("checks a frame that collapses in width at the width 0", () => {
		const samples = syntheticSamples({
			insets: { top: 5, right: 0, bottom: 5, left: 13 },
			collapses: "width",
			left: [
				{ kind: "lead", length: 10, pixels: "ramp" },
				{ kind: "grow", length: 1, pixels: "solid" },
				{ kind: "trail", length: 12, pixels: "ramp" },
			],
		});
		const model = fitFrameState(samples);
		const compose = vi.fn(samples.compose);
		expect(checkFrameState(model, { ...samples, compose })).toEqual({
			status: "exact",
			differingPixels: 0,
			checkedSizes: SIZES,
		});
		// Each size is drawn once for each title it is checked with.
		const eachTitle = <T>(sizes: T[]) => sizes.flatMap((size) => [size, size]);
		expect(compose.mock.calls.map(([w, h]) => [w, h])).toEqual(
			eachTitle([
				[0, 300],
				[0, 375],
				[0, 120],
				[0, 333],
			]),
		);
		expect(
			compose.mock.results.map(({ value }) => [
				value.fullWidth,
				value.fullHeight,
			]),
		).toEqual(
			eachTitle([
				[13, 310],
				[13, 385],
				[13, 130],
				[13, 343],
			]),
		);

		// Every row of the side is compared, the first and the last too.
		const { left } = model;
		if (!left?.lead || !left.trail) throw new Error("no left side");
		const magenta = (length: number) => ({
			image: plain(13, length, [255, 0, 255, 255]),
			length,
		});
		const wrong = {
			...model,
			left: { ...left, lead: magenta(10), trail: magenta(12) },
		};
		expect(checkFrameState(wrong, samples)).toMatchObject({
			status: "approximate",
			differingPixels: 4 * 13 * (10 + 12),
		});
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

	it("finds a title of odd width that is a pixel off", () => {
		const samples = samplesOf("document-window", "active");
		const model = fitFrameState(samples);
		const { title } = model.top;
		if (!title) throw new Error("no title");
		const off: FrameState = {
			...model,
			top: { ...model.top, title: { ...title, lean: title.lean - 1 } },
		};
		// An even title is in its place all the same, at every size.
		for (const [width, height] of CHECK_SIZES) {
			const { image, insets, titleRect } = samples.compose(width, height);
			const content = { x: insets.left, y: insets.top, w: width, h: height };
			const drawn = drawFrameState(off, width, height, titleRect.w);
			expect(differingPixels(drawn, image, [content, titleRect])).toBe(0);
		}
		const check = checkFrameState(off, samples);
		expect(check).toMatchObject({
			status: "approximate",
			checkedSizes: SIZES,
		});
		expect(check.differingPixels).toBeGreaterThan(0);
	});

	it("finds a title too long for its bar that is cut in another place", () => {
		const samples = samplesOf("document-window", "active");
		const model = fitFrameState(samples);
		// As a scheme that keeps more of the bar free of a title that is cut.
		const shorter: FrameSamples = {
			...samples,
			compose: (width, height, extra) =>
				samples.compose(width, height, {
					...extra,
					...((extra?.titleWidthPx ?? 0) >= width ? { titleWidthPx: 60 } : {}),
				}),
		};
		expect(checkFrameState(model, samples).status).toBe("exact");
		const check = checkFrameState(model, shorter);
		expect(check.status).toBe("approximate");
		expect(check.differingPixels).toBeGreaterThan(0);
		expect(check.reason).toBe("a title that fills its bar is cut elsewhere");
	});

	it("finds a title that just fits its bar and is cut all the same", () => {
		const samples = samplesOf("document-window", "active");
		const roomOf = (width: number, height: number) =>
			samples.compose(width, height, { titleWidthPx: width }).titleRect.w;
		// As a scheme that centers it first, and then cuts what is past the end.
		const cut: FrameSamples = {
			...samples,
			compose: (width, height, extra) => {
				const title = extra?.titleWidthPx ?? 60;
				const fits = title === roomOf(width, height);
				return samples.compose(width, height, {
					...extra,
					titleWidthPx: fits ? title - 1 : title,
				});
			},
		};
		const check = checkFrameState(fitFrameState(samples), cut);
		expect(check.status).toBe("approximate");
		expect(check.differingPixels).toBeGreaterThan(0);
		expect(check.reason).toBe("a title that fills its bar is cut elsewhere");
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

describe("checkDrawn", () => {
	const blue = (width: number, height: number) =>
		plain(width, height, [0, 0, 255, 255]);
	const sizes = [
		[97, 27],
		[30, 12],
	] as const;

	it("gives nothing without a drawing to compare with", () => {
		expect(checkDrawn(blue, () => null, sizes)).toBeNull();
		expect(
			checkDrawn(blue, (w, h) => (w === 97 ? blue(w, h) : null), sizes),
		).toBeNull();
		expect(UNCHECKED_REASON).toBe(
			"Scriptoscope has no drawing to check it against",
		);
	});

	it("is exact when every pixel agrees at every size", () => {
		expect(checkDrawn(blue, blue, sizes)).toEqual({
			status: "exact",
			differingPixels: 0,
			checkedSizes: ["97x27", "30x12"],
		});
	});

	it("is approximate with the pixels that differ at all the sizes", () => {
		const spotted = (width: number, height: number) => {
			const image = blue(width, height);
			image.data.set([255, 0, 0, 255], (width + 3) * 4);
			return image;
		};
		expect(checkDrawn(blue, spotted, sizes)).toEqual({
			status: "approximate",
			differingPixels: 2,
			checkedSizes: ["97x27", "30x12"],
		});
	});
});

describe("tryCompose", () => {
	it("reads a compositor that fails as no drawing", async () => {
		const pixels = { width: 1, height: 2, data: [1, 2, 3, 255, 5, 6, 7, 255] };
		const image = await tryCompose(() => pixels);
		// In the scheme's colors: `fromDrawing`.
		expect(image).toEqual({
			width: 1,
			height: 2,
			data: new Uint8ClampedArray([0, 1, 1, 255, 2, 2, 3, 255]),
		});
		expect(await tryCompose(async () => pixels)).toEqual(image);
		expect(
			await tryCompose(() => {
				throw new Error("document is not defined");
			}),
		).toBeNull();
		expect(
			await tryCompose(() => Promise.reject(new Error("no canvas"))),
		).toBeNull();
	});
});
