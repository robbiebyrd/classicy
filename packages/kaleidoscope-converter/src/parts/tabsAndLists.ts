import {
	composeHeaderSurface,
	composeListHeader,
	composeTab,
	type PixelBuffer,
} from "@khawkins98/scriptoscope";
import {
	type Check,
	checkDrawn,
	tryCompose,
	UNCHECKED_REASON,
	uncheckedReason,
} from "../check.ts";
import {
	BORROWED_REASON,
	KEEP_BOX,
	rule,
	sliceDeclarations,
	textColor,
} from "../emit/controlCss.ts";
import { type ArtStore, mergeRules, type Rules } from "../emit/sheet.ts";
import { BODY_PATTERN_REASON, faceOf } from "../models/face.ts";
import { layOver } from "../models/fills.ts";
import {
	drawNineSlice,
	fitNineSlice,
	type NineSlice,
	sliceFromRecord,
} from "../models/slice.ts";
import {
	type Converted,
	type ConvertPart,
	type ElementRow,
	type Form,
	formsOf,
	guarded,
	type PartModel,
	unusedReports,
	WINDOW_ROWS,
} from "../parts.ts";
import {
	createImage,
	crop,
	dataUri,
	equalImages,
	type Image,
	paste,
} from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import { type PartReport, partReport } from "../report.ts";

const LARGE_TABS: ElementRow = {
	part: "tabs.large",
	forms: {
		rear: -9983,
		rearPressed: -9982,
		rearDisabled: -9984,
		front: -9980,
		frontPressed: -9979,
		frontDisabled: -9981,
	},
	unused: {},
};
const SMALL_TABS: ElementRow = {
	part: "tabs.small",
	forms: {
		rear: -9975,
		rearPressed: -9974,
		rearDisabled: -9976,
		front: -9972,
		frontPressed: -9971,
		frontDisabled: -9973,
	},
	unused: {},
};
const PANE: ElementRow = {
	part: "tabs.pane",
	forms: {
		large: -9977,
		small: -9969,
		largeDisabled: -9978,
		smallDisabled: -9970,
	},
	unused: {},
};
const HEADER: ElementRow = {
	part: "window.header",
	forms: { normal: -9567, dimmed: -9568 },
	unused: {},
};
/** Scriptoscope draws a list's header, out of the window header's art. */
const LIST_HEADER: ElementRow = { part: "list.header", forms: {}, unused: {} };
const LIST_COLORS: ElementRow = {
	part: "list.colors",
	forms: { background: -9550, sort: -9549, divider: -9548, iconView: -9551 },
	unused: {},
};
const DESKTOP_TEXT: ElementRow = {
	part: "desktop.text",
	forms: { text: -9552 },
	unused: {},
};
const DIALOG_COLORS: ElementRow = {
	part: "dialog.colors",
	forms: { active: -9776 },
	// The core draws a modal window as active, whatever has the focus.
	unused: { inactive: -9775 },
};
const ALERT_COLORS: ElementRow = {
	part: "alert.colors",
	forms: { active: -9774 },
	unused: { inactive: -9773 },
};

/** The tabs, the window header, the lists and the colors, in table order. */
export const TAB_AND_LIST_ROWS: readonly ElementRow[] = [
	LARGE_TABS,
	SMALL_TABS,
	PANE,
	HEADER,
	LIST_HEADER,
	LIST_COLORS,
	DESKTOP_TEXT,
	DIALOG_COLORS,
	ALERT_COLORS,
];

const NO_ART = "the scheme has no art for it";
const NO_COLOR = "the scheme has no color for it";
/** Why a part with a tiled form and rounded corners is `approximate`. */
export const TILES_REASON =
	"the tiles of the art show through its clear pixels";
/** Why a header band with a pattern and clear pixels in its art is `approximate`. */
export const SHOWN_PATTERN_REASON =
	"the pattern shows through the art's clear pixels";
/** Why a list whose divider has a pattern is `approximate`. */
export const DIVIDER_PATTERN_REASON =
	"the divider's pattern is not drawn; its background color is used";
/** Why a dialog's or an alert's color that is a pattern is `approximate`. */
export const TITLE_PATTERN_REASON =
	"the pattern starts anew behind a group box's title";

const notConverted = (
	part: string,
	reason: string,
	rules: Rules = { reset: "", scheme: "" },
): Converted => ({
	rules,
	reports: [{ part, status: "not-converted", reason }],
	models: [],
	measurements: {},
});

/** `image-rendering` is inherited: only the art is pixelated. */
const smoothContents = (scope: string, parent: string) =>
	rule(scope, `${parent} > *`, ["image-rendering: auto"]);

// ---- Parts drawn from their art -------------------------------------------

/** A state of a part, by the art that draws it. */
interface State {
	form: Form;
	slice: NineSlice;
	/** The form the art is of: the state's own, or the nearest there is. */
	from: string;
}
type States = ReadonlyMap<string, State>;

/** The forms that stand in for a missing one, the nearest first. */
const NEAREST: Readonly<Record<string, readonly string[]>> = {
	rear: ["front"],
	rearPressed: ["rear", "front"],
	rearDisabled: ["rear", "front"],
	front: ["rear"],
	frontPressed: ["front", "rear"],
	frontDisabled: ["front", "rear"],
	large: ["small"],
	small: ["large"],
	largeDisabled: ["large", "small"],
	smallDisabled: ["small", "large"],
	normal: ["dimmed"],
	dimmed: ["normal"],
};

/** Every state of a part; `null` when the scheme has no art to draw it with. */
function statesOf(
	source: SchemeSource,
	row: ElementRow,
	sliceOf: (form: Form) => NineSlice,
): States | null {
	const forms = formsOf(source, row);
	const states = new Map<string, State>();
	for (const name of Object.keys(row.forms)) {
		const from = [name, ...NEAREST[name]].find((each) => forms[each]);
		const form = from && forms[from];
		if (!form) return null;
		states.set(name, { form, slice: sliceOf(form), from });
	}
	return states;
}

