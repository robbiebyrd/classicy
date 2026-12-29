import { describe, expect, it } from "vitest";
import { createImage, equalImages, type Image, paste } from "../pixels.ts";
import {
	type Arrows,
	arrowsOf,
	drawStrip,
	placeSprite,
	stripFromArt,
	withArrows,
} from "./strip.ts";

const draw = (
	width: number,
	height: number,
	colorAt: (x: number, y: number) => number[],
): Image => {
	const image = createImage(width, height);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++)
			image.data.set(colorAt(x, y), (y * width + x) * 4);
	return image;
};

/** The picture with its two axes exchanged. */
const turned = (image: Image): Image =>
	draw(image.height, image.width, (x, y) => {
		const at = (x * image.width + y) * 4;
		return [...image.data.slice(at, at + 4)];
	});

/** Every pixel of the art says which one it is. */
const art = (length: number) =>
	draw(length, 16, (x, y) => [x * 5, y * 10, 0, 255]);

/** The strip of `art(33)`: two ends of 16 pixels, and column 16 between. */
const strip33 = (length: number) =>
	draw(length, 16, (x, y) => {
		const column = x < 16 ? x : x < length - 16 ? 16 : 33 + x - length;
		return [column * 5, y * 10, 0, 255];
	});

describe("stripFromArt", () => {
	it("cuts square ends and a fill from a strip", () => {
		const strip = stripFromArt(art(33), "x");
		for (const end of [strip.lead, strip.trail])
			expect([end.width, end.height]).toEqual([16, 16]);
		expect(strip.fill).toMatchObject({ mode: "solid", period: 1 });
		expect([strip.fill.image.width, strip.fill.image.height]).toEqual([1, 16]);
		expect(equalImages(drawStrip(strip, 50), strip33(50))).toBe(true);
	});

	it("cuts a strip that goes down", () => {
		const strip = stripFromArt(turned(art(33)), "y");
		expect(strip.axis).toBe("y");
		expect([strip.lead.width, strip.lead.height]).toEqual([16, 16]);
		expect(equalImages(drawStrip(strip, 50), turned(strip33(50)))).toBe(true);
	});

	it("tiles a longer middle, unless it is the same all along", () => {
		const { fill } = stripFromArt(art(36), "x");
		expect(fill).toMatchObject({ mode: "tile", period: 4 });
		const even = stripFromArt(
			draw(36, 16, (_, y) => [0, y, 0, 255]),
			"x",
		);
		expect(even.fill).toMatchObject({ mode: "solid", period: 1 });
		expect(even.fill.image.width).toBe(1);
	});

	it("leaves a middle between the ends of a short strip", () => {
		const { lead, trail, fill } = stripFromArt(art(12), "x");
		expect([lead.width, fill.image.width, trail.width]).toEqual([5, 2, 5]);
	});

	it("cuts two arrows at each end of a double-headed strip", () => {
		/** Every pixel of a strip of this thickness says which one it is. */
		const double = (length: number, thickness: number) =>
			draw(length, thickness, (x, y) => [x * 4, y * 10, 0, 255]);
		const strip = stripFromArt(double(63, 16), "x", 2);
		for (const end of [strip.lead, strip.trail])
			expect([end.width, end.height]).toEqual([31, 16]);
		expect(strip.fill.image.width).toBe(1);
		expect(strip.outer).toBe(15);
		expect(equalImages(drawStrip(strip, 63), double(63, 16))).toBe(true);

		const small = stripFromArt(turned(double(43, 11)), "y", 2);
		for (const end of [small.lead, small.trail])
			expect([end.width, end.height]).toEqual([11, 21]);
		expect(small.outer).toBe(10);

		// One arrow at each end when no count is given.
		const single = stripFromArt(art(33), "x");
		for (const end of [single.lead, single.trail])
			expect([end.width, end.height]).toEqual([16, 16]);
		expect(single).not.toHaveProperty("outer");
	});

	it("keeps the outer arrow of a pair to its cell, and inside a short end", () => {
		const cellsOf = (length: number) => {
			const strip = stripFromArt(art(length), "x", 2);
			const { start, endTwin, startTwin, end } = arrowsOf(strip);
			return [start, endTwin, startTwin, end].map((image) => image?.width);
		};
		// Ends of two whole squares: the inner arrow has the pixels left over.
		expect(cellsOf(70)).toEqual([15, 17, 17, 15]);
		// Ends of 28 pixels, and of 5: neither arrow takes the other's half.
		expect(cellsOf(57)).toEqual([14, 14, 14, 14]);
		expect(cellsOf(12)).toEqual([2, 3, 3, 2]);
	});
});

