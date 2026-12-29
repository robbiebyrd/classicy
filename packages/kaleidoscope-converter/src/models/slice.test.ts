import { describe, expect, it } from "vitest";
import {
	createImage,
	crop,
	equalImages,
	type Image,
	paste,
} from "../pixels.ts";
import {
	drawNineSlice,
	fitNineSlice,
	type NineSlice,
	sliceFromRecord,
} from "./slice.ts";

type Color = readonly number[];
const CLEAR: Color = [0, 0, 0, 0];

const draw = (
	width: number,
	height: number,
	colorAt: (x: number, y: number) => Color,
): Image => {
	const image = createImage(width, height);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++)
			image.data.set(colorAt(x, y), (y * width + x) * 4);
	return image;
};

const pixel = (image: Image, x: number, y: number) => [
	...image.data.slice((y * image.width + x) * 4, (y * image.width + x + 1) * 4),
];

const INSETS = { top: 4, right: 5, bottom: 3, left: 6 };

/** Which step of an edge or of the center shows, by its place and its length. */
type Step = (at: number, length: number) => number;
const uniform: Step = () => 0;
/** A stretch as Scriptoscope draws it. */
const stretched =
	(period: number): Step =>
	(at, length) =>
		Math.floor((at * period) / length);

/** A part whose corners have no two pixels alike, at any size. */
const part = (
	width: number,
	height: number,
	{
		top = uniform,
		side = uniform,
		center = uniform,
		centerDown = uniform,
	} = {},
) =>
	draw(width, height, (x, y) => {
		const w = width - INSETS.left - INSETS.right;
		const h = height - INSETS.top - INSETS.bottom;
		const [column, row] = [x - INSETS.left, y - INSETS.top];
		const [atTop, atLeft] = [row < 0, column < 0];
		const [atBottom, atRight] = [row >= h, column >= w];
		const fromX = atRight ? 200 + column - w : x;
		const fromY = atBottom ? 200 + row - h : y;
		if ((atTop || atBottom) && (atLeft || atRight))
			return [fromX, fromY, 1, 255];
		if (atTop) return [top(column, w) * 9, fromY, 2, 255];
		if (atBottom) return [0, fromY, 3, 255];
		if (atLeft || atRight) return [fromX, side(row, h) * 9, 4, 255];
		return [center(column, w) * 9, centerDown(row, h) * 9, 5, 255];
	});

type Steps = Parameters<typeof part>[2];
const fit = (steps?: Steps) =>
	fitNineSlice(part(40, 20, steps), part(57, 20, steps), part(40, 31, steps));

/** The fit of the part, which draws the part at a fourth size. */
const fitted = (steps?: Steps): NineSlice => {
	const slice = fit(steps);
	if (!slice) throw new Error("no nine-slice");
	expect(slice.insets).toEqual(INSETS);
	return slice;
};

