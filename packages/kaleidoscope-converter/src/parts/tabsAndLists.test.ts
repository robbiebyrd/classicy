import { readFileSync } from "node:fs";
import {
	type ChromeElement,
	composeHeaderSurface,
	composeListHeader,
	composeTab,
} from "@khawkins98/scriptoscope";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { UNCHECKED_REASON } from "../check.ts";
import { KEEP_BOX } from "../emit/controlCss.ts";
import { ArtStore, type Rules, scopeOf } from "../emit/sheet.ts";
import { BODY_PATTERN_REASON } from "../models/face.ts";
import { type Converted, type Form, WINDOW_ROWS } from "../parts.ts";
import { createImage, crop, dataUri, type Image, paste } from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { fromDrawing } from "../screenColors.ts";
import { withoutElements } from "../testing/sources.ts";
import { PARTS } from "./index.ts";
import {
	convertTabsAndLists,
	DIVIDER_PATTERN_REASON,
	SHOWN_PATTERN_REASON,
	TAB_AND_LIST_ROWS,
	TILES_REASON,
	TITLE_PATTERN_REASON,
} from "./tabsAndLists.ts";

// The real compositor, wrapped so that a test can see how it is called.
vi.mock("@khawkins98/scriptoscope", async (importOriginal) => {
	const original =
		await importOriginal<typeof import("@khawkins98/scriptoscope")>();
	return {
		...original,
		composeHeaderSurface: vi.fn(original.composeHeaderSurface),
		composeListHeader: vi.fn(original.composeListHeader),
	};
});

const SCOPE = scopeOf("test");
const WRAPPER = ".classicyTabButtonWrapper";
const BUTTON = ".classicyTabButton";
const SMALL = ".classicyTabsSizeSmall";
const DISABLED = ":has(.classicyTabButton:disabled)";
const PANE = ".classicyTabsHolder";
const HEADER = ".classicyWindowHeader";
const COLUMN = "th.classicyTableColumnHeader";
const FINDER_LIST = ".classicyFileBrowserViewTableContainer";
const ICON_VIEW = ".classicyFileBrowserFill:not(.classicyFileBrowserFillList)";
const NO_ART = "the scheme has no art for it";

let source: SchemeSource;
let converted: Converted;
const convert = async (from: SchemeSource) =>
	convertTabsAndLists(from, SCOPE, new ArtStore());
const readFixture = () =>
	readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
beforeAll(async () => {
	source = await readFixture();
	converted = await convert(source);
});
afterAll(() => source.dispose());

const reportOf = ({ reports }: Converted, part: string) =>
	reports.find((report) => report.part === part);
const modelOf = ({ models }: Converted, part: string) => {
	const model = models.find((each) => each.part === part);
	if (!model) throw new Error(`no model of ${part}`);
	return model;
};

/** Every rule of a sub-layer: its selectors without the scope, and its body. */
const rulesIn = (css: string) =>
	css
		.split("\n")
		.filter((line) => line !== "")
		.map((line) => {
			const [selectors, body] = line.split(" { ");
			return {
				selector: selectors.replaceAll(`${SCOPE} `, ""),
				declarations: body.replace(/ }$/, "").split(/; (?![^"(]*"\))/),
			};
		});

/** The declarations of the one rule with this selector. */
function declarationsOf(css: string, selector: string): string[] {
	const found = rulesIn(css).filter((each) => each.selector === selector);
	expect(found, selector).toHaveLength(1);
	return found[0].declarations;
}
const propertyOf = (declarations: string[], property: string) =>
	declarations
		.find((each) => each.startsWith(`${property}: `))
		?.slice(property.length + 2);
const schemeOf = (selector: string, property: string, from = converted) =>
	propertyOf(declarationsOf(from.rules.scheme, selector), property);
const resetOf = (selector: string, from = converted) =>
	declarationsOf(from.rules.reset, selector);

