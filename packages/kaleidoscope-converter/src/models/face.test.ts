import { readFileSync } from "node:fs";
import { type ChromeElement, composeButton } from "@khawkins98/scriptoscope";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Form } from "../parts.ts";
import { createImage, crop, differingPixels, type Image } from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { fromDrawing } from "../screenColors.ts";
import { faceOf } from "./face.ts";
import { drawNineSlice, sliceFromRecord } from "./slice.ts";

const FIXTURE = new URL(
	"../../test/fixtures/scriptoscope-reference/scheme.rsrc",
	import.meta.url,
);
let source: SchemeSource;
beforeAll(async () => {
	source = await readScheme(readFileSync(FIXTURE));
});
afterAll(() => source.dispose());

const formOf = (id: number): Form => {
	const found = source.element(id);
	if (!found) throw new Error(`the fixture has no element ${id}`);
	return found;
};

const at = ({ width, data }: Image, x: number, y: number) => [
	...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4),
];

/** Each pixel a color of its own: its column, its row. */
function numbered(size: number): Image {
	const image = createImage(size, size);
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++)
			image.data.set([x, y, 0, 255], (y * size + x) * 4);
	return image;
}

const formWith = (
	image: Image,
	slice: { corner: number; side: number; tile: boolean } | null,
	bgAnchor: [number, number] = [4, 4],
): Form => ({
	image,
	element: {
		slice,
		bgAnchor,
		colorSamples: { background: { displayRgb: [200, 201, 202] } },
	} as unknown as ChromeElement,
});
const BODY = [200, 201, 202, 255];

describe("faceOf", () => {
	it("fills the body with the background, over the text's sample pixel", () => {
		const bar = formOf(-12240);
		expect(at(bar.image, 11, 10)).toEqual([26, 24, 19, 255]);
		const face = faceOf(bar);
		expect(at(face, 11, 10)).toEqual([242, 237, 225, 255]);
		// The sample is the one pixel of this art that the body covers.
		expect(differingPixels(face, bar.image)).toBe(1);
	});

	it("gives a nine-slice that draws a button as Scriptoscope does", async () => {
		const composed = await composeButton(source.owned, {
			minWidth: 97,
			height: 27,
		});
		if (!composed) throw new Error("no button");
		// The button stands in the room of its default ring, 4 pixels wide.
		const button = crop(fromDrawing(composed), { x: 4, y: 4, w: 97, h: 27 });
		const form = formOf(-10239);
		const record = form.element.slice ?? null;
		const drawn = (image: Image) =>
			drawNineSlice(sliceFromRecord(image, record), 97, 27);
		expect(differingPixels(drawn(faceOf(form)), button)).toBe(0);
		expect(differingPixels(drawn(form.image), button)).toBeGreaterThan(0);
	});

	it("keeps the corners whole and the edges as thick as the record says", () => {
		const image = numbered(9);
		const face = faceOf(formWith(image, { corner: 3, side: 1, tile: true }));
		expect(at(face, 2, 2)).toEqual([2, 2, 0, 255]);
		expect(at(face, 4, 0)).toEqual([4, 0, 0, 255]);
		expect(at(face, 4, 1)).toEqual(BODY);
		expect(at(face, 0, 4)).toEqual([0, 4, 0, 255]);
		expect(at(face, 1, 4)).toEqual(BODY);
		expect(at(face, 8, 4)).toEqual([8, 4, 0, 255]);
		expect(at(face, 4, 4)).toEqual(BODY);
	});

	it("stretches the first step of an edge that is not tiled", () => {
		const image = numbered(9);
		const face = faceOf(formWith(image, { corner: 3, side: 1, tile: false }));
		for (const step of [3, 4, 5]) {
			expect(at(face, step, 0)).toEqual([3, 0, 0, 255]);
			expect(at(face, 8, step)).toEqual([8, 3, 0, 255]);
		}
	});

	it("fills the body with the ground it is given, or leaves it clear", () => {
		const form = formWith(numbered(9), { corner: 3, side: 1, tile: false });
		const [colored, clear] = [faceOf(form, [1, 2, 3]), faceOf(form, null)];
		for (const [x, y] of [
			[4, 1],
			[1, 4],
			[4, 4],
		]) {
			expect(at(colored, x, y)).toEqual([1, 2, 3, 255]);
			expect(at(clear, x, y)).toEqual([0, 0, 0, 0]);
		}
		for (const face of [colored, clear]) {
			expect(at(face, 2, 2)).toEqual([2, 2, 0, 255]);
			expect(at(face, 5, 0)).toEqual([3, 0, 0, 255]);
		}
	});

	it("leaves art that is all corners, or has no body to fill, as it is", () => {
		const image = numbered(9);
		const whole = { corner: 5, side: 1, tile: false };
		expect(differingPixels(faceOf(formWith(image, whole)), image)).toBe(0);
		expect(faceOf(formWith(image, null))).toBe(image);
		const record = { corner: 3, side: 1, tile: false };
		expect(faceOf(formWith(image, record, [9, 0]))).toBe(image);
		const clear = createImage(9, 9);
		expect(faceOf(formWith(clear, record))).toBe(clear);
	});
});