describe("fitNineSlice", () => {
	it("fits a nine-slice from three compositions and draws a fourth", () => {
		const slice = fitted();
		expect(slice.edges).toEqual({
			top: "solid",
			right: "solid",
			bottom: "solid",
			left: "solid",
		});
		expect(slice.center).toBe("solid");
		expect(equalImages(drawNineSlice(slice, 73, 26), part(73, 26))).toBe(true);
	});

	it("reads a tiled edge", () => {
		const steps = { top: (at: number) => at % 4 };
		const slice = fitted(steps);
		expect(slice.edges).toEqual({
			top: "tile",
			right: "solid",
			bottom: "solid",
			left: "solid",
		});
		// The two corners and one tile.
		expect(slice.image.width).toBe(6 + 4 + 5);
		expect(equalImages(drawNineSlice(slice, 73, 26), part(73, 26, steps))).toBe(
			true,
		);
	});

	it("reads tiles of two lengths, and tiles that end whole", () => {
		const steps = {
			top: (at: number) => at % 4,
			side: (at: number, length: number) => (at + 3 * length) % 3,
			center: (at: number, length: number) => (at + 5 * length) % 6,
		};
		const slice = fitted(steps);
		expect(slice.edges.top).toBe("tile");
		expect([slice.edges.left, slice.edges.right]).toEqual(["tile", "tile"]);
		expect(slice.center).toBe("tile-end");
		expect(slice.image.width).toBe(6 + 12 + 5);
		expect(equalImages(drawNineSlice(slice, 73, 26), part(73, 26, steps))).toBe(
			true,
		);
	});

	it("reads a stretched edge and center as Scriptoscope draws them", () => {
		const steps = {
			top: stretched(7),
			side: stretched(5),
			center: stretched(7),
			centerDown: stretched(5),
		};
		const slice = fitted(steps);
		expect(slice.edges).toEqual({
			top: "stretch",
			right: "stretch",
			bottom: "solid",
			left: "stretch",
		});
		expect(slice.center).toBe("stretch");
		// The art the part was stretched from.
		expect(equalImages(slice.image, part(18, 12, steps))).toBe(true);
	});

	it("does not take a thin corner for a step of a stretch", () => {
		// Half a stretch of 26 steps shows two pixels a step at 36 and at 52.
		const outlined = (width: number, height: number) =>
			draw(width, height, (x) => (x < 2 ? [9, 0, 0, 255] : [0, 9, 0, 255]));
		const slice = fitNineSlice(
			outlined(36, 10),
			outlined(52, 10),
			outlined(36, 14),
		);
		expect(slice?.insets).toEqual({ top: 0, right: 0, bottom: 0, left: 2 });
		expect(slice?.image.width).toBe(3);
	});

	it("has no center where the part is clear", () => {
		const ring = (width: number, height: number) => {
			const image = part(width, height);
			const w = width - INSETS.left - INSETS.right;
			const h = height - INSETS.top - INSETS.bottom;
			paste(image, createImage(w, h), INSETS.left, INSETS.top);
			return image;
		};
		const slice = fitNineSlice(ring(40, 20), ring(57, 20), ring(40, 31));
		expect(slice?.insets).toEqual(INSETS);
		expect(slice?.center).toBe("none");
		expect(
			slice && equalImages(drawNineSlice(slice, 73, 26), ring(73, 26)),
		).toBe(true);
	});

	it("returns null for three pictures that are no nine-slice", () => {
		const noise = (seed: number) => (width: number, height: number) =>
			draw(width, height, (x, y) => [
				(x * x * seed + y * 7) % 251,
				(x * y * seed) % 241,
				0,
				255,
			]);
		expect(
			fitNineSlice(noise(3)(40, 20), noise(5)(57, 20), noise(7)(40, 31)),
		).toBeNull();
		// The pictures of one part, but its top edge changes with its height.
		const tall = part(40, 31);
		paste(tall, createImage(1, 1), 20, 0);
		expect(fitNineSlice(part(40, 20), part(57, 20), tall)).toBeNull();
	});

	it("returns null for sizes that say nothing of a side", () => {
		const plain = (width: number, height: number) =>
			draw(width, height, () => [1, 2, 3, 255]);
		const fitSizes = (...[a, wider, taller]: [number, number][]) =>
			fitNineSlice(plain(...a), plain(...wider), plain(...taller));
		expect(fitSizes([40, 20], [57, 20], [40, 31])?.center).toBe("solid");
		expect(fitSizes([40, 20], [40, 20], [40, 31])).toBeNull();
		expect(fitSizes([40, 20], [57, 21], [40, 31])).toBeNull();
		expect(fitSizes([40, 20], [57, 20], [40, 20])).toBeNull();
		expect(fitSizes([40, 20], [57, 20], [41, 31])).toBeNull();
	});
});

/** An art of 20 by 20 pixels, no two alike. */
const art20 = draw(20, 20, (x, y) => [x * 10, y * 10, 0, 255]);

describe("sliceFromRecord", () => {
	it("takes its insets from the record's corner", () => {
		const all = <T>(value: T) => ({
			top: value,
			right: value,
			bottom: value,
			left: value,
		});
		const slice = sliceFromRecord(art20, { corner: 4, tile: false });
		expect(slice.insets).toEqual(all(4));
		expect(slice.edges).toEqual(all("stretch"));
		expect(slice.center).toBe("stretch");
		const tiled = sliceFromRecord(art20, { corner: 4, tile: true });
		expect([tiled.edges, tiled.center]).toEqual([all("tile"), "tile"]);

		const held = sliceFromRecord(art20, { corner: 15, tile: false });
		expect(held.insets).toEqual(all(9));

		const plain = sliceFromRecord(art20, null);
		expect(plain.insets).toEqual(all(0));
		expect(plain.center).toBe("stretch");
	});

	it("holds the insets of each axis under half of that side", () => {
		const track = crop(art20, { x: 0, y: 0, w: 5, h: 8 });
		const { insets } = sliceFromRecord(track, { corner: 10, tile: false });
		expect(insets).toEqual({ top: 3, right: 2, bottom: 3, left: 2 });
	});

	it("makes an edge with equal pixels along its length solid", () => {
		const image = part(20, 20, { side: (at) => at });
		const slice = sliceFromRecord(image, { corner: 6, tile: true });
		expect(slice.edges).toEqual({
			top: "solid",
			right: "tile",
			bottom: "solid",
			left: "tile",
		});
	});
});

