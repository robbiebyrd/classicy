import {
	createImage,
	crop,
	equalImages,
	type Image,
	paste,
	type Rect,
} from "../pixels.ts";
import { drawFill, FILL_STEPS, fillOf, layOver } from "./fills.ts";
import type { Fill, FillMode } from "./frame.ts";

/**
 * A picture cut in nine: four corners that keep their size, four edges that
 * fill the length between them, and a center that fills the rest both ways.
 */
export interface NineSlice {
	image: Image;
	insets: { top: number; right: number; bottom: number; left: number };
	edges: { top: FillMode; right: FillMode; bottom: FillMode; left: FillMode };
	/** `none`: the center is clear, and nothing is drawn there. */
	center: FillMode | "none";
}

export type SliceEdge = keyof NineSlice["edges"];
export type SliceCorner =
	| "top-left"
	| "top-right"
	| "bottom-left"
	| "bottom-right";

/** The pictures of a nine-slice, as the page lays them. */
export interface SliceCells {
	corners: Record<SliceCorner, Image>;
	edges: Record<SliceEdge, Fill>;
	center: { image: Image; mode: FillMode } | null;
}

/** The axis that an edge's fill runs along. */
export const EDGE_AXES: Readonly<Record<SliceEdge, "x" | "y">> = {
	top: "x",
	right: "y",
	bottom: "x",
	left: "y",
};

/** An axis of a picture in three: how long its two ends and its middle are. */
interface Split {
	before: number;
	middle: number;
	after: number;
}

/** The nine rects of a picture that is split so on its two axes. */
function rectsOf(columns: Split, rows: Split) {
	const spans = ({ before, middle, after }: Split) => ({
		start: [0, before],
		middle: [before, middle],
		end: [before + middle, after],
	});
	const [across, down] = [spans(columns), spans(rows)];
	const rect = (column: keyof typeof across, row: keyof typeof down): Rect => {
		const [[x, w], [y, h]] = [across[column], down[row]];
		return { x, y, w, h };
	};
	return {
		corners: {
			"top-left": rect("start", "start"),
			"top-right": rect("end", "start"),
			"bottom-left": rect("start", "end"),
			"bottom-right": rect("end", "end"),
		},
		edges: {
			top: rect("middle", "start"),
			right: rect("end", "middle"),
			bottom: rect("middle", "end"),
			left: rect("start", "middle"),
		},
		center: rect("middle", "middle"),
	};
}

/** The rects of a slice's picture. */
const rectsIn = ({ image, insets }: Pick<NineSlice, "image" | "insets">) => {
	const { top, right, bottom, left } = insets;
	return rectsOf(
		{ before: left, middle: image.width - left - right, after: right },
		{ before: top, middle: image.height - top - bottom, after: bottom },
	);
};

/** Cuts a slice's picture in its nine, a solid one to its first pixel. */
export function sliceCells(slice: NineSlice): SliceCells {
	const { image, edges, center } = slice;
	const rects = rectsIn(slice);
	const corner = (name: SliceCorner) => crop(image, rects.corners[name]);
	const edge = (name: SliceEdge) =>
		fillOf(crop(image, rects.edges[name]), edges[name], EDGE_AXES[name]);
	const { x, y } = rects.center;
	return {
		corners: {
			"top-left": corner("top-left"),
			"top-right": corner("top-right"),
			"bottom-left": corner("bottom-left"),
			"bottom-right": corner("bottom-right"),
		},
		edges: {
			top: edge("top"),
			right: edge("right"),
			bottom: edge("bottom"),
			left: edge("left"),
		},
		center:
			center === "none"
				? null
				: {
						image: crop(
							image,
							center === "solid" ? { x, y, w: 1, h: 1 } : rects.center,
						),
						mode: center,
					},
	};
}

/** A slice with the modes given, where its picture does not say `solid`. */
function sliceOf(
	image: Image,
	insets: NineSlice["insets"],
	edges: NineSlice["edges"],
	center: FillMode,
): NineSlice {
	const rects = rectsIn({ image, insets });
	const edge = (name: SliceEdge) =>
		fillOf(crop(image, rects.edges[name]), edges[name], EDGE_AXES[name]).mode;
	const middle = crop(image, rects.center);
	const isClear = equalImages(middle, createImage(middle.width, middle.height));
	const isSolid = (["x", "y"] as const).every(
		(axis) => fillOf(middle, center, axis).mode === "solid",
	);
	return {
		image,
		insets,
		edges: {
			top: edge("top"),
			right: edge("right"),
			bottom: edge("bottom"),
			left: edge("left"),
		},
		center: isClear ? "none" : isSolid ? "solid" : center,
	};
}

/**
 * The nine-slice of an element's art by its slice record: the corner's size on
 * all four sides, held under half the art, and one mode for all the rest. An
 * element with no record is stretched whole.
 */
