import type { FillMode } from "../models/frame.ts";
import { createImage, type Rect } from "../pixels.ts";
import {
	type Cell,
	type Composition,
	FRAME_SIZES,
	type FrameSamples,
} from "../sample.ts";

type Edge = Cell["edge"];

/** One piece of a side, in the order the pieces lie along it. */
export interface SyntheticCell {
	/**
	 * `lead`, `trail` and `float` keep their length, `grow` takes a share of
	 * the free space, and `plate` is as long as the title. The first `trail`
	 * starts where all of them fit before the side's end.
	 */
	kind: "lead" | "trail" | "grow" | "plate" | "float";
	/** The piece's length in the template. */
	length: number;
	/** One color, two that alternate, or a color of its own for each step. */
	pixels: "solid" | "stripes" | "ramp";
	/** How a `grow` or a `plate` is filled; `tile` when it is not given. */
	mode?: FillMode;
}

export interface SyntheticSpec {
	top?: SyntheticCell[];
	bottom?: SyntheticCell[];
	left?: SyntheticCell[];
	right?: SyntheticCell[];
	/** Where the first piece of the top side starts; 0 when it is not given. */
	topStart?: number;
	/**
	 * How much more free space is before the title than after it, where the
	 * content is an odd number of pixels wide.
	 */
	lean?: number;
	/**
	 * The lengths of `count` fills that share `free` pixels. Equal when it is
	 * not given, with the remainder on the last ones.
	 */
	share?: (free: number, count: number) => number[];
	/** The control boxes, `at` pixels from the end they follow, or the title's. */
	widgets?: {
		role: Composition["widgets"][number]["role"];
		from: "start" | "end" | "title";
		at: number;
	}[];
}

const INSETS = { top: 20, right: 6, bottom: 8, left: 5 };
const WIDGET_SIZE = 12;
const EDGES = ["top", "bottom", "left", "right"] as const;

/** Red and green of each piece, by its index; blue is the step along it. */
const COLORS = [
	[250, 10],
	[10, 240],
	[230, 220],
	[60, 30],
	[30, 100],
	[200, 60],
	[90, 170],
	[160, 130],
	[120, 0],
	[0, 160],
	[180, 190],
	[70, 80],
	[140, 50],
	[50, 210],
	[210, 150],
	[110, 110],
	[20, 60],
	[240, 90],
	[80, 250],
	[150, 20],
	[40, 140],
	[190, 0],
	[100, 200],
	[220, 120],
] as const;

const STEPS = {
	solid: () => 0,
	stripes: (along: number) => (along % 2) * 200,
	ramp: (along: number) => along * 5,
};

/** Which step of the template shows at `along` in a piece `length` long. */
const SOURCE: Record<
	FillMode,
	(along: number, period: number, length: number) => number
> = {
	solid: () => 0,
	tile: (along, period) => along % period,
	"tile-end": (along, period, length) =>
		period - 1 - ((length - 1 - along) % period),
	stretch: (along, period, length) => Math.floor((along * period) / length),
};

const shareEqually = (free: number, count: number) =>
	Array.from({ length: count }, (_, i) => Math.floor((free + i) / count));

const sum = (values: number[]) =>
	values.reduce((total, value) => total + value, 0);

/** Where each piece lies on a side `side` pixels long. */
function layOut(
	cells: SyntheticCell[],
	start: number,
	side: number,
	titleWidth: number,
	{ lean = 0, share = shareEqually }: SyntheticSpec,
): { start: number; length: number }[] {
	const isGrow = (cell: SyntheticCell) => cell.kind === "grow";
	// A title that does not fit is cut to the room the other pieces leave.
	const others = cells.filter((cell) => !isGrow(cell) && cell.kind !== "plate");
	const room = side - start - sum(others.map((cell) => cell.length));
	const title = Math.min(titleWidth, room);
	const fixed = (cell: SyntheticCell) =>
		isGrow(cell) ? 0 : cell.kind === "plate" ? title : cell.length;
	const free = side - start - sum(cells.map(fixed));
	const plate = cells.findIndex((cell) => cell.kind === "plate");
	const before = cells.slice(0, Math.max(0, plate)).filter(isGrow).length;
	const after = cells.slice(plate + 1).filter(isGrow).length;
	// As Scriptoscope centers a title: a content of even width has one more.
	const content = side - INSETS.left - INSETS.right;
	const centered = Math.floor((free + lean + 1 - (content % 2)) / 2);
	const inRoom = Math.max(0, Math.min(free, centered));
	const freeBefore = before === 0 ? 0 : after === 0 ? free : inRoom;

	const lengths = [
		...share(freeBefore, before),
		...share(free - freeBefore, after),
	];

	const firstTrail = cells.findIndex((cell) => cell.kind === "trail");
	let at = start;
	let grown = 0;
	return cells.map((cell, i) => {
		const length = isGrow(cell) ? lengths[grown++] : fixed(cell);
		if (i === firstTrail) at = side - sum(cells.slice(i).map(fixed));
		const place = { start: at, length };
		at += length;
		return place;
	});
}

/**
 * A window frame drawn in memory at the four sample sizes, with no scheme and
 * no Scriptoscope. No two pieces share a color.
 */
