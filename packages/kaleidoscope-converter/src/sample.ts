import {
	type ComposedChrome,
	composeWindowChrome,
	PixelBuffer,
	type WindowType,
} from "@khawkins98/scriptoscope";
import { fromPixels, type Image, type Rect } from "./pixels.ts";
import type { SchemeSource } from "./read.ts";

type EdgeStep = NonNullable<WindowType["edges"]>["top"][number];

export type WindowStateName = "active" | "inactive";

/** The control boxes of a window, in the order of a scheme's record of them. */
export const BOX_ROLES = ["close", "zoom", "collapse"] as const;
export type BoxRole = (typeof BOX_ROLES)[number];

/**
 * One piece of a frame's side: its place in the template, and where each of
 * the four compositions has it.
 */
export interface Cell {
	edge: "top" | "bottom" | "left" | "right";
	/** What the scheme says the piece is: 5 is the plate behind the title. */
	code: number;
	src: Rect;
	a: Rect;
	b: Rect;
	wide: Rect;
	odd: Rect;
}

/** A window frame as Scriptoscope draws it at one size. */
export interface Composition {
	image: Image;
	/** The frame's thickness on each side of the content. */
	insets: { top: number; right: number; bottom: number; left: number };
	fullWidth: number;
	fullHeight: number;
	/** Where the title's text goes; empty in a frame with no title. */
	titleRect: Rect;
	widgets: { role: BoxRole; rect: Rect }[];
}

/** One window type in one state, drawn at the sizes a model is fitted from. */
export interface FrameSamples {
	typeName: string;
	state: WindowStateName;
	collapsed: boolean;
	/**
	 * What the window gives up when it is collapsed: its height, or its width
	 * where its title bar is down its side.
	 */
	collapses: "height" | "width";
	/** The scheme's own picture of the frame, which the cells are cut from. */
	template: Image;
	a: Composition;
	/** Wider and taller than `a`. */
	b: Composition;
	/** The size of `a` with a wider title. */
	wide: Composition;
	/** One pixel wider than `a`: a centered title is half a pixel off. */
	odd: Composition;
	cells: Cell[];
	/**
	 * Draws another size, with the title of `a` unless `extra` says otherwise.
	 * A collapsed window has no content in the dimension it gives up, whatever
	 * is asked for.
	 */
	compose(
		contentW: number,
		contentH: number,
		extra?: {
			titleWidthPx?: number;
			pressedWidget?: BoxRole;
		},
	): Composition;
}

/** The content sizes of the samples, and the widths of their titles. */
export const FRAME_SIZES = {
	a: [300, 200],
	b: [520, 340],
	odd: [301, 200],
	title: 60,
	wideTitle: 90,
} as const;

/** The resource ids of the pressed title bar boxes. */
const PRESSED_WIDGETS = -14330;
const PRESSED_UTILITY_WIDGETS = -14298;
const PRESSED_SIDE_WIDGETS = -14290;

/** The window types whose title bar is down their left side. */
export const SIDE_TYPES = [
	"side-floating-utility-window",
	"collapsed-side-utility",
];

/** The window with a tab on its top side in the place of a title bar. */
export const POPUP_TYPE = "popup-window";

/** The content's size in a window that is asked for this one. */
export function contentSize(
	{ collapsed, collapses }: Pick<FrameSamples, "collapsed" | "collapses">,
	width: number,
	height: number,
): [width: number, height: number] {
	if (!collapsed) return [width, height];
	return collapses === "width" ? [0, height] : [width, 0];
}

/**
 * The pieces of a frame that follow its boxes: Kaleidoscope draws `box` in a
 * window that has the box and `without` in one that lacks it, and the other of
 * the two gets no room.
 */
const BOX_PIECES: Record<BoxRole, { box: string; without: string }> = {
	close: { box: "part-2", without: "part-15" },
	zoom: { box: "part-3", without: "part-16" },
	collapse: { box: "part-4", without: "part-17" },
};
/** A piece that every window has. */
const ALWAYS = "part-1";
/** A piece that no window with a close box has, and Scriptoscope's all do. */
const NEVER = BOX_PIECES.close.without;