/**
 * Whether tiles show through the art's clear pixels. A layer of tiles runs on
 * under the corners, so the slice does not draw its own art at the art's size.
 */
const showsTiles = ({ slice }: State) => {
	const { image } = slice;
	return !equalImages(drawNineSlice(slice, image.width, image.height), image);
};

/** The report of a part that has not all its forms; `null` for one that has. */
function borrowedReport(part: string, states: States): PartReport | null {
	for (const [name, { from }] of states)
		if (from !== name)
			return {
				part,
				status: "approximate",
				reason: BORROWED_REASON(name, from),
			};
	return null;
}

/**
 * Approximate when a form is borrowed, when one has a pattern in its body, which
 * is not drawn, when tiles show where the art is clear, or when a drawing
 * differs from Scriptoscope's.
 * Nothing vouches for all of a part here, so it is never exact.
 */
function reportOf(
	part: string,
	states: States,
	checks: Check[] = [],
): PartReport {
	const borrowed = borrowedReport(part, states);
	if (borrowed) return borrowed;
	if ([...states.values()].some(({ form }) => form.element.bodyPattern))
		return { part, status: "approximate", reason: BODY_PATTERN_REASON };
	const report = partReport(part, checks);
	if ([...states.values()].some(showsTiles))
		return { ...report, status: "approximate", reason: TILES_REASON };
	return report.status === "approximate"
		? report
		: {
				part,
				status: "unchecked",
				reason: uncheckedReason([...states.values()].map(({ form }) => form)),
			};
}

const modelOf = (part: string, states: States): PartModel => ({
	part,
	states: [...states.keys()],
	draw: (name, width, height) => {
		const state = states.get(name);
		return state ? drawNineSlice(state.slice, width, height) : null;
	},
});

type Color = ArrayLike<number>;

const rgb = (color: Color) => `rgb(${Array.from(color).slice(0, 3).join(" ")})`;

/**
 * The color that a form's text lies on, where its face is drawn in the one its
 * record points at. `null` for a form without one, or whose face is clear.
 */
export function faceColor(form: Form | null): Color | null {
	const { bgAnchor, colorSamples } = form?.element ?? {};
	const color = colorSamples?.background?.displayRgb;
	if (!form || !bgAnchor || !color) return null;
	const [x, y] = bgAnchor;
	return crop(form.image, { x, y, w: 1, h: 1 }).data[3] ? color : null;
}

/**
 * The declaration of a form's text color, for text on `ground`. None where the
 * sample is the ground's own color: the scheme's author pointed at no text, and
 * the words would not be seen.
 */
export function colorOf(form: Form | null, ground = faceColor(form)): string[] {
	const color = textColor(form);
	return color && !(ground && color === rgb(ground)) ? [`color: ${color}`] : [];
}

const BLACK: Color = [0, 0, 0];

/** How well one color shows on another, from 1 to 21, as WCAG 2 counts it. */
export function contrast(a: Color, b: Color): number {
	const [light, dark] = [a, b]
		.map((color) => {
			const [red, green, blue] = Array.from(color, (value) => {
				const part = value / 255;
				return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
			});
			return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
		})
		.sort((one, other) => other - one);
	return (light + 0.05) / (dark + 0.05);
}
/** The least contrast that WCAG 2 allows for large text. */
export const LEGIBLE = 3;

/**
 * Elements that keep a light face of Platinum's, or can, and take the color of
 * the text around them, which is black there.
 */
const OWN_FACES = [
	".classicyButton:not(:active, :disabled, .pressed, .classicyButtonKeyActive)",
	".classicyTableContainer",
	".classicyTableDetachedHeader",
	".classicyTextEditorHolder",
	'.classicyRichTextEditor [role="toolbar"]',
	".classicyTreeFramed",
	".classicyFileOpenDialogWell",
	".classicyNavDialogList",
	".classicyNavBrowserHeader > button",
	".classicyImageWell",
	".classicySpinner",
	".classicyDatePicker",
	".classicyTimePicker",
	".classicyAssistantHeader",
	".classicyAssistantBody",
	".classicyAssistantFooter",
	".classicyPagerPage",
	".classicyColorPickerModeList",
	".quickTimePlayerVideoControlsHolder",
	// A title whose group was given a `backgroundColor`, made for black text. One
	// of the theme's colors can be dark there, and a clear one shows the ground.
	'.classicyControlGroupLegend[style*="background-color"]:not([style*="var("], [style*="transparent"])',
];
/** Words that the core writes in a black of their own, on no face. */
const BLACK_WORDS = [
	".classicyOutput:not(.classicyOutputInset, .disabled)",
	".classicyMeterValue",
	".classicySliderTickLabel",
	".classicyColorPickerWheelDegreeLabel",
	".classicyColorPickerWheelUnit",
];
const LINK = ".classicyLink:not(.disabled)";
/** Platinum's color of a link, `--color-theme-06`. */
const LINK_COLOR = [0, 0, 136];

/** Whether a link's blue does not show on `ground`, and the text shows better. */
function hidesLinks(form: Form | null, ground = faceColor(form)): boolean {
	const text = form?.element.colorSamples?.text?.displayRgb;
	if (!text || !ground) return false;
	const blue = contrast(LINK_COLOR, ground);
	return blue < LEGIBLE && contrast(text, ground) > blue;
}

/**
 * Gives the core's black words in `parent` the color of the text around them,
 * which is the scheme's there. A link keeps its blue where that shows; one that
 * loses it still has its line.
 */
const inheritWords = (scope: string, parent: string, links: boolean) =>
	rule(
		scope,
		[...BLACK_WORDS, ...(links ? [LINK] : [])]
			.map((each) => `${parent} ${each}`)
			.join(", "),
		["color: inherit"],
	);

/**
 * Keeps the text on those faces black where `parent` has a color of the
 * scheme's. In the reset, so that a color the scheme has for one of them wins.
 */
