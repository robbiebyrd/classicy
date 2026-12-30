import { composeSlider } from "@khawkins98/scriptoscope";
import { type Check, tryCompose } from "../check.ts";
import {
	rule,
	sliceDeclarations,
	spriteDeclarations,
} from "../emit/controlCss.ts";
import { type ArtStore, mergeRules } from "../emit/sheet.ts";
import { layOver } from "../models/fills.ts";
import {
	drawNineSlice,
	fitNineSlice,
	type NineSlice,
	sliceFromRecord,
} from "../models/slice.ts";
import { placeSprite } from "../models/strip.ts";
import {
	type Converted,
	type ConvertPart,
	type ElementRow,
	formsOf,
	guarded,
	type PartModel,
	unusedReports,
} from "../parts.ts";
import { createImage, crop, type Image, paste, type Rect } from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import { partReport } from "../report.ts";

interface Slider {
	row: ElementRow;
	/** The axis the thumb travels along. */
	axis: "x" | "y";
	variant: "nonDirectional" | "pointsDownOrRight" | "pointsUpOrLeft";
	/** What the indicator's classes end in, on the input, the stack and the ghost. */
	indicator: string;
}

/** A slider's row. Its six ids follow each other; one without ticks has four. */
const rowOf = (part: string, first: number, ticks = true): ElementRow => ({
	part,
	forms: {
		trackInactive: first,
		track: first + 1,
		// Kaleidoscope's for every press, on the thumb and beside it.
		trackPressed: first + 2,
		thumbs: first + 3,
		...(ticks ? { tickInactive: first + 4, tick: first + 5 } : {}),
	},
	unused: {},
});

const SLIDERS: readonly Slider[] = [
	{
		row: rowOf("slider.down", -10144),
		axis: "x",
		variant: "pointsDownOrRight",
		indicator: "Down",
	},
	{
		row: rowOf("slider.up", -10138),
		axis: "x",
		variant: "pointsUpOrLeft",
		indicator: "Up",
	},
	{
		row: rowOf("slider.horizontal", -10132, false),
		axis: "x",
		variant: "nonDirectional",
		indicator: "Nondirectional",
	},
	{
		row: rowOf("slider.right", -10128),
		axis: "y",
		variant: "pointsDownOrRight",
		indicator: "Right",
	},
	{
		row: rowOf("slider.left", -10122),
		axis: "y",
		variant: "pointsUpOrLeft",
		indicator: "Left",
	},
	{
		row: rowOf("slider.vertical", -10116, false),
		axis: "y",
		variant: "nonDirectional",
		indicator: "Nondirectional",
	},
];

/** The sliders a scheme can draw, in the order of the report. */
export const SLIDER_ROWS: readonly ElementRow[] = SLIDERS.map(({ row }) => row);

const NO_ART = "the scheme has no art for it";
/** The channel of one has no slice record, say: nothing shows its measures. */
const NO_DRAWING =
	"Scriptoscope does not draw it from the scheme's art, and nothing else tells its size";
const OTHER_SIZE =
	"its thumb or its channel has another size than the first slider's, which the theme gives to all";

/** The place of a thumb in its art, across the track: Kaleidoscope's number. */
const CELL = 16;
const CELLS = [0, 1, 2, 3];

const CHECK_LENGTHS = [120, 201] as const;
/** A track is fitted at this length, or at its art's when that is longer. */
const FIT_LENGTH = 64;
/** Art longer than this is not looked at whole: a fit takes time by its size. */
const MOST_FIT_LENGTH = 256;
/** How much longer the second drawing is: few tiles are as long. */
const FIT_GROWTH = 31;

/** A box that starts at `along` on the axis and at `across` beside it. */
const boxOn = (
	axis: "x" | "y",
	{ along, across, length, thickness }: Record<string, number>,
): Rect =>
	axis === "x"
		? { x: along, y: across, w: length, h: thickness }
		: { x: across, y: along, w: thickness, h: length };
const lengthOf = ({ width, height }: Image, axis: "x" | "y") =>
	axis === "x" ? width : height;
const acrossOf = (image: Image, axis: "x" | "y") =>
	lengthOf(image, axis === "x" ? "y" : "x");
const imageOn = (axis: "x" | "y", length: number, thickness: number) =>
	axis === "x"
		? createImage(length, thickness)
		: createImage(thickness, length);

