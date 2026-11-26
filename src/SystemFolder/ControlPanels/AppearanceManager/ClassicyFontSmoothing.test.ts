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

	it("follows the Fonts tab's UI size: 12 and 10 at 14, the strikes only at those sizes (H-R25)", () => {
		const at = (uiSize: number) =>
			getThemeVars({
				...theme,
				typography: { ...theme.typography, uiSize },
			}) as Record<string, string>;
		expect(at(14)["--chrome-text-font-size"]).toBe("12px");
		expect(at(14)["--chrome-text-small-font-size"]).toBe("10px");
		expect(at(18)["--chrome-text-font-size"]).toBe("15px");
		expect(at(18)["--chrome-text-small-font-size"]).toBe("13px");
		// No strike at 15: the UI family itself, at the derived size.
		expect(at(18)["--ui-font-chrome"]).toBe(
			`"Charcoal 15", ${theme.typography.ui}`,
		);
	});
});