/**
 * The boxes whose lack changes a frame. Any other box is drawn in a fixed piece
 * of the frame, whether the window has the box or not.
 */
export function boxesWithPieces({ edges }: WindowType): BoxRole[] {
	const names = Object.values(edges ?? {}).flatMap((side: EdgeStep[]) =>
		side
			.filter(({ at }, i) => i > 0 && at > side[i - 1].at)
			.map(({ part }) => part),
	);
	return BOX_ROLES.filter((role) =>
		Object.values(BOX_PIECES[role]).some((name) => names.includes(name)),
	);
}

/**
 * The type as Kaleidoscope draws it on a window that lacks some boxes.
 * Scriptoscope draws every window with all three, and has no option for fewer.
 * So the pieces of a box that is not there are named as ones that no window
 * has, and those in its place as ones that every window has: its engine gives
 * the same layout for a window that it is told has no such box.
 */
function withoutBoxes(type: WindowType, lacks: readonly BoxRole[]): WindowType {
	const { edges } = type;
	if (lacks.length === 0 || !edges) return type;
	const names = new Map<string, string>();
	for (const role of lacks)
		names
			.set(BOX_PIECES[role].box, NEVER)
			.set(BOX_PIECES[role].without, ALWAYS);
	const renamed = (side: EdgeStep[]) =>
		side.map(({ at, part }) => ({ at, part: names.get(part) ?? part }));
	return {
		...type,
		edges: {
			top: renamed(edges.top),
			bottom: renamed(edges.bottom),
			left: renamed(edges.left),
			right: renamed(edges.right),
		},
	};
}

// The art that the chrome is drawn from has the scheme's own colors already.
const toComposition = (chrome: ComposedChrome): Composition => ({
	image: fromPixels(chrome.buffer),
	insets: chrome.frame,
	fullWidth: chrome.fullWidth,
	fullHeight: chrome.fullHeight,
	titleRect: chrome.titleRect ?? { x: 0, y: 0, w: 0, h: 0 },
	widgets: chrome.widgets ?? [],
});

/** The pieces on the four sides, in the order they were drawn. */
const sidePieces = (chrome: ComposedChrome) =>
	chrome.placement.flatMap(({ edge, code, src, rects }) =>
		edge === "widget" || edge === "popup"
			? []
			: [{ edge, code, src, at: rects[0] }],
	);

/**
 * What `sampleWindow` returns, also for a frame whose pieces are not the same
 * ones at every size: `piecesChange` is then true, and `cells` is empty, since
 * no piece can be followed from one size to the next. The window has all the
 * boxes that its frame has a place for but those in `lacks`.
 */
