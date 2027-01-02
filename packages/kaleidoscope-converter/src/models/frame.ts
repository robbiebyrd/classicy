import { type Check, checkFrameState } from "../check.ts";
import {
	createImage,
	crop,
	equalImages,
	type Image,
	paste,
	type Rect,
} from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import {
	type BoxRole,
	boxesWithPieces,
	type Cell,
	type Composition,
	FRAME_SIZES,
	type FrameSamples,
	POPUP_TYPE,
	SIDE_TYPES,
	sampleAnyWindow,
	type WindowStateName,
} from "../sample.ts";

/**
 * How a fill's picture covers its stretch: one color along it, tiles from its
 * start, tiles that end whole at its end, or one picture stretched over it.
 */
export type FillMode = "solid" | "tile" | "tile-end" | "stretch";

/** A piece of a side that keeps its length. */
export interface Run {
	image: Image;
	length: number;
}

/** A piece that follows the window's size or the title's width. */
export interface Fill {
	image: Image;
	mode: FillMode;
	/** The picture's length along the side. */
	period: number;
}

/** One side of a frame, from the left or from the top. */
export interface Side {
	/** The run at the side's start. */
	lead: Run | null;
	/** The run at the side's end. */
	trail: Run | null;
	fills: Fill[];
	/** `between[i]` is the fixed piece after `fills[i]`. */
	between: Run[];
	/** Why the side is not what Scriptoscope draws, where it is not. */
	approximate?: string;
}

/** How long the fixed pieces between a side's fills are, all together. */
export const betweenOf = (side: Side | null): number =>
	(side?.between ?? []).reduce((total, { length }) => total + length, 0);

/** The plate behind the title, with the caps on its two ends. */
export interface TitleGroup {
	/** Centered in the bar's free space, or right after the lead run. */
	anchor: "center" | "start";
	/**
	 * How much longer the stretch before the group is than the one after it,
	 * each with its fills and the fixed pieces between them, in a window whose
	 * content is an odd number of pixels wide. The group starts `roomBefore`
	 * into the free space. 0 when the anchor is `start`.
	 */
	lean: number;
	capBefore: Run | null;
	capAfter: Run | null;
	plate: Fill;
}

export interface TopSide {
	lead: Run | null;
	trail: Run | null;
	/**
	 * The fills before the title group, or the whole middle of a frame with no
	 * title. Its lead is over its fills and takes no room from them: it is there
	 * where the frame's left side reaches past the bar's own lead.
	 */
	before: Side | null;
	/** The fills after the title group. So is its trail, at the right. */
	after: Side | null;
	title: TitleGroup | null;
	approximate?: string;
}

/** A control box, whose picture at rest is part of the top side. */
export interface Widget {
	role: BoxRole;
	/** Its place in a window with the content size `FRAME_SIZES.a`. */
	rect: Rect;
	/**
	 * The end of the bar it stays with, or `title`: it stays with the end of a
	 * title whose own start never moves.
	 */
	pinned: "start" | "end" | "title";
	/** The pixels between the box and the bar's right end. */
	fromEnd: number;
	/** The end of the window's height it stays with: the bottom only in a bar at the side. */
	pinnedY: "start" | "end";
	/** The pixels between the box and the frame's bottom. */
	fromBottom: number;
	/** The pixels from the end of the title's text to the box. */
	fromTitle: number;
	pressed: Image;
}

/** A frame that is one picture, whatever the window's size and title are. */
export interface FixedPicture {
	image: Image;
	/** Its place in the frame, whose other pixels are all clear. */
	at: Rect;
}

/** What it takes to draw a window's frame, in one state, at every size. */
export interface FrameState {
	insets: Composition["insets"];
	barHeight: number;
	/** The title text's place at `FRAME_SIZES.a`; empty with no title. */
	titleRect: Rect;
	top: TopSide;
	/** `null`, as for `left` and `right`: nothing is drawn on this side. */
	bottom: Side | null;
	left: Side | null;
	right: Side | null;
	widgets: Widget[];
	/** The scheme's color for the title's text, where it has one. */
	titleColor?: readonly [number, number, number];
	/**
	 * The whole frame of a window that rolls up to a picture of a size of its
	 * own, such as an icon with the title under it. It has no sides then.
	 */
	fixed?: FixedPicture;
}

/** A window's frame in each state the scheme has art for. */
export interface WindowFrames {
	/**
	 * `null` with no art at all. A window with art for one state only has that
	 * art here, active or not.
	 */
	active: FrameState | null;
	/** `null` when an inactive window is drawn as `active` is. */
	inactive: FrameState | null;
	/** `null` when the scheme has no art for the window's collapsed form. */
	collapsed: { active: FrameState; inactive: FrameState | null } | null;
}

/** The frame of a window that lacks some of the boxes in `boxes`. */
export interface LackingFrames extends WindowFrames {
	/** The boxes whose lack changes the frame. */
	boxes: BoxRole[];
	/** Those that the window lacks, never none. */
	lacks: BoxRole[];
}

/** A window type's frames, with every box and without. */
export interface WindowModel extends WindowFrames {
	typeName: string;
	/** The window has Kaleidoscope's own frame, which has no art to model. */
	builtIn: boolean;
	/** Left out where the frame is the same whichever boxes a window has. */
	lacking?: LackingFrames[];
	/**
	 * One for each state fitted, one for each that has no art, and one for each
	 * that is approximate for a reason of its own in a window that lacks a box.
	 */
	checks: Check[];
}

/** What moves a piece of a side, or changes its length. */
export type CellKind = "lead" | "trail" | "grow" | "plate" | "float";

type Axis = "x" | "y";
type ClassifiedCell = Cell & { kind: CellKind; start: number; length: number };

/** Where a piece ends in `a`. */
const cellEnd = (cell: ClassifiedCell) => cell.start + cell.length;

