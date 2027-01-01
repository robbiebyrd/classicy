import { type Check, checkFrameState, UNCHECKED_REASON } from "../check.ts";
import { BORROWED_REASON } from "../emit/controlCss.ts";
import {
	background,
	checksOf,
	frameRules,
	iconRules,
	joined,
	type Keep,
	type PlainSide,
	plainTop,
	rule,
	sideLayers,
} from "../emit/frameCss.ts";
import { type ArtStore, mergeRules, type Rules } from "../emit/sheet.ts";
import { drawFrameState } from "../models/drawFrame.ts";
import {
	type Fill,
	type FrameState,
	fillMode,
	type Run,
	type Side,
	type TopSide,
	type WindowModel,
} from "../models/frame.ts";
import { POPUP_ROW } from "../parts.ts";
import { createImage, crop, type Image, paste } from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import { type PartReport, partReport } from "../report.ts";
import type { Cell, FrameSamples, WindowStateName } from "../sample.ts";

/** The tab of a pop-up window, on the top side of its frame. */
export interface PopupTab {
	/** Where the tab starts in the frame. */
	left: number;
	/**
	 * Where it ends in Scriptoscope's drawing, which has it at one width. What
	 * the top side shows from there on lies beside the tab at any width.
	 */
	end: number;
	height: number;
	/** What the top side shows before the tab; `null` when `left` is 0. */
	lead: Run | null;
	capBefore: Run | null;
	/** Fills the width of the title. */
	plate: Fill;
	capAfter: Run | null;
}

/** The tab in each state; `null` where it cannot be read. */
export interface PopupTabs {
	active: PopupTab | null;
	inactive: PopupTab | null;
}

const KIND = POPUP_ROW.kind;
const GROW_BOX = `${POPUP_ROW.part}.grow-box`;
const NO_ART = "the scheme has no art for it";
const NO_TAB = "its tab could not be read, and is Platinum's";

/** The code of the piece that is as long as the title. */
const PLATE_CODE = 5;

/**
 * The rows of Platinum's tab under its default theme, which a converted package
 * has: `--window-title-bar-rows` (20) less the line under the bar.
 */
const PLATINUM_TAB = 19;
/**
 * The rows over the vertical bar of a window with no header, which Platinum
 * keeps clear for its right grow box: the box, and two rows over and under it.
 */
const PLATINUM_GAP = 16;

const BAR = " > .classicyWindowTitleBar";
const TITLE = `${BAR} .classicyWindowTitle`;
const RIGHT = `${BAR} .classicyWindowTitleRight`;
const TEXT = `${BAR} .classicyWindowTitleText`;
/** Shows in place of the text where the title is empty. */
const CENTER = `${BAR} .classicyWindowTitleCenter`;
const ICON = `${BAR} .classicyWindowIcon`;
const CORNERS = ["left", "right"] as const;
type Corner = (typeof CORNERS)[number];
/** The bar of a window's own contents, where no header is over it. */
const VERTICAL_BAR =
	" > .classicyWindowTitleBar + .classicyWindowContents > .classicyScrollAreaBody:first-child > .classicyScrollBarVertical";
const growBox = (corner: Corner) =>
	` > .classicyWindowResizer[data-classicy-corner="top-${corner}"]`;

// ---- The tab ---------------------------------------------------------------

const isFixed = ({ a, b, wide, odd }: Cell) =>
	a.w > 0 && [b, wide, odd].every(({ w }) => w === a.w);

/**
 * The pieces of one code that lie end to end from the plate on, away from it,
 * and keep their length. A piece with no length, or less, is passed over.
 */
function capOf(cells: Cell[], isNext: (near: Cell, far: Cell) => boolean) {
	const [plate, ...others] = cells;
	const cap: Cell[] = [];
	for (const cell of others.filter(({ a }) => a.w > 0)) {
		if (!isFixed(cell) || !isNext(cap.at(-1) ?? plate, cell)) break;
		if (cap.length > 0 && cell.code !== cap[0].code) break;
		cap.push(cell);
	}
	return cap;
}

/**
 * Reads the tab from the top side's pieces: the plate, and the caps beside it.
 * The lead and the caps are cut from the composition `a`, since the tab may
 * start inside the side's first piece. `null` when the side has no plate.
 */
