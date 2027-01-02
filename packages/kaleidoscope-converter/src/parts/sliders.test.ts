import { readFileSync } from "node:fs";
import { composeSlider, type SliderOptions } from "@khawkins98/scriptoscope";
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
import { layOver } from "../models/fills.ts";
import type { Converted } from "../parts.ts";
import {
	createImage,
	crop,
	dataUri,
	differingPixels,
	equalImages,
	type Image,
	paste,
	type Rect,
} from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { fromDrawing } from "../screenColors.ts";
import { asDrawn, withoutElements } from "../testing/sources.ts";
import { PARTS } from "./index.ts";
import { convertSliders, SLIDER_ROWS } from "./sliders.ts";

/** Draws the sliders in Scriptoscope's place, for a scheme unlike the fixture. */
const other = vi.hoisted(() => ({
	draw: null as null | ((options: SliderOptions) => Image | null),
}));
vi.mock("@khawkins98/scriptoscope", async (original) => {
	const scriptoscope =
		await original<typeof import("@khawkins98/scriptoscope")>();
	return {
		...scriptoscope,
		composeSlider: async (
			...[theme, options = {}]: Parameters<typeof scriptoscope.composeSlider>
		) => {
			const drawn = other.draw?.(options);
			return drawn
				? asDrawn(drawn)
				: scriptoscope.composeSlider(theme, options);
		},
	};
});
afterEach(() => {
	other.draw = null;
});

const scope = scopeOf("kaleidoscope-test");

const HORIZONTAL = ":not(.classicySliderInputVertical)";
const VERTICAL = ".classicySliderInputVertical";
const FLAT_STACK = ".classicySliderStack:not(.classicySliderStackVertical)";
const TALL_STACK = ".classicySliderStack.classicySliderStackVertical";
const LAYER = ".classicySliderTrackLayer.classicySliderHasGhost";
const ENGINES = ["-webkit-slider-thumb", "-moz-range-thumb"] as const;
const TRACKS = ["-webkit-slider-runnable-track", "-moz-range-track"] as const;

/** The six sliders, in the order of the part table. */
const SLIDERS = [
	["slider.down", "Down", "horizontal", "pointsDownOrRight", -10141],
	["slider.up", "Up", "horizontal", "pointsUpOrLeft", -10135],
	[
		"slider.horizontal",
		"Nondirectional",
		"horizontal",
		"nonDirectional",
		-10129,
	],
	["slider.right", "Right", "vertical", "pointsDownOrRight", -10125],
	["slider.left", "Left", "vertical", "pointsUpOrLeft", -10119],
	["slider.vertical", "Nondirectional", "vertical", "nonDirectional", -10113],
] as const;

const inputOf = (indicator: string, orientation: string) =>
	`input.classicySlider.classicySliderIndicator${indicator}${orientation === "horizontal" ? HORIZONTAL : VERTICAL}`;
const DOWN = inputOf("Down", "horizontal");
const LEFT = inputOf("Left", "vertical");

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
	converted = await convertSliders(source, scope, new ArtStore());
});
afterAll(() => source.dispose());

const artOf = (id: number): Image => {
	const found = source.element(id);
	if (!found) throw new Error(`the scheme has no element ${id}`);
	return found.image;
};
const urlOf = (image: Image) => `url("${dataUri(image)}")`;
/** A piece as Scriptoscope draws it: the art has colors under clear pixels. */
const pieceOf = (id: number, rect: Rect) => {
	const drawn = createImage(rect.w, rect.h);
	layOver(drawn, crop(artOf(id), rect), 0, 0);
	return urlOf(drawn);
};

/** One of the four thumbs of an art: disabled, normal, pressed, ghost. */
const cellOf = (id: number, cell: number, orientation: string): Image =>
	crop(
		artOf(id),
		orientation === "horizontal"
			? { x: 0, y: 16 * cell, w: 15, h: 16 }
			: { x: 16 * cell, y: 0, w: 16, h: 15 },
	);

const rulesOf = (css: string) =>
	[...css.matchAll(/^(.+?) \{ (.*) \}$/gm)].map(([, selector, body]) => ({
		selector,
		body,
	}));

