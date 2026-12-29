import { composeScrollbar } from "@khawkins98/scriptoscope";
import { type Check, tryCompose, UNCHECKED_REASON } from "../check.ts";
import {
	BORROWED_REASON,
	KEEP_BOX,
	pickForm,
	rule,
	spriteDeclarations,
} from "../emit/controlCss.ts";
import { ArtStore, mergeRules } from "../emit/sheet.ts";
import { fillLayer, layOver } from "../models/fills.ts";
import {
	type Arrows,
	arrowsOf,
	drawStrip,
	lengthAlong,
	placeSprite,
	type Strip,
	stripFromArt,
	withArrows,
} from "../models/strip.ts";
import {
	type Converted,
	type ConvertPart,
	type ElementRow,
	type Form,
	formsOf,
	guarded,
	type PartModel,
	unusedReports,
} from "../parts.ts";
import { createImage, type Image } from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import { type PartReport, partReport } from "../report.ts";

const HORIZONTAL: ElementRow = {
	part: "scroll-bar.horizontal",
	forms: {
		normal: -8286,
		pressed: -8285,
		fits: -8287,
		inactive: -8288,
		thumb: -10206,
		thumbPressed: -10205,
	},
	unused: { ghost: -8271 },
};

const VERTICAL: ElementRow = {
	part: "scroll-bar.vertical",
	forms: {
		normal: -8278,
		pressed: -8277,
		fits: -8279,
		inactive: -8280,
		thumb: -10208,
		thumbPressed: -10207,
	},
	unused: { ghost: -8272 },
};

/** The narrow bars of a utility window, or of an area that asks for them. */
const SMALL: ElementRow = {
	part: "scroll-bar.small",
	forms: {
		"horizontal-inactive": -8270,
		"horizontal-fits": -8269,
		"horizontal-normal": -8268,
		"horizontal-pressed": -8267,
		"horizontal-thumb": -8250,
		"horizontal-thumbPressed": -8249,
		"vertical-inactive": -8262,
		"vertical-fits": -8261,
		"vertical-normal": -8260,
		"vertical-pressed": -8259,
		"vertical-thumb": -8252,
		"vertical-thumbPressed": -8251,
	},
	unused: { "vertical-ghost": -8254, "horizontal-ghost": -8253 },
};

/** Both sizes of bar with a pair of arrows at each end. */
const DOUBLE: ElementRow = {
	part: "scroll-bar.double",
	forms: {
		"horizontal-inactive": -8284,
		"horizontal-fits": -8283,
		"horizontal-normal": -8282,
		"horizontal-pressed": -8281,
		"vertical-inactive": -8276,
		"vertical-fits": -8275,
		"vertical-normal": -8274,
		"vertical-pressed": -8273,
		"small-horizontal-inactive": -8266,
		"small-horizontal-fits": -8265,
		"small-horizontal-normal": -8264,
		"small-horizontal-pressed": -8263,
		"small-vertical-inactive": -8258,
		"small-vertical-fits": -8257,
		"small-vertical-normal": -8256,
		"small-vertical-pressed": -8255,
	},
	unused: {},
};

/** The scroll bars a scheme can draw, in the order of the report. */
export const SCROLL_BAR_ROWS: readonly ElementRow[] = [
	HORIZONTAL,
	VERTICAL,
	SMALL,
	DOUBLE,
];

interface Bar {
	row: ElementRow;
	orientation: "horizontal" | "vertical";
	axis: "x" | "y";
	/** The bar's own class. */
	selector: string;
	/** The size that runs along the bar. */
	along: "width" | "height";
}

const BARS: readonly Bar[] = [
	{
		row: HORIZONTAL,
		orientation: "horizontal",
		axis: "x",
		selector: ".classicyScrollBarHorizontal",
		along: "width",
	},
	{
		row: VERTICAL,
		orientation: "vertical",
		axis: "y",
		selector: ".classicyScrollBarVertical",
		along: "height",
	},
];

/** Which bars some rules are for: what stands before and after a bar's class. */
interface Place {
	within: string;
	outside: string;
}

const SMALL_AREA = ".classicyScrollAreaSmall";
const UTILITY = ".classicyWindowUtility";
const IN_SMALL: Place = { within: `${SMALL_AREA} `, outside: "" };
const OUTSIDE_SMALL: Place = {
	within: "",
	outside: `:not(${SMALL_AREA} *)`,
};
// Under a package without small bars the core narrows a utility window's bars,
// where this art would be cut.
const OUTSIDE_UTILITY: Place = { within: "", outside: `:not(${UTILITY} *)` };