export function popupTabOf(samples: FrameSamples): PopupTab | null {
	const { a, template } = samples;
	const height = a.insets.top;
	const cells = samples.cells.filter(({ edge }) => edge === "top");
	const at = cells.findIndex(({ code, a }) => code === PLATE_CODE && a.w > 0);
	if (at < 0) return null;
	const plate = cells[at];
	const before = capOf(
		cells.slice(0, at + 1).reverse(),
		(near, far) => far.a.x + far.a.w === near.a.x,
	);
	const after = capOf(
		cells.slice(at),
		(near, far) => near.a.x + near.a.w === far.a.x,
	);
	// A cap can start outside the frame, where nothing of it shows.
	const left = Math.max(0, (before.at(-1) ?? plate).a.x);
	const last = (after.at(-1) ?? plate).a;
	const end = last.x + last.w;
	const plateEnd = plate.a.x + plate.a.w;

	const run = (from: number, to: number): Run | null =>
		to > from
			? {
					image: crop(a.image, { x: from, y: 0, w: to - from, h: height }),
					length: to - from,
				}
			: null;
	const image = crop(template, {
		...plate.src,
		h: Math.min(plate.src.h, height),
	});
	return {
		left,
		end,
		height,
		lead: run(0, left),
		capBefore: run(left, plate.a.x),
		plate: {
			image,
			mode: fillMode(a.image, template, plate, "x") ?? "tile",
			period: image.width,
		},
		capAfter: run(plateEnd, end),
	};
}

const lengthOf = (run: Run | null) => run?.length ?? 0;

/** The width of the plate in Scriptoscope's drawing. */
export const plateWidth = ({ left, end, capBefore, capAfter }: PopupTab) =>
	end - left - lengthOf(capBefore) - lengthOf(capAfter);

/**
 * What the side's own lead, which the tab is part of, has past the tab's end.
 */
function leadAfter({ lead }: TopSide, { end }: PopupTab): Run | null {
	const length = lengthOf(lead) - end;
	return lead && length > 0
		? {
				image: crop(lead.image, {
					x: end,
					y: 0,
					w: length,
					h: lead.image.height,
				}),
				length,
			}
		: null;
}

/** The top side after the tab. */
const restOf = (top: TopSide, tab: PopupTab): PlainSide =>
	plainTop({ ...top, lead: leadAfter(top, tab) });

/** The frame with its tab in the place of a title at the bar's start. */
const withTab = (state: FrameState, tab: PopupTab): FrameState => ({
	...state,
	top: {
		lead: tab.lead,
		trail: state.top.trail,
		before: null,
		after: state.top.before ?? state.top.after,
		title: {
			anchor: "start",
			lean: 0,
			capBefore: tab.capBefore,
			capAfter: tab.capAfter,
			plate: tab.plate,
		},
	},
});

/**
 * Draws a pop-up window in memory as the rules have the page draw it, with the
 * place of the title's text left clear. A closed one is its tab, beside clear
 * pixels as wide as the window.
 */
export function drawPopupWindow(
	state: FrameState,
	tab: PopupTab,
	contentWidth: number,
	contentHeight: number,
	titleWidth: number,
	closed = false,
): Image {
	const { left, height, capAfter } = tab;
	if (!closed) {
		const beside = joined(capAfter, leadAfter(state.top, tab));
		const open = withTab(state, { ...tab, capAfter: beside });
		return drawFrameState(open, contentWidth, contentHeight, titleWidth);
	}
	const tabbed = withTab(state, tab);
	const lead = left > 0 && { image: createImage(left, height), length: left };
	const alone: FrameState = {
		...tabbed,
		top: { ...tabbed.top, lead: lead || null, trail: null, after: null },
		bottom: null,
		left: null,
		right: null,
	};
	const frame = drawFrameState(alone, contentWidth, 0, titleWidth);
	return crop(frame, { x: 0, y: 0, w: frame.width, h: height });
}

/**
 * Compares a pop-up window with Scriptoscope's drawing, with the tab as wide as
 * it is there. One whose tab cannot be read is compared as any frame is.
 */
export function checkPopupFrame(
	state: FrameState,
	samples: FrameSamples,
): Check {
	const tab = popupTabOf(samples);
	if (!tab) return checkFrameState(state, samples);
	const width = plateWidth(tab);
	const { y, h } = state.titleRect;
	const x = tab.left + lengthOf(tab.capBefore);
	return checkFrameState(
		state,
		samples,
		(w, height) => drawPopupWindow(state, tab, w, height, width),
		{ x, y, w: width, h },
	);
}