const layersOf = (background: string | undefined) =>
	background?.match(/url\("[^"]*"\)[^,]*/g) ?? [];
const pixelAt = (image: Image | null, x: number, y: number) => [
	...(image ? crop(image, { x, y, w: 1, h: 1 }).data : []),
];
const allRules = ({ reset, scheme }: Rules) => reset + scheme;

/** The source with another form of one element. */
const withForm = (id: number, change: (form: Form) => Form): SchemeSource => ({
	...source,
	element: (each) => {
		const form = source.element(each);
		return form && each === id ? { ...form, ...change(form) } : form;
	},
});
/** An image with the pixels at `at` in one color. */
function painted(image: Image, at: [number, number][], color: number[]): Image {
	const pixel = createImage(1, 1);
	pixel.data.set(color);
	const copy = crop(image, { x: 0, y: 0, w: image.width, h: image.height });
	for (const [x, y] of at) paste(copy, pixel, x, y);
	return copy;
}

type Rgb = [number, number, number];
/** The source where elements have other colors, and patterns, than their own. */
function withColors(
	changes: Record<
		number,
		{ as?: number; ground?: Rgb; text?: Rgb | null; pattern?: Image }
	>,
): SchemeSource {
	const patterns: Record<string, Image> = {};
	for (const [id, { pattern }] of Object.entries(changes))
		if (pattern) patterns[`test-pattern${id}`] = pattern;
	const { manifest } = source.loaded;
	return {
		...source,
		loaded: {
			...source.loaded,
			manifest: {
				...manifest,
				patterns: {
					...manifest.patterns,
					...Object.fromEntries(
						Object.keys(patterns).map((name) => [
							name,
							{ ...Object.values(manifest.patterns ?? {})[0], asset: name },
						]),
					),
				},
			},
		},
		asset: (path) => patterns[path] ?? source.asset(path),
		element: (id) => {
			const change = changes[id];
			const form = source.element(change?.as ?? id);
			const samples = form?.element.colorSamples;
			if (!form || !change || !samples?.background) return form;
			const { ground, text, pattern } = change;
			const { background } = samples;
			return {
				...form,
				element: {
					...form.element,
					bodyPattern: pattern ? `test-pattern${id}` : undefined,
					colorSamples: {
						...samples,
						background: ground
							? { ...background, displayRgb: ground }
							: background,
						text: text ? { ...background, displayRgb: text } : samples.text,
						...(text === null ? { text: null } : {}),
					},
				},
			};
		},
	};
}
/** A pattern of two colors: one pixel in eight has the second. */
function dotted(main: Rgb, dot: Rgb): Image {
	const image = createImage(4, 2);
	for (let i = 0; i < image.data.length; i += 4)
		image.data.set([...(i === 20 ? dot : main), 255], i);
	return image;
}
const MODAL = (name: string) =>
	`${WINDOW_ROWS.find(({ part }) => part === name)?.kind?.selector}:not(.finderOpenWithWindow, .finderOpenWithAlertWindow) .classicyWindowContentsModal`;
const DIALOGS = ["window.movable-modal", "window.dialog"].map(MODAL);
const ALERTS = ["window.alert", "window.movable-alert"].map(MODAL);
const OWN_COLOR = ':not([style*="--classicy-window-contents-bg"])';
const all = (selectors: string[], end = "") =>
	selectors.map((each) => each + end).join(", ");
const GRAY = [
	'.classicyWindowContents[style*="--classicy-window-contents-bg: var(--color-system-03)"]',
	".classicyAppearanceManagerContent",
	".classicyKeyboardManagerContent",
	".classicySoundManagerContent",
];
const FACES_KEPT = ["color: var(--color-black)"];
const facesIn = (from: Converted, parent: string) =>
	rulesIn(from.rules.reset).filter(
		({ selector }) =>
			selector.startsWith(`${parent} .classicyButton:not(`) &&
			selector.includes(`, ${parent} .classicyTableContainer,`),
	);
/** The words of the core's own black on no face, which inherit in `parent`. */
const WORDS = [
	".classicyOutput:not(.classicyOutputInset, .disabled)",
	".classicyMeterValue",
	".classicySliderTickLabel",
	".classicyColorPickerWheelDegreeLabel",
	".classicyColorPickerWheelUnit",
];
const LINKS = ".classicyLink:not(.disabled)";
const inheritingIn = (from: Converted, parent: string) =>
	rulesIn(from.rules.reset)
		.filter(({ declarations }) => declarations[0] === "color: inherit")
		.map(({ selector }) => selector)
		.filter((selector) => selector.startsWith(`${parent} `));
const wordsIn = (parent: string, words = WORDS) =>
	words.map((word) => `${parent} ${word}`).join(", ");

describe("the tabs, their pane and the header band", () => {
	it("reports the tabs and their pane as unchecked", () => {
		for (const part of ["tabs.large", "tabs.small", "tabs.pane"])
			expect(reportOf(converted, part)).toEqual({
				part,
				status: "unchecked",
				reason: UNCHECKED_REASON,
			});
	});

	it("cuts a tab from the one size Scriptoscope draws", async () => {
		// Scriptoscope draws the small tab, and the large one only for a scheme
		// without it: the fixture's small art is 13 by 21, its large 15 by 23.
		const small = modelOf(converted, "tabs.small");
		for (const [state, selected, height] of [
			["rear", false, 21],
			["front", true, 22],
		] as const) {
			const composed = await composeTab(source.owned, { selected });
			if (!composed) throw new Error("no composition");
			expect([composed.width, composed.height]).toEqual([18, height]);
			expect(small.draw(state, 18, height)).toEqual(fromDrawing(composed));
		}

		for (const [selector, corner, height] of [
			[WRAPPER, 7, "23px"],
			[`${WRAPPER}.selected`, 7, "24px"],
			[`${SMALL} ${WRAPPER}`, 6, "21px"],
			[`${SMALL} ${WRAPPER}.selected`, 6, "22px"],
		] as const) {
			expect(schemeOf(selector, "height")).toBe(height);
			const layers = layersOf(schemeOf(selector, "background"));
			expect(layers, selector).toHaveLength(3);
			const middle = `calc(100% - ${2 * corner}px) 100% no-repeat`;
			for (const place of [
				` 100% 0 / ${corner}px 100% no-repeat`,
				` 0 0 / ${corner}px 100% no-repeat`,
				` ${corner}px 0 / ${middle}`,
			])
				expect(layers.filter((layer) => layer.endsWith(place))).toHaveLength(1);
		}
		expect(resetOf(WRAPPER)).toEqual([
			"clip-path: none",
			"background-image: none",
		]);
	});

	it("maps the tab's states", () => {
		const { scheme } = converted.rules;
		for (const set of ["", `${SMALL} `]) {
			const [rear, front] = [`${set}${WRAPPER}`, `${set}${WRAPPER}.selected`];
			const backgrounds = [rear, front]
				.flatMap((tab) => [tab, `${tab}:active`, `${tab}${DISABLED}`])
				.map((selector) => schemeOf(selector, "background"));
			expect(new Set(backgrounds).size, set).toBe(6);
			const text = `${set}${BUTTON}`;
			expect(schemeOf(text, "color")).toBe("rgb(26 24 19)");
			expect(schemeOf(`${text}.selected`, "color")).toBe("rgb(26 24 19)");
			expect(schemeOf(`${text}:disabled`, "color")).toBe("rgb(99 91 77)");
		}
		// A rule with a pressed or a disabled form follows the one at rest.
		const order = rulesIn(scheme).map(({ selector }) => selector);
		expect(order.indexOf(`${WRAPPER}:active`)).toBeGreaterThan(
			order.indexOf(`${WRAPPER}.selected`),
		);
		expect(order.indexOf(`${SMALL} ${WRAPPER}`)).toBeGreaterThan(
			order.indexOf(`${WRAPPER}.selected${DISABLED}`),
		);
	});

	const DIM = ".classicyWindowContentsDimmed";
	it.each([
		[-9983, "tabs.large", "rear", WRAPPER],
		[-9982, "tabs.large", "rearPressed", `${WRAPPER}:active`],
		[-9984, "tabs.large", "rearDisabled", `${WRAPPER}${DISABLED}`],
		[-9980, "tabs.large", "front", `${WRAPPER}.selected`],
		[-9979, "tabs.large", "frontPressed", `${WRAPPER}.selected:active`],
		[-9981, "tabs.large", "frontDisabled", `${WRAPPER}.selected${DISABLED}`],
		[-9975, "tabs.small", "rear", `${SMALL} ${WRAPPER}`],
		[-9974, "tabs.small", "rearPressed", `${SMALL} ${WRAPPER}:active`],
		[-9976, "tabs.small", "rearDisabled", `${SMALL} ${WRAPPER}${DISABLED}`],
		[-9972, "tabs.small", "front", `${SMALL} ${WRAPPER}.selected`],
		[
			-9971,
			"tabs.small",
			"frontPressed",
			`${SMALL} ${WRAPPER}.selected:active`,
		],
		[
			-9973,
			"tabs.small",
			"frontDisabled",
			`${SMALL} ${WRAPPER}.selected${DISABLED}`,
		],
		[-9977, "tabs.pane", "large", PANE],
		[-9969, "tabs.pane", "small", `${SMALL} ${PANE}`],
		[-9978, "tabs.pane", "largeDisabled", `${DIM} ${PANE}`],
		[-9970, "tabs.pane", "smallDisabled", `${DIM} ${SMALL} ${PANE}`],
		[-9567, "window.header", "normal", HEADER],
		[-9568, "window.header", "dimmed", `${HEADER}Dimmed`],
	])("draws the art %i as %s %s alone", async (id, part, state, selector) => {
		// Some of the fixture's forms look the same, so one is marked at a time.
		const mark = [255, 0, 255, 255];
		const marked = await convert(
			withForm(id, (form) => ({
				...form,
				image: painted(form.image, [[0, 0]], mark),
			})),
		);
		const changed = rulesIn(converted.rules.scheme)
			.map((each) => each.selector)
			.filter(
				(each) =>
					schemeOf(each, "background", marked) !== schemeOf(each, "background"),
			);
		expect(changed).toEqual([selector]);
		const drawn = marked.models.flatMap((model) =>
			model.states
				.filter((each) => {
					const corner = pixelAt(model.draw(each, 40, 24), 0, 0);
					return corner.join() === mark.join();
				})
				.map((each) => [model.part, each]),
		);
		expect(drawn).toEqual([[part, state]]);
	});

	describe("a tab whose record says to tile it", () => {
		// The columns of the middle, 5 to 9, differ in the top row.
		const tiled = (corner: number, ends = (image: Image) => image) =>
			withForm(-9983, ({ image, element }) => {
				let art = ends(image);
				for (let x = 5; x < 10; x++)
					art = painted(art, [[x, 0]], [x, 0, 0, 255]);
				return {
					image: art,
					element: {
						...element,
						slice: element.slice && { ...element.slice, corner, tile: true },
					},
				};
			});

		it("repeats the art's whole middle", async () => {
			const from = tiled(5);
			const result = await convert(from);
			const layers = layersOf(schemeOf(WRAPPER, "background", result));
			expect(layers).toHaveLength(3);
			const art = from.element(-9983)?.image as Image;
			const middle = createImage(5, 23);
			paste(middle, crop(art, { x: 5, y: 0, w: 5, h: 23 }), 0, 0);
			const face = createImage(5, 9);
			for (let i = 0; i < face.data.length; i += 4)
				face.data.set([242, 237, 225, 255], i);
			paste(middle, face, 0, 7);
			expect(layers[2]).toBe(`url("${dataUri(middle)}") 5px 0 repeat`);

			const drawn = modelOf(result, "tabs.large").draw("rear", 22, 23);
			for (let x = 5; x < 17; x++)
				expect(pixelAt(drawn, x, 0)).toEqual([5 + ((x - 5) % 5), 0, 0, 255]);
		});

		it("says that the tiles show through its rounded corners", async () => {
			const result = await convert(tiled(5));
			expect(pixelAt(source.element(-9983)?.image ?? null, 0, 0)[3]).toBe(0);
			expect(
				pixelAt(modelOf(result, "tabs.large").draw("rear", 15, 23), 0, 0),
			).toEqual([5, 0, 0, 255]);
			expect(reportOf(result, "tabs.large")).toEqual({
				part: "tabs.large",
				status: "approximate",
				reason: TILES_REASON,
			});
		});

		it("counts the pixels where Scriptoscope draws the tab", async () => {
			const result = await convert(
				withForm(-9975, ({ image, element }) => ({
					image,
					element: {
						...element,
						slice: element.slice && { ...element.slice, tile: true },
					},
				})),
			);
			expect(reportOf(result, "tabs.small")).toEqual({
				part: "tabs.small",
				status: "approximate",
				reason: TILES_REASON,
				differingPixels: 6,
				checkedSizes: ["18x21", "18x22"],
			});
		});

		it("has nothing to say of square corners", async () => {
			const square = (image: Image) =>
				painted(
					image,
					[0, 1, 13, 14].flatMap((x): [number, number][] =>
						[0, 1].map((y) => [x, y]),
					),
					[26, 24, 19, 255],
				);
			const result = await convert(tiled(5, square));
			expect(reportOf(result, "tabs.large")).toEqual({
				part: "tabs.large",
				status: "unchecked",
				reason: UNCHECKED_REASON,
			});
		});
	});

	it("says so of a pane whose tiled edge shows through its corners", async () => {
		const result = await convert(
			withForm(-9977, ({ image, element }) => ({
				image: painted(image, [[5, 0]], [1, 2, 3, 255]),
				element: {
					...element,
					slice: element.slice && { ...element.slice, tile: true },
				},
			})),
		);
		expect(reportOf(result, "tabs.pane")).toEqual({
			part: "tabs.pane",
			status: "approximate",
			reason: TILES_REASON,
		});
	});

	it("says that art without a slice record is stretched whole", async () => {
		const result = await convert(
			withForm(-9977, ({ image, element }) => ({
				image,
				element: { ...element, slice: null },
			})),
		);
		expect(reportOf(result, "tabs.pane")).toEqual({
			part: "tabs.pane",
			status: "unchecked",
			reason:
				"Scriptoscope has no drawing to check it against; its art does not say how it is cut, so it is stretched whole",
		});
	});

	it("gives a scroll arrow's glyph the color of its tab's text", () => {
		for (const [side, edge] of [
			["Left", "end"],
			["Right", "start"],
		])
			expect(
				resetOf(`.classicyTabScrollButton${side} .classicyTabScrollGlyph`),
			).toEqual([`border-inline-${edge}-color: currentcolor`]);
	});

	it("gives a tab's button the tab's height", () => {
		expect(schemeOf(BUTTON, "height")).toBe("23px");
		expect(schemeOf(`${BUTTON}.selected`, "height")).toBe("24px");
		expect(schemeOf(`${SMALL} ${BUTTON}`, "height")).toBe("21px");
		expect(schemeOf(`${SMALL} ${BUTTON}.selected`, "height")).toBe("22px");
	});

	it("laps the strip over the pane by the front tab's extra rows", () => {
		const { scheme } = converted.rules;
		const ROW = ".classicyTabButtonsRow";
		const BOTTOM = ".classicyTabStripBottom";
		for (const [top, bottom] of [
			[ROW, `${BOTTOM} ${ROW}`],
			[`${SMALL} ${ROW}`, `${BOTTOM}${SMALL} ${ROW}`],
		]) {
			// A scroll arrow is a rear tab: it stands level with them.
			expect(declarationsOf(scheme, top)).toEqual([
				"margin-bottom: -1px",
				"align-items: flex-start",
			]);
			expect(declarationsOf(scheme, bottom)).toEqual([
				"margin-top: -1px",
				"margin-bottom: 0",
				"align-items: flex-end",
			]);
		}
		expect(declarationsOf(scheme, `${BOTTOM} .classicyButtonsHolder`)).toEqual([
			"align-items: flex-end",
		]);
	});

	it("does not pull the strip off its pane when the front tab is no taller", async () => {
		// The front art stands in for the missing rear, so both are as tall.
		const bare = await convert(withoutElements(source, [-9983]));
		expect(schemeOf(".classicyTabButtonsRow", "margin-bottom", bare)).toBe("0");
		expect(reportOf(bare, "tabs.large")).toEqual({
			part: "tabs.large",
			status: "approximate",
			reason: "no rear art; the front art is used",
		});
	});

	it("draws one set of tabs for both sizes when the scheme has one", async () => {
		const large = [-9983, -9982, -9984, -9980, -9979, -9981];
		const small = [-9975, -9974, -9976, -9972, -9971, -9973];
		for (const [missing, lacking, used, height] of [
			[small, "small", "large", "23px"],
			[large, "large", "small", "21px"],
		] as const) {
			const bare = await convert(withoutElements(source, [...missing]));
			expect(schemeOf(WRAPPER, "height", bare)).toBe(height);
			expect(bare.rules.scheme).not.toContain(`${SMALL} ${WRAPPER}`);
			expect(reportOf(bare, `tabs.${lacking}`)).toEqual({
				part: `tabs.${lacking}`,
				status: "approximate",
				reason: `no ${lacking} art; the ${used} art is used`,
			});
			expect(reportOf(bare, `tabs.${used}`)?.status).toBe("unchecked");
		}
		const none = await convert(withoutElements(source, [...large, ...small]));
		for (const part of ["tabs.large", "tabs.small"])
			expect(reportOf(none, part)).toEqual({
				part,
				status: "not-converted",
				reason: NO_ART,
			});
		expect(allRules(none.rules)).not.toContain("classicyTabButton");
	});

	it("draws the pane and the header band from their records", () => {
		expect(resetOf(PANE)).toEqual(KEEP_BOX);
		expect(resetOf(".classicyTabActiveContent")).toEqual([
			"background-color: transparent",
		]);
		const panes = [
			PANE,
			`${SMALL} ${PANE}`,
			`${DIM} ${PANE}`,
			`${DIM} ${SMALL} ${PANE}`,
		];
		// The four corners, the four edges and the center.
		for (const selector of panes)
			expect(layersOf(schemeOf(selector, "background"))).toHaveLength(9);
		expect(schemeOf(panes[2], "background")).not.toBe(
			schemeOf(panes[0], "background"),
		);

		expect(resetOf(HEADER)).toEqual(KEEP_BOX);
		expect(resetOf(`${HEADER}::before, ${HEADER}::after`)).toEqual([
			"content: none",
		]);
		for (const [selector, color] of [
			[HEADER, "rgb(26 24 19)"],
			[".classicyWindowHeaderDimmed", "rgb(99 91 77)"],
		]) {
			expect(layersOf(schemeOf(selector, "background"))).toHaveLength(9);
			expect(schemeOf(selector, "color")).toBe(color);
		}
	});

	it("leaves the text's sample pixel out of the pane and the band", () => {
		// It lies at the middle of the art, whose face hides it.
		const face = [242, 237, 225, 255];
		expect(pixelAt(source.element(-9977)?.image ?? null, 6, 6)).toEqual([
			26, 24, 19, 255,
		]);
		for (const [part, state] of [
			["tabs.pane", "large"],
			["tabs.pane", "smallDisabled"],
			["window.header", "normal"],
		]) {
			const drawn = modelOf(converted, part).draw(state, 90, 30);
			for (const x of [20, 45, 46, 70])
				expect(pixelAt(drawn, x, 15)).toEqual(face);
		}
	});

	it("gives a group box's title on the pane the pane's color", () => {
		const legend = `${PANE} .classicyControlGroupLegend`;
		for (const selector of [
			legend,
			`${SMALL} ${legend}`,
			`.classicyWindowContentsDimmed ${legend}`,
		])
			expect(declarationsOf(converted.rules.scheme, selector)).toEqual([
				"background-color: rgb(242 237 225)",
			]);
	});

	it("gives the words on a pane the pane's text color", async () => {
		const DIMMED = ".classicyWindowContentsDimmed";
		for (const [selector, color] of [
			[PANE, "rgb(26 24 19)"],
			[`${SMALL} ${PANE}`, "rgb(26 24 19)"],
			[`${DIMMED} ${PANE}`, "rgb(99 91 77)"],
			[`${DIMMED} ${SMALL} ${PANE}`, "rgb(99 91 77)"],
		])
			expect(schemeOf(selector, "color"), selector).toBe(color);
		// A button or a list on the pane that keeps Platinum's face keeps its
		// black, unless the scheme has a color for it: the reset loses to those.
		const [kept, ...others] = facesIn(converted, PANE);
		expect(kept.declarations).toEqual(FACES_KEPT);
		expect(others).toEqual([]);

		// The sample is the pane's own color: there is no text to see in it.
		const same: Rgb = [9, 9, 9];
		const change = { ground: same, text: same };
		const blind = await convert(
			withColors({
				[-9977]: change,
				[-9969]: change,
				[-9978]: change,
				[-9970]: change,
			}),
		);
		expect(schemeOf(PANE, "color", blind)).toBeUndefined();
		expect(facesIn(blind, PANE)).toEqual([]);
		expect(inheritingIn(blind, PANE)).toEqual([]);
	});

	it("gives the core's black words on a pane the pane's text color", async () => {
		// Platinum's dark blue of a link shows on the fixture's light pane.
		expect(inheritingIn(converted, PANE)).toEqual([wordsIn(PANE)]);
		const dark = { ground: [0, 0, 0] as Rgb, text: [137, 137, 137] as Rgb };
		const onDark = await convert(withColors({ [-9977]: dark }));
		expect(inheritingIn(onDark, PANE)).toEqual([
			wordsIn(PANE, [...WORDS, LINKS]),
		]);
	});

	it("gives the core's black words on the header band the band's text color", async () => {
		expect(inheritingIn(converted, HEADER)).toEqual([wordsIn(HEADER)]);
		// What keeps Platinum's face there keeps its black, a group's title too.
		const [kept, ...others] = facesIn(converted, HEADER);
		expect(kept.declarations).toEqual(FACES_KEPT);
		// Not in a pane, where the scheme paints the title, nor a clear title.
		for (const face of [
			'.classicyControlGroupLegend:not(.classicyTabsHolder *, [style*="transparent"])',
			".classicyTabsHolder",
		])
			expect(kept.selector).toContain(`${HEADER} ${face}`);
		expect(`${kept.selector}, `).not.toContain(
			`${HEADER} .classicyControlGroupLegend, `,
		);
		expect(others).toEqual([]);

		// A band is dark in front, or behind: it is one element.
		const dark = { ground: [0, 0, 0] as Rgb, text: [137, 137, 137] as Rgb };
		for (const id of [-9567, -9568])
			expect(
				inheritingIn(await convert(withColors({ [id]: dark })), HEADER),
			).toEqual([wordsIn(HEADER, [...WORDS, LINKS])]);

		// No text of the scheme's: all of the core's and Platinum's stays.
		const same: Rgb = [9, 9, 9];
		const blind = await convert(
			withColors({
				[-9567]: { ground: same, text: same },
				[-9568]: { ground: same, text: same },
			}),
		);
		expect(schemeOf(HEADER, "color", blind)).toBeUndefined();
		expect(facesIn(blind, HEADER)).toEqual([]);
		expect(inheritingIn(blind, HEADER)).toEqual([]);
	});

	it("does not write a tab's words in the tab's own color", async () => {
		const blind = await convert(
			withColors({ [-9983]: { ground: [9, 9, 9], text: [9, 9, 9] } }),
		);
		expect(schemeOf(BUTTON, "color")).toBe("rgb(26 24 19)");
		expect(schemeOf(BUTTON, "color", blind)).toBeUndefined();
	});

	it("clears the band's shadow where the scheme has no band", async () => {
		// The shadow's outer line would lie over the scheme's window frame.
		const bare = await convert(withoutElements(source, [-9567, -9568]));
		expect(reportOf(bare, "window.header")).toEqual({
			part: "window.header",
			status: "not-converted",
			reason: NO_ART,
		});
		expect(resetOf(HEADER, bare)).toEqual(["box-shadow: none"]);
		expect(bare.rules.scheme).not.toContain(HEADER);
	});

	it("says so when a body's pattern is not drawn", async () => {
		const patterned = [-9983, -9975, -9977];
		const result = await convert({
			...source,
			element: (id) => {
				const found = source.element(id);
				return found && patterned.includes(id)
					? {
							...found,
							element: { ...found.element, bodyPattern: "utility-pattern" },
						}
					: found;
			},
		});
		for (const part of ["tabs.large", "tabs.small", "tabs.pane"])
			expect(reportOf(result, part), part).toEqual({
				part,
				status: "approximate",
				reason: BODY_PATTERN_REASON,
			});
	});

	it("borrows the nearest art for a missing pane, band or tab", async () => {
		const bare = await convert(
			withoutElements(source, [-9978, -9568, -9982, -9974]),
		);
		for (const [part, reason] of [
			["tabs.large", "no rearPressed art; the rear art is used"],
			["tabs.small", "no rearPressed art; the rear art is used"],
			["tabs.pane", "no largeDisabled art; the large art is used"],
			["window.header", "no dimmed art; the normal art is used"],
		])
			expect(reportOf(bare, part)).toEqual({
				part,
				status: "approximate",
				reason,
			});
		expect(schemeOf(`${WRAPPER}:active`, "background", bare)).toBe(
			schemeOf(WRAPPER, "background", bare),
		);
	});

	it("keeps the pictures inside a tab, a pane and a band smooth", () => {
		for (const parent of [WRAPPER, PANE, HEADER, COLUMN])
			expect(schemeOf(`${parent} > *`, "image-rendering")).toBe("auto");
	});
});

describe("the header band, against Scriptoscope's drawing", () => {
	const PART = "window.header";
	const SIZES = ["200x24", "131x21", "333x40"];
	/** The fixture has it with the id -10080: 16 by 16 pixels, five colors. */
	const PATTERN = "indeterminate-progress-step-1";

	/** The report and the sheet of a scheme whose bands `change` alters. */
	async function convertBands(
		change: (element: ChromeElement, id: number) => void,
		alter: (fresh: SchemeSource) => SchemeSource = (fresh) => fresh,
	): Promise<Converted> {
		const fresh = await readFixture();
		try {
			// The converter reads one manifest, and Scriptoscope the other.
			for (const { manifest } of [fresh.loaded, fresh.owned.source])
				for (const element of Object.values(manifest.chromeElements)) {
					const id = element.sourceCicnId;
					if (id === -9567 || id === -9568) change(element, id);
				}
			return await convert(alter(fresh));
		} finally {
			fresh.dispose();
		}
	}
	const withPattern = (mode: number) => (element: ChromeElement) => {
		element.bodyPattern = PATTERN;
		element.bodyRequest = { mode, resourceId: -10080 };
	};

	it("converts the band exactly, in both forms", async () => {
		expect(reportOf(converted, PART)).toEqual({
			part: PART,
			status: "exact",
			differingPixels: 0,
			checkedSizes: SIZES,
		});

		const compose = vi.mocked(composeHeaderSurface);
		compose.mockClear();
		await convert(source);
		expect(
			compose.mock.calls.map(([, { kind, drawState, width, height }]) => [
				kind,
				drawState,
				`${width}x${height}`,
			]),
		).toEqual(
			[1, 0].flatMap((state) =>
				SIZES.map((size) => ["window-header", state, size]),
			),
		);
	});

	it("counts the pixels that differ", async () => {
		// One pixel of a corner has another color than Scriptoscope's drawing.
		const shifted = await convert(
			withForm(-9567, ({ image, ...form }) => ({
				...form,
				image: painted(image, [[1, 1]], [1, 2, 3, 255]),
			})),
		);
		expect(reportOf(shifted, PART)).toEqual({
			part: PART,
			status: "approximate",
			differingPixels: SIZES.length,
			checkedSizes: SIZES,
		});
	});

	it.each([
		[0, "0 0"],
		[1, "0 0"],
		[2, "100% 0"],
		[3, "0 100%"],
		[4, "100% 100%"],
	])("draws the pattern behind the art, by mode %i from %s", async (mode, corner) => {
		const result = await convertBands(withPattern(mode));
		expect(reportOf(result, PART)).toEqual({
			part: PART,
			status: "exact",
			differingPixels: 0,
			checkedSizes: SIZES,
		});
		const art = source.asset(
			source.loaded.manifest.patterns?.[PATTERN].asset ?? "",
		);
		if (!art) throw new Error("the fixture has no such pattern");
		for (const selector of [HEADER, `${HEADER}Dimmed`]) {
			// The corners, the edges, and the pattern in place of the center.
			const layers = layersOf(schemeOf(selector, "background", result));
			expect(layers).toHaveLength(9);
			expect(layers[8]).toBe(`url("${dataUri(art)}") ${corner} repeat`);
		}
	});

	it("draws a pattern of one color as that color", async () => {
		const result = await convertBands((element) => {
			element.bodyPattern = "desktop-pattern";
			element.bodyRequest = { mode: 1, resourceId: 17 };
		});
		expect(reportOf(result, PART)?.status).toBe("exact");
		expect(
			pixelAt(modelOf(result, PART).draw("normal", 90, 30), 45, 15),
		).toEqual([204, 204, 204, 255]);
	});

	it("does not write the band's words in the pattern's main color", async () => {
		const art = source.asset(
			source.loaded.manifest.patterns?.[PATTERN].asset ?? "",
		);
		const counts = new Map<string, number>();
		for (let i = 0; i < (art?.data.length ?? 0); i += 4) {
			const color = art?.data.subarray(i, i + 3).join() ?? "";
			counts.set(color, (counts.get(color) ?? 0) + 1);
		}
		const [[main]] = [...counts].sort(([, a], [, b]) => b - a);
		const result = await convertBands((element, id) => {
			withPattern(1)(element);
			const samples = element.colorSamples;
			if (samples?.text && id === -9567)
				Object.assign(element, {
					colorSamples: {
						...samples,
						text: { ...samples.text, displayRgb: main.split(",").map(Number) },
					},
				});
		});
		expect(schemeOf(HEADER, "color", result)).toBeUndefined();
		expect(schemeOf(`${HEADER}Dimmed`, "color", result)).toBe("rgb(99 91 77)");
	});

	it("says so when the pattern shows through the art's clear pixels", async () => {
		const result = await convertBands(withPattern(1), (fresh) => ({
			...fresh,
			element: (id) => {
				const form = fresh.element(id);
				return form && id === -9567
					? { ...form, image: painted(form.image, [[0, 0]], [0, 0, 0, 0]) }
					: form;
			},
		}));
		expect(reportOf(result, PART)).toEqual({
			part: PART,
			status: "approximate",
			reason: SHOWN_PATTERN_REASON,
			differingPixels: SIZES.length,
			checkedSizes: SIZES,
		});
	});

	it("is unchecked where Scriptoscope refuses to draw it, and says why", async () => {
		// Body mode 5 asks for a picture, which Scriptoscope does not lay.
		const refused = await convertBands((element, id) => {
			if (id === -9568) element.bodyRequest = { mode: 5, resourceId: -9567 };
		});
		expect(reportOf(refused, PART)).toEqual({
			part: PART,
			status: "unchecked",
			reason: `${UNCHECKED_REASON}: cicn-body`,
		});

		// The same with a form that differs: that is known.
		const both = await convertBands(
			(element, id) => {
				if (id === -9568) element.bodyRequest = { mode: 5, resourceId: -9567 };
			},
			(fresh) => ({
				...fresh,
				element: (id) => {
					const form = fresh.element(id);
					return form && id === -9567
						? {
								...form,
								image: painted(form.image, [[1, 1]], [1, 2, 3, 255]),
							}
						: form;
				},
			}),
		);
		expect(reportOf(both, PART)).toEqual({
			part: PART,
			status: "approximate",
			differingPixels: SIZES.length,
			checkedSizes: SIZES,
		});
	});

	it("is unchecked where Scriptoscope fails", async () => {
		vi.mocked(composeHeaderSurface).mockRejectedValueOnce(new Error("no"));
		expect(reportOf(await convert(source), PART)).toEqual({
			part: PART,
			status: "unchecked",
			reason: UNCHECKED_REASON,
		});
	});
});

describe("the lists", () => {
	it("converts the list header exactly", async () => {
		expect(reportOf(converted, "list.header")).toEqual({
			part: "list.header",
			status: "exact",
			differingPixels: 0,
			checkedSizes: ["131x21"],
		});
		expect(resetOf(COLUMN)).toEqual([...KEEP_BOX, "border-bottom: hidden"]);
		expect(resetOf(".classicyTableHeaderGroup")).toEqual(["background: none"]);
		expect(schemeOf(COLUMN, "color")).toBe("rgb(26 24 19)");
		// The sorted column's header has no art of its own.
		expect(allRules(converted.rules)).not.toMatch(/ColumnHeader\S*\.selected/);

		const bare = await convert(withoutElements(source, [-9567]));
		expect(reportOf(bare, "list.header")).toEqual({
			part: "list.header",
			status: "not-converted",
			reason: NO_ART,
		});
		expect(allRules(bare.rules)).not.toContain("classicyTableColumnHeader");
	});

	it("fits the list header to Scriptoscope's drawings, not to its record", async () => {
		// The record's corner is 2. The drawings have one line at three sides,
		// none at the left, and no cells there.
		const layers = layersOf(schemeOf(COLUMN, "background"));
		expect(
			layers.map((layer) => layer.replace(/^url\("[^"]*"\) /, "")),
		).toEqual([
			"100% 0 no-repeat",
			"100% 100% no-repeat",
			"0 0 / calc(100% - 1px) 1px no-repeat",
			"100% 1px / 1px calc(100% - 2px) no-repeat",
			"0 100% / calc(100% - 1px) 1px no-repeat",
			"0 1px / calc(100% - 1px) calc(100% - 2px) no-repeat",
		]);

		const compose = vi.mocked(composeListHeader);
		compose.mockClear();
		await convert(source);
		expect(
			compose.mock.calls.map(([, options]) => [
				options?.columns?.map(({ width }) => width),
				options?.height,
			]),
		).toEqual([
			[[100], 18],
			[[157], 18],
			[[100], 23],
			[[131], 21],
		]);
	});

	it("writes the list's colors", () => {
		expect(reportOf(converted, "list.colors")).toEqual({
			part: "list.colors",
			status: "exact",
		});
		const { scheme } = converted.rules;
		const face = "background-color: rgb(242 237 225)";
		const text = "color: rgb(26 24 19)";
		for (const [selector, declarations] of [
			[".classicyTableContainer", [face]],
			["tr.classicyTableRow:not(.selected)", [face, text]],
			[".classicyScrollArea.classicyListBox:not(.disabled)", [face]],
			[
				".classicyListBox:not(.disabled) .classicyListBoxOption:not(.selected, .disabled)",
				[text],
			],
			[`${FINDER_LIST} td.classicyTableCellSorted`, [face, text]],
			[
				`${FINDER_LIST}.classicyTableContainer`,
				[
					"background-image: linear-gradient(rgb(242 237 225), rgb(242 237 225))",
				],
			],
			[
				"tr.classicyTableRow",
				[
					// The divider's pattern, which is painted, not its color.
					"border-top-color: rgb(242 237 225)",
					"border-bottom-color: rgb(242 237 225)",
				],
			],
			[ICON_VIEW, [face]],
			// The fill is as wide as the window: a view that scrolls goes past it.
			[
				`.classicyScrollAreaViewport:has(> .classicyWindowContentsInner > ${ICON_VIEW})`,
				[face],
			],
		] as const)
			expect(declarationsOf(scheme, selector), selector).toEqual(declarations);
	});

	it("keeps the list's color under a selected name", () => {
		// These two lists highlight the name alone: the core gives a selected
		// row their face, which is now the scheme's.
		expect(
			declarationsOf(
				converted.rules.scheme,
				`${FINDER_LIST} tr.classicyTableRow.selected, .classicyFindFileResults .classicyFindFileResultsList tr.classicyTableRow.selected`,
			),
		).toEqual(["background-color: rgb(242 237 225)", "color: rgb(26 24 19)"]);
	});

	it("tells the list's colors apart", async () => {
		// Four of the fixture's elements stand in for the four colors.
		const ids: Record<number, number> = {
			[-9550]: -9982,
			[-9549]: -9980,
			[-9548]: -9983,
			[-9551]: -9552,
		};
		const { rules, models } = await convert({
			...source,
			element: (id) => {
				const as = ids[id] === undefined ? null : source.element(ids[id]);
				const own = source.element(id);
				if (!as || !own) return own;
				const { background } = as.element.colorSamples ?? {};
				const { colorSamples } = own.element;
				if (!colorSamples || !background) return own;
				return {
					...own,
					element: {
						...own.element,
						bodyPattern: undefined,
						colorSamples: {
							...colorSamples,
							background:
								id === -9549
									? { ...background, displayRgb: [1, 2, 3] }
									: background,
						},
					},
				};
			},
		});
		const { scheme } = rules;
		expect(declarationsOf(scheme, ".classicyTableContainer")).toEqual([
			"background-color: rgb(198 188 171)",
		]);
		expect(
			declarationsOf(scheme, `${FINDER_LIST} td.classicyTableCellSorted`),
		).toEqual(["background-color: rgb(1 2 3)", "color: rgb(26 24 19)"]);
		expect(declarationsOf(scheme, "tr.classicyTableRow")).toContain(
			"border-top-color: rgb(242 237 225)",
		);
		expect(declarationsOf(scheme, ICON_VIEW)).toEqual([
			"background-color: rgb(255 252 243)",
		]);
		const model = models.find(({ part }) => part === "list.colors");
		expect(
			["background", "listBox", "sort", "divider", "iconView"].map((state) =>
				pixelAt(model?.draw(state, 3, 2) ?? null, 2, 1),
			),
		).toEqual([
			[198, 188, 171, 255],
			[198, 188, 171, 255],
			[1, 2, 3, 255],
			[242, 237, 225, 255],
			[255, 252, 243, 255],
		]);
	});

	it("draws a list's pattern under the whole list", async () => {
		const result = await convert(
			withColors({
				[-9550]: { pattern: dotted([10, 20, 30], [40, 50, 60]) },
			}),
		);
		expect(reportOf(result, "list.colors")).toEqual({
			part: "list.colors",
			status: "exact",
		});
		const { scheme } = result.rules;
		const list = declarationsOf(scheme, ".classicyTableContainer");
		expect(list).toContain("background-color: rgb(10 20 30)");
		expect(propertyOf(list, "background-image")).toMatch(/^url\("data:/);
		expect(list).toContain("background-repeat: repeat");
		// It moves with the rows of a list that scrolls.
		expect(list).toContain("background-attachment: local");
		// The rows show the list's, and do not each start it anew.
		expect(
			declarationsOf(scheme, "tr.classicyTableRow:not(.selected)"),
		).toEqual(["background-color: transparent", "color: rgb(26 24 19)"]);
		expect(
			schemeOf(
				".classicyListBox:not(.disabled) .classicyListBoxViewport",
				"background-image",
				result,
			),
		).toBe(propertyOf(list, "background-image"));
		// The sorted column's stripe lies over it.
		const finder = declarationsOf(
			scheme,
			`${FINDER_LIST}.classicyTableContainer`,
		);
		expect(finder).toEqual([
			`background-image: linear-gradient(rgb(242 237 225), rgb(242 237 225)), ${propertyOf(list, "background-image")}`,
			"background-position: var(--classicy-table-sorted-start) top, 0 0",
			"background-size: var(--classicy-table-sorted-width) 100%, auto",
			"background-repeat: no-repeat, repeat",
		]);
	});

	it("draws the sorted column's pattern in the column's stripe", async () => {
		const pattern = dotted([10, 20, 30], [40, 50, 60]);
		const result = await convert(withColors({ [-9549]: { pattern } }));
		expect(reportOf(result, "list.colors")?.status).toBe("exact");
		const [stripe, ...rest] = declarationsOf(
			result.rules.scheme,
			`${FINDER_LIST}.classicyTableContainer`,
		);
		expect(rest).toEqual([]);
		// A stretched layer repeats nothing: the picture itself repeats the
		// pattern, in the pattern's own size.
		const svg = atob(
			stripe.match(
				/^background-image: url\("data:image\/svg\+xml;base64,([^"]*)"\)$/,
			)?.[1] ?? "",
		);
		expect(svg).toContain('width="4" height="2" patternUnits="userSpaceOnUse"');
		expect(svg).toContain(dataUri(pattern));
		expect(svg).toContain('<rect width="100%" height="100%" fill="url(#p)"/>');
		// What lies over the stripe is clear.
		for (const selector of [
			`${FINDER_LIST} td.classicyTableCellSorted`,
			`${FINDER_LIST} tr.classicyTableRow:not(.selected), ${FINDER_LIST} tr.classicyTableRow.selected`,
		])
			expect(declarationsOf(result.rules.scheme, selector)).toContain(
				"background-color: transparent",
			);
	});

	it("draws the icon view's pattern", async () => {
		const result = await convert(
			withColors({
				[-9551]: { pattern: dotted([10, 20, 30], [40, 50, 60]) },
			}),
		);
		expect(reportOf(result, "list.colors")?.status).toBe("exact");
		for (const selector of [
			ICON_VIEW,
			`.classicyScrollAreaViewport:has(> .classicyWindowContentsInner > ${ICON_VIEW})`,
		]) {
			expect(schemeOf(selector, "background-color", result)).toBe(
				"rgb(10 20 30)",
			);
			expect(schemeOf(selector, "background-image", result)).toMatch(
				/^url\("data:/,
			);
		}
		const model = modelOf(result, "list.colors");
		const drawn = model.draw("iconView", 9, 5);
		expect(pixelAt(drawn, 0, 0)).toEqual([10, 20, 30, 255]);
		// The dot, and the dots of the next tiles.
		for (const [x, y] of [
			[1, 1],
			[5, 1],
			[5, 3],
		])
			expect(pixelAt(drawn, x, y)).toEqual([40, 50, 60, 255]);
	});

	it("says so of a divider's pattern, which no border can have", async () => {
		const result = await convert(
			withColors({
				[-9548]: {
					ground: [1, 2, 3],
					pattern: dotted([10, 20, 30], [40, 50, 60]),
				},
			}),
		);
		expect(reportOf(result, "list.colors")).toEqual({
			part: "list.colors",
			status: "approximate",
			reason: DIVIDER_PATTERN_REASON,
		});
		expect(declarationsOf(result.rules.scheme, "tr.classicyTableRow")).toEqual([
			"border-top-color: rgb(1 2 3)",
			"border-bottom-color: rgb(1 2 3)",
		]);
	});

	it("gives a sorted cell the sorted column's text color", async () => {
		const sorted = `${FINDER_LIST} td.classicyTableCellSorted`;
		const light = await convert(
			withColors({
				[-9549]: { ground: [104, 104, 104], text: [255, 255, 255] },
			}),
		);
		expect(declarationsOf(light.rules.scheme, sorted)).toEqual([
			"background-color: rgb(104 104 104)",
			"color: rgb(255 255 255)",
		]);
		for (const text of [[104, 104, 104] as Rgb, null]) {
			const without = await convert(
				withColors({ [-9549]: { ground: [104, 104, 104], text } }),
			);
			expect(declarationsOf(without.rules.scheme, sorted)).toEqual([
				"background-color: rgb(104 104 104)",
			]);
		}
	});

	it("draws the sorted column as the list where the scheme has no color for it", async () => {
		const bare = await convert(withoutElements(source, [-9549, -9548]));
		expect(reportOf(bare, "list.colors")).toEqual({
			part: "list.colors",
			status: "approximate",
			reason: "no sort color; the background color is used",
		});
		expect(
			declarationsOf(
				bare.rules.scheme,
				`${FINDER_LIST} td.classicyTableCellSorted`,
			),
		).toEqual(["background-color: rgb(242 237 225)"]);
		// Platinum's lines stay.
		expect(bare.rules.scheme).not.toContain("border-top-color");

		const lines = await convert(withoutElements(source, [-9548]));
		expect(reportOf(lines, "list.colors")).toEqual({
			part: "list.colors",
			status: "approximate",
			reason: "no divider color; Platinum's is kept",
		});
	});
});

it("gives the core's black words in a row the list's text color", async () => {
	const row = "tr.classicyTableRow";
	expect(inheritingIn(converted, row)).toEqual([wordsIn(row)]);
	const dark = { ground: [49, 49, 49] as Rgb, text: [137, 137, 137] as Rgb };
	expect(
		inheritingIn(await convert(withColors({ [-9550]: dark })), row),
	).toEqual([wordsIn(row, [...WORDS, LINKS])]);
	expect(
		inheritingIn(await convert(withoutElements(source, [-9550])), row),
	).toEqual([]);
});

describe("the names of the icons in a Finder window", () => {
	const name = `${ICON_VIEW} .classicyIcon:not(.selected) p`;
	const named = async (ground: Rgb, text: Rgb | null) =>
		rulesIn(
			(await convert(withColors({ [-9551]: { ground, text } }))).rules.scheme,
		).find(({ selector }) => selector === name)?.declarations;

	it("have no pale box of their own on the scheme's color", async () => {
		const clear = "background-color: transparent";
		expect(await named([201, 202, 203], null)).toEqual([clear]);
		expect(await named([1, 2, 3], [201, 202, 203])).toEqual([
			clear,
			"color: rgb(201 202 203)",
		]);
	});

	it("keep the box where the words would not show without it", async () => {
		expect(await named([1, 2, 3], null)).toBeUndefined();
		expect(await named([201, 202, 203], [190, 190, 190])).toBeUndefined();
	});
});

describe("the desktop's text and the dialogs", () => {
	it("writes the desktop text's colors", () => {
		expect(reportOf(converted, "desktop.text")).toEqual({
			part: "desktop.text",
			status: "exact",
		});
		expect(
			declarationsOf(
				converted.rules.scheme,
				".classicyDesktopIcon:not(.selected) p",
			),
			// The pattern, which is one color, not the color the record points at.
		).toEqual(["color: rgb(26 24 19)", "background: rgb(242 237 225)"]);
	});

	it("draws the desktop text's pattern, and no text in its color", async () => {
		const result = await convert(
			withColors({
				[-9552]: {
					text: [10, 20, 30],
					pattern: dotted([10, 20, 30], [40, 50, 60]),
				},
			}),
		);
		expect(reportOf(result, "desktop.text")?.status).toBe("exact");
		const name = ".classicyDesktopIcon:not(.selected) p";
		expect(schemeOf(name, "background", result)).toMatch(
			/^url\("data:[^"]*"\) 0 0 repeat rgb\(10 20 30\)$/,
		);
		// The text sample is the pattern's own main color.
		expect(schemeOf(name, "color", result)).toBeUndefined();
	});

	it("reports a color the scheme lacks as not converted", async () => {
		const reason = "the scheme has no color for it";
		for (const part of ["dialog.colors", "alert.colors"])
			expect(reportOf(converted, part)).toEqual({
				part,
				status: "not-converted",
				reason,
			});
		expect(allRules(converted.rules)).not.toContain("Modal");
		const bare = await convert(
			withoutElements(source, [-9550, -9549, -9548, -9551, -9552]),
		);
		for (const part of ["list.colors", "desktop.text"])
			expect(reportOf(bare, part)).toEqual({
				part,
				status: "not-converted",
				reason,
			});
		expect(bare.rules.scheme).not.toMatch(/TableRow|ListBox|DesktopIcon/);
	});

	it("writes the dialogs' colors and the alerts' under their own windows", async () => {
		// The fixture has none of the four ids: the list's divider stands in.
		const { reports, rules } = await convert(
			withColors({
				[-9776]: { as: -9548, ground: [1, 2, 3], text: [201, 202, 203] },
				[-9775]: { as: -9548 },
				[-9774]: { as: -9548, ground: [4, 5, 6], text: [204, 205, 206] },
				[-9773]: { as: -9548 },
			}),
		);
		expect(reports.slice(-4)).toEqual([
			{ part: "dialog.colors", status: "exact" },
			{ part: "alert.colors", status: "exact" },
			{ part: "dialog.colors#inactive", status: "unused" },
			{ part: "alert.colors#inactive", status: "unused" },
		]);
		const legend = " .classicyControlGroupLegend:not(.classicyTabsHolder *)";
		for (const [windows, ground, text] of [
			[DIALOGS, "rgb(1 2 3)", "rgb(201 202 203)"],
			[ALERTS, "rgb(4 5 6)", "rgb(204 205 206)"],
		] as const) {
			const face = `background-color: var(--classicy-window-contents-bg, ${ground})`;
			expect(declarationsOf(rules.scheme, all(windows))).toEqual([face]);
			// A title on a tab pane has the pane's color, in a dialog too.
			expect(declarationsOf(rules.scheme, all(windows, legend))).toEqual([
				face,
			]);
			// The words in the window inherit it. A window that was given a color
			// of its own keeps the black that goes with it.
			expect(declarationsOf(rules.scheme, all(windows, OWN_COLOR))).toEqual([
				`color: ${text}`,
			]);
		}
	});

	it("keeps the words black on the faces of Platinum's in a dialog", async () => {
		const parent = ".classicyWindowContentsModal";
		const colors = { as: -9548, ground: [1, 2, 3] as Rgb };
		const light = await convert(
			withColors({ [-9776]: { ...colors, text: [201, 202, 203] } }),
		);
		const kept = facesIn(light, parent);
		expect(kept).not.toEqual([]);
		for (const { selector, declarations } of kept) {
			expect(declarations).toEqual(FACES_KEPT);
			expect(selector).toContain(`${parent} .classicyTabsHolder`);
			// White lists and bars without a color of their own.
			for (const face of [
				".classicyColorPickerModeList",
				".quickTimePlayerVideoControlsHolder",
				// A title that a host gave a plain color of its own.
				'.classicyControlGroupLegend[style*="background-color"]:not([style*="var("], [style*="transparent"])',
			])
				expect(`, ${selector}, `).toContain(`, ${parent} ${face}, `);
		}
		// No color of the scheme's, and nothing to keep.
		const blind = await convert(
			withColors({ [-9776]: { ...colors, text: [1, 2, 3] } }),
		);
		expect(facesIn(blind, parent)).toEqual([]);
		expect(rulesIn(blind.rules.scheme)).not.toContainEqual(
			expect.objectContaining({ selector: all(DIALOGS, OWN_COLOR) }),
		);
	});

	it("gives the core's black words in a dialog the dialog's text color", async () => {
		const parent = ".classicyWindowContentsModal";
		const inheriting = async (ground: Rgb, text: Rgb) =>
			inheritingIn(
				await convert(withColors({ [-9776]: { as: -9548, ground, text } })),
				parent,
			);
		// The dialogs' colors are the alerts' too. A link's dark blue does not
		// show on black: it has the text's color, and its line.
		const withLinks = wordsIn(parent, [...WORDS, LINKS]);
		expect(await inheriting([0, 0, 0], [152, 152, 152])).toEqual([
			withLinks,
			withLinks,
		]);
		// It stays where it shows, and where the text shows no better.
		const words = wordsIn(parent);
		expect(await inheriting([168, 212, 120], [198, 0, 0])).toEqual([
			words,
			words,
		]);
		expect(await inheriting([0, 0, 0], [10, 10, 10])).toEqual([words, words]);
		expect(await inheriting([0, 0, 0], [0, 0, 0])).toEqual([]);
	});

	it("gives the windows in Platinum's dialog gray the dialogs' color", async () => {
		const color = {
			as: -9548,
			ground: [1, 2, 3] as Rgb,
			text: [201, 202, 203] as Rgb,
		};
		const result = await convert(withColors({ [-9776]: color }));
		const legend = " .classicyControlGroupLegend:not(.classicyTabsHolder *)";
		// By their own `backgroundColor`, and the three control panels that
		// paint it in their own sheets.
		for (const contents of GRAY) {
			expect(declarationsOf(result.rules.scheme, contents)).toEqual([
				"background-color: rgb(1 2 3)",
				"color: rgb(201 202 203)",
			]);
			// The boxes in it that are painted in the window's color.
			expect(declarationsOf(result.rules.scheme, `${contents} > *`)).toEqual([
				"--classicy-window-contents-bg: rgb(1 2 3)",
			]);
			// A group box's title hides the box's line, but not on a tab pane.
			expect(declarationsOf(result.rules.scheme, contents + legend)).toEqual([
				"background-color: rgb(1 2 3)",
			]);
			expect(facesIn(result, contents)).toHaveLength(1);
			expect(inheritingIn(result, contents)).toHaveLength(1);
		}
		const modal =
			'[style*="--classicy-window-contents-bg: var(--color-system-03)"]';
		expect(declarationsOf(result.rules.scheme, all(DIALOGS, modal))).toEqual([
			"background-color: rgb(1 2 3)",
			"color: rgb(201 202 203)",
		]);
		expect(
			declarationsOf(result.rules.scheme, all(DIALOGS, modal + legend)),
		).toEqual(["background-color: rgb(1 2 3)"]);
		// An alert's color is often a warning's.
		const alert = await convert(withColors({ [-9774]: color }));
		for (const contents of GRAY)
			expect(alert.rules.scheme).not.toContain(contents);

		const pattern = dotted([10, 20, 30], [40, 50, 60]);
		const tiled = await convert(
			withColors({ [-9776]: { as: -9548, pattern } }),
		);
		expect(schemeOf(GRAY[0], "background", tiled)).toMatch(
			/^url\("data:[^"]*"\) 0 0 repeat rgb\(10 20 30\)$/,
		);
		expect(declarationsOf(tiled.rules.scheme, `${GRAY[0]} > *`)).toEqual([
			"--classicy-window-contents-bg: rgb(10 20 30)",
			"image-rendering: auto",
		]);
	});

	it("says so of an alert that has the dialogs' colors", async () => {
		const color = { as: -9548, ground: [1, 2, 3] as Rgb };
		const borrowed = await convert(withColors({ [-9776]: color }));
		expect(reportOf(borrowed, "dialog.colors")?.status).toBe("exact");
		expect(reportOf(borrowed, "alert.colors")).toEqual({
			part: "alert.colors",
			status: "approximate",
			reason: "no alert color; the dialog color is used",
		});
		expect(schemeOf(all(ALERTS), "background-color", borrowed)).toBe(
			schemeOf(all(DIALOGS), "background-color", borrowed),
		);
		// A dialog borrows nothing of an alert's, which is often a warning's.
		const alone = await convert(withColors({ [-9774]: color }));
		expect(reportOf(alone, "alert.colors")?.status).toBe("exact");
		expect(reportOf(alone, "dialog.colors")?.status).toBe("not-converted");
		expect(alone.rules.scheme).not.toContain(all(DIALOGS));
	});

	it("draws a dialog's pattern", async () => {
		const result = await convert(
			withColors({
				[-9776]: { as: -9548, pattern: dotted([10, 20, 30], [40, 50, 60]) },
			}),
		);
		expect(reportOf(result, "dialog.colors")).toEqual({
			part: "dialog.colors",
			status: "approximate",
			reason: TITLE_PATTERN_REASON,
		});
		expect(schemeOf(all(DIALOGS), "background", result)).toMatch(
			/^var\(--classicy-window-contents-bg, url\("data:[^"]*"\) 0 0 repeat rgb\(10 20 30\)\)$/,
		);
	});
});

it("reports the rows and models them in the table's order", () => {
	const parts = [
		"tabs.large",
		"tabs.small",
		"tabs.pane",
		"window.header",
		"list.header",
		"list.colors",
		"desktop.text",
		"dialog.colors",
		"alert.colors",
	];
	expect(TAB_AND_LIST_ROWS.map(({ part }) => part)).toEqual(parts);
	expect(converted.reports.map(({ part }) => part)).toEqual(parts);
	expect(converted.models.map(({ part, states }) => [part, ...states])).toEqual(
		[
			[
				"tabs.large",
				...["rear", "rearPressed", "rearDisabled"],
				...["front", "frontPressed", "frontDisabled"],
			],
			[
				"tabs.small",
				...["rear", "rearPressed", "rearDisabled"],
				...["front", "frontPressed", "frontDisabled"],
			],
			["tabs.pane", "large", "small", "largeDisabled", "smallDisabled"],
			["window.header", "normal", "dimmed"],
			["list.header", "normal"],
			["list.colors", "background", "listBox", "sort", "divider", "iconView"],
			["desktop.text", "text"],
		],
	);
	expect(PARTS).toContainEqual({
		rows: TAB_AND_LIST_ROWS,
		convert: convertTabsAndLists,
	});
});
