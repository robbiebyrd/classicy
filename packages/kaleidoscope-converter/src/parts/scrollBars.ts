import { type ChromeElement, composeScrollbar } from "@khawkins98/scriptoscope";
import { type Check, tryCompose, UNCHECKED_REASON } from "../check.ts";
import {
	BORROWED_REASON,
	KEEP_BOX,
	pickForm,
	rule,
	spriteDeclarations,
} from "../emit/controlCss.ts";
import { type ArtStore, mergeRules } from "../emit/sheet.ts";
import { drawFill, fillLayer, fillOf, layOver } from "../models/fills.ts";
import {
	cutAlong,
	drawStrip,
	joined,
	lengthAlong,
	placeOn,
	type Strip,
} from "../models/strip.ts";
import {
	type Converted,
	type ConvertPart,
	type ElementRow,
	type Form,
	formsOf,
	guarded,
	unusedReports,
} from "../parts.ts";
import {
	createImage,
	differingPixels,
	equalImages,
	type Image,
	paste,
} from "../pixels.ts";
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
	/** The icons that are the arrows of a bar whose art is the track alone. */
	icons: Record<"normal" | "pressed" | "fits", ArrowIcons>;
}

/** The ids of the arrow at the start and of the one at the end. */
type ArrowIcons = readonly [start: number, end: number];

