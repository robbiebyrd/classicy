import {
	createImage,
	crop,
	equalImages,
	type Image,
	paste,
	type Rect,
} from "../pixels.ts";
import {
	type Cell,
	type Composition,
	FRAME_SIZES,
	type FrameSamples,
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

/** The plate behind the title, with the caps on its two ends. */
export interface TitleGroup {
	/** Centered in the bar's free space, or right after the lead run. */
	anchor: "center" | "start";
	/**
	 * How much longer the stretch before the group is than the one after it,
	 * each with its fills and the fixed pieces between them. The group starts
	 * `floor((free + lean) / 2)` into the free space. 0 when the anchor is
	 * `start`.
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
	 * title. It has no lead or trail of its own, and neither has `after`.
	 */
	before: Side | null;
	/** The fills after the title group. */
	after: Side | null;
	title: TitleGroup | null;
	approximate?: string;
}

/** A control box, whose picture at rest is part of the top side. */
export interface Widget {
	role: "close" | "zoom" | "collapse";
	/** Its place in a window with the content size `FRAME_SIZES.a`. */
	rect: Rect;
	/** The end of the bar it stays with. */
	pinned: "start" | "end";
	/** The pixels between the box and the bar's right end. */
	fromEnd: number;
	pressed: Image;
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

const lengthOf = (rect: Rect, axis: Axis) => (axis === "x" ? rect.w : rect.h);
const endOf = (rect: Rect, axis: Axis) => rect[axis] + lengthOf(rect, axis);

/**
 * The length of each of `count` fills that share `free` pixels: equal shares,
 * with the remainder on the last ones.
 */
export function fillLengths(free: number, count: number): number[] {
	return Array.from({ length: count }, (_, i) =>
		Math.floor((free + i) / count),
	);
}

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

/** Every way of filling `at` with `art` that gives the drawn pixels. */
function matchingModes(
	drawn: Image,
	art: Image,
	at: Rect,
	axis: Axis,
): FillMode[] {
	const length = lengthOf(at, axis);
	const period = axis === "x" ? art.width : art.height;
	const target = crop(drawn, at);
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
		return equalImages(filled, target);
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

/** The part of a composition that a side is drawn in. */
function stripOf(
	edge: Cell["edge"],
	{ insets, fullWidth, fullHeight }: Composition,
): Rect {
	const { top, right, bottom, left } = insets;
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

/** The pieces of one side, and the runs and fills cut from its strip. */
function readSide(samples: FrameSamples, edge: Cell["edge"]) {
	const axis: Axis = edge === "top" || edge === "bottom" ? "x" : "y";
	const strips = {
		a: stripOf(edge, samples.a),
		b: stripOf(edge, samples.b),
		wide: stripOf(edge, samples.wide),
		odd: stripOf(edge, samples.odd),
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
			matchingModes(samples[sample].image, image, cell[sample], axis),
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
		/** The side's length in a sample, less its two ends. */
		middleIn: (sample: Size) =>
			lengthOf(strips[sample], axis) -
			(lead?.length ?? 0) -
			(trail?.length ?? 0),
		/** The reason in the shape a side holds it: no key when there is none. */
		reason: () => (approximate === undefined ? {} : { approximate }),
	};
}

function fitSide(samples: FrameSamples, edge: Cell["edge"]): Side | null {
	const side = readSide(samples, edge);
	const { cells, middle, lead, trail } = side;
	if (cells.length === 0) return null;
	const fitted = side.fitFills(middle, side.middleIn);
	if (!fitted) side.flag(BAD_ORDER);
	const { fills, between } = fitted ?? { fills: [], between: [] };
	return { lead, trail, fills, between, ...side.reason() };
}

function fitTopSide(samples: FrameSamples): TopSide {
	const side = readSide(samples, "top");
	const { axis, middle, middleIn, run, fill, fitFills, flag, lead, trail } =
		side;
	const unfit = (reason: string): TopSide => {
		flag(reason);
		return {
			lead,
			trail,
			before: null,
			after: null,
			title: null,
			...side.reason(),
		};
	};
	if (side.cells.length === 0)
		return { lead, trail, before: null, after: null, title: null };

	const plateAt = middle.findIndex((cell) => cell.kind === "plate");
	if (plateAt < 0) {
		const before = fitFills(middle, middleIn);
		if (!before) return unfit(BAD_ORDER);
		return { lead, trail, before, after: null, title: null, ...side.reason() };
	}

	// The fixed pieces between the plate and the nearest fills are its caps.
	const plate = middle[plateAt];
	let from = plateAt;
	while (middle[from - 1]?.kind === "float") from--;
	let to = plateAt + 1;
	while (middle[to]?.kind === "float") to++;
	const cellsBefore = middle.slice(0, from);
	const cellsAfter = middle.slice(to);
	if (cellsBefore.length > 0 && cellsAfter.length === 0)
		return unfit("its title follows the end of the bar");

	const groupStart = middle[from];
	const groupEnd = middle[to - 1];
	const leanIn = (sample: "a" | "odd") =>
		groupStart[sample].x -
		middle[0][sample].x -
		(endOf(middle[middle.length - 1][sample], axis) -
			endOf(groupEnd[sample], axis));
	const centered = cellsBefore.length > 0;
	const lean = centered ? Math.max(leanIn("a"), leanIn("odd")) : 0;

	const freeIn = (sample: Size) =>
		middleIn(sample) -
		(endOf(groupEnd[sample], axis) - groupStart[sample][axis]);
	const beforeIn = (sample: Size) =>
		centered ? Math.floor((freeIn(sample) + lean) / 2) : 0;
	const before = fitFills(cellsBefore, beforeIn);
	const after = fitFills(
		cellsAfter,
		(sample) => freeIn(sample) - beforeIn(sample),
	);
	if ((centered && !before) || (cellsAfter.length > 0 && !after))
		return unfit(BAD_ORDER);

	const title: TitleGroup = {
		anchor: centered ? "center" : "start",
		lean,
		capBefore: run(groupStart.start, plate.start, groupStart.b.x),
		capAfter: run(cellEnd(plate), cellEnd(groupEnd), endOf(plate.b, axis)),
		plate: fill(plate),
	};
	return { lead, trail, before, after, title, ...side.reason() };
}

/**
 * Fits the model of a frame to the samples of it. A side that does not fit
 * says why in its `approximate`.
 */
export function fitFrameState(samples: FrameSamples): FrameState {
	const { a, b } = samples;
	const top = fitTopSide(samples);
	const widgets = a.widgets.map(({ role, rect }): Widget => {
		const inB = b.widgets.find((each) => each.role === role)?.rect;
		const fromEnd = a.fullWidth - endOf(rect, "x");
		const atStart = inB?.x === rect.x;
		const atEnd = inB && b.fullWidth - endOf(inB, "x") === fromEnd;
		if (inB?.w !== rect.w || (!atStart && !atEnd))
			top.approximate ??= `its ${role} box follows neither end`;
		const [width, height] = FRAME_SIZES.a;
		const { image } = samples.compose(width, height, { pressedWidget: role });
		return {
			role,
			rect,
			pinned: atEnd && !atStart ? "end" : "start",
			fromEnd,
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