const keepOwnFaces = (
	scope: string,
	parent: string,
	faces: readonly string[] = OWN_FACES,
) =>
	rule(scope, faces.map((face) => `${parent} ${face}`).join(", "), [
		"color: var(--color-black)",
	]);

// ---- Tabs -----------------------------------------------------------------

/**
 * A tab as Kaleidoscope paints one, at any width: the ends of its art, as wide
 * as the record's corner, and a middle. The middle keeps the art's rows at the
 * top and at the bottom, as many as the record's `side`, and has the background
 * color between them. It is the art's first column drawn out, or its whole
 * middle in tiles. A tab is as high as its art.
 */
function tabSlice({ image, element }: Form): NineSlice {
	const { width, height } = image;
	const { corner = 0, side = 0, tile = false } = element.slice ?? {};
	const end = Math.max(0, Math.min(corner, Math.floor((width - 1) / 2)));
	const period = tile ? width - 2 * end : 1;
	const middle = crop(image, { x: end, y: 0, w: period, h: height });
	const color = element.colorSamples?.background?.displayRgb;
	const body = createImage(period, Math.max(0, height - 2 * side));
	if (element.slice && color) {
		for (let i = 0; i < body.data.length; i += 4)
			body.data.set([...color, 255], i);
		paste(middle, body, 0, side);
	}

	const art = createImage(2 * end + period, height);
	paste(art, crop(image, { x: 0, y: 0, w: end, h: height }), 0, 0);
	paste(art, middle, end, 0);
	const last = { x: width - end, y: 0, w: end, h: height };
	paste(art, crop(image, last), end + period, 0);
	return {
		image: art,
		insets: { top: 0, right: end, bottom: 0, left: end },
		edges: {
			top: "stretch",
			right: "stretch",
			bottom: "stretch",
			left: "stretch",
		},
		center: tile ? "tile" : "stretch",
	};
}

/**
 * Compares the small tabs at rest with Scriptoscope's drawing of them, at the
 * one width it draws without a browser. It draws no other tab: the large set
 * only for a scheme with no small one.
 */
async function checksOfSmall(
	{ owned }: SchemeSource,
	states: States,
): Promise<Check[]> {
	const checks: Check[] = [];
	for (const [name, selected] of [
		["rear", false],
		["front", true],
	] as const) {
		const composed = await tryCompose(async () => {
			const drawn = await composeTab(owned, { selected });
			if (!drawn) throw new Error("the scheme has no art for the tab");
			return drawn;
		});
		const state = states.get(name);
		if (!composed || !state) continue;
		const check = checkDrawn(
			(width, height) => drawNineSlice(state.slice, width, height),
			() => composed,
			[[composed.width, composed.height]],
		);
		if (check) checks.push(check);
	}
	return checks;
}

const WRAPPER = ".classicyTabButtonWrapper";
const BUTTON = ".classicyTabButton";
const ROW = ".classicyTabButtonsRow";
const SMALL = ".classicyTabsSizeSmall";
const BOTTOM = ".classicyTabStripBottom";

/**
 * The tabs of one size, under `size`: the class of their control, or nothing
 * for the tabs of every size.
 */
function tabRules(
	scope: string,
	art: ArtStore,
	states: States,
	size: string,
	name: string,
): string {
	const under = size && `${size} `;
	const heightOf = (state: string) => states.get(state)?.slice.image.height;
	// The core has no disabled tab. What is disabled is a scroll arrow at the
	// end of its travel, a rear tab, and a class says so on the button only.
	const selectors: Record<string, readonly [wrapper: string, button: string]> =
		{
			rear: ["", ""],
			front: [".selected", ".selected"],
			rearPressed: [":active", ":active"],
			frontPressed: [".selected:active", ".selected:active"],
			rearDisabled: [`:has(${BUTTON}:disabled)`, ":disabled"],
			frontDisabled: [
				`.selected:has(${BUTTON}:disabled)`,
				".selected:disabled",
			],
		};
	let rules = "";
	for (const [state, [wrapper, button]] of Object.entries(selectors)) {
		const { slice, form, from } = states.get(state) as State;
		const height =
			state === "rear" || state === "front"
				? [`height: ${heightOf(state)}px`]
				: [];
		rules += rule(scope, `${under}${WRAPPER}${wrapper}`, [
			...sliceDeclarations(slice, art, `${name}-${from}`),
			...height,
		]);
		const text = [...height, ...colorOf(form)];
		if (text.length > 0)
			rules += rule(scope, `${under}${BUTTON}${button}`, text);
	}

	// The tops of a strip's tabs are level, so the front tab hangs over the pane
	// by the rows it has more than the others. Below a pane, Platinum turns the
	// art upside down, and the feet of the tabs, now on top, are not level.
	const extra = (heightOf("front") ?? 0) - (heightOf("rear") ?? 0);
	const lap = extra > 0 ? `-${extra}px` : "0";
	return (
		rules +
		rule(scope, `${under}${ROW}`, [
			`margin-bottom: ${lap}`,
			"align-items: flex-start",
		]) +
		rule(scope, `${BOTTOM}${size} ${ROW}`, [
			`margin-top: ${lap}`,
			"margin-bottom: 0",
			"align-items: flex-end",
		])
	);
}