export function sliceFromRecord(
	image: Image,
	slice: { corner: number; tile: boolean } | null,
): NineSlice {
	const inset = (side: number) =>
		Math.max(0, Math.min(slice?.corner ?? 0, Math.floor((side - 1) / 2)));
	const [across, down] = [inset(image.width), inset(image.height)];
	const mode = slice?.tile ? "tile" : "stretch";
	return sliceOf(
		image,
		{ top: down, right: across, bottom: down, left: across },
		{ top: mode, right: mode, bottom: mode, left: mode },
		mode,
	);
}

/** The modes in the order they are tried, as a frame's fill is read. */
const MODES = ["tile", "tile-end", "stretch"] as const;
type Mode = (typeof MODES)[number];

/** Which step of a middle shows at `at`, as Scriptoscope draws it. */
const COMPOSED_STEPS = {
	...FILL_STEPS,
	stretch: (at: number, period: number, length: number) =>
		Math.floor((at * period) / length),
};

/** Where a middle `length` long shows each step of its picture. */
const STEP_PLACES: Record<
	Mode,
	(step: number, period: number, length: number) => number
> = {
	tile: (step) => step,
	"tile-end": (step, period, length) => length - period + step,
	stretch: (step, period, length) => Math.ceil((step * length) / period),
};

/** A picture with one number for each pixel; every clear pixel has the same. */
interface Pixels {
	width: number;
	height: number;
	at(x: number, y: number): number;
}

function pixelsOf({ width, height, data }: Image): Pixels {
	const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
	const values = Uint32Array.from({ length: width * height }, (_, i) =>
		data[i * 4 + 3] === 0 ? 0 : view.getUint32(i * 4),
	);
	return { width, height, at: (x, y) => values[y * width + x] };
}

const turned = ({ width, height, at }: Pixels): Pixels => ({
	width: height,
	height: width,
	at: (x, y) => at(y, x),
});

const range = (length: number) => Array.from({ length }, (_, i) => i);

/** Which step of an art split so shows at `at` of a picture `total` long. */
function stepAt(
	{ before, middle, after }: Split,
	mode: Mode,
	at: number,
	total: number,
): number {
	const end = total - after;
	if (at < before) return at;
	if (at >= end) return before + middle + at - end;
	return before + COMPOSED_STEPS[mode](at - before, middle, end - before);
}

/** Where a picture `total` long shows a step of an art split so. */
function placeOf(
	{ before, middle, after }: Split,
	mode: Mode,
	step: number,
	total: number,
): number {
	const end = before + middle;
	if (step < before) return step;
	if (step >= end) return total - after + step - end;
	const length = total - before - after;
	return before + STEP_PLACES[mode](step - before, middle, length);
}

/**
 * The shortest art that draws both pictures, as two ends and the middle between
 * them: in every row, one of the modes draws the middle of `a` and of `longer`,
 * which differ in width alone. The ends are never more than the columns the two
 * have in common on that side. The shortest art has no more in its ends than
 * they need, and a thin corner is not taken for a step of a long stretch.
 */
function splitWidth(a: Pixels, longer: Pixels): Split | null {
	/** Each row in both pictures, once for the rows that are alike. */
	const rows = [
		...new Map(
			range(a.height).map((y) => {
				const pair = [a, longer].map(({ width, at }) =>
					Uint32Array.from({ length: width }, (_, x) => at(x, y)),
				);
				return [pair.join(), pair];
			}),
		).values(),
	];
	const grown = longer.width - a.width;
	const common = (shift: number, columns: number[]) => {
		const end = columns.findIndex((x) =>
			rows.some(([inA, inLonger]) => inA[x] !== inLonger[x + shift]),
		);
		return end < 0 ? a.width : end;
	};
	const mostBefore = common(0, range(a.width));
	const mostAfter = common(grown, range(a.width).reverse());

	const shows = (
		split: Split,
		mode: Mode,
		inA: Uint32Array,
		row: Uint32Array,
	) => {
		for (let x = split.before; x < row.length - split.after; x++) {
			const step = stepAt(split, mode, x, row.length);
			if (row[x] !== inA[placeOf(split, mode, step, a.width)]) return false;
		}
		return true;
	};
	const fits = (split: Split) => {
		const unfit = rows.findIndex(
			([inA, inLonger]) =>
				!MODES.some(
					(mode) =>
						shows(split, mode, inA, inLonger) && shows(split, mode, inA, inA),
				),
		);
		// The row that did not fit is the likeliest not to fit the next split.
		if (unfit > 0) rows.unshift(...rows.splice(unfit, 1));
		return unfit < 0;
	};

	for (let size = 1; size <= a.width; size++)
		for (let middle = 1; middle <= size; middle++) {
			const ends = size - middle;
			const last = Math.min(mostBefore, ends);
			for (
				let before = Math.max(0, ends - mostAfter);
				before <= last;
				before++
			) {
				const split = { before, middle, after: ends - before };
				if (fits(split)) return split;
			}
		}
	return null;
}

/**
 * Fits a nine-slice to three compositions of one part: `wider` has the height
 * of `a`, and `taller` its width. Its picture is the smallest that draws the
 * three. `null` when no nine-slice does.
 */
