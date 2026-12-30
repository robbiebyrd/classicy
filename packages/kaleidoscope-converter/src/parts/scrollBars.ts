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
const ZONE_PARTS = { start: START, track: TRACK, end: END } as const;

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

/** The parts of a bar that can each have a pattern of its own under them. */
type Zone = "start" | "track" | "end";
const ZONES: readonly Zone[] = ["start", "track", "end"];
/** The scheme's pattern under each part, where its art is clear. */
type Grounds = Record<Zone, Image | null>;

/** What one form of a bar is drawn from, an arrow empty where it has none. */
interface BarArt {
	start: Image;
	track: Track;
	end: Image;
	grounds: Grounds;
}

/** What a scheme has for one form of a bar. */
interface Source {
	image: Image;
	/** The art with the colors that its mask hides, where they are known. */
	unmasked: Image | null;
	pattern: Image | null;
	/** The arrows of a bar whose art is the track alone; `null` for no arrows. */
	icons: readonly [Image | null, Image | null] | null;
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
 * The arrow at one end of a form's bar, and what is under it. An arrow's cell
 * is a line shorter than the bar is thick. An art of the track alone takes the
 * arrow from `icons`, blank where the scheme has none and never on a pattern;
 * the bar of an inactive window, without `icons`, has none. Kaleidoscope copies
 * an arrow whole, with the colors under its mask, unless it has a `pattern`.
 */
function arrowOf(
	{ image, unmasked, icons }: Source,
	side: "start" | "end",
	pattern: Image | null,
	axis: "x" | "y",
): { art: Image; ground: Image | null } {
	const length = lengthAlong(image, axis);
	const thickness = lengthAlong(image, across(axis));
	const cell = thickness - 1;
	if (!icons) return { art: cutAlong(image, axis, 0, 0), ground: null };
	if (isTrackAlone(image)) {
		const icon = icons[side === "start" ? 0 : 1];
		const box = createImage(thickness, thickness);
		if (icon) paste(box, icon, 0, 0);
		const from = side === "start" ? 0 : 1;
		return { art: cutAlong(box, axis, from, from + cell), ground: null };
	}
	const cut = (from: Image) =>
		side === "start"
			? cutAlong(from, axis, 0, Math.min(cell, length - 1))
			: cutAlong(from, axis, Math.max(length - cell, 0), length);
	const art = cut(image);
	if (isOpaque(art)) return { art, ground: null };
	if (pattern) return { art, ground: pattern };
	const whole = createImage(image.width, image.height);
	if (unmasked) paste(whole, unmasked, 0, 0);
	layOver(whole, image, 0, 0);
	return { art: cut(whole), ground: null };
}

/**
 * Cuts the art of a bar's form. What is between the cells of its two arrows is
 * the track's; in an art too short to have anything there it is the line after
 * the first cell.
 */
function cutBar(source: Source, axis: "x" | "y"): BarArt {
	const { image, pattern, icons } = source;
	const length = lengthAlong(image, axis);
	const cell = lengthAlong(image, across(axis)) - 1;
	const from = Math.min(cell, length - 1);
	const art =
		!icons || isTrackAlone(image)
			? image
			: cutAlong(image, axis, from, Math.max(from + 1, length - cell));
	const start = arrowOf(source, "start", pattern, axis);
	const end = arrowOf(source, "end", pattern, axis);
	return {
		start: start.art,
		track: trackFrom(art, axis),
		end: end.art,
		grounds: {
			start: start.ground,
			track: isOpaque(art) ? null : pattern,
			end: end.ground,
		},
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
	grounds: Grounds;
	/** How long the arrow's cell at each end is. The track has the rest. */
	cells: { start: number; end: number };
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

/** A bar without its thumb: the patterns from the bar's own corner, the strip. */
function drawEmpty({ strip, grounds, cells }: Look, length: number): Image {
	const { axis } = strip;
	const drawn = drawStrip(strip, length);
	const ground = createImage(drawn.width, drawn.height);
	const from = { start: 0, track: cells.start, end: length - cells.end };
	const to = { start: from.track, track: from.end, end: length };
	for (const zone of ZONES) {
		const pattern = grounds[zone];
		if (!pattern) continue;
		const filled = createImage(drawn.width, drawn.height);
		for (let y = 0; y < drawn.height; y += pattern.height)
			for (let x = 0; x < drawn.width; x += pattern.width)
				paste(filled, pattern, x, y);
		paste(
			ground,
			cutAlong(filled, axis, from[zone], to[zone]),
			...placeOn(axis, from[zone]),
		);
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
	looks: Record<StateName, Look>,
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

/** The `clip-path` that leaves one part of a bar of the bar's whole box. */
function zoneClip(zone: Zone, { cells }: Look, axis: "x" | "y"): string {
	const upTo = (length: number) => `calc(100% - ${length}px)`;
	const [before, after] = {
		start: ["0", upTo(cells.start)],
		track: [px(cells.start), px(cells.end)],
		end: [upTo(cells.end), "0"],
	}[zone];
	return axis === "x"
		? `inset(0 ${after} 0 ${before})`
		: `inset(${before} 0 ${after} 0)`;
}

const px = (length: number) => (length === 0 ? "0" : `${length}px`);
const samePattern = (a: Image | null, b: Image | null) =>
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

	const { strip, beside } = looks.normal;
	const patterned = ZONES.filter((zone) =>
		Object.values(looks).some(({ grounds }) => grounds[zone]),
	);
	/**
	 * The pattern under a part, in a box as large as the bar: it starts at the
	 * bar's corner. The parts are not positioned, so the box is the bar's.
	 */
	const ground = (element: string, look: Look, zone: Zone, state: string) => {
		const pattern = look.grounds[zone];
		return write(
			`${element}::before`,
			pattern
				? [
						'content: ""',
						"position: absolute",
						"inset: 0",
						"z-index: -1",
						`clip-path: ${zoneClip(zone, look, axis)}`,
						`background: ${art.add(`${name}-${state}-pattern`, pattern)}`,
						PIXELATED,
					]
				: ["content: none"],
		);
	};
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
	const [lead, trail] = [strip.lead, strip.trail].map((arrow) =>
		lengthAlong(arrow, axis),
	);
	/** The track's length on each side of the thumb. */
	const room = {
		before: `var(--classicy-scroll-thumb-offset) - ${lead}px`,
		after: `${BAR_LENGTH[axis]} - var(--classicy-scroll-thumb-offset) - ${length + trail}px`,
	};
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
						`${along}: min(${lengthAlong(drawn, axis)}px, ${room[side]})`,
						...ACROSS_THUMB[axis],
						...sprite(drawn, piece),
						...BESIDE_PLACES[axis][side],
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
	const ends = `${lead + trail}px`;
	const onBar = [
		// The patterns are under the parts, and not under the bar itself.
		...(patterned.length > 0 ? ["isolation: isolate"] : []),
		// What is beside the thumb is cut at the bar's length less an arrow's. A
		// container has no length of its own, so its arrows' is given.
		...(!parted
			? []
			: axis === "x"
				? ["container-type: inline-size", `contain-intrinsic-width: ${ends}`]
				: ["container-type: size", `contain-intrinsic-height: ${ends}`]),
	];
	const scheme = [
		...(onBar.length > 0 ? [write(bar, onBar)] : []),
		...patterned.flatMap((zone) => {
			const part = ZONE_PARTS[zone];
			const { normal, thumbPressed, pressedUp, pressedDown } = looks;
			const hit = { start: pressedUp, track: null, end: pressedDown }[zone];
			return [
				ground(`${bar} ${part}`, normal, zone, "normal"),
				...(samePattern(thumbPressed.grounds[zone], normal.grounds[zone])
					? []
					: [ground(`${heldBar} ${part}`, thumbPressed, zone, "held")]),
				// After the rule above, which is as specific.
				...(hit ? [ground(`${bar} ${part}.pressed`, hit, zone, "held")] : []),
			];
		}),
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
	];
	// After the pressed arrows, and the inactive bar last: a bar can be both.
	for (const state of ["fits", "inactive"] as const) {
		const { lead, trail } = looks[state].strip;
		scheme.push(
			...patterned.map((zone) =>
				ground(
					`${barIn(state)} ${ZONE_PARTS[zone]}`,
					looks[state],
					zone,
					state,
				),
			),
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
	const sourceOf = (form: Form, icons: ArrowIcons | null): Source => ({
		image: form.image,
		unmasked: unmaskedOf(source, form),
		pattern: patternOf(source, form.element),
		icons: icons && [iconOf(source, icons[0]), iconOf(source, icons[1])],
	});
	const cut = (form: Form, icons: ArrowIcons | null) =>
		cutBar(sourceOf(form, icons), axis);
	const ownSource = sourceOf(normal, bar.icons.normal);
	const pressedSource = sourceOf(
		formOf("pressed", "normal"),
		bar.icons.pressed,
	);
	const own = cutBar(ownSource, axis);
	const pressed = cutBar(pressedSource, axis);
	const thumbs = {
		normal: thumb.image,
		pressed: formOf("thumbPressed", "thumb").image,
	};
	const lookOf = (art: BarArt, thumb: Image | null): Look => ({
		strip: barStrip(art, axis),
		grounds: art.grounds,
		cells: {
			start: lengthAlong(art.start, axis),
			end: lengthAlong(art.end, axis),
		},
		thumb,
		beside: besideThumb(art.track, axis),
	});
	// Kaleidoscope draws the pressed track while any part of the bar is held. An
	// arrow that is not held keeps its art and its pattern, and has the pressed
	// one only where it has none of its own.
	const underRest = ownSource.pattern ?? pressedSource.pattern;
	const restingStart = arrowOf(ownSource, "start", underRest, axis);
	const restingEnd = arrowOf(ownSource, "end", underRest, axis);
	const heldBy = (hit?: "start" | "end"): BarArt => ({
		start: hit === "start" ? pressed.start : restingStart.art,
		track: pressed.track,
		end: hit === "end" ? pressed.end : restingEnd.art,
		grounds: {
			start: hit === "start" ? pressed.grounds.start : restingStart.ground,
			track: pressed.grounds.track,
			end: hit === "end" ? pressed.grounds.end : restingEnd.ground,
		},
	});
	const looks: Record<StateName, Look> = {
		normal: lookOf(own, thumbs.normal),
		pressedUp: lookOf(heldBy("start"), thumbs.normal),
		pressedDown: lookOf(heldBy("end"), thumbs.normal),
		thumbPressed: lookOf(heldBy(), thumbs.pressed),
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