async function convertTabs(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
): Promise<Converted> {
	const large = statesOf(source, LARGE_TABS, tabSlice);
	const small = statesOf(source, SMALL_TABS, tabSlice);
	const all = large ?? small;
	if (!all)
		return joined([
			notConverted(LARGE_TABS.part, NO_ART),
			notConverted(SMALL_TABS.part, NO_ART),
		]);

	/** A scheme with one set of tabs has them drawn at both sizes. */
	const lacking = (part: string, wanted: string, nearest: string) =>
		({
			part,
			status: "approximate",
			reason: BORROWED_REASON(wanted, nearest),
		}) as const;
	return {
		rules: {
			reset:
				rule(scope, WRAPPER, ["clip-path: none", "background-image: none"]) +
				// The arrow is drawn on the scheme's tab, as a label is.
				[
					["Left", "end"],
					["Right", "start"],
				]
					.map(([side, edge]) =>
						rule(
							scope,
							`.classicyTabScrollButton${side} .classicyTabScrollGlyph`,
							[`border-inline-${edge}-color: currentcolor`],
						),
					)
					.join(""),
			scheme:
				tabRules(scope, art, all, "", large ? "tabs-large" : "tabs-small") +
				(large && small
					? tabRules(scope, art, small, SMALL, "tabs-small")
					: "") +
				rule(scope, `${BOTTOM} .classicyButtonsHolder`, [
					"align-items: flex-end",
				]) +
				smoothContents(scope, WRAPPER),
		},
		reports: [
			large
				? reportOf(LARGE_TABS.part, large)
				: lacking(LARGE_TABS.part, "large", "small"),
			small
				? reportOf(SMALL_TABS.part, small, await checksOfSmall(source, small))
				: lacking(SMALL_TABS.part, "small", "large"),
		],
		models: [
			modelOf(LARGE_TABS.part, all),
			modelOf(SMALL_TABS.part, small ?? all),
		],
		measurements: {},
	};
}

// ---- The pane -------------------------------------------------------------

/** An element's art by its own record, without the pixels no one sees. */
const recorded = (form: Form) =>
	sliceFromRecord(faceOf(form), form.element.slice ?? null);

/** The color in the middle of an element's art, as it is drawn. */
function middleOf({ slice: { image } }: State): string {
	const [x, y] = [image.width >> 1, image.height >> 1];
	return rgb(crop(image, { x, y, w: 1, h: 1 }).data);
}

function convertPane(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
): Converted {
	const { part } = PANE;
	const states = statesOf(source, PANE, recorded);
	if (!states) return notConverted(part, NO_ART);
	const holder = ".classicyTabsHolder";
	const dimmed = ".classicyWindowContentsDimmed";
	const selectors: Record<string, string> = {
		large: holder,
		small: `${SMALL} ${holder}`,
		largeDisabled: `${dimmed} ${holder}`,
		smallDisabled: `${dimmed} ${SMALL} ${holder}`,
	};
	const hasText = [...states.values()].some(
		({ form }) => colorOf(form).length > 0,
	);
	const links = [...states.values()].some(({ form }) => hidesLinks(form));
	return {
		rules: {
			reset:
				rule(scope, holder, [...KEEP_BOX]) +
				// The page shown in the pane.
				rule(scope, ".classicyTabActiveContent", [
					"background-color: transparent",
				]) +
				(hasText
					? keepOwnFaces(scope, holder) + inheritWords(scope, holder, links)
					: ""),
			scheme:
				[...states]
					.map(
						([name, state]) =>
							rule(scope, selectors[name], [
								...sliceDeclarations(
									state.slice,
									art,
									`tabs-pane-${state.from}`,
								),
								// The labels and the titles in the pane inherit it.
								...colorOf(state.form),
							]) +
							// The title hides the box's line behind it.
							rule(scope, `${selectors[name]} .classicyControlGroupLegend`, [
								`background-color: ${middleOf(state)}`,
							]),
					)
					.join("") + smoothContents(scope, holder),
		},
		reports: [reportOf(part, states)],
		models: [modelOf(part, states)],
		measurements: {},
	};
}

// ---- The header band -------------------------------------------------------

/** Whether a pattern starts from the right end of its box, and from its foot. */
type Corner = readonly [right: boolean, bottom: boolean];
/**
 * The corner that an element's pattern starts from, by the mode of its record.
 * Mode 0 is the corner of the window's contents, where the band under a title
 * bar lies; the status bar, which has no form of its own, starts anew there.
 */
const PATTERN_CORNERS: Readonly<Record<number, Corner>> = {
	2: [true, false],
	3: [false, true],
	4: [true, true],
};

/** A form of the band: its art, and the pattern that shows in its body. */
interface BandState extends State {
	/** The commonest color behind its text. */
	color: Color | undefined;
	pattern: { image: Image; corner: Corner } | null;
}

function bandStates(
	source: SchemeSource,
): ReadonlyMap<string, BandState> | null {
	const states = statesOf(source, HEADER, (form) => {
		const ground = groundOf(source, form);
		const face = faceOf(form, ground?.pattern ? null : ground?.color);
		return sliceFromRecord(face, form.element.slice ?? null);
	});
	if (!states) return null;
	const bands = new Map<string, BandState>();
	for (const [name, state] of states) {
		const { color, pattern } = groundOf(source, state.form) ?? {};
		const { mode = 0 } = state.form.element.bodyRequest ?? {};
		const corner = PATTERN_CORNERS[mode] ?? [false, false];
		bands.set(name, {
			...state,
			color,
			pattern: pattern ? { image: pattern, corner } : null,
		});
	}
	return bands;
}

/** Whether a form's art has a clear pixel. */
const hasClear = ({ form: { image } }: State) =>
	image.data.some((value, i) => i % 4 === 3 && value === 0);

/** Draws a form of the band as its rule has the page draw it. */
function drawBand(
	{ slice, pattern }: BandState,
	width: number,
	height: number,
): Image {
	const art = drawNineSlice(slice, width, height);
	if (!pattern) return art;
	const { image, corner } = pattern;
	const [right, bottom] = corner;
	const drawn = createImage(width, height);
	const startX = right ? (width % image.width) - image.width : 0;
	const startY = bottom ? (height % image.height) - image.height : 0;
	for (let y = startY; y < height; y += image.height)
		for (let x = startX; x < width; x += image.width) paste(drawn, image, x, y);
	layOver(drawn, art, 0, 0);
	return drawn;
}