/** The scope while each end of a bar has a pair of arrows: a root's class. */
const pairScope = (scope: string) => `${scope}.classicyDesktopDoubleArrows`;

const TRACK = '[data-classicy-part="scroll-track"]';
const THUMB = '[data-classicy-part="scroll-thumb"]';
/** The arrows' selectors, in their order along the bar. */
const ARROWS = {
	start: '[data-classicy-part="scroll-arrow-start"]',
	endTwin: '[data-classicy-part="scroll-arrow-end-twin"]',
	startTwin: '[data-classicy-part="scroll-arrow-start-twin"]',
	end: '[data-classicy-part="scroll-arrow-end"]',
} as const;
type ArrowName = keyof typeof ARROWS;
const ARROW_NAMES = Object.keys(ARROWS) as ArrowName[];
const TWINS = [ARROWS.endTwin, ARROWS.startTwin];
/** An arrow's name in the art's. */
const ART_NAMES: Record<ArrowName, string> = {
	start: "start",
	endTwin: "end-twin",
	startTwin: "start-twin",
	end: "end",
};

type StateName =
	| "normal"
	| "pressedUp"
	| "pressedDown"
	| "thumbPressed"
	| "fits"
	| "inactive";

/**
 * A bar's strip, its ends as long as the core's arrows: squares of the bar's
 * thickness. The ends of a short art are shorter, and the middle's tiles go on
 * in the rest of the square. Where those tiles are not all alike, the end
 * arrow's one picture fits every second length, and the check counts it.
 */
function barStrip(image: Image, axis: "x" | "y"): Strip {
	const strip = stripFromArt(image, axis);
	const thickness = axis === "x" ? image.height : image.width;
	return stripFromArt(
		drawStrip(strip, 2 * thickness + strip.fill.period),
		axis,
	);
}

/** A bar in one state. One with nothing to scroll, or inactive, has no thumb. */
interface Look {
	strip: Strip;
	thumb: Image | null;
}

/** The strips of a bar by form, each cut alike but for a borrowed one. */
type Strips = Record<"normal" | "pressed" | "fits" | "inactive", Strip>;

/** What a scheme draws one bar with. */
interface BarArt {
	bar: Bar;
	place: Place;
	strips: Strips;
	thumbs: { normal: Image; pressed: Image };
	/** Why the bar is `approximate`, where a form is borrowed. */
	borrowed?: string;
}

function looksOf({ strips, thumbs }: BarArt): Record<StateName, Look> {
	const { normal, pressed, fits, inactive } = strips;
	const own = arrowsOf(normal);
	const held = arrowsOf(pressed);
	const withPressed = (arrows: Partial<Arrows>) => ({
		strip: withArrows(normal, { ...own, ...arrows }),
		thumb: thumbs.normal,
	});
	return {
		normal: { strip: normal, thumb: thumbs.normal },
		// The core presses the two arrows of one direction together.
		pressedUp: withPressed({ start: held.start, startTwin: held.startTwin }),
		pressedDown: withPressed({ endTwin: held.endTwin, end: held.end }),
		thumbPressed: { strip: normal, thumb: thumbs.pressed },
		fits: { strip: fits, thumb: null },
		inactive: { strip: inactive, thumb: null },
	};
}

/**
 * Scriptoscope's drawings that a bar is compared with. It draws a thumb at a
 * place of its own, which is looked for: the core places the page's.
 */
const COMPOSITIONS: readonly (readonly [
	StateName,
	Parameters<typeof composeScrollbar>[1],
])[] = [
	["fits", { state: "disabled" }],
	["inactive", { state: "inactive" }],
	["normal", { state: "normal", value: 0 }],
	["normal", { state: "normal", value: 0.5 }],
	["normal", { state: "normal", value: 1 }],
	["pressedUp", { state: "pressed", pressedPart: "up", value: 0.5 }],
	["pressedDown", { state: "pressed", pressedPart: "down", value: 0.5 }],
	["thumbPressed", { state: "pressed", pressedPart: "thumb", value: 0.5 }],
];
const CHECK_LENGTHS = [120, 201] as const;