const SAMPLES = ["a", "b", "wide", "odd"] as const;
/** The samples whose windows differ in size, not in the title alone. */
const SIZES = ["a", "b", "odd"] as const;
type Size = (typeof SIZES)[number];
const BAD_ORDER = "its pieces are in an order the model does not have";
const UNEVEN = "its fills do not share the space equally";
const NO_PIECES = "its pieces change with the window's size";

const lengthOf = (rect: Rect, axis: Axis) => (axis === "x" ? rect.w : rect.h);
const endOf = (rect: Rect, axis: Axis) => rect[axis] + lengthOf(rect, axis);
const atLeastZero = (length: number) => Math.max(0, length);

/**
 * The length of each of `count` fills that share `free` pixels: equal shares,
 * with the remainder on the last ones.
 */
export function fillLengths(free: number, count: number): number[] {
	return Array.from({ length: count }, (_, i) =>
		Math.floor((free + i) / count),
	);
}

/**
 * How much of the `free` pixels of a bar lies before a centered title group.
 * Scriptoscope halves the content's width and the title's each for itself, so
 * where the odd pixel goes depends on the content's width and not on `free`
 * alone.
 */
export const roomBefore = (free: number, lean: number, contentWidth: number) =>
	Math.floor((free + lean + (contentWidth % 2 === 0 ? 1 : 0)) / 2);

/** The rect with another start and length along the axis. */
const along = (rect: Rect, axis: Axis, start: number, length: number): Rect =>
	axis === "x"
		? { ...rect, x: start, w: length }
		: { ...rect, y: start, h: length };

/**
 * Says what each piece of one side follows, and gives its place in `a`. A
 * piece with no length is left out. `fullA` and `fullB` are where the side
 * ends in `a` and in `b`.
 */
export function classifyCells(
	cells: Cell[],
	axis: Axis,
	fullA: number,
	fullB: number,
): ClassifiedCell[] {
	const kindOf = ({ a, b, wide }: Cell): CellKind => {
		const length = lengthOf(a, axis);
		if (length !== lengthOf(b, axis)) return "grow";
		if (length !== lengthOf(wide, axis)) return "plate";
		// A cap beside a title that is not centered stays where it is when the
		// window grows, but not when the title does.
		if (a[axis] !== wide[axis]) return "float";
		if (a[axis] === b[axis]) return "lead";
		return fullA - endOf(a, axis) === fullB - endOf(b, axis)
			? "trail"
			: "float";
	};
	return cells
		.filter((cell) => lengthOf(cell.a, axis) > 0 || lengthOf(cell.b, axis) > 0)
		.map((cell) => ({
			...cell,
			kind: kindOf(cell),
			start: cell.a[axis],
			length: lengthOf(cell.a, axis),
		}));
}

/** Which step of a picture `period` long shows at `at` in a fill. */
const SOURCES: [
	mode: FillMode,
	source: (at: number, period: number, length: number) => number,
][] = [
	["tile", (at, period) => at % period],
	[
		"tile-end",
		(at, period, length) =>
			(at + ((period - (length % period)) % period)) % period,
	],
	["stretch", (at, period, length) => Math.floor((at * period) / length)],
];

/**
 * Every way of filling `at` with `art` that gives the drawn pixels, or those of
 * `shown`, the part of `at` that no other piece covers.
 */
function matchingModes(
	drawn: Image,
	art: Image,
	at: Rect,
	axis: Axis,
	shown = at,
): FillMode[] {
	const length = lengthOf(at, axis);
	const period = axis === "x" ? art.width : art.height;
	// A piece outside the template has no pixels.
	if (period === 0) return [];
	const target = crop(drawn, shown);
	const seen = { ...shown, x: shown.x - at.x, y: shown.y - at.y };
	const whole = { x: 0, y: 0, w: art.width, h: art.height };
	const steps = Array.from({ length: period }, (_, step) =>
		crop(art, along(whole, axis, step, 1)),
	);
	const matches = SOURCES.filter(([, source]) => {
		const filled = createImage(at.w, at.h);
		for (let i = 0; i < length; i++) {
			const [x, y] = axis === "x" ? [i, 0] : [0, i];
			paste(filled, steps[source(i, period, length)], x, y);
		}
		return equalImages(crop(filled, seen), target);
	}).map(([mode]) => mode);
	return period === 1 && matches.length > 0 ? ["solid"] : matches;
}

/**
 * How the composition `a` fills a cell with its piece of the template: the
 * first of `tile`, `tile-end` and `stretch` that gives every pixel, `solid`
 * for a piece one pixel long, `null` when none does.
 */
export function fillMode(
	composition: Image,
	template: Image,
	cell: Cell,
	axis: Axis,
): FillMode | null {
	const art = crop(template, cell.src);
	return matchingModes(composition, art, cell.a, axis)[0] ?? null;
}

/**
 * The part of a composition that a side is drawn in. A window that is
 * collapsed in its width is its left and right sides alone, as high as it is.
 */
function stripOf(
	edge: Cell["edge"],
	{ insets, fullWidth, fullHeight }: Composition,
	{ collapsed, collapses }: FrameSamples,
): Rect {
	const { right, left } = insets;
	const { top, bottom } =
		collapsed && collapses === "width" ? { top: 0, bottom: 0 } : insets;
	const h = fullHeight - top - bottom;
	return {
		top: { x: 0, y: 0, w: fullWidth, h: top },
		bottom: { x: 0, y: fullHeight - bottom, w: fullWidth, h: bottom },
		left: { x: 0, y: top, w: left, h },
		right: { x: fullWidth - right, y: top, w: right, h },
	}[edge];
}