type State = "normal" | "pressed" | "disabled";

interface Composition {
	length: number;
	value: number;
	state: State;
}

/** Scriptoscope's drawing of a slider, on a clear ground, where it has one. */
const drawingOf = (
	{ owned }: SchemeSource,
	{ axis, variant }: Slider,
	options: Composition,
): Promise<Image | null> =>
	tryCompose(async () => {
		const composed = await composeSlider(owned, {
			orientation: axis === "x" ? "horizontal" : "vertical",
			variant,
			...options,
			...(options.state === "pressed" ? { pressedPart: "thumb" } : {}),
			background: { r: 0, g: 0, b: 0, a: 0 },
		});
		if (!composed) throw new Error("Scriptoscope draws no such slider");
		return composed;
	});

/** The drawing, for a slider that has one. */
async function compose(
	source: SchemeSource,
	slider: Slider,
	options: Composition,
): Promise<Image> {
	const drawn = await drawingOf(source, slider, options);
	if (!drawn) throw new Error("Scriptoscope has no drawing to fit it to");
	return drawn;
}

/**
 * A track without its thumb: each half out of the drawing that has the thumb at
 * the other end. A vertical slider has its lowest value at the bottom.
 */
async function trackAt(
	source: SchemeSource,
	slider: Slider,
	state: State,
	length: number,
): Promise<Image> {
	const { axis } = slider;
	const [low, high] = await Promise.all(
		[0, 1].map((value) => compose(source, slider, { length, value, state })),
	);
	const [thumbLast, thumbFirst] = axis === "x" ? [high, low] : [low, high];
	const track = crop(thumbFirst, {
		x: 0,
		y: 0,
		w: thumbFirst.width,
		h: thumbFirst.height,
	});
	const half = boxOn(axis, {
		along: 0,
		across: 0,
		length: Math.floor(length / 2),
		thickness: acrossOf(track, axis),
	});
	paste(track, crop(thumbLast, half), 0, 0);
	return track;
}

/** The rows across a track that hold a pixel of it. */
function channelOf(track: Image, axis: "x" | "y") {
	const isClear = (across: number) => {
		const line = boxOn(axis, {
			along: 0,
			across,
			length: lengthOf(track, axis),
			thickness: 1,
		});
		return crop(track, line).data.every((value, i) => i % 4 !== 3 || !value);
	};
	const drawn = Array.from(
		{ length: acrossOf(track, axis) },
		(_, i) => i,
	).filter((across) => !isClear(across));
	if (drawn.length === 0) throw new Error("the slider's track is clear");
	const [first] = drawn;
	return { rise: first, channel: (drawn.at(-1) as number) - first + 1 };
}

/** What the theme says of every slider's thumb and channel. */
interface Sizes {
	/** The thumb's side along the track. */
	thumbAlong: number;
	/** Its side across the track. */
	thumbAcross: number;
	/** The channel's thickness. */
	channel: number;
	/** How far the thumb stands above the channel. */
	thumbRise: number;
}

/** The slice of a track, fitted to its drawings at two lengths. */
async function fitTrack(
	source: SchemeSource,
	slider: Slider,
	state: State,
	fallback: NineSlice,
	{ thumbRise, channel }: Pick<Sizes, "thumbRise" | "channel">,
	length: number,
): Promise<NineSlice> {
	const { axis } = slider;
	const [a, longer] = await Promise.all(
		[length, length + FIT_GROWTH].map(async (each) =>
			crop(
				await trackAt(source, slider, state, each),
				boxOn(axis, {
					along: 0,
					across: thumbRise,
					length: each,
					thickness: channel,
				}),
			),
		),
	);
	// The channel has one thickness: two of it, side by side, make the third
	// drawing, so that the art is laid once across the channel.
	const { width, height } = a;
	const twice = imageOn(axis, length, 2 * channel);
	paste(twice, a, 0, 0);
	paste(twice, a, axis === "x" ? 0 : width, axis === "x" ? height : 0);
	return (
		(axis === "x"
			? fitNineSlice(a, longer, twice)
			: fitNineSlice(a, twice, longer)) ?? fallback
	);
}

/** A slider in one state. */
interface Look {
	track: NineSlice;
	thumb: Image;
}

interface Fitted extends Sizes {
	looks: Record<State, Look>;
	ghost: Image;
	checks: Check[];
}

