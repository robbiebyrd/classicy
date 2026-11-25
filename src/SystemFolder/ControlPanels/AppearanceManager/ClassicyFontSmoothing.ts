import type {
	ClassicyThemeMeasurements,
	ClassicyThemeTypography,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	parseFontStack,
	primaryFontFamily,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyFontStack";
import {
	CLASSICY_THEME_FONT_SIZE_MAX,
	CLASSICY_THEME_FONT_SIZE_MIN,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFontSizes";

/**
 * Mac OS 8.5's "Smooth all fonts on screen" (the Appearance control panel's
 * Fonts tab; TN1142: anti-aliased QuickDraw Text, "the minimum size defaults
 * to 12"): off in the Mac OS Default theme, when the system font draws its
 * 1-bit bitmaps, as 8.1 always did; on, text of the threshold size and up is
 * anti-aliased. A theme holds it as `typography.smoothFonts` (absent: off)
 * and `typography.smoothFontsSize` (absent: 12).
 */
export const CLASSICY_FONT_SMOOTHING_DEFAULT_SIZE = 12;

/** The size the chrome's text (window titles, menus) is drawn at: 8.5's large system font, Charcoal 12. */
export const CLASSICY_CHROME_FONT_DEFAULT_SIZE = 12;

/**
 * The chrome text's size: a package's `chromeText.fontSize` knob (Platinum:
 * 12), else 12; an optional package knob, not a structural one.
 */
const chromeFontSize = (measurements: ClassicyThemeMeasurements): number => {
	const size = (measurements as { chromeText?: { fontSize?: unknown } })
		.chromeText?.fontSize;
	return typeof size === "number" && Number.isFinite(size) && size > 0
		? size
		: CLASSICY_CHROME_FONT_DEFAULT_SIZE;
};

/** Whether `typography` smooths text of `size` pixels. */
export const classicySmoothsFontsAt = (
	typography: Pick<ClassicyThemeTypography, "smoothFonts" | "smoothFontsSize">,
	size: number,
): boolean =>
	typography.smoothFonts === true &&
	size >= (typography.smoothFontsSize ?? CLASSICY_FONT_SMOOTHING_DEFAULT_SIZE);

/**
 * The chrome text's variables, emitted by `getThemeVars`: `--ui-font-chrome`,
 * the UI family stack led by its one-pixel strike at the chrome's size
 * (`"<family> <size>"`, a face a package registers: Platinum's
 * `"Charcoal 12"`) unless the theme smooths text of that size, and
 * `--ui-font-chrome-smoothing`, `none` or `antialiased` for
 * `-webkit-font-smoothing`. A browser without the strike falls back to the
 * stack's next family, so a theme whose UI family has none draws as before.
 */
export const classicyChromeFontVars = (
	typography: ClassicyThemeTypography,
	measurements: ClassicyThemeMeasurements,
): Record<"--ui-font-chrome" | "--ui-font-chrome-smoothing", string> => {
	const size = chromeFontSize(measurements);
	const smooth = classicySmoothsFontsAt(typography, size);
	const primary = primaryFontFamily(typography.ui);
	const generic = parseFontStack(typography.ui)[0]?.generic ?? true;
	const strike = `"${`${primary} ${size}`.replace(/["\\]/g, "")}"`;
	return {
		"--ui-font-chrome":
			smooth || generic || primary === ""
				? typography.ui
				: `${strike}, ${typography.ui}`,
		"--ui-font-chrome-smoothing": smooth ? "antialiased" : "none",
	};
};

/** A `ClassicyDesktopChangeFontSmoothing` action's payload, checked. */
export const isClassicyFontSmoothingChange = (
	action: unknown,
): action is { smoothFonts?: boolean; smoothFontsSize?: number } => {
	if (typeof action !== "object" || action === null) return false;
	const { smoothFonts, smoothFontsSize } = action as Record<string, unknown>;
	if (smoothFonts === undefined && smoothFontsSize === undefined) return false;
	if (smoothFonts !== undefined && typeof smoothFonts !== "boolean")
		return false;
	return (
		smoothFontsSize === undefined ||
		(typeof smoothFontsSize === "number" &&
			Number.isInteger(smoothFontsSize) &&
			smoothFontsSize >= CLASSICY_THEME_FONT_SIZE_MIN &&
			smoothFontsSize <= CLASSICY_THEME_FONT_SIZE_MAX)
	);
};
