import {
	composeListHeader,
	composeTab,
	type PixelBuffer,
} from "@khawkins98/scriptoscope";
import {
	type Check,
	checkDrawn,
	tryCompose,
	UNCHECKED_REASON,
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
];

const NO_ART = "the scheme has no art for it";
const NO_COLOR = "the scheme has no color for it";
/** Why a part with a tiled form and rounded corners is `approximate`. */
export const TILES_REASON =
	"the tiles of the art show through its clear pixels";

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
	const borrowed = [...states].find(([name, { from }]) => from !== name);
	if (borrowed) {
		const [name, { from }] = borrowed;
		return {
			part,
			status: "approximate",
			reason: BORROWED_REASON(name, from),
		};
	}
	if ([...states.values()].some(({ form }) => form.element.bodyPattern))
		return { part, status: "approximate", reason: BODY_PATTERN_REASON };
	const report = partReport(part, checks);
	if ([...states.values()].some(showsTiles))
		return { ...report, status: "approximate", reason: TILES_REASON };
	return report.status === "approximate"
		? report
		: { part, status: "unchecked", reason: UNCHECKED_REASON };
}

const modelOf = (part: string, states: States): PartModel => ({
	part,
	states: [...states.keys()],
	draw: (name, width, height) => {
		const state = states.get(name);
		return state ? drawNineSlice(state.slice, width, height) : null;
	},
});

const colorOf = (form: Form | null): string[] => {
	const color = textColor(form);
	return color ? [`color: ${color}`] : [];
};

const rgb = (color: ArrayLike<number>) =>
	`rgb(${Array.from(color).slice(0, 3).join(" ")})`;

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