// ---- The corner pictures ---------------------------------------------------

interface CornerPicture {
	image: Image;
	/** The pixels from the content's top to the picture's. */
	down: number;
	/** The pixels from the content's side to the picture's. */
	inward: number;
}

/**
 * The pictures of the two upper corners, cut from the state's art. Each keeps
 * its place against the body's corner, which is the content's in the window.
 */
function cornerPictures(
	source: SchemeSource,
	{ typeName }: WindowModel,
	state: WindowStateName,
): Record<Corner, CornerPicture | null> {
	const none = { left: null, right: null };
	const type = source.loaded.manifest.windowTypes[typeName];
	const path =
		type?.chrome[state] ?? type?.chrome.active ?? type?.chrome.inactive;
	const template = path === undefined ? null : source.asset(path);
	const body = type?.parts?.["part-0"]?.rect;
	if (!template || !body) return none;
	const pictureOf = (
		part: string,
		inward: (left: number, right: number) => number,
	): CornerPicture | null => {
		const rect = type?.parts?.[part]?.rect;
		if (!rect) return null;
		const [left, top, right, bottom] = rect;
		const image = crop(template, {
			x: left,
			y: top,
			w: right - left,
			h: bottom - top,
		});
		return image.width > 0 && image.height > 0
			? { image, down: top - body[1], inward: inward(left, right) }
			: null;
	};
	return {
		left: pictureOf("part-5", (left) => left - body[0]),
		right: pictureOf("part-6", (_, right) => body[2] - right),
	};
}

// ---- The rules -------------------------------------------------------------

const px = (length: number) => (length === 0 ? "0" : `${length}px`);

/** The first row of a picture that is not all clear; its height with none. */
function firstRow({ width, height, data }: Image): number {
	for (let i = 3; i < data.length; i += 4)
		if (data[i] !== 0) return Math.floor(i / 4 / width);
	return height;
}

/** The top side `rows` pixels further down in its pictures. */
function lowered(top: TopSide, rows: number): TopSide {
	const lower = <T extends Run | Fill>(piece: T): T => {
		const { width, height } = piece.image;
		const image = createImage(width, height + rows);
		paste(image, piece.image, 0, rows);
		return { ...piece, image };
	};
	const { lead, trail, before, after } = top;
	const { fills, between } = plainTop(top).side;
	const over = {
		lead: (before ?? after)?.lead ?? null,
		trail: (after ?? before)?.trail ?? null,
	};
	return {
		lead: lead && lower(lead),
		trail: trail && lower(trail),
		before: {
			lead: over.lead && lower(over.lead),
			trail: over.trail && lower(over.trail),
			fills: fills.map(lower),
			between: between.map(lower),
		},
		after: null,
		title: null,
	};
}

const NO_TOP: TopSide = {
	lead: null,
	trail: null,
	before: null,
	after: null,
	title: null,
};

/** The parts of the window while it is closed: its box, as high as its tab. */
const closedRules = (window: string, height: number): string[] => [
	rule(
		window,
		[""],
		`height: ${height}px`,
		`--window-collapsed-height: ${height}px`,
		"padding-top: 0",
		"padding-bottom: 0",
	),
	rule(window, ["::before", "::after"], "content: none"),
];