const intersect = (rect: Rect, box: Rect): Rect => {
	const x = Math.max(rect.x, box.x);
	const y = Math.max(rect.y, box.y);
	return {
		x,
		y,
		w: Math.max(0, Math.min(rect.x + rect.w, box.x + box.w) - x),
		h: Math.max(0, Math.min(rect.y + rect.h, box.y + box.h) - y),
	};
};

/**
 * How far each upright side reaches into the title bar; 0 where it does not.
 * It is drawn over the bar: over its end, and over its fills too where that end
 * is shorter, as it can be in a window with no box there.
 */
function cornersOf({ cells, a }: FrameSamples): Ends {
	const reaches = (edge: "left" | "right") =>
		cells.some((cell) => cell.edge === edge && cell.a.y < a.insets.top);
	return {
		lead: reaches("left") ? a.insets.left : 0,
		trail: reaches("right") ? a.insets.right : 0,
	};
}

const axisOf = (edge: Cell["edge"]): Axis =>
	edge === "top" || edge === "bottom" ? "x" : "y";

/** The pieces of one side, and the runs and fills cut from its strip. */
function readSide(samples: FrameSamples, edge: Cell["edge"]) {
	const axis = axisOf(edge);
	const strips = {
		a: stripOf(edge, samples.a, samples),
		b: stripOf(edge, samples.b, samples),
		wide: stripOf(edge, samples.wide, samples),
		odd: stripOf(edge, samples.odd, samples),
	};
	// A piece can reach over the frame's corner, which is another side's.
	const inside = samples.cells
		.filter((cell) => cell.edge === edge)
		.map((cell) => ({
			...cell,
			a: intersect(cell.a, strips.a),
			b: intersect(cell.b, strips.b),
			wide: intersect(cell.wide, strips.wide),
			odd: intersect(cell.odd, strips.odd),
		}));
	const start = strips.a[axis];
	const endA = endOf(strips.a, axis);
	const endB = endOf(strips.b, axis);
	const cells = classifyCells(inside, axis, endA, endB);

	let first = 0;
	while (cells[first]?.kind === "lead") first++;
	let last = cells.length;
	while (last > first && cells[last - 1].kind === "trail") last--;
	const middle = cells.slice(first, last);

	let approximate: string | undefined;
	const flag = (reason: string) => {
		approximate ??= reason;
	};

	/** The pixels between two places of `a`, which `b` has at `startB`. */
	const run = (from: number, to: number, startB: number): Run | null => {
		const length = to - from;
		if (length <= 0) return null;
		const image = crop(samples.a.image, along(strips.a, axis, from, length));
		const inB = crop(samples.b.image, along(strips.b, axis, startB, length));
		if (!equalImages(image, inB))
			flag("its fixed ends change with the window's size");
		return { image, length };
	};

	const corners = edge === "top" ? cornersOf(samples) : { lead: 0, trail: 0 };
	/** The part of a piece that no upright side is drawn over. */
	const shownIn = (sample: (typeof SAMPLES)[number], cell: ClassifiedCell) => {
		const from = strips[sample][axis] + corners.lead;
		const to = endOf(strips[sample], axis) - corners.trail;
		return intersect(
			cell[sample],
			along(strips[sample], axis, from, atLeastZero(to - from)),
		);
	};

	const fill = (cell: ClassifiedCell): Fill => {
		// As thick as the side: the rest of the piece is not drawn.
		const image = crop(
			samples.template,
			axis === "x"
				? { ...cell.src, h: Math.min(cell.src.h, strips.a.h) }
				: { ...cell.src, w: Math.min(cell.src.w, strips.a.w) },
		);
		// One size can hold whole tiles only, where every way draws the same.
		const [mode] = SAMPLES.map((sample) =>
			matchingModes(
				samples[sample].image,
				image,
				cell[sample],
				axis,
				shownIn(sample, cell),
			),
		).reduce((modes, others) => modes.filter((mode) => others.includes(mode)));
		if (!mode) flag("its fill is neither tiled nor stretched");
		return { image, mode: mode ?? "tile", period: lengthOf(cell.src, axis) };
	};

	/**
	 * Fits a stretch of the side that is fills with fixed pieces between them;
	 * `null` for any other. `lengthIn` is how long the model has the stretch.
	 */
	const fitFills = (
		stretch: ClassifiedCell[],
		lengthIn: (sample: Size) => number,
	): Side | null => {
		const growers = stretch.filter((cell) => cell.kind === "grow");
		if (
			stretch[0]?.kind !== "grow" ||
			stretch.at(-1)?.kind !== "grow" ||
			stretch.some((cell) => cell.kind !== "grow" && cell.kind !== "float")
		)
			return null;
		const between: Run[] = [];
		for (const [i, next] of growers.slice(1).entries()) {
			const from = cellEnd(growers[i]);
			const piece = run(from, next.start, endOf(growers[i].b, axis));
			if (!piece) return null;
			between.push(piece);
		}
		const fills = growers.map(fill);
		const fixed = between.reduce((total, { length }) => total + length, 0);
		for (const sample of SIZES) {
			const shares = fillLengths(lengthIn(sample) - fixed, growers.length);
			if (growers.some((cell, i) => lengthOf(cell[sample], axis) !== shares[i]))
				flag(UNEVEN);
		}
		return { lead: null, trail: null, fills, between };
	};

	const leadEnd =
		middle[0]?.start ?? (first > 0 ? cellEnd(cells[first - 1]) : start);
	const trailStart =
		middle.length > 0 ? cellEnd(cells[last - 1]) : (cells[last]?.start ?? endA);

	const lead = run(start, leadEnd, start);
	const trail = run(trailStart, endA, endB - (endA - trailStart));

	return {
		axis,
		cells,
		middle,
		run,
		fill,
		fitFills,
		flag,
		lead,
		trail,
		/** What the upright sides draw over the fills, at their two ends. */
		over: {
			lead: run(leadEnd, start + corners.lead, leadEnd),
			trail: run(endA - corners.trail, trailStart, endB - corners.trail),
		},
		/** The side's length in a sample, less its two ends. */
		middleIn: (sample: Size) =>
			lengthOf(strips[sample], axis) -
			(lead?.length ?? 0) -
			(trail?.length ?? 0),
		/** Why the side does not fit; `undefined` when it does. */
		reason: () => approximate,
	};
}