export function fitNineSlice(
	a: Image,
	wider: Image,
	taller: Image,
): NineSlice | null {
	if (
		wider.height !== a.height ||
		wider.width <= a.width ||
		taller.width !== a.width ||
		taller.height <= a.height
	)
		return null;
	const pixels = pixelsOf(a);
	const compositions = [pixels, pixelsOf(wider), pixelsOf(taller)];
	const columns = splitWidth(pixels, compositions[1]);
	if (!columns) return null;
	const rows = splitWidth(turned(pixels), turned(compositions[2]));
	if (!rows) return null;

	type Rects = ReturnType<typeof rectsOf>;
	const stretchedTo = (split: Split, total: number): Split => ({
		...split,
		middle: total - split.before - split.after,
	});
	/** The mode that gives a cell's pixels in all three compositions. */
	const modeOf = (cell: (rects: Rects) => Rect) =>
		MODES.find((mode) => {
			const inA = (split: Split, at: number, total: number, inTotal: number) =>
				placeOf(split, mode, stepAt(split, mode, at, total), inTotal);
			return compositions.every(({ width, height, at }) => {
				const { x, y, w, h } = cell(
					rectsOf(stretchedTo(columns, width), stretchedTo(rows, height)),
				);
				return range(w * h).every((i) => {
					const [column, row] = [x + (i % w), y + Math.floor(i / w)];
					return (
						at(column, row) ===
						pixels.at(
							inA(columns, column, width, a.width),
							inA(rows, row, height, a.height),
						)
					);
				});
			});
		});

	const inArt = rectsOf(columns, rows);
	const art = createImage(
		columns.before + columns.middle + columns.after,
		rows.before + rows.middle + rows.after,
	);
	/** Fills a cell of the art from where `a` shows it. */
	const copy = ({ x, y, w, h }: Rect, mode: Mode) => {
		for (let row = y; row < y + h; row++)
			for (let column = x; column < x + w; column++) {
				const from = {
					x: placeOf(columns, mode, column, a.width),
					y: placeOf(rows, mode, row, a.height),
					w: 1,
					h: 1,
				};
				paste(art, crop(a, from), column, row);
			}
	};

	for (const corner of Object.keys(inArt.corners) as SliceCorner[]) {
		if (!modeOf((rects) => rects.corners[corner])) return null;
		copy(inArt.corners[corner], "tile");
	}
	const top = modeOf((rects) => rects.edges.top);
	const right = modeOf((rects) => rects.edges.right);
	const bottom = modeOf((rects) => rects.edges.bottom);
	const left = modeOf((rects) => rects.edges.left);
	const center = modeOf((rects) => rects.center);
	if (!top || !right || !bottom || !left || !center) return null;
	const edges = { top, right, bottom, left };
	for (const edge of Object.keys(edges) as SliceEdge[])
		copy(inArt.edges[edge], edges[edge]);
	copy(inArt.center, center);
	return sliceOf(
		art,
		{
			top: rows.before,
			right: columns.after,
			bottom: rows.after,
			left: columns.before,
		},
		edges,
		center,
	);
}

/**
 * Draws a nine-slice in memory as `sliceDeclarations` has the page draw it: the
 * center, the edges over it, then the corners. A tiled edge or center runs over
 * the whole part, with its tiles in step with the corner's end, and shows
 * wherever the picture over it is clear.
 */
export function drawNineSlice(
	slice: NineSlice,
	width: number,
	height: number,
): Image {
	const { corners, edges, center } = sliceCells(slice);
	const { top, right, bottom, left } = slice.insets;
	const drawn = createImage(width, height);

	/** A fill over the part's length on an axis, and where its drawing starts. */
	const lay = (fill: Fill, thickness: number, axis: "x" | "y") => {
		const [total, before, after] =
			axis === "x" ? [width, left, right] : [height, top, bottom];
		const wholeTiles = (inset: number) =>
			Math.ceil(inset / fill.period) * fill.period;
		const [start, end] = {
			solid: [before, total - after],
			stretch: [before, total - after],
			tile: [before - wholeTiles(before), total],
			"tile-end": [0, total - after + wholeTiles(after)],
		}[fill.mode];
		const length = Math.max(0, end - start);
		return { image: drawFill(fill, length, thickness, axis), start };
	};

	if (center) {
		const { image, mode } = center;
		const across = lay({ image, mode, period: image.width }, image.height, "x");
		const both = lay(
			{ image: across.image, mode, period: image.height },
			across.image.width,
			"y",
		);
		layOver(drawn, both.image, across.start, both.start);
	}
	for (const name of ["left", "bottom", "right", "top"] as const) {
		const { image, start } = lay(
			edges[name],
			slice.insets[name],
			EDGE_AXES[name],
		);
		if (EDGE_AXES[name] === "x")
			layOver(drawn, image, start, name === "top" ? 0 : height - bottom);
		else layOver(drawn, image, name === "left" ? 0 : width - right, start);
	}

	layOver(drawn, corners["bottom-right"], width - right, height - bottom);
	layOver(drawn, corners["bottom-left"], 0, height - bottom);
	layOver(drawn, corners["top-right"], width - right, 0);
	layOver(drawn, corners["top-left"], 0, 0);
	return drawn;
}
