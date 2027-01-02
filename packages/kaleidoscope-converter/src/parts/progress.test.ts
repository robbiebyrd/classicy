import { readFileSync } from "node:fs";
import {
	composeProgress,
	type ProgressOptions,
} from "@khawkins98/scriptoscope";
import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	it,
	vi,
} from "vitest";
import { ArtStore, scopeOf } from "../emit/sheet.ts";
import type { Converted } from "../parts.ts";
import {
	createImage,
	crop,
	dataUri,
	differingPixels,
	type Image,
	paste,
	type Rect,
} from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { fromDrawing } from "../screenColors.ts";
import { asDrawn, withoutElements } from "../testing/sources.ts";
import { PARTS } from "./index.ts";
import { convertProgress, PROGRESS_ROWS } from "./progress.ts";

/** Says which of Scriptoscope's drawings gets a pixel that is not its own. */
const spoiled = vi.hoisted(() => ({
	when: (_: ProgressOptions): boolean => false,
}));
/** Draws the bars in Scriptoscope's place, for a scheme unlike the fixture. */
const other = vi.hoisted(() => ({
	draw: null as null | ((options: ProgressOptions) => Image),
}));
vi.mock("@khawkins98/scriptoscope", async (original) => {
	const scriptoscope =
		await original<typeof import("@khawkins98/scriptoscope")>();
	return {
		...scriptoscope,
		async composeProgressFrame(
			...[theme, options = {}]: Parameters<
				typeof scriptoscope.composeProgressFrame
			>
		) {
			const frame = await scriptoscope.composeProgressFrame(theme, options);
			if (spoiled.when(options)) {
				const { width, data } = frame.buffer;
				data.set([1, 2, 3, 255], (width * 7 + 100) * 4);
			}
			if (other.draw) return { ...frame, buffer: asDrawn(other.draw(options)) };
			return frame;
		},
	};
});
afterEach(() => {
	spoiled.when = () => false;
	other.draw = null;
});

const ID = "kaleidoscope-test";
const scope = scopeOf(ID);
const BAR = ".classicyProgress progress";
const DONE = ".classicyProgressDeterminate progress";
const MOVING = ".classicyProgressIndeterminate progress";
const DIMMED = ".classicyWindowContentsDimmed";
const FILLS = ["::-webkit-progress-value", "::-moz-progress-bar"] as const;
/** A bar that is not known to be done. */
const PART_DONE = `${DONE}:not([max="100"][value="100"], [max="1"][value="1"])`;
/** What ends each engine's fill on a whole pixel. */
const WHOLE = {
	"::-webkit-progress-value":
		"box-sizing: border-box; margin-left: -0.5px; padding-left: 0.5px; background-origin: content-box; background-clip: content-box",
	"::-moz-progress-bar": "margin-right: 0.5px",
};
const NO_ART = "the scheme has no art for it";

let source: SchemeSource;
let converted: Converted;
beforeAll(async () => {
	source = await readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
	converted = await convertProgress(source, scope, new ArtStore());
});
afterAll(() => source.dispose());

const artOf = (id: number): Image => {
	const found = source.element(id);
	if (!found) throw new Error(`the scheme has no element ${id}`);
	return found.image;
};
const urlOf = (image: Image) => `url("${dataUri(image)}")`;

const rulesOf = (css: string) =>
	[...css.matchAll(/^(?!@)(.+?) \{ (.*) \}$/gm)].map(([, selector, body]) => ({
		selector,
		body,
	}));
/** The declarations of the one rule with this selector. */
const bodyIn = (css: string, selector: string) => {
	const found = rulesOf(css).filter(
		(each) => each.selector === `${scope} ${selector}`,
	);
	expect(found, selector).toHaveLength(1);
	return found[0].body;
};
const bodyOf = (selector: string, { rules }: Converted = converted) =>
	bodyIn(rules.scheme, selector);
const resetOf = (selector: string) => bodyIn(converted.rules.reset, selector);