/** The steps of a picture along the axis, equal where they look the same. */
function stepsOf(image: Image, axis: Axis): string[] {
	const { width, height, data } = image;
	const [length, thickness] = axis === "x" ? [width, height] : [height, width];
	return Array.from({ length }, (_, at) => {
		let step = "";
		for (let across = 0; across < thickness; across++) {
			const [x, y] = axis === "x" ? [at, across] : [across, at];
			const i = (y * width + x) * 4;
			step += data[i + 3] === 0 ? "-," : `${data.subarray(i, i + 4)},`;
		}
		return step;
	});
}

/** How many steps two sides have in common from their starts. */
function commonLength(a: string[], b: string[]): number {
	let length = 0;
	while (length < a.length && a[length] === b[length]) length++;
	return length;
}

/**
 * How many steps are left without the pattern they end in: a fill looks the
 * same in two windows for as long as the shorter one goes on. A pattern shows
 * at least twice.
 */
function withoutPattern(steps: string[]): number {
	const { length } = steps;
	let left = length;
	for (let period = 1; period * 2 <= length; period++) {
		let from = length - period;
		while (from > 0 && steps[from - 1] === steps[from - 1 + period]) from--;
		if (length - from >= period * 2) left = Math.min(left, from);
	}
	return left;
}

/** The lengths of a side's two ends. */
interface Ends {
	lead: number;
	trail: number;
}

/**
 * How much of a side's ends stays when the window grows, by its pixels: up to
 * the ends its pieces give, or up to its fills where no piece is known.
 */
function pinnedEnds(
	samples: FrameSamples,
	edge: Cell["edge"],
	pieces: Ends | null,
): Ends {
	const steps = (composition: Composition) =>
		stepsOf(
			crop(composition.image, stripOf(edge, composition, samples)),
			axisOf(edge),
		);
	const a = steps(samples.a);
	const b = steps(samples.b);
	const pinned = (inA: string[], inB: string[], limit?: number) => {
		const length = commonLength(inA, inB);
		return limit === undefined
			? withoutPattern(inA.slice(0, length))
			: Math.min(length, limit);
	};
	const lead = pinned(a, b, pieces?.lead);
	const trail = pinned(a.toReversed(), b.toReversed(), pieces?.trail);
	return { lead, trail: Math.min(trail, a.length - lead) };
}

/** Cuts runs and tiles from a side as the composition `a` has it. */
function cutter(samples: FrameSamples, edge: Cell["edge"]) {
	const { a } = samples;
	const axis = axisOf(edge);
	const strip = stripOf(edge, a, samples);
	const start = strip[axis];
	const cut = (from: number, to: number) =>
		crop(a.image, along(strip, axis, start + from, to - from));
	return {
		length: lengthOf(strip, axis),
		run: (from: number, to: number): Run | null =>
			to > from ? { image: cut(from, to), length: to - from } : null,
		/** A stretch of the side as one tile, with no runs. */
		tile: (from: number, to: number): Side | null =>
			to > from
				? {
						lead: null,
						trail: null,
						fills: [{ image: cut(from, to), mode: "tile", period: to - from }],
						between: [],
					}
				: null,
	};
}

/** A side that does not fit: its ends, and its middle in `a` as one tile. */
function approximateSide(
	samples: FrameSamples,
	edge: Cell["edge"],
	pieces: Ends | null,
	approximate: string,
): Side {
	const { lead, trail } = pinnedEnds(samples, edge, pieces);
	const { length, run, tile } = cutter(samples, edge);
	return {
		lead: run(0, lead),
		trail: run(length - trail, length),
		fills: tile(lead, length - trail)?.fills ?? [],
		between: [],
		approximate,
	};
}

/**
 * The lean of a title that has `leanInOdd` pixels more before it than after it
 * in the sample `odd`. Scriptoscope rounds half of an odd title down where the
 * bar's fixed pieces before the title are longer than those after it, and up
 * in any other bar. Only a title of odd width shows which.
 */
function leanOf({ odd, compose }: FrameSamples, leanInOdd: number): number {
	const { titleRect } = compose(...FRAME_SIZES.odd, {
		titleWidthPx: FRAME_SIZES.title + 1,
	});
	return leanInOdd + (titleRect.x === odd.titleRect.x ? 1 : 0);
}

/**
 * A top side that does not fit: its ends, and what is on each side of the
 * title in `a` as one tile. The caps are in those tiles, and the plate is what
 * a bar with an empty title has in the title's place.
 */
function approximateTopSide(
	samples: FrameSamples,
	pieces: Ends | null,
	approximate: string,
): TopSide {
	const { a, b, wide, odd } = samples;
	const ends = pinnedEnds(samples, "top", pieces);
	const { length, run, tile } = cutter(samples, "top");
	const sideOf = (lead: number, trail: number) => ({
		lead: run(0, lead),
		trail: run(length - trail, length),
		approximate,
	});
	const { x, w } = a.titleRect;
	if (w === 0)
		return {
			...sideOf(ends.lead, ends.trail),
			before: tile(ends.lead, length - ends.trail),
			after: null,
			title: null,
		};

	// Before a title that never moves there is nothing but the lead.
	const atStart = x === b.titleRect.x && x === wide.titleRect.x;
	const lead = atStart ? x : Math.min(ends.lead, x);
	const trail = Math.min(ends.trail, length - x - w);
	const leanIn = ({ titleRect, fullWidth }: Composition) =>
		titleRect.x - lead - (fullWidth - trail - titleRect.x - titleRect.w);
	const untitled = samples.compose(...FRAME_SIZES.a, { titleWidthPx: 0 });
	const plate = { x, y: 0, w, h: a.insets.top };
	return {
		...sideOf(lead, trail),
		before: tile(lead, x),
		after: tile(x + w, length - trail),
		title: {
			anchor: atStart ? "start" : "center",
			lean: atStart ? 0 : leanOf(samples, leanIn(odd)),
			capBefore: null,
			capAfter: null,
			plate: { image: crop(untitled.image, plate), mode: "tile", period: w },
		},
	};
}

