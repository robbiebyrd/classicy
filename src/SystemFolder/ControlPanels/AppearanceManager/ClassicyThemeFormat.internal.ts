import { CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID } from "@/Appearance/ClassicyAppearanceDefaults";
import type {
	ClassicyStoreSystemAppearanceManager,
	ClassicyTheme,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";

/**
 * The format of the themes a desktop state holds (`Appearance.themeFormat`)
 * and a theme file carries (its `version`), for a change of what a theme's
 * values mean; a change of shape is detected instead (`migrateClassicyState`).
 *
 * Format 2: every package draws the Highlight Color (selected list rows,
 * tree labels and text). Before it the default package, Platinum, never drew
 * it: its selected rows were its accent's menu color with white text and its
 * selected text its accent's highlight, while every one of its presets held
 * 0xAAAAAA. A theme forked from a preset (every Custom theme) or saved to a
 * file kept that value, which read in format 2 would draw every selection
 * gray, a color the user never chose. So a format-1 theme of the default
 * package whose Highlight is exactly 0xAAAAAA reads as its accent's
 * highlight, `color.theme[1]`, the value Platinum's presets now hold, and
 * its selected text draws as it did (finder-fix2 findings 2 and 6). A
 * format-2 theme keeps its Highlight, 0xAAAAAA (the Aluminum crayon)
 * included.
 */
export const CLASSICY_THEME_FORMAT = 2;

/** The Highlight every Platinum preset held in format 1, never drawn. */
export const CLASSICY_FORMAT_1_PLATINUM_HIGHLIGHT = 0xaaaaaa;

/**
 * `theme` read in format 2 from format 1: a theme of the default package
 * whose Highlight is exactly `CLASSICY_FORMAT_1_PLATINUM_HIGHLIGHT` takes
 * its accent's highlight, `color.theme[1]`. Copy-on-write: any other theme,
 * or one with no accent to take, comes back as it is.
 */
export function withClassicyFormat2Highlight<T extends ClassicyTheme>(
	theme: T,
): T {
	if (!theme || typeof theme !== "object") return theme;
	const packageId =
		typeof theme.package === "string"
			? theme.package
			: CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID;
	if (packageId !== CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID) return theme;
	const color = theme.color;
	if (!color || typeof color !== "object") return theme;
	if (color.highlight !== CLASSICY_FORMAT_1_PLATINUM_HIGHLIGHT) return theme;
	const accent = Array.isArray(color.theme) ? color.theme[1] : undefined;
	if (typeof accent !== "number" || !Number.isFinite(accent)) return theme;
	return { ...theme, color: { ...color, highlight: accent } };
}

/**
 * The saved themes of an Appearance slice read in format 2 when the save
 * holds format `savedFormat` (absent: a build before formats, format 1): the
 * active theme and the custom themes. Built-ins come from the code, never
 * the save, so they are left alone. Copy-on-write: the same slice back when
 * nothing changes.
 */
export function withClassicyFormat2Appearance<
	A extends ClassicyStoreSystemAppearanceManager,
>(appearance: A, savedFormat: unknown): A {
	if (typeof savedFormat === "number" && savedFormat >= CLASSICY_THEME_FORMAT) {
		return appearance;
	}
	if (!appearance || typeof appearance !== "object") return appearance;
	const activeTheme = withClassicyFormat2Highlight(appearance.activeTheme);
	let customThemes = appearance.customThemes;
	if (Array.isArray(customThemes)) {
		let next: ClassicyTheme[] | undefined;
		customThemes.forEach((theme, i) => {
			const read = withClassicyFormat2Highlight(theme);
			if (read === theme) return;
			next ??= [...(customThemes as ClassicyTheme[])];
			next[i] = read;
		});
		customThemes = next ?? customThemes;
	}
	if (
		activeTheme === appearance.activeTheme &&
		customThemes === appearance.customThemes
	) {
		return appearance;
	}
	return { ...appearance, activeTheme, customThemes };
}
