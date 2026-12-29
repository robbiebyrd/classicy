import {
	type ComposedChrome,
	composeWindowChrome,
	PixelBuffer,
} from "@khawkins98/scriptoscope";
import { fromPixels, type Image, type Rect } from "./pixels.ts";
import type { SchemeSource } from "./read.ts";

export type WindowStateName = "active" | "inactive";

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
	widgets: { role: "close" | "zoom" | "collapse"; rect: Rect }[];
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
			pressedWidget?: "close" | "zoom" | "collapse";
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
const COLLAPSED_SIDE_TYPE = "collapsed-side-utility";
const SIDE_TYPES = ["side-floating-utility-window", COLLAPSED_SIDE_TYPE];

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
 * no piece can be followed from one size to the next.
 */
export function sampleAnyWindow(
	source: SchemeSource,
	typeName: string,
	state: WindowStateName,
	collapsed: boolean,
): { samples: FrameSamples; piecesChange: boolean } | { builtIn: true } | null {
	const type = source.loaded.manifest.windowTypes[typeName];
	if (!type) return null;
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
	const collapses = typeName === COLLAPSED_SIDE_TYPE ? "width" : "height";
	const strip =
		(sideTitle ? source.element(PRESSED_SIDE_WIDGETS) : null) ??
		source.element(utility ? PRESSED_UTILITY_WIDGETS : PRESSED_WIDGETS);
	const widgetCicn = strip?.image ?? null;
	const draw = (
		contentW: number,
		contentH: number,
		extra: Parameters<FrameSamples["compose"]>[2] = {},
	) => {
		const [w, h] = contentSize({ collapsed, collapses }, contentW, contentH);
		return composeWindowChrome(buffer, type, w, h, {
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
		a: toComposition(a),
		b: toComposition(b),
		wide: toComposition(wide),
		odd: toComposition(odd),
		cells: [],
		compose: (contentW, contentH, extra) =>
			toComposition(draw(contentW, contentH, extra)),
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
