import { describe, expect, it } from "vitest";
import { createImage, equalImages, type Image } from "../pixels.ts";
import { drawFill, fillLayer } from "./fills.ts";
import type { Fill, FillMode } from "./frame.ts";

const PERIOD = 4;
const THICKNESS = 3;

/** A picture whose steps along the axis have the given reds. */
const ramp = (reds: number[], axis: "x" | "y", thickness = THICKNESS) => {
	const image =
		axis === "x"
			? createImage(reds.length, thickness)
			: createImage(thickness, reds.length);
	for (let y = 0; y < image.height; y++)
		for (let x = 0; x < image.width; x++) {
			const [along, across] = axis === "x" ? [x, y] : [y, x];
			image.data.set([reds[along], across, 0, 255], (y * image.width + x) * 4);
		}
	return image;
};

const fillOf = (mode: FillMode, axis: "x" | "y"): Fill => ({
	image: ramp([10, 20, 30, 40], axis),
	mode,
	period: PERIOD,
});

const steps = (length: number, step: (x: number) => number) =>
	Array.from({ length }, (_, x) => 10 * (step(x) + 1));

/** The step of the picture at each pixel, by the rules of the page. */
const RULES: [FillMode, (x: number, length: number) => number][] = [
	["solid", () => 0],
	["tile", (x) => x % 4],
	["tile-end", (x, length) => (((x - length) % 4) + 4) % 4],
	// A pixel's center on the line between two steps takes the first.
	["stretch", (x, length) => Math.ceil(((x + 0.5) * 4) / length) - 1],
];
const CASES = RULES.flatMap(([mode, rule]) =>
	[7, 40, 41].map((length) => ({ mode, length, rule })),
);

const pixel = (image: Image, x: number, y: number) => [
	...image.data.slice((y * image.width + x) * 4, (y * image.width + x + 1) * 4),
];

describe("drawFill", () => {
	it.each(CASES)("draws $mode over $length pixels", ({
		mode,
		length,
		rule,
	}) => {
		const reds = steps(length, (x) => rule(x, length));
		for (const axis of ["x", "y"] as const)
			expect(
				equalImages(
					drawFill(fillOf(mode, axis), length, THICKNESS, axis),
					ramp(reds, axis),
				),
			).toBe(true);
	});

	it("starts and ends its tiles where the page does", () => {
		const reds = (mode: FillMode) => {
			const drawn = drawFill(fillOf(mode, "x"), 7, 1, "x");
			return Array.from({ length: 7 }, (_, x) => pixel(drawn, x, 0)[0]);
		};
		expect(reds("tile")).toEqual([10, 20, 30, 40, 10, 20, 30]);
		expect(reds("tile-end")).toEqual([20, 30, 40, 10, 20, 30, 40]);
		expect(reds("stretch")).toEqual([10, 10, 20, 20, 30, 40, 40]);
	});

	it("takes the first of two steps where a pixel's center is between them", () => {
		// The centers are at steps 1 and 3 of the picture.
		const drawn = drawFill(fillOf("stretch", "x"), 2, 1, "x");
		expect([pixel(drawn, 0, 0)[0], pixel(drawn, 1, 0)[0]]).toEqual([10, 30]);
	});

	it("keeps the picture's thickness, cut or left clear beyond it", () => {
		const fill = fillOf("tile", "x");
		const thin = drawFill(fill, 5, 2, "x");
		expect([thin.width, thin.height]).toEqual([5, 2]);
		expect(pixel(thin, 4, 1)).toEqual([10, 1, 0, 255]);
		const thick = drawFill(fill, 5, 4, "x");
		expect([thick.width, thick.height]).toEqual([5, 4]);
		expect(pixel(thick, 4, 2)).toEqual([10, 2, 0, 255]);
		expect(pixel(thick, 4, 3)[3]).toBe(0);
	});
});

describe("fillLayer", () => {
	const layer = (mode: FillMode, axis: "x" | "y") =>
		fillLayer(fillOf(mode, axis), "url(a)", axis);

	it("repeats a tile from the start, and a tile-end from the end", () => {
		expect(layer("tile", "x")).toBe("url(a) 0 0 repeat-x");
		expect(layer("tile", "y")).toBe("url(a) 0 0 repeat-y");
		expect(layer("tile-end", "x")).toBe("url(a) 100% 0 repeat-x");
		expect(layer("tile-end", "y")).toBe("url(a) 0 100% repeat-y");
	});

	it("lays a solid and a stretched fill once over the whole stretch", () => {
		for (const mode of ["solid", "stretch"] as const) {
			expect(layer(mode, "x")).toBe("url(a) 0 0 / 100% 3px no-repeat");
			expect(layer(mode, "y")).toBe("url(a) 0 0 / 3px 100% no-repeat");
		}
	});

	it("lies on a part of its box", () => {
		const place = {
			start: "4px",
			end: "calc(100% - 5px)",
			length: "calc(100% - 9px)",
			across: "100%",
		};
		const placed = (mode: FillMode, axis: "x" | "y") =>
			fillLayer(fillOf(mode, axis), "url(a)", axis, place);
		expect(placed("tile", "x")).toBe("url(a) 4px 100% repeat-x");
		expect(placed("tile-end", "y")).toBe(
			"url(a) 100% calc(100% - 5px) repeat-y",
		);
		expect(placed("stretch", "x")).toBe(
			"url(a) 4px 100% / calc(100% - 9px) 3px no-repeat",
		);
	});
});