/** `null` where Scriptoscope has no drawing for one of the compositions. */
async function checkBar(
	{ owned }: SchemeSource,
	{ orientation, axis }: Bar,
	looks: Record<StateName, Look>,
): Promise<Check[] | null> {
	const checks: Check[] = [];
	for (const length of CHECK_LENGTHS)
		for (const [state, options] of COMPOSITIONS) {
			const composed = await tryCompose(async () => {
				const drawn = await composeScrollbar(owned, {
					orientation,
					length,
					...options,
				});
				if (!drawn) throw new Error("Scriptoscope draws no such bar");
				return drawn;
			});
			if (!composed) return null;
			const { strip, thumb } = looks[state];
			const { differingPixels } = placeSprite(
				drawStrip(strip, length),
				thumb ?? createImage(0, 0),
				composed,
				axis,
			);
			checks.push({
				status: differingPixels === 0 ? "exact" : "approximate",
				differingPixels,
				checkedSizes: [`${composed.width}x${composed.height}`],
			});
		}
	return checks;
}

/**
 * A bar as the page draws it, its thumb at the track's start. While the arrow
 * at the end is held it is at the track's end, where that arrow leaves it.
 */
function drawBar(
	state: StateName,
	{ strip, thumb }: Look,
	axis: "x" | "y",
	width: number,
	height: number,
): Image | null {
	const [length, thickness] = axis === "x" ? [width, height] : [height, width];
	const sizeOf = (image: Image) =>
		axis === "x" ? [image.width, image.height] : [image.height, image.width];
	const [lead, ownThickness] = sizeOf(strip.lead);
	const [trail] = sizeOf(strip.trail);
	const thumbLength = thumb ? sizeOf(thumb)[0] : 0;
	const least = lead + trail + thumbLength;
	if (thickness !== ownThickness || length < least) return null;
	const drawn = drawStrip(strip, length);
	// The core moves the thumb between the two arrows.
	const at = state === "pressedDown" ? length - trail - thumbLength : lead;
	if (thumb)
		layOver(drawn, thumb, axis === "x" ? at : 0, axis === "x" ? 0 : at);
	return drawn;
}

const PIXELATED = "image-rendering: pixelated";

/** What writes the rules of one bar: `state` is a class of the bar's. */
function barWriter(scope: string, { bar, place }: BarArt) {
	const { within, outside } = place;
	const selectorOf = (part: string, state = "") =>
		`${within}${state && `.classicyScrollBar.${state}`}${bar.selector}${outside} ${part}`;
	return {
		write: (part: string, declarations: string[], state?: string) =>
			rule(scope, selectorOf(part, state), declarations),
		writeAll: (parts: readonly string[], declarations: string[], state = "") =>
			rule(
				scope,
				parts.map((part) => selectorOf(part, state)).join(", "),
				declarations,
			),
	};
}

const spriteOf = (image: Image, art: ArtStore, name: string) => [
	...spriteDeclarations(image, art, name, { size: false }),
	PIXELATED,
];

/**
 * The rules of a bar's arrows and track. `sized` gives each arrow the length of
 * its picture; without it the core's own, the bar's thickness, stays.
 */
function stripRules(
	drawn: BarArt,
	scope: string,
	art: ArtStore,
	name: string,
	sized: boolean,
): string {
	const { strips, bar } = drawn;
	const { axis, along } = bar;
	const { write, writeAll } = barWriter(scope, drawn);
	const own = arrowsOf(strips.normal);
	const pressed = arrowsOf(strips.pressed);
	const rules: string[] = [];
	const writeTrack = ({ fill }: Strip, piece: string, state?: string) =>
		rules.push(
			write(
				TRACK,
				[
					`background: ${fillLayer(fill, art.add(`${name}-${piece}`, fill.image), axis)}`,
					"background-origin: border-box",
					PIXELATED,
				],
				state,
			),
		);
	const lengthOf = (image: Image) =>
		sized ? [`${along}: ${lengthAlong(image, axis)}px`] : [];

	for (const arrow of ARROW_NAMES) {
		const [image, held] = [own[arrow], pressed[arrow]];
		if (!image) continue;
		const piece = `${name}-${ART_NAMES[arrow]}`;
		rules.push(
			write(ARROWS[arrow], [
				// Platinum puts both arrows at the end of the bar.
				...(arrow === "start" ? ["order: 10"] : []),
				...spriteOf(image, art, piece),
				...lengthOf(image),
			]),
		);
		if (held)
			rules.push(
				write(
					`${ARROWS[arrow]}.pressed`,
					spriteOf(held, art, `${piece}-pressed`),
				),
			);
	}
	writeTrack(strips.normal, "track");
	// After the pressed arrows, and the inactive bar last: a bar can be both.
	for (const state of ["fits", "inactive"] as const) {
		const arrows = arrowsOf(strips[state]);
		for (const arrow of ARROW_NAMES) {
			const [image, normal] = [arrows[arrow], own[arrow]];
			if (!image || !normal) continue;
			const sameLength = lengthAlong(image, axis) === lengthAlong(normal, axis);
			rules.push(
				write(
					ARROWS[arrow],
					[
						...spriteOf(image, art, `${name}-${state}-${ART_NAMES[arrow]}`),
						...(sameLength ? [] : lengthOf(image)),
					],
					state,
				),
			);
		}
		if (own.endTwin && !arrows.endTwin)
			rules.push(writeAll(TWINS, ["display: none"], state));
		writeTrack(strips[state], `${state}-track`, state);
	}
	return rules.join("");
}

