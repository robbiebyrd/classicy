import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ArtStore, scopeOf } from "../emit/sheet.ts";
import { drawStrip, stripFromArt } from "../models/strip.ts";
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
import { withoutElements } from "../testing/sources.ts";
import { PARTS } from "./index.ts";
import { convertScrollBars, SCROLL_BAR_ROWS } from "./scrollBars.ts";

const scope = scopeOf("kaleidoscope-test");
/** Takes away Platinum's paint, and the thumb's grip, which is a picture. */
const CLEARED =
	"border-color: transparent; border-radius: 0; box-shadow: none; background-color: transparent; background-image: none";
/** What every selector of a normal bar holds: the small ones have their own. */
const OUTSIDE = ":not(.classicyScrollAreaSmall *)";
/** The same for a scheme without small forms: those bars stay Platinum's. */
const OUTSIDE_UTILITY = ":not(.classicyWindowUtility *)";
const HORIZONTAL = `.classicyScrollBarHorizontal${OUTSIDE}`;
const VERTICAL = `.classicyScrollBarVertical${OUTSIDE}`;
const START = '[data-classicy-part="scroll-arrow-start"]';
const TRACK = '[data-classicy-part="scroll-track"]';
const END = '[data-classicy-part="scroll-arrow-end"]';
const THUMB = '[data-classicy-part="scroll-thumb"]';
const START_TWIN = '[data-classicy-part="scroll-arrow-start-twin"]';
const END_TWIN = '[data-classicy-part="scroll-arrow-end-twin"]';
const SMALL = ".classicyScrollAreaSmall";
/** On the desktop's root, which the scope names too. */
const DOUBLE = ".classicyDesktopDoubleArrows";

const range = (from: number, to: number) =>
	Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** The small forms, single and double-headed, but the ghosts. */
const SMALL_FORMS = [...range(-8270, -8255), ...range(-8252, -8249)];
const DOUBLE_FORMS = [
	...range(-8284, -8281),
	...range(-8276, -8273),
	...range(-8266, -8263),
	...range(-8258, -8255),
];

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
	converted = await convertScrollBars(source, scope, new ArtStore());
});
afterAll(() => source.dispose());

const artOf = (id: number): Image => {
	const found = source.element(id);
	if (!found) throw new Error(`the scheme has no element ${id}`);
	return found.image;
};
const urlOf = (image: Image) => `url("${dataUri(image)}")`;
const pieceOf = (id: number, rect: Rect) => urlOf(crop(artOf(id), rect));

/** The first and the last 16 by 16 pixels of a strip, and the pixel between. */
const FIRST = { x: 0, y: 0, w: 16, h: 16 };
const LAST_ACROSS = { x: 17, y: 0, w: 16, h: 16 };
const LAST_DOWN = { x: 0, y: 17, w: 16, h: 16 };
const MIDDLE_ACROSS = { x: 16, y: 0, w: 1, h: 16 };
const MIDDLE_DOWN = { x: 0, y: 16, w: 16, h: 1 };

const rulesOf = (css: string) =>
	[...css.matchAll(/^(.+?) \{ (.*) \}$/gm)].map(([, selector, body]) => ({
		selector,
		body,
	}));

/**
 * The declarations of the one rule with this selector: one that starts with
 * `DOUBLE` is the root's own.
 */
const bodyOf = (selector: string, { rules }: Converted = converted) => {
	const scoped = `${scope}${selector.startsWith(DOUBLE) ? "" : " "}${selector}`;
	const found = rulesOf(rules.scheme).filter(
		(each) => each.selector === scoped,
	);
	expect(found, selector).toHaveLength(1);
	return found[0].body;
};

const sprite = (url: string) =>
	`background: ${url} no-repeat; background-origin: border-box; image-rendering: pixelated`;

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

const convertWithout = (ids: number[]) =>
	convertScrollBars(withoutElements(source, ids), scope, new ArtStore());

const reportsOf = async (changed: SchemeSource) =>
	(await convertScrollBars(changed, scope, new ArtStore())).reports;

/** Every selector of a conversion's rules, the lists taken apart. */
const selectorsOf = ({ rules }: Converted) =>
	[...rulesOf(rules.reset), ...rulesOf(rules.scheme)].flatMap(({ selector }) =>
		selector.split(", "),
	);