describe("the arrows of a double-headed strip", () => {
	const drawn = draw(63, 16, (x, y) => [x * 4, y * 10, 0, 255]);
	const columns = (from: number, to: number) =>
		draw(to - from, 16, (x, y) => [(from + x) * 4, y * 10, 0, 255]);

	it("are cut from its ends, the outer ones a pixel shorter", () => {
		const { start, endTwin, startTwin, end } = arrowsOf(
			stripFromArt(drawn, "x", 2),
		) as Required<Arrows>;
		expect(equalImages(start, columns(0, 15))).toBe(true);
		expect(equalImages(endTwin, columns(15, 31))).toBe(true);
		expect(equalImages(startTwin, columns(32, 48))).toBe(true);
		expect(equalImages(end, columns(48, 63))).toBe(true);
	});

	it("are put on a strip in the same order", () => {
		for (const [image, axis] of [
			[drawn, "x"],
			[turned(drawn), "y"],
		] as const) {
			const strip = stripFromArt(image, axis, 2);
			expect(withArrows(strip, arrowsOf(strip))).toEqual(strip);
		}
		// One arrow at each end, drawn as a pair.
		const single = stripFromArt(art(33), "x");
		const { lead, trail } = single;
		const pair = withArrows(single, {
			start: lead,
			endTwin: trail,
			startTwin: lead,
			end: trail,
		});
		expect([pair.lead.width, pair.trail.width, pair.outer]).toEqual([
			32, 32, 16,
		]);
	});
});

describe("placeSprite", () => {
	const sprite = draw(23, 16, (x, y) =>
		// Its corners are clear.
		(x === 0 || x === 22) && (y === 0 || y === 15)
			? [0, 0, 0, 0]
			: [x * 9, y * 3, 200, 255],
	);
	/** The sprite over the strip, whose pixels show at the clear corners. */
	const composed = (offset: number) => {
		const image = strip33(120);
		const under = strip33(120);
		paste(image, sprite, offset, 0);
		for (const [x, y] of [
			[0, 0],
			[22, 0],
			[0, 15],
			[22, 15],
		]) {
			const at = (y * 120 + offset + x) * 4;
			image.data.set(under.data.subarray(at, at + 4), at);
		}
		return image;
	};

	it("finds where a sprite lies on a strip", () => {
		for (const offset of [0, 16, 41, 97])
			expect(placeSprite(strip33(120), sprite, composed(offset), "x")).toEqual({
				offset,
				differingPixels: 0,
			});
		expect(
			placeSprite(
				turned(strip33(120)),
				turned(sprite),
				turned(composed(41)),
				"y",
			),
		).toEqual({ offset: 41, differingPixels: 0 });
	});

	it("gives the nearest place and its count where no place is exact", () => {
		const other = composed(41);
		other.data.set([1, 2, 3, 255], (8 * 120 + 50) * 4);
		other.data.set([1, 2, 3, 255], (8 * 120 + 110) * 4);
		expect(placeSprite(strip33(120), sprite, other, "x")).toEqual({
			offset: 41,
			differingPixels: 2,
		});
	});

	it("gives the first of several places that are as good", () => {
		const strip = strip33(120);
		expect(placeSprite(strip, createImage(23, 16), strip, "x")).toEqual({
			offset: 0,
			differingPixels: 0,
		});
	});
});