/** The track in a box of some thickness, the channel `channelTop` into it. */
function drawTrack(
	track: NineSlice,
	{ channelTop, channel }: { channelTop: number; channel: number },
	axis: "x" | "y",
	length: number,
	thickness: number,
): Image {
	const drawn = imageOn(axis, length, thickness);
	const [width, height] = axis === "x" ? [length, channel] : [channel, length];
	const [x, y] = axis === "x" ? [0, channelTop] : [channelTop, 0];
	paste(drawn, drawNineSlice(track, width, height), x, y);
	return drawn;
}

/**
 * Fits a slider's track, and finds the thumb of each state in the sheet of four
 * by laying each on the track: the one that gives Scriptoscope's drawing.
 */
async function fitSlider(
	source: SchemeSource,
	slider: Slider,
	thumbs: Image,
	recorded: Record<State, NineSlice>,
): Promise<Fitted> {
	const { axis } = slider;
	const cells = CELLS.map((cell) =>
		crop(
			thumbs,
			boxOn(axis, {
				along: 0,
				across: CELL * cell,
				length: lengthOf(thumbs, axis),
				thickness: CELL,
			}),
		),
	).filter((cell) => acrossOf(cell, axis) === CELL);
	const length = Math.min(
		MOST_FIT_LENGTH,
		Math.max(
			FIT_LENGTH,
			...Object.values(recorded).map(({ image }) => lengthOf(image, axis)),
		),
	);
	const sizes = channelOf(
		await trackAt(source, slider, "normal", length),
		axis,
	);
	const place = { thumbRise: sizes.rise, channel: sizes.channel };

	const checks: Check[] = [];
	const found = async (state: State): Promise<Look> => {
		const track = await fitTrack(
			source,
			slider,
			state,
			recorded[state],
			place,
			length,
		);
		const composed = await Promise.all(
			CHECK_LENGTHS.map((each) =>
				compose(source, slider, { length: each, value: 0.5, state }),
			),
		);
		/** The pixels that differ at each length with this thumb. */
		const differing = (cell: Image) =>
			composed.map((each) => {
				const drawn = drawTrack(
					track,
					{ channelTop: place.thumbRise, channel: place.channel },
					axis,
					lengthOf(each, axis),
					acrossOf(each, axis),
				);
				return placeSprite(drawn, cell, each, axis).differingPixels;
			});
		const counted = cells.map((cell) => ({ cell, counts: differing(cell) }));
		const sum = (counts: number[]) => counts.reduce((a, b) => a + b, 0);
		const best = counted.reduce((a, b) =>
			sum(b.counts) < sum(a.counts) ? b : a,
		);
		for (const [i, { width, height }] of composed.entries())
			checks.push({
				status: best.counts[i] === 0 ? "exact" : "approximate",
				differingPixels: best.counts[i],
				checkedSizes: [`${width}x${height}`],
			});
		return { track, thumb: best.cell };
	};
	if (cells.length === 0) throw new Error("the sheet of thumbs is too small");
	const looks = {
		normal: await found("normal"),
		pressed: await found("pressed"),
		disabled: await found("disabled"),
	};
	const used = Object.values(looks).map(({ thumb }) => thumb);
	return {
		thumbAlong: lengthOf(looks.normal.thumb, axis),
		thumbAcross: CELL,
		...place,
		looks,
		ghost:
			cells.filter((cell) => !used.includes(cell)).at(-1) ?? looks.normal.thumb,
		checks,
	};
}

/**
 * How the thumb and the channel lie across the input. The browser centers the
 * channel in it, so both sides have the room of the side that the thumb stands
 * further past: the thumb then lies in the input, clear of the ticks beside it.
 */
function layoutOf({ channel, thumbAcross, thumbRise }: Sizes) {
	const channelTop = Math.max(thumbRise, thumbAcross - channel - thumbRise);
	return {
		thickness: channel + 2 * channelTop,
		channelTop,
		thumbTop: channelTop - thumbRise,
	};
}

const DRAWN: Readonly<Record<string, { state: State; value: number }>> = {
	normal: { state: "normal", value: 0.5 },
	minimum: { state: "normal", value: 0 },
	maximum: { state: "normal", value: 1 },
	pressed: { state: "pressed", value: 0.5 },
	disabled: { state: "disabled", value: 0.5 },
	// The channel is then drawn on the layer below the input.
	ghost: { state: "normal", value: 0.5 },
};