/** The size and the pixels of the picture a rule draws. */
const pictureOf = (body: string) =>
	body.match(/url\("data:image\/png;base64,[^"]+"\)/)?.[0];

/** The steps of a pattern's rows 0 to 7, one below the other. */
const sheetOf = (first: number, steps: number, width: number): Image => {
	const sheet = createImage(width, 8 * steps);
	for (let step = 0; step < steps; step++) {
		const pattern = Object.values(source.loaded.manifest.patterns ?? {}).find(
			({ sourcePpatId }) => sourcePpatId === first + step,
		);
		const image = pattern && source.asset(pattern.asset);
		if (!image) throw new Error(`the scheme has no pattern ${first + step}`);
		// A pattern is laid as tiles from the corner of the bar's inside.
		for (let y = 0; y < 8; y += image.height)
			paste(
				sheet,
				crop(image, { x: 0, y: 0, w: width, h: 8 - y }),
				0,
				8 * step + y,
			);
	}
	return sheet;
};

/** The source without the patterns whose resource ids are given. */
const withoutPatterns = (ids: number[]): SchemeSource => ({
	...source,
	loaded: {
		...source.loaded,
		manifest: {
			...source.loaded.manifest,
			patterns: Object.fromEntries(
				Object.entries(source.loaded.manifest.patterns ?? {}).filter(
					([, { sourcePpatId = 0 }]) => !ids.includes(sourcePpatId),
				),
			),
		},
	},
});

const composed = async (options: Parameters<typeof composeProgress>[1]) =>
	fromDrawing(await composeProgress(source.owned, options));

describe("convertProgress", () => {
	it("converts the progress bar exactly", () => {
		expect(converted.reports[0]).toEqual({
			part: "progress",
			status: "exact",
			differingPixels: 0,
			checkedSizes: ["160x14", "233x14"],
		});
		expect(converted.measurements).toEqual({});
	});

	it("draws the frame and the track under the fill", () => {
		expect(resetOf(BAR)).toBe(
			"appearance: none; display: block; box-sizing: border-box; border: 0; border-radius: 0; box-shadow: none",
		);
		// The frame's corner, its edge and the inside, which is one color.
		const piece = (rect: Rect) =>
			urlOf(crop(artOf(-10080), rect)).replaceAll("$", "$$$$");
		const body = bodyOf(BAR);
		expect(body).toContain(
			`${piece({ x: 0, y: 0, w: 2, h: 2 })} 0 0 no-repeat`,
		);
		expect(body).toContain("/ calc(100% - 4px) 2px no-repeat");
		expect(body).toContain("/ calc(100% - 4px) calc(100% - 4px) no-repeat");
		expect(body).toMatch(/; padding: 3px$/);
		// The bar is on the element in both engines: Chromium has a second box.
		expect(resetOf(`${BAR}::-webkit-progress-bar`)).toBe(
			"background: none; border: 0; box-shadow: none; padding: 0",
		);
		expect(converted.rules.scheme).not.toContain("::-webkit-progress-bar");
		// Platinum's well.
		expect(resetOf(".classicyProgressDeterminate")).toBe(
			"padding: 0; background: none",
		);

		expect(resetOf(`${BAR}::-webkit-progress-value`)).toBe(
			"box-shadow: none; mask: none; animation: none; transition: none",
		);
		expect(resetOf(`${BAR}::-moz-progress-bar`)).toBe("box-shadow: none");
		const fill = createImage(216, 8);
		paste(fill, artOf(-10079), 0, 0);
		for (const each of FILLS)
			expect(bodyOf(`${DONE}${each}`)).toBe(
				`background: ${urlOf(fill)} 0 0 repeat; background-origin: border-box; background-clip: border-box; image-rendering: pixelated`,
			);
	});

	it("draws the frame and the track apart where no one picture holds both", async () => {
		// The frame's edges repeat every 17 pixels and the track's every 19, with
		// a cap of one at each end: together, only every 323.
		const drawInto = (
			image: Image,
			inset: number,
			colorOf: (x: number, y: number) => readonly number[] | null,
		) => {
			for (let y = inset; y < image.height - inset; y++)
				for (let x = inset; x < image.width - inset; x++) {
					const color = colorOf(x, y);
					if (color) image.data.set(color, (y * image.width + x) * 4);
				}
			return image;
		};
		const frameOf = (width: number) =>
			drawInto(createImage(width, 14), 0, (x, y) => {
				if (x < 2 || x >= width - 2) return [40, 40, 40, 255];
				return y < 2 || y >= 12 ? [10 * ((x - 2) % 17), 0, 0, 255] : null;
			});
		const barOf = (width: number, value: number) =>
			drawInto(frameOf(width), 2, (x) => {
				if (x < 2 + Math.floor((width - 4) * value)) return [0, 0, 200, 255];
				if (x === 2 || x === width - 3) return [90, 90, 90, 255];
				return [0, 10 * ((x - 3) % 19), 0, 255];
			});
		other.draw = ({ length = 0, value = 0 }) => barOf(length, value);
		const plain = withoutPatterns([-10080]);
		const frames = [-10080, -10077];
		const { reports, rules, models } = await convertProgress(
			{
				...plain,
				element(id) {
					const found = source.element(id);
					if (!found || !frames.includes(id)) return found;
					// A side of the art that would show in the bar, were it drawn.
					const image = drawInto(frameOf(21), 2, () => [255, 0, 0, 255]);
					const slice = { ...found.element.slice, corner: 2, tile: true };
					return {
						...found,
						image,
						element: { ...found.element, slice } as typeof found.element,
					};
				},
			},
			scope,
			new ArtStore(),
		);

		expect(reports[0]).toMatchObject({ status: "exact", differingPixels: 0 });
		for (const [state, value] of [
			["empty", 0],
			["full", 1],
			["emptyInactive", 0],
		] as const)
			expect(
				differingPixels(
					models[0].draw(state, 187, 14) as Image,
					barOf(187, value),
				),
				state,
			).toBe(0);
		// The track is on the frame, in the box that the padding leaves.
		const body = bodyIn(rules.scheme, ".classicyProgressDeterminate progress");
		const layers = body
			.replace(/^background: (.*?); .*$/s, "$1")
			.replaceAll(/url\("[^"]*"\)/g, "")
			.split(/, (?=\s)/)
			.map((layer) => layer.match(/(?:content|border)-box$/)?.[0]);
		expect(layers).toEqual([
			...Array(layers.indexOf("border-box")).fill("content-box"),
			// The four corners and the four edges, and no center.
			...Array(8).fill("border-box"),
		]);
		expect(layers[0]).toBe("content-box");
		expect(body).toMatch(/; image-rendering: pixelated; padding: 2px$/);
	});

	it("sets the bar's height, but for the startup screen's", () => {
		expect(
			bodyOf(
				".classicyProgress:not(.classicyStartupScreenProgress *) progress",
			),
		).toBe("height: 14px");
		// No other rule names a height.
		expect(converted.rules.reset).not.toMatch(/(?:^|[ ;])height:/m);
		expect(converted.rules.scheme.match(/ height: /g)).toHaveLength(1);
	});

	it("steps the indeterminate bar through the scheme's patterns", () => {
		expect(converted.reports[1]).toEqual({
			part: "progress.indeterminate",
			status: "exact",
			differingPixels: 0,
			checkedSizes: ["160x14", "233x14"],
		});
		const { scheme } = converted.rules;
		const keys = [0, 12.5, 25, 37.5, 50, 62.5, 75, 87.5].map(
			(at, step) =>
				`${at}% { --${ID}-progress-step: ${step === 0 ? "0" : -8 * step}px }`,
		);
		expect(scheme.match(/^@keyframes .*$/gm)?.[0]).toBe(
			`@keyframes ${ID}-progress { ${keys.join(" ")} }`,
		);
		expect(bodyOf(MOVING)).toBe(
			`animation: ${ID}-progress 1s step-end infinite`,
		);
		for (const each of FILLS)
			expect(bodyOf(`${MOVING}${each}`)).toBe(
				`background: ${urlOf(sheetOf(-10080, 8, 16))} repeat-x; background-position: 0 var(--${ID}-progress-step, 0); image-rendering: pixelated`,
			);
	});

	it("draws the inactive bar in an inactive window", () => {
		const { scheme } = converted.rules;
		const frame = bodyOf(`${DIMMED} ${BAR}`);
		expect(frame).toContain(
			`${urlOf(crop(artOf(-10077), { x: 0, y: 0, w: 2, h: 2 }))} 0 0 no-repeat`,
		);
		expect(frame).toMatch(/; padding: 3px$/);
		// Its tile is the first six columns.
		const fill = crop(artOf(-10076), { x: 0, y: 0, w: 6, h: 8 });
		for (const each of FILLS) {
			const body = bodyOf(`${DIMMED} ${DONE}${each}`);
			expect(body).toContain(`background: ${urlOf(fill)} 0 0 repeat;`);
		}
		// After every rule of the active bar, but for those that are for both.
		const selectors = rulesOf(scheme)
			.filter(({ selector }) => !selector.includes(PART_DONE))
			.map(({ selector }) => selector.includes(DIMMED));
		expect(selectors.lastIndexOf(false)).toBeLessThan(selectors.indexOf(true));
	});

	// One pixel of Scriptoscope's own drawing is changed, at one of the lengths
	// that nothing is fitted to: the model then differs there alone.
	it.each([
		["normal", false, "approximate", "exact"],
		["inactive", false, "approximate", "exact"],
		["normal", true, "exact", "approximate"],
		["inactive", true, "exact", "approximate"],
	] as const)("is exact only when both states are: %s, indeterminate %s", async (state, indeterminate, bar, moving) => {
		spoiled.when = (options) =>
			options.length === 233 &&
			options.state === state &&
			(indeterminate ? options.phase === 1 : options.value === 1);
		const { reports } = await convertProgress(source, scope, new ArtStore());
		expect(reports).toMatchObject([
			{ status: bar, differingPixels: bar === "exact" ? 0 : 1 },
			{ status: moving, differingPixels: moving === "exact" ? 0 : 1 },
		]);
	});

	it("checks a bar that is part done", async () => {
		spoiled.when = ({ length, state, value }) =>
			length === 233 && state === "normal" && value === 0.5;
		const { reports } = await convertProgress(source, scope, new ArtStore());
		expect(reports).toMatchObject([
			{ part: "progress", status: "approximate", differingPixels: 1 },
			{ part: "progress.indeterminate", status: "exact" },
		]);
	});

	it("fills whole pixels alone, as Kaleidoscope does", async () => {
		// The inside of 165 pixels is 159: a tenth of it is 15.9, and half 79.5.
		for (const [state, value] of [
			["tenth", 0.1],
			["half", 0.5],
		] as const)
			expect(converted.models[0].draw(state, 165, 14), state).toEqual(
				await composed({ length: 165, value }),
			);
		// A browser rounds the end of a fill, so each has half a pixel less.
		for (const each of FILLS)
			expect(bodyOf(`${PART_DONE}${each}`)).toBe(WHOLE[each]);
	});

	it("takes nothing off a bar that is done, nor off one on a high-density display", () => {
		const { scheme } = converted.rules;
		const [before, inside, after] = scheme.split(
			/@media \(resolution: 1dppx\) \{\n([^}]*\}\n[^}]*\}\n)\}\n/,
		);
		expect(rulesOf(inside).map(({ selector }) => selector)).toEqual(
			FILLS.map((each) => `${scope} ${PART_DONE}${each}`),
		);
		for (const css of [before, after])
			for (const whole of Object.values(WHOLE))
				expect(css).not.toContain(whole);
		// After the art of both states, which sets the same background box.
		for (const each of FILLS)
			expect(before).toContain(`${scope} ${DIMMED} ${DONE}${each} {`);
	});

	it("steps the inactive indeterminate bar through its own patterns", () => {
		const { scheme } = converted.rules;
		const all = scheme.match(/^@keyframes .*$/gm);
		// Eight patterns, of which two differ: the pattern is four pixels wide and
		// moves by two.
		expect(all).toHaveLength(2);
		expect(all?.[1]).toBe(
			`@keyframes ${ID}-progress-inactive { 0% { --${ID}-progress-step: 0px } 50% { --${ID}-progress-step: -8px } }`,
		);
		expect(bodyOf(`${DIMMED} ${MOVING}`)).toBe(
			`animation: ${ID}-progress-inactive 0.25s step-end infinite`,
		);
		for (const each of FILLS)
			expect(bodyOf(`${DIMMED} ${MOVING}${each}`)).toBe(
				`background: ${urlOf(sheetOf(-10072, 2, 4))} repeat-x; background-position: 0 var(--${ID}-progress-step, 0); image-rendering: pixelated`,
			);
	});

	it("names the keyframes of an id that starts with a digit", async () => {
		// A name in CSS may not start with one: the digit is escaped.
		const { rules } = await convertProgress(
			source,
			scopeOf("1138"),
			new ArtStore(),
		);
		expect(rules.scheme).toContain("@keyframes \\31 138-progress { 0% {");
		expect(rules.scheme).toContain(
			"animation: \\31 138-progress 1s step-end infinite",
		);
		expect(rules.scheme).toContain("--1138-progress-step: -8px");
	});

	it("keeps Platinum's bar where the scheme has no art for one", async () => {
		const none = await convertProgress(
			withoutElements(source, [-10080]),
			scope,
			new ArtStore(),
		);
		expect(none).toEqual({
			rules: { reset: "", scheme: "" },
			reports: ["progress", "progress.indeterminate"].map((part) => ({
				part,
				status: "not-converted",
				reason: NO_ART,
			})),
			models: [],
			measurements: {},
		});
	});

	it("keeps Platinum's indeterminate bar where the scheme has no patterns", async () => {
		const still = await convertProgress(
			withoutPatterns([-10080]),
			scope,
			new ArtStore(),
		);
		expect(still.reports).toEqual([
			converted.reports[0],
			{
				part: "progress.indeterminate",
				status: "not-converted",
				reason: NO_ART,
			},
		]);
		expect(still.models.map(({ part }) => part)).toEqual(["progress"]);
		// The rules are the determinate bar's alone.
		const { reset, scheme } = still.rules;
		expect(scheme).not.toContain("@keyframes");
		expect(reset + scheme).not.toContain(".classicyProgress progress");
		expect(
			pictureOf(bodyOf(".classicyProgressDeterminate progress", still)),
		).toBe(pictureOf(bodyOf(BAR)));
	});

	it("keeps Platinum's determinate bar where the scheme has no fill", async () => {
		const moving = await convertProgress(
			withoutElements(source, [-10079]),
			scope,
			new ArtStore(),
		);
		expect(moving.reports.map(({ status }) => status)).toEqual([
			"not-converted",
			"exact",
		]);
		expect(moving.rules.reset).not.toContain("Determinate");
		expect(moving.rules.scheme).not.toContain(".classicyProgress progress");
		// The bar's rule and the animation's are then on one selector.
		const [bar] = rulesOf(moving.rules.scheme).filter(
			({ selector }) => selector === `${scope} ${MOVING}`,
		);
		expect(pictureOf(bar.body)).toBe(pictureOf(bodyOf(BAR)));
	});
});

