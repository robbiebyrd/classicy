import type { ClassicyThemeTypography } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	parseFontStack,
	primaryFontFamily,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyFontStack";
import {
	classicyChromeTextFontSize,
	classicyChromeTextSmallFontSize,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeDerivations";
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

/**
 * The chrome text's size (window titles, menus): the `--chrome-text-font-size`
 * derivation of the theme's UI size, 12 at Platinum's default.
 */
const chromeFontSize = (typography: ClassicyThemeTypography): number =>
	classicyChromeTextFontSize(typography.uiSize);

/** Whether `typography` smooths text of `size` pixels. */
export const classicySmoothsFontsAt = (
	typography: Pick<ClassicyThemeTypography, "smoothFonts" | "smoothFontsSize">,
	size: number,
): boolean =>
	typography.smoothFonts === true &&
	size >= (typography.smoothFontsSize ?? CLASSICY_FONT_SMOOTHING_DEFAULT_SIZE);

/** A family stack led by its one-pixel strike at `size` (`"<family> <size>"`), unless smoothed or generic. */
const strikeStack = (stack: string, size: number, smooth: boolean): string => {
	const primary = primaryFontFamily(stack);
	const generic = parseFontStack(stack)[0]?.generic ?? true;
	const strike = `"${`${primary} ${size}`.replace(/["\\]/g, "")}"`;
	return smooth || generic || primary === "" ? stack : `${strike}, ${stack}`;
};

/**
 * The chrome text's variables, emitted by `getThemeVars`:
 *
 * - `--ui-font-chrome`, the UI family stack (Mac OS 8's large system font)
 *   led by its one-pixel strike at the chrome's size (`"<family> <size>"`, a
 *   face a package registers: Platinum's `"Charcoal 12"`) unless the theme
 *   smooths text of that size, and `--ui-font-chrome-smoothing`, `none` or
 *   `antialiased` for `-webkit-font-smoothing`;
 * - `--ui-font-chrome-small` and `--ui-font-chrome-small-smoothing`, the
 *   same for the small system font (a floating window's title): the theme's
 *   small UI family, else its body family (Platinum's Geneva, as Mac OS
 *   8.5's small system font), at `--chrome-text-small-font-size` (Platinum's
 *   `"Geneva 10"`).
 *
 * A browser without the strike falls back to the stack's next family, so a
 * theme whose family has none draws as before.
 */
export const classicyChromeFontVars = (
	typography: ClassicyThemeTypography,
): Record<
	| "--ui-font-chrome"
	| "--ui-font-chrome-smoothing"
	| "--ui-font-chrome-small"
	| "--ui-font-chrome-small-smoothing",
	string
> => {
	const size = chromeFontSize(typography);
	const smooth = classicySmoothsFontsAt(typography, size);
	const smallSize = classicyChromeTextSmallFontSize(typography.uiSize);
	const smoothSmall = classicySmoothsFontsAt(typography, smallSize);
	return {
		"--ui-font-chrome": strikeStack(typography.ui, size, smooth),
		"--ui-font-chrome-smoothing": smooth ? "antialiased" : "none",
		"--ui-font-chrome-small": strikeStack(
			typography.uiSmall ?? typography.body,
			smallSize,
			smoothSmall,
		),
		"--ui-font-chrome-small-smoothing": smoothSmall ? "antialiased" : "none",
	};
};

/**
 * The icon names' face, emitted by `getThemeVars`: `--desktop-icon-font`,
 * the body family stack (Mac OS 8's views font, Geneva in Platinum) led by
 * its one-pixel strike at the icon name size (`desktop.iconFontSize`,
 * Platinum's `"Geneva 10"`, the face Mac OS 8.1 and 8.5 set desktop and
 * Finder icon names in) unless the theme smooths text of that size, and
 * `--desktop-icon-font-smoothing`. A package reads them for its icon names
 * (Platinum does); a size with no strike falls back to the family.
 */
export const classicyDesktopIconFontVars = (
	typography: ClassicyThemeTypography,
	iconFontSize: number,
): Record<"--desktop-icon-font" | "--desktop-icon-font-smoothing", string> => {
	const smooth = classicySmoothsFontsAt(typography, iconFontSize);
	return {
		"--desktop-icon-font": strikeStack(typography.body, iconFontSize, smooth),
		"--desktop-icon-font-smoothing": smooth ? "antialiased" : "none",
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
