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
import { faceOf } from "../models/face.ts";
import { layOver } from "../models/fills.ts";
import {
	drawNineSlice,
	type NineSlice,
	sliceFromRecord,
} from "../models/slice.ts";
import type { Converted } from "../parts.ts";
import { createImage, crop, differingPixels, paste } from "../pixels.ts";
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
const textArt = (id: number) => {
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
	return written({ ...slice, image });
};
const glyphUrl = (id: number) =>
	`${new ArtStore().add("glyph", formOf(id).image)} center no-repeat`;
/** A nine-slice with a glyph over its middle. */
const underGlyph = (glyph: number, id: number) =>
	artOf(id).map((each) =>
		each.replace(/^background: /, () => `background: ${glyphUrl(glyph)}, `),
	);

const INK = "color: rgb(39 37 30)";
const PAPER = "color: rgb(255 255 255)";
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
		const clear: SchemeSource = {
			...source,
			element(id) {
				const found = source.element(id);
				return id === -12239 && found
					? { ...found, image: createImage(22, 22) }
					: found;
			},
		};
		const { rules, reports } = await convert(clear);
		expect(rules.scheme).not.toContain(".classicyDesktopMenuTime");
		expect(rules.scheme).toContain("ul.classicyDesktopMenu {");
		expect(reports[0].status).toBe("unchecked");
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
		const lists = [...CONTEXT_MENUS, ".classicyPopUpMenuList"];
		expectScheme(lists.join(", "), [...artOf(-12234), INK]);
		expectScheme(
			[each(CONTEXT_MENUS, SELECTED), KEYBOARD_ITEM, HIGHLIGHT].join(", "),
			[...artOf(-12233), PAPER],
		);
		expectScheme(each(lists, [DIVIDER]), [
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
			"color: rgb(118 110 96)",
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
		expectReset([...CONTEXT_MENUS, ".classicyPopUpMenuList"].join(", "), [
			...KEEP_BOX,
		]);
		expectReset("ul.classicyDesktopMenu", [
			...KEEP_BOX,
			"border-bottom-width: 0",
		]);
		expectReset(each(TITLES, [".open"]), [...KEEP_BOX]);
		expectReset(each(PULL_DOWNS, SELECTED), [...KEEP_BOX]);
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
		expectReset(each(PULL_DOWNS, [" ~ .classicyPopUpMenuScrollArrow"]), [
			"background-color: transparent",
		]);
	});

	it("draws a scroll arrow on the menu's face, over the row beneath", () => {
		expectScheme(each(PULL_DOWNS, [" ~ .classicyPopUpMenuScrollArrow"]), [
			"background-color: rgb(255 253 245)",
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
		expect(reportOf(without, "menu-bar")?.status).toBe("unchecked");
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
			withoutElements(source, [-12234, -12233, -12232, -8204]),
		);
		expect(some.reports.map(({ status }) => status)).toEqual([
			"unchecked",
			"unchecked",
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
});