/** Those of the normal bars with one arrow at each end. */
const normalSelectors = (from: Converted) =>
	selectorsOf(from).filter(
		(selector) =>
			!selector.includes(` ${SMALL}`) &&
			!selector.includes(DOUBLE) &&
			selector.includes(".classicyScrollBar"),
	);

describe("convertScrollBars", () => {
	it("converts both bars exactly", () => {
		expect(
			converted.reports.filter(({ status }) => status === "exact"),
		).toEqual([
			{
				part: "scroll-bar.horizontal",
				status: "exact",
				differingPixels: 0,
				checkedSizes: ["120x16", "201x16"],
			},
			{
				part: "scroll-bar.vertical",
				status: "exact",
				differingPixels: 0,
				checkedSizes: ["16x120", "16x201"],
			},
		]);
	});

	// One pixel of one form is changed, and Scriptoscope still draws the
	// scheme's own: it differs once in each composition that shows it, at the
	// two lengths.
	it.each([
		["the left arrow", -8286, 8, "normal at three values, down, thumb", 10],
		["the right arrow", -8286, 25, "normal at three values, up, thumb", 10],
		["the pressed left arrow", -8285, 8, "up", 2],
		["the pressed right arrow", -8285, 25, "down", 2],
		["the thumb", -10206, 11, "normal at three values, up, down", 10],
		["the pressed thumb", -10205, 11, "thumb", 2],
		["the bar with nothing to scroll", -8287, 8, "disabled", 2],
		["the inactive bar", -8288, 8, "inactive", 2],
	])("checks %s", async (_, id, x, _compositions, count) => {
		const changed = withArt(id, (image) => {
			const dot = createImage(1, 1);
			dot.data.set([1, 2, 3, 255]);
			paste(image, dot, x, 8);
			return image;
		});
		const reports = await reportsOf(changed);
		expect(reports[0]).toEqual({
			part: "scroll-bar.horizontal",
			status: "approximate",
			differingPixels: count,
			checkedSizes: ["120x16", "201x16"],
		});
		expect(
			reports.find(({ part }) => part === "scroll-bar.vertical")?.status,
		).toBe("exact");
	});

	it("sets the bar's thickness through the theme", () => {
		expect(converted.measurements).toEqual({ window: { scrollbarSize: 16 } });
	});

	it("puts one arrow at each end", () => {
		expect(bodyOf(`${HORIZONTAL} ${START}`)).toBe(
			`order: 10; ${sprite(pieceOf(-8286, FIRST))}`,
		);
		expect(bodyOf(`${HORIZONTAL} ${END}`)).toBe(
			sprite(pieceOf(-8286, LAST_ACROSS)),
		);
		expect(bodyOf(`${HORIZONTAL} ${START}.pressed`)).toBe(
			sprite(pieceOf(-8285, FIRST)),
		);
		expect(bodyOf(`${HORIZONTAL} ${END}.pressed`)).toBe(
			sprite(pieceOf(-8285, LAST_ACROSS)),
		);
		expect(bodyOf(`${VERTICAL} ${START}`)).toBe(
			`order: 10; ${sprite(pieceOf(-8278, FIRST))}`,
		);
		expect(bodyOf(`${VERTICAL} ${END}`)).toBe(
			sprite(pieceOf(-8278, LAST_DOWN)),
		);
		expect(bodyOf(`${VERTICAL} ${START}.pressed`)).toBe(
			sprite(pieceOf(-8277, FIRST)),
		);
		expect(bodyOf(`${VERTICAL} ${END}.pressed`)).toBe(
			sprite(pieceOf(-8277, LAST_DOWN)),
		);
	});

	it("tiles the track", async () => {
		const BOX = "background-origin: border-box; image-rendering: pixelated";
		// The fixture's middle is one pixel long.
		expect(bodyOf(`${HORIZONTAL} ${TRACK}`)).toBe(
			`background: ${pieceOf(-8286, MIDDLE_ACROSS)} 0 0 / 100% 16px no-repeat; ${BOX}`,
		);
		expect(bodyOf(`${VERTICAL} ${TRACK}`)).toBe(
			`background: ${pieceOf(-8278, MIDDLE_DOWN)} 0 0 / 16px 100% no-repeat; ${BOX}`,
		);

		// A middle of two pixels, which are not alike.
		const middle = createImage(2, 16);
		for (let i = 0; i < 32; i++) middle.data.set([i, 0, 0, 255], i * 4);
		const longer = withArt(-8286, (image) => {
			const art = createImage(34, 16);
			paste(art, image, 0, 0);
			paste(art, crop(image, LAST_ACROSS), 18, 0);
			paste(art, middle, 16, 0);
			return art;
		});
		const tiled = await convertScrollBars(longer, scope, new ArtStore());
		expect(bodyOf(`${HORIZONTAL} ${TRACK}`, tiled)).toBe(
			`background: ${urlOf(middle)} 0 0 repeat-x; ${BOX}`,
		);
	});

	it("fixes the thumb's length", () => {
		expect(bodyOf(`${HORIZONTAL} ${THUMB}`)).toBe(
			`${sprite(urlOf(artOf(-10206)))}; min-width: 23px; max-width: 23px`,
		);
		expect(bodyOf(`${VERTICAL} ${THUMB}`)).toBe(
			`${sprite(urlOf(artOf(-10208)))}; min-height: 23px; max-height: 23px`,
		);
		expect(bodyOf(`${HORIZONTAL} ${THUMB}.dragging`)).toBe(
			sprite(urlOf(artOf(-10205))),
		);
		expect(bodyOf(`${VERTICAL} ${THUMB}.dragging`)).toBe(
			sprite(urlOf(artOf(-10207))),
		);
	});

	it("draws a bar with nothing to scroll and an inactive bar", () => {
		for (const [state, across, down] of [
			["fits", -8287, -8279],
			["inactive", -8288, -8280],
		] as const) {
			const horizontal = `.classicyScrollBar.${state}${HORIZONTAL}`;
			const vertical = `.classicyScrollBar.${state}${VERTICAL}`;
			expect(bodyOf(`${horizontal} ${START}`)).toBe(
				sprite(pieceOf(across, FIRST)),
			);
			expect(bodyOf(`${horizontal} ${TRACK}`)).toContain(
				`${pieceOf(across, MIDDLE_ACROSS)} 0 0 / 100% 16px no-repeat`,
			);
			expect(bodyOf(`${horizontal} ${END}`)).toBe(
				sprite(pieceOf(across, LAST_ACROSS)),
			);
			expect(bodyOf(`${vertical} ${START}`)).toBe(sprite(pieceOf(down, FIRST)));
			expect(bodyOf(`${vertical} ${TRACK}`)).toContain(
				`${pieceOf(down, MIDDLE_DOWN)} 0 0 / 16px 100% no-repeat`,
			);
			expect(bodyOf(`${vertical} ${END}`)).toBe(
				sprite(pieceOf(down, LAST_DOWN)),
			);
		}
		for (const bar of [HORIZONTAL, VERTICAL])
			expect(bodyOf(`.classicyScrollBar.inactive${bar} ${THUMB}`)).toBe(
				"visibility: hidden",
			);
		// Of two rules as specific as each other the later one counts: a bar can
		// be in both states, and its window's is the one to show.
		const selectors = rulesOf(converted.rules.scheme).map(
			({ selector }) => selector,
		);
		const at = (state: string, bar: string) =>
			selectors.indexOf(`${scope} .classicyScrollBar.${state}${bar} ${START}`);
		for (const bar of [HORIZONTAL, VERTICAL])
			expect(at("inactive", bar)).toBeGreaterThan(at("fits", bar));
	});

	it("clears what Platinum paints on the parts, and leaves their boxes", () => {
		const reset = rulesOf(converted.rules.reset).filter(
			({ selector }) =>
				selector.includes(OUTSIDE) && !selector.includes(DOUBLE),
		);
		expect(reset.map(({ selector }) => selector)).toEqual(
			[HORIZONTAL, VERTICAL].map((bar) =>
				[START, TRACK, END, THUMB]
					.map((part) => `${scope} ${bar} ${part}`)
					.join(", "),
			),
		);
		for (const { body } of reset) expect(body).toBe(CLEARED);
	});

	it("lists only the ghost forms as unused", () => {
		expect(
			converted.reports.filter(({ status }) => status === "unused"),
		).toEqual(
			[
				"scroll-bar.horizontal#ghost",
				"scroll-bar.vertical#ghost",
				"scroll-bar.small#vertical-ghost",
				"scroll-bar.small#horizontal-ghost",
			].map((part) => ({ part, status: "unused" })),
		);
	});

	it("reports both new parts as unchecked", () => {
		for (const part of ["scroll-bar.small", "scroll-bar.double"])
			expect(converted.reports).toContainEqual({
				part,
				status: "unchecked",
				reason: "Scriptoscope has no drawing to check it against",
			});
	});

	it("keeps the normal bars off a small scroll area", () => {
		const selectors = normalSelectors(converted);
		// Four parts to reset in each bar; seven rules, and seven for its states.
		expect(selectors).toHaveLength(36);
		for (const selector of selectors) {
			expect(selector).toContain(OUTSIDE);
			expect(selector).not.toContain(".classicyWindowUtility");
		}
	});

	it("leaves a utility window's bars alone without small art", async () => {
		const bare = await convertWithout(SMALL_FORMS);
		expect(bare.layout?.scrollBar?.small).toBe(false);
		const selectors = normalSelectors(bare);
		expect(selectors).toHaveLength(36);
		for (const selector of selectors)
			expect(selector).toContain(OUTSIDE_UTILITY);
		expect(selectorsOf(bare).join()).not.toContain(SMALL);
		expect(selectorsOf(bare).join()).not.toContain("SmallScrollBars");
		expect(bare.reports).toContainEqual({
			part: "scroll-bar.small",
			status: "not-converted",
			reason: "the scheme has no art for it",
		});
		expect(bare.models.map(({ part }) => part)).toEqual([
			"scroll-bar.horizontal",
			"scroll-bar.vertical",
			"scroll-bar.double",
		]);
		// Platinum draws no pair of arrows.
		const hidden = [END_TWIN, START_TWIN].map(
			(twin) => `${scope}${DOUBLE} .classicyWindowUtility ${twin}`,
		);
		expect(rulesOf(bare.rules.scheme)).toContainEqual({
			selector: hidden.join(", "),
			body: "display: none",
		});
	});

	it("needs the small art of both bars", async () => {
		const half = await convertWithout([-8260]);
		expect(half.layout?.scrollBar?.small).toBe(false);
		expect(selectorsOf(half).join()).not.toContain(SMALL);
	});

	it("goes on without the small bars when they cannot be converted", async () => {
		const broken = await convertScrollBars(
			withArt(-8268, () => {
				throw new Error("broken");
			}),
			scope,
			new ArtStore(),
		);
		expect(broken.layout?.scrollBar?.small).toBe(false);
		expect(broken.reports).toContainEqual({
			part: "scroll-bar.small",
			status: "not-converted",
			reason: "could not be converted: broken",
		});
		expect(broken.reports[0].status).toBe("exact");
	});

	it("draws a pressed bar from the normal art where the scheme has no other", async () => {
		const [report] = await reportsOf(withoutElements(source, [-8285]));
		expect(report).toMatchObject({
			part: "scroll-bar.horizontal",
			status: "approximate",
			reason: "no pressed art; the normal art is used",
		});
		const bare = await convertWithout([-8287, -8288]);
		expect(bare.reports[0].reason).toBe("no fits art; the normal art is used");
		expect(
			bodyOf(`.classicyScrollBar.inactive${HORIZONTAL} ${START}`, bare),
		).toBe(sprite(pieceOf(-8286, FIRST)));
	});

	it("keeps Platinum's bar where the scheme has no art for one", async () => {
		const NO_ART = "the scheme has no art for it";
		const one = await convertWithout([-8286]);
		expect(one.reports[0]).toEqual({
			part: "scroll-bar.horizontal",
			status: "not-converted",
			reason: NO_ART,
		});
		// Platinum's bar has no twins, and no other rule names it.
		expect(
			rulesOf(one.rules.reset + one.rules.scheme).filter(({ selector }) =>
				selector.includes(HORIZONTAL),
			),
		).toEqual([
			{
				selector: [END_TWIN, START_TWIN]
					.map((twin) => `${scope}${DOUBLE} ${HORIZONTAL} ${twin}`)
					.join(", "),
				body: "display: none",
			},
		]);
		expect(one.layout?.scrollBar?.arrows).toEqual(["single", "double"]);
		expect(one.models.map(({ part }) => part)).toEqual([
			"scroll-bar.vertical",
			"scroll-bar.small",
			"scroll-bar.double",
		]);
		expect(one.measurements).toEqual({ window: { scrollbarSize: 16 } });

		// A track with no thumb would be half a bar.
		const none = await convertWithout([-8278, -10206]);
		expect(none.reports.filter(({ status }) => status !== "unused")).toEqual([
			...["scroll-bar.horizontal", "scroll-bar.vertical"].map((part) => ({
				part,
				status: "not-converted",
				reason: NO_ART,
			})),
			...["scroll-bar.small", "scroll-bar.double"].map((part) => ({
				part,
				status: "not-converted",
				reason: "the scheme's normal bars are not converted",
			})),
		]);
		expect(none.models).toEqual([]);
		expect(none.rules).toEqual({ reset: "", scheme: "" });
		expect(none.measurements).toEqual({});
	});

	it("goes on with one bar when the other cannot be converted", async () => {
		const broken = withArt(-8286, () => {
			throw new Error("broken");
		});
		const reports = await reportsOf(broken);
		expect(reports[0]).toEqual({
			part: "scroll-bar.horizontal",
			status: "not-converted",
			reason: "could not be converted: broken",
		});
		expect(reports).toContainEqual(
			expect.objectContaining({ part: "scroll-bar.vertical", status: "exact" }),
		);
	});

	it("offers one arrow or a pair at each end", async () => {
		for (const each of [converted, await convertWithout(SMALL_FORMS)])
			expect(each.layout?.scrollBar?.arrows).toEqual(["single", "double"]);
		expect(converted.layout).toEqual({
			scrollBar: { small: true, arrows: ["single", "double"] },
		});
	});

	it("gives no layout when the bars are not converted", async () => {
		expect(await convertWithout([-8286, -8278])).not.toHaveProperty("layout");
	});

	it("is unchecked where Scriptoscope draws nothing", async () => {
		const [report] = await reportsOf({
			...source,
			owned: null as unknown as SchemeSource["owned"],
		});
		expect(report).toEqual({
			part: "scroll-bar.horizontal",
			status: "unchecked",
			reason: "Scriptoscope has no drawing to check it against",
		});
	});
});

