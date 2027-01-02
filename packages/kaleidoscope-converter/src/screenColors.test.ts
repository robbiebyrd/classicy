import { readFile } from "node:fs/promises";
import { composeButton } from "@khawkins98/scriptoscope/renderer";
import { describe, expect, it } from "vitest";
import { readScheme } from "./read.ts";
import {
	fromDrawing,
	schemeColors,
	schemeLevel,
	shownLevel,
} from "./screenColors.ts";

describe("schemeLevel", () => {
	it("gives back a level within 1, and the grays of Mac OS exactly", () => {
		for (let level = 0; level <= 255; level++)
			expect(
				Math.abs(schemeLevel(shownLevel(level)) - level),
			).toBeLessThanOrEqual(1);
		for (let level = 0; level <= 255; level += 17)
			expect(schemeLevel(shownLevel(level))).toBe(level);
	});

	it("gives a level that lightens to the one it was given", () => {
		for (let level = 0; level <= 255; level++)
			expect(shownLevel(schemeLevel(shownLevel(level)))).toBe(
				shownLevel(level),
			);
	});
});

describe("fromDrawing", () => {
	it("keeps the alpha, and does not change what it was given", () => {
		const data = [190, 96, 140, 96];
		const image = fromDrawing({ width: 1, height: 1, data });
		expect([...image.data]).toEqual([178, 77, 122, 96]);
		expect(data).toEqual([190, 96, 140, 96]);
	});
});

describe("schemeColors", () => {
	it("changes display colors and header colors, and nothing else", () => {
		const text = { displayRgb: [190, 96, 140], rgb16: [1, 2, 3], at: [7, 7] };
		const manifest = {
			chromeElements: { a: { colorSamples: { text } } },
			headerColors: { active: { fill: "#be608c" } },
			note: "#be608c",
		};
		expect(schemeColors(manifest)).toEqual({
			chromeElements: {
				a: {
					colorSamples: {
						text: { displayRgb: [178, 77, 122], rgb16: [1, 2, 3], at: [7, 7] },
					},
				},
			},
			headerColors: { active: { fill: "#b24d7a" } },
			note: "#be608c",
		});
		expect(text.displayRgb).toEqual([190, 96, 140]);
	});
});

it("gives the art and the compositors' drawings the same colors", async () => {
	const file = new URL(
		"../test/fixtures/scriptoscope-reference/scheme.rsrc",
		import.meta.url,
	);
	const source = await readScheme(await readFile(file));
	const pixel = (data: ArrayLike<number>, at: number) =>
		Array.from({ length: 3 }, (_, i) => data[at * 4 + i]);
	const button = await composeButton(source.owned, {
		minWidth: 83,
		height: 33,
	});
	if (!button) throw new Error("no button was drawn");
	const drawn = fromDrawing(button);
	const face = source.element(-10239)?.image;
	const middle = drawn.width * (drawn.height >> 1) + (drawn.width >> 1);
	const colors = new Set<string>();
	for (let i = 0; face && i < face.width * face.height; i++)
		colors.add(pixel(face.data, i).join());
	expect(colors).toContain(pixel(drawn.data, middle).join());
	source.dispose();
});
