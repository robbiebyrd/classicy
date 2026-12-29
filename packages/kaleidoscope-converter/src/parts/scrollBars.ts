import { composeScrollbar } from "@khawkins98/scriptoscope";
import { type Check, tryCompose, UNCHECKED_REASON } from "../check.ts";
import {
	BORROWED_REASON,
	KEEP_BOX,
	pickForm,
	rule,
	spriteDeclarations,
} from "../emit/controlCss.ts";
import { type ArtStore, mergeRules } from "../emit/sheet.ts";
import { fillLayer, layOver } from "../models/fills.ts";
import {
	drawStrip,
	placeSprite,
	type Strip,
	stripFromArt,
} from "../models/strip.ts";
import {
	type Converted,
	type ConvertPart,
	type ElementRow,
	formsOf,
	guarded,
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
	unused: {
		ghost: -8271,
		doubleInactive: -8284,
		doubleFits: -8283,
		double: -8282,
		doublePressed: -8281,
	},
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
	unused: {
		ghost: -8272,
		doubleInactive: -8276,
		doubleFits: -8275,
		double: -8274,
		doublePressed: -8273,
	},
};

/** The bars of a utility window: the core draws them narrow, with no art. */
const SMALL: ElementRow = {
	part: "scroll-bar.small",
	forms: {},
	unused: Object.fromEntries(
		Array.from({ length: 22 }, (_, i) => [`small${8270 - i}`, i - 8270]),
	),
};