/** The tab on the title area, and the rest of the top side on the title bar. */
function tabRules(
	window: string,
	state: FrameState,
	tab: PopupTab,
	keep: Keep,
): string[] {
	const { left, height, lead, capBefore, capAfter, plate } = tab;
	const rest = restOf(state.top, tab);
	const draw = (side: Side, name: string) =>
		background(
			sideLayers(
				side,
				{
					axis: "x",
					across: () => "0",
					offset: 0,
					box: "content-box",
					start: 0,
					end: 0,
				},
				name,
				keep,
			),
		);
	const leadUrl = lead && keep("top-lead", lead.image);
	return [
		rule(
			window,
			[BAR],
			// Not the grid that centers a title. Its tab is as wide as its title,
			// and what is beside it takes the rest.
			"display: flex",
			"column-gap: 0",
			"container-type: normal",
			"justify-content: flex-start",
			...background(leadUrl ? [`${leadUrl} 0 0 no-repeat`] : []),
		),
		rule(
			window,
			[TITLE],
			`height: ${height}px`,
			`margin: 0 0 0 ${px(left)}`,
			"left: 0",
			"padding: 0",
		),
		rule(window, [RIGHT, CENTER], "margin-right: 0"),
		rule(
			window,
			[TEXT, CENTER],
			"box-sizing: border-box",
			"max-width: 100%",
			`height: ${height}px`,
			`padding: 0 ${px(lengthOf(capAfter))} 0 ${px(lengthOf(capBefore))}`,
			...draw(
				{ lead: capBefore, trail: capAfter, fills: [plate], between: [] },
				"tab",
			),
		),
		...iconRules(window, withTab(state, tab)),
		rule(window, [ICON], "display: flex"),
		rule(
			window,
			[`${BAR}::after`],
			'content: ""',
			// The title area's own order is 20.
			"order: 30",
			"flex: 1 1 0",
			"box-sizing: border-box",
			`height: ${height}px`,
			`padding: 0 ${px(rest.end)} 0 ${px(rest.start)}`,
			...draw(rest.side, "top-after"),
		),
	];
}

/**
 * The core lets a press through the window's own box and its title bar, so that
 * it reaches what lies beside the tab. The frame takes it back, from the first
 * row on that the top side shows beside the tab.
 */
function pressRules(window: string, beside: Image[], height: number): string[] {
	const from = Math.min(height, ...beside.map(firstRow));
	return [
		rule(window, ["::before"], "pointer-events: auto"),
		rule(
			window,
			["::after"],
			"pointer-events: auto",
			`clip-path: inset(${px(from)} 0 0)`,
		),
	];
}

function growBoxRules(
	window: string,
	{ insets }: FrameState,
	pictures: Record<Corner, CornerPicture | null>,
	keep: Keep,
): string[] {
	return CORNERS.map((corner) => {
		const picture = pictures[corner];
		const url = picture && keep(`grow-box-${corner}`, picture.image);
		const { down = 0, inward = 0 } = picture ?? {};
		const top = `top: ${px(insets.top + down)}`;
		const across = `${corner}: ${px(insets[corner] + inward)}`;
		// Without a picture Platinum's box stays, on the content's corner.
		if (!picture || !url) return rule(window, [growBox(corner)], top, across);
		return rule(
			window,
			[growBox(corner)],
			top,
			"bottom: auto",
			across,
			`${corner === "left" ? "right" : "left"}: auto`,
			`width: ${picture.image.width}px`,
			`height: ${picture.image.height}px`,
			`background: ${url} 0 0 no-repeat`,
			"image-rendering: pixelated",
			// Platinum cuts its own box to the width of a small bar.
			"clip-path: none",
		);
	});
}

/**
 * Starts the vertical bar under the right corner's picture where that reaches
 * past Platinum's gap, or it would lie on the arrow at the bar's start.
 */
function barRules(
	window: string,
	pictures: readonly (CornerPicture | null)[],
): string[] {
	const reach = Math.max(
		...pictures.map((picture) =>
			picture && picture.inward + picture.image.width > 0
				? picture.down + picture.image.height
				: 0,
		),
	);
	return reach > PLATINUM_GAP
		? [rule(window, [VERTICAL_BAR], `padding-top: ${reach}px`)]
		: [];
}

/**
 * The rules that draw a pop-up window: the frame's sides and bottom as any
 * window has them, the tab as wide as its title with the rest of the top side
 * beside it, the two corner pictures on the two grow boxes, and the closed
 * window, which is its tab. A tab that could be read in one state only serves
 * for both. With none, Platinum's tab stands on the scheme's whole frame.
 */
