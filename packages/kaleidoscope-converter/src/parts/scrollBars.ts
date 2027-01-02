import { composeScrollbar } from "@khawkins98/scriptoscope";
import { type Check, tryCompose, UNCHECKED_REASON } from "../check.ts";
import {
	BORROWED_REASON,
	KEEP_BOX,
	pickForm,
	rule,
	spriteDeclarations,
} from "../emit/controlCss.ts";
import { ArtStore, mergeRules, type Rules } from "../emit/sheet.ts";
import { drawFill, fillLayer, fillOf, layOver } from "../models/fills.ts";
import {
	type Arrows,
	arrowsOf,
	cutAlong,
	drawStrip,
	joined,
	lengthAlong,
	placeOn,
	type Strip,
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
import {
	createImage,
	crop,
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

/** The forms every kind of bar is drawn from. */
type FormName = "normal" | "pressed" | "fits" | "inactive";
type Forms<T> = Record<FormName, T>;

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

/** The parts of a bar that can each have a pattern of its own under them. */
type Zone = ArrowName | "track";
const ZONE_PARTS: Record<Zone, string> = { ...ARROWS, track: TRACK };
const ZONES = Object.keys(ZONE_PARTS) as Zone[];
/** The scheme's pattern under each part whose art is clear in places. */
type Grounds = Partial<Record<Zone, Image>>;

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

const across = (axis: "x" | "y") => (axis === "x" ? "y" : "x");

/** The art of a track: what is at each end, and the line between. */
interface Track {
	start: Image;
	line: Image;
	end: Image;
}

/** What a scheme has for one form of a bar. */
interface FormSource {
	image: Image;
	/** The art with the colors that its mask hides, where they are known. */
	unmasked: Image | null;
	pattern: Image | null;
	/** The arrows of a bar whose art is the track alone; `null` for no arrows. */
	icons: readonly [Image | null, Image | null] | null;
}

/** The arrows of a form, empty where it has none, and what is under each. */
interface ArrowArt {
	arrows: Arrows;
	grounds: Grounds;
}

/** What one form of a bar is drawn from. */
interface FormArt extends ArrowArt {
	track: Track;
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

/** Whether an art is the track alone, and the bar's arrows are icons. */
const isTrackAlone = ({ width, height }: Image): boolean =>
	Math.max(width, height) <= ARROWLESS;

/**
 * The arrows at an end of a bar: one, a pair from an art with single arrows, or
 * the pair of a double-headed art.
 */
type Heads = "single" | "twice" | "double";

/**
 * Cuts the arrows' cells from an art, and leaves the track's part of it. A cell
 * is a line shorter than the bar is thick. Kaleidoscope draws a pair from single
 * arrows with cells one line further in for the twins, so that the bar's outer
 * edge does not show between two arrows.
 */
function cutCells(
	art: Image,
	axis: "x" | "y",
	heads: Heads,
): { arrows: Arrows; track: Image } {
	const length = lengthAlong(art, axis);
	const cell = lengthAlong(art, across(axis)) - 1;
	const cut = (from: number, to: number) => cutAlong(art, axis, from, to);
	const inset = heads === "double" ? 2 * cell : cell;
	const from = Math.min(inset, length - 1);
	const to = length - inset;
	// An art too short to have anything between the cells gives its middle line.
	const middle = Math.max(0, from + ((to - from) >> 1));
	const outer = {
		start: cut(0, Math.min(cell, length - 1)),
		end: cut(Math.max(length - cell, 0), length),
	};
	const twins = {
		single: {},
		twice: {
			endTwin: cut(length - cell - 1, length - 1),
			startTwin: cut(1, cell + 1),
		},
		double: {
			endTwin: cut(cell, 2 * cell),
			startTwin: cut(length - 2 * cell, length - cell),
		},
	};
	return {
		arrows: { ...outer, ...twins[heads] },
		track: to > from ? cut(from, to) : cut(middle, middle + 1),
	};
}

/** A picture in another size, scaled as QuickDraw scales. */
function scaled(image: Image, width: number, height: number): Image {
	if (image.width === width && image.height === height) return image;
	const drawn = createImage(width, height);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const from = {
				x: Math.floor((x * image.width) / width),
				y: Math.floor((y * image.height) / height),
			};
			paste(drawn, crop(image, { ...from, w: 1, h: 1 }), x, y);
		}
	return drawn;
}

/**
 * The arrows of a bar whose art is the track alone: icons, in boxes a line
 * longer than the cells. The two boxes of a pair share a line, and the track
 * covers the line of the inner one that is next to it.
 */
function iconArrows(
	[start, end]: readonly [Image | null, Image | null],
	thickness: number,
	axis: "x" | "y",
	paired: boolean,
): Arrows {
	const cell = thickness - 1;
	const blank = createImage(thickness, thickness);
	const boxed = (icon: Image | null) =>
		icon ? scaled(icon, thickness, thickness) : blank;
	const boxes = [boxed(start), boxed(end)] as const;
	if (!paired)
		return {
			start: cutAlong(boxes[0], axis, 0, cell),
			end: cutAlong(boxes[1], axis, 1, thickness),
		};
	const pair = cutAlong(joined(blank, blank, axis), axis, 0, cell + thickness);
	layOver(pair, boxes[0], 0, 0);
	layOver(pair, boxes[1], ...placeOn(axis, cell));
	const cut = (from: number) => cutAlong(pair, axis, from, from + cell);
	return {
		start: cut(0),
		endTwin: cut(cell),
		startTwin: cut(1),
		end: cut(thickness),
	};
}

/**
 * The arrows of a form, and what is under each. An art of the track alone takes
 * them from `icons`, blank where the scheme has none and never on a pattern; the
 * bar of an inactive window, without `icons`, has none. Kaleidoscope copies an
 * arrow whole, with the colors under its mask, unless it has a `pattern`.
 */
function arrowsFrom(
	{ image, unmasked, icons }: FormSource,
	axis: "x" | "y",
	heads: Heads,
	pattern: Image | null,
): ArrowArt {
	const paired = heads !== "single";
	if (!icons) {
		const none = cutAlong(image, axis, 0, 0);
		const twins = paired && { endTwin: none, startTwin: none };
		return { arrows: { start: none, ...twins, end: none }, grounds: {} };
	}
	if (isTrackAlone(image)) {
		const thickness = lengthAlong(image, across(axis));
		return { arrows: iconArrows(icons, thickness, axis, paired), grounds: {} };
	}
	const { arrows } = cutCells(image, axis, heads);
	const clear = ARROW_NAMES.filter((name) => {
		const art = arrows[name];
		return art && !isOpaque(art);
	});
	if (pattern)
		return {
			arrows,
			grounds: Object.fromEntries(clear.map((name) => [name, pattern])),
		};
	const whole = createImage(image.width, image.height);
	if (unmasked) paste(whole, unmasked, 0, 0);
	layOver(whole, image, 0, 0);
	return { arrows: cutCells(whole, axis, heads).arrows, grounds: {} };
}

/** Cuts the art of a bar's form: its arrows, and the track between them. */
function cutForm(source: FormSource, axis: "x" | "y", heads: Heads): FormArt {
	const { image, pattern, icons } = source;
	const art =
		!icons || isTrackAlone(image) ? image : cutCells(image, axis, heads).track;
	const { arrows, grounds } = arrowsFrom(source, axis, heads, pattern);
	return {
		arrows,
		grounds: {
			...grounds,
			...(pattern && !isOpaque(art) && { track: pattern }),
		},
		track: trackFrom(art, axis),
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
 * thickness, and for a pair one less, the outer arrow's length being its cell's.
 * The cell in the box next to the track is shorter, and the track goes on there.
 */
function barStrip({ arrows, track }: FormArt, axis: "x" | "y"): BarStrip {
	const { line } = track;
	const thickness = lengthAlong(line, across(axis));
	const fill = fillOf(line, "tile", axis);
	const cells = withArrows(
		{ lead: track.start, trail: track.end, fill, axis },
		arrows,
	);
	const paired = cells.outer !== undefined;
	const box = paired ? 2 * thickness - 1 : thickness;
	const filler = (image: Image) =>
		drawFill(
			fill,
			Math.max(0, box - lengthAlong(image, axis)),
			thickness,
			axis,
		);
	const first = joined(cells.lead, track.start, axis);
	const last = joined(track.end, cells.trail, axis);
	const lead = joined(first, filler(first), axis);
	const trail = joined(filler(last), last, axis);
	const inner = lengthAlong(trail, axis) - box;
	return {
		lead: cutAlong(lead, axis, 0, box),
		trail: cutAlong(trail, axis, inner, inner + box),
		fill,
		axis,
		...(paired && { outer: thickness - 1 }),
		caps: {
			lead: trimmed(
				cutAlong(lead, axis, box, lengthAlong(lead, axis)),
				line,
				axis,
				false,
			),
			trail: trimmed(cutAlong(trail, axis, 0, inner), line, axis, true),
		},
	};
}

/** A place on a bar of any length: so many pixels from one of its two ends. */
interface Edge {
	from: "start" | "end";
	length: number;
}

/** Where the parts of a bar are. The track has what its arrows' cells leave. */
function placesOf(arrows: Arrows, axis: "x" | "y"): Look["places"] {
	const cell = (arrow?: Image) => (arrow ? lengthAlong(arrow, axis) : 0);
	const [start, end] = [cell(arrows.start), cell(arrows.end)];
	const near = (length: number): Edge => ({ from: "start", length });
	const far = (length: number): Edge => ({ from: "end", length });
	const lead = near(start + cell(arrows.endTwin));
	const trail = far(end + cell(arrows.startTwin));
	return {
		start: [near(0), near(start)],
		endTwin: [near(start), lead],
		track: [lead, trail],
		startTwin: [trail, far(end)],
		end: [far(end), far(0)],
	};
}

/** A bar in one state. One with nothing to scroll, or inactive, has no thumb. */
interface Look {
	strip: BarStrip;
	grounds: Grounds;
	/** Where each part is on the bar. */
	places: Record<Zone, readonly [from: Edge, to: Edge]>;
	thumb: Image | null;
	/** What the track has just before the thumb, and just after it. */
	beside: { before: Image; after: Image };
}

type Looks = Record<StateName, Look>;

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

/** What a scheme draws one bar with. */
interface BarArt {
	bar: Bar;
	place: Place;
	/** The scheme's forms, the nearest one for each that it lacks. */
	used: Forms<Form>;
	forms: Forms<FormArt>;
	/** The arrows that are not held, while another part of the bar is. */
	resting: ArrowArt;
	thumbs: { normal: Image; pressed: Image };
	/** Why the bar is `approximate`, where a form is borrowed. */
	borrowed?: string;
}

function looksOf({ bar, forms, resting, thumbs }: BarArt): Looks {
	const { axis } = bar;
	const { normal, pressed, fits, inactive } = forms;
	const lookOf = (form: FormArt, thumb: Image | null): Look => ({
		strip: barStrip(form, axis),
		grounds: form.grounds,
		places: placesOf(form.arrows, axis),
		thumb,
		beside: besideThumb(form.track, axis),
	});
	// Kaleidoscope draws the pressed track while any part of the bar is held, in
	// a bar of either size and with either number of arrows.
	const holding = (...hit: ArrowName[]): FormArt => {
		const { track, arrows, grounds } = pressed;
		const held: FormArt = {
			track,
			arrows: { ...resting.arrows },
			grounds: { ...resting.grounds, track: grounds.track },
		};
		for (const name of hit) {
			// A bar with one arrow at each end has no twins.
			if (!arrows[name]) continue;
			held.arrows[name] = arrows[name];
			held.grounds[name] = grounds[name];
		}
		return held;
	};
	return {
		normal: lookOf(normal, thumbs.normal),
		// The core presses the two arrows of one direction together.
		pressedUp: lookOf(holding("start", "startTwin"), thumbs.normal),
		pressedDown: lookOf(holding("endTwin", "end"), thumbs.normal),
		thumbPressed: lookOf(holding(), thumbs.pressed),
		fits: lookOf(fits, null),
		inactive: lookOf(inactive, null),
	};
}

/** A bar without its thumb: the patterns from the bar's own corner, the strip. */
function drawEmpty({ strip, grounds, places }: Look, length: number): Image {
	const { axis } = strip;
	const drawn = drawStrip(strip, length);
	const { width, height } = drawn;
	const ground = createImage(width, height);
	const at = (edge: Edge) =>
		edge.from === "start" ? edge.length : length - edge.length;
	for (const zone of ZONES) {
		const pattern = grounds[zone];
		if (!pattern) continue;
		const filled = createImage(width, height);
		for (let y = 0; y < height; y += pattern.height)
			for (let x = 0; x < width; x += pattern.width)
				paste(filled, pattern, x, y);
		const [from, to] = places[zone].map(at);
		paste(ground, cutAlong(filled, axis, from, to), ...placeOn(axis, from));
	}
	layOver(ground, drawn, 0, 0);
	return ground;
}

/**
 * Lays the thumb on a bar that `drawEmpty` drew, with the ends of the track
 * beside it, which are cut where the track is too short for them.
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

/** A picture without its pixels under the clear ones of what lies on it. */
function withoutHoles(drawn: Image, over: Image, x: number, y: number): Image {
	const cut = createImage(drawn.width, drawn.height);
	cut.data.set(drawn.data);
	for (let i = 0; i < over.data.length / 4; i++) {
		if (over.data[i * 4 + 3] !== 0) continue;
		const column = x + (i % over.width);
		const row = y + Math.floor(i / over.width);
		if (column < 0 || row < 0) continue;
		if (column >= drawn.width || row >= drawn.height) continue;
		const at = (row * drawn.width + column) * 4;
		cut.data.fill(0, at, at + 4);
	}
	return cut;
}

/**
 * Why a bar with a thumb differs, where that is known: the track is one drawing
 * in the page, and what lies on it is clear in places. Each holds for the
 * pixels of those before it too.
 */
const HOLE_REASONS = [
	"the track shows through the clear pixels of the thumb, where Scriptoscope draws nothing",
	"the track shows through the clear pixels of its ends beside the thumb, where Scriptoscope draws no track",
] as const;

/**
 * Compares a bar with Scriptoscope's, its thumb at the place that leaves the
 * fewest different pixels. `cause` is the first of `HOLE_REASONS` that all of
 * them have, and -1 where none does.
 */
function compareLook(
	look: Look,
	composed: Image,
): { different: number; cause: number } {
	const { strip, thumb, beside } = look;
	const { axis } = strip;
	const length = lengthAlong(composed, axis);
	const empty = drawEmpty(look, length);
	if (!thumb) return { different: differingPixels(empty, composed), cause: -1 };
	let best = { different: Number.POSITIVE_INFINITY, at: 0, drawn: empty };
	const thumbLength = lengthAlong(thumb, axis);
	const room = Math.max(0, length - thumbLength);
	for (let at = 0; at <= room && best.different > 0; at++) {
		const drawn = drawThumb(empty, look, at);
		const different = differingPixels(drawn, composed);
		if (different < best.different) best = { different, at, drawn };
	}
	const { at, drawn, different } = best;
	const inThumb = [[thumb, at]] as const;
	const inEnds = [
		...inThumb,
		[beside.before, at - lengthAlong(beside.before, axis)],
		[beside.after, at + thumbLength],
	] as const;
	const cause = [inThumb, inEnds].findIndex((holes) => {
		const cut = (image: Image) =>
			holes.reduce(
				(left, [over, place]) =>
					withoutHoles(left, over, ...placeOn(axis, place)),
				image,
			);
		return differingPixels(cut(drawn), cut(composed)) === 0;
	});
	return { different, cause };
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
	{ orientation }: Bar,
	looks: Looks,
): Promise<Check[] | null> {
	const checks: Check[] = [];
	const causes: number[] = [];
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
			const { different, cause } = compareLook(looks[state], composed);
			if (different > 0) causes.push(cause);
			checks.push({
				status: different === 0 ? "exact" : "approximate",
				differingPixels: different,
				checkedSizes: [`${composed.width}x${composed.height}`],
			});
		}
	if (causes.length === 0 || causes.includes(-1)) return checks;
	const reason = HOLE_REASONS[Math.max(...causes)];
	return checks.map((check) =>
		check.status === "exact" ? check : { ...check, reason },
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

const NO_BORDER = ["border-width: 0"];

const isEmpty = ({ data }: Image) => data.length === 0;

/**
 * Where the track's ends beside the thumb are, from the thumb's box, and which
 * end of the picture stays where the track is too short for it.
 */
const BESIDE_PLACES = {
	x: {
		before: ["right: 100%", "background-position: 100% 0"],
		after: ["left: 100%", "background-position: 0 0"],
	},
	y: {
		before: ["bottom: 100%", "background-position: 0 100%"],
		after: ["top: 100%", "background-position: 0 0"],
	},
} as const;
/** The bar's own length, in a rule of what is inside its thumb. */
const BAR_LENGTH = { x: "100cqw", y: "100cqh" } as const;
const ACROSS_THUMB = {
	x: ["top: 0", "height: 100%"],
	y: ["left: 0", "width: 100%"],
} as const;

const px = (length: number) => (length === 0 ? "0" : `${length}px`);

/** The `clip-path` that leaves one part of a bar of the bar's whole box. */
function zoneClip([from, to]: readonly [Edge, Edge], axis: "x" | "y"): string {
	/** How far an edge is from an end of the bar. */
	const awayFrom = (end: Edge["from"], edge: Edge) =>
		edge.from === end ? px(edge.length) : `calc(100% - ${edge.length}px)`;
	const [before, after] = [awayFrom("start", from), awayFrom("end", to)];
	return axis === "x"
		? `inset(0 ${after} 0 ${before})`
		: `inset(${before} 0 ${after} 0)`;
}

const samePattern = (a?: Image, b?: Image) =>
	a && b ? equalImages(a, b) : a === b;
const sameTrack = (a: BarStrip, b: BarStrip) =>
	equalImages(a.fill.image, b.fill.image) &&
	equalImages(a.caps.lead, b.caps.lead) &&
	equalImages(a.caps.trail, b.caps.trail);

/** Whether the track has ends of its own beside the thumb, held or not. */
const isParted = ({ normal, thumbPressed }: Looks) =>
	[normal.beside, thumbPressed.beside].some(
		({ before, after }) => !isEmpty(before) || !isEmpty(after),
	);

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

const spriteOf = (image: Image, art: ArtStore, name: string) => [
	...spriteDeclarations(image, art, name, { size: false }),
	PIXELATED,
];

type BarState = "rest" | "held" | "fits" | "inactive";

/** What writes the rules of one bar. */
function barWriter(
	scope: string,
	{ bar, place }: Pick<BarArt, "bar" | "place">,
) {
	const own = `${bar.selector}${place.outside}`;
	const bars: Record<BarState, string> = {
		rest: own,
		// Any held part of the bar presses its whole track.
		held: `${own}:has(.pressed, .dragging)`,
		fits: `.classicyScrollBar.fits${own}`,
		inactive: `.classicyScrollBar.inactive${own}`,
	};
	return {
		/** A rule for some parts of the bar, or for the bar without any. */
		write: (
			parts: string | readonly string[],
			declarations: readonly string[],
			state: BarState = "rest",
		) =>
			rule(
				scope,
				[parts]
					.flat()
					.map((part) => `${place.within}${bars[state]}${part && ` ${part}`}`)
					.join(", "),
				[...declarations],
			),
	};
}

/**
 * The rules of a bar's arrows and track. A pair's lie over those of the same
 * bar with one arrow at each end, whose looks are `under`: they give each arrow
 * its length, which without them is the core's own, the bar's thickness, and
 * take back what the single bar has and the pair has not.
 */
function stripRules(
	drawn: BarArt,
	scope: string,
	art: ArtStore,
	name: string,
	under?: Looks,
): string {
	const { bar } = drawn;
	const { axis, along } = bar;
	const { write } = barWriter(scope, drawn);
	const looks = looksOf(drawn);
	const own = arrowsOf(looks.normal.strip);
	const arrows = ARROW_NAMES.filter((arrow) => own[arrow]);
	/** The look in which each arrow is the held one. */
	const hitLooks: Record<ArrowName, Look> = {
		start: looks.pressedUp,
		endTwin: looks.pressedDown,
		startTwin: looks.pressedUp,
		end: looks.pressedDown,
	};
	const rules: string[] = [];

	const all = [...Object.values(looks), ...Object.values(under ?? {})];
	const patterned = ZONES.filter((zone) =>
		all.some(({ grounds }) => grounds[zone]),
	);
	/**
	 * The pattern under a part, in a box as large as the bar: it starts at the
	 * bar's corner. The parts are not positioned, so the box is the bar's.
	 */
	const ground = (
		{ grounds, places }: Look,
		zone: Zone,
		piece: string,
		{ state, held = "" }: { state?: BarState; held?: "" | ".pressed" } = {},
	) => {
		const pattern = grounds[zone];
		rules.push(
			write(
				`${ZONE_PARTS[zone]}${held}::before`,
				pattern
					? [
							'content: ""',
							"position: absolute",
							"inset: 0",
							"z-index: -1",
							`clip-path: ${zoneClip(places[zone], axis)}`,
							`background: ${art.add(`${name}-${piece}-pattern`, pattern)}`,
							PIXELATED,
						]
					: ["content: none"],
				state,
			),
		);
	};
	const track = (strip: BarStrip, piece: string) => [
		`background: ${trackLayers(strip, art, `${name}-${piece}`)}`,
		"background-origin: border-box",
		PIXELATED,
	];
	const lengthOf = (image: Image) =>
		under ? [`${along}: ${lengthAlong(image, axis)}px`] : [];

	const { normal, thumbPressed: held } = looks;
	const parted = isParted(looks);
	const [lead, trail] = [normal.strip.lead, normal.strip.trail].map((end) =>
		lengthAlong(end, axis),
	);
	const onBar: string[] = [];
	// The patterns are under the parts, and not under the bar itself.
	if (patterned.length > 0) onBar.push("isolation: isolate");
	// What is beside the thumb is cut at the bar's length less its arrows'. A
	// container has no length of its own, so its arrows' is given.
	const ownLength = `contain-intrinsic-${along}`;
	if (parted)
		onBar.push(
			`container-type: ${axis === "x" ? "inline-size" : "size"}`,
			`${ownLength}: ${lead + trail}px`,
		);
	else if (under && isParted(under))
		onBar.push("container-type: normal", `${ownLength}: none`);
	if (onBar.length > 0) rules.push(write("", onBar));
	for (const zone of patterned) {
		ground(normal, zone, "normal");
		if (!samePattern(held.grounds[zone], normal.grounds[zone]))
			ground(held, zone, "held", { state: "held" });
		// After the rule above, which is as specific.
		if (zone !== "track")
			ground(hitLooks[zone], zone, "held", { held: ".pressed" });
	}

	for (const arrow of arrows) {
		const image = own[arrow] as Image;
		rules.push(
			write(ARROWS[arrow], [
				// Platinum puts both arrows at the end of the bar.
				...(arrow === "start" ? ["order: 10"] : []),
				...spriteOf(image, art, `${name}-${ART_NAMES[arrow]}`),
				...lengthOf(image),
			]),
		);
	}
	rules.push(write(TRACK, track(normal.strip, "track")));

	// The line of the track in the box of an arrow that is not held is pressed.
	const whileHeld = arrowsOf(held.strip);
	for (const arrow of arrows) {
		const [image, imageHeld] = [own[arrow], whileHeld[arrow]] as Image[];
		if (!equalImages(image, imageHeld))
			rules.push(
				write(
					ARROWS[arrow],
					spriteOf(imageHeld, art, `${name}-held-${ART_NAMES[arrow]}`),
					"held",
				),
			);
	}
	if (!sameTrack(held.strip, normal.strip))
		rules.push(write(TRACK, track(held.strip, "held-track"), "held"));
	// After the rules above, which are as specific.
	for (const arrow of arrows)
		rules.push(
			write(
				`${ARROWS[arrow]}.pressed`,
				spriteOf(
					arrowsOf(hitLooks[arrow].strip)[arrow] as Image,
					art,
					`${name}-${ART_NAMES[arrow]}-pressed`,
				),
			),
		);

	/** The track's length on each side of the thumb. */
	const offset = "var(--classicy-scroll-thumb-offset)";
	const thumbLength = lengthAlong(drawn.thumbs.normal, axis);
	const room = {
		before: `${offset} - ${lead}px`,
		after: `${BAR_LENGTH[axis]} - ${offset} - ${thumbLength + trail}px`,
	};
	for (const side of ["before", "after"] as const) {
		const [image, imageHeld] = [normal.beside[side], held.beside[side]];
		const below = under && [
			under.normal.beside[side],
			under.thumbPressed.beside[side],
		];
		const element = `${THUMB}::${side}`;
		const draw = (drawn: Image, piece: string) =>
			isEmpty(drawn)
				? ["content: none"]
				: [
						'content: ""',
						"position: absolute",
						`${along}: min(${lengthAlong(drawn, axis)}px, ${room[side]})`,
						...ACROSS_THUMB[axis],
						...spriteOf(drawn, art, `${name}-${piece}`),
						...BESIDE_PLACES[axis][side],
						"pointer-events: none",
					];
		if (!isEmpty(image) || below?.some((each) => !isEmpty(each)))
			rules.push(write(element, draw(image, side)));
		if (!equalImages(image, imageHeld))
			rules.push(write(element, draw(imageHeld, `held-${side}`), "held"));
	}
	// After the pressed arrows, and the inactive bar last: a bar can be both.
	for (const state of ["fits", "inactive"] as const) {
		const look = looks[state];
		const pieces = arrowsOf(look.strip);
		for (const zone of patterned)
			if (zone === "track" || pieces[zone])
				ground(look, zone, state, { state });
		for (const arrow of arrows) {
			const [image, atRest] = [pieces[arrow], own[arrow] as Image];
			if (!image) continue;
			const sameLength = lengthAlong(image, axis) === lengthAlong(atRest, axis);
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
		if (own.endTwin && !pieces.endTwin)
			rules.push(write(TWINS, ["display: none"], state));
		rules.push(write(TRACK, track(look.strip, `${state}-track`), state));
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
	const { write } = barWriter(scope, drawn);
	const length = lengthAlong(thumbs.normal, axis);
	return {
		reset: write([ARROWS.start, TRACK, ARROWS.end, THUMB], KEEP_BOX),
		scheme: [
			stripRules(drawn, scope, art, name),
			// The core keeps the thumb between these lengths: equal ones fix it.
			write(THUMB, [
				...spriteOf(thumbs.normal, art, `${name}-thumb`),
				`min-${along}: ${length}px`,
				`max-${along}: ${length}px`,
				// What is beside it is placed from inside its border.
				...(isParted(looksOf(drawn)) ? NO_BORDER : []),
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

/** The first pattern the scheme has of these ids. */
function patternOf(
	{ loaded, asset }: SchemeSource,
	ids: readonly number[],
): Image | null {
	const patterns = Object.values(loaded.manifest.patterns ?? {});
	const found = ids
		.map((id) => patterns.find(({ sourcePpatId }) => sourcePpatId === id))
		.find((pattern) => pattern !== undefined);
	const image = found ? asset(found.asset) : null;
	// A picture without pixels fills nothing.
	return image && image.data.length > 0 ? image : null;
}

/** An element's art with the colors under its mask, for one Kaleidoscope copies whole. */
function unmaskedOf(source: SchemeSource, { image, element }: Form) {
	const path = element.iconBlit?.unmaskedAsset;
	const found = path === undefined ? null : source.asset(path);
	return found?.width === image.width && found.height === image.height
		? found
		: null;
}

const ICON_SIZE = 16;

/**
 * The 16-pixel form of an icon. One without a mask is not drawn, and one that
 * has no picture in 256 colors is drawn in black and white.
 */
function iconOf({ loaded, asset }: SchemeSource, id: number): Image | null {
	const planes = loaded.iconMaskPlanes?.[id];
	if (!planes) return null;
	const color = loaded.iconIndex.find(
		(each) => each.id === id && each.type === "ics8",
	);
	if (color) return asset(`icons/${color.file}`);
	const drawn = createImage(ICON_SIZE, ICON_SIZE);
	// A bit for each pixel: the picture, then its mask.
	const bit = (at: number) => (planes[at >> 3] >> (7 - (at & 7))) & 1;
	const pixels = ICON_SIZE * ICON_SIZE;
	for (let at = 0; at < pixels; at++) {
		const level = bit(at) ? 0 : 255;
		if (bit(pixels + at)) drawn.data.set([level, level, level, 255], at * 4);
	}
	return drawn;
}

/**
 * Cuts the forms of a bar. Kaleidoscope looks for the pattern of a form under
 * the id of its art, then under that of the same form of the bar with single
 * arrows, then under that of the normal bar. For an arrow that is not held it
 * looks under the id of its own art alone, and then takes the held bar's.
 */
function cutForms(
	source: SchemeSource,
	{ row, orientation, axis, icons }: Bar,
	place: Place,
	used: Forms<Form>,
	headsOf: (name: FormName) => Heads,
): Pick<BarArt, "forms" | "resting"> {
	const sourceOf = (name: FormName): FormSource => {
		const form = used[name];
		const ids = [
			form.element.sourceCicnId,
			...(place === IN_SMALL ? [SMALL.forms[`${orientation}-${name}`]] : []),
			row.forms[name],
		].filter((id) => id !== undefined);
		return {
			image: form.image,
			unmasked: unmaskedOf(source, form),
			pattern: patternOf(source, ids),
			icons:
				name === "inactive"
					? null
					: [iconOf(source, icons[name][0]), iconOf(source, icons[name][1])],
		};
	};
	const cut = (name: FormName) => cutForm(sourceOf(name), axis, headsOf(name));
	const { sourceCicnId } = used.normal.element;
	const underRest =
		(sourceCicnId !== undefined && patternOf(source, [sourceCicnId])) ||
		sourceOf("pressed").pattern;
	return {
		forms: {
			normal: cut("normal"),
			pressed: cut("pressed"),
			fits: cut("fits"),
			inactive: cut("inactive"),
		},
		resting: arrowsFrom(sourceOf("normal"), axis, headsOf("normal"), underRest),
	};
}

/** A bar's art; `null` where the scheme has no strip or no thumb for it. */
function readBar(
	source: SchemeSource,
	bar: Bar,
	place: Place,
	forms: Record<string, Form | null>,
): BarArt | null {
	const { normal, thumb } = forms;
	// A track without a thumb would leave Platinum's on the scheme's bar.
	if (!normal || !thumb) return null;
	const reasons: string[] = [];
	/** A form, or the nearest one the scheme has. */
	const formOf = (wanted: string, nearest: string): Form => {
		const { form, borrowed } = pickForm(forms, wanted, nearest);
		if (borrowed) reasons.push(BORROWED_REASON(wanted, nearest));
		return form ?? normal;
	};
	const pressed = formOf("pressed", "normal");
	const thumbPressed = formOf("thumbPressed", "thumb");
	const used = {
		normal,
		pressed,
		fits: formOf("fits", "normal"),
		inactive: formOf("inactive", "normal"),
	};
	const thickness = lengthAlong(normal.image, across(bar.axis));
	/** A thumb as thick as its bar: a thinner one is stretched. */
	const thumbOf = ({ image }: Form) =>
		bar.axis === "x"
			? scaled(image, image.width, thickness)
			: scaled(image, thickness, image.height);
	return {
		bar,
		place,
		used,
		...cutForms(source, bar, place, used, () => "single"),
		thumbs: { normal: thumbOf(thumb), pressed: thumbOf(thumbPressed) },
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

const thicknessOf = ({ bar, forms }: BarArt) =>
	lengthAlong(forms.normal.track.line, across(bar.axis));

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

/**
 * Scriptoscope's `composeScrollbar` draws neither the small bars nor the pairs.
 * Its engine has Kaleidoscope's rules for both, which this file follows, but
 * gives no way to ask for one.
 */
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

/**
 * The bar with a pair of arrows at each end: from its double-headed forms, or
 * with its single arrows twice. An inactive bar without a double-headed form
 * keeps the single strip: such a strip is often one empty bar, whose ends must
 * not show in the middle of it. A pressed or a fits form that alone is missing
 * is the normal double-headed one, where Kaleidoscope's rules fall back to the
 * single arrows' form: no scheme seen lacks just one of them.
 */
function pairOf(
	source: SchemeSource,
	drawn: BarArt,
	{ normal, pressed, fits, inactive }: Record<string, Form | null>,
): BarArt {
	const used: Forms<Form> = normal
		? {
				normal,
				pressed: pressed ?? normal,
				fits: fits ?? normal,
				inactive: inactive ?? drawn.used.inactive,
			}
		: drawn.used;
	const headsOf = (name: FormName): Heads => {
		if (name === "inactive") return normal && inactive ? "double" : "single";
		return normal ? "double" : "twice";
	};
	const { bar, place } = drawn;
	return {
		...drawn,
		used,
		...cutForms(source, bar, place, used, headsOf),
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
		return {
			prefix,
			drawn: pairOf(source, drawn, own),
			under: looksOf(drawn),
		};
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
			...pairs.map(({ prefix, drawn, under }) => {
				const { write } = barWriter(root, drawn);
				const name = `${DOUBLE.part.replace(".", "-")}-${prefix.slice(0, -1)}`;
				return {
					reset: write(TWINS, KEEP_BOX),
					scheme: [
						stripRules(drawn, root, art, name, under),
						// The thumb's other rules are the single bar's.
						isParted(looksOf(drawn)) && !isParted(under)
							? write(THUMB, NO_BORDER)
							: "",
					].join(""),
				};
			}),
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

const CORNER = ".classicyScrollAreaCorner";
const CORNERS = [CORNER, `${CORNER}.inactive`].join(", ");

/**
 * The corner where two bars meet, in the color of the window around it: no
 * scheme has art for it. A grow box smaller than the corner shows its edge.
 */
const cornerRules = (scope: string): Rules => ({
	reset: rule(scope, CORNERS, [...KEEP_BOX]),
	scheme: rule(scope, CORNERS, ["background-color: var(--color-window-frame)"]),
});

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
			readBar(source, bar, IN_SMALL, formsNamed(forms, `${bar.orientation}-`)),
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
				const drawn = readBar(source, bar, place, formsOf(source, bar.row));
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
		rules: mergeRules([
			...converted.map(({ rules }) => rules),
			...(normal.length > 0 ? [cornerRules(scope)] : []),
		]),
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