/** Whether a side with no known piece has none: nothing is drawn on it. */
function isEmpty(samples: FrameSamples, edge: Cell["edge"]): boolean {
	if (samples.cells.length > 0) return true;
	const side = crop(samples.a.image, stripOf(edge, samples.a, samples));
	return equalImages(side, createImage(side.width, side.height));
}

const lengthOfRun = (run: Run | null | undefined) => run?.length ?? 0;

const endsOf = ({ lead, trail }: Pick<Side, "lead" | "trail">): Ends => ({
	lead: lengthOfRun(lead),
	trail: lengthOfRun(trail),
});

function fitSide(samples: FrameSamples, edge: Cell["edge"]): Side | null {
	const side = readSide(samples, edge);
	const { cells, middle, lead, trail } = side;
	if (cells.length === 0)
		return isEmpty(samples, edge)
			? null
			: approximateSide(samples, edge, null, NO_PIECES);
	const fitted = side.fitFills(middle, side.middleIn);
	const reason = side.reason();
	return fitted && reason === undefined
		? { ...fitted, lead, trail }
		: approximateSide(samples, edge, endsOf(side), reason ?? BAD_ORDER);
}

function fitTopSide(samples: FrameSamples): TopSide {
	const side = readSide(samples, "top");
	if (side.cells.length === 0)
		return isEmpty(samples, "top")
			? { lead: null, trail: null, before: null, after: null, title: null }
			: approximateTopSide(samples, null, NO_PIECES);
	const fitted = fitTitleBar(samples, side);
	const reason = side.reason();
	return fitted && reason === undefined
		? fitted
		: approximateTopSide(samples, endsOf(side), reason ?? BAD_ORDER);
}

/** Fits the pieces of a top side; `null` for an order the model lacks. */
function fitTitleBar(
	samples: FrameSamples,
	side: ReturnType<typeof readSide>,
): TopSide | null {
	const { axis, middle, middleIn, run, fill, fitFills, flag, lead, trail } =
		side;
	const { over } = side;

	const plateAt = middle.findIndex((cell) => cell.kind === "plate");
	if (plateAt < 0) {
		const before = fitFills(middle, middleIn);
		if (!before) return null;
		const middlePart = { ...before, lead: over.lead, trail: over.trail };
		return { lead, trail, before: middlePart, after: null, title: null };
	}

	// The fixed pieces between the plate and the nearest fills are its caps.
	const plate = middle[plateAt];
	let from = plateAt;
	while (middle[from - 1]?.kind === "float") from--;
	let to = plateAt + 1;
	while (middle[to]?.kind === "float") to++;
	const cellsBefore = middle.slice(0, from);
	const cellsAfter = middle.slice(to);
	if (cellsBefore.length > 0 && cellsAfter.length === 0) {
		flag("its title follows the end of the bar");
		return null;
	}

	const groupStart = middle[from];
	const groupEnd = middle[to - 1];
	const leanInOdd =
		groupStart.odd.x -
		middle[0].odd.x -
		(endOf(middle[middle.length - 1].odd, axis) - endOf(groupEnd.odd, axis));
	const centered = cellsBefore.length > 0;
	const lean = centered ? leanOf(samples, leanInOdd) : 0;

	const freeIn = (sample: Size) =>
		middleIn(sample) -
		(endOf(groupEnd[sample], axis) - groupStart[sample][axis]);
	const beforeIn = (sample: Size) =>
		centered ? roomBefore(freeIn(sample), lean, FRAME_SIZES[sample][0]) : 0;
	const before = fitFills(cellsBefore, beforeIn);
	const after = fitFills(
		cellsAfter,
		(sample) => freeIn(sample) - beforeIn(sample),
	);
	if ((centered && !before) || (cellsAfter.length > 0 && !after)) return null;

	const title: TitleGroup = {
		anchor: centered ? "center" : "start",
		lean,
		capBefore: run(groupStart.start, plate.start, groupStart.b.x),
		capAfter: run(cellEnd(plate), cellEnd(groupEnd), endOf(plate.b, axis)),
		plate: fill(plate),
	};
	return {
		lead,
		trail,
		before: before && { ...before, lead: over.lead },
		after: after && { ...after, trail: over.trail },
		title,
	};
}

/**
 * Fits the model of a frame to the samples of it. A side that does not fit
 * keeps its two ends with one tile between them, and says why in its
 * `approximate`.
 */
