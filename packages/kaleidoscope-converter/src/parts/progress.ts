import { composeProgressFrame } from "@khawkins98/scriptoscope";
import type { Check } from "../check.ts";
import { rule, sliceDeclarations, sliceLayers } from "../emit/controlCss.ts";
import type { ArtStore } from "../emit/sheet.ts";
import { drawFill, layOver } from "../models/fills.ts";
import {
	drawNineSlice,
	fitNineSlice,
	type NineSlice,
	sliceFromRecord,
} from "../models/slice.ts";
import {
	type ConvertPart,
	type ElementRow,
	type Form,
	formsOf,
	guarded,
	type PartModel,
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
import { fromDrawing } from "../screenColors.ts";

const BAR: ElementRow = {
	part: "progress",
	forms: {
		frame: -10080,
		fill: -10079,
		track: -10078,
		frameInactive: -10077,
		fillInactive: -10076,
		trackInactive: -10075,
	},
	unused: {},
};

/** Its frame is the bar's, and its steps are patterns, which are no elements. */
const MOVING: ElementRow = {
	part: "progress.indeterminate",
	forms: {},
	unused: {},
};

/** The progress bars a scheme can draw, in the order of the report. */
export const PROGRESS_ROWS: readonly ElementRow[] = [BAR, MOVING];

/** The first of the active indeterminate bar's patterns, Kaleidoscope's id. */
const FIRST_PATTERN = -10080;

const NO_ART = "the scheme has no art for it";

const CHECK_LENGTHS = [160, 233] as const;
/** A bar is fitted at this length, or at its art's when that is longer. */
const FIT_LENGTH = 64;
/** Art longer than this is not looked at whole: a fit takes time by its size. */
const MOST_FIT_LENGTH = 256;
/** How much longer the second drawing is: few tiles are as long. */
const FIT_GROWTH = 31;
/** Long enough to see a pattern repeat: one is at most 128 pixels wide. */
const PATTERN_LENGTH = 300;
/** Where a pattern that is moved, and not replaced, comes round by. */
const MOST_STEPS = 64;
const STEPS_PER_SECOND = 8;

type State = "normal" | "inactive";
/** What is in a bar: how much of it is done, from 0 to 1, or a step. */
type Content = { value: number } | { step: number };

/**
 * How much is done in each bar that is checked. A track can be drawn for the
 * room beside the fill, which an empty bar and a full one do not show.
 */
const VALUES = { empty: 0, tenth: 0.1, half: 0.5, full: 1 };
type Insets = NineSlice["insets"];

const compose = async (
	{ owned }: SchemeSource,
	length: number,
	state: State,
	options: { value: number } | { indeterminate: true; phase: number },
) => {
	const { buffer, phase } = await composeProgressFrame(owned, {
		length,
		state,
		...options,
	});
	return { image: fromDrawing(buffer), phase };
};

const insideOf = (image: Image, { top, right, bottom, left }: Insets): Image =>
	crop(image, {
		x: left,
		y: top,
		w: image.width - left - right,
		h: image.height - top - bottom,
	});

/**
 * How far in from its sides a bar's inside lies: at the first pixel in which a
 * bar with nothing done and a bar with something in it differ. Kaleidoscope has
 * the same on both sides, and a fill can end in a column that looks like the
 * track's, so each side takes the smaller of the two, over several lengths.
 */
function insetsOf(pairs: { empty: Image; other: Image }[]): Insets | null {
	let [across, down] = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
	for (const { empty, other } of pairs) {
		const { width, height } = empty;
		for (let y = 0; y < height; y++)
			for (let x = 0; x < width; x++) {
				const pixel = { x, y, w: 1, h: 1 };
				if (equalImages(crop(empty, pixel), crop(other, pixel))) continue;
				across = Math.min(across, x, width - 1 - x);
				down = Math.min(down, y, height - 1 - y);
			}
	}
	return Number.isFinite(across)
		? { top: down, right: across, bottom: down, left: across }
		: null;
}

/** A picture twice, one below the other. */
function twice(image: Image): Image {
	const drawn = createImage(image.width, 2 * image.height);
	paste(drawn, image, 0, 0);
	paste(drawn, image, 0, image.height);
	return drawn;
}

/**
 * A bar with its middle row again and again. Scriptoscope draws one height, and
 * a host can set another: the frame's bottom then still lies at the bottom.
 */
function taller(image: Image): Image {
	const added = image.height - 1;
	const middle = Math.floor(image.height / 2);
	const drawn = createImage(image.width, image.height + added);
	for (let y = 0; y < drawn.height; y++) {
		const row = Math.max(Math.min(y, middle), y - added);
		paste(drawn, crop(image, { x: 0, y: row, w: image.width, h: 1 }), 0, y);
	}
	return drawn;
}

/** The steps of an indeterminate bar's inside, as the page lays them. */
interface Steps {
	/** The steps one below the other, each as high as the bar's inside. */
	sheet: Image;
	count: number;
}

/** A bar in one state. */
interface Look {
	/** The bar with nothing done, but for a track that has its own picture. */
	frame: NineSlice;
	/** The track in the bar's inside, where one picture cannot hold both. */
	track: NineSlice | null;
	insets: Insets;
	fill: NineSlice | null;
	steps: Steps | null;
}

/** The width after which every one of the pictures repeats. */
function periodOf(images: Image[]): number {
	const [{ width, height }] = images;
	const repeats = (period: number) =>
		images.every((image) =>
			equalImages(
				crop(image, { x: 0, y: 0, w: width - period, h: height }),
				crop(image, { x: period, y: 0, w: width - period, h: height }),
			),
		);
	for (let period = 1; 2 * period <= width; period++)
		if (repeats(period)) return period;
	return width;
}

/**
 * The drawings of an indeterminate bar until they come round. Scriptoscope
 * tells when a scheme's patterns have run out: it draws the first again, and
 * its phase is then not the one asked for. A scheme with one pattern has it
 * moved instead, and that comes round by itself.
 */
async function composeSteps(
	source: SchemeSource,
	state: State,
): Promise<Image[]> {
	const drawn: Image[] = [];
	let hasEnd = false;
	for (let phase = 0; phase < MOST_STEPS && !hasEnd; phase++) {
		const step = await compose(source, PATTERN_LENGTH, state, {
			indeterminate: true,
			phase,
		});
		hasEnd = step.phase !== phase;
		if (!hasEnd) drawn.push(step.image);
	}
	const isLoop = (count: number) =>
		(!hasEnd || drawn.length % count === 0) &&
		drawn.every((each, i) => equalImages(each, drawn[i % count]));
	const count = drawn.findIndex((_, i) => i > 0 && isLoop(i));
	return count < 0 ? drawn : drawn.slice(0, count);
}

function sheetOf(drawn: Image[], insets: Insets): Steps {
	const insides = drawn.map((image) => insideOf(image, insets));
	const width = periodOf(insides);
	const [{ height }] = insides;
	const sheet = createImage(width, height * insides.length);
	for (const [step, inside] of insides.entries())
		paste(
			sheet,
			crop(inside, { x: 0, y: 0, w: width, h: height }),
			0,
			step * height,
		);
	return { sheet, count: insides.length };
}

/** Fits a state of the bar, with the fill, the steps, or both. */
async function fitLook(
	source: SchemeSource,
	state: State,
	frame: Form,
	fill: Form | null,
	track: Form | null,
	hasPatterns: boolean,
): Promise<Look> {
	const length = Math.min(
		MOST_FIT_LENGTH,
		// The fill alone has art of some length, and lies within the frame.
		Math.max(FIT_LENGTH, frame.image.width, (fill?.image.width ?? 0) + 16),
	);
	const at = async (value: number) =>
		Promise.all(
			[length, length + FIT_GROWTH].map(
				async (each) => (await compose(source, each, state, { value })).image,
			),
		);
	const [empty, longerEmpty] = await at(0);
	const [full, longerFull] = await at(1);
	const steps = hasPatterns ? await composeSteps(source, state) : [];

	const { image: still } = await compose(source, PATTERN_LENGTH, state, {
		value: 0,
	});
	const insets = insetsOf([
		...steps.map((step) => ({ empty: still, other: step })),
		...(fill
			? [
					{ empty, other: full },
					{ empty: longerEmpty, other: longerFull },
				]
			: []),
	]);
	if (!insets) throw new Error("nothing shows in the bar");
	const recorded = ({ image, element }: Form) =>
		sliceFromRecord(image, element.slice ?? null);
	/** The slice of what is in the bar, or of its art where none fits. */
	const fitInside = (bar: Image, longer: Image, form: Form | null) => {
		const inside = insideOf(bar, insets);
		return (
			fitNineSlice(inside, insideOf(longer, insets), twice(inside)) ??
			(form && recorded(form))
		);
	};
	const whole = fitNineSlice(empty, longerEmpty, taller(empty));
	return {
		// The middle of the frame's art is not the bar's: Kaleidoscope draws the
		// four sides alone, and the track between them.
		frame: whole ?? { ...recorded(frame), center: "none" },
		track: whole ? null : fitInside(empty, longerEmpty, track),
		insets,
		fill: fill && fitInside(full, longerFull, fill),
		steps: steps.length > 0 ? sheetOf(steps, insets) : null,
	};
}

/** A bar with what is in it. A fill is of whole pixels, and never rounded up. */
function drawBar(
	{ frame, track, insets, fill, steps }: Look,
	content: Content,
	width: number,
	height: number,
): Image {
	const drawn = drawNineSlice(frame, width, height);
	const [w, h] = [
		width - insets.left - insets.right,
		height - insets.top - insets.bottom,
	];
	if (track)
		layOver(drawn, drawNineSlice(track, w, h), insets.left, insets.top);
	const done = "value" in content ? Math.floor(w * content.value) : 0;
	if (done > 0 && fill)
		layOver(drawn, drawNineSlice(fill, done, h), insets.left, insets.top);
	if ("step" in content && steps) {
		const { sheet, count } = steps;
		const step = crop(sheet, {
			x: 0,
			y: (content.step * sheet.height) / count,
			w: sheet.width,
			h: sheet.height / count,
		});
		const pattern = { image: step, mode: "tile", period: step.width } as const;
		layOver(drawn, drawFill(pattern, w, h, "x"), insets.left, insets.top);
	}
	return drawn;
}

/** The checks of a state's fill, or of its steps, at each length. */
async function checkLook(
	source: SchemeSource,
	state: State,
	look: Look,
	contents: Content[],
): Promise<Check[]> {
	const checks: Check[] = [];
	for (const content of contents)
		for (const length of CHECK_LENGTHS) {
			const { image } = await compose(
				source,
				length,
				state,
				"step" in content
					? { indeterminate: true, phase: content.step }
					: content,
			);
			const { width, height } = image;
			const differing = differingPixels(
				drawBar(look, content, width, height),
				image,
			);
			checks.push({
				status: differing === 0 ? "exact" : "approximate",
				differingPixels: differing,
				checkedSizes: [`${width}x${height}`],
			});
		}
	return checks;
}

/** The package's id, which the scope holds. */
const idOf = (scope: string): string =>
	scope.match(/\[data-classicy-appearance="([^"]*)"\]/)?.[1] ?? "";
/** A name in CSS cannot start with a digit: such a digit is written by number. */
const nameOf = (name: string): string =>
	name.replace(/^\d/, (digit) => `\\3${digit} `);

const WRAPPER = ".classicyProgress";
const DIMMED = ".classicyWindowContentsDimmed";
const WEBKIT_FILL = "::-webkit-progress-value";
const MOZ_FILL = "::-moz-progress-bar";
/** The startup screen's bar has a size of its own. */
const NOT_STARTUP = ":not(.classicyStartupScreenProgress *)";

/**
 * What ends a fill on a whole pixel, and never past what is done. A browser
 * rounds the end of a box: with half a pixel less it has the floor. Chromium's
 * box is moved, and paints from where it was; Firefox takes the margin off the
 * box's own width.
 */
const WHOLE_PIXELS = {
	[WEBKIT_FILL]: [
		"box-sizing: border-box",
		"margin-left: -0.5px",
		"padding-left: 0.5px",
		"background-origin: content-box",
		"background-clip: content-box",
	],
	[MOZ_FILL]: ["margin-right: 0.5px"],
};
/**
 * A bar that is done, of the core's default `max` or of a fraction. CSS cannot
 * compare two attributes: a bar that is done at another `max` is not known.
 */
const DONE = '[max="100"][value="100"], [max="1"][value="1"]';

/**
 * The rules that end a fill on a whole pixel, after the art of both states,
 * whose background box they replace. Not for a bar that is done: one whose width
 * has a fraction would end a pixel short. Not where a pixel of the page is not
 * one of the display: half of one shows there, and the end is on the display's
 * pixels as it is.
 */
const wholePixelRules = (scope: string): string => {
	const bar = `${WRAPPER}Determinate progress:not(${DONE})`;
	const rules = Object.entries(WHOLE_PIXELS).map(([pseudo, whole]) =>
		rule(scope, bar + pseudo, whole),
	);
	return `@media (resolution: 1dppx) {\n${rules.join("")}}\n`;
};

const px = (length: number) => (length === 0 ? "0" : `${length}px`);

function paddingOf({ top, right, bottom, left }: Insets): string {
	const sides = [top, right, bottom, left];
	return sides.every((side) => side === top)
		? px(top)
		: sides.map(px).join(" ");
}

/** The rules of a state, on the bars of `bars`. */
function lookRules(
	{ frame, track, insets, fill, steps }: Look,
	state: State,
	bars: { determinate: boolean; indeterminate: boolean; wrapper: string },
	scope: string,
	art: ArtStore,
): string {
	const inactive = state === "inactive";
	const under = inactive ? `${DIMMED} ` : "";
	const name = inactive ? "progress-inactive" : "progress";
	const bar = `${under}${bars.wrapper} progress`;
	const moving = `${under}${WRAPPER}Indeterminate progress`;
	// The track lies on the frame, in the box that the padding leaves.
	const background = track
		? [
				`background: ${[
					...sliceLayers(track, art, `${name}-track`).map(
						(layer) => `${layer} content-box`,
					),
					...sliceLayers(frame, art, `${name}-frame`).map(
						(layer) => `${layer} border-box`,
					),
				].join(", ")}`,
				"image-rendering: pixelated",
			]
		: sliceDeclarations(frame, art, `${name}-frame`);
	const css = [
		rule(scope, bar, [...background, `padding: ${paddingOf(insets)}`]),
	];
	// Each engine's fill has a rule of its own: the other drops both.
	if (bars.determinate && fill) {
		const done = `${under}${WRAPPER}Determinate progress`;
		const drawn = sliceDeclarations(fill, art, `${name}-fill`);
		for (const pseudo of [WEBKIT_FILL, MOZ_FILL])
			css.push(rule(scope, done + pseudo, drawn));
	}
	if (bars.indeterminate && steps) {
		const { sheet, count } = steps;
		const keyframes = nameOf(`${idOf(scope)}-${name}`);
		const step = `--${idOf(scope)}-progress-step`;
		const keys = Array.from({ length: count }, (_, i) => {
			const top = i === 0 ? 0 : (-i * sheet.height) / count;
			return `${(100 * i) / count}% { ${step}: ${top}px }`;
		});
		css.push(
			`@keyframes ${keyframes} { ${keys.join(" ")} }\n`,
			rule(scope, moving, [
				`animation: ${keyframes} ${count / STEPS_PER_SECOND}s step-end infinite`,
			]),
			...[WEBKIT_FILL, MOZ_FILL].map((pseudo) =>
				rule(scope, moving + pseudo, [
					`background: ${art.add(`${name}-steps`, sheet)} repeat-x`,
					`background-position: 0 var(${step}, 0)`,
					"image-rendering: pixelated",
				]),
			),
		);
	}
	return css.join("");
}

/** Takes away what Platinum and the core draw on the bars of `wrapper`. */
const resetRules = (
	wrapper: string,
	determinate: boolean,
	scope: string,
): string =>
	[
		// The well that Platinum draws around the bar.
		determinate
			? rule(scope, `${WRAPPER}Determinate`, ["padding: 0", "background: none"])
			: "",
		rule(scope, `${wrapper} progress`, [
			"appearance: none",
			"display: block",
			"box-sizing: border-box",
			"border: 0",
			"border-radius: 0",
			"box-shadow: none",
		]),
		// Chromium's box around the fill. The bar is on the element, as Firefox has
		// no such box.
		rule(scope, `${wrapper} progress::-webkit-progress-bar`, [
			"background: none",
			"border: 0",
			"box-shadow: none",
			"padding: 0",
		]),
		rule(scope, `${wrapper} progress${WEBKIT_FILL}`, [
			"box-shadow: none",
			"mask: none",
			"animation: none",
			"transition: none",
		]),
		rule(scope, `${wrapper} progress${MOZ_FILL}`, ["box-shadow: none"]),
	].join("");

/**
 * The scheme's progress bars. A bar has the frame, with the track in it, as its
 * background, and the fill or the moving pattern on the engine's own fill.
 */
const convertBars: ConvertPart = async (source, scope, art) => {
	const forms = formsOf(source, BAR);
	const patterns = Object.values(source.loaded.manifest.patterns ?? {});
	const { frame, fill } = forms;
	const determinate = Boolean(frame && fill);
	const indeterminate = Boolean(
		frame &&
			patterns.some(({ sourcePpatId }) => sourcePpatId === FIRST_PATTERN),
	);
	const missing = ({ part }: ElementRow): PartReport => ({
		part,
		status: "not-converted",
		reason: NO_ART,
	});
	if (!frame || !(determinate || indeterminate))
		return {
			rules: { reset: "", scheme: "" },
			reports: PROGRESS_ROWS.map(missing),
			models: [],
			measurements: {},
		};

	const looks: Record<State, Look> = {
		normal: await fitLook(
			source,
			"normal",
			frame,
			fill,
			forms.track,
			indeterminate,
		),
		// Scriptoscope draws the active art for a scheme without inactive art.
		inactive: await fitLook(
			source,
			"inactive",
			forms.frameInactive ?? frame,
			fill && (forms.fillInactive ?? fill),
			forms.trackInactive ?? forms.track,
			indeterminate,
		),
	};
	const states: State[] = ["normal", "inactive"];
	const checksOf = async (contentsOf: (look: Look) => Content[]) => {
		const checks: Check[] = [];
		for (const state of states)
			checks.push(
				...(await checkLook(
					source,
					state,
					looks[state],
					contentsOf(looks[state]),
				)),
			);
		return checks;
	};
	const reports = [
		determinate
			? partReport(
					BAR.part,
					await checksOf(() =>
						Object.values(VALUES).map((value) => ({ value })),
					),
				)
			: missing(BAR),
		indeterminate
			? partReport(
					MOVING.part,
					await checksOf(({ steps }) => [
						...Array.from({ length: steps?.count ?? 0 }, (_, step) => ({
							step,
						})),
					]),
				)
			: missing(MOVING),
	];

	const { height } = (await compose(source, FIT_LENGTH, "normal", { value: 0 }))
		.image;
	const modelOf = (
		part: string,
		drawn: Record<string, [State, Content]>,
	): PartModel => ({
		part,
		states: Object.keys(drawn),
		draw(name, w, h) {
			if (!Object.hasOwn(drawn, name) || h !== height) return null;
			const [state, content] = drawn[name];
			const { left, right } = looks[state].insets;
			return w > left + right ? drawBar(looks[state], content, w, h) : null;
		},
	});

	const both = determinate && indeterminate;
	const wrapper = both
		? WRAPPER
		: `${WRAPPER}${determinate ? "Determinate" : "Indeterminate"}`;
	const bars = { determinate, indeterminate, wrapper };
	return {
		rules: {
			reset: resetRules(wrapper, determinate, scope),
			scheme: [
				rule(scope, `${wrapper}${NOT_STARTUP} progress`, [
					`height: ${height}px`,
				]),
				...states.map((state) =>
					lookRules(looks[state], state, bars, scope, art),
				),
				determinate ? wholePixelRules(scope) : "",
			].join(""),
		},
		reports,
		models: [
			...(determinate
				? [
						modelOf(
							BAR.part,
							Object.fromEntries(
								states.flatMap((state) =>
									Object.entries(VALUES).map(([name, value]) => [
										state === "inactive" ? `${name}Inactive` : name,
										[state, { value }],
									]),
								),
							),
						),
					]
				: []),
			...(indeterminate
				? [
						// The first step, where the animation starts.
						modelOf(MOVING.part, {
							normal: ["normal", { step: 0 }],
							inactive: ["inactive", { step: 0 }],
						}),
					]
				: []),
		],
		measurements: {},
	};
};

export const convertProgress: ConvertPart = (source, scope, art) =>
	guarded(
		PROGRESS_ROWS.map(({ part }) => part),
		() => convertBars(source, scope, art),
	);