export function sampleAnyWindow(
	source: SchemeSource,
	typeName: string,
	state: WindowStateName,
	collapsed: boolean,
	lacks: readonly BoxRole[] = [],
): { samples: FrameSamples; piecesChange: boolean } | { builtIn: true } | null {
	const found = source.loaded.manifest.windowTypes[typeName];
	if (!found) return null;
	// A pop-up window has its tab and no box, whatever its frame has room for.
	const missing = typeName === POPUP_TYPE ? BOX_ROLES : lacks;
	const type = withoutBoxes(found, missing);
	if (type.model === "corner-sprite") return { builtIn: true };
	const path = type.chrome[state];
	const template = path === undefined ? null : source.asset(path);
	if (!template) return null;

	const buffer = new PixelBuffer(
		template.width,
		template.height,
		template.data,
	);
	const utility = /utility/.test(typeName);
	const sideTitle = SIDE_TYPES.includes(typeName);
	const collapses = sideTitle && collapsed ? "width" : "height";
	const strip =
		(sideTitle ? source.element(PRESSED_SIDE_WIDGETS) : null) ??
		source.element(utility ? PRESSED_UTILITY_WIDGETS : PRESSED_WIDGETS);
	const widgetCicn = strip?.image ?? null;
	const draw = (
		contentW: number,
		contentH: number,
		extra: Parameters<FrameSamples["compose"]>[2] = {},
	): ComposedChrome => {
		const [w, h] = contentSize({ collapsed, collapses }, contentW, contentH);
		const chrome = composeWindowChrome(buffer, type, w, h, {
			cinf: type.cinf ?? null,
			titleWidthPx: FRAME_SIZES.title,
			active: state === "active",
			collapsed,
			sideTitle,
			altWidgets: utility,
			popupFamily: typeName === POPUP_TYPE,
			widgetCicn,
			...extra,
		});
		const widgets = chrome.widgets?.filter(
			({ role }) => !missing.includes(role),
		);
		return { ...chrome, widgets };
	};

	/** A window with its bar down its side has no title anywhere. */
	const toOwn = (chrome: ComposedChrome): Composition => {
		const composition = toComposition(chrome);
		return sideTitle
			? { ...composition, titleRect: { x: 0, y: 0, w: 0, h: 0 } }
			: composition;
	};

	const a = draw(...FRAME_SIZES.a);
	const b = draw(...FRAME_SIZES.b);
	const wide = draw(...FRAME_SIZES.a, { titleWidthPx: FRAME_SIZES.wideTitle });
	const odd = draw(...FRAME_SIZES.odd);

	const inA = sidePieces(a);
	const inB = sidePieces(b);
	const inWide = sidePieces(wide);
	const inOdd = sidePieces(odd);
	const samples: FrameSamples = {
		typeName,
		state,
		collapsed,
		collapses,
		template,
		a: toOwn(a),
		b: toOwn(b),
		wide: toOwn(wide),
		odd: toOwn(odd),
		cells: [],
		compose: (contentW, contentH, extra) =>
			toOwn(draw(contentW, contentH, extra)),
	};
	if ([inB, inWide, inOdd].some((pieces) => pieces.length !== inA.length))
		return { samples, piecesChange: true };
	const cells = inA.map(({ edge, code, src, at }, i) => ({
		edge,
		code,
		src,
		a: at,
		b: inB[i].at,
		wide: inWide[i].at,
		odd: inOdd[i].at,
	}));

	return { samples: { ...samples, cells }, piecesChange: false };
}

/**
 * Samples a window type in one state. `{ builtIn: true }` is a window that has
 * Kaleidoscope's built-in frame, which has no art in the scheme; `null` is a
 * window or a state the scheme has no art for. Throws when the frame's pieces
 * are not the same ones at every size.
 */
export function sampleWindow(
	...args: Parameters<typeof sampleAnyWindow>
): FrameSamples | { builtIn: true } | null {
	const sampled = sampleAnyWindow(...args);
	if (!sampled || "builtIn" in sampled) return sampled;
	if (sampled.piecesChange)
		throw new Error("the cell list changes with the window size");
	return sampled.samples;
}

const holds = (outer: Rect, { x, y, w, h }: Rect) =>
	x >= outer.x &&
	y >= outer.y &&
	x + w <= outer.x + outer.w &&
	y + h <= outer.y + outer.h;

/**
 * The boxes that a window shows whether it has them or not: those in no piece
 * of their own, and those that an upright side, which has none, is drawn over.
 */
export function fixedBoxes(
	source: SchemeSource,
	typeName: string,
	collapsed: boolean,
): BoxRole[] {
	const sampled = sampleAnyWindow(source, typeName, "active", collapsed);
	if (!sampled || "builtIn" in sampled) return [];
	const { a, cells } = sampled.samples;
	const loose = boxesWithPieces(source.loaded.manifest.windowTypes[typeName]);
	const sides = cells.filter(({ edge }) => edge === "left" || edge === "right");
	return a.widgets
		.filter(
			({ role, rect }) =>
				!loose.includes(role) || sides.some((cell) => holds(cell.a, rect)),
		)
		.map(({ role }) => role);
}