/** The band is cut by its record, and fitted at no size. */
const BAND_SIZES = [
	[200, 24],
	[131, 21],
	[333, 40],
] as const;
/** Scriptoscope's name for a form: whether the window is active. */
const BAND_DRAW_STATES: Readonly<Record<string, number>> = {
	normal: 1,
	dimmed: 0,
};

/**
 * Compares each form of the band with Scriptoscope's drawing, which it makes
 * only when told where the band and its pattern lie and that nothing clips it.
 * Unchecked where it refuses to draw one, with its word for why, unless another
 * form is known to differ.
 */
async function bandReport(
	{ owned }: SchemeSource,
	states: ReadonlyMap<string, BandState>,
): Promise<PartReport> {
	const { part } = HEADER;
	const borrowed = borrowedReport(part, states);
	if (borrowed) return borrowed;

	const checks: Check[] = [];
	let unchecked: string | null = null;
	for (const [name, state] of states) {
		let refusal = "";
		const composed = new Map<string, Image | null>();
		for (const [width, height] of BAND_SIZES)
			composed.set(
				`${width}x${height}`,
				await tryCompose(async () => {
					const result = await composeHeaderSurface(owned, {
						kind: "window-header",
						width,
						height,
						drawState: BAND_DRAW_STATES[name],
						compositionContext: {
							controlOrigin: [0, 0],
							portOrigin: [0, 0],
							patternOrigin: { status: "known", offset: [0, 0] },
							clip: { kind: "unbounded" },
						},
					});
					if (result.status === "rendered") return result.buffer;
					refusal = `: ${result.reason}`;
					throw new Error(result.reason);
				}),
			);
		const check = checkDrawn(
			(width, height) => drawBand(state, width, height),
			(width, height) => composed.get(`${width}x${height}`) ?? null,
			BAND_SIZES,
		);
		if (!check) unchecked ??= UNCHECKED_REASON + refusal;
		else if (check.status === "approximate" && state.pattern && hasClear(state))
			checks.push({ ...check, reason: SHOWN_PATTERN_REASON });
		else if (check.status === "approximate" && showsTiles(state))
			checks.push({ ...check, reason: TILES_REASON });
		else checks.push(check);
	}
	const report = partReport(part, checks);
	return report.status === "exact" && unchecked
		? { part, status: "unchecked", reason: unchecked }
		: report;
}

/** The band under a title bar, and the status bar under the contents. */
async function convertHeader(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
): Promise<Converted> {
	const { part } = HEADER;
	const band = ".classicyWindowHeader";
	const states = bandStates(source);
	if (!states)
		return notConverted(part, NO_ART, {
			// The outer line of Platinum's would lie over the window's frame, which
			// the scheme draws with a header or without one.
			reset: rule(scope, band, ["box-shadow: none"]),
			scheme: "",
		});
	const layersOf = ({ pattern, from }: BandState) => {
		if (!pattern) return [];
		const [x, y] = pattern.corner.map((atEnd) => (atEnd ? "100%" : "0"));
		const url = art.add(`window-header-${from}-pattern`, pattern.image);
		return [`${url} ${x} ${y} repeat`];
	};
	const all = [...states.values()];
	const hasText = all.some(
		({ form, color }) => colorOf(form, color).length > 0,
	);
	const links = all.some(({ form, color }) => hidesLinks(form, color));
	return {
		rules: {
			reset:
				rule(scope, band, [...KEEP_BOX]) +
				rule(scope, `${band}::before, ${band}::after`, ["content: none"]) +
				(hasText
					? // The title of a group box has Platinum's face there, unless it is
						// clear. On a tab pane it has the pane's color, and so its text.
						keepOwnFaces(scope, band, [
							...OWN_FACES,
							'.classicyControlGroupLegend:not(.classicyTabsHolder *, [style*="transparent"])',
							".classicyTabsHolder",
						]) + inheritWords(scope, band, links)
					: ""),
			scheme:
				[...states]
					.map(([name, state]) =>
						rule(scope, name === "dimmed" ? `${band}Dimmed` : band, [
							...sliceDeclarations(
								state.slice,
								art,
								`window-header-${state.from}`,
								layersOf(state),
							),
							...colorOf(state.form, state.color),
						]),
					)
					.join("") + smoothContents(scope, band),
		},
		reports: [await bandReport(source, states)],
		models: [
			{
				part,
				states: [...states.keys()],
				draw: (name, width, height) => {
					const state = states.get(name);
					return state ? drawBand(state, width, height) : null;
				},
			},
		],
		measurements: {},
	};
}

// ---- Lists ----------------------------------------------------------------

/** Two sizes that differ in width from the first, and in height. */
const LIST_HEADER_FIT = [
	[100, 18],
	[157, 18],
	[100, 23],
] as const;
const LIST_HEADER_CHECK = [131, 21] as const;

async function convertListHeader(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
): Promise<Converted> {
	const { part } = LIST_HEADER;
	const { normal } = formsOf(source, HEADER);
	if (!normal) return notConverted(part, NO_ART);
	const compose = ([width, height]: readonly [number, number]) =>
		tryCompose(async () => {
			const drawn: PixelBuffer | null = await composeListHeader(source.owned, {
				columns: [{ label: "", width }],
				height,
			});
			if (!drawn) throw new Error("the scheme has no art for the header");
			return drawn;
		});
	const [a, wider, taller, reference] = await Promise.all(
		[...LIST_HEADER_FIT, LIST_HEADER_CHECK].map(compose),
	);
	const slice =
		(a && wider && taller && fitNineSlice(a, wider, taller)) ??
		recorded(normal);
	const check = checkDrawn(
		(width, height) => drawNineSlice(slice, width, height),
		() => reference,
		[LIST_HEADER_CHECK],
	);
	const column = "th.classicyTableColumnHeader";
	return {
		rules: {
			reset:
				// A list's borders collapse, and the line of the first row would lie
				// over the last line of the header. Only `hidden` removes it there.
				rule(scope, column, [...KEEP_BOX, "border-bottom: hidden"]) +
				// The row behind the cells.
				rule(scope, ".classicyTableHeaderGroup", ["background: none"]),
			scheme:
				// The sorted column's too: the scheme has one form of it.
				rule(scope, column, [
					...sliceDeclarations(slice, art, "list-header"),
					...colorOf(normal),
				]) + smoothContents(scope, column),
		},
		reports: [
			check
				? partReport(part, [check])
				: { part, status: "unchecked", reason: UNCHECKED_REASON },
		],
		models: [
			{
				part,
				states: ["normal"],
				draw: (state, width, height) =>
					state === "normal" ? drawNineSlice(slice, width, height) : null,
			},
		],
		measurements: {},
	};
}