/** A slider in its input's box, with the thumb where the page places it. */
const modelOf = ({ row, axis }: Slider, fitted: Fitted): PartModel => ({
	part: row.part,
	states: Object.keys(DRAWN),
	draw(name, width, height) {
		if (!Object.hasOwn(DRAWN, name)) return null;
		const { state, value } = DRAWN[name];
		const [length, thickness] =
			axis === "x" ? [width, height] : [height, width];
		const room = length - fitted.thumbAlong;
		const layout = layoutOf(fitted);
		if (thickness !== layout.thickness || room < 0) return null;
		const { track, thumb } = fitted.looks[state];
		const { channelTop, thumbTop } = layout;
		const drawn = drawTrack(
			track,
			{ channelTop, channel: fitted.channel },
			axis,
			length,
			thickness,
		);
		const at = Math.round(room * (axis === "x" ? value : 1 - value));
		const [x, y] = axis === "x" ? [at, thumbTop] : [thumbTop, at];
		layOver(drawn, thumb, x, y);
		return drawn;
	},
});

const PIXELATED = "image-rendering: pixelated";
const LAYER = ".classicySliderTrackLayer.classicySliderHasGhost";
const WEBKIT_TRACK = "::-webkit-slider-runnable-track";
const MOZ_TRACK = "::-moz-range-track";
const WEBKIT_THUMB = "::-webkit-slider-thumb";
const MOZ_THUMB = "::-moz-range-thumb";

const pixels = (length: number) => (length === 0 ? "0" : `${length}px`);

/** The stack around a slider that has ticks or a ghost, by its orientation. */
const stackOf = (axis: "x" | "y") =>
	axis === "x"
		? ".classicySliderStack:not(.classicySliderStackVertical)"
		: ".classicySliderStack.classicySliderStackVertical";

/**
 * A slider's rules. The scheme has a thumb for each direction, so nothing is
 * turned here, where the core and Platinum turn one thumb: a vertical thumb's
 * box is as wide as the thumb is across the track. Each place is the slider's
 * own, of `layoutOf`, the same way for every direction. Platinum's places, by
 * the theme's measurements, hold for a thumb of its proportions.
 */
