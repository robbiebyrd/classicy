import { describe, expect, it } from "vitest";
import { createImage, equalImages, type Image, paste } from "../pixels.ts";
import { drawStrip, placeSprite, stripFromArt } from "./strip.ts";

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