/** The rules of a bar with one arrow at each end. */
function barRules(
	drawn: BarArt,
	scope: string,
	art: ArtStore,
	name: string,
): Converted["rules"] {
	const { bar, thumbs } = drawn;
	const { axis, along } = bar;
	const { write, writeAll } = barWriter(scope, drawn);
	const length = lengthAlong(thumbs.normal, axis);
	return {
		reset: writeAll([ARROWS.start, TRACK, ARROWS.end, THUMB], [...KEEP_BOX]),
		scheme: [
			stripRules(drawn, scope, art, name, false),
			// The core keeps the thumb between these lengths: equal ones fix it.
			write(THUMB, [
				...spriteOf(thumbs.normal, art, `${name}-thumb`),
				`min-${along}: ${length}px`,
				`max-${along}: ${length}px`,
			]),
			write(
				`${THUMB}.dragging`,
				spriteOf(thumbs.pressed, art, `${name}-thumb-pressed`),
			),
			write(THUMB, ["visibility: hidden"], "inactive"),
		].join(""),
	};
}

function reportOf(
	part: string,
	checks: Check[] | null,
	borrowed: string | undefined,
): PartReport {
	if (borrowed !== undefined)
		return {
			...partReport(part, checks ?? []),
			status: "approximate",
			reason: borrowed,
		};
	return checks
		? partReport(part, checks)
		: { part, status: "unchecked", reason: UNCHECKED_REASON };
}

const NO_ART = "the scheme has no art for it";

const notConverted = (part: string, reason: string): Converted => ({
	rules: { reset: "", scheme: "" },
	reports: [{ part, status: "not-converted", reason }],
	models: [],
	measurements: {},
});

/** A bar's art; `null` where the scheme has no strip or no thumb for it. */
function readBar(
	bar: Bar,
	place: Place,
	forms: Record<string, Form | null>,
): BarArt | null {
	const { normal, thumb } = forms;
	// A track without a thumb would leave Platinum's on the scheme's bar.
	if (!normal || !thumb) return null;
	const reasons: string[] = [];
	/** The art of a form, or of the nearest one the scheme has. */
	const artOf = (wanted: string, nearest: string): Image => {
		const { form, borrowed } = pickForm(forms, wanted, nearest);
		if (borrowed) reasons.push(BORROWED_REASON(wanted, nearest));
		return (form ?? normal).image;
	};
	const stripOf = (image: Image) => barStrip(image, bar.axis);
	const pressed = artOf("pressed", "normal");
	const thumbPressed = artOf("thumbPressed", "thumb");
	return {
		bar,
		place,
		strips: {
			normal: stripOf(normal.image),
			pressed: stripOf(pressed),
			fits: stripOf(artOf("fits", "normal")),
			inactive: stripOf(artOf("inactive", "normal")),
		},
		thumbs: { normal: thumb.image, pressed: thumbPressed },
		borrowed: reasons[0],
	};
}