/** The scroll bars a scheme can draw, in the order of the report. */
export const SCROLL_BAR_ROWS: readonly ElementRow[] = [
	HORIZONTAL,
	VERTICAL,
	SMALL,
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

// The core narrows a utility window's bars, where this art would be cut.
const OUTSIDE_UTILITY = ":not(.classicyWindowUtility *)";

const START = '[data-classicy-part="scroll-arrow-start"]';
const TRACK = '[data-classicy-part="scroll-track"]';
const END = '[data-classicy-part="scroll-arrow-end"]';
const THUMB = '[data-classicy-part="scroll-thumb"]';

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

function barRules(
	{ row, axis, selector, along }: Bar,
	looks: Record<StateName, Look>,
	thumbs: { normal: Image; pressed: Image },
	scope: string,
	art: ArtStore,
): Converted["rules"] {
	const name = row.part.replace(".", "-");
	const bar = `${selector}${OUTSIDE_UTILITY}`;
	const barIn = (state: string) => `.classicyScrollBar.${state}${bar}`;
	const sprite = (image: Image, piece: string) => [
		...spriteDeclarations(image, art, `${name}-${piece}`, { size: false }),
		PIXELATED,
	];
	const track = ({ fill }: Strip, piece: string) => [
		`background: ${fillLayer(fill, art.add(`${name}-${piece}`, fill.image), axis)}`,
		"background-origin: border-box",
		PIXELATED,
	];
	const write = (element: string, declarations: string[]) =>
		rule(scope, element, declarations);

	const { strip } = looks.normal;
	const length = axis === "x" ? thumbs.normal.width : thumbs.normal.height;
	const scheme = [
		// Platinum puts both arrows at the end of the bar.
		write(`${bar} ${START}`, ["order: 10", ...sprite(strip.lead, "start")]),
		write(
			`${bar} ${START}.pressed`,
			sprite(looks.pressedUp.strip.lead, "start-pressed"),
		),
		write(`${bar} ${TRACK}`, track(strip, "track")),
		write(`${bar} ${END}`, sprite(strip.trail, "end")),
		write(
			`${bar} ${END}.pressed`,
			sprite(looks.pressedDown.strip.trail, "end-pressed"),
		),
		// The core keeps the thumb between these lengths: equal ones fix it.
		write(`${bar} ${THUMB}`, [
			...sprite(thumbs.normal, "thumb"),
			`min-${along}: ${length}px`,
			`max-${along}: ${length}px`,
		]),
		write(`${bar} ${THUMB}.dragging`, sprite(thumbs.pressed, "thumb-pressed")),
	];
	// After the pressed arrows, and the inactive bar last: a bar can be both.
	for (const state of ["fits", "inactive"] as const) {
		const { lead, trail } = looks[state].strip;
		scheme.push(
			write(`${barIn(state)} ${START}`, sprite(lead, `${state}-start`)),
			write(
				`${barIn(state)} ${TRACK}`,
				track(looks[state].strip, `${state}-track`),
			),
			write(`${barIn(state)} ${END}`, sprite(trail, `${state}-end`)),
		);
	}
	scheme.push(write(`${barIn("inactive")} ${THUMB}`, ["visibility: hidden"]));

	return {
		reset: write(
			[START, TRACK, END, THUMB].map((part) => `${bar} ${part}`).join(", "),
			[...KEEP_BOX],
		),
		scheme: scheme.join(""),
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

async function convertBar(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
	bar: Bar,
): Promise<Converted> {
	const { row, axis } = bar;
	const { part } = row;
	const forms = formsOf(source, row);
	const { normal, thumb } = forms;
	// A track without a thumb would leave Platinum's on the scheme's bar.
	if (!normal || !thumb)
		return {
			rules: { reset: "", scheme: "" },
			reports: [
				{
					part,
					status: "not-converted",
					reason: "the scheme has no art for it",
				},
			],
			models: [],
			measurements: {},
		};

	const reasons: string[] = [];
	/** The art of a form, or of the nearest one the scheme has. */
	const artOf = (wanted: string, nearest: string): Image => {
		const { form, borrowed } = pickForm(forms, wanted, nearest);
		if (borrowed) reasons.push(BORROWED_REASON(wanted, nearest));
		return (form ?? normal).image;
	};
	const strip = barStrip(normal.image, axis);
	const pressed = barStrip(artOf("pressed", "normal"), axis);
	const thumbs = {
		normal: thumb.image,
		pressed: artOf("thumbPressed", "thumb"),
	};
	const looks: Record<StateName, Look> = {
		normal: { strip, thumb: thumbs.normal },
		pressedUp: {
			strip: { ...strip, lead: pressed.lead },
			thumb: thumbs.normal,
		},
		pressedDown: {
			strip: { ...strip, trail: pressed.trail },
			thumb: thumbs.normal,
		},
		thumbPressed: { strip, thumb: thumbs.pressed },
		fits: { strip: barStrip(artOf("fits", "normal"), axis), thumb: null },
		inactive: {
			strip: barStrip(artOf("inactive", "normal"), axis),
			thumb: null,
		},
	};
	const checks = await checkBar(source, bar, looks);
	return {
		rules: barRules(bar, looks, thumbs, scope, art),
		reports: [reportOf(part, checks, reasons[0])],
		models: [
			{
				part,
				states: Object.keys(looks),
				draw: (state, width, height) =>
					Object.hasOwn(looks, state)
						? drawBar(
								state as StateName,
								looks[state as StateName],
								axis,
								width,
								height,
							)
						: null,
			},
		],
		measurements: {
			window: {
				scrollbarSize: axis === "x" ? strip.lead.height : strip.lead.width,
			},
		},
	};
}

/**
 * The scheme's scroll bars, with one arrow at each end and a thumb of a fixed
 * length. One that fails does not stop the other. The forms Classicy does not
 * draw (arrows in pairs, the small bars, the outline of a dragged thumb) are
 * reported as unused.
 */
export const convertScrollBars: ConvertPart = async (source, scope, art) => {
	const converted: Converted[] = [];
	for (const bar of BARS)
		converted.push(
			await guarded([bar.row.part], () => convertBar(source, scope, art, bar)),
		);
	return {
		rules: mergeRules(converted.map(({ rules }) => rules)),
		reports: [
			...BARS.flatMap(({ row }, i) => [
				...converted[i].reports,
				...unusedReports(source, row),
			]),
			...unusedReports(source, SMALL),
		],
		models: converted.flatMap(({ models }) => models),
		// The core draws both bars with one thickness.
		measurements:
			converted.find(({ measurements }) => measurements.window)?.measurements ??
			{},
	};
};
