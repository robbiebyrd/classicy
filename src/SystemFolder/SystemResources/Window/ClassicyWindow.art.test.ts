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
	".classicyWindow.classicyAlertMovableWindow .classicyWindowTitleBar .classicyWindowTitle";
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
const ALERT_FACE = "color-mix(in srgb, var(--color-error), white 80%)";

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

	// Story 0236-2f8: the red stripes are white rows over the dark red the
	// bands draw from the theme (HIGOS8 Figures 3-6 and 3-8). The fixed alert
	// (a red window) has no title bar under Platinum, so no stripes.
	it("movable alerts draw the red stripes; red windows draw none", () => {
		for (const band of BANDS) {
			const el = rule(`${ALERT} ${band}`);
			expect(el.background, band).toBe(
				stripes("--classicy-art-window-stripes-red", ALERT_FACE),
			);
			expect(el["background-size"], band).toBeUndefined();
			expect(el["background-color"], band).toBe(
				"color-mix(in srgb, var(--color-error), white 40%)",
			);
		}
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
	it("the windoid's bands draw the raised dots, tiled by the utility title-bar texture knobs", () => {
		const cell =
			"var(--utility-title-bar-texture-width) var(--utility-title-bar-texture-height)";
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
					`linear-gradient(to right, transparent ${PX}, var(--package-color-gray-ramp-step5, var(--color-system-06)) ${PX}, var(--package-color-gray-ramp-step5, var(--color-system-06)) ${RIDGE}, transparent ${RIDGE})`,
				].join(", "),
			);
			expect(el["background-position"], band).toBe("right top, 0 0, 0 0, 0 0");
			expect(el["background-size"], band).toBe(
				`${PX} var(--utility-title-bar-texture-height), ${cell}, ${cell}, ${cell}`,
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
	it("keeps the empty end-box layer Chromium needs to blend the control-box dither exactly (E25)", () => {
		for (const chain of [ACTIVE, ALERT, FRAME])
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
	it("zoom and collapse glyphs are their boxes' images", () => {
		const z = rule(`${ZOOM}:after`);
		expect(z["background-image"]).toBe("var(--classicy-art-zoom-glyph)");
		expect(z["background-position"]).toBe("top left");
		expect(baseRule(`${ZOOM}:after`).opacity).toBe("0.65");
		expect(rule(`${COLLAPSE}:after`)["background-image"]).toBe(
			"var(--classicy-art-collapse-glyph)",
		);
	});

	// T6: the depressable box's centered, contained, unrepeated glyph geometry;
	// the component rule moves it top left. No mask and no fill color.
	it("the glyph images keep the old repeat, size and position", () => {
		for (const box of [ZOOM, COLLAPSE]) {
			const after = rule(`${box}:after`);
			expect(after["background-repeat"], box).toBe("no-repeat");
			expect(after["background-size"], box).toBe("contain");
			expect(after["background-position"], box).toBe("top left");
			for (const prop of Object.keys(after))
				expect(prop, box).not.toMatch(/^mask/);
			expect(after["background-color"], box).toBeUndefined();
		}
		expect(baseRule(`${COLLAPSE}:after`).opacity).toBe("0.65");
	});

	// The close box shares the depressable :after but draws no glyph.
	it("the close box's glyph layer stays empty", () => {
		const after = rule(`${CLOSE}:after`);
		expect(after["background-color"]).toBeUndefined();
		expect(after["background-image"]).toBeUndefined();
		expect(after["mask-image"]).toBeUndefined();
	});

	it("grip and dither are package images with unchanged geometry", () => {
		const g = rule(RESIZER);
		expect(g["background-image"]).toBe("var(--classicy-art-window-grip)");
		expect(baseRule(RESIZER)["background-size"]).toBe(
			"calc(var(--window-control-size) - var(--window-border-size) - var(--window-border-size))",
		);
		expect(baseRule(RESIZER)["background-repeat"]).toBe("no-repeat");
		expect(baseRule(RESIZER)["background-position"]).toBe("center");
		for (const box of [ZOOM, COLLAPSE, CLOSE]) {
			const d = rule(`${box}:before`);
			expect(d["background-image"], box).toBe(
				"var(--classicy-art-window-dither)",
			);
			expect(d["background-repeat"], box).toBe("no-repeat");
			expect(d["background-size"], box).toBe("cover");
			expect(d["mix-blend-mode"], box).toBe("luminosity");
			expect(d.opacity, box).toBe("0.25");
		}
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