/** The declarations of the one rule with this selector. */
const bodyIn = (css: string, selector: string) => {
	const wanted = selector
		.split(/, (?=[^)]*(?:\(|$))/)
		.map((each) => `${scope} ${each}`)
		.join(", ");
	const found = rulesOf(css).filter((each) => each.selector === wanted);
	expect(found, selector).toHaveLength(1);
	return found[0].body;
};
const bodyOf = (selector: string, { rules }: Converted = converted) =>
	bodyIn(rules.scheme, selector);
const resetOf = (selector: string) => bodyIn(converted.rules.reset, selector);

const sprite = (image: Image) =>
	`background: ${urlOf(image)} no-repeat; background-origin: border-box`;

/** The source with another picture for one element; `owned` stays as it is. */
const withArt = (
	id: number,
	change: (image: Image) => Image,
): SchemeSource => ({
	...source,
	element(wanted) {
		const found = source.element(wanted);
		return found && wanted === id
			? { ...found, image: change(found.image) }
			: found;
	},
});
const withDot =
	(x: number, y: number) =>
	(image: Image): Image => {
		const dot = createImage(1, 1);
		dot.data.set([1, 2, 3, 255]);
		paste(image, dot, x, y);
		return image;
	};

const COLORS = {
	normal: [10, 20, 30, 255],
	pressed: [200, 0, 0, 255],
	disabled: [150, 150, 150, 255],
};
type Color = readonly number[];
const filled = (width: number, height: number, color: Color): Image => {
	const image = createImage(width, height);
	for (let i = 0; i < image.data.length; i += 4) image.data.set(color, i);
	return image;
};
/** The picture of a channel of one color, as the rules have it. */
const colorUrl = (state: keyof typeof COLORS) =>
	urlOf(filled(1, 1, COLORS[state]));

/**
 * A scheme with the fixture's thumbs whose channel is of another color in each
 * state, `channel` pixels thick and `rise` from the start of the thumb's sixteen.
 */
const channelAt =
	(placeOf: (variant: string) => { rise: number; channel: number }) =>
	({
		orientation = "horizontal",
		variant = "nonDirectional",
		length = 120,
		value = 0.5,
		state = "normal",
	}: SliderOptions): Image => {
		const across = orientation === "horizontal";
		const { rise, channel } = placeOf(variant);
		const drawn = across ? createImage(length, 16) : createImage(16, length);
		const track = across ? [length, channel] : [channel, length];
		paste(
			drawn,
			filled(track[0], track[1], COLORS[state as keyof typeof COLORS]),
			across ? 0 : rise,
			across ? rise : 0,
		);
		const slider = SLIDERS.find(
			([, , axis, direction]) => axis === orientation && direction === variant,
		);
		if (!slider) throw new Error("no such slider");
		const cell = { disabled: 0, normal: 1, pressed: 2 }[state as string] ?? 1;
		const at = Math.round((length - 15) * (across ? value : 1 - value));
		layOver(
			drawn,
			cellOf(slider[4], cell, orientation),
			across ? at : 0,
			across ? 0 : at,
		);
		return drawn;
	};
const convertOther = (draw: (options: SliderOptions) => Image) => {
	other.draw = draw;
	return convertSliders(source, scope, new ArtStore());
};