describe("the small bars", () => {
	const FIRST = { x: 0, y: 0, w: 11, h: 11 };
	const smallRules = (css: string) =>
		rulesOf(css).filter(
			({ selector }) =>
				selector.includes(` ${SMALL}`) && !selector.includes(DOUBLE),
		);

	it("draws the small bars under the small class", () => {
		// Seven rules for each bar and seven for its states, and the sizes'.
		const scheme = smallRules(converted.rules.scheme);
		expect(scheme).toHaveLength(29);
		for (const { selector } of scheme)
			for (const each of selector.split(", "))
				expect(each).toMatch(
					/ \.classicy(ScrollAreaSmall|WindowSmallScrollBars)( |$)/,
				);

		const across = `${SMALL} .classicyScrollBarHorizontal`;
		const down = `${SMALL} .classicyScrollBarVertical`;
		expect(bodyOf(`${across} ${START}`)).toBe(
			`order: 10; ${sprite(pieceOf(-8268, FIRST))}`,
		);
		expect(bodyOf(`${across} ${END}`)).toBe(
			sprite(pieceOf(-8268, { ...FIRST, x: 12 })),
		);
		expect(bodyOf(`${across} ${START}.pressed`)).toBe(
			sprite(pieceOf(-8267, FIRST)),
		);
		expect(bodyOf(`${down} ${END}`)).toBe(
			sprite(pieceOf(-8260, { ...FIRST, y: 12 })),
		);
		expect(bodyOf(`${down} ${END}.pressed`)).toBe(
			sprite(pieceOf(-8259, { ...FIRST, y: 12 })),
		);
		expect(bodyOf(`${across} ${TRACK}`)).toContain(
			`${pieceOf(-8268, { x: 11, y: 0, w: 1, h: 11 })} 0 0 / 100% 11px no-repeat`,
		);
		expect(bodyOf(`${across} ${THUMB}`)).toBe(
			`${sprite(urlOf(artOf(-8250)))}; min-width: 16px; max-width: 16px`,
		);
		expect(bodyOf(`${across} ${THUMB}.dragging`)).toBe(
			sprite(urlOf(artOf(-8249))),
		);
		expect(bodyOf(`${down} ${THUMB}`)).toBe(
			`${sprite(urlOf(artOf(-8252)))}; min-height: 16px; max-height: 16px`,
		);
		expect(bodyOf(`${down} ${THUMB}.dragging`)).toBe(
			sprite(urlOf(artOf(-8251))),
		);
		for (const [state, idAcross, idDown] of [
			["fits", -8269, -8261],
			["inactive", -8270, -8262],
		] as const) {
			const bar = `${SMALL} .classicyScrollBar.${state}`;
			expect(bodyOf(`${bar}.classicyScrollBarHorizontal ${START}`)).toBe(
				sprite(pieceOf(idAcross, FIRST)),
			);
			expect(bodyOf(`${bar}.classicyScrollBarVertical ${START}`)).toBe(
				sprite(pieceOf(idDown, FIRST)),
			);
		}
	});

	it("sets the small thickness where the core reads it", () => {
		expect(rulesOf(converted.rules.scheme)).toContainEqual({
			selector: `${scope} .classicyWindowSmallScrollBars, ${scope} ${SMALL}`,
			body: "--window-scrollbar-size: 11px; --window-scrollbar-arrow-size: 11px",
		});
	});

	it("resets what Platinum paints on a small bar", () => {
		expect(smallRules(converted.rules.reset)).toEqual(
			["Horizontal", "Vertical"].map((orientation) => ({
				selector: [START, TRACK, END, THUMB]
					.map(
						(part) =>
							`${scope} ${SMALL} .classicyScrollBar${orientation} ${part}`,
					)
					.join(", "),
				body: CLEARED,
			})),
		);
	});
});