export function fitFrameState(samples: FrameSamples): FrameState {
	const { a, b, wide } = samples;
	const top = fitTopSide(samples);
	const widgets = a.widgets.map(({ role, rect }): Widget => {
		/** The box's distance to each thing it can follow, in one sample. */
		const placeIn = ({ widgets, titleRect, ...frame }: Composition) => {
			const box = widgets.find((each) => each.role === role)?.rect;
			return (
				box && {
					width: box.w,
					height: box.h,
					start: box.x,
					end: frame.fullWidth - endOf(box, "x"),
					title: box.x - endOf(titleRect, "x"),
					top: box.y,
					bottom: frame.fullHeight - endOf(box, "y"),
				}
			);
		};
		const [inA, inB, inWide] = [a, b, wide].map(placeIn);
		const follows = (what: keyof NonNullable<typeof inA>) =>
			inA?.[what] === inB?.[what] && inA?.[what] === inWide?.[what];
		const isBeside = top.title?.anchor === "start" && follows("title");
		const pinned = (["start", "end"] as const).find(follows);
		const atTop = follows("top");
		const atBottom = follows("bottom");
		if (
			!follows("width") ||
			!follows("height") ||
			(!pinned && !isBeside) ||
			(!atTop && !atBottom)
		)
			top.approximate ??= `its ${role} box follows neither end`;
		const [width, height] = FRAME_SIZES.a;
		const { image } = samples.compose(width, height, { pressedWidget: role });
		return {
			role,
			rect,
			pinned: pinned ?? (isBeside ? "title" : "start"),
			fromEnd: a.fullWidth - endOf(rect, "x"),
			fromTitle: rect.x - endOf(a.titleRect, "x"),
			pinnedY: atBottom && !atTop ? "end" : "start",
			fromBottom: a.fullHeight - endOf(rect, "y"),
			pressed: crop(image, rect),
		};
	});
	return {
		insets: a.insets,
		barHeight: a.insets.top,
		titleRect: a.titleRect,
		top,
		bottom: fitSide(samples, "bottom"),
		left: fitSide(samples, "left"),
		right: fitSide(samples, "right"),
		widgets,
	};
}

/** The fill of a side, or of a stretch of one, that is tiled alone. */
export function tiledFill(side: Side | null): Fill | null {
	const [fill, another] = side?.fills ?? [];
	return fill && !another && isTiled(fill) ? fill : null;
}

const isTiled = ({ mode }: Fill) => mode === "tile" || mode === "tile-end";

const isOpaque = ({ data }: Image) => {
	for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) return false;
	return true;
};

/**
 * The frame as its CSS can draw it. A page clips tiles to one of an element's
 * boxes only, which three frames ask too much of:
 * - Tiles that share a side with another fill. They are drawn stretched.
 * - Tiles down a side whose end is shorter than the other side's, where the
 *   pixels between the two ends depend on the window's height.
 * - Tiles along a top side with no title, over a side that is tiled too: they
 *   run on under the top side's ends, and show through their clear pixels.
 * Each such side is approximate, and says why. `clipsTop` is a window whose top
 * side is clipped apart from the others, as a pop-up window's is: nothing shows
 * through its ends.
 */
export function asPageDraws(state: FrameState, clipsTop = false): FrameState {
	const stretched = (side: Side | null): Side | null =>
		side && side.fills.length > 1 && side.fills.some(isTiled)
			? {
					...side,
					fills: side.fills.map((fill) =>
						isTiled(fill) ? { ...fill, mode: "stretch" } : fill,
					),
				}
			: side;
	const flagged = <T extends Side | TopSide>(
		side: T,
		reason: string | false | undefined,
	): T =>
		reason ? { ...side, approximate: side.approximate ?? reason } : side;
	const STRETCHED = "its tiled fills are drawn stretched";

	const plain = (side: Side | null) => {
		const drawn = stretched(side);
		return drawn && flagged(drawn, drawn !== side && STRETCHED);
	};
	/** Whether a side's tiles run into an end shorter than the other side's. */
	const outOfStep = (side: Side, other: Side | null) => {
		const end = tiledFill(side)?.mode === "tile" ? "trail" : "lead";
		return (
			tiledFill(side) !== null &&
			tiledFill(other) !== null &&
			lengthOfRun(side[end]) < lengthOfRun(other?.[end])
		);
	};
	const upright = (side: Side | null, other: Side | null) => {
		const drawn = plain(side);
		return (
			drawn &&
			flagged(
				drawn,
				outOfStep(drawn, other) && "its tiles do not meet its shorter end",
			)
		);
	};

	const { top, bottom, left, right } = state;
	const before = stretched(top.before);
	const after = stretched(top.after);
	const showsThrough =
		!clipsTop &&
		top.title === null &&
		tiledFill(before) !== null &&
		(tiledFill(left) !== null || tiledFill(right) !== null) &&
		[top.lead, top.trail].some((run) => run && !isOpaque(run.image));
	return {
		...state,
		top: flagged(
			{ ...top, before, after },
			before !== top.before || after !== top.after
				? STRETCHED
				: showsThrough && "its tiles show through its ends",
		),
		bottom: plain(bottom),
		left: upright(left, right),
		right: upright(right, left),
	};
}

/** The least box that has all of a picture's pixels that are not clear. */
function inkOf({ width, height, data }: Image): Rect {
	let [left, top, right, bottom] = [width, height, 0, 0];
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++)
			if (data[(y * width + x) * 4 + 3] > 0) {
				left = Math.min(left, x);
				top = Math.min(top, y);
				right = Math.max(right, x + 1);
				bottom = Math.max(bottom, y + 1);
			}
	return right > left
		? { x: left, y: top, w: right - left, h: bottom - top }
		: { x: 0, y: 0, w: 0, h: 0 };
}

const sameRect = (a: Rect, b: Rect) =>
	a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

/** What two places have in common; `null` for nothing. */
export function overlap(a: Rect, b: Rect): Rect | null {
	const x = Math.max(a.x, b.x);
	const y = Math.max(a.y, b.y);
	const w = Math.min(endOf(a, "x"), endOf(b, "x")) - x;
	const h = Math.min(endOf(a, "y"), endOf(b, "y")) - y;
	return w > 0 && h > 0 ? { x, y, w, h } : null;
}

/**
 * The picture that a rolled up window is at every size, or `null` for one that
 * is a bar as wide as the window.
 */