const BARS: readonly Bar[] = [
	{
		row: HORIZONTAL,
		orientation: "horizontal",
		axis: "x",
		selector: ".classicyScrollBarHorizontal",
		along: "width",
		icons: {
			normal: [-10202, -10201],
			pressed: [-10198, -10197],
			fits: [-10206, -10205],
		},
	},
	{
		row: VERTICAL,
		orientation: "vertical",
		axis: "y",
		selector: ".classicyScrollBarVertical",
		along: "height",
		icons: {
			normal: [-10204, -10203],
			pressed: [-10200, -10199],
			fits: [-10208, -10207],
		},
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

const across = (axis: "x" | "y") => (axis === "x" ? "y" : "x");

/** The art of a track: what is at each end, and the line between. */
interface Track {
	start: Image;
	line: Image;
	end: Image;
}

/** What one form of a bar is drawn from, an arrow empty where it has none. */
interface BarArt {
	start: Image;
	track: Track;
	end: Image;
	/** The scheme's pattern under all of them, where they are clear. */
	pattern: Image | null;
}

/**
 * Cuts a track's art as Kaleidoscope does: a half of it at each end of the
 * track, and the first line of the second half for all that is between them.
 */
function trackFrom(art: Image, axis: "x" | "y"): Track {
	const length = lengthAlong(art, axis);
	const middle = length >> 1;
	return {
		start: cutAlong(art, axis, 0, middle),
		line: cutAlong(art, axis, middle, middle + 1),
		end: cutAlong(art, axis, middle, length),
	};
}

const isOpaque = ({ data }: Image): boolean => {
	for (let i = 3; i < data.length; i += 4) if (data[i] === 0) return false;
	return true;
};

/** A bar's art is over this many pixels long, or thick, to hold its arrows. */
const ARROWLESS = 16;

/**
 * Cuts the art of a bar's form. An arrow's cell is a line shorter than the bar
 * is thick. What is between the two cells is the track's; in an art too short
 * to have anything there it is the line after the first cell. An art of the
 * track alone takes its arrows from `icons`, and the bar of an inactive window,
 * without `icons`, has none.
 */
function cutBar(
	art: Image,
	axis: "x" | "y",
	pattern: Image | null,
	icons: readonly [Image | null, Image | null] | null,
): BarArt {
	const ground = isOpaque(art) ? null : pattern;
	const length = lengthAlong(art, axis);
	const thickness = lengthAlong(art, across(axis));
	const cell = thickness - 1;
	const cut = (from: number, to: number) => cutAlong(art, axis, from, to);
	if (!icons || Math.max(length, thickness) <= ARROWLESS) {
		const [start, end] = (icons ?? []).map((icon, i) => {
			// Blank where the scheme has no icon.
			const box = createImage(thickness, thickness);
			if (icon) paste(box, icon, 0, 0);
			return cutAlong(box, axis, i, i + cell);
		});
		return {
			start: start ?? cut(0, 0),
			track: trackFrom(art, axis),
			end: end ?? cut(0, 0),
			pattern: ground,
		};
	}
	const from = Math.min(cell, length - 1);
	return {
		start: cut(0, from),
		track: trackFrom(cut(from, Math.max(from + 1, length - cell)), axis),
		end: cut(Math.max(length - cell, 0), length),
		pattern: ground,
	};
}

/** A cap without the lines next to the fill that look like the fill. */
function trimmed(cap: Image, line: Image, axis: "x" | "y", fillFirst: boolean) {
	let [from, to] = [0, lengthAlong(cap, axis)];
	const isLine = (at: number) =>
		equalImages(cutAlong(cap, axis, at, at + 1), line);
	if (fillFirst) while (from < to && isLine(from)) from++;
	else while (from < to && isLine(to - 1)) to--;
	return cutAlong(cap, axis, from, to);
}

type BarStrip = Strip & Required<Pick<Strip, "caps">>;

/**
 * A bar's strip, its ends as long as the core's arrows: squares of the bar's
 * thickness. An arrow's cell is shorter, and the track goes on in the rest.
 */
function barStrip({ start, track, end }: BarArt, axis: "x" | "y"): BarStrip {
	const { line } = track;
	const thickness = lengthAlong(line, across(axis));
	const fill = fillOf(line, "tile", axis);
	const filler = (image: Image) =>
		drawFill(
			fill,
			Math.max(0, thickness - lengthAlong(image, axis)),
			thickness,
			axis,
		);
	const first = joined(start, track.start, axis);
	const last = joined(track.end, end, axis);
	const lead = joined(first, filler(first), axis);
	const trail = joined(filler(last), last, axis);
	const inner = lengthAlong(trail, axis) - thickness;
	return {
		lead: cutAlong(lead, axis, 0, thickness),
		trail: cutAlong(trail, axis, inner, inner + thickness),
		fill,
		axis,
		caps: {
			lead: trimmed(
				cutAlong(lead, axis, thickness, lengthAlong(lead, axis)),
				line,
				axis,
				false,
			),
			trail: trimmed(cutAlong(trail, axis, 0, inner), line, axis, true),
		},
	};
}

/** A bar in one state. One with nothing to scroll, or inactive, has no thumb. */
interface Look {
	strip: BarStrip;
	pattern: Image | null;
	thumb: Image | null;
	/** What the track has just before the thumb, and just after it. */
	beside: { before: Image; after: Image };
}

/**
 * The thumb parts the track in two, and each part has a track's two ends. The
 * thumb covers the line of each part that is next to it.
 */
function besideThumb({ start, line, end }: Track, axis: "x" | "y") {
	const before = cutAlong(end, axis, 0, lengthAlong(end, axis) - 1);
	const after = cutAlong(start, axis, 1, lengthAlong(start, axis));
	return {
		before: trimmed(before, line, axis, true),
		after: trimmed(after, line, axis, false),
	};
}

/** A bar without its thumb: the pattern from the bar's own corner, the strip. */
function drawEmpty({ strip, pattern }: Look, length: number): Image {
	const drawn = drawStrip(strip, length);
	if (!pattern) return drawn;
	const { width, height } = drawn;
	const ground = createImage(width, height);
	for (let y = 0; y < height; y += pattern.height)
		for (let x = 0; x < width; x += pattern.width) paste(ground, pattern, x, y);
	layOver(ground, drawn, 0, 0);
	return ground;
}

/**
 * Lays the thumb on a bar that `drawEmpty` drew, with the ends of the track
 * beside it. Those go under the arrows where the track is too short for them.
 */
function drawThumb(empty: Image, { strip, thumb, beside }: Look, at: number) {
	const drawn = createImage(empty.width, empty.height);
	paste(drawn, empty, 0, 0);
	if (!thumb) return drawn;
	const { axis } = strip;
	const arrow = lengthAlong(strip.lead, axis);
	const track = cutAlong(empty, axis, arrow, lengthAlong(empty, axis) - arrow);
	const lay = (to: Image, image: Image, place: number) =>
		layOver(to, image, ...placeOn(axis, place));
	lay(track, beside.before, at - arrow - lengthAlong(beside.before, axis));
	lay(track, beside.after, at - arrow + lengthAlong(thumb, axis));
	paste(drawn, track, ...placeOn(axis, arrow));
	lay(drawn, thumb, at);
	return drawn;
}

/** A picture without its pixels under the thumb's clear ones. */
function withoutHoles(drawn: Image, thumb: Image, x: number, y: number): Image {
	const cut = createImage(drawn.width, drawn.height);
	cut.data.set(drawn.data);
	for (let i = 0; i < thumb.data.length / 4; i++) {
		if (thumb.data[i * 4 + 3] !== 0) continue;
		const column = x + (i % thumb.width);
		if (column >= drawn.width) continue;
		const row = y + Math.floor(i / thumb.width);
		const at = (row * drawn.width + column) * 4;
		cut.data.fill(0, at, at + 4);
	}
	return cut;
}

/**
 * Compares a bar with Scriptoscope's, its thumb at the place that leaves the
 * fewest different pixels. `inHoles` says that all of them are where the thumb
 * is clear.
 */
function compareLook(
	look: Look,
	composed: Image,
): { different: number; inHoles: boolean } {
	const { strip, thumb } = look;
	const { axis } = strip;
	const length = lengthAlong(composed, axis);
	const empty = drawEmpty(look, length);
	if (!thumb)
		return { different: differingPixels(empty, composed), inHoles: false };
	let best = { different: Number.POSITIVE_INFINITY, at: 0, drawn: empty };
	const room = Math.max(0, length - lengthAlong(thumb, axis));
	for (let at = 0; at <= room && best.different > 0; at++) {
		const drawn = drawThumb(empty, look, at);
		const different = differingPixels(drawn, composed);
		if (different < best.different) best = { different, at, drawn };
	}
	const cut = (image: Image) =>
		withoutHoles(image, thumb, ...placeOn(axis, best.at));
	return {
		different: best.different,
		inHoles: differingPixels(cut(best.drawn), cut(composed)) === 0,
	};
}

/** Scriptoscope paints no track under the thumb, so its clear pixels stay clear. */
const HOLES_REASON =
	"the track shows through the clear pixels of the thumb, where Scriptoscope draws nothing";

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
	{ orientation }: Bar,
	looks: Record<StateName, Look>,
): Promise<Check[] | null> {
	const checks: Check[] = [];
	let onlyInHoles = true;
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
			const { different, inHoles } = compareLook(looks[state], composed);
			if (different > 0) onlyInHoles &&= inHoles;
			checks.push({
				status: different === 0 ? "exact" : "approximate",
				differingPixels: different,
				checkedSizes: [`${composed.width}x${composed.height}`],
			});
		}
	if (!onlyInHoles) return checks;
	return checks.map((check) =>
		check.status === "exact" ? check : { ...check, reason: HOLES_REASON },
	);
}

