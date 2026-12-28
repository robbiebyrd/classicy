import { compile } from "sass";
import { describe, expect, it } from "vitest";
import {
	cssRuleLookup,
	PLATINUM_ROOT,
	PLATINUM_STYLES_DIR,
	parseCssRules,
	platinumSassOptions,
} from "@/__tests__/compiledCss";

/**
 * The tab's shape is look, so a package draws it (ruling E10); the base
 * sheet keeps a plain trapezoid clip, the fills and the geometry of an
 * outline image a package may stretch over the wrapper.
 *
 * Platinum draws its tab itself, Mac OS 8.5's rounded tab, as background
 * layers on the border's pixel grid (its pixels are checked against 8.5's
 * capture in the package's `styles/tabs85.css.test.ts`). It was the
 * registered art `tabOutline` stretched over the base trapezoid (Part E
 * 3.1), which gave every tab straight sides whose slant grew with its
 * width; 8.5's tab has rounded corners and the same ten columns at each end
 * at any width, which neither a stretched image nor a clip in percentages
 * can draw. So Platinum's wrapper turns the base clip off and reads no art;
 * the layers carry the face too, so nothing is clipped at all.
 */

const css = compile(`${PLATINUM_STYLES_DIR}/platinum.scss`, {
	...platinumSassOptions(),
}).css;
const base = compile(
	"src/SystemFolder/SystemResources/Tabs/ClassicyTabs.scss",
).css;

/** A package rule, scoped under the Platinum desktop root. */
const rule = cssRuleLookup(parseCssRules(css), PLATINUM_ROOT);
/** A rule of the base Tabs sheet. */
const baseRule = cssRuleLookup(parseCssRules(base));

describe("tab shape (Platinum package)", () => {
	it("Platinum draws the tab itself: no clip, no art, no pseudo-element", () => {
		const w = rule(".classicyTabButtonWrapper");
		expect(w["clip-path"]).toBe("none");
		// Layers alone: the shorthand also clears the base sheet's fill, which
		// would show outside the rounded corners.
		expect(w.background).toMatch(/^linear-gradient\(/);
		expect(w["background-color"]).toBeUndefined();
		expect(w["background-image"]).toBeUndefined();
		expect(w["mask-image"]).toBeUndefined();
		expect(() => rule(".classicyTabButtonWrapper::before")).toThrow(/no rule/);
	});

	it("each size has its own layers, and the chosen tab changes inks alone", () => {
		const medium = rule(".classicyTabButtonWrapper").background;
		const small = rule(
			".classicyTabsSizeSmall .classicyTabButtonWrapper",
		).background;
		const large = rule(
			".classicyTabsSizeLarge .classicyTabButtonWrapper",
		).background;
		expect(new Set([medium, small, large]).size).toBe(3);
		for (const layers of [medium, small, large])
			expect(layers).toMatch(/^linear-gradient\(/);
		const chosen = parseCssRules(css).find((r) =>
			r.selectors.includes(
				`${PLATINUM_ROOT} .classicyTabButtonWrapper.selected`,
			),
		);
		expect(chosen).toBeDefined();
		const names = (chosen?.body ?? "")
			.split(";\n")
			.map((line) => line.split(":")[0].trim())
			.filter(Boolean);
		expect(names).toEqual([
			"--platinum-tab-face",
			"--platinum-tab-step",
			"--platinum-tab-foot",
		]);
	});

	it("the base wrapper keeps its trapezoid, the image's geometry and the fills, and embeds no outline", () => {
		const w = baseRule(".classicyTabButtonWrapper");
		expect(w["clip-path"]).toBe(
			"polygon(13.7% 0%, 86.3% 0%, 100% 100%, 0% 100%)",
		);
		expect(w["background-size"]).toBe("100% 100%");
		expect(w["background-repeat"]).toBe("no-repeat");
		expect(w["background-color"]).toBe("var(--color-system-04)");
		expect(w["background-image"]).toBeUndefined();
		expect(w.position).toBeUndefined();
		expect(
			// The wrapper's own state, which ClassicyTabs sets: no `:has()`,
			// which Firefox 113-120 lacks.
			baseRule(":where(.classicyTabButtonWrapper).selected")[
				"background-color"
			],
		).toBe("var(--color-system-02)");
		expect(base).not.toMatch(/data:image/);
	});

	it("no tab rule embeds an image or reads the art", () => {
		const tabRules = parseCssRules(css).filter((r) =>
			r.selectors.some((s) => s.includes(".classicyTab")),
		);
		expect(tabRules.length).toBeGreaterThan(0);
		for (const r of tabRules)
			expect(r.body, r.selectors[0]).not.toMatch(
				/data:image|url\(|--classicy-art-/,
			);
	});
});