describe("convertSliders", () => {
	it("converts the six sliders exactly", () => {
		expect(converted.reports).toEqual(
			SLIDERS.map(([part, , orientation]) => ({
				part,
				status: "exact",
				differingPixels: 0,
				checkedSizes:
					orientation === "horizontal"
						? ["120x16", "201x16"]
						: ["16x120", "16x201"],
			})),
		);
	});

	// One pixel of one thumb is changed, and Scriptoscope still draws the
	// scheme's own: it differs once at each of the two lengths.
	it.each([
		["disabled", 0],
		["normal", 1],
		["pressed", 2],
	])("checks the %s thumb", async (_, cell) => {
		const changed = withArt(-10141, withDot(7, 16 * cell + 6));
		const { reports } = await convertSliders(changed, scope, new ArtStore());
		expect(reports[0]).toEqual({
			part: "slider.down",
			status: "approximate",
			differingPixels: 2,
			checkedSizes: ["120x16", "201x16"],
		});
		expect(reports[1].status).toBe("exact");
	});

	it("finds each thumb in the sheet", () => {
		for (const [part, indicator, orientation, , thumbs] of SLIDERS) {
			const input = inputOf(indicator, orientation);
			const shows = (selector: string, cell: number) =>
				expect(bodyOf(selector), `${part} ${cell}`).toContain(
					sprite(cellOf(thumbs, cell, orientation)),
				);
			for (const thumb of ENGINES) {
				shows(`${input}::${thumb}`, 1);
				shows(
					`${input}:active::${thumb}, ${input}.classicySliderHighlighted::${thumb}`,
					2,
				);
				shows(`${input}.disabled::${thumb}`, 0);
			}
			shows(
				`${orientation === "horizontal" ? FLAT_STACK : TALL_STACK} .classicySliderGhost.classicySliderIndicator${indicator}`,
				3,
			);
		}
	});

	it("takes the last thumb left for the ghost, whatever the order", async () => {
		// The normal and the disabled thumb have changed places.
		const swapped = withArt(-10141, (image) => {
			const [first, second] = [0, 1].map((cell) =>
				crop(image, { x: 0, y: 16 * cell, w: 15, h: 16 }),
			);
			paste(image, second, 0, 0);
			paste(image, first, 0, 16);
			return image;
		});
		const other = await convertSliders(swapped, scope, new ArtStore());
		expect(other.reports[0].status).toBe("exact");
		expect(other.rules).toEqual(converted.rules);
	});

	it("writes one rule for each engine's thumb", () => {
		const { reset, scheme } = converted.rules;
		for (const { selector } of [...rulesOf(reset), ...rulesOf(scheme)])
			expect(
				selector.includes("::-webkit-") && selector.includes("::-moz-"),
				selector,
			).toBe(false);

		const box = "border: 0; box-shadow: none; image-rendering: pixelated";
		expect(bodyOf(`${DOWN}::-webkit-slider-thumb`)).toBe(
			`${sprite(cellOf(-10141, 1, "horizontal"))}; width: 15px; height: 16px; ${box}; margin: -4px 0 0; transform: none`,
		);
		expect(bodyOf(`${DOWN}::-moz-range-thumb`)).toBe(
			`${sprite(cellOf(-10141, 1, "horizontal"))}; width: 15px; height: 16px; ${box}; transform: translateY(0px)`,
		);
		expect(bodyOf(`${LEFT}::-webkit-slider-thumb`)).toBe(
			`${sprite(cellOf(-10119, 1, "vertical"))}; width: 16px; height: 15px; ${box}; margin: 0 0 0 -4px; transform: none`,
		);
		expect(bodyOf(`${LEFT}::-moz-range-thumb`)).toBe(
			`${sprite(cellOf(-10119, 1, "vertical"))}; width: 16px; height: 15px; ${box}; transform: translateX(0px)`,
		);
		for (const [, indicator, orientation] of SLIDERS)
			expect(
				bodyOf(
					`${orientation === "horizontal" ? FLAT_STACK : TALL_STACK} .classicySliderGhost.classicySliderIndicator${indicator}`,
				),
			).toContain("transform: none");
	});

	it("maps the five thumb shapes", () => {
		const selectors = rulesOf(converted.rules.scheme).flatMap(({ selector }) =>
			selector.split(", ").map((each) => each.replace(`${scope} `, "")),
		);
		const thumbs = selectors.filter((selector) => selector.endsWith("-thumb"));
		// Normal, pressed, highlighted and disabled, in two engines.
		expect(thumbs).toHaveLength(6 * 4 * 2);
		for (const selector of thumbs)
			expect(selector.startsWith("input.classicySlider."), selector).toBe(true);
		expect([
			...new Set(
				thumbs.map(
					(selector) =>
						selector.match(
							/^input\.classicySlider\.classicySliderIndicator(\w+(?::not\(\.classicySliderInputVertical\)|\.classicySliderInputVertical))/,
						)?.[1],
				),
			),
		]).toEqual([
			`Down${HORIZONTAL}`,
			`Up${HORIZONTAL}`,
			`Nondirectional${HORIZONTAL}`,
			`Right${VERTICAL}`,
			`Left${VERTICAL}`,
			`Nondirectional${VERTICAL}`,
		]);
	});

	it("sets the thumb and the channel through the theme", () => {
		expect(converted.measurements).toEqual({
			slider: {
				thumbAlong: 15,
				thumbAcross: 16,
				channel: 8,
				thumbRise: 4,
				tickWidth: 1,
				tickHeight: 4,
			},
		});
		// Nothing is turned, so the box of a vertical thumb is turned instead:
		// the core's drag, its ticks and its ghost read it.
		expect(bodyOf(".classicySliderTrackGroupVertical")).toBe(
			"--slider-thumb-width: var(--slider-thumb-across); --slider-thumb-height: var(--slider-thumb-along)",
		);
		// The channel is centered in its input: on whole pixels, with the thumb's
		// rise on each side of it.
		expect(bodyOf(DOWN)).toBe("height: 16px");
		expect(bodyOf(LEFT)).toBe("width: 16px");
	});

	it("undoes the dimming filter", () => {
		for (const selector of [
			".classicySlider.disabled",
			".classicySliderTicks.disabled",
			`${LAYER}.disabled::before`,
		])
			expect(resetOf(selector)).toBe("filter: none");
		for (const track of TRACKS) {
			const body = bodyOf(`${DOWN}.disabled::${track}`);
			expect(body).toContain(pieceOf(-10144, { x: 0, y: 0, w: 1, h: 1 }));
			expect(body).toContain(pieceOf(-10144, { x: 2, y: 0, w: 1, h: 8 }));
		}
	});

	it("draws the pressed thumb for a highlighted slider", () => {
		for (const thumb of ENGINES)
			expect(
				bodyOf(
					`${DOWN}:active::${thumb}, ${DOWN}.classicySliderHighlighted::${thumb}`,
				),
			).toBe(sprite(cellOf(-10141, 2, "horizontal")));
		// A highlighted slider can be disabled, and is then drawn so.
		const selectors = rulesOf(converted.rules.scheme).map(
			({ selector }) => selector,
		);
		const at = (part: string) =>
			selectors.findIndex(
				(each) =>
					each.includes(`${DOWN}${part}`) &&
					each.endsWith("::-webkit-slider-thumb"),
			);
		expect(at(".disabled")).toBeGreaterThan(at(".classicySliderHighlighted"));
	});

	it("draws the channel on the track", () => {
		// The two ends are one color each, and the middle is a column of eight.
		const ends = [4, 0].map((x) => pieceOf(-10143, { x, y: 0, w: 1, h: 1 }));
		const column = pieceOf(-10143, { x: 2, y: 0, w: 1, h: 8 });
		const box =
			"background-origin: border-box; background-clip: border-box; image-rendering: pixelated";
		for (const track of TRACKS)
			expect(bodyOf(`${DOWN}::${track}`)).toBe(
				`background: ${ends[0]} 100% 0 / 1px 100% no-repeat, ${ends[1]} 0 0 / 1px 100% no-repeat, ${column} 1px 0 repeat; ${box}`,
			);
		const [top, bottom] = [0, 4].map((y) =>
			pieceOf(-10121, { x: 0, y, w: 1, h: 1 }),
		);
		const row = pieceOf(-10121, { x: 0, y: 2, w: 8, h: 1 });
		for (const track of TRACKS)
			expect(bodyOf(`${LEFT}::${track}`)).toBe(
				`background: ${top} 0 0 / 100% 1px no-repeat, ${bottom} 0 100% / 100% 1px no-repeat, ${row} 0 1px repeat; ${box}`,
			);
	});

	it("draws the channel of a slider with a ghost on its layer", () => {
		for (const [, indicator, orientation] of SLIDERS) {
			const input = inputOf(indicator, orientation);
			const flat = orientation === "horizontal";
			const stack = `${flat ? FLAT_STACK : TALL_STACK}.classicySliderStackIndicator${indicator}`;
			const channel = `${stack} ${LAYER}`;
			const place = flat ? "top: 4px" : "left: 4px";
			for (const track of TRACKS) {
				expect(bodyOf(`${channel} > ${input}::${track}`)).toBe(
					"background: none",
				);
				// The same art, below the ghost.
				expect(bodyOf(`${channel}::before`)).toBe(
					`${bodyOf(`${input}::${track}`)}; ${place}`,
				);
				expect(bodyOf(`${channel}.disabled::before`)).toBe(
					bodyOf(`${input}.disabled::${track}`),
				);
			}
		}
	});

	it("draws the pressed track with the pressed thumb", async () => {
		const pressed = await convertOther(
			channelAt(() => ({ rise: 4, channel: 8 })),
		);
		expect(pressed.reports.map(({ status }) => status)).toEqual(
			SLIDERS.map(() => "exact"),
		);
		const selectors = rulesOf(pressed.rules.scheme).map(({ selector }) =>
			selector.replaceAll(`${scope} `, ""),
		);
		for (const [i, [, indicator, orientation]] of SLIDERS.entries()) {
			const input = inputOf(indicator, orientation);
			const flat = orientation === "horizontal";
			const layer = `${flat ? FLAT_STACK : TALL_STACK}.classicySliderStackIndicator${indicator} ${LAYER}`;
			for (const track of TRACKS) {
				const held = `${input}:active::${track}, ${input}.classicySliderHighlighted::${track}`;
				const body = bodyOf(held, pressed);
				expect(body).toContain(colorUrl("pressed"));
				expect(bodyOf(`${input}::${track}`, pressed)).toContain(
					colorUrl("normal"),
				);
				// On the layer of a slider with a ghost too.
				const onLayer = [
					`${layer}:active::before`,
					`${layer}:has(> .classicySliderHighlighted)::before`,
				];
				for (const selector of onLayer)
					expect(bodyOf(selector, pressed)).toBe(body);
				// A highlighted slider can be disabled, and is then drawn so.
				expect(
					selectors.indexOf(`${input}.disabled::${track}`),
				).toBeGreaterThan(selectors.indexOf(held));
				for (const selector of onLayer)
					expect(
						selectors.indexOf(`${layer}.disabled::before`),
					).toBeGreaterThan(selectors.indexOf(selector));
			}
			// The model: the first pixel of the channel.
			const colorIn = (state: string) => {
				const drawn = pressed.models[i].draw(
					state,
					flat ? 115 : 16,
					flat ? 16 : 115,
				) as Image;
				const at = flat ? 115 * 4 : 4;
				return [...drawn.data.slice(at * 4, at * 4 + 4)];
			};
			for (const state of ["normal", "pressed", "disabled"] as const)
				expect(colorIn(state)).toEqual(COLORS[state]);
		}
	});

	// The thumb stands two pixels past one side of the channel and nine past the
	// other: the input has room for nine on both, for its channel is centered.
	it.each([
		{ rise: 2, channelTop: 9, thumbTop: 7 },
		{ rise: 9, channelTop: 9, thumbTop: 0 },
	])("holds a thumb that is not centered on the channel: %o", async ({
		rise,
		channelTop,
		thumbTop,
	}) => {
		const uneven = await convertOther(channelAt(() => ({ rise, channel: 5 })));
		const px = (length: number) => (length === 0 ? "0" : `${length}px`);
		const flat = `${FLAT_STACK}.classicySliderStackIndicatorDown ${LAYER}`;
		const tall = `${TALL_STACK}.classicySliderStackIndicatorLeft ${LAYER}`;
		expect(bodyOf(DOWN, uneven)).toBe("height: 23px");
		expect(bodyOf(LEFT, uneven)).toBe("width: 23px");
		expect(bodyOf(`${flat}::before`, uneven)).toMatch(
			new RegExp(`; top: ${channelTop}px$`),
		);
		expect(bodyOf(`${tall}::before`, uneven)).toMatch(
			new RegExp(`; left: ${channelTop}px$`),
		);
		// From the channel in Chromium. From its middle in Firefox, in a box as odd
		// as the channel: half a pixel would be rounded before the thumb is moved.
		expect(bodyOf(`${DOWN}::-webkit-slider-thumb`, uneven)).toContain(
			`; margin: -${rise}px 0 0;`,
		);
		expect(bodyOf(`${DOWN}::-moz-range-thumb`, uneven)).toContain(
			`; height: 17px; transform: translateY(${6 - rise}px)`,
		);
		expect(bodyOf(`${LEFT}::-moz-range-thumb`, uneven)).toContain(
			`; width: 17px; transform: translateX(${6 - rise}px)`,
		);
		expect(
			bodyOf(
				`${FLAT_STACK} .classicySliderGhost.classicySliderIndicatorDown`,
				uneven,
			),
		).toMatch(new RegExp(`; top: ${px(thumbTop)}$`));
		expect(
			bodyOf(
				`${TALL_STACK} .classicySliderGhost.classicySliderIndicatorLeft`,
				uneven,
			),
		).toMatch(new RegExp(`; left: ${px(thumbTop)}$`));

		expect(uneven.reports[0].status).toBe("exact");
		const { draw } = uneven.models[0];
		expect(draw("normal", 115, 16)).toBeNull();
		const wanted = createImage(115, 23);
		paste(wanted, filled(115, 5, COLORS.normal), 0, channelTop);
		layOver(wanted, cellOf(-10141, 1, "horizontal"), 50, thumbTop);
		expect(differingPixels(draw("normal", 115, 23) as Image, wanted)).toBe(0);
	});

	it("places the ghost where the thumb lies", () => {
		expect(
			bodyOf(`${FLAT_STACK} .classicySliderGhost.classicySliderIndicatorUp`),
		).toBe(
			`${sprite(cellOf(-10135, 3, "horizontal"))}; width: 15px; height: 16px; image-rendering: pixelated; margin: 0; transform: none; top: 0`,
		);
		expect(
			bodyOf(`${TALL_STACK} .classicySliderGhost.classicySliderIndicatorRight`),
		).toBe(
			`${sprite(cellOf(-10125, 3, "vertical"))}; width: 16px; height: 15px; image-rendering: pixelated; margin: 0; transform: none; left: 0`,
		);
	});

	it("places each tick by its own width", () => {
		// Kaleidoscope draws no ticks for a slider without a direction: Classicy
		// can, and its ticks are those of the direction beside it.
		const tick = (stacks: string[], ticks = "") =>
			stacks
				.map(
					(stack) =>
						`${stack} .classicySliderTicks${ticks} .classicySliderTick`,
				)
				.join(", ");
		const down = ["Down", "Nondirectional"].map(
			(each) => `${FLAT_STACK}.classicySliderStackIndicator${each}`,
		);
		const right = ["Right", "Nondirectional"].map(
			(each) => `${TALL_STACK}.classicySliderStackIndicator${each}`,
		);
		const flat =
			"width: 1px; height: 4px; image-rendering: pixelated; margin-left: -0.5px";
		const tall =
			"width: 4px; height: 1px; image-rendering: pixelated; margin-bottom: -0.5px";
		expect(bodyOf(tick(down))).toBe(`${sprite(artOf(-10139))}; ${flat}`);
		expect(bodyOf(tick(right))).toBe(`${sprite(artOf(-10123))}; ${tall}`);
		expect(bodyOf(tick(down, ".disabled"))).toBe(sprite(artOf(-10140)));
		expect(bodyOf(tick(right, ".disabled"))).toBe(sprite(artOf(-10124)));
		expect(bodyOf(tick([`${FLAT_STACK}.classicySliderStackIndicatorUp`]))).toBe(
			`${sprite(artOf(-10133))}; ${flat}`,
		);
		expect(
			bodyOf(tick([`${TALL_STACK}.classicySliderStackIndicatorLeft`])),
		).toBe(`${sprite(artOf(-10117))}; ${tall}`);
	});

	it("draws a slider without art of its own as Kaleidoscope does", async () => {
		// By the art of the first of its orientation, thumbs and ticks alike.
		const other = await convertSliders(
			withoutElements(source, [-10135, -10133]),
			scope,
			new ArtStore(),
		);
		const up = inputOf("Up", "horizontal");
		expect(bodyOf(`${up}::-webkit-slider-thumb`, other)).toContain(
			sprite(cellOf(-10141, 1, "horizontal")),
		);
		expect(
			bodyOf(
				`${FLAT_STACK}.classicySliderStackIndicatorUp .classicySliderTicks .classicySliderTick`,
				other,
			),
		).toContain(sprite(artOf(-10139)));
	});

	it("keeps Platinum's sliders where the scheme has no art for them", async () => {
		const none = await convertSliders(
			withoutElements(source, [-10141, -10135, -10129, -10125, -10119, -10113]),
			scope,
			new ArtStore(),
		);
		expect(none.reports).toEqual(
			SLIDERS.map(([part]) => ({
				part,
				status: "not-converted",
				reason: "the scheme has no art for it",
			})),
		);
		expect(none.rules).toEqual({ reset: "", scheme: "" });
		expect(none.models).toEqual([]);
		expect(none.measurements).toEqual({});
	});

	it("keeps Platinum's ticks where the scheme has none", async () => {
		const bare = await convertSliders(
			withoutElements(source, [-10139, -10133, -10123, -10117]),
			scope,
			new ArtStore(),
		);
		expect(bare.reports[0].status).toBe("exact");
		expect(bare.rules.reset + bare.rules.scheme).not.toContain("SliderTick");
		expect(bare.measurements.slider).toEqual({
			thumbAlong: 15,
			thumbAcross: 16,
			channel: 8,
			thumbRise: 4,
		});
	});

	it("says which slider has another size than the theme gives", async () => {
		// One column less on the thumbs of the slider that points up.
		const narrow = withArt(-10135, (image) =>
			crop(image, { x: 0, y: 0, w: 14, h: 64 }),
		);
		const { reports } = await convertSliders(narrow, scope, new ArtStore());
		expect(reports[0].status).toBe("exact");
		expect(reports[1]).toMatchObject({
			part: "slider.up",
			status: "approximate",
			reason:
				"its thumb or its channel has another size than the first slider's, which the theme gives to all",
		});
	});

	it("does not mind that a thumb stands higher than the first slider's", async () => {
		// Its place is in the slider's own rules, not in the theme.
		const { reports, measurements } = await convertOther(
			channelAt((variant) => ({
				rise: variant === "pointsUpOrLeft" ? 7 : 4,
				channel: 5,
			})),
		);
		expect(measurements.slider).toMatchObject({ channel: 5, thumbRise: 4 });
		for (const { part, status, reason } of reports)
			expect({ part, status, reason }).toEqual({
				part,
				status: "exact",
				reason: undefined,
			});
		// A channel of another thickness is still told.
		const thicker = await convertOther(
			channelAt((variant) => ({
				rise: 4,
				channel: variant === "pointsUpOrLeft" ? 6 : 5,
			})),
		);
		expect(thicker.reports.map(({ status }) => status)).toEqual([
			"exact",
			"approximate",
			"exact",
			"exact",
			"approximate",
			"exact",
		]);
	});

	it("leaves Platinum's slider where Scriptoscope draws none", async () => {
		// As the scheme "floppies" has it: its channels have no slice records.
		other.draw = ({ variant }) => {
			if (variant === "pointsUpOrLeft") throw new Error("no slice record");
			return null;
		};
		const { reports, rules } = await convertSliders(
			source,
			scope,
			new ArtStore(),
		);
		expect(reports.slice(0, 3)).toMatchObject([
			{ part: "slider.down", status: "exact" },
			{
				part: "slider.up",
				status: "not-converted",
				reason: expect.stringMatching(/^Scriptoscope does not draw it/),
			},
			{ part: "slider.horizontal", status: "exact" },
		]);
		expect(rules.scheme).not.toContain("classicySliderIndicatorUp");
	});

	it("goes on with one slider when another cannot be converted", async () => {
		const broken = withArt(-10141, () => {
			throw new Error("broken");
		});
		const { reports } = await convertSliders(broken, scope, new ArtStore());
		expect(reports[0]).toEqual({
			part: "slider.down",
			status: "not-converted",
			reason: "could not be converted: broken",
		});
		expect(reports[2]).toMatchObject({
			part: "slider.horizontal",
			status: "exact",
		});
	});
});