/**
 * A bar as the page draws it, its thumb at the track's start. While the arrow
 * at the end is held it is at the track's end, where that arrow leaves it.
 */
function drawBar(
	state: StateName,
	look: Look,
	axis: "x" | "y",
	width: number,
	height: number,
): Image | null {
	const { strip, thumb } = look;
	const [length, thickness] = axis === "x" ? [width, height] : [height, width];
	const sizeOf = (image: Image) =>
		axis === "x" ? [image.width, image.height] : [image.height, image.width];
	const [lead, ownThickness] = sizeOf(strip.lead);
	const [trail] = sizeOf(strip.trail);
	const thumbLength = thumb ? sizeOf(thumb)[0] : 0;
	const least = lead + trail + thumbLength;
	if (thickness !== ownThickness || length < least) return null;
	// The core moves the thumb between the two arrows.
	const at = state === "pressedDown" ? length - trail - thumbLength : lead;
	return drawThumb(drawEmpty(look, length), look, at);
}

const PIXELATED = "image-rendering: pixelated";

const isEmpty = ({ data }: Image) => data.length === 0;

/** Where the track's ends beside the thumb are, from the thumb's box. */
const BESIDE_PLACES = {
	x: { before: ["right: 100%"], after: ["left: 100%"] },
	y: { before: ["bottom: 100%"], after: ["top: 100%"] },
} as const;
const ACROSS_THUMB = {
	x: ["top: 0", "height: 100%"],
	y: ["left: 0", "width: 100%"],
} as const;

const samePattern = ({ pattern: a }: Look, { pattern: b }: Look) =>
	a && b ? equalImages(a, b) : a === b;