describe("the models of the bars", () => {
	it("draw each state as Scriptoscope does", async () => {
		const [bar, moving] = converted.models;
		expect(bar.part).toBe("progress");
		expect(bar.states).toEqual([
			"empty",
			"tenth",
			"half",
			"full",
			"emptyInactive",
			"tenthInactive",
			"halfInactive",
			"fullInactive",
		]);
		expect(moving.part).toBe("progress.indeterminate");
		expect(moving.states).toEqual(["normal", "inactive"]);
		for (const [{ draw }, state, options] of [
			[bar, "empty", { value: 0 }],
			[bar, "full", { value: 1 }],
			[bar, "emptyInactive", { value: 0, state: "inactive" }],
			[bar, "tenthInactive", { value: 0.1, state: "inactive" }],
			[bar, "fullInactive", { value: 1, state: "inactive" }],
			[moving, "normal", { indeterminate: true }],
			[moving, "inactive", { indeterminate: true, state: "inactive" }],
		] as const) {
			const drawn = draw(state, 187, 14);
			expect(
				drawn &&
					differingPixels(drawn, await composed({ length: 187, ...options })),
				state,
			).toBe(0);
		}
	});

	it("draw nothing for another state, another height or no room", () => {
		const [bar, moving] = converted.models;
		expect(bar.draw("normal", 160, 14)).toBeNull();
		expect(bar.draw("empty", 160, 12)).toBeNull();
		expect(moving.draw("normal", 5, 14)).toBeNull();
		expect(moving.draw("normal", 7, 14)).not.toBeNull();
	});
});

it("lists the two rows, and converts them with the other parts", () => {
	expect(PROGRESS_ROWS).toEqual([
		{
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
		},
		{ part: "progress.indeterminate", forms: {}, unused: {} },
	]);
	expect(PARTS).toContainEqual({
		rows: PROGRESS_ROWS,
		convert: convertProgress,
	});
});
