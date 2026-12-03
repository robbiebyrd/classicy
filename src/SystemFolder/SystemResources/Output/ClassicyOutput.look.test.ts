import { describe, expect, it } from "vitest";
import { compileScss, scssRule } from "@/__tests__/compiledCss";
import {
	CLASSICY_CORE_DEFAULT_THEME,
	CLASSICY_CORE_MEASUREMENT_DEFAULTS,
} from "@/Appearance/ClassicyCoreTheme";
import { getThemeVars } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";

/**
 * `ClassicyOutput`'s static text line (chrome-round5 finding 6, pinned by
 * chrome-round6 finding 5): HIGOS8's static text height at the default UI
 * size, the text's own whole-pixel line at a raised one, so a raised UI size
 * (the Fonts tab) never draws an output's text past its line.
 */
const css = compileScss(
	"src/SystemFolder/SystemResources/Output/ClassicyOutput.scss",
);

const lineAt = (uiSize: number): number => {
	const vars = getThemeVars({
		...CLASSICY_CORE_DEFAULT_THEME,
		typography: { ...CLASSICY_CORE_DEFAULT_THEME.typography, uiSize },
	}) as Record<string, string>;
	return Number.parseFloat(vars["--ui-font-line-height"]);
};

describe("ClassicyOutput's line", () => {
	it("reads the UI size's whole-pixel line for its height and its line", () => {
		expect(scssRule(css, ".classicyOutput")).toMatchObject({
			"font-size": "var(--ui-font-size)",
			"min-height": "var(--ui-font-line-height)",
			"line-height": "var(--ui-font-line-height)",
		});
	});

	it("is HIGOS8's static text height at the default UI size, and holds the text at every raised one", () => {
		expect(lineAt(12)).toBe(
			CLASSICY_CORE_MEASUREMENT_DEFAULTS.control.staticTextHeight,
		);
		for (let uiSize = 8; uiSize <= 72; uiSize++) {
			const line = lineAt(uiSize);
			expect(Number.isInteger(line), `UI size ${uiSize}`).toBe(true);
			// Charcoal's content area, 1.25 em.
			expect(line, `UI size ${uiSize}`).toBeGreaterThanOrEqual(
				Math.ceil(uiSize * 1.25),
			);
		}
	});
});