describe("a pair of arrows at each end", () => {
	/** A cell of a strip that runs across, or down. */
	const cell = (axis: "x" | "y", at: number, length: number, thick: number) =>
		axis === "x"
			? { x: at, y: 0, w: length, h: thick }
			: { x: 0, y: at, w: thick, h: length };

	it.each([
		["horizontal", HORIZONTAL, "x", "width", -8282, 16],
		["vertical", VERTICAL, "y", "height", -8274, 16],
		[
			"small horizontal",
			`${SMALL} .classicyScrollBarHorizontal`,
			"x",
			"width",
			-8264,
			11,
		],
		[
			"small vertical",
			`${SMALL} .classicyScrollBarVertical`,
			"y",
			"height",
			-8256,
			11,
		],
	] as const)("draws the pair from the double-headed forms, %s", (_, bar, axis, along, id, thick) => {
		const length = axis === "x" ? artOf(id).width : artOf(id).height;
		// The outer arrows are a pixel shorter than the bar is thick.
		const outer = thick - 1;
		for (const [arrow, at, size] of [
			[START, 0, outer],
			[END_TWIN, outer, thick],
			[START_TWIN, length - outer - thick, thick],
			[END, length - outer, outer],
		] as const) {
			const place = cell(axis, at, size, thick);
			const order = arrow === START ? "order: 10; " : "";
			expect(bodyOf(`${DOUBLE} ${bar} ${arrow}`)).toBe(
				`${order}${sprite(pieceOf(id, place))}; ${along}: ${size}px`,
			);
			// The id after the normal strip's is the pressed one's.
			expect(bodyOf(`${DOUBLE} ${bar} ${arrow}.pressed`)).toBe(
				sprite(pieceOf(id + 1, place)),
			);
			// The id before it is the one of a bar with nothing to scroll.
			const inState = (state: string) =>
				`${DOUBLE} ${bar.replace(".classicyScrollBar", `.classicyScrollBar.${state}.classicyScrollBar`)}`;
			expect(bodyOf(`${inState("fits")} ${arrow}`)).toBe(
				sprite(pieceOf(id - 1, place)),
			);
		}
		expect(bodyOf(`${DOUBLE} ${bar} ${TRACK}`)).toContain(
			pieceOf(id, cell(axis, outer + thick, 1, thick)),
		);
	});

	it("draws an inactive bar as the single strip without a form for it", () => {
		const bar = `${DOUBLE} .classicyScrollBar.inactive${HORIZONTAL}`;
		expect(bodyOf(`${bar} ${START}`)).toBe(
			`${sprite(pieceOf(-8288, FIRST))}; width: 16px`,
		);
		expect(bodyOf(`${bar} ${END}`)).toBe(
			`${sprite(pieceOf(-8288, LAST_ACROSS))}; width: 16px`,
		);
		expect(bodyOf(`${bar} ${TRACK}`)).toContain(pieceOf(-8288, MIDDLE_ACROSS));
		expect(bodyOf(`${bar} ${END_TWIN}, ${scope}${bar} ${START_TWIN}`)).toBe(
			"display: none",
		);
	});

	it("draws the arrows of an inactive form the scheme has", async () => {
		// The form of a bar with nothing to scroll, in the inactive one's place.
		const given: SchemeSource = {
			...source,
			element: (id) => source.element(id === -8284 ? -8283 : id),
		};
		const result = await convertScrollBars(given, scope, new ArtStore());
		const bar = `${DOUBLE} .classicyScrollBar.inactive${HORIZONTAL}`;
		expect(bodyOf(`${bar} ${START_TWIN}`, result)).toBe(
			sprite(pieceOf(-8283, cell("x", 32, 16, 16))),
		);
		expect(result.rules.scheme).not.toContain(
			`${bar} ${START_TWIN} { display: none`,
		);
	});

	it("draws the single arrows twice without them", async () => {
		const bare = await convertWithout(DOUBLE_FORMS);
		const bar = `${DOUBLE} ${HORIZONTAL}`;
		for (const [arrow, twin, rect] of [
			[START, START_TWIN, FIRST],
			[END, END_TWIN, LAST_ACROSS],
		] as const) {
			const order = arrow === START ? "order: 10; " : "";
			expect(bodyOf(`${bar} ${arrow}`, bare)).toBe(
				`${order}${sprite(pieceOf(-8286, rect))}`,
			);
			expect(bodyOf(`${bar} ${twin}`, bare)).toBe(sprite(pieceOf(-8286, rect)));
			expect(bodyOf(`${bar} ${twin}.pressed`, bare)).toBe(
				sprite(pieceOf(-8285, rect)),
			);
		}
		expect(
			bodyOf(`${DOUBLE} ${SMALL} .classicyScrollBarVertical ${END_TWIN}`, bare),
		).toBe(sprite(pieceOf(-8260, { x: 0, y: 12, w: 11, h: 11 })));
		expect(bare.reports.at(-1)?.status).toBe("unchecked");
	});

	it("clears what Platinum paints on the twins, and hides none it draws", () => {
		const reset = rulesOf(converted.rules.reset).filter(({ selector }) =>
			selector.includes(DOUBLE),
		);
		expect(reset).toEqual(
			[
				HORIZONTAL,
				VERTICAL,
				`${SMALL} .classicyScrollBarHorizontal`,
				`${SMALL} .classicyScrollBarVertical`,
			].map((bar) => ({
				selector: [END_TWIN, START_TWIN]
					.map((twin) => `${scope}${DOUBLE} ${bar} ${twin}`)
					.join(", "),
				body: CLEARED,
			})),
		);
		for (const { selector, body } of rulesOf(converted.rules.scheme))
			if (body.includes("display: none"))
				expect(selector).toContain(".classicyScrollBar.inactive");
	});

	it("offers no pair when it cannot be converted", async () => {
		const broken = await convertScrollBars(
			withArt(-8282, () => {
				throw new Error("broken");
			}),
			scope,
			new ArtStore(),
		);
		expect(broken.layout?.scrollBar).toEqual({
			small: true,
			arrows: ["single"],
		});
		expect(broken.reports.at(-1)).toEqual({
			part: "scroll-bar.double",
			status: "not-converted",
			reason: "could not be converted: broken",
		});
		expect(broken.rules.scheme).not.toContain(DOUBLE);
	});
});