export function fixedPictureOf(samples: FrameSamples): FixedPicture | null {
	const { a, collapsed, collapses } = samples;
	if (!collapsed || collapses === "width") return null;
	const at = inkOf(a.image);
	if (at.w === 0) return null;
	const image = crop(a.image, at);
	const same = (["b", "wide", "odd"] as const).every((name) => {
		const other = samples[name];
		return (
			sameRect(inkOf(other.image), at) &&
			sameRect(other.titleRect, a.titleRect) &&
			equalImages(crop(other.image, at), image)
		);
	});
	return same ? { image, at } : null;
}

/** The frame of a window that is rolled up to a picture. */
function fixedFrame(samples: FrameSamples, fixed: FixedPicture): FrameState {
	const { insets, barHeight, titleRect, widgets } = fitFrameState(samples);
	return {
		insets,
		barHeight,
		titleRect: overlap(titleRect, fixed.at) ?? { x: 0, y: 0, w: 0, h: 0 },
		top: { lead: null, trail: null, before: null, after: null, title: null },
		bottom: null,
		left: null,
		right: null,
		// A box that is not on the picture is not to be seen.
		widgets: widgets.flatMap((widget): Widget[] => {
			const { x, y } = widget.rect;
			const rect = overlap(widget.rect, fixed.at);
			if (!rect) return [];
			const inBox = { ...rect, x: rect.x - x, y: rect.y - y };
			return [
				{
					...widget,
					rect,
					pinned: "start",
					pinnedY: "start",
					pressed: crop(widget.pressed, inBox),
				},
			];
		}),
		fixed,
	};
}

/**
 * The pictures of a window that is one, in each state there is art for. `null`
 * where a state is no picture or has another place, and where the collapse box
 * is not on it: nothing would be there to open the window by. With `pictured`
 * that is known already: of a window that lacks boxes, from the whole one.
 */
export function fixedPictures(
	active: FrameSamples | null,
	inactive: FrameSamples | null,
	pictured?: boolean,
): Record<WindowStateName, FixedPicture | null> | null {
	const box = active?.a.widgets.find(({ role }) => role === "collapse");
	const first = active && fixedPictureOf(active);
	const second = inactive && fixedPictureOf(inactive);
	if (!first || pictured === false) return null;
	if (!pictured && !(box && overlap(box.rect, first.at))) return null;
	if (inactive && !(second && sameRect(second.at, first.at))) return null;
	return { active: first, inactive: second };
}

/** A check that says something no count of pixels does. */
const note = (reason: string): Check => ({
	status: "approximate",
	differingPixels: 0,
	checkedSizes: [],
	reason,
});

/** Checks a frame as any window has it. */
const checkFrame = (state: FrameState, samples: FrameSamples): Check =>
	checkFrameState(state, samples);

/** Fits and checks one window type; `form` ends each reason about its art. */
function fitType(
	source: SchemeSource,
	typeName: string,
	collapsed: boolean,
	form: string,
	check: typeof checkFrame,
	lacks: readonly BoxRole[] = [],
	pictured?: boolean,
): Pick<WindowModel, "builtIn" | "active" | "inactive" | "checks"> {
	const checks: Check[] = [];
	const { titleSamples } = source.loaded.manifest.windowTypes[typeName] ?? {};
	const sampledIn = {
		active: sampleAnyWindow(source, typeName, "active", collapsed, lacks),
		inactive: sampleAnyWindow(source, typeName, "inactive", collapsed, lacks),
	};
	const samplesIn = (state: WindowStateName) => {
		const sampled = sampledIn[state];
		return sampled && "samples" in sampled ? sampled.samples : null;
	};
	const pictures = fixedPictures(
		samplesIn("active"),
		samplesIn("inactive"),
		pictured,
	);
	const fit = (state: WindowStateName) => {
		const sampled = sampledIn[state];
		if (!sampled || "builtIn" in sampled) return sampled;
		const { samples } = sampled;
		const picture = pictures?.[state];
		const model = picture
			? fixedFrame(samples, picture)
			: asPageDraws(fitFrameState(samples), typeName === POPUP_TYPE);
		checks.push(check(model, samples));
		const titleColor = titleSamples?.[state]?.text?.displayRgb;
		return titleColor ? { ...model, titleColor } : model;
	};
	const active = fit("active");
	const inactive = fit("inactive");
	if ((active && "builtIn" in active) || (inactive && "builtIn" in inactive))
		return {
			builtIn: true,
			active: null,
			inactive: null,
			checks: [note(`Kaleidoscope's built-in frame${form}`)],
		};
	if (!active || !inactive) {
		const missing = active ? "inactive " : inactive ? "active " : "";
		checks.push(note(`the scheme has no ${missing}art for this window${form}`));
	}
	return {
		builtIn: false,
		active: active ?? inactive,
		inactive: active && inactive,
		checks,
	};
}

/**
 * An open frame as a window with no collapsed form has it rolled up: without its
 * upright sides. A bar with a title is not drawn anew, and keeps what they draw
 * over it.
 */
export function rolledUp(state: FrameState): FrameState {
	const { top } = state;
	const before = top.before && { ...top.before, lead: null, trail: null };
	return {
		...state,
		top: top.title ? top : { ...top, before },
		left: null,
		right: null,
	};
}

/**
 * Checks a window with no collapsed form rolled up, with the frame it has open.
 * Kaleidoscope looks up the open form's art for it, and draws the top and the
 * bottom side of it alone. So does Scriptoscope, and so does the page.
 */
function checkRolledUp(
	source: SchemeSource,
	typeName: string,
	{ active, inactive }: Pick<WindowFrames, "active" | "inactive">,
	lacks: readonly BoxRole[] = [],
): Check[] {
	return (["active", "inactive"] as const).flatMap((state) => {
		const frame = state === "active" ? active : inactive;
		const sampled = sampleAnyWindow(source, typeName, state, true, lacks);
		return frame && sampled && "samples" in sampled
			? [checkFrameState(rolledUp(frame), sampled.samples)]
			: [];
	});
}