describe("the models of the sliders", () => {
	it("draw each state as the page does, in the input's box", async () => {
		expect(converted.models.map(({ part }) => part)).toEqual(
			SLIDERS.map(([part]) => part),
		);
		for (const [i, [part, , orientation, variant]] of SLIDERS.entries()) {
			const { states, draw } = converted.models[i];
			expect(states).toEqual([
				"normal",
				"minimum",
				"maximum",
				"pressed",
				"disabled",
				"ghost",
			]);
			// Kaleidoscope keeps the thumb two pixels from each end, and the page
			// lets it go all the way: in the middle the two agree.
			const composed = await composeSlider(source.owned, {
				orientation,
				variant,
				length: 115,
				value: 0.5,
				state: "pressed",
				pressedPart: "thumb",
				background: { r: 0, g: 0, b: 0, a: 0 },
			});
			if (!composed) throw new Error("no drawing");
			const [width, height] =
				orientation === "horizontal" ? [115, 16] : [16, 115];
			const drawn = draw("pressed", width, height);
			expect(drawn && differingPixels(drawn, fromDrawing(composed)), part).toBe(
				0,
			);
			expect(
				equalImages(
					draw("ghost", width, height) as Image,
					draw("normal", width, height) as Image,
				),
			).toBe(true);
		}
	});

	it("put the thumb at each end of the input", () => {
		const [down, , , right] = converted.models;
		const lowest = down.draw("minimum", 115, 16) as Image;
		// The second row of the thumb, from its first column.
		expect([
			...lowest.data.slice((115 * 1 + 1) * 4, (115 * 1 + 2) * 4),
		]).toEqual([26, 24, 19, 255]);
		const thumb = cellOf(-10125, 1, "vertical");
		const top = right.draw("maximum", 16, 115) as Image;
		const bottom = right.draw("minimum", 16, 115) as Image;
		// The thumb covers the channel but for its first and its last row.
		const inner = { x: 0, y: 2, w: 16, h: 11 };
		expect(equalImages(crop(top, inner), crop(thumb, inner))).toBe(true);
		expect(
			equalImages(crop(bottom, { ...inner, y: 102 }), crop(thumb, inner)),
		).toBe(true);
	});

	it("draw nothing for another state, another thickness or no room", () => {
		const [down, , , right] = converted.models;
		expect(down.draw("tracked", 115, 16)).toBeNull();
		expect(down.draw("normal", 115, 17)).toBeNull();
		expect(right.draw("normal", 115, 16)).toBeNull();
		expect(down.draw("normal", 14, 16)).toBeNull();
		expect(down.draw("normal", 15, 16)).not.toBeNull();
	});
});

it("lists the six rows, and converts them with the other parts", () => {
	expect(SLIDER_ROWS.map(({ part }) => part)).toEqual(
		SLIDERS.map(([part]) => part),
	);
	expect(SLIDER_ROWS[0]).toEqual({
		part: "slider.down",
		forms: {
			trackInactive: -10144,
			track: -10143,
			trackPressed: -10142,
			thumbs: -10141,
			tickInactive: -10140,
			tick: -10139,
		},
		unused: {},
	});
	expect(SLIDER_ROWS[5].forms).toEqual({
		trackInactive: -10116,
		track: -10115,
		trackPressed: -10114,
		thumbs: -10113,
	});
	expect(PARTS).toContainEqual({ rows: SLIDER_ROWS, convert: convertSliders });
});