describe("the models of the bars", () => {
	it("draw each state as the page does, with the thumb where it rests", () => {
		expect(converted.models.map(({ part }) => part)).toEqual([
			"scroll-bar.horizontal",
			"scroll-bar.vertical",
			"scroll-bar.small",
			"scroll-bar.double",
		]);
		const [horizontal, vertical] = converted.models;
		expect(horizontal.states).toEqual([
			"normal",
			"pressedUp",
			"pressedDown",
			"thumbPressed",
			"fits",
			"inactive",
		]);
		const expected = drawStrip(stripFromArt(artOf(-8286), "x"), 120);
		paste(expected, artOf(-10206), 16, 0);
		const drawn = horizontal.draw("normal", 120, 16);
		expect(drawn && differingPixels(drawn, expected)).toBe(0);

		// The arrow at the end is held until the thumb is at the track's end.
		const held = drawStrip(stripFromArt(artOf(-8286), "x"), 120);
		paste(held, crop(artOf(-8285), LAST_ACROSS), 104, 0);
		paste(held, artOf(-10206), 81, 0);
		const down = horizontal.draw("pressedDown", 120, 16);
		expect(down && differingPixels(down, held)).toBe(0);

		const fits = vertical.draw("fits", 16, 120);
		expect(
			fits &&
				differingPixels(fits, drawStrip(stripFromArt(artOf(-8279), "y"), 120)),
		).toBe(0);
	});

	it("draw the small bars and the pairs by the bar's name and state", () => {
		const [, , small, double] = converted.models;
		expect(small.states).toHaveLength(12);
		expect(small.states.slice(0, 2)).toEqual([
			"horizontal-normal",
			"horizontal-pressedUp",
		]);
		expect(double.states).toHaveLength(24);
		expect(double.states[12]).toBe("small-horizontal-normal");

		const narrow = drawStrip(stripFromArt(artOf(-8260), "y"), 90);
		paste(narrow, artOf(-8252), 0, 11);
		const down = small.draw("vertical-normal", 11, 90);
		expect(down && differingPixels(down, narrow)).toBe(0);

		// Both arrows of a direction are pressed, and the others are not.
		const art = artOf(-8282);
		const held = drawStrip(stripFromArt(art, "x", 2), 120);
		const pressed = artOf(-8281);
		paste(held, crop(pressed, { x: 0, y: 0, w: 15, h: 16 }), 0, 0);
		paste(held, crop(pressed, { x: 32, y: 0, w: 16, h: 16 }), 120 - 31, 0);
		paste(held, artOf(-10206), 31, 0);
		const up = double.draw("horizontal-pressedUp", 120, 16);
		expect(up && differingPixels(up, held)).toBe(0);

		// No inactive form: the single strip, with one arrow at each end.
		const behind = double.draw("horizontal-inactive", 120, 16);
		expect(
			behind &&
				differingPixels(
					behind,
					drawStrip(stripFromArt(artOf(-8288), "x"), 120),
				),
		).toBe(0);
		expect(double.draw("normal", 120, 16)).toBeNull();
		expect(small.draw("vertical-normal", 16, 90)).toBeNull();
	});

	it("draw nothing for another state, another thickness or no room", () => {
		const [horizontal, vertical] = converted.models;
		expect(horizontal.draw("pressed", 120, 16)).toBeNull();
		expect(horizontal.draw("normal", 120, 17)).toBeNull();
		expect(vertical.draw("normal", 120, 16)).toBeNull();
		// Two arrows and the thumb take 55 pixels.
		expect(horizontal.draw("normal", 55, 16)).not.toBeNull();
		expect(horizontal.draw("normal", 54, 16)).toBeNull();
		expect(horizontal.draw("fits", 54, 16)).not.toBeNull();
	});
});

it("lists the four rows, and converts them with the other parts", () => {
	expect(SCROLL_BAR_ROWS.map(({ part }) => part)).toEqual([
		"scroll-bar.horizontal",
		"scroll-bar.vertical",
		"scroll-bar.small",
		"scroll-bar.double",
	]);
	const [horizontal, vertical, small, double] = SCROLL_BAR_ROWS;
	expect(horizontal.unused).toEqual({ ghost: -8271 });
	expect(vertical.unused).toEqual({ ghost: -8272 });
	// Four strips and two thumbs for each bar.
	expect(small.forms).toEqual({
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
	});
	expect(small.unused).toEqual({
		"vertical-ghost": -8254,
		"horizontal-ghost": -8253,
	});
	expect(Object.values(double.forms).toSorted()).toEqual(
		DOUBLE_FORMS.toSorted(),
	);
	expect(double.unused).toEqual({});
	expect(PARTS).toContainEqual({
		rows: SCROLL_BAR_ROWS,
		convert: convertScrollBars,
	});
});