function sliderRules(
	{ row, axis, indicator }: Slider,
	fitted: Fitted,
	scope: string,
	art: ArtStore,
): string {
	const { thumbAcross, channel, thumbRise, looks, ghost } = fitted;
	const { thickness, channelTop, thumbTop } = layoutOf(fitted);
	const across = axis === "x";
	const name = row.part.replace(".", "-");
	// From the input itself: the ghost carries the indicator's class too.
	const input = `input.classicySlider.classicySliderIndicator${indicator}${across ? ":not(.classicySliderInputVertical)" : ".classicySliderInputVertical"}`;
	const layer = `${stackOf(axis)}.classicySliderStackIndicator${indicator} ${LAYER}`;
	const write = (selector: string, declarations: string[]) =>
		rule(scope, selector, declarations);
	/** An engine's pseudo-element has a rule of its own: the other drops both. */
	const inBoth = (
		[webkit, moz]: readonly [string, string],
		selectorsOf: (pseudo: string) => string[],
		declarations: string[],
	) =>
		[webkit, moz]
			.map((pseudo) => write(selectorsOf(pseudo).join(", "), declarations))
			.join("");
	const TRACKS = [WEBKIT_TRACK, MOZ_TRACK] as const;
	const THUMBS = [WEBKIT_THUMB, MOZ_THUMB] as const;
	const sprite = (state: State) =>
		spriteDeclarations(looks[state].thumb, art, `${name}-thumb-${state}`, {
			size: false,
		});
	const trackOf = (state: State) =>
		sliceDeclarations(
			looks[state].track,
			art,
			state === "normal" ? `${name}-track` : `${name}-track-${state}`,
		);
	const track = trackOf("normal");
	const pressed = trackOf("pressed");
	const inactive = trackOf("disabled");
	/** The input held, or highlighted, which is drawn the same. */
	const held = (pseudo: string) => [
		`${input}:active${pseudo}`,
		`${input}.classicySliderHighlighted${pseudo}`,
	];
	const thumb = [
		...spriteDeclarations(looks.normal.thumb, art, `${name}-thumb-normal`),
		"border: 0",
		"box-shadow: none",
		PIXELATED,
	];
	const rise = thumbRise === 0 ? "0" : `-${thumbRise}px`;
	// Firefox centers the thumb on the channel, and rounds a place between two
	// pixels before it moves the thumb: its box then has a clear row more.
	const extra = (thumbAcross - channel) % 2;
	const shift = (thumbAcross + extra - channel) / 2 - thumbRise;

	return [
		// The browser centers the channel in the input: on whole pixels, so.
		write(input, [`${across ? "height" : "width"}: ${thickness}px`]),
		inBoth(TRACKS, (pseudo) => [input + pseudo], track),
		inBoth(TRACKS, held, pressed),
		inBoth(TRACKS, (pseudo) => [`${input}.disabled${pseudo}`], inactive),
		write(input + WEBKIT_THUMB, [
			...thumb,
			`margin: ${across ? `${rise} 0 0` : `0 0 0 ${rise}`}`,
			"transform: none",
		]),
		write(input + MOZ_THUMB, [
			...thumb,
			...(extra > 0
				? [`${across ? "height" : "width"}: ${thumbAcross + extra}px`]
				: []),
			`transform: translate${across ? "Y" : "X"}(${shift}px)`,
		]),
		inBoth(THUMBS, held, sprite("pressed")),
		inBoth(
			THUMBS,
			(pseudo) => [`${input}.disabled${pseudo}`],
			sprite("disabled"),
		),
		inBoth(TRACKS, (pseudo) => [`${layer} > ${input}${pseudo}`], [
			"background: none",
		]),
		write(`${layer}::before`, [
			...track,
			`${across ? "top" : "left"}: ${pixels(channelTop)}`,
		]),
		// The input is all of the layer that takes a press. A browser that cannot
		// read `:has()` drops the second rule, and shows a highlighted slider with
		// a ghost on the normal channel.
		write(`${layer}:active::before`, pressed),
		write(`${layer}:has(> .classicySliderHighlighted)::before`, pressed),
		write(`${layer}.disabled::before`, inactive),
		write(
			`${stackOf(axis)} .classicySliderGhost.classicySliderIndicator${indicator}`,
			[
				...spriteDeclarations(ghost, art, `${name}-ghost`),
				PIXELATED,
				"margin: 0",
				"transform: none",
				`${across ? "top" : "left"}: ${pixels(thumbTop)}`,
			],
		),
	].join("");
}

/** A tick's rules, on the stacks of the sliders that have it. */
function tickRules(
	{ row, axis }: Slider,
	indicators: string[],
	ticks: { normal: Image; inactive: Image },
	scope: string,
	art: ArtStore,
): string {
	const name = row.part.replace(".", "-");
	// The tick carries no direction, and the stack around it does.
	const selector = (state: string) =>
		indicators
			.map(
				(indicator) =>
					`${stackOf(axis)}.classicySliderStackIndicator${indicator} .classicySliderTicks${state} .classicySliderTick`,
			)
			.join(", ");
	return (
		rule(scope, selector(""), [
			...spriteDeclarations(ticks.normal, art, `${name}-tick`),
			PIXELATED,
			`${axis === "x" ? "margin-left" : "margin-bottom"}: ${-lengthOf(ticks.normal, axis) / 2}px`,
		]) +
		rule(
			scope,
			selector(".disabled"),
			spriteDeclarations(ticks.inactive, art, `${name}-tick-disabled`, {
				size: false,
			}),
		)
	);
}

/** The first slider of each orientation, whose art stands in for the others'. */
const baseOf = ({ axis }: Slider) =>
	SLIDERS.find((each) => each.axis === axis) as Slider;

