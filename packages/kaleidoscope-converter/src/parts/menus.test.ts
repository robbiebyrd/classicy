import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { UNCHECKED_REASON } from "../check.ts";
import {
	BORROWED_REASON,
	KEEP_BOX,
	rule,
	sliceDeclarations,
	spriteDeclarations,
} from "../emit/controlCss.ts";
import { ArtStore, scopeOf } from "../emit/sheet.ts";
import { BODY_PATTERN_REASON, faceOf } from "../models/face.ts";
import { layOver } from "../models/fills.ts";
import {
	drawNineSlice,
	type NineSlice,
	sliceFromRecord,
} from "../models/slice.ts";
import type { Converted } from "../parts.ts";
import {
	createImage,
	crop,
	differingPixels,
	type Image,
	paste,
} from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { withoutElements } from "../testing/sources.ts";
import { PARTS } from "./index.ts";
import { convertMenus, MENU_ROWS } from "./menus.ts";

const FIXTURE = new URL(
	"../../test/fixtures/scriptoscope-reference/scheme.rsrc",
	import.meta.url,
);
const scope = scopeOf("kaleidoscope-test");

let source: SchemeSource;
let converted: Converted;
beforeAll(async () => {
	source = await readScheme(readFileSync(FIXTURE));
	converted = await convert(source);
});
afterAll(() => source.dispose());

const convert = async (from: SchemeSource) =>
	convertMenus(from, scope, new ArtStore());

const formOf = (id: number) => {
	const found = source.element(id);
	if (!found) throw new Error(`the fixture has no element ${id}`);
	return found;
};
/** The nine-slice of an element, as its record cuts it. */
const sliceOf = (id: number) => {
	const form = formOf(id);
	return sliceFromRecord(faceOf(form), form.element.slice ?? null);
};
const written = (slice: NineSlice) =>
	sliceDeclarations(slice, new ArtStore(), "art");
const artOf = (id: number) => written(sliceOf(id));
/** The text part of a pop-up menu, clear where its arrow part covers it. */
const textSlice = (id: number): NineSlice => {
	const slice = sliceOf(id);
	const { width, height } = slice.image;
	const { right } = slice.insets;
	const image = createImage(width, height);
	paste(
		image,
		crop(slice.image, { x: 0, y: 0, w: width - right, h: height }),
		0,
		0,
	);
	return { ...slice, image };
};
const textArt = (id: number) => written(textSlice(id));
const glyphUrl = (id: number) =>
	`${new ArtStore().add("glyph", formOf(id).image)} center no-repeat`;
/** A nine-slice with a glyph over its middle. */
const underGlyph = (glyph: number, id: number) =>
	artOf(id).map((each) =>
		each.replace(/^background: /, () => `background: ${glyphUrl(glyph)}, `),
	);

const INK = "color: rgb(26 24 19)";
const PAPER = "color: rgb(255 255 255)";
/** The source with the element `id` changed. */
const withElement = (
	id: number,
	change: (found: ReturnType<typeof formOf>) => ReturnType<typeof formOf>,
): SchemeSource => ({
	...source,
	element(wanted) {
		const found = source.element(wanted);
		return wanted === id && found ? change(found) : found;
	},
});
const reportOf = ({ reports }: Converted, part: string) =>
	reports.find((report) => report.part === part);

const expectScheme = (selector: string, declarations: string[]) =>
	expect(converted.rules.scheme).toContain(rule(scope, selector, declarations));
const expectReset = (selector: string, declarations: string[]) =>
	expect(converted.rules.reset).toContain(rule(scope, selector, declarations));

const each = (parts: string[], ends: string[]) =>
	parts.flatMap((part) => ends.map((end) => `${part}${end}`)).join(", ");