// ---- The pane and the header band -----------------------------------------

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
	return {
		rules: {
			reset:
				rule(scope, holder, [...KEEP_BOX]) +
				// The page shown in the pane.
				rule(scope, ".classicyTabActiveContent", [
					"background-color: transparent",
				]),
			scheme:
				[...states]
					.map(
						([name, state]) =>
							rule(
								scope,
								selectors[name],
								sliceDeclarations(state.slice, art, `tabs-pane-${state.from}`),
							) +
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

/** The band under a title bar, and the status bar under the contents. */
function convertHeader(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
): Converted {
	const { part } = HEADER;
	const band = ".classicyWindowHeader";
	const states = statesOf(source, HEADER, recorded);
	if (!states)
		return notConverted(part, NO_ART, {
			// The outer line of Platinum's would lie over the window's frame, which
			// the scheme draws with a header or without one.
			reset: rule(scope, band, ["box-shadow: none"]),
			scheme: "",
		});
	return {
		rules: {
			reset:
				rule(scope, band, [...KEEP_BOX]) +
				rule(scope, `${band}::before, ${band}::after`, ["content: none"]),
			scheme:
				[...states]
					.map(([name, { slice, form, from }]) =>
						rule(scope, name === "dimmed" ? `${band}Dimmed` : band, [
							...sliceDeclarations(slice, art, `window-header-${from}`),
							...colorOf(form),
						]),
					)
					.join("") + smoothContents(scope, band),
		},
		reports: [reportOf(part, states)],
		models: [modelOf(part, states)],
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

/** The background color an element's record points at. */
const groundOf = (form: Form | null) =>
	form?.element.colorSamples?.background?.displayRgb ?? null;

type Color = NonNullable<ReturnType<typeof groundOf>>;

/** The model of a color part: each state is one color at any size. */
const colorModel = (
	part: string,
	colors: Record<string, Color | null>,
): PartModel => ({
	part,
	states: Object.keys(colors).filter((state) => colors[state]),
	draw: (state, width, height) => {
		const color = Object.hasOwn(colors, state) ? colors[state] : null;
		if (!color) return null;
		const drawn: Image = createImage(width, height);
		for (let i = 0; i < drawn.data.length; i += 4)
			drawn.data.set([...color, 255], i);
		return drawn;
	},
});

function convertListColors(source: SchemeSource, scope: string): Converted {
	const { part } = LIST_COLORS;
	const forms = formsOf(source, LIST_COLORS);
	const background = groundOf(forms.background);
	const own = groundOf(forms.sort);
	const sort = own ?? background;
	const divider = groundOf(forms.divider);
	const iconView = groundOf(forms.iconView);
	if (!sort && !divider && !iconView) return notConverted(part, NO_COLOR);

	const finderList = ".classicyFileBrowserViewTableContainer";
	const row = "tr.classicyTableRow";
	const text = colorOf(forms.background);
	let scheme = "";
	if (background) {
		const face = `background-color: ${rgb(background)}`;
		scheme +=
			rule(scope, ".classicyTableContainer", [face]) +
			rule(scope, `${row}:not(.selected)`, [face, ...text]) +
			// These highlight a selected row's name alone, and the core gives the
			// row the face of the others.
			rule(
				scope,
				`${finderList} ${row}.selected, .classicyFindFileResults .classicyFindFileResultsList ${row}.selected`,
				[face, ...text],
			) +
			rule(scope, ".classicyScrollArea.classicyListBox:not(.disabled)", [face]);
		// An option inherits no color, and one of a disabled list has no class.
		if (text.length > 0)
			scheme += rule(
				scope,
				".classicyListBox:not(.disabled) .classicyListBoxOption:not(.selected, .disabled)",
				text,
			);
	}
	if (sort) {
		const color = rgb(sort);
		scheme +=
			rule(scope, `${finderList} td.classicyTableCellSorted`, [
				`background-color: ${color}`,
			]) +
			// The column's stripe below the last row.
			rule(scope, `${finderList}.classicyTableContainer`, [
				`background-image: linear-gradient(${color}, ${color})`,
			]);
	}
	if (divider)
		scheme += rule(scope, row, [
			`border-top-color: ${rgb(divider)}`,
			`border-bottom-color: ${rgb(divider)}`,
		]);
	if (iconView) {
		const view = ".classicyFileBrowserFill:not(.classicyFileBrowserFillList)";
		const face = [`background-color: ${rgb(iconView)}`];
		scheme +=
			rule(scope, view, face) +
			// The view is as wide as the window, whose icons can go on past it.
			rule(
				scope,
				`.classicyScrollAreaViewport:has(> .classicyWindowContentsInner > ${view})`,
				face,
			);
	}

	const missing = Object.keys(forms).find((name) => !groundOf(forms[name]));
	const reason =
		missing === "sort" && background
			? "no sort color; the background color is used"
			: `no ${missing} color; Platinum's is kept`;
	return {
		rules: { reset: "", scheme },
		reports: [
			missing ? { part, status: "approximate", reason } : partReport(part, []),
		],
		models: [
			colorModel(part, {
				background,
				listBox: background,
				sort,
				divider,
				iconView,
			}),
		],
		measurements: {},
	};
}

// ---- The desktop's text and the dialogs -----------------------------------

function convertDesktopText(source: SchemeSource, scope: string): Converted {
	const { part } = DESKTOP_TEXT;
	const { text } = formsOf(source, DESKTOP_TEXT);
	const ground = groundOf(text);
	if (!ground) return notConverted(part, NO_COLOR);
	return {
		rules: {
			reset: "",
			// The core draws the name of a selected icon.
			scheme: rule(scope, ".classicyDesktopIcon:not(.selected) p", [
				...colorOf(text),
				`background: ${rgb(ground)}`,
			]),
		},
		reports: [partReport(part, [])],
		models: [colorModel(part, { text: ground })],
		measurements: {},
	};
}

/** The kinds of window that have a dialog's or an alert's color. */
const MODALS = [
	"window.movable-modal",
	"window.dialog",
	"window.alert",
	"window.movable-alert",
];
/** Dialogs that set a face of their own. */
const OWN_FACE =
	":not(.finderOpenWithWindow, .finderOpenWithAlertWindow) .classicyWindowContentsModal";

function convertDialogColors(source: SchemeSource, scope: string): Converted {
	const { part } = DIALOG_COLORS;
	const ground = groundOf(formsOf(source, DIALOG_COLORS).active);
	if (!ground) return notConverted(part, NO_COLOR);
	const contents = WINDOW_ROWS.flatMap((row) =>
		row.kind && MODALS.includes(row.part)
			? [`${row.kind.selector}${OWN_FACE}`]
			: [],
	);
	// A window's own color, its `backgroundColor`, comes first.
	const face = [
		`background-color: var(--classicy-window-contents-bg, ${rgb(ground)})`,
	];
	// The title of a group box hides the box's line; on a tab pane it has the
	// pane's color.
	const legend = " .classicyControlGroupLegend:not(.classicyTabsHolder *)";
	return {
		rules: {
			reset: "",
			scheme:
				rule(scope, contents.join(", "), face) +
				rule(scope, contents.map((each) => each + legend).join(", "), face),
		},
		reports: [partReport(part, [])],
		models: [],
		measurements: {},
	};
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
		[[LIST_COLORS], () => convertListColors(source, scope)],
		[[DESKTOP_TEXT], () => convertDesktopText(source, scope)],
		[[DIALOG_COLORS], () => convertDialogColors(source, scope)],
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
