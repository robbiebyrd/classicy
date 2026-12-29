import { describe, expect, it } from "vitest";
import { decodeIcnsImage, readIcnsElements } from "./icns.ts";

const PIXELS = 32 * 32;

/** The four characters of `type` and `length`, big-endian. */
const head = (type: string, length: number): number[] => [
	...[...type].map((c) => c.charCodeAt(0)),
	(length >>> 24) & 0xff,
	(length >>> 16) & 0xff,
	(length >>> 8) & 0xff,
	length & 0xff,
];

/** An icon family of `elements`, each its type and its data. */
const family = (elements: [string, number[]][]): Uint8Array => {
	const body = elements.flatMap(([type, data]) => [
		...head(type, data.length + 8),
		...data,
	]);
	return Uint8Array.from([...head("icns", body.length + 8), ...body]);
};

const decode = (elements: [string, number[]][]) =>
	decodeIcnsImage(readIcnsElements(family(elements)));

/** A packed channel of one value: seven runs of 130 and one of 114. */
const runs = (value: number): number[] => [
	...Array.from({ length: 7 }, () => [0xff, value]).flat(),
	0xef,
	value,
];

/** A packed channel of 1s as eight literals of 128 bytes. */
const literals = (): number[] =>
	Array.from({ length: 8 }, () => [0x7f, ...Array(128).fill(1)]).flat();

const opaque = (): number[] => Array(PIXELS).fill(255);

const pixel = (pixels: Uint8Array, index: number): number[] => [
	...pixels.subarray(index * 4, index * 4 + 4),
];

describe("readIcnsElements", () => {
	it("reads the elements of an icon family", () => {
		const elements = readIcnsElements(
			family([
				["il32", [1, 2, 3]],
				["l8mk", [4, 5]],
			]),
		);
		expect([...elements.keys()]).toEqual(["il32", "l8mk"]);
		expect([...(elements.get("il32") ?? [])]).toEqual([1, 2, 3]);
		expect([...(elements.get("l8mk") ?? [])]).toEqual([4, 5]);
	});

	it("refuses data that is no icon family", () => {
		const other = family([["il32", [1, 2, 3]]]);
		other[0] = "x".charCodeAt(0);
		expect(() => readIcnsElements(other)).toThrow(Error);

		// The element's length, at byte 12, one more than the family holds.
		const long = family([["il32", [1, 2, 3]]]);
		long[15] += 1;
		expect(() => readIcnsElements(long)).toThrow(Error);
	});
});

describe("decodeIcnsImage", () => {
	it("unpacks runs and literals", () => {
		const image = decode([
			["il32", [...runs(9), ...literals(), ...runs(9)]],
			["l8mk", opaque()],
		]);
		expect(image?.width).toBe(32);
		expect(image?.height).toBe(32);
		expect([...(image?.pixels ?? [])]).toEqual(
			Array.from({ length: PIXELS }, () => [9, 1, 9, 255]).flat(),
		);
	});

	it("decodes the 32-pixel image with its mask", () => {
		const image = decode([
			["il32", [...runs(255), ...runs(128), ...runs(0)]],
			["l8mk", [0, 128, ...Array(PIXELS - 2).fill(255)]],
		]);
		expect([image?.width, image?.height]).toEqual([32, 32]);
		const pixels = image?.pixels ?? new Uint8Array();
		expect(pixels.length).toBe(PIXELS * 4);
		expect(pixel(pixels, 0)).toEqual([255, 128, 0, 0]);
		expect(pixel(pixels, 1)).toEqual([255, 128, 0, 128]);
		expect(pixel(pixels, PIXELS - 1)).toEqual([255, 128, 0, 255]);
	});

	it("reads an image stored unpacked", () => {
		const image = decode([
			["il32", Array.from({ length: PIXELS }, () => [0, 1, 2, 3]).flat()],
			["l8mk", opaque()],
		]);
		expect([...(image?.pixels ?? [])]).toEqual(
			Array.from({ length: PIXELS }, () => [1, 2, 3, 255]).flat(),
		);
	});

	it("gives nothing for a family without the pair", () => {
		expect(
			decode([["il32", [...runs(255), ...runs(128), ...runs(0)]]]),
		).toBeNull();
		expect(decode([["l8mk", opaque()]])).toBeNull();
	});
});
