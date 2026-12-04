import { describe, expect, it } from "vitest";
import "@/__tests__/withPlatinum";
import {
	getTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	classicyChromeFontVars,
	classicySmoothsFontsAt,
	isClassicyFontSmoothingChange,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyFontSmoothing";
import { ClassicyThemeSchema } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeSchema";

// Mac OS 8.5's "Smooth all fonts on screen": off in the Mac OS Default
// theme (resources/screenshots/mac-os-8.5/; the audit's W5), when Charcoal 12
// draws 1-bit as 8.1's does; on, text of the size and up is anti-aliased.
describe("font smoothing (Mac OS 8.5's Fonts tab)", () => {
	const theme = getTheme("default");

	it("is off by default: the chrome draws the UI family's 12-pixel strike", () => {
		const vars = getThemeVars(theme) as Record<string, string>;
		expect(vars["--ui-font-chrome"]).toBe(
			`"Charcoal 12", ${theme.typography.ui}`,
		);
		expect(vars["--ui-font-chrome-smoothing"]).toBe("none");
		expect(vars["--chrome-text-font-size"]).toBe("12px");
	});

	it("smooths the chrome's 12-pixel text from a threshold of 12 or less", () => {
		const on = { ...theme.typography, smoothFonts: true };
		expect(classicySmoothsFontsAt(on, 12)).toBe(true);
		expect(classicySmoothsFontsAt({ ...on, smoothFontsSize: 12 }, 12)).toBe(
			true,
		);
		expect(classicySmoothsFontsAt({ ...on, smoothFontsSize: 14 }, 12)).toBe(
			false,
		);
		expect(classicySmoothsFontsAt({ ...on, smoothFonts: false }, 12)).toBe(
			false,
		);
		// Geneva 10, the small chrome text, is under the threshold: still 1-bit.
		expect(classicyChromeFontVars(on)).toEqual({
			"--ui-font-chrome": theme.typography.ui,
			"--ui-font-chrome-smoothing": "antialiased",
			"--ui-font-chrome-small": `"Geneva 10", ${theme.typography.body}`,
			"--ui-font-chrome-small-smoothing": "none",
		});
		expect(
			classicyChromeFontVars({ ...on, smoothFontsSize: 10 })[
				"--ui-font-chrome-small"
			],
		).toBe(theme.typography.body);
	});

	it("leads with no strike for a generic family", () => {
		expect(
			classicyChromeFontVars({ ...theme.typography, ui: "sans-serif" })[
				"--ui-font-chrome"
			],
		).toBe("sans-serif");
	});

	it("checks a change before it is reduced, and theme files carry it", () => {
		expect(isClassicyFontSmoothingChange({ smoothFonts: true })).toBe(true);
		expect(isClassicyFontSmoothingChange({ smoothFontsSize: 14 })).toBe(true);
		expect(isClassicyFontSmoothingChange({})).toBe(false);
		expect(isClassicyFontSmoothingChange({ smoothFonts: "yes" })).toBe(false);
		expect(isClassicyFontSmoothingChange({ smoothFontsSize: 2 })).toBe(false);
		expect(isClassicyFontSmoothingChange({ smoothFontsSize: 12.5 })).toBe(
			false,
		);
		const parsed = ClassicyThemeSchema.parse({
			...theme,
			typography: {
				...theme.typography,
				smoothFonts: true,
				smoothFontsSize: 14,
			},
		});
		expect(parsed.typography.smoothFonts).toBe(true);
		expect(parsed.typography.smoothFontsSize).toBe(14);
	});

	it("follows the Fonts tab's UI size: 12 and 10 at 12, the strikes only at those sizes (H-R25)", () => {
		const at = (uiSize: number) =>
			getThemeVars({
				...theme,
				typography: { ...theme.typography, uiSize },
			}) as Record<string, string>;
		expect(at(12)["--chrome-text-font-size"]).toBe("12px");
		expect(at(12)["--chrome-text-small-font-size"]).toBe("10px");
		expect(at(18)["--chrome-text-font-size"]).toBe("18px");
		expect(at(18)["--chrome-text-small-font-size"]).toBe("15px");
		// No strike at 18: the UI family itself, at the derived size.
		expect(at(18)["--ui-font-chrome"]).toBe(
			`"Charcoal 18", ${theme.typography.ui}`,
		);
	});

	it("names the Geneva 9 strike at UI size 11 alone: round(uiSize × 5/6) is 9 only there", () => {
		const small = (uiSize: number) =>
			classicyChromeFontVars({ ...theme.typography, uiSize })[
				"--ui-font-chrome-small"
			];
		// docs/AGENT-REFERENCE.md §4.1: UI size 10 rounds 8.33 to 8, naming
		// "Geneva 8", which no package registers; 11 rounds 9.17 to 9.
		expect(small(10)).toBe(`"Geneva 8", ${theme.typography.body}`);
		expect(small(11)).toBe(`"Geneva 9", ${theme.typography.body}`);
		expect(small(12)).toBe(`"Geneva 10", ${theme.typography.body}`);
		const nine = [9, 10, 11, 12, 13, 14].filter((uiSize) =>
			small(uiSize).startsWith('"Geneva 9"'),
		);
		expect(nine).toEqual([11]);
	});
});