export function popupRules(
	model: WindowModel,
	tabs: PopupTabs,
	source: SchemeSource,
	scope: string,
	art: ArtStore,
): Rules {
	const { typeName, active, inactive } = model;
	if (model.builtIn || !active) return { reset: "", scheme: "" };
	const window = `${scope} ${KIND.selector}`;
	const tab = tabs.active ?? tabs.inactive;
	const pictures = {
		active: cornerPictures(source, model, "active"),
		inactive: cornerPictures(source, model, "inactive"),
	};

	/** The state without what these rules draw themselves. */
	const framed = (state: FrameState): FrameState =>
		tab
			? { ...state, top: NO_TOP }
			: {
					...state,
					insets: { ...state.insets, top: PLATINUM_TAB + state.insets.top },
					top: lowered(state.top, PLATINUM_TAB),
				};
	const rulesOf = (
		classes: string,
		form: WindowStateName,
		state: FrameState,
		own: PopupTab | null,
	): string[] => {
		const keep: Keep = (name, image) =>
			image.width === 0 || image.height === 0
				? null
				: art.add(`${typeName}-${form}-${name}`, image);
		const { insets, top } = framed(state);
		const { side: rest } = own ? restOf(state.top, own) : plainTop(top);
		const beside = [
			own?.lead,
			rest.lead,
			...rest.fills,
			...rest.between,
			rest.trail,
		].flatMap((piece) => (piece ? [piece.image] : []));
		const opened = window + classes;
		const closed = `${window}.collapsed${classes}`;
		/** The bar over the frame's whole width, `up` pixels over its place. */
		const margin = (up: number) =>
			`margin: ${px(-up)} -${insets.right}px 0 -${insets.left}px`;
		return [
			...(own
				? tabRules(opened, state, own, keep)
				: [
						rule(
							opened,
							[BAR],
							"display: flex",
							"box-sizing: border-box",
							`height: ${insets.top}px`,
							margin(insets.top),
							"padding: 0",
							"background: none",
						),
					]),
			...pressRules(opened, beside, insets.top),
			...growBoxRules(opened, { ...state, insets }, pictures[form], keep),
			...closedRules(closed, own ? own.height : PLATINUM_TAB),
			...(own
				? [
						rule(closed, [BAR], "background: none"),
						rule(closed, [`${BAR}::after`], "content: none"),
					]
				: [rule(closed, [BAR], margin(0))]),
		];
	};

	const frame = frameRules(
		{
			...model,
			active: framed(active),
			inactive: inactive && framed(inactive),
		},
		scope,
		// Without a tab the frame is one with no title bar, and Platinum's lies
		// over its top side.
		tab ? KIND : { ...KIND, titleBar: false },
		art,
	);
	const corners = CORNERS.filter((corner) => pictures.active[corner]);
	return mergeRules([
		frame,
		{
			reset: [
				...(tab
					? [
							rule(
								window,
								[TITLE],
								"background: none",
								"box-shadow: none",
								"box-sizing: content-box",
							),
							rule(
								window,
								[`${TITLE}::before`, `${TITLE}::after`],
								"content: none",
							),
						]
					: []),
				...(corners.length > 0
					? [
							rule(
								window,
								corners.map((corner) => `${growBox(corner)}::before`),
								"content: none",
							),
						]
					: []),
			].join("\n"),
			scheme: [
				...rulesOf("", "active", active, tab),
				...(inactive
					? rulesOf(":not(.active)", "inactive", inactive, tabs.inactive ?? tab)
					: []),
				...barRules(window, [pictures.active.right, pictures.inactive.right]),
			].join("\n"),
		},
	]);
}

/**
 * What became of a pop-up window that the scheme has, and of its grow boxes.
 * Scriptoscope draws the tab at one width and never closed, so a window whose
 * frame fits is `unchecked`. The corner pictures are copied whole.
 */
export function popupReports(
	model: WindowModel,
	tabs: PopupTabs,
	source: SchemeSource,
): PartReport[] {
	const { part } = POPUP_ROW;
	let tabReason: string | null = null;
	if (!tabs.active)
		tabReason = tabs.inactive ? BORROWED_REASON("active", "inactive") : NO_TAB;
	else if (model.inactive && !tabs.inactive)
		tabReason = BORROWED_REASON("inactive", "active");
	const report = partReport(part, [
		...checksOf(model, KIND),
		...(tabReason
			? [
					{
						status: "approximate" as const,
						differingPixels: 0,
						checkedSizes: [],
						reason: tabReason,
					},
				]
			: []),
	]);

	const pictures = model.active && cornerPictures(source, model, "active");
	const found = CORNERS.filter((corner) => pictures?.[corner]).length;
	const box: PartReport =
		found === CORNERS.length
			? { part: GROW_BOX, status: "exact" }
			: found === 0
				? { part: GROW_BOX, status: "not-converted", reason: NO_ART }
				: {
						part: GROW_BOX,
						status: "approximate",
						reason: "one of its two corners has no picture",
					};
	return [
		report.status === "exact"
			? { part, status: "unchecked", reason: UNCHECKED_REASON }
			: report,
		box,
	];
}
