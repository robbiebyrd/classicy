import { existsSync, readFileSync } from "node:fs";
import { compile } from "sass";
import { describe, expect, it } from "vitest";
import {
	cssRuleLookup,
	PLATINUM_ROOT,
	PLATINUM_SRC_DIR,
	PLATINUM_STYLES_DIR,
	parseCssRules,
	platinumSassOptions,
} from "@/__tests__/compiledCss";

/**
 * The Platinum title-bar art (Part E 2.1, rebuilt in E 6.1 under owner ruling
 * E20): the pinstripes and the red stripes are registered package art
 * (`--classicy-art-window-stripes[-red]`), not images baked into the
 * stylesheet, drawn in the art's own colors as each band's background image
 * (a mask over theme colors is not accepted). Since the window-chrome pass
 * the art is one ridge (a white row over a dark one), laid as a tile two
 * border widths square, so a row is a pixel at any band height, under two
 * one-pixel columns of the bar's face that end the rows as Mac OS 8.1 does
 * (a white row ends a pixel left of the dark row under it). The rows are
 * compared with 8.1's pixels in the package's `windowChrome.css.test.ts`.
 * The floating window's dots are the registered
 * `--classicy-art-window-utility-texture` (the white pixel alone) over the
 * theme's shade.
 *
 * The look lives in the Platinum package (ruling E4), so this compiles
 * `platinum.scss`, whose rules sit indented inside `@layer classicy.package`
 * and are scoped under the Platinum desktop root.
 */

const PLATINUM = PLATINUM_STYLES_DIR;
const css = compile(`${PLATINUM}/platinum.scss`, platinumSassOptions()).css;

const P = PLATINUM_ROOT;
const rules = parseCssRules(css);

/** The merged declarations for `${P} ${selector}` in the package. */
const rule = cssRuleLookup(rules, P);

/**
 * The merged declarations for `selector` in the base (structure-only) window
 * sheet, for the geometry the art keeps.
 */
const baseRule = cssRuleLookup(
	parseCssRules(
		compile("src/SystemFolder/SystemResources/Window/ClassicyWindow.scss").css,
	),
);

const ACTIVE =
	":where(.classicyWindow).active .classicyWindowTitleBar .classicyWindowTitle";
const RED = ".classicyWindowRed .classicyWindowTitleBar .classicyWindowTitle";
const ALERT =
	".classicyWindow.classicyAlertMovableWindow > .classicyWindowTitleBar .classicyWindowTitle";
const FRAME =
	".classicyWindowFrame .classicyWindowTitleBar .classicyWindowTitle";
const UTILITY =
	".classicyWindow.classicyWindowUtility .classicyWindowTitleBar .classicyWindowTitle";

/** Every stripe band of a title area. */
const BANDS = [
	".classicyWindowTitleCenter",
	".classicyWindowTitleLeft",
	".classicyWindowTitleRight",
];

const PX = "var(--window-border-size)";
const RIDGE = `calc(${PX} + ${PX})`;
/**
 * A band's `background`: the art's tile under a column of `face` over the
 * dark rows at the band's first column and one over the white rows at its
 * last.
 */
const stripes = (art: string, face: string) =>
	[
		`linear-gradient(to bottom, transparent 50%, ${face} 50%) left top/${PX} ${RIDGE} repeat-y`,
		`linear-gradient(to bottom, ${face} 50%, transparent 50%) right top/${PX} ${RIDGE} repeat-y`,
		`var(${art}) left top/${RIDGE} ${RIDGE} repeat`,
	].join(", ");
const FACE = "var(--color-window-frame)";

