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
 *
 * Format 3: a Platinum theme's UI size is Mac OS 8's system font size, the
 * chrome's text drawn at the UI size itself, Platinum's default 12, the
 * Charcoal 12 strike (the owner's ruling of 2026-11-25). Every release before
 * it (through 3.10.0) also drew Platinum's chrome and controls at the UI size
 * itself, but Platinum's default UI size was 14: every preset held 14, so a
 * Custom theme forked from one and a theme file saved from one hold 14
 * without the user ever choosing it. So a format-1 or format-2 Platinum theme
 * whose UI size is exactly that old default, 14, reads as the new default,
 * 12; any other saved UI size, one the user chose in the Fonts tab, is kept
 * as it is, the size every release drew (chrome-round5 finding 2). A format-3
 * theme keeps its UI size, 14 included.
 *
 * Format 4: a Platinum theme's desktop icons are Mac OS 8's, 32 pixels
 * (`desktop.iconSize`) with their names in Geneva 10 (`desktop.iconFontSize`
 * 10), as Mac OS 8.1 and 8.5 draw them (the Trash at x 576-607 on both
 * desktops, its name in the Geneva 10 strike). Every release before it drew
 * Platinum's icons at 48 with 12-pixel names, which every preset held, so a
 * Custom theme forked from one and a theme file saved from one hold 48 and
 * 12 without the user choosing them. So a format-1 to format-3 Platinum
 * theme whose icon size is exactly 48 reads as 32, and whose icon name size
 * is exactly 12 reads as 10, each on its own; any other saved size is the
 * user's and is kept. A format-4 theme keeps its sizes, 48 and 12 included.
 */
export const CLASSICY_THEME_FORMAT = 4;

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

/** Platinum's default UI size before format 3, which every preset held. */
export const CLASSICY_FORMAT_2_PLATINUM_UI_SIZE = 14;

/** Platinum's default UI size in format 3, the Charcoal 12 strike. */
export const CLASSICY_FORMAT_3_PLATINUM_UI_SIZE = 12;

/**
 * `theme` read in format 3 from format 2: a theme of the default package
 * (Platinum) whose UI size is exactly the old default,
 * `CLASSICY_FORMAT_2_PLATINUM_UI_SIZE` (14), takes the new default,
 * `CLASSICY_FORMAT_3_PLATINUM_UI_SIZE` (12). Copy-on-write: any other theme,
 * any other UI size (the user's choice, drawn whole by every release) and a
 * theme with no UI size come back as they are.
 */
export function withClassicyFormat3UiSize<T extends ClassicyTheme>(
	theme: T,
): T {
	if (!theme || typeof theme !== "object") return theme;
	const packageId =
		typeof theme.package === "string"
			? theme.package
			: CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID;
	if (packageId !== CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID) return theme;
	const typography = theme.typography;
	if (!typography || typeof typography !== "object") return theme;
	if (typography.uiSize !== CLASSICY_FORMAT_2_PLATINUM_UI_SIZE) return theme;
	return {
		...theme,
		typography: { ...typography, uiSize: CLASSICY_FORMAT_3_PLATINUM_UI_SIZE },
	};
}

/** Platinum's desktop icon size and icon name size before format 4. */
export const CLASSICY_FORMAT_3_PLATINUM_ICON_SIZE = 48;
export const CLASSICY_FORMAT_3_PLATINUM_ICON_FONT_SIZE = 12;

/** Platinum's desktop icon size and icon name size in format 4, Mac OS 8's. */
export const CLASSICY_FORMAT_4_PLATINUM_ICON_SIZE = 32;
export const CLASSICY_FORMAT_4_PLATINUM_ICON_FONT_SIZE = 10;

/**
 * `theme` read in format 4 from format 3: a theme of the default package
 * (Platinum) whose `desktop.iconSize` is exactly the old default (48) takes
 * the new one (32), and whose `desktop.iconFontSize` is exactly the old
 * default (12) takes the new one (10), each on its own. Copy-on-write: any
 * other theme, any other size (the user's choice) and a theme with no
 * desktop come back as they are.
 */
export function withClassicyFormat4DesktopIcons<T extends ClassicyTheme>(
	theme: T,
): T {
	if (!theme || typeof theme !== "object") return theme;
	const packageId =
		typeof theme.package === "string"
			? theme.package
			: CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID;
	if (packageId !== CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID) return theme;
	const desktop = theme.desktop;
	if (!desktop || typeof desktop !== "object") return theme;
	const size = desktop.iconSize === CLASSICY_FORMAT_3_PLATINUM_ICON_SIZE;
	const font =
		desktop.iconFontSize === CLASSICY_FORMAT_3_PLATINUM_ICON_FONT_SIZE;
	if (!size && !font) return theme;
	return {
		...theme,
		desktop: {
			...desktop,
			...(size ? { iconSize: CLASSICY_FORMAT_4_PLATINUM_ICON_SIZE } : {}),
			...(font
				? { iconFontSize: CLASSICY_FORMAT_4_PLATINUM_ICON_FONT_SIZE }
				: {}),
		},
	};
}

/**
 * `theme`, saved in format `savedFormat` (absent or not a number: format 1),
 * read in the current format: format 2's Highlight
 * (`withClassicyFormat2Highlight`), then format 3's UI size
 * (`withClassicyFormat3UiSize`), then format 4's desktop icons
 * (`withClassicyFormat4DesktopIcons`). Copy-on-write.
 */
export function withClassicyCurrentThemeFormat<T extends ClassicyTheme>(
	theme: T,
	savedFormat: unknown,
): T {
	const format =
		typeof savedFormat === "number" && Number.isFinite(savedFormat)
			? savedFormat
			: 1;
	let read = theme;
	if (format < 2) read = withClassicyFormat2Highlight(read);
	if (format < 3) read = withClassicyFormat3UiSize(read);
	if (format < 4) read = withClassicyFormat4DesktopIcons(read);
	return read;
}

/**
 * The saved themes of an Appearance slice read in the current format when
 * the save holds an earlier format `savedFormat` (absent: a build before
 * formats, format 1; `withClassicyCurrentThemeFormat`): the active theme and
 * the custom themes, and the slice's `themeFormat` set to the current
 * format. Built-ins come from the code, never the save, so they are left
 * alone. Copy-on-write: the same slice back when nothing changes.
 */
export function withClassicyCurrentFormatAppearance<
	A extends ClassicyStoreSystemAppearanceManager,
>(appearance: A, savedFormat: unknown): A {
	if (typeof savedFormat === "number" && savedFormat >= CLASSICY_THEME_FORMAT) {
		return appearance;
	}
	if (!appearance || typeof appearance !== "object") return appearance;
	const activeTheme = withClassicyCurrentThemeFormat(
		appearance.activeTheme,
		savedFormat,
	);
	let customThemes = appearance.customThemes;
	if (Array.isArray(customThemes)) {
		let next: ClassicyTheme[] | undefined;
		customThemes.forEach((theme, i) => {
			const read = withClassicyCurrentThemeFormat(theme, savedFormat);
			if (read === theme) return;
			next ??= [...(customThemes as ClassicyTheme[])];
			next[i] = read;
		});
		customThemes = next ?? customThemes;
	}
	// The slice now holds the current format, so the next load reads its
	// themes as they are (a merge over the defaults keeps a saved earlier format).
	if (
		activeTheme === appearance.activeTheme &&
		customThemes === appearance.customThemes &&
		appearance.themeFormat === CLASSICY_THEME_FORMAT
	) {
		return appearance;
	}
	return {
		...appearance,
		activeTheme,
		customThemes,
		themeFormat: CLASSICY_THEME_FORMAT,
	};
}