async function convertSlider(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
	slider: Slider,
): Promise<Converted> {
	const { row, axis, variant, indicator } = slider;
	const { part } = row;
	const own = formsOf(source, row);
	const base = baseOf(slider).row;
	/** The slider's own form, or the one Kaleidoscope draws in its place. */
	const formOf = (name: string) => {
		const id = base.forms[name];
		if (own[name] || id === undefined) return own[name] ?? null;
		return formsOf(source, { ...base, forms: { [name]: id } })[name];
	};
	const notConverted = (reason: string): Converted => ({
		rules: { reset: "", scheme: "" },
		reports: [{ part, status: "not-converted", reason }],
		models: [],
		measurements: {},
	});
	const [track, thumbs] = [formOf("track"), formOf("thumbs")];
	if (!track || !thumbs) return notConverted(NO_ART);
	const anyLength = { length: 100, value: 0.5, state: "normal" } as const;
	if (!(await drawingOf(source, slider, anyLength)))
		return notConverted(NO_DRAWING);

	const recorded = ({ image, element }: typeof track) =>
		sliceFromRecord(image, element.slice ?? null);
	const fitted = await fitSlider(source, slider, thumbs.image, {
		normal: recorded(track),
		pressed: recorded(formOf("trackPressed") ?? track),
		disabled: recorded(formOf("trackInactive") ?? track),
	});
	const { thumbAlong, thumbAcross, channel, thumbRise } = fitted;

	// Kaleidoscope draws no ticks for a slider without a direction. Classicy
	// can, and takes those of the slider this one's art falls back to.
	const tick = variant === "nonDirectional" ? null : formOf("tick");
	const indicators =
		slider === baseOf(slider) ? [indicator, "Nondirectional"] : [indicator];
	return {
		rules: {
			reset: tick
				? rule(scope, ".classicySliderTicks.disabled", ["filter: none"])
				: "",
			scheme:
				sliderRules(slider, fitted, scope, art) +
				(tick
					? tickRules(
							slider,
							indicators,
							{
								normal: tick.image,
								inactive: (formOf("tickInactive") ?? tick).image,
							},
							scope,
							art,
						)
					: ""),
		},
		reports: [partReport(part, fitted.checks)],
		models: [modelOf(slider, fitted)],
		measurements: {
			slider: { thumbAlong, thumbAcross, channel, thumbRise },
			...(tick
				? {
						tick: {
							tickWidth: lengthOf(tick.image, axis),
							tickHeight: acrossOf(tick.image, axis),
						},
					}
				: {}),
		},
	};
}

/**
 * The scheme's six sliders. One that fails does not stop the others. A theme
 * has one size for every thumb and every channel: the first slider's.
 */
export const convertSliders: ConvertPart = async (
	source,
	scope,
	art,
): Promise<Converted> => {
	const converted: Converted[] = [];
	for (const slider of SLIDERS)
		converted.push(
			await guarded([slider.row.part], () =>
				convertSlider(source, scope, art, slider),
			),
		);
	const measured = converted.filter(({ measurements }) => measurements.slider);
	const unused = SLIDER_ROWS.flatMap((row) => unusedReports(source, row));
	const isTurned = SLIDERS.some(
		({ axis }, i) => axis === "y" && measured.includes(converted[i]),
	);
	if (measured.length === 0)
		return {
			rules: { reset: "", scheme: "" },
			reports: [...converted.flatMap(({ reports }) => reports), ...unused],
			models: [],
			measurements: {},
		};

	const sizes = measured[0].measurements.slider;
	// The rise is not among them: each slider's own rules place its thumb.
	const isThemes = ({ slider }: Converted["measurements"]) =>
		!slider ||
		["thumbAlong", "thumbAcross", "channel"].every(
			(name) => slider[name] === sizes[name],
		);
	const ticks = converted.find(({ measurements }) => measurements.tick);
	const shared = {
		reset:
			rule(scope, ".classicySlider.disabled", ["filter: none"]) +
			rule(scope, `${LAYER}.disabled::before`, ["filter: none"]),
		// The core's box of a thumb, which its drag, its ticks and its ghost read:
		// along the track first, and a vertical slider's track goes down.
		scheme: isTurned
			? rule(scope, ".classicySliderTrackGroupVertical", [
					"--slider-thumb-width: var(--slider-thumb-across)",
					"--slider-thumb-height: var(--slider-thumb-along)",
				])
			: "",
	};
	return {
		rules: mergeRules([
			shared,
			// The ticks' reset is the same in each, and is written once.
			{ reset: ticks?.rules.reset ?? "", scheme: "" },
			...converted.map(({ rules }) => ({ ...rules, reset: "" })),
		]),
		reports: [
			...converted.flatMap(({ reports, measurements }) =>
				isThemes(measurements)
					? reports
					: reports.map((report) => ({
							...report,
							status: "approximate" as const,
							reason: OTHER_SIZE,
						})),
			),
			...unused,
		],
		models: converted.flatMap(({ models }) => models),
		measurements: { slider: { ...sizes, ...ticks?.measurements.tick } },
	};
};