/**
 * The type that a collapsed window is fitted from: the scheme's own for it, or
 * `null` for one that is rolled up with the frame it has open. A window with its
 * title down its side has no such frame: Kaleidoscope draws its left and right
 * sides alone, from the open form's art where the scheme has no other. They are
 * then as high as the window, over what are the ends of the top and the bottom.
 */
function shutTypeOf(
	source: SchemeSource,
	typeName: string,
	collapsedTypeName: string | null,
): string | null {
	if (collapsedTypeName === null) return null;
	if (source.loaded.manifest.windowTypes[collapsedTypeName])
		return collapsedTypeName;
	return SIDE_TYPES.includes(typeName) ? typeName : null;
}

/** The names in words: "close, zoom or collapse". */
export const orList = (names: readonly string[]): string =>
	[names.slice(0, -1).join(", "), ...names.slice(-1)]
		.filter((each) => each !== "")
		.join(" or ");

/** Every choice of one or more of the boxes. */
function choicesOf(boxes: BoxRole[]): BoxRole[][] {
	const choices: BoxRole[][] = [];
	for (const box of boxes)
		choices.push([box], ...choices.map((choice) => [...choice, box]));
	return choices;
}

/**
 * Fits the frames of a window that lacks boxes, one for each choice of them.
 * The checks are those of the frames that are approximate for a reason that
 * `whole`, the window with all its boxes, has not given.
 */
function fitLacking(
	source: SchemeSource,
	typeName: string,
	collapsedTypeName: string | null,
	whole: WindowModel,
	check: typeof checkFrame,
): Pick<WindowModel, "lacking" | "checks"> {
	const { windowTypes } = source.loaded.manifest;
	const shutType = shutTypeOf(source, typeName, collapsedTypeName);
	const shutName = whole.collapsed && shutType;
	const rollsUp = collapsedTypeName !== null && shutType === null;
	const types = shutName ? [typeName, shutName] : [typeName];
	const boxes = [
		...new Set(types.flatMap((name) => boxesWithPieces(windowTypes[name]))),
	];
	const known = new Set(
		whole.checks
			.filter(({ status }) => status !== "exact")
			.map(({ reason }) => reason),
	);
	const pictured = Boolean(whole.collapsed?.active.fixed);
	const found: { check: Check; lacks: BoxRole[] }[] = [];
	const lacking = choicesOf(boxes).map((lacks): LackingFrames => {
		const open = fitType(source, typeName, false, "", check, lacks);
		const shut = shutName
			? fitType(source, shutName, true, "", check, lacks, pictured)
			: null;
		const checks = [
			...open.checks,
			...(shut ? shut.checks : []),
			...(rollsUp ? checkRolledUp(source, typeName, open, lacks) : []),
		];
		for (const check of checks)
			if (check.status !== "exact" && !known.has(check.reason))
				found.push({ check, lacks });
		return {
			boxes,
			lacks,
			active: open.active,
			inactive: open.inactive,
			collapsed: shut?.active
				? { active: shut.active, inactive: shut.inactive }
				: null,
		};
	});
	const checks = found.map(({ check, lacks }) => ({
		...check,
		reason: `${check.reason ?? "some pixels differ"}, in a window with no ${orList(lacks)} box`,
	}));
	return lacking.length > 0 ? { lacking, checks } : { checks };
}

/**
 * Fits a window type whole: active, inactive and, where the scheme has the
 * type that `collapsedTypeName` names, collapsed. The checks say how close
 * each state is to Scriptoscope's drawing, and which states have no art. `check`
 * compares a state with that drawing, for a window that is not drawn as its
 * frame alone.
 */
export function fitWindow(
	source: SchemeSource,
	typeName: string,
	collapsedTypeName: string | null,
	check = checkFrame,
): WindowModel {
	const fitted = fitAll(source, typeName, collapsedTypeName, check);
	// The rules of a window that lacks a box are laid over the whole one's: all
	// of them are pictures, or none is.
	const mixed =
		fitted.collapsed?.active.fixed &&
		fitted.lacking?.some(
			({ collapsed }) => collapsed && !collapsed.active.fixed,
		);
	return mixed
		? fitAll(source, typeName, collapsedTypeName, check, false)
		: fitted;
}

/** Fits a window with all its boxes, and for each choice that it can lack. */
function fitAll(
	source: SchemeSource,
	typeName: string,
	collapsedTypeName: string | null,
	check: typeof checkFrame,
	pictured?: boolean,
): WindowModel {
	const whole = fitWhole(source, typeName, collapsedTypeName, check, pictured);
	// A pop-up window never has a box: its one frame is that of none.
	if (!whole.active || typeName === POPUP_TYPE) return whole;
	const { lacking, checks } = fitLacking(
		source,
		typeName,
		collapsedTypeName,
		whole,
		check,
	);
	return {
		...whole,
		...(lacking && { lacking }),
		checks: [...whole.checks, ...checks],
	};
}

/** Fits a window that has every box its frame has a place for. */
function fitWhole(
	source: SchemeSource,
	typeName: string,
	collapsedTypeName: string | null,
	check: typeof checkFrame,
	pictured?: boolean,
): WindowModel {
	const open = fitType(source, typeName, false, "", check);
	const model = { typeName, ...open, collapsed: null };
	if (open.builtIn || collapsedTypeName === null) return model;
	const shutType = shutTypeOf(source, typeName, collapsedTypeName);
	if (shutType === null)
		return {
			...model,
			checks: [...open.checks, ...checkRolledUp(source, typeName, open)],
		};
	const { active, inactive, checks } = fitType(
		source,
		shutType,
		true,
		shutType === typeName ? "" : ", collapsed",
		check,
		[],
		pictured,
	);
	return {
		...model,
		collapsed: active && { active, inactive },
		checks: [...open.checks, ...checks],
	};
}