export function syntheticSamples(spec: SyntheticSpec): FrameSamples {
	const pieces = EDGES.flatMap((edge) => {
		const cells = spec[edge] ?? [];
		return cells.map((cell, i) => ({
			edge,
			cell,
			/** Where the piece starts in the template's strip of its side. */
			from: sum(cells.slice(0, i).map((each) => each.length)),
		}));
	});
	if (pieces.length > COLORS.length)
		throw new Error(`a synthetic frame has at most ${COLORS.length} pieces`);

	const lengthOf = (edge: Edge) =>
		sum((spec[edge] ?? []).map((cell) => cell.length));
	const template = createImage(
		Math.max(lengthOf("top"), lengthOf("bottom"), INSETS.left + INSETS.right),
		INSETS.top + Math.max(lengthOf("left"), lengthOf("right")) + INSETS.bottom,
	);
	/** A stretch of a side, in a picture of the frame. */
	const strip = (
		edge: Edge,
		start: number,
		length: number,
		size: { width: number; height: number },
	): Rect =>
		({
			top: { x: start, y: 0, w: length, h: INSETS.top },
			bottom: {
				x: start,
				y: size.height - INSETS.bottom,
				w: length,
				h: INSETS.bottom,
			},
			left: { x: 0, y: INSETS.top + start, w: INSETS.left, h: length },
			right: {
				x: size.width - INSETS.right,
				y: INSETS.top + start,
				w: INSETS.right,
				h: length,
			},
		})[edge];

	const sources = pieces.map(({ edge, cell, from }, i) => {
		const src = strip(edge, from, cell.length, template);
		const vertical = edge === "left" || edge === "right";
		const [red, green] = COLORS[i];
		for (let y = 0; y < src.h; y++)
			for (let x = 0; x < src.w; x++)
				template.data.set(
					[red, green, STEPS[cell.pixels](vertical ? y : x), 255],
					((src.y + y) * template.width + src.x + x) * 4,
				);
		return src;
	});

	const draw = (
		contentW: number,
		contentH: number,
		extra: Parameters<FrameSamples["compose"]>[2] = {},
	): { composition: Composition; rects: Rect[] } => {
		const titleWidth = extra.titleWidthPx ?? FRAME_SIZES.title;
		const fullWidth = INSETS.left + contentW + INSETS.right;
		const fullHeight = INSETS.top + contentH + INSETS.bottom;
		const image = createImage(fullWidth, fullHeight);

		const rects = EDGES.flatMap((edge) => {
			const horizontal = edge === "top" || edge === "bottom";
			return layOut(
				spec[edge] ?? [],
				edge === "top" ? (spec.topStart ?? 0) : 0,
				horizontal ? fullWidth : contentH,
				titleWidth,
				spec,
			).map(({ start, length }) => strip(edge, start, length, image));
		});
		pieces.forEach(({ edge, cell }, i) => {
			const vertical = edge === "left" || edge === "right";
			const at = rects[i];
			const source = SOURCE[cell.mode ?? "tile"];
			for (let y = 0; y < at.h; y++)
				for (let x = 0; x < at.w; x++) {
					const fromX = vertical ? x : source(x, cell.length, at.w);
					const fromY = vertical ? source(y, cell.length, at.h) : y;
					const from =
						((sources[i].y + fromY) * template.width + sources[i].x + fromX) *
						4;
					image.data.set(
						template.data.subarray(from, from + 4),
						((at.y + y) * fullWidth + at.x + x) * 4,
					);
				}
		});

		const plate = rects[pieces.findIndex(({ cell }) => cell.kind === "plate")];
		const placeOf = {
			start: (at: number) => at,
			end: (at: number) => fullWidth - at - WIDGET_SIZE,
			title: (at: number) => (plate ? plate.x + plate.w : 0) + at,
		};
		const widgets = (spec.widgets ?? []).map(({ role, from, at }) => ({
			role,
			rect: {
				x: placeOf[from](at),
				y: 4,
				w: WIDGET_SIZE,
				h: WIDGET_SIZE,
			},
		}));
		for (const { role, rect } of widgets) {
			if (role !== extra.pressedWidget) continue;
			for (let y = rect.y; y < rect.y + rect.h; y++)
				for (let x = rect.x; x < rect.x + rect.w; x++)
					image.data.set([0, 0, 255, 255], (y * fullWidth + x) * 4);
		}

		return {
			composition: {
				image,
				insets: INSETS,
				fullWidth,
				fullHeight,
				titleRect: plate
					? { x: plate.x, y: 3, w: plate.w, h: INSETS.top - 6 }
					: { x: 0, y: 0, w: 0, h: 0 },
				widgets,
			},
			rects,
		};
	};

	const a = draw(...FRAME_SIZES.a);
	const b = draw(...FRAME_SIZES.b);
	const wide = draw(...FRAME_SIZES.a, { titleWidthPx: FRAME_SIZES.wideTitle });
	const odd = draw(...FRAME_SIZES.odd);
	return {
		typeName: "synthetic-window",
		state: "active",
		collapsed: false,
		template,
		a: a.composition,
		b: b.composition,
		wide: wide.composition,
		odd: odd.composition,
		cells: pieces.map(({ edge }, i) => ({
			edge,
			src: sources[i],
			a: a.rects[i],
			b: b.rects[i],
			wide: wide.rects[i],
			odd: odd.rects[i],
		})),
		compose: (...args) => draw(...args).composition,
	};
}