describe("drawNineSlice", () => {
	/** The columns 10, 20 ... of an art, drawn from its top left corner. */
	const reds = (image: Image, y = 0) =>
		Array.from({ length: image.width }, (_, x) => {
			const [red, , , alpha] = pixel(image, x, y);
			return alpha === 0 ? -1 : red;
		});
	const bar = (tile: boolean, clear: number[] = []) => {
		const image = draw(7, 7, (x) =>
			clear.includes(x) ? CLEAR : [(x + 1) * 10, 0, 0, 255],
		);
		return sliceFromRecord(image, { corner: 2, tile });
	};

	it("draws a corner over a tiled edge, as the page does", () => {
		// The edge's tiles are 30, 40 and 50, from the corner's end both ways.
		expect(reds(drawNineSlice(bar(true), 11, 7))).toEqual([
			10, 20, 30, 40, 50, 30, 40, 50, 30, 60, 70,
		]);
		expect(reds(drawNineSlice(bar(true, [0, 5]), 11, 7))).toEqual([
			40, 20, 30, 40, 50, 30, 40, 50, 30, 40, 70,
		]);
	});

	it("ends its tiles whole at the far corner, and runs them under it", () => {
		const slice = bar(true, [0, 5]);
		const ending: NineSlice = {
			...slice,
			edges: { ...slice.edges, top: "tile-end" },
		};
		expect(reds(drawNineSlice(ending, 11, 7))).toEqual([
			30, 20, 50, 30, 40, 50, 30, 40, 50, 30, 70,
		]);
	});

	it("draws nothing of a stretched edge under a corner", () => {
		expect(reds(drawNineSlice(bar(false, [0, 5]), 10, 7))).toEqual([
			-1, 20, 30, 30, 40, 40, 50, 50, -1, 70,
		]);
	});

	it("draws its first corners over the others where they meet", () => {
		expect(reds(drawNineSlice(bar(false), 3, 7))).toEqual([10, 20, 70]);
	});

	it("fills its center downwards, too", () => {
		// The rows 10, 20 ... 90, of which the center has 30 to 70.
		const image = draw(9, 9, (_, y) => [(y + 1) * 10, 0, 0, 255]);
		const slice = sliceFromRecord(image, { corner: 2, tile: false });
		const column = (center: NineSlice["center"]) => {
			const drawn = drawNineSlice({ ...slice, center }, 12, 13);
			return Array.from({ length: 13 }, (_, y) => pixel(drawn, 6, y)[0]);
		};
		expect(column("tile")).toEqual([
			10, 20, 30, 40, 50, 60, 70, 30, 40, 50, 60, 80, 90,
		]);
		expect(column("tile-end")).toEqual([
			10, 20, 40, 50, 60, 70, 30, 40, 50, 60, 70, 80, 90,
		]);
		expect(column("stretch")).toEqual([
			10, 20, 30, 30, 40, 40, 50, 60, 60, 70, 70, 80, 90,
		]);
	});

	it("shows the top edge, then the right, the bottom and the left, under a clear corner", () => {
		// Every corner is clear, and each edge's tiles have a color of their own.
		const [TOP, RIGHT, BOTTOM, LEFT] = [10, 20, 30, 40];
		const image = draw(8, 8, (x, y) => {
			const isEnd = (at: number) => at < 2 || at > 5;
			if (isEnd(x) === isEnd(y)) return CLEAR;
			const edge = y < 2 ? TOP : y > 5 ? BOTTOM : x < 2 ? LEFT : RIGHT;
			// Two shades that take turns, so that the edge is not one color.
			return [edge + ((isEnd(y) ? x : y) % 2), 0, 0, 255];
		});
		const slice = sliceFromRecord(image, { corner: 2, tile: true });
		expect(slice.edges).toEqual({
			top: "tile",
			right: "tile",
			bottom: "tile",
			left: "tile",
		});
		const drawn = drawNineSlice(slice, 12, 12);
		const edgeAt = (x: number, y: number) =>
			Math.floor(pixel(drawn, x, y)[0] / 10) * 10;
		expect(edgeAt(0, 0)).toBe(TOP);
		expect(edgeAt(11, 0)).toBe(TOP);
		expect(edgeAt(11, 11)).toBe(RIGHT);
		expect(edgeAt(0, 11)).toBe(BOTTOM);
	});
});