/** A model that draws each bar's states, named after its prefix. */
function modelOf(
	part: string,
	bars: readonly (readonly [prefix: string, drawn: BarArt])[],
): PartModel {
	const states = new Map(
		bars.flatMap(([prefix, drawn]) =>
			Object.entries(looksOf(drawn)).map(([state, look]) => [
				`${prefix}${state}`,
				{ state: state as StateName, look, axis: drawn.bar.axis },
			]),
		),
	);
	return {
		part,
		states: [...states.keys()],
		draw(name, width, height) {
			const found = states.get(name);
			return (
				(found &&
					drawBar(found.state, found.look, found.axis, width, height)) ??
				null
			);
		},
	};
}

const thicknessOf = ({ bar, strips }: BarArt) =>
	lengthAlong(strips.normal.lead, bar.axis === "x" ? "y" : "x");

async function convertBar(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
	drawn: BarArt,
): Promise<Converted> {
	const { part } = drawn.bar.row;
	const checks = await checkBar(source, drawn.bar, looksOf(drawn));
	return {
		rules: barRules(drawn, scope, art, part.replace(".", "-")),
		reports: [reportOf(part, checks, drawn.borrowed)],
		models: [modelOf(part, [["", drawn]])],
		measurements: { window: { scrollbarSize: thicknessOf(drawn) } },
	};
}

/** The forms of a row whose names start with a prefix, without it. */
const formsNamed = (forms: Record<string, Form | null>, prefix: string) =>
	Object.fromEntries(
		Object.entries(forms)
			.filter(([name]) => name.startsWith(prefix))
			.map(([name, form]) => [name.slice(prefix.length), form]),
	);

/** Scriptoscope draws neither the small bars nor the pairs. */
const unchecked = (part: string): PartReport => ({
	part,
	status: "unchecked",
	reason: UNCHECKED_REASON,
});

/**
 * The small bars. The core draws both small or neither. An arrow glyph of
 * Platinum's, on a host's own overflow box, is drawn in quarters of the bar.
 */
function convertSmall(scope: string, art: ArtStore, bars: BarArt[]): Converted {
	const name = SMALL.part.replace(".", "-");
	const rules = bars.map((drawn) =>
		barRules(drawn, scope, art, `${name}-${drawn.bar.orientation}`),
	);
	return {
		rules: mergeRules([
			{
				reset: "",
				scheme: rule(scope, `.classicyWindowSmallScrollBars, ${SMALL_AREA}`, [
					`--window-scrollbar-size: ${thicknessOf(bars[0])}px`,
					"--window-scrollbar-arrow-size: calc(var(--window-scrollbar-size) / 4)",
				]),
			},
			...rules,
		]),
		reports: [unchecked(SMALL.part)],
		models: [
			modelOf(
				SMALL.part,
				bars.map((drawn) => [`${drawn.bar.orientation}-`, drawn]),
			),
		],
		measurements: {},
	};
}

/** A strip's single arrows, both of them at each end. */
function twice(strip: Strip): Strip {
	const { start, end } = arrowsOf(strip);
	return withArrows(strip, { start, endTwin: end, startTwin: start, end });
}

/**
 * The bar with a pair of arrows at each end: from its double-headed forms, or
 * with its single arrows twice. An inactive bar without a double-headed form
 * keeps the single strip: such a strip is often one empty bar, whose ends must
 * not show in the middle of it.
 */
function pairOf(drawn: BarArt, forms: Record<string, Form | null>): BarArt {
	const { normal, pressed, fits, inactive } = forms;
	const { strips, bar } = drawn;
	const cut = (form: Form) => stripFromArt(form.image, bar.axis, 2);
	return {
		...drawn,
		strips: normal
			? {
					normal: cut(normal),
					pressed: cut(pressed ?? normal),
					fits: cut(fits ?? normal),
					inactive: inactive ? cut(inactive) : strips.inactive,
				}
			: {
					normal: twice(strips.normal),
					pressed: twice(strips.pressed),
					fits: twice(strips.fits),
					inactive: strips.inactive,
				},
	};
}

/**
 * The pairs of arrows of the bars the scheme draws, the small ones too. The
 * forms of a bar that stays Platinum's are reported as unused.
 */