/** What an element's record paints behind its text. */
interface Ground {
	/** The commonest color, where there is a pattern. */
	color: Color;
	/** `null` for a ground of one color. */
	pattern: Image | null;
}

/** A picture's colors, the commonest first. */
function colorsOf({ data }: Image): Color[] {
	const counts = new Map<string, { color: Color; count: number }>();
	for (let i = 0; i < data.length; i += 4) {
		const color = data.subarray(i, i + 3);
		const key = color.join();
		const seen = counts.get(key);
		if (seen) seen.count++;
		else counts.set(key, { color, count: 1 });
	}
	return [...counts.values()]
		.sort((a, b) => b.count - a.count)
		.map(({ color }) => color);
}

/**
 * The ground of an element that is a color and no art. Kaleidoscope paints the
 * pattern that the record names, and the color it points at where it names none.
 */
function groundOf(source: SchemeSource, form: Form | null): Ground | null {
	const { bodyPattern, colorSamples } = form?.element ?? {};
	const named =
		bodyPattern && source.loaded.manifest.patterns?.[bodyPattern]?.asset;
	const pattern = named ? source.asset(named) : null;
	const [main, other] = pattern ? colorsOf(pattern) : [];
	if (main) return { color: main, pattern: other ? pattern : null };
	const color = colorSamples?.background?.displayRgb;
	return color ? { color, pattern: null } : null;
}

const flat = (color: Color) => `background-color: ${rgb(color)}`;
const CLEAR = "background-color: transparent";

/** A ground on the whole of an element, from its corner. */
const painted = (
	{ color, pattern }: Ground,
	art: ArtStore,
	name: string,
): string[] =>
	pattern
		? [
				flat(color),
				`background-image: ${art.add(name, pattern)}`,
				"background-position: 0 0",
				"background-size: auto",
				"background-repeat: repeat",
				"image-rendering: pixelated",
			]
		: [flat(color)];
/** A pattern in a box that scrolls goes with what is in it. */
const scrolled = ({ pattern }: Ground) =>
	pattern ? ["background-attachment: local"] : [];

/**
 * A pattern in its own size, as a picture of any size: a background layer that
 * is given one repeats no pattern in it.
 */
