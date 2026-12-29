import {
	CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
	type ClassicyScrollArrows,
} from "@/Appearance/ClassicyAppearanceDefaults";
import type { ClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackage";
import { listClassicyAppearancePackages } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { resolveClassicyWallpaper } from "@/Appearance/ClassicyWallpaperIndex";
import {
	classicyIsBlackHighlight,
	intToHex,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyColors";
import {
	classicyChromeFontVars,
	classicyDesktopIconFontVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyFontSmoothing";
import {
	intToPct,
	intToPx,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicySize";
import {
	classicyColorFamilyVars,
	classicyThemeColorFamilyDefaults,
	withDefaultThemeColorFamilies,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeColorFamilies";
import { classicyThemeDerivations } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeDerivations";
import {
	type ClassicyThemeFontFamilies,
	classicyFontFamilyVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFontFamilies";
import { getClassicyPackageTypography } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMeasurementSource.internal";
import {
	classicyDrawnThemeMeasurements,
	classicyMeasurementVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetrics";
import type { ClassicyStoreSystemManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import type { ClassicyThemeSound } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext";

export interface ClassicyStoreSystemAppearanceManager
	extends ClassicyStoreSystemManager {
	/**
	 * The active Appearance Package id, persisted, default "platinum". Set by
	 * `ClassicyDesktopChangeAppearancePackage`; an id that is not registered
	 * renders as the default package, else the first registered one
	 * (`resolveClassicyAppearancePackage`).
	 */
	packageId: string;
	/**
	 * Built-in themes. Never mutated by edits — see `customThemes` — and never
	 * persisted: they come from the code on every load (the defaults' list, or
	 * a host's `ClassicyDesktopLoadThemes` for the session).
	 */
	availableThemes?: ClassicyTheme[];
	/**
	 * User-editable themes, kept apart from `availableThemes` so a persisted
	 * list never shadows the built-ins shipped by a newer build. The first
	 * color/font/desktop edit made on a built-in forks it here as "Custom"
	 * (id `"custom"`); see `ClassicyCustomTheme.ts`. Absent in state persisted
	 * before custom themes existed.
	 */
	customThemes?: ClassicyTheme[];
	/** The theme in effect: a copy of a built-in or of a custom theme. */
	activeTheme: ClassicyTheme;
	/**
	 * The format of the themes this state holds (`CLASSICY_THEME_FORMAT`,
	 * 3: every package draws the Highlight Color, and Platinum's default UI
	 * size is 12). Absent in state saved before formats, format 1;
	 * an earlier format's saved themes are read in the current one on load
	 * (a Platinum theme's undrawn Highlight 0xAAAAAA becomes its accent's
	 * highlight, and its old default UI size 14 the new default 12, any
	 * other UI size kept,
	 * `ClassicyThemeFormat.internal.ts`); the default
	 * state holds the current format, so a load reads the save's own.
	 */
	themeFormat?: number;
	/** Sprite key of the user's default alert sound (a `ClassicyAlert*` sound). */
	alertSound?: string;
	/**
	 * Maximum level of alert sounds, as a whole-number percentage (0–100,
	 * default 100). Scales the system volume for alerts only: an alert plays
	 * at system volume × alert volume.
	 */
	alertVolume?: number;
	/**
	 * Mac OS 8 "Smart Scrolling" (Appearance control panel). When `true`
	 * (default), both scroll arrows are grouped together at the end of each
	 * scrollbar; when `false`, they split to opposite ends (the classic
	 * arrangement). A global preference, not a per-theme setting.
	 */
	smartScrolling?: boolean;
	/**
	 * The person's scroll arrow layout: one arrow at each end of a scroll bar
	 * (`"single"`), the pair at one end (`"together"`) or a pair at each end
	 * (`"double"`). Absent in a state saved before the preference existed,
	 * when `smartScrolling` decides (`classicyScrollArrowsChoice`), as it does
	 * where an older version changed it alone; each of the two actions that
	 * set one keeps the other in step. A package that
	 * does not draw the choice draws its own first layout
	 * (`resolveClassicyScrollArrows`). A global preference, not a per-theme
	 * setting.
	 */
	scrollArrows?: ClassicyScrollArrows;
}

export type ClassicyThemeColorPalette = [
	number,
	number,
	number,
	number,
	number,
	number,
	number,
];

export type ClassicyThemeColorsWindow = {
	border: number;
	borderOutset: number;
	borderInset: number;
	frame: number;
	title: number;
	document: number;
};

export type ClassicyThemeColors = {
	outline: number;
	select: number;
	highlight: number;
	black: number;
	white: number;
	alert: number;
	error: number;
	system: ClassicyThemeColorPalette;
	theme: ClassicyThemeColorPalette;
	window: ClassicyThemeColorsWindow;
	/**
	 * An Appearance Package's own named colors, beside the 28 core colors:
	 * family → key → 24-bit RGB integer. Optional (a theme saved before its
	 * package declared one is completed from the package's
	 * `defaults.color.families`, `withDefaultThemeColorFamilies`). Every leaf
	 * becomes `--package-color-<family>-<key>` (kebab-case) on the desktop
	 * root (`classicyColorFamilyVars`).
	 */
	families?: ClassicyThemeColorFamilies;
};

/** Package color families: family → key → 24-bit RGB integer
 * (`ClassicyThemeColors.families`). */
export type ClassicyThemeColorFamilies = Record<string, Record<string, number>>;

export type ClassicyThemeTypography = {
	ui: string;
	uiSize: number;
	/**
	 * The small UI text's family (`--ui-font-small`: slider ticks and
	 * readouts, small control labels), optional: stylesheets read it with
	 * `--ui-font` as the fallback, so a theme without it draws its small text
	 * in the UI family. System 7 sets Geneva under a Chicago UI family, as
	 * 7.5.5 draws them; Platinum sets none.
	 */
	uiSmall?: string;
	/**
	 * Apple Guide's body text family (`--apple-guide-body-font`), optional:
	 * a theme without it takes its own registered package's default
	 * (`classicyThemeAppleGuideBody`), and the guide's body falls back to
	 * `--body-font` only when neither names one. Mac OS 8's guide set its
	 * copy in New York 12; Platinum sets Classicy Schoolbook 12, its openly
	 * licensed stand-in; System 7 sets none.
	 */
	appleGuideBody?: string;
	/**
	 * Mac OS 8.5's "Smooth all fonts on screen" (the Fonts tab), off when
	 * absent: the chrome's text (window titles, menus) then draws its UI
	 * family's one-pixel strike, as 8.5's Mac OS Default theme and 8.1 draw
	 * Charcoal 12 (`ClassicyFontSmoothing.ts`).
	 */
	smoothFonts?: boolean;
	/** The smallest size smoothed when `smoothFonts` is on; 12 when absent. */
	smoothFontsSize?: number;
	header: string;
	headerSize: number;
	body: string;
	bodySize: number;
	mono: string;
	monoSize: number;
	digital: string;
	digitalSize: number;
	/**
	 * An Appearance Package's own fonts, beside the core typography: name →
	 * `{ font, size?, weight? }` (`ClassicyThemeFontFamily`), optional.
	 * Windows 98 holds each scheme's caption, small caption, menu, message
	 * box and icon fonts here. Every entry becomes `--package-font-<name>`,
	 * with `-size` and `-weight` beside it when set, on the desktop root
	 * (`classicyFontFamilyVars`); a theme without it emits none.
	 */
	families?: ClassicyThemeFontFamilies;
};

/**
 * Theme metrics, grouped per control family. Every value is a whole number of
 * CSS pixels. These are the *inputs* (`classicyMeasurementVars` emits each as
 * `--<family>-<key>`); `getThemeVars` derives the rest
 * (frames, bevels, edit-field height, …) from them. Platinum defaults live in
 * `CLASSICY_DEFAULT_THEME_METRICS` (`ClassicyThemeMetrics.ts`).
 */
export type ClassicyThemeMeasurementsWindow = {
	borderSize: number;
	controlSize: number;
	paddingSize: number;
	scrollbarSize: number;
	/** Document-window title bar height (HIGOS8: 19). */
	titleBarHeight: number;
	/** Utility (tool-palette) window title bar height (HIGOS8: 10). */
	utilityTitleBarHeight: number;
};

export type ClassicyThemeMeasurementsControl = {
	/** Standard control height: push buttons, pop-up menus, help button (20). */
	height: number;
	/** Gap between a checkbox/radio box and its label (5). */
	labelGap: number;
	/** Height of a line of static text (16). */
	staticTextHeight: number;
};

export type ClassicyThemeMeasurementsButton = {
	/** Minimum width of a standard push button such as OK/Cancel (58). */
	minWidth: number;
	/** Minimum text-to-border padding on each side (8). */
	textPadding: number;
	/** Horizontal gap between adjacent buttons (12). */
	gap: number;
};

export type ClassicyThemeMeasurementsGroupBox = {
	marginSide: number;
	marginTop: number;
	marginBottom: number;
	titlePad: number;
	/** Frame-to-frame gap between stacked group boxes (12). */
	gap: number;
};

export type ClassicyThemeMeasurementsLayout = {
	/** Minimum gap between clickable items (4). */
	itemGap: number;
	/** Gap between groups of controls (16). */
	groupGap: number;
	/** Button-to-dialog-edge margin (12). */
	dialogEdge: number;
};

/** The five metric families every theme carries (the Platinum layout). */
export type ClassicyThemeCoreMeasurements = {
	window: ClassicyThemeMeasurementsWindow;
	control: ClassicyThemeMeasurementsControl;
	button: ClassicyThemeMeasurementsButton;
	groupBox: ClassicyThemeMeasurementsGroupBox;
	layout: ClassicyThemeMeasurementsLayout;
};

/**
 * The core families plus any family an Appearance Package adds
 * (`controlStrip`, `menuFrame`, …): family → key → whole CSS pixels. Every
 * numeric leaf becomes `--<family>-<key>` (kebab-case) on the desktop root
 * (`classicyMeasurementVars`).
 */
export type ClassicyThemeMeasurements = ClassicyThemeCoreMeasurements & {
	[family: string]: Record<string, number>;
};

export type ClassicyThemeDesktop = {
	iconSize: number;
	iconFontSize: number;
	backgroundImage: string;
	backgroundColor: number;
	backgroundSize: number | string;
	backgroundRepeat: string;
	backgroundPosition: string | number;
};

export type ClassicyTheme = {
	id: string;
	name: string;
	/** The Appearance Package this theme belongs to (default "platinum"). */
	package: string;
	color: ClassicyThemeColors;
	typography: ClassicyThemeTypography;
	measurements: ClassicyThemeMeasurements;
	/**
	 * The explicit-edit record (story 0235-xgi): family → keys whose value
	 * the user set while another package drew the theme, to the value the
	 * theme's own package defaults to. Such a value is otherwise no edit (it
	 * follows the drawing package's), so the record keeps it the theme's own
	 * for drawing and persistence (`classicyDrawnThemeMeasurements`,
	 * `withoutDefaultThemeMeasurements`). Written only by
	 * `ClassicyDesktopChangeMetric` under another package
	 * (`updateClassicyMeasurementPin`), so never written by a host that draws
	 * only its own package's themes. A theme file exported where another
	 * package drew the theme may carry one, and importing it keeps it; it
	 * changes nothing drawn while the theme's own package draws.
	 */
	measurementPins?: Record<string, string[]>;
	desktop: ClassicyThemeDesktop;
	sound: ClassicyThemeSound;
	/**
	 * The variant of its package's assets this theme draws with
	 * (`registerClassicyAssets(kind, package, tree, { variant })`): icons,
	 * system art, cursors and wallpapers by name resolve the variant's tree,
	 * then the package's base tree, then the default package's. Absent, the
	 * base tree. While another package draws the theme, that package's art of
	 * the variant is drawn when one of its built-in themes names the variant
	 * and it registered trees for it. A variant that draws no art (one the
	 * drawing package never registered, or does not take from another
	 * package's theme) draws the drawing package's base tree, with one
	 * warning per page; a variant whose art is drawn logs nothing
	 * (AGENT-REFERENCE §5, "Per-theme variants").
	 */
	assetVariant?: string;
};

/**
 * The family Apple Guide sets `theme`'s body text in
 * (`--apple-guide-body-font`): the theme's own `typography.appleGuideBody`,
 * else its registered package's default one (Platinum's Classicy Schoolbook
 * 12), so a theme saved before its package named a guide face (a custom
 * theme, a host-loaded theme, an older theme file: saved whole, never
 * refreshed) still gets it, as its measurements are completed from the
 * package's (`classicyThemeMeasurementDefaults`). Only the theme's own
 * package, never another's, as for its colors; `undefined` (the guide reads
 * the body family) when neither names one or that package is not
 * registered. Store-free.
 */
export function classicyThemeAppleGuideBody(
	theme: Pick<ClassicyTheme, "package" | "typography">,
): string | undefined {
	if (theme.typography.appleGuideBody) return theme.typography.appleGuideBody;
	const defaults = getClassicyPackageTypography(theme.package);
	if (typeof defaults !== "object" || defaults === null) return undefined;
	const family = (defaults as { appleGuideBody?: unknown }).appleGuideBody;
	return typeof family === "string" && family !== "" ? family : undefined;
}

/** A resolved desktop picture as a CSS image: `url("…")`, or `none`. */
const classicyDesktopPictureVar = (src: string): string =>
	src ? `url("${src}")` : "none";

/**
 * The CSS variables `theme` draws with. `drawnPackageId` is the package
 * drawing it (the store's `Appearance.packageId`; `ClassicyDesktop` passes
 * the resolved id): a theme of another package is completed from that
 * package's knobs (`classicyDrawnThemeMeasurements`, story 0235-xgi). Left
 * out, the theme's own package draws it.
 */
export const getThemeVars = (theme: ClassicyTheme, drawnPackageId?: string) => {
	// Completed first, key by key, from the core floor and the drawing
	// package's defaults (the theme's own package's unless another draws it;
	// H-R2): themes reach here unmigrated (previews, stories, tests, a theme
	// saved before a family existed), and a missing knob would leave a
	// stylesheet reading an unset variable. Copy-on-write, so a complete
	// theme under its own package costs no allocation.
	const m = classicyDrawnThemeMeasurements(theme, drawnPackageId);
	const border = m.window.borderSize;
	const colorFamilyDefaults = classicyThemeColorFamilyDefaults(theme.package);
	const appleGuideBody = classicyThemeAppleGuideBody(theme);
	return {
		// --- Layout metrics: every theme input under `measurements.<family>`
		// as `--<family>-<key>` (the core families' Platinum defaults are Mac
		// OS 8 HIG Ch. 3 "Layout Guidelines"; a package may add families, and
		// a core input wins any name collision with one). Spread first, so
		// no package family can override a color, font, desktop or derived
		// variable set below.
		...classicyMeasurementVars(m),
		"--color-black": intToHex(theme.color.black),
		"--color-white": intToHex(theme.color.white),
		"--color-alert": intToHex(theme.color.alert),
		"--color-error": intToHex(theme.color.error),
		"--color-system-01": intToHex(theme.color.system[0]),
		"--color-system-02": intToHex(theme.color.system[1]),
		"--color-system-03": intToHex(theme.color.system[2]),
		"--color-system-04": intToHex(theme.color.system[3]),
		"--color-system-05": intToHex(theme.color.system[4]),
		"--color-system-06": intToHex(theme.color.system[5]),
		"--color-system-07": intToHex(theme.color.system[6]),
		"--color-theme-01": intToHex(theme.color.theme[0]),
		"--color-theme-02": intToHex(theme.color.theme[1]),
		"--color-theme-03": intToHex(theme.color.theme[2]),
		"--color-theme-04": intToHex(theme.color.theme[3]),
		"--color-theme-05": intToHex(theme.color.theme[4]),
		"--color-theme-06": intToHex(theme.color.theme[5]),
		"--color-theme-07": intToHex(theme.color.theme[6]),
		// --- Package colors: every leaf under `color.families` as
		// `--package-color-<family>-<key>`, completed from the theme's own
		// registered package. A namespace no other variable takes.
		...classicyColorFamilyVars(
			withDefaultThemeColorFamilies(theme, colorFamilyDefaults).color.families,
			colorFamilyDefaults,
		),
		// Stripe unit of the scrollbar arrow glyphs; scales with the scrollbar.
		"--window-scrollbar-arrow-size": intToPx(m.window.scrollbarSize / 4),
		// Classic Mac OS small-icon (SICN) size.
		"--icon-small-size": intToPx(16),
		// Classic Mac OS regular icon size (dialog icons, previews).
		"--icon-size-regular": intToPx(32),
		"--desktop-icon-size": intToPx(theme.desktop.iconSize),
		"--desktop-icon-font-size": intToPx(theme.desktop.iconFontSize),
		"--header-font": theme.typography.header,
		"--header-font-size": intToPx(theme.typography.headerSize),
		"--body-font": theme.typography.body,
		"--body-font-size": intToPx(theme.typography.bodySize),
		"--ui-font": theme.typography.ui,
		"--ui-font-size": intToPx(theme.typography.uiSize),
		...(theme.typography.uiSmall
			? { "--ui-font-small": theme.typography.uiSmall }
			: {}),
		...(appleGuideBody ? { "--apple-guide-body-font": appleGuideBody } : {}),
		...classicyChromeFontVars(theme.typography),
		...classicyDesktopIconFontVars(
			theme.typography,
			theme.desktop.iconFontSize,
		),
		// --- Package fonts: every entry under `typography.families` as
		// `--package-font-<name>` (and `-size`, `-weight`). None without it.
		...classicyFontFamilyVars(theme.typography.families),
		"--mono-font": theme.typography.mono,
		"--mono-font-size": intToPx(theme.typography.monoSize),
		"--digital-font": theme.typography.digital,
		"--digital-font-size": intToPx(theme.typography.digitalSize),
		"--color-window-border": intToHex(theme.color.window.border),
		"--color-window-border-outset": intToHex(theme.color.window.borderOutset),
		"--color-window-border-inset": intToHex(theme.color.window.borderInset),
		"--color-window-frame": intToHex(theme.color.window.frame),
		"--color-window-title": intToHex(theme.color.window.title),
		"--color-window-document": intToHex(theme.color.window.document),
		"--color-outline": intToHex(theme.color.outline),
		"--color-select": intToHex(theme.color.select),
		"--color-highlight": intToHex(theme.color.highlight),
		// The text on the Highlight Color: black, as the List Manager's hilite
		// mode colors white with the highlight and keeps black text black
		// (8.1's Yellow highlight; the finder fix round's finding 10), a dark
		// one (navy, a dark gray) included; white only on a black highlight,
		// 8.1's Black & White, which inverts (finder-fix2 finding 7).
		"--color-highlight-text": intToHex(
			classicyIsBlackHighlight(theme.color.highlight, theme.color.black)
				? theme.color.white
				: theme.color.black,
		),
		// Themes hold a registered wallpaper by filename; resolved here, at
		// render, through the asset registry (the theme's own package first).
		// No picture is `none`: `url("")` resolves to the page's own URL.
		"--desktop-background-image": classicyDesktopPictureVar(
			resolveClassicyWallpaper(theme.desktop.backgroundImage, theme.package),
		),
		"--desktop-background-color": intToHex(theme.desktop.backgroundColor),
		"--desktop-background-repeat": theme.desktop.backgroundRepeat,
		"--desktop-background-position": theme.desktop.backgroundPosition,
		"--desktop-background-size":
			typeof theme.desktop.backgroundSize === "number"
				? intToPct(theme.desktop.backgroundSize)
				: theme.desktop.backgroundSize,
		// --- Derived metrics: structural relationships, computed from the
		// inputs so a theme that changes an input gets them for free.
		// Push buttons: the standard control height.
		"--button-height": intToPx(m.control.height),
		// A frame is two borders; bevels are 2/3/4 borders deep.
		"--control-frame-width": intToPx(border * 2),
		"--control-bevel-sm": intToPx(border * 2),
		"--control-bevel-md": intToPx(border * 3),
		"--control-bevel-lg": intToPx(border * 4),
		"--button-default-ring": intToPx(border * 3),
		// Height of a one-line control row (placard, list-box row).
		"--control-row-height": intToPx(m.window.controlSize * 1.5),
		// An edit field is a control plus its frame.
		"--edit-field-height": intToPx(m.control.height + border * 2),
		"--progress-height": intToPx(m.window.controlSize),
		"--help-button-width": intToPx(m.control.height),
		"--help-button-height": intToPx(m.control.height + border),
		// Preferred gap when focus rings show: the standard padding.
		"--layout-focus-gap": intToPx(m.window.paddingSize),
		// The named Platinum proportions (`CLASSICY_THEME_DERIVATIONS`):
		// collapsed heights, menu and pop-up sizes, paddings, font steps, the
		// desktop icon grid. Last, so no measurement input can shadow one.
		...classicyThemeDerivations({
			measurements: m,
			typography: theme.typography,
			desktop: theme.desktop,
		}),
	};
};

/**
 * `theme` with a `package` — "platinum" when it names none (themes saved or
 * supplied before Appearance Packages existed). The same object back when it
 * already has one.
 */
export function withDefaultThemePackage(theme: ClassicyTheme): ClassicyTheme {
	if (typeof (theme as Partial<ClassicyTheme>).package === "string") {
		return theme;
	}
	return { ...theme, package: CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID };
}

/** `withDefaultThemePackage` over a list; the same array back when untouched. */
export function withDefaultThemePackageList(
	themes: ClassicyTheme[],
): ClassicyTheme[] {
	let next: ClassicyTheme[] | undefined;
	themes.forEach((theme, i) => {
		if (!theme || typeof theme !== "object") return;
		const filled = withDefaultThemePackage(theme);
		if (filled === theme) return;
		next ??= [...themes];
		next[i] = filled;
	});
	return next ?? themes;
}

// The packages `getAllThemes` last read, and the themes it built from them:
// the registry publishes a new list on every change, so the same list means
// the same themes.
let themesFrom: readonly ClassicyAppearancePackage[] | undefined;
let themes: ClassicyTheme[] = [];

/**
 * The built-in themes of every registered Appearance Package, in registration
 * order: each package's `defaults` (unless a preset has their id) and its
 * `presets`, as the package registered them (Platinum resolves its own
 * wallpapers and completes its own metrics). While no package is registered,
 * the core's own default theme alone (`CLASSICY_CORE_DEFAULT_THEME`: no
 * wallpaper, the core floor's measurements). The same array until the
 * registry changes.
 */
export const getAllThemes = (): ClassicyTheme[] => {
	const packages = listClassicyAppearancePackages();
	if (packages !== themesFrom) {
		themesFrom = packages;
		themes = packages.flatMap(({ defaults, presets = [] }) =>
			presets.some((t) => t.id === defaults.id)
				? presets
				: [defaults, ...presets],
		);
		if (themes.length === 0) themes = [CLASSICY_CORE_DEFAULT_THEME];
	}
	return themes;
};

/**
 * The built-in theme with id `theme` (`getAllThemes`: the first registered
 * package that has one), else the first built-in theme, deep-merged with
 * `overrides` into a copy when given. With no package registered every id
 * names the core default theme.
 */
export const getTheme = (theme: string, overrides?: object) => {
	const all = getAllThemes();
	const namedThemeData = all.find((t) => t.id === theme) || all[0];
	const updatedTheme = overrides
		? mergeDeep(
				structuredClone(namedThemeData) as Record<string, unknown>,
				overrides,
			)
		: namedThemeData;
	return updatedTheme as ClassicyTheme;
};

const mergeDeep = (
	target: Record<string, unknown>,
	...sources: unknown[]
): Record<string, unknown> => {
	if (!sources.length) {
		return target;
	}

	const source = sources.shift();

	const isObject = (item: unknown): item is Record<string, unknown> => {
		return item !== null && typeof item === "object" && !Array.isArray(item);
	};

	if (isObject(source)) {
		for (const key in source) {
			if (isObject(source[key])) {
				if (!target[key]) {
					Object.assign(target, { [key]: {} });
				}
				if (isObject(target[key])) {
					mergeDeep(target[key] as Record<string, unknown>, source[key]);
				}
			} else {
				Object.assign(target, { [key]: source[key] });
			}
		}
	}

	return mergeDeep(target, ...sources);
};
