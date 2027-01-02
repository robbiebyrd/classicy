import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import {
	createImage,
	crop,
	dataUri,
	differingPixels,
	encodePng,
	equalImages,
	fromPixels,
	type Image,
	MAX_IMAGE_PIXELS,
	paste,
} from "./pixels.ts";

/** An opaque image whose pixels are told apart by their red: 1, 2, 3, ... */
const numbered = (width: number, height: number): Image => {
	const image = createImage(width, height);
	for (let i = 0; i < width * height; i++)
		image.data.set([i + 1, 0, 0, 255], i * 4);
	return image;
};

/** The red of every pixel, in rows from the top. */
const reds = (image: Image): number[] =>
	Array.from(image.data).filter((_, i) => i % 4 === 0);

describe("createImage", () => {
	it("starts transparent", () => {
		const image = createImage(2, 1);
		expect([image.width, image.height]).toEqual([2, 1]);
		expect(Array.from(image.data)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
	});

	it("refuses an image over the cap and allows an empty one", () => {
		expect(MAX_IMAGE_PIXELS).toBe(4_194_304);
		expect(() => createImage(4096, 1025)).toThrow(RangeError);
		expect(createImage(4096, 1024).data.length).toBe(MAX_IMAGE_PIXELS * 4);
		const empty = createImage(0, 5);
		expect([empty.width, empty.height, empty.data.length]).toEqual([0, 5, 0]);
	});

	it("refuses a side that is negative or not an integer", () => {
		expect(() => createImage(-1, 5)).toThrow(RangeError);
		expect(() => createImage(5, -1)).toThrow(RangeError);
		expect(() => createImage(1.5, 2)).toThrow(RangeError);
		expect(() => createImage(2, Number.NaN)).toThrow(RangeError);
	});
});

describe("fromPixels", () => {
	it("copies the pixels", () => {
		const data = [1, 2, 3, 4, 5, 6, 7, 8];
		const image = fromPixels({ width: 1, height: 2, data });
		data[0] = 99;
		expect([image.width, image.height]).toEqual([1, 2]);
		expect(Array.from(image.data)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
	});

	it("refuses a source over the cap, or whose data is not its size", () => {
		expect(() => fromPixels({ width: 4096, height: 1025, data: [] })).toThrow(
			RangeError,
		);
		expect(() => fromPixels({ width: 1, height: 1, data: [1, 2, 3] })).toThrow(
			RangeError,
		);
	});
});

describe("crop", () => {
	it("takes the rect's pixels", () => {
		const part = crop(numbered(4, 3), { x: 1, y: 1, w: 2, h: 2 });
		expect([part.width, part.height]).toEqual([2, 2]);
		expect(reds(part)).toEqual([6, 7, 10, 11]);
	});

	it("clips a crop to the image", () => {
		const image = numbered(4, 2);
		const left = crop(image, { x: -1, y: 0, w: 3, h: 1 });
		expect([left.width, left.height]).toEqual([2, 1]);
		expect(reds(left)).toEqual([1, 2]);
		const above = crop(image, { x: 0, y: -1, w: 1, h: 2 });
		expect([above.width, above.height]).toEqual([1, 1]);
		expect(reds(above)).toEqual([1]);
		const corner = crop(image, { x: 3, y: 1, w: 5, h: 5 });
		expect([corner.width, corner.height]).toEqual([1, 1]);
		expect(reds(corner)).toEqual([8]);
	});

	it("is empty outside the image", () => {
		const outside = crop(numbered(4, 2), { x: 6, y: 0, w: 2, h: 1 });
		expect([outside.width, outside.height]).toEqual([0, 1]);
		expect(outside.data.length).toBe(0);
	});
});

describe("paste", () => {
	it("copies the source in place, clear pixels too", () => {
		const target = numbered(3, 2);
		const source = createImage(2, 1);
		source.data.set([50, 60, 70, 80], 0);
		paste(target, source, 1, 1);
		expect(reds(target)).toEqual([1, 2, 3, 4, 50, 0]);
		expect(Array.from(target.data.subarray(16, 24))).toEqual([
			50, 60, 70, 80, 0, 0, 0, 0,
		]);
	});

	it("clips the source to the target on every side", () => {
		const above = createImage(2, 2);
		paste(above, numbered(3, 3), -2, -1);
		expect(reds(above)).toEqual([6, 0, 9, 0]);
		const below = createImage(2, 2);
		paste(below, numbered(3, 3), 1, 1);
		expect(reds(below)).toEqual([0, 0, 0, 1]);
		const missed = createImage(2, 2);
		paste(missed, numbered(3, 3), 2, -3);
		expect(reds(missed)).toEqual([0, 0, 0, 0]);
	});
});

describe("differingPixels and equalImages", () => {
	it("counts pixels whose color differs", () => {
		const a = numbered(2, 2);
		const b = numbered(2, 2);
		expect(differingPixels(a, b)).toBe(0);
		expect(equalImages(a, b)).toBe(true);
		b.data[4] = 200;
		expect(differingPixels(a, b)).toBe(1);
		expect(equalImages(a, b)).toBe(false);
		expect(differingPixels(a, b, [{ x: 1, y: 0, w: 1, h: 1 }])).toBe(0);
		expect(differingPixels(a, b, [{ x: 0, y: 0, w: 1, h: 2 }])).toBe(1);
	});

	it.each([
		["red", 0],
		["green", 1],
		["blue", 2],
	])("counts a pixel whose %s alone differs", (_, channel) => {
		const a = numbered(2, 2);
		const b = numbered(2, 2);
		b.data[4 + channel] = 200;
		expect(differingPixels(a, b)).toBe(1);
		expect(equalImages(a, b)).toBe(false);
	});

	it("leaves out a mask's own pixels and no others", () => {
		const a = createImage(3, 3);
		const b = numbered(3, 3);
		expect(differingPixels(a, b)).toBe(9);
		expect(differingPixels(a, b, [{ x: 1, y: 1, w: 1, h: 1 }])).toBe(8);
	});

	it("counts a pixel whose alpha alone differs", () => {
		const a = numbered(2, 2);
		const b = numbered(2, 2);
		b.data[7] = 0;
		expect(differingPixels(a, b)).toBe(1);
	});

	it("treats two clear pixels as equal whatever their color", () => {
		const a = createImage(1, 1);
		const b = createImage(1, 1);
		b.data.set([10, 20, 30, 0]);
		expect(differingPixels(a, b)).toBe(0);
		expect(equalImages(a, b)).toBe(true);
	});

	it("counts every pixel of the larger image when the sizes differ", () => {
		expect(differingPixels(createImage(2, 2), createImage(3, 2))).toBe(6);
		expect(differingPixels(createImage(3, 2), createImage(2, 2))).toBe(6);
		expect(equalImages(createImage(0, 5), createImage(0, 6))).toBe(false);
	});
});

describe("encodePng and dataUri", () => {
	it("writes the same PNG twice", () => {
		const image = numbered(3, 2);
		image.data.set([9, 8, 7, 0], 0);
		const png = encodePng(image);
		expect(Array.from(encodePng(image))).toEqual(Array.from(png));
		expect(Array.from(png.subarray(0, 8))).toEqual([
			0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
		]);
		// IHDR's bit depth and color type: 8 bits, RGBA.
		expect([png[24], png[25]]).toEqual([8, 6]);
		const read = PNG.sync.read(Buffer.from(png));
		expect([read.width, read.height]).toEqual([3, 2]);
		expect(Array.from(read.data)).toEqual(Array.from(image.data));
	});

	it("writes a data URI in ASCII", () => {
		const image = numbered(3, 2);
		const uri = dataUri(image);
		expect(uri).toMatch(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/);
		expect(
			Array.from(Buffer.from(uri.slice(uri.indexOf(",") + 1), "base64")),
		).toEqual(Array.from(encodePng(image)));
	});
});