const TITLES = [
	".classicyDesktopMenu > li.classicyMenuItem",
	".classicyDesktopMenu > .classicyMenuItemBalloonAnchor > li.classicyMenuItem",
];
const PULL_DOWNS = [".classicySubMenu", ".classicyMenu"];
const CONTEXT_MENUS = [".classicyContextMenu", ".classicyContextSubMenu"];
const SOLO_LISTS = [...CONTEXT_MENUS, ".classicyPopUpMenuList"];
const SCROLL_ARROW = " ~ .classicyPopUpMenuScrollArrow";
const SELECTED = [
	" li.classicyMenuItem:not(.disabled).hover",
	" li.classicyMenuItem:not(.disabled).open",
];
const DIVIDER = " hr.classicySeparator.classicySeparatorHorizontal";
const KEYBOARD_ITEM =
	".classicyBevelButtonPopup li.classicyMenuItem:focus-visible:not(.disabled)";
const HIGHLIGHT =
	".classicyPopUpMenuListItem.classicyPopUpMenuListItemHighlight";

describe("convertMenus", () => {
	it("reports the four parts as unchecked", () => {
		expect(converted.reports).toEqual(
			["menu-bar", "menu", "menu.solo", "popup-menu"].map((part) => ({
				part,
				status: "unchecked",
				reason: UNCHECKED_REASON,
			})),
		);
		expect(PARTS.at(-1)).toEqual({ rows: MENU_ROWS, convert: convertMenus });
	});

	it("draws the menu bar and its titles", () => {
		expectScheme("ul.classicyDesktopMenu", [...artOf(-12240), INK]);
		expectScheme(each(TITLES, [".open"]), [...artOf(-12238), PAPER]);
		expectScheme(each(TITLES, [":not(.open, .classicyDesktopMenuTime)"]), [
			...artOf(-12239),
			INK,
		]);
		// Platinum gives a dimmed title that is open a white of its own.
		expectScheme(each(TITLES, [".disabled.open > p"]), [PAPER]);
	});

	it("leaves a title without art to the bar", async () => {
		// A clear pixel may have a color.
		const image = createImage(22, 22);
		for (let i = 0; i < image.data.length; i += 4)
			image.data.set([255, 255, 255, 0], i);
		const { rules, reports } = await convert(
			withElement(-12239, (found) => ({ ...found, image })),
		);
		expect(rules.scheme).not.toContain(".classicyDesktopMenuTime");
		expect(rules.scheme).toContain("ul.classicyDesktopMenu {");
		expect(reports[0].status).toBe("unchecked");
	});

	it("hangs a pull-down over the bar's last row, as Platinum does", () => {
		expectReset(each(TITLES, [" > .classicyMenuWrapper > .classicySubMenu"]), [
			"margin-top: calc(var(--window-border-size) * -1)",
		]);
	});

	it("draws a menu, its selection and its divider", () => {
		expectScheme(PULL_DOWNS.join(", "), [...artOf(-12237), INK]);
		expectScheme(each(PULL_DOWNS, SELECTED), [...artOf(-12236), PAPER]);
		expectScheme(each(PULL_DOWNS, [DIVIDER]), [
			"border: 0",
			"height: 2px",
			...artOf(-12235),
		]);
		expectReset(PULL_DOWNS.join(", "), [...KEEP_BOX]);
	});

	it("draws contextual menus and pop-up lists from the solo set", () => {
		expectScheme(SOLO_LISTS.join(", "), [...artOf(-12234), INK]);
		expectScheme(
			[each(CONTEXT_MENUS, SELECTED), KEYBOARD_ITEM, HIGHLIGHT].join(", "),
			[...artOf(-12233), PAPER],
		);
		expectScheme(each(SOLO_LISTS, [DIVIDER]), [
			"border: 0",
			"height: 2px",
			...artOf(-12232),
		]);
		// A row declares its own color, and takes none from the list.
		const rows =
			".classicyPopUpMenuListItem:not(.disabled, .classicyComboBoxNoMatches)";
		expectScheme(rows, [INK]);
		const { scheme } = converted.rules;
		expect(scheme.indexOf(` ${rows} {`)).toBeLessThan(
			scheme.indexOf(`${HIGHLIGHT} {`),
		);
	});

	it("draws them from the menus' art where the scheme has no solo set", async () => {
		const reportOf = async (ids: number[]) => {
			const { reports } = await convert(withoutElements(source, ids));
			return reports.find(({ part }) => part === "menu.solo");
		};
		const { rules } = await convert(
			withoutElements(source, [-12234, -12233, -12232]),
		);
		expect(rules.scheme).toContain(
			rule(scope, SOLO_LISTS.join(", "), [...artOf(-12237), INK]),
		);
		expect(rules.scheme).toContain(
			rule(
				scope,
				[each(CONTEXT_MENUS, SELECTED), KEYBOARD_ITEM, HIGHLIGHT].join(", "),
				[...artOf(-12236), PAPER],
			),
		);
		expect(await reportOf([-12234, -12233, -12232])).toEqual({
			part: "menu.solo",
			status: "approximate",
			reason:
				"no solo background, selected and divider art; the menu art is used",
		});
		expect(await reportOf([-12233])).toMatchObject({
			reason: "no solo selected art; the menu art is used",
		});
		expect(
			await reportOf([-12237, -12236, -12235, -12234, -12233, -12232]),
		).toMatchObject({ status: "not-converted" });
	});

	it("highlights one item of a bevel button's menu", () => {
		expectScheme(
			[
				".classicyBevelButtonPopup:hover:not(.focused) li.classicyMenuItem:not(.hover):not(.open):focus-visible",
				".classicyBevelButtonPopup.focused li.classicyMenuItem.hover:not(:focus-visible):not(.open)",
			].join(", "),
			["background: none", "color: inherit"],
		);
	});

	it("draws the pop-up button in two parts", () => {
		const root = ".classicyPopUpMenu";
		const indicator = ".classicyPopUpMenuIndicator";
		expectScheme(root, [...textArt(-8207), INK]);
		expectScheme(`${root}.open`, [...textArt(-8206), INK]);
		expectScheme(`${root}.disabled`, [
			...textArt(-8208),
			"color: rgb(99 91 77)",
		]);
		expectScheme(indicator, underGlyph(-8198, -8204));
		expectScheme(`${indicator}.open`, underGlyph(-8197, -8203));
		expectScheme(
			`${root}.disabled ${indicator}, ${indicator}:disabled`,
			underGlyph(-8199, -8205),
		);

		const small = ".classicyPopUpMenuSizeSmall";
		expectScheme(`${small} ${indicator}`, underGlyph(-8195, -8204));
		expectScheme(`${small} ${indicator}.open`, underGlyph(-8194, -8203));
		expectScheme(`${small}.disabled ${indicator}`, underGlyph(-8196, -8205));

		const mini = ".classicyPopUpMenuSizeMini";
		expectScheme(`${root}${mini}`, artOf(-8201));
		expectScheme(`${root}${mini}.open`, artOf(-8200));
		expectScheme(`${root}${mini}.disabled`, artOf(-8202));
		const alone = (id: number) => [
			`background: ${glyphUrl(id)}`,
			"background-origin: border-box",
			"image-rendering: pixelated",
		];
		expectScheme(`${mini} ${indicator}`, alone(-8195));
		expectScheme(`${mini} ${indicator}.open`, alone(-8194));
		expectScheme(`${mini}.disabled ${indicator}`, alone(-8196));
	});

	it("lays the arrow part over the pop-up button's clear border", () => {
		const out = "calc(var(--window-border-size) * -1)";
		expectScheme(
			".classicyPopUpMenu:not(.classicyPopUpMenuSizeMini) .classicyPopUpMenuIndicator",
			[`margin: ${out} ${out} ${out} 0`],
		);
	});

	it("leaves the lists' and the button's sizes to the core and to Platinum", () => {
		for (const css of Object.values(converted.rules))
			expect(css).not.toMatch(
				/(min-width|min-height|max-width|max-height|padding|line-height)\s*:/,
			);
		const sized = [
			...converted.rules.scheme.matchAll(/^(.*?) \{.*?[{ ](width|height): /gm),
		].map(([, selector, size]) => [selector.split(" ").at(-1), size]);
		expect(sized).toEqual([
			[".classicyDesktopMenuAppSwitcherGrip", "width"],
			[".classicyDesktopMenuAppSwitcherGrip.pressed", "width"],
			["hr.classicySeparator.classicySeparatorHorizontal", "height"],
			["hr.classicySeparator.classicySeparatorHorizontal", "height"],
		]);
	});

	it("clears the menu's own shadow and bevel", () => {
		const lists = [PULL_DOWNS, CONTEXT_MENUS];
		for (const pair of lists)
			expectReset(each(pair, ["::before", "::after"]), ["content: none"]);
		expectReset(SOLO_LISTS.join(", "), [...KEEP_BOX]);
		expectReset("ul.classicyDesktopMenu", [
			...KEEP_BOX,
			"border-bottom-width: 0",
		]);
		expectReset(each(TITLES, [".open"]), [...KEEP_BOX]);
		expectReset(each(PULL_DOWNS, SELECTED), [...KEEP_BOX]);
		expectReset(
			[each(CONTEXT_MENUS, SELECTED), KEYBOARD_ITEM, HIGHLIGHT].join(", "),
			[...KEEP_BOX],
		);
		for (const pair of lists) {
			const shadow = " ~ .classicyMenuScrollShadow";
			expectReset(each(pair, [shadow]), [
				"background: none",
				"box-shadow: none",
			]);
			expectReset(each(pair, [`${shadow}::before`, `${shadow}::after`]), [
				"content: none",
			]);
		}
		for (const set of [PULL_DOWNS, SOLO_LISTS])
			expectReset(each(set, [SCROLL_ARROW]), ["background-color: transparent"]);
	});

	it("draws a scroll arrow on the menu's face, over the row beneath", () => {
		for (const set of [PULL_DOWNS, SOLO_LISTS])
			expectScheme(each(set, [SCROLL_ARROW]), [
				"background-color: rgb(255 252 243)",
				INK,
			]);
	});

	it("smooths the icons in a menu as the core does", () => {
		expectScheme(
			"ul.classicyDesktopMenu img:not(.classicyDesktopMenuApple > p > img)",
			["image-rendering: auto"],
		);
		expectScheme(
			".classicyContextMenu img, .classicyContextSubMenu img, .classicyPopUpMenuList img",
			["image-rendering: auto"],
		);
	});

	it("smooths the icon in a pop-up button", () => {
		// The Location pop-up of an Open dialog shows the folder's.
		expectScheme(".classicyPopUpMenu img", ["image-rendering: auto"]);
	});

	it("draws the Application menu's grip", async () => {
		const grip = ".classicyDesktopMenuAppSwitcherGrip";
		const sprite = (id: number) => [
			...spriteDeclarations(formOf(id).image, new ArtStore(), "grip", {
				size: false,
			}),
			"background-position: center",
			"image-rendering: pixelated",
			"width: 6px",
		];
		expectScheme(grip, sprite(-12231));
		expectScheme(`${grip}.pressed`, sprite(-12230));
		expectReset(grip, ["background: none"]);

		const without = await convert(withoutElements(source, [-12231, -12230]));
		expect(without.rules.scheme).not.toContain(grip);
		expect(without.rules.reset).not.toContain(grip);
		// The grip there is Platinum's.
		expect(reportOf(without, "menu-bar")).toEqual({
			part: "menu-bar",
			status: "approximate",
			reason: "no grip art; Platinum's is kept",
		});
	});

	it("clears the open indicator's second drawing", () => {
		expectReset(".classicyPopUpMenuIndicator.open::before", ["content: none"]);
		expectReset(".classicyPopUpMenuIndicator", [...KEEP_BOX]);
		expectReset(".classicyPopUpMenu", [...KEEP_BOX]);
	});

	it("borrows the normal art for a missing form", async () => {
		const { reports, rules } = await convert(
			withoutElements(source, [-8206, -12230]),
		);
		const byPart = (part: string) =>
			reports.find((report) => report.part === part);
		expect(byPart("popup-menu")).toEqual({
			part: "popup-menu",
			status: "approximate",
			reason: BORROWED_REASON("textPressed", "text"),
		});
		expect(byPart("menu-bar")).toEqual({
			part: "menu-bar",
			status: "approximate",
			reason: BORROWED_REASON("gripPressed", "grip"),
		});
		expect(rules.scheme).toContain(
			rule(scope, ".classicyPopUpMenu.open", [...textArt(-8207), INK]),
		);
	});

	it("says which forms the scheme lacks, and Platinum keeps", async () => {
		// By the number of the part, as `converted.reports` has them.
		for (const [ids, at, reason] of [
			[[-12240], 0, "no background art; Platinum's is kept"],
			[
				[-12240, -12239, -12238],
				0,
				"no background, item and selected art; Platinum's is kept",
			],
			[[-12231, -12230], 0, "no grip art; Platinum's is kept"],
			[[-12236], 1, "no selected art; Platinum's is kept"],
		] as const) {
			const { reports } = await convert(withoutElements(source, [...ids]));
			expect(reports).toEqual(
				converted.reports.map((report, i) =>
					i === at
						? { part: report.part, status: "approximate", reason }
						: report,
				),
			);
		}
	});

	it("says both that a form is missing and that a pattern is not drawn", async () => {
		const patterned = withElement(-12240, (found) => ({
			...found,
			element: { ...found.element, bodyPattern: "utility-pattern" },
		}));
		const { reports } = await convert({
			...patterned,
			element: (id) =>
				id === -12231 || id === -12230 ? null : patterned.element(id),
		});
		expect(reports[0].reason).toBe(
			`no grip art; Platinum's is kept; also, ${BODY_PATTERN_REASON}`,
		);
	});

	it("tells art of Kaleidoscope 1 from no art", async () => {
		const ids = MENU_ROWS.flatMap(({ forms }) => Object.values(forms));
		const older = (kept: SchemeSource, added: number[]): SchemeSource => {
			const { manifest } = kept.loaded;
			const [element] = Object.values(source.loaded.manifest.chromeElements);
			return {
				...kept,
				loaded: {
					...kept.loaded,
					manifest: {
						...manifest,
						chromeElements: {
							...manifest.chromeElements,
							...Object.fromEntries(
								added.map((id) => [
									`old${id}`,
									{ ...element, sourceCicnId: id },
								]),
							),
						},
					},
				},
			};
		};
		const old = await convert(
			older(withoutElements(source, ids), [-12288, -12287, -8223]),
		);
		expect(old.reports).toEqual(
			MENU_ROWS.map(({ part }) => ({
				part,
				status: "not-converted",
				reason:
					"the scheme has only Kaleidoscope 1 art for it, which is not converted",
			})),
		);
		// The grip is of a later Kaleidoscope, and the bar's art is not.
		const grip = await convert(
			older(withoutElements(source, [-12240, -12239, -12238]), [-12288]),
		);
		expect(reportOf(grip, "menu-bar")).toEqual({
			part: "menu-bar",
			status: "approximate",
			reason:
				"only Kaleidoscope 1 art for the background, item and selected; Platinum's is kept",
		});
	});

	it("gives the clock words that show on the bar", async () => {
		type Rgb = [number, number, number];
		const barColor = async (ground: Rgb, bar: Rgb, item: Rgb) => {
			const colors: Record<number, Rgb> = { [-12240]: bar, [-12239]: item };
			const { rules } = await convert({
				...source,
				element(id) {
					const found = source.element(id);
					const samples = found?.element.colorSamples;
					const { background, text } = samples ?? {};
					if (!found || !colors[id] || !samples || !background || !text)
						return found;
					return {
						...found,
						element: {
							...found.element,
							colorSamples: {
								...samples,
								background: { ...background, displayRgb: ground },
								text: { ...text, displayRgb: colors[id] },
							},
						},
					};
				},
			});
			// The clock is an item of the bar without a rule of its own.
			return rules.scheme.match(
				/ ul\.classicyDesktopMenu \{[^}]*?; color: (rgb\([^)]*\))/,
			)?.[1];
		};
		// BeOS: the bar's own color, which its author never saw as text.
		expect(await barColor([227, 227, 227], [227, 227, 227], [28, 28, 28])).toBe(
			"rgb(28 28 28)",
		);
		// 1990: black on a dark bar, with light titles.
		expect(await barColor([68, 68, 0], [0, 0, 0], [183, 183, 183])).toBe(
			"rgb(183 183 183)",
		);
		// Evolution and dolphin: the titles' color is for the art behind them.
		expect(await barColor([0, 0, 0], [137, 137, 137], [28, 28, 28])).toBe(
			"rgb(137 137 137)",
		);
		// Neither shows: the core's own.
		expect(await barColor([9, 9, 9], [9, 9, 9], [9, 9, 9])).toBeUndefined();
	});

	it("reports a body pattern it does not draw", async () => {
		const patterned = (id: number) =>
			withElement(id, (found) => ({
				...found,
				element: { ...found.element, bodyPattern: "utility-pattern" },
			}));
		for (const [id, at] of [
			[-12240, 0],
			[-12236, 1],
			[-12232, 2],
			[-8206, 3],
			[-8205, 3],
			[-8201, 3],
		]) {
			const { reports } = await convert(patterned(id));
			expect(reports).toEqual(
				converted.reports.map((report, i) =>
					i === at
						? {
								part: report.part,
								status: "approximate",
								reason: BODY_PATTERN_REASON,
							}
						: report,
				),
			);
		}
		// A glyph is drawn whole: it has no body to fill.
		expect((await convert(patterned(-8198))).reports).toEqual(
			converted.reports,
		);
	});

	it("draws the smallest pop-up button from what the scheme has", async () => {
		const { reports, rules } = await convert(
			withoutElements(source, [-8201, -8200, -8202, -8195, -8194, -8196]),
		);
		expect(reports[3]).toEqual({
			part: "popup-menu",
			status: "approximate",
			reason: BORROWED_REASON("smallGlyph", "glyph"),
		});
		expect(rules.scheme).toContain(
			rule(
				scope,
				".classicyPopUpMenu.classicyPopUpMenuSizeMini.open",
				artOf(-8203),
			),
		);
		expect(rules.scheme).toContain(
			rule(
				scope,
				".classicyPopUpMenuSizeSmall .classicyPopUpMenuIndicator.open",
				underGlyph(-8197, -8203),
			),
		);
	});

	it("leaves a part the scheme has no art for", async () => {
		const ids = MENU_ROWS.flatMap(({ forms }) => Object.values(forms));
		const none = await convert(withoutElements(source, ids));
		expect(none.rules).toEqual({ reset: "", scheme: "" });
		expect(none.models).toEqual([]);
		expect(none.reports).toEqual(
			MENU_ROWS.map(({ part }) => ({
				part,
				status: "not-converted",
				reason: "the scheme has no art for it",
			})),
		);
		// One part alone, and the art of a pop-up button's one half.
		const some = await convert(
			withoutElements(
				source,
				[-12237, -12236, -12235, -12234, -12233, -12232, -8204],
			),
		);
		expect(some.reports.map(({ status }) => status)).toEqual([
			"unchecked",
			"not-converted",
			"not-converted",
			"not-converted",
		]);
		for (const css of Object.values(some.rules))
			expect(css).not.toMatch(
				/classicyContextMenu|classicyPopUpMenu(?!Scroll)/,
			);
	});

	it("draws each part as the page is to", () => {
		const modelOf = (part: string) => {
			const model = converted.models.find((each) => each.part === part);
			if (!model) throw new Error(`no model of ${part}`);
			return model;
		};
		expect(converted.models.map(({ part, states }) => [part, states])).toEqual([
			["menu-bar", ["background", "item", "selected", "grip", "gripPressed"]],
			["menu", ["background", "selected", "divider"]],
			["menu.solo", ["background", "selected", "divider"]],
			[
				"popup-menu",
				["", "small-", "mini-"].flatMap((size) =>
					["normal", "pressed", "disabled"].map((state) => `${size}${state}`),
				),
			],
		]);
		const bar = modelOf("menu-bar").draw("background", 640, 20);
		expect(bar).toEqual(drawNineSlice(sliceOf(-12240), 640, 20));
		expect(modelOf("menu").draw("none", 10, 10)).toBeNull();

		// The two parts of a pop-up button stand side by side, the arrow part's
		// rounded corners clear.
		const popup = modelOf("popup-menu").draw("normal", 121, 20);
		if (!popup) throw new Error("no pop-up button");
		const arrow = drawNineSlice(sliceOf(-8204), 22, 20);
		const right = crop(popup, { x: 99, y: 0, w: 22, h: 20 });
		// The glyph is white over the arrow part, 11 by 12 in 22 by 20 pixels: its
		// middle is between two, and it is drawn a half to the right.
		expect(differingPixels(right, arrow)).toBe(32);
		const { image: glyph } = formOf(-8198);
		layOver(arrow, glyph, 6, 4);
		expect(differingPixels(right, arrow)).toBe(0);
		expect(popup.data[(120 + 0 * 121) * 4 + 3]).toBe(0);
	});

	it("draws every state from its own art", () => {
		const slice = (id: number, width: number, height: number) =>
			drawNineSlice(sliceOf(id), width, height);
		/** A sprite over the middle; a middle between two pixels is the later. */
		const centered = (under: Image, id: number) => {
			const { image } = formOf(id);
			layOver(
				under,
				image,
				Math.round((under.width - image.width) / 2),
				Math.round((under.height - image.height) / 2),
			);
			return under;
		};
		const button = (text: number, arrow: number, glyph: number) => {
			const drawn = drawNineSlice(textSlice(text), 121, 20);
			layOver(drawn, centered(slice(arrow, 22, 20), glyph), 99, 0);
			return drawn;
		};
		const mini = (only: number, glyph: number) =>
			centered(slice(only, 18, 18), glyph);
		const wanted: Record<string, Record<string, Image>> = {
			"menu-bar": {
				background: slice(-12240, 40, 20),
				item: slice(-12239, 40, 20),
				selected: slice(-12238, 40, 20),
				grip: centered(createImage(40, 20), -12231),
				gripPressed: centered(createImage(40, 20), -12230),
			},
			menu: {
				background: slice(-12237, 110, 90),
				selected: slice(-12236, 110, 90),
				divider: slice(-12235, 110, 90),
			},
			"menu.solo": {
				background: slice(-12234, 110, 90),
				selected: slice(-12233, 110, 90),
				divider: slice(-12232, 110, 90),
			},
			"popup-menu": {
				normal: button(-8207, -8204, -8198),
				pressed: button(-8206, -8203, -8197),
				disabled: button(-8208, -8205, -8199),
				"small-normal": button(-8207, -8204, -8195),
				"small-pressed": button(-8206, -8203, -8194),
				"small-disabled": button(-8208, -8205, -8196),
				"mini-normal": mini(-8201, -8195),
				"mini-pressed": mini(-8200, -8194),
				"mini-disabled": mini(-8202, -8196),
			},
		};
		for (const { part, states, draw } of converted.models) {
			expect(states).toEqual(Object.keys(wanted[part]));
			for (const [state, picture] of Object.entries(wanted[part])) {
				const drawn = draw(state, picture.width, picture.height);
				if (!drawn) throw new Error(`no drawing of ${part} ${state}`);
				expect([part, state, differingPixels(drawn, picture)]).toEqual([
					part,
					state,
					0,
				]);
			}
		}
	});
});