describe("ClassicyWindow title-bar art (Platinum package)", () => {
	it("draws the active stripes as each band's image", () => {
		for (const band of BANDS) {
			const el = rule(`${ACTIVE} ${band}`);
			expect(el.background, band).toBe(
				stripes("--classicy-art-window-stripes", FACE),
			);
			// The tile's size is the shorthand's: nothing stretches the art.
			expect(el["background-size"], band).toBeUndefined();
			expect(el["background-color"], band).toBeUndefined();
		}
	});

	// A movable alert box draws Mac OS 8.5's bar instead (task A1;
	// alert85.css.test.ts): crisp one-row stripes, no art.
	it("movable alerts draw Mac OS 8.5's stripes as gradients, not the red art", () => {
		for (const band of BANDS) {
			const el = rule(`${ALERT} ${band}`);
			expect(el.background, band).toBeUndefined();
			expect(el["background-image"], band).toMatch(
				/^linear-gradient\(.*linear-gradient\(/,
			);
			expect(el["background-image"], band).not.toContain("--classicy-art");
		}
	});

	// Story 0236-2f8: the fixed alert (a red window) has no title bar under
	// Platinum, so no stripes.
	it("red windows draw no stripes", () => {
		for (const band of BANDS)
			expect(() => rule(`${RED} ${band}`), band).toThrow(/no rule/);
	});

	it("the window frame's title bar draws the focused window's stripes", () => {
		for (const band of BANDS)
			expect(rule(`${FRAME} ${band}`).background, band).toBe(
				stripes("--classicy-art-window-stripes", FACE),
			);
	});

	// The floating window's bands draw its raised dots, one per cell of the
	// utilityTitleBar texture knobs (3 by 3 under Platinum, HIGOS8 Figure
	// 5-4), over the active stripes: the registered art's white pixel and,
	// under it, the theme's #555555 shade (a column a pixel into each cell,
	// the cell's first and last rows covered by the face), under a column of
	// the face that hides a white pixel whose shade would fall past the
	// band's end. Tiles and whole-pixel lines only: a conic gradient's
	// quadrant blends in Firefox at 2x.
	it("the windoid's bands draw the raised dots, a cell three border widths square", () => {
		// `--window-utility-dot-cell`, not the theme's texture knobs, which a
		// 3.5 theme file carries at 4.
		const cell =
			"var(--window-utility-dot-cell) var(--window-utility-dot-cell)";
		const windoid = UTILITY.replace(
			" .classicyWindowTitleBar",
			" > .classicyWindowTitleBar",
		);
		for (const band of BANDS) {
			const el = rule(`${windoid} ${band}`);
			expect(el["background-image"], band).toBe(
				[
					`linear-gradient(to bottom, var(--color-system-03) ${PX}, transparent ${PX})`,
					"var(--classicy-art-window-utility-texture)",
					`linear-gradient(to bottom, var(--color-system-03) ${PX}, transparent ${PX}, transparent ${RIDGE}, var(--color-system-03) ${RIDGE})`,
					`linear-gradient(to right, transparent ${PX}, var(--package-color-gray-ramp-step7, var(--color-system-05)) ${PX}, var(--package-color-gray-ramp-step7, var(--color-system-05)) ${RIDGE}, transparent ${RIDGE})`,
				].join(", "),
			);
			expect(el["background-position"], band).toBe("right top, 0 0, 0 0, 0 0");
			expect(el["background-size"], band).toBe(
				`${PX} var(--window-utility-dot-cell), ${cell}, ${cell}, ${cell}`,
			);
			expect(el["background-repeat"], band).toBe(
				"repeat-y, repeat, repeat, repeat",
			);
		}
	});

	// No band draws a mask or a stripe color of its own (the movable
	// alert's ground under its art's clear rows is the band's own background
	// color), and the title-less center band and the windoid's bands have no
	// pseudo-element at all.
	it("the bands carry no masks or stripe colors", () => {
		for (const chain of [ACTIVE, RED, ALERT, FRAME, UTILITY])
			for (const band of BANDS) {
				let el: Record<string, string> = {};
				try {
					el = rule(`${chain} ${band}`);
				} catch {
					continue;
				}
				for (const prop of Object.keys(el))
					expect(prop, `${chain} ${band}`).not.toMatch(/^mask/);
				expect(el.position, `${chain} ${band}`).toBeUndefined();
				if (band !== ".classicyWindowTitleCenter" && chain !== UTILITY)
					continue;
				for (const pseudo of [":before", ":after", "::before", "::after"])
					expect(
						() => rule(`${chain} ${band}${pseudo}`),
						`${chain} ${band}${pseudo}`,
					).toThrow(/no rule/);
			}
		expect(css).not.toMatch(/--platinum-stripe-/);
	});

	// The bands beside a title keep the base sheet's zero-height end boxes
	// (below), and the package gives each an empty image layer. It paints
	// nothing, but it is part of the raster: without it Chromium blends the
	// control boxes' luminosity dither one level differently, so deleting the
	// "useless" gradient breaks pixel parity (ruling E25).
	// A movable alert has no control boxes, and draws its own bands (above).
	it("keeps the empty end-box layer Chromium needs to blend the control-box dither exactly (E25)", () => {
		for (const chain of [ACTIVE, FRAME])
			for (const band of [
				".classicyWindowTitleLeft",
				".classicyWindowTitleRight",
			])
				for (const pseudo of [":before", ":after"])
					expect(
						rule(`${chain} ${band}${pseudo}`),
						`${chain} ${band}${pseudo}`,
					).toEqual({
						"background-image": "linear-gradient(transparent, transparent)",
					});
	});

	// The end boxes' whole pre-E structure is load-bearing for E25's raster
	// (see the comment in ClassicyWindowTitleBar.scss), offsets included.
	it("the base sheet keeps the zero-height end boxes of the bands beside a title", () => {
		const base =
			":where(.classicyWindow).active .classicyWindowTitleBar .classicyWindowTitle";
		for (const band of [
			".classicyWindowTitleLeft",
			".classicyWindowTitleRight",
		]) {
			expect(baseRule(`${base} ${band}:after`), band).toEqual({
				position: "relative",
				top: "-100%",
				right: "calc(var(--window-padding-size) * -1)",
				display: "block",
				float: "right",
				width: "var(--window-padding-size)",
				content: '" "',
				"background-repeat": "no-repeat",
			});
			expect(baseRule(`${base} ${band}:before`), band).toEqual({
				position: "relative",
				left: "calc(var(--window-title-cap-offset) * -1)",
				display: "block",
				content: '" "',
				"background-repeat": "no-repeat",
			});
		}
	});

	it("no stylesheet embeds stripe art any more", () => {
		const titleBarRules = rules.filter((r) =>
			r.selectors.some((s) => /classicyWindowTitle(Center|Left|Right)/.test(s)),
		);
		expect(titleBarRules.length).toBeGreaterThan(0);
		for (const r of titleBarRules)
			expect(r.body, r.selectors[0]).not.toMatch(/data:image\/svg\+xml|url\(/);
		expect(readFileSync(`${PLATINUM}/_assets.scss`, "utf8")).not.toMatch(
			/\$title-bar-/,
		);
		for (const partial of ["_Window", "_Alert", "_WindowFrame"])
			expect(
				readFileSync(`${PLATINUM}/components/${partial}.scss`, "utf8"),
				partial,
			).not.toMatch(/\$title-bar-/);
	});

	// Ruling E13: the side-band caps measured 0px tall (Phase 0 gate), so they
	// never painted; their rules and art are gone.
	it("draws no title-bar caps", () => {
		for (const cap of ["left", "right", "left-red", "right-red"])
			expect(
				existsSync(`${PLATINUM_SRC_DIR}/assets/art/title-bar-${cap}.svg`),
				cap,
			).toBe(false);
	});
});

const BOX = ".classicyWindow .classicyWindowTitleBar";
const ZOOM = `${BOX} .classicyWindowZoomBox`;
const COLLAPSE = `${BOX} .classicyWindowCollapseBox`;
const CLOSE = `${BOX} .classicyWindowCloseBox`;
const RESIZER = ".classicyWindow .classicyWindowResizer";

/**
 * Part E 2.2, E 6.1: the control-box glyphs, the grow-box grip and the
 * control-box dither are images of the registered package art. The glyphs
 * were masks over `--color-black` until E 6.1 (rulings E20, E24): with a
 * masked glyph in the title bar, Chromium blended the boxes' luminosity
 * dither one level off. The glyph art's `currentColor` draws black.
 */
describe("ClassicyWindow control-box and grow-box art (Platinum package)", () => {
	// The boxes are Mac OS 8.1's (windowChrome.css.test.ts lays them on the
	// captures): each its registered face over its padding box, the zoom
	// and collapse glyphs the frame's #222222 lines over it, and no layer
	// of the base's two pseudo-elements drawn.
	it("each box draws its registered face, the glyphs as lines over it", () => {
		for (const box of [ZOOM, COLLAPSE, CLOSE]) {
			const own = rule(box);
			expect(own.background, box).toMatch(
				/var\(--classicy-art-window-dither\) 0 0 \/ 100% 100% no-repeat$/,
			);
			expect(own.background, box).not.toMatch(/mask|data:image|url\(/);
			expect(rule(`${box}:active`)["background-image"], box).toMatch(
				/var\(--classicy-art-window-control-box-pressed\)$/,
			);
		}
		const lines = (box: string) =>
			(rule(box).background.match(/linear-gradient\(/g) ?? []).length;
		expect(lines(CLOSE)).toBe(0);
		expect(lines(ZOOM)).toBe(2);
		expect(lines(COLLAPSE)).toBe(2);
		expect(rule(ZOOM).background).toContain(
			"var(--window-control-box-glyph-inset)",
		);
	});

	it("the base's pseudo-element layers are left undrawn", () => {
		for (const box of [ZOOM, COLLAPSE, CLOSE])
			for (const pseudo of ["::before", "::after"])
				expect(rule(`${box}${pseudo}`).content, `${box}${pseudo}`).toBe("none");
	});

	it("grip is a package image with unchanged geometry", () => {
		const g = rule(RESIZER);
		expect(g["background-image"]).toBe("var(--classicy-art-window-grip)");
		expect(baseRule(RESIZER)["background-size"]).toBe(
			"calc(var(--window-control-size) - var(--window-border-size) - var(--window-border-size))",
		);
		expect(baseRule(RESIZER)["background-repeat"]).toBe("no-repeat");
		expect(baseRule(RESIZER)["background-position"]).toBe("center");
	});

	// P5: an inactive window's grow box drops the grip over the image.
	it("the dimmed grow box still drops the grip", () => {
		expect(
			rule(".classicyWindow .classicyWindowResizerDimmed")["background-image"],
		).toBe("none");
	});

	it("no glyph, grip or dither art is embedded in the stylesheet", () => {
		const artRules = rules.filter((r) =>
			r.selectors.some((s) =>
				/classicyWindow(ZoomBox|CollapseBox|CloseBox|Resizer)/.test(s),
			),
		);
		expect(artRules.length).toBeGreaterThan(0);
		for (const r of artRules)
			expect(r.body, r.selectors[0]).not.toMatch(/data:image|url\(/);
		for (const file of ["components/_Window.scss", "_mixins.scss"])
			expect(readFileSync(`${PLATINUM}/${file}`, "utf8"), file).not.toMatch(
				/@use ['"](\.\.\/)?assets['"]|assets\.\$/,
			);
	});
});