function tiles(pattern: Image, art: ArtStore, name: string): string {
	// Kept as a file too, for a person to look at.
	art.add(name, pattern);
	const { width, height } = pattern;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg"><pattern id="p" width="${width}" height="${height}" patternUnits="userSpaceOnUse"><image href="${dataUri(pattern)}" width="${width}" height="${height}" style="image-rendering:pixelated"/></pattern><rect width="100%" height="100%" fill="url(#p)"/></svg>`;
	return `url("data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}")`;
}

/**
 * The model of a color part: each state is one color, or a pattern from the
 * state's corner, at any size.
 */
const colorModel = (
	part: string,
	grounds: Record<string, Ground | null>,
): PartModel => ({
	part,
	states: Object.keys(grounds).filter((state) => grounds[state]),
	draw: (state, width, height) => {
		const ground = Object.hasOwn(grounds, state) ? grounds[state] : null;
		if (!ground) return null;
		const { color, pattern } = ground;
		const drawn: Image = createImage(width, height);
		if (pattern)
			for (let y = 0; y < height; y += pattern.height)
				for (let x = 0; x < width; x += pattern.width)
					paste(drawn, pattern, x, y);
		else
			for (let i = 0; i < drawn.data.length; i += 4)
				drawn.data.set([...Array.from(color), 255], i);
		return drawn;
	},
});

function convertListColors(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
): Converted {
	const { part } = LIST_COLORS;
	const forms = formsOf(source, LIST_COLORS);
	const background = groundOf(source, forms.background);
	const own = groundOf(source, forms.sort);
	const sort = own ?? background;
	const divider = groundOf(source, forms.divider);
	const iconView = groundOf(source, forms.iconView);
	if (!sort && !divider && !iconView) return notConverted(part, NO_COLOR);

	const list = ".classicyTableContainer";
	const finderList = ".classicyFileBrowserViewTableContainer";
	const row = "tr.classicyTableRow";
	const text = colorOf(forms.background, background?.color);
	const reset =
		text.length > 0
			? inheritWords(
					scope,
					row,
					hidesLinks(forms.background, background?.color),
				)
			: "";
	let scheme = "";
	if (background) {
		// A pattern is the whole list's: the rows show it, and do not each start
		// it anew.
		const face = background.pattern ? CLEAR : flat(background.color);
		scheme +=
			rule(scope, list, [
				...painted(background, art, "list-background"),
				...scrolled(background),
			]) +
			rule(scope, `${row}:not(.selected)`, [face, ...text]) +
			// These highlight a selected row's name alone, and the core gives the
			// row the face of the others.
			rule(
				scope,
				`${finderList} ${row}.selected, .classicyFindFileResults .classicyFindFileResultsList ${row}.selected`,
				[face, ...text],
			);
		const box = ".classicyListBox:not(.disabled)";
		scheme += rule(scope, `.classicyScrollArea${box}`, [
			flat(background.color),
		]);
		if (background.pattern) {
			// The box's viewport paints the color of the box over it.
			const viewport = `${box} .classicyListBoxViewport`;
			scheme +=
				rule(scope, viewport, [
					...painted(background, art, "list-background"),
					...scrolled(background),
				]) +
				smoothContents(scope, viewport) +
				smoothContents(scope, list);
		}
		// An option inherits no color, and one of a disabled list has no class.
		if (text.length > 0)
			scheme += rule(
				scope,
				".classicyListBox:not(.disabled) .classicyListBoxOption:not(.selected, .disabled)",
				text,
			);
	}
	if (sort) {
		const { color, pattern } = sort;
		const cells = pattern ? CLEAR : flat(color);
		// The rows are over the column's stripe.
		if (pattern && !background?.pattern)
			scheme += rule(
				scope,
				`${finderList} ${row}:not(.selected), ${finderList} ${row}.selected`,
				[CLEAR],
			);
		// The column's stripe, from the list's top to below its last row.
		const stripe = pattern
			? tiles(pattern, art, "list-sort")
			: `linear-gradient(${rgb(color)}, ${rgb(color)})`;
		scheme +=
			rule(scope, `${finderList} td.classicyTableCellSorted`, [
				cells,
				...(own ? colorOf(forms.sort, own.color) : []),
			]) +
			rule(
				scope,
				`${finderList}.classicyTableContainer`,
				background?.pattern
					? [
							`background-image: ${stripe}, ${art.add("list-background", background.pattern)}`,
							"background-position: var(--classicy-table-sorted-start) top, 0 0",
							"background-size: var(--classicy-table-sorted-width) 100%, auto",
							"background-repeat: no-repeat, repeat",
						]
					: [`background-image: ${stripe}`],
			);
	}
	// The line is a border of the row's, which takes a color and no pattern.
	const line =
		divider?.pattern && forms.divider?.element.colorSamples?.background
			? forms.divider.element.colorSamples.background.displayRgb
			: divider?.color;
	if (line)
		scheme += rule(scope, row, [
			`border-top-color: ${rgb(line)}`,
			`border-bottom-color: ${rgb(line)}`,
		]);
	if (iconView) {
		const view = ".classicyFileBrowserFill:not(.classicyFileBrowserFillList)";
		const face = painted(iconView, art, "icon-view");
		scheme +=
			rule(scope, view, face) +
			// The view is as wide as the window, whose icons can go on past it.
			rule(
				scope,
				`.classicyScrollAreaViewport:has(> .classicyWindowContentsInner > ${view})`,
				[...face, ...scrolled(iconView)],
			);
		// The core lays a box of pale white behind each name, for a pattern that
		// can be under it. Kaleidoscope draws the name on the window's color.
		const words = forms.iconView?.element.colorSamples?.text?.displayRgb;
		const own = colorOf(forms.iconView, iconView.color);
		const shown = own.length > 0 && words ? words : BLACK;
		if (contrast(shown, iconView.color) >= LEGIBLE)
			scheme += rule(scope, `${view} .classicyIcon:not(.selected) p`, [
				CLEAR,
				...own,
			]);
	}

	const missing = Object.entries({ background, sort: own, divider, iconView })
		.filter(([, ground]) => !ground)
		.map(([name]) => name)[0];
	const reason =
		missing === "sort" && background
			? "no sort color; the background color is used"
			: missing
				? `no ${missing} color; Platinum's is kept`
				: divider?.pattern
					? DIVIDER_PATTERN_REASON
					: null;
	// A pattern in the list starts at the list's corner, and no state is there.
	const inList = (ground: Ground | null) => (ground?.pattern ? null : ground);
	return {
		rules: { reset, scheme },
		reports: [
			reason ? { part, status: "approximate", reason } : partReport(part, []),
		],
		models: [
			colorModel(part, {
				background: inList(background),
				listBox: inList(background),
				sort: inList(sort),
				divider: line ? { color: line, pattern: null } : null,
				iconView,
			}),
		],
		measurements: {},
	};
}

// ---- The desktop's text and the dialogs -----------------------------------

/** A ground as the value of `background`, which holds a pattern too. */
const groundValue = (
	{ color, pattern }: Ground,
	art: ArtStore,
	name: string,
): string =>
	pattern ? `${art.add(name, pattern)} 0 0 repeat ${rgb(color)}` : rgb(color);

function convertDesktopText(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
): Converted {
	const { part } = DESKTOP_TEXT;
	const { text } = formsOf(source, DESKTOP_TEXT);
	const ground = groundOf(source, text);
	if (!ground) return notConverted(part, NO_COLOR);
	return {
		rules: {
			reset: "",
			// The core draws the name of a selected icon.
			scheme: rule(scope, ".classicyDesktopIcon:not(.selected) p", [
				...colorOf(text, ground.color),
				`background: ${groundValue(ground, art, "desktop-text")}`,
				...(ground.pattern ? ["background-origin: border-box"] : []),
			]),
		},
		reports: [partReport(part, [])],
		models: [colorModel(part, { text: ground })],
		measurements: {},
	};
}

/** The kinds of window that have a dialog's color. */
const DIALOGS = ["window.movable-modal", "window.dialog"];
/** Those that have an alert's. */
const ALERTS = ["window.alert", "window.movable-alert"];
/** Dialogs that set a face of their own. */
const OWN_FACE =
	":not(.finderOpenWithWindow, .finderOpenWithAlertWindow) .classicyWindowContentsModal";
/** A window that was given a `backgroundColor`, which its contents hold. */
const OWN_COLOR = '[style*="--classicy-window-contents-bg"]';
/** One that was given Platinum's gray of dialogs, as most control panels are. */
const OWN_GRAY =
	'[style*="--classicy-window-contents-bg: var(--color-system-03)"]';
/** The title of a group box, which hides the box's line; not on a tab pane. */
const GROUP_TITLE = " .classicyControlGroupLegend:not(.classicyTabsHolder *)";
/** What is in that gray with no dialog around it. */
const GRAY_CONTENTS = [
	`.classicyWindowContents${OWN_GRAY}`,
	".classicyAppearanceManagerContent",
	".classicyKeyboardManagerContent",
	".classicySoundManagerContent",
];

/** The colors of the dialogs on other contents that Platinum has in their gray. */
function grayRules(
	form: Form | null,
	ground: Ground,
	scope: string,
	art: ArtStore,
	name: string,
): Rules {
	const text = colorOf(form, ground.color);
	const value = groundValue(ground, art, name);
	const words = (contents: string) =>
		keepOwnFaces(scope, contents, [...OWN_FACES, ".classicyTabsHolder"]) +
		inheritWords(scope, contents, hidesLinks(form, ground.color));
	return {
		reset: text.length > 0 ? GRAY_CONTENTS.map(words).join("") : "",
		scheme: GRAY_CONTENTS.map(
			(contents) =>
				rule(scope, contents, [
					...(ground.pattern
						? [`background: ${value}`, "image-rendering: pixelated"]
						: [flat(ground.color)]),
					...text,
				]) +
				rule(scope, contents + GROUP_TITLE, [
					ground.pattern ? `background: ${value}` : flat(ground.color),
				]) +
				// What in the contents is painted in their color reads it here.
				rule(scope, `${contents} > *`, [
					`--classicy-window-contents-bg: ${rgb(ground.color)}`,
					...(ground.pattern ? ["image-rendering: auto"] : []),
				]),
		).join(""),
	};
}

/** The colors of one element on the contents of these kinds of window. */
function modalRules(
	windows: readonly string[],
	form: Form | null,
	ground: Ground,
	scope: string,
	art: ArtStore,
	name: string,
): Rules {
	const contents = WINDOW_ROWS.flatMap((row) =>
		row.kind && windows.includes(row.part)
			? [`${row.kind.selector}${OWN_FACE}`]
			: [],
	);
	const all = (end: string) => contents.map((each) => each + end).join(", ");
	// A window's own color, its `backgroundColor`, comes first.
	const value = groundValue(ground, art, name);
	const face = [
		`${ground.pattern ? "background" : "background-color"}: var(--classicy-window-contents-bg, ${value})`,
		...(ground.pattern ? ["image-rendering: pixelated"] : []),
	];
	// The words in the contents inherit it, the titles of group boxes too.
	const text = colorOf(form, ground.color);
	const modal = ".classicyWindowContentsModal";
	return {
		reset:
			text.length > 0
				? keepOwnFaces(scope, modal, [...OWN_FACES, ".classicyTabsHolder"]) +
					inheritWords(scope, modal, hidesLinks(form, ground.color))
				: "",
		scheme:
			rule(scope, contents.join(", "), face) +
			(ground.pattern
				? rule(scope, all(" > *"), ["image-rendering: auto"])
				: "") +
			(text.length > 0 ? rule(scope, all(`:not(${OWN_COLOR})`), text) : "") +
			rule(scope, all(GROUP_TITLE), face) +
			rule(scope, all(OWN_GRAY), [
				ground.pattern ? `background: ${value}` : `background-color: ${value}`,
				...text,
			]) +
			rule(scope, all(OWN_GRAY + GROUP_TITLE), [
				ground.pattern ? `background: ${value}` : `background-color: ${value}`,
			]),
	};
}

function convertDialogColors(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
): Converted {
	const { active: dialog } = formsOf(source, DIALOG_COLORS);
	const { active: alert } = formsOf(source, ALERT_COLORS);
	const convert = (
		{ part }: ElementRow,
		windows: readonly string[],
		form: Form | null,
		borrowed: boolean,
	): Converted => {
		const ground = groundOf(source, form);
		if (!ground) return notConverted(part, NO_COLOR);
		const reason = borrowed
			? "no alert color; the dialog color is used"
			: ground.pattern
				? TITLE_PATTERN_REASON
				: null;
		const colors = [form, ground, scope, art, part.replace(".", "-")] as const;
		return {
			rules: mergeRules([
				modalRules(windows, ...colors),
				...(part === DIALOG_COLORS.part ? [grayRules(...colors)] : []),
			]),
			reports: [
				reason ? { part, status: "approximate", reason } : partReport(part, []),
			],
			models: [],
			measurements: {},
		};
	};
	const own = groundOf(source, alert) !== null;
	return joined([
		convert(DIALOG_COLORS, DIALOGS, dialog, false),
		convert(ALERT_COLORS, ALERTS, own ? alert : dialog, !own),
	]);
}

// ---------------------------------------------------------------------------

const joined = (parts: Converted[]): Converted => ({
	rules: mergeRules(parts.map(({ rules }) => rules)),
	reports: parts.flatMap(({ reports }) => reports),
	models: parts.flatMap(({ models }) => models),
	measurements: {},
});

/**
 * The scheme's tabs and their pane, the band under a window's title bar, the
 * header and the colors of its lists, and the colors of the desktop's text and
 * of dialogs. A part that fails does not stop the others.
 */
export const convertTabsAndLists: ConvertPart = async (source, scope, art) => {
	const converted: Converted[] = [];
	for (const [rows, convert] of [
		[[LARGE_TABS, SMALL_TABS], () => convertTabs(source, scope, art)],
		[[PANE], () => convertPane(source, scope, art)],
		[[HEADER], () => convertHeader(source, scope, art)],
		[[LIST_HEADER], () => convertListHeader(source, scope, art)],
		[[LIST_COLORS], () => convertListColors(source, scope, art)],
		[[DESKTOP_TEXT], () => convertDesktopText(source, scope, art)],
		[
			[DIALOG_COLORS, ALERT_COLORS],
			() => convertDialogColors(source, scope, art),
		],
	] as [ElementRow[], () => Converted | Promise<Converted>][])
		converted.push(
			await guarded(
				rows.map(({ part }) => part),
				convert,
			),
		);
	const { reports, ...rest } = joined(converted);
	return {
		...rest,
		reports: [
			...reports,
			...TAB_AND_LIST_ROWS.flatMap((row) => unusedReports(source, row)),
		],
	};
};