function convertDouble(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
	normal: BarArt[],
	small: BarArt[],
	place: Place,
): Converted {
	const forms = formsOf(source, DOUBLE);
	const pairs = [...normal, ...small].map((drawn) => {
		const prefix = `${drawn.place === IN_SMALL ? "small-" : ""}${drawn.bar.orientation}-`;
		const own = formsNamed(forms, prefix);
		return { prefix, drawn: pairOf(drawn, own), sized: own.normal !== null };
	});
	const root = pairScope(scope);
	const hide = (bars: string) =>
		rule(root, TWINS.map((twin) => `${bars} ${twin}`).join(", "), [
			"display: none",
		]);
	// Platinum draws no pairs: a bar that stays its own keeps one arrow of each.
	const hidden = BARS.filter(
		(bar) => !normal.some((drawn) => drawn.bar === bar),
	).map(({ selector }) => hide(`${selector}${place.outside}`));
	if (small.length === 0) hidden.push(hide(UTILITY));
	return {
		rules: mergeRules([
			...pairs.map(({ prefix, drawn, sized }) => ({
				reset: barWriter(root, drawn).writeAll(TWINS, [...KEEP_BOX]),
				scheme: stripRules(
					drawn,
					root,
					art,
					`${DOUBLE.part.replace(".", "-")}-${prefix.slice(0, -1)}`,
					sized,
				),
			})),
			{ reset: "", scheme: hidden.join("") },
		]),
		reports: [
			unchecked(DOUBLE.part),
			...unusedReports(source, {
				part: DOUBLE.part,
				forms: {},
				unused: Object.fromEntries(
					Object.entries(DOUBLE.forms).filter(
						([name]) => !pairs.some(({ prefix }) => name.startsWith(prefix)),
					),
				),
			}),
		],
		models: [
			modelOf(
				DOUBLE.part,
				pairs.map(({ prefix, drawn }) => [prefix, drawn]),
			),
		],
		measurements: {},
	};
}

/**
 * The scheme's scroll bars, with one arrow or a pair at each end and a thumb of
 * a fixed length, and its small ones. One that fails does not stop the others.
 * The forms Classicy does not draw, the outlines of a dragged thumb, are
 * reported as unused.
 */
export const convertScrollBars: ConvertPart = async (source, scope, art) => {
	// First: which bars the normal ones leave alone depends on it. The pictures
	// go to a store of their own until a normal bar is converted.
	const small: BarArt[] = [];
	let smallPart = await guarded([SMALL.part], () => {
		const forms = formsOf(source, SMALL);
		const bars = BARS.map((bar) =>
			readBar(bar, IN_SMALL, formsNamed(forms, `${bar.orientation}-`)),
		).filter((drawn) => drawn !== null);
		if (bars.length < BARS.length) return notConverted(SMALL.part, NO_ART);
		const converted = convertSmall(scope, new ArtStore(), bars);
		small.push(...bars);
		return converted;
	});

	const place = small.length > 0 ? OUTSIDE_SMALL : OUTSIDE_UTILITY;
	const normal: BarArt[] = [];
	const bars: Converted[] = [];
	for (const bar of BARS) {
		const { part } = bar.row;
		bars.push(
			await guarded([part], async () => {
				const drawn = readBar(bar, place, formsOf(source, bar.row));
				if (!drawn) return notConverted(part, NO_ART);
				const converted = await convertBar(source, scope, art, drawn);
				normal.push(drawn);
				return converted;
			}),
		);
	}

	let doublePart: Converted;
	if (normal.length === 0) {
		// Platinum's bars beside the scheme's small ones would be a mix.
		const reason = "the scheme's normal bars are not converted";
		if (small.length > 0) smallPart = notConverted(SMALL.part, reason);
		doublePart = notConverted(DOUBLE.part, reason);
	} else {
		if (small.length > 0) smallPart = convertSmall(scope, art, small);
		doublePart = await guarded([DOUBLE.part], () =>
			convertDouble(source, scope, art, normal, small, place),
		);
	}

	const converted = [...bars, smallPart, doublePart];
	return {
		rules: mergeRules(converted.map(({ rules }) => rules)),
		reports: converted.flatMap(({ reports }, i) => [
			...reports,
			...unusedReports(source, SCROLL_BAR_ROWS[i]),
		]),
		models: converted.flatMap(({ models }) => models),
		// The core draws both bars with one thickness.
		measurements:
			converted.find(({ measurements }) => measurements.window)?.measurements ??
			{},
		...(normal.length > 0 && {
			layout: {
				scrollBar: {
					small: small.length > 0,
					arrows:
						doublePart.models.length > 0 ? ["single", "double"] : ["single"],
				},
			},
		}),
	};
};