const sameTrack = (a: BarStrip, b: BarStrip) =>
	equalImages(a.fill.image, b.fill.image) &&
	equalImages(a.caps.lead, b.caps.lead) &&
	equalImages(a.caps.trail, b.caps.trail);

/** The layers of a track's `background`: its caps, and the fill between. */
function trackLayers(
	{ fill, axis, caps }: BarStrip,
	art: ArtStore,
	name: string,
): string {
	const [lead, trail] = [caps.lead, caps.trail].map((cap) =>
		lengthAlong(cap, axis),
	);
	const layers: string[] = [];
	if (lead > 0)
		layers.push(`${art.add(`${name}-lead`, caps.lead)} 0 0 no-repeat`);
	if (trail > 0) {
		const place = axis === "x" ? "100% 0" : "0 100%";
		layers.push(`${art.add(`${name}-trail`, caps.trail)} ${place} no-repeat`);
	}
	const url = art.add(name, fill.image);
	layers.push(
		lead + trail > 0
			? fillLayer(fill, url, axis, {
					start: lead > 0 ? `${lead}px` : "0",
					end: `calc(100% - ${trail}px)`,
					length: `calc(100% - ${lead + trail}px)`,
					across: "0",
				})
			: fillLayer(fill, url, axis),
	);
	return layers.join(", ");
}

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
	const track = (strip: BarStrip, piece: string) => [
		`background: ${trackLayers(strip, art, `${name}-${piece}`)}`,
		"background-origin: border-box",
		PIXELATED,
	];
	const write = (element: string, declarations: string[]) =>
		rule(scope, element, declarations);

	const { strip, pattern, beside } = looks.normal;
	/** The pattern of a state, which the bar at rest may have and it not. */
	const ground = (look: Look, piece: string) => {
		if (look.pattern)
			return [
				`background: ${art.add(`${name}-${piece}`, look.pattern)}`,
				PIXELATED,
			];
		return pattern ? ["background: none"] : [];
	};
	/** A rule, unless it says nothing. */
	const writeSome = (element: string, declarations: string[]) =>
		declarations.length > 0 ? [write(element, declarations)] : [];
	// Any held part of the bar presses its whole track, and the line of the track
	// that is in the box of an arrow which is not held.
	const { strip: held, beside: besideHeld } = looks.thumbPressed;
	const heldBar = `${bar}:has(.pressed, .dragging)`;
	const whileHeld = (element: string, declarations: string[]) =>
		write(`${heldBar} ${element}`, declarations);
	const length = lengthAlong(thumbs.normal, axis);
	const parted = [beside, besideHeld].some(
		({ before, after }) => !isEmpty(before) || !isEmpty(after),
	);
	/** One of the track's ends beside the thumb, and there while a part is held. */
	const besideRules = (side: "before" | "after") => {
		const [image, imageHeld] = [beside[side], besideHeld[side]];
		const element = `${THUMB}::${side}`;
		const draw = (drawn: Image, piece: string) =>
			isEmpty(drawn)
				? ["content: none"]
				: [
						'content: ""',
						"position: absolute",
						...BESIDE_PLACES[axis][side],
						`${along}: ${lengthAlong(drawn, axis)}px`,
						...ACROSS_THUMB[axis],
						...sprite(drawn, piece),
						"pointer-events: none",
					];
		return [
			...(isEmpty(image)
				? []
				: [write(`${bar} ${element}`, draw(image, side))]),
			...(equalImages(image, imageHeld)
				? []
				: [whileHeld(element, draw(imageHeld, `held-${side}`))]),
		];
	};
	const scheme = [
		...writeSome(bar, [
			...ground(looks.normal, "pattern"),
			...(parted ? ["isolation: isolate"] : []),
		]),
		...(samePattern(looks.thumbPressed, looks.normal)
			? []
			: writeSome(heldBar, ground(looks.thumbPressed, "held-pattern"))),
		// Platinum puts both arrows at the end of the bar.
		write(`${bar} ${START}`, ["order: 10", ...sprite(strip.lead, "start")]),
		write(`${bar} ${TRACK}`, track(strip, "track")),
		write(`${bar} ${END}`, sprite(strip.trail, "end")),
		...(equalImages(held.lead, strip.lead)
			? []
			: [whileHeld(START, sprite(held.lead, "held-start"))]),
		...(sameTrack(held, strip)
			? []
			: [whileHeld(TRACK, track(held, "held-track"))]),
		...(equalImages(held.trail, strip.trail)
			? []
			: [whileHeld(END, sprite(held.trail, "held-end"))]),
		// After the rules above, which are as specific.
		write(
			`${bar} ${START}.pressed`,
			sprite(looks.pressedUp.strip.lead, "start-pressed"),
		),
		write(
			`${bar} ${END}.pressed`,
			sprite(looks.pressedDown.strip.trail, "end-pressed"),
		),
		// The core keeps the thumb between these lengths: equal ones fix it.
		write(`${bar} ${THUMB}`, [
			...sprite(thumbs.normal, "thumb"),
			`min-${along}: ${length}px`,
			`max-${along}: ${length}px`,
			// What is beside it is placed from inside its border.
			...(parted ? ["border-width: 0"] : []),
		]),
		write(`${bar} ${THUMB}.dragging`, sprite(thumbs.pressed, "thumb-pressed")),
		...besideRules("before"),
		...besideRules("after"),
		// What the track is too short for goes under them.
		...(parted
			? [
					write(`${bar} ${START}, ${bar} ${END}`, [
						"position: relative",
						"z-index: 1",
					]),
				]
			: []),
	];
	// After the pressed arrows, and the inactive bar last: a bar can be both.
	for (const state of ["fits", "inactive"] as const) {
		const { lead, trail } = looks[state].strip;
		scheme.push(
			...writeSome(barIn(state), ground(looks[state], `${state}-pattern`)),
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

/** The pattern of an element's art, which has the element's own id. */
function patternOf(
	source: SchemeSource,
	{ sourceCicnId }: ChromeElement,
): Image | null {
	const patterns = Object.values(source.loaded.manifest.patterns ?? {});
	const found = patterns.find(
		({ sourcePpatId }) => sourcePpatId === sourceCicnId,
	);
	const image = found ? source.asset(found.asset) : null;
	// A picture without pixels fills nothing.
	return image && image.data.length > 0 ? image : null;
}

/** The 16-pixel form of an icon. */
function iconOf({ loaded, asset }: SchemeSource, id: number): Image | null {
	const formOf = (type: string) =>
		loaded.iconIndex.find((each) => each.id === id && each.type === type);
	const found = formOf("ics8") ?? formOf("ics4");
	return found ? asset(`icons/${found.file}`) : null;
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
	/** A form, or the nearest one the scheme has. */
	const formOf = (wanted: string, nearest: string): Form => {
		const { form, borrowed } = pickForm(forms, wanted, nearest);
		if (borrowed) reasons.push(BORROWED_REASON(wanted, nearest));
		return form ?? normal;
	};
	const cut = ({ image, element }: Form, icons: ArrowIcons | null) =>
		cutBar(
			image,
			axis,
			patternOf(source, element),
			icons && [iconOf(source, icons[0]), iconOf(source, icons[1])],
		);
	const own = cut(normal, bar.icons.normal);
	const pressed = cut(formOf("pressed", "normal"), bar.icons.pressed);
	const thumbs = {
		normal: thumb.image,
		pressed: formOf("thumbPressed", "thumb").image,
	};
	const lookOf = (art: BarArt, thumb: Image | null): Look => ({
		strip: barStrip(art, axis),
		pattern: art.pattern,
		thumb,
		beside: besideThumb(art.track, axis),
	});
	// Kaleidoscope draws the pressed track while any part of the bar is held.
	const { track, pattern } = pressed;
	const held = { ...own, track, pattern };
	const looks: Record<StateName, Look> = {
		normal: lookOf(own, thumbs.normal),
		pressedUp: lookOf({ ...held, start: pressed.start }, thumbs.normal),
		pressedDown: lookOf({ ...held, end: pressed.end }, thumbs.normal),
		thumbPressed: lookOf(held, thumbs.pressed),
		fits: lookOf(cut(formOf("fits", "normal"), bar.icons.fits), null),
		// The bar of an inactive window is all track.
		inactive: lookOf(cut(formOf("inactive", "normal"), null), null),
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
				scrollbarSize: lengthAlong(own.track.line, across(axis)),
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
