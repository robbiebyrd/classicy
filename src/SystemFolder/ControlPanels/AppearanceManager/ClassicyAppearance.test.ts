import { afterEach, describe, expect, it, vi } from "vitest";
// getTheme/getAllThemes serve the registered packages' themes: Platinum's.
import "@classicy/appearance-platinum";
import {
	type ClassicyThemeMeasurements,
	getAllThemes,
	getTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	CLASSICY_THEME_DERIVATIONS,
	CLASSICY_THEME_DERIVED_VARS,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeDerivations";
import {
	CLASSICY_DEFAULT_THEME_METRICS,
	CLASSICY_THEME_NON_MEASUREMENT_VARS,
	classicyMeasurementVarName,
	classicyMeasurementVars,
	isReservedClassicyThemeVar,
	withDefaultThemeMetrics,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetrics";
import {
	type ClassicyLogEntry,
	registerClassicyLogSink,
	unregisterClassicyLogSink,
} from "@/SystemFolder/SystemResources/Log/ClassicyLog";
// A Part B parity guard: getThemeVars for every built-in theme, captured at
// c2da6d1c7 with the code from before the measurements walker replaced the
// explicit input emissions (`leaves getThemeVars unchanged …` below), plus
// the 35 named derivations (`CLASSICY_THEME_DERIVATIONS`) appended to each
// theme when they were added, Platinum's 95 knob variables (H 2.1) after
// them, H 5.1's hyperCard.itemPaddingY among them, and H 3.1's two
// focus-ring derivations (H-R5) appended at the end; at integration H-R19
// replaced that knob with the --layout-item-gap-half derivation, appended
// last, and the unread picker.wheelInset knob was dropped; at H 4.1's
// integration menuFrame.shadowOffset became shadowGap (H-R24), the scrollbar
// grip knobs were renamed thumbGrip* (H-R20) and balloonHelp.tailWidth was
// dropped (H-R22); H 6.1 added the progressBar.stripeWidth and
// stripMenu.overlap knobs in the knob region and four derivations
// (--control-corner-radius, --window-shadow-offset, --window-frame-inset-whole,
// and --progress-bar-stripe-period, 20px, which replaced the 40px stripePeriod
// knob, H-R27b) at the end, and dropped crashScreen.artWidth (H-R27a); H
// 6.2a appended 62 derivations for the named multipliers (H-R25: none of
// them a knob) and H-R28b --window-title-cap-offset, and H 6.2b appended 14
// more for the multipliers in H 6.1's files; H-R29b added
// dialog.alertLabelOffset and dialog.fileInputHiddenSize, 1px each, in the
// knob region, and the latter moved to the new formControl family as
// formControl.fileInputHiddenSize, --form-control-file-input-hidden-size, in
// the same place; plan 0018-dbd §1.4 added the dither vocabulary's switch,
// dither.tileSize (--dither-tile-size, 0px), after the knob region; story
// 0194-5bs added Platinum's slider family's seven knobs (--slider-pixel to
// --slider-tick-height) before it; plan 0018-dbd Batch F-b added Platinum's
// gray ramp, its first package color family, as the 14
// --package-color-gray-ramp-step* variables after --color-theme-07; story
// 0225-ci7 added menu.markPixel (--menu-mark-pixel, 1px), the grid of
// Platinum's menu marks, after --menu-pop-up-max-height, and checkbox.pixel
// (--checkbox-pixel, 1px), the grid of its checkbox's marks; story 0228-e9l
// added the selectionMarquee family's two knobs (--selection-marquee-width,
// --selection-marquee-tile-size, 2px each) after --dither-tile-size; story
// 0230-n6c added the zoomRects family's eight knobs (--zoom-rects-enabled
// to --zoom-rects-tile-size) after those; integration review G round 6
// added the menuBar family's six (--menu-bar-end-inset to
// --menu-bar-clock-end, the Application menu title's geometry, Mac OS 8.5's)
// after --application-switcher-named-button-width; the 8.5 audit's F12
// added --progress-bar-pixel (the bar's art grid) and
// --progress-bar-startup-width and --progress-bar-startup-height (the
// startup bar's 160 x 12 frame) after --progress-bar-stripe-width; the
// window-core track added the dragOutline and growOutline families' four
// (--drag-outline-width to --grow-outline-tile-size) after
// --menu-bar-clock-end and made --window-zoom-margin three frame lines
// (every other key and value unchanged each time); the window-chrome pass
// (Mac OS 8.1's windows) changed two values in every theme and no key: the
// floating window's dot grid, --utility-title-bar-texture-width, from 4px to
// 3px (HIGOS8 Figure 5-4), and --window-modal-contents-chrome-height from
// 30px to 24.5px (a modal window's title bar is the document bar, twenty
// rows); the window chrome's second fix round, in every theme, replaced
// --menu-bar-band-height with --menu-bar-band-borders (8px), added the bar
// titles' four knobs (--menu-bar-title-gap 13px, --menu-bar-title-inset 9px,
// --menu-bar-apple-title-start 5px, --menu-bar-apple-title-end 1px), the
// derivation --chrome-text-small-font-size (10px) beside
// --chrome-text-font-size (12px, now a derivation), and the small chrome
// face, --ui-font-chrome-small and its -smoothing; the feature-review
// integration's shell items added appleGuide's four topic-window knobs
// (--apple-guide-window-width, -height, -left, -bottom: 349, 164, 6, 21px)
// before --apple-guide-header-height; the shell track's Mac OS 8.5 round
// added sixteen menu knobs (--menu-first-title-left to --menu-divider-top)
// after --menu-mark-pixel, then the navDialog family's 39 knobs and
// fileDialog's four before --menu-pop-up-max-height; the finder fix round
// added dialog.openWithWidth (--dialog-open-with-width, 437px) after
// --dialog-file-dialog-min-height and the derived --color-highlight-text
// after --color-highlight, and gave Platinum's presets their accent's
// highlight (theme-02) as --color-highlight; finder round 3 added
// dialog.openWithAlertWidth (--dialog-open-with-alert-width, 380px) after
// --dialog-open-with-width; finder round 4 added nine fileBrowserList knobs
// (--file-browser-list-disclosure-inset to --file-browser-list-date-fit-padding)
// after --file-browser-list-row-padding and the appleMenuOptions family's two
// (--apple-menu-options-count-field-width, --apple-menu-options-row-pitch)
// after them (every other key and value unchanged each time); the window
// chrome's third round (the owner's ruling of 2026-11-25: Platinum at Mac OS
// 8.x's metrics) made --ui-font-size 12px in every theme, and with it every
// derivation of the UI size (--chrome-text-font-size stays 12px, now the UI
// size itself), set --menu-bar-title-inset, --menu-bar-apple-title-start and
// -end to 8.5's 6, 6 and 6px (the apple centered in a small icon's 16-pixel
// cell), dropped --menu-title-padding, and added
// --control-panel-date-time-width (364px) and --ui-text-small-font-size
// (10px, so --ui-font-size-small is 10px); chrome round 4 made that knob
// uiText.smallFontNumerator and smallFontDenominator (5 and 6, so
// --ui-font-size-small follows the UI size, 10px at 12) and added
// --control-panel-date-time-clock-indent (32px); chrome round 5 added
// --ui-font-line-height (16px); the final review's submenu placement added
// --menu-submenu-overlap (5px) after --menu-divider-top; 4.0 removed the
// deprecated --checkbox-x-mark-font-size and --checkbox-x-mark-line-height;
// the small scroll bars added --scrollbar-small-size (11px),
// --scrollbar-small-thumb-grip-width (5px) and
// --scrollbar-small-thumb-grip-height (6px) after
// --scrollbar-thumb-grip-height (every other key and value unchanged).
// Regenerate it only for an intended change to the emitted variables, by
// running getThemeVars over getAllThemes() in a throwaway vitest file:
//   writeFileSync("src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.themeVars.baseline.json",
//     `${JSON.stringify(Object.fromEntries(getAllThemes().map((t) => [t.id, getThemeVars(t)])), null, "\t")}\n`)
// then `pnpm exec vitest run <that file>` and delete it; never regenerate to
// make an unintended difference pass.
import themeVarsBaseline from "./ClassicyAppearance.themeVars.baseline.json";

// Platinum's knob leaves beside the core five (H 2.1: 94 planned keys plus
// H-B1's pager.fontSize; H 5.1's hyperCard.itemPaddingY came and went,
// replaced by the --layout-item-gap-half derivation under H-R19; the unread
// picker.wheelInset was dropped; balloonHelp.tailWidth was dropped under
// H-R22; H 6.1 added progressBar.stripeWidth and stripMenu.overlap, made
// progressBar.stripePeriod a derivation and dropped the unreachable
// crashScreen.artWidth, H-R27; H 6.2a's component knobs became derivations
// under H-R25; the final review's H-R29b gave the alert label nudge and the
// file input's hidden size dialog knobs of their own, off the border metric;
// the hidden size then moved to the formControl family, for form-control
// parts outside dialogs, which made 21 families with the same 95 keys; plan
// 0018-dbd §1.4's dither.tileSize, the dither vocabulary's switch, made 22
// families and 96 keys; story 0194-5bs's slider family, Platinum's slider
// drawn from HIGOS8 Figure 2-17, made 23 families and 103 keys; the list
// view's HIGOS8 Figure 2-24 icon size and row padding, the optional
// fileBrowserList family, made 24 families and 105 keys; story 0225-ci7's
// menu.markPixel, the grid of Charcoal's menu marks, made 106, and its
// checkbox.pixel, the grid of the checkbox's Figure 2-8 art, made 25
// families and 107 keys; story 0228-e9l's selection rectangle, the
// selectionMarquee family's pen and checker, made 26 families and 109 keys;
// story 0230-n6c's zoom rectangles, the zoomRects family's six path and
// pace knobs and its pen and checker, made 27 families and 117 keys; the
// Application Switcher palette's named buttons' least width, Mac OS 8.5's
// 150, made 28 families and 118 keys, integration review G round 3, F5;
// the Application menu title's geometry, Mac OS 8.5's, the menuBar family's
// six knobs, made 29 families and 124 keys, integration review G round 6;
// Platinum's determinate progress bar's art grid and the startup bar's
// frame, Mac OS 8.5's 160 x 12, three progressBar knobs, made 127, the 8.5
// audit's F12; the window-core track's round 3, the dragOutline and
// growOutline families' pens and checkers, made 31 families and 131 keys;
// the window-chrome track's second round, the bar titles' four menuBar
// knobs and menuBar.bandBorders, the band as border widths, made 136; the
// shell track's Apple Guide window and interior, fourteen appleGuide keys,
// its Mac OS 8.5 round's sixteen menu keys, and its Navigation Services
// dialog's navDialog family's 39 places and fileDialog's four sizes, made
// 33 families and 209 keys; the finder track's dialog.openWithWidth and
// openWithAlertWidth, Mac OS Easy Open's boxes, nine more optional
// fileBrowserList knobs, the list columns and name cell, and the optional
// appleMenuOptions family's two, made 34 families and 222 keys; the third
// chrome round dropped menu.titlePadding and added controlPanel.dateTimeWidth
// and the uiText family's smallFontSize: 35 families and 223 keys; round 4
// made that knob smallFontNumerator and smallFontDenominator, and added
// controlPanel.dateTimeClockIndent: 225 keys; round 4's finding 2 added
// controlPanel.controlStripWidth and the findFile (2) and easyOpen (14)
// families: 37 families and 242 keys; the final review's submenu placement
// added menu.submenuOverlap, Mac OS 8.5's 5: 243 keys; theme format 4's
// Mac OS 8.5 desktop added desktopIconGrid (3) and iconLabel (3), and
// fileBrowserList's smallIconSize 12 and largeIconSize 32, the list view's
// sizes when they were scaled from a 48 px icon: 39 families and 251 keys;
// the small scroll bars' scrollbar.smallSize, smallThumbGripWidth and
// smallThumbGripHeight, Mac OS 8.5's 11 px bar: 254 keys).
const PLATINUM_KNOB_COUNT = 254;

describe("getAllThemes", () => {
	it("returns an array", () => {
		expect(Array.isArray(getAllThemes())).toBe(true);
	});

	it("returns a non-empty array", () => {
		expect(getAllThemes().length).toBeGreaterThan(0);
	});

	it("each theme has required top-level fields", () => {
		const themes = getAllThemes();
		for (const theme of themes) {
			expect(theme).toHaveProperty("id");
			expect(theme).toHaveProperty("name");
			expect(theme).toHaveProperty("color");
			expect(theme).toHaveProperty("typography");
			expect(theme).toHaveProperty("measurements");
			expect(theme).toHaveProperty("desktop");
			expect(theme).toHaveProperty("sound");
		}
	});
});

describe("getTheme", () => {
	it("returns the matching theme for a known id", () => {
		const theme = getTheme("azul");
		expect(theme.id).toBe("azul");
		expect(theme.name).toBe("Azul");
	});

	it("returns the first theme as fallback for an unknown id", () => {
		const fallback = getTheme("this-theme-does-not-exist");
		const first = getAllThemes()[0];
		expect(fallback.id).toBe(first.id);
	});

	it("merges overrides into the returned theme", () => {
		const overrides = { typography: { ui: "Comic Sans" } };
		const theme = getTheme("default", overrides);
		expect(theme.typography.ui).toBe("Comic Sans");
	});

	it("deep-merges overrides without losing sibling properties", () => {
		const overrides = { typography: { ui: "Comic Sans" } };
		const theme = getTheme("default", overrides);
		// bodySize should still be present from the original
		expect(theme.typography.bodySize).toBeGreaterThan(0);
	});

	it("overrides do not mutate the original theme data", () => {
		const overrides = { typography: { ui: "Mutated Font" } };
		getTheme("default", overrides);
		// Calling again without overrides should return the original ui font
		const clean = getTheme("default");
		expect(clean.typography.ui).not.toBe("Mutated Font");
	});
});

describe("getThemeVars", () => {
	it("returns an object with --color-* keys", () => {
		const theme = getTheme("default");
		const vars = getThemeVars(theme);
		const colorKeys = Object.keys(vars).filter((k) => k.startsWith("--color-"));
		expect(colorKeys.length).toBeGreaterThan(0);
	});

	it("returns an object with --*-font keys", () => {
		const theme = getTheme("default");
		const vars = getThemeVars(theme);
		const fontKeys = Object.keys(vars).filter((k) => k.endsWith("-font"));
		expect(fontKeys.length).toBeGreaterThan(0);
	});

	it("all values are strings", () => {
		const theme = getTheme("default");
		const vars = getThemeVars(theme);
		for (const value of Object.values(vars)) {
			expect(typeof value).toBe("string");
		}
	});

	it("has at least 30 keys", () => {
		const theme = getTheme("default");
		const vars = getThemeVars(theme);
		expect(Object.keys(vars).length).toBeGreaterThanOrEqual(30);
	});

	it("contains the specific key --color-black", () => {
		const theme = getTheme("default");
		const vars = getThemeVars(theme);
		expect(vars).toHaveProperty("--color-black");
	});

	it("contains the specific key --ui-font", () => {
		const theme = getTheme("default");
		const vars = getThemeVars(theme);
		expect(vars).toHaveProperty("--ui-font");
	});

	it("contains the specific key --window-border-size", () => {
		const theme = getTheme("default");
		const vars = getThemeVars(theme);
		expect(vars).toHaveProperty("--window-border-size");
	});

	it("contains the specific key --desktop-icon-size", () => {
		const theme = getTheme("default");
		const vars = getThemeVars(theme);
		expect(vars).toHaveProperty("--desktop-icon-size");
	});

	it("emits every metric input and derivation for the default theme", () => {
		const vars = getThemeVars(getTheme("default")) as Record<string, string>;
		// Inputs, 1:1 with measurements.<family>.<key>.
		expect(vars["--window-title-bar-height"]).toBe("19px");
		expect(vars["--window-utility-title-bar-height"]).toBe("10px");
		expect(vars["--control-height"]).toBe("20px");
		expect(vars["--control-label-gap"]).toBe("5px");
		expect(vars["--control-static-text-height"]).toBe("16px");
		expect(vars["--button-height"]).toBe("20px");
		expect(vars["--button-min-width"]).toBe("58px");
		expect(vars["--button-text-padding"]).toBe("8px");
		expect(vars["--button-gap"]).toBe("12px");
		expect(vars["--group-box-margin-side"]).toBe("10px");
		expect(vars["--group-box-margin-top"]).toBe("12px");
		expect(vars["--group-box-margin-bottom"]).toBe("10px");
		expect(vars["--group-box-title-pad"]).toBe("3px");
		expect(vars["--group-box-gap"]).toBe("12px");
		expect(vars["--layout-item-gap"]).toBe("4px");
		expect(vars["--layout-group-gap"]).toBe("16px");
		expect(vars["--layout-dialog-edge"]).toBe("12px");
		// Derived from the inputs.
		expect(vars["--control-frame-width"]).toBe("2px");
		expect(vars["--control-bevel-sm"]).toBe("2px");
		expect(vars["--control-bevel-md"]).toBe("3px");
		expect(vars["--control-bevel-lg"]).toBe("4px");
		expect(vars["--button-default-ring"]).toBe("3px");
		expect(vars["--control-row-height"]).toBe("18px");
		expect(vars["--edit-field-height"]).toBe("22px");
		expect(vars["--progress-height"]).toBe("12px");
		expect(vars["--help-button-width"]).toBe("20px");
		expect(vars["--help-button-height"]).toBe("21px");
		expect(vars["--layout-focus-gap"]).toBe("6px");
	});

	it("emits every Platinum knob family", () => {
		const vars = getThemeVars(getTheme("default")) as Record<string, string>;
		expect(vars["--control-strip-cell-height"]).toBe("22px");
		expect(vars["--menu-frame-shadow-gap"]).toBe("0px");
		expect(vars["--menu-frame-shadow-offset"]).toBeUndefined();
		expect(vars["--pager-arrow-width"]).toBe("42px");
		expect(vars["--balloon-help-tail-offset"]).toBe("12px");
		expect(vars["--balloon-help-tail-width"]).toBeUndefined();
		expect(vars["--pop-up-slider-height"]).toBe("73px");
		expect(vars["--scrollbar-thumb-grip-width"]).toBe("7px");
		expect(vars["--scrollbar-thumb-grip-height"]).toBe("8px");
		expect(vars["--scrollbar-arrow-glyph-width"]).toBeUndefined();
		expect(vars["--hyper-card-handle-size"]).toBe("6px");
		expect(vars["--dialog-alert-min-width"]).toBe("280px");
		expect(vars["--form-control-file-input-hidden-size"]).toBe("1px");
		expect(vars["--dialog-file-input-hidden-size"]).toBeUndefined();
		// H-B1 and H-R11.
		expect(vars["--pager-font-size"]).toBe("12px");
		// The floating window's dots lie on a 3 x 3 grid (HIGOS8 Figure 5-4).
		expect(vars["--utility-title-bar-texture-width"]).toBe("3px");
		expect(vars["--utility-title-bar-texture-height"]).toBe("3px");
	});

	it("emits knobs for a theme persisted without them", () => {
		const theme = getTheme("default");
		const { controlStrip: _dropped, ...measurements } = theme.measurements;
		const vars = getThemeVars({
			...theme,
			measurements: measurements as ClassicyThemeMeasurements,
		}) as Record<string, string>;
		expect(vars["--control-strip-cell-height"]).toBe("22px");
		expect(vars["--control-strip-module-arrow-top"]).toBe("7px");
	});

	it("emits knobs and core inputs for a theme persisted with only part of a family", () => {
		const theme = getTheme("default");
		const vars = getThemeVars({
			...theme,
			measurements: {
				window: theme.measurements.window,
				pager: { cellHeight: 40 },
			} as unknown as ClassicyThemeMeasurements,
		}) as Record<string, string>;
		expect(vars["--pager-cell-height"]).toBe("40px");
		expect(vars["--pager-arrow-width"]).toBe("42px");
		expect(vars["--layout-item-gap"]).toBe("4px");
		expect(
			Object.values(vars).some((v) => /undefined|NaN/.test(String(v))),
		).toBe(false);
	});

	it("emits every named derivation for the default theme", () => {
		const vars = getThemeVars(getTheme("default")) as Record<string, string>;
		const expected: Record<string, string> = {
			"--window-collapsed-height": "15px",
			"--window-utility-collapsed-height": "6px",
			"--window-frame-inset": "4.8px",
			"--window-zoom-margin": "3px",
			"--window-resize-inset": "5px",
			"--window-header-font-size": "10.379999999999999px",
			"--window-title-stripe-height": "15px",
			"--menu-bar-height": "20px",
			"--menu-min-width": "180px",
			"--menu-item-icon-size": "15px",
			"--menu-item-icon-gap": "6px",
			"--popup-height": "25.5px",
			"--popup-mini-size": "15.75px",
			"--popup-arrow-width": "21px",
			"--control-glyph-size": "15px",
			"--control-square-size": "24px",
			"--button-square-width": "48px",
			"--control-padding": "3px",
			"--control-padding-tight": "1.5px",
			"--control-padding-narrow": "2px",
			"--control-padding-loose": "4px",
			"--control-padding-wide": "9px",
			"--ui-font-size-small": "10px",
			"--ui-font-size-caption": "9px",
			"--ui-font-size-compact": "10px",
			"--ui-font-size-mini": "8px",
			"--ui-font-size-large": "18px",
			"--tab-height": "19.2px",
			"--tab-min-width": "48px",
			"--tab-min-width-large": "108px",
			"--slider-thumb-width": "24px",
			"--slider-thumb-height": "21px",
			"--desktop-icon-padding": "8px",
			"--desktop-icon-cell": "64px",
			"--desktop-icon-label-pad": "2.5px",
			"--focus-ring-width": "1px",
			"--focus-ring-inset": "3px",
			"--layout-item-gap-half": "2px",
			"--control-corner-radius": "2px",
			"--window-shadow-offset": "2px",
			"--window-frame-inset-whole": "4px",
			"--progress-bar-stripe-period": "20px",
			// H 6.2a: the multipliers named (H-R6).
			"--window-max-height-reserve": "54px",
			"--window-contents-chrome-height": "21px",
			"--window-contents-header-chrome-height": "42px",
			"--window-modal-contents-chrome-height": "24.5px",
			"--window-utility-contents-chrome-height": "12px",
			"--window-placard-end-reserve": "42px",
			"--window-modal-title-reserve": "60px",
			"--window-menu-bar-height": "21px",
			"--ui-font-size-xlarge": "24px",
			"--control-label-spacing": "6px",
			"--radio-mark-width": "4px",
			"--radio-mixed-mark-top": "4.8px",
			"--radio-mixed-mark-height": "3px",
			"--radio-mixed-mark-border": "1.5px",
			"--balloon-help-font-size": `${12 * 0.85}px`,
			"--quick-time-time-font-size": `${12 * 0.85}px`,
			"--quick-time-control-icon-size": "10.5px",
			"--quick-time-volume-track-inset": "4.5px",
			"--finder-about-font-size": `${12 * 0.8571}px`,
			"--finder-about-title-font-size": `${12 * 1.8571}px`,
			"--finder-about-heading-font-size": `${12 * 1.0714}px`,
			"--finder-about-copyright-font-size": `${12 * 0.7857}px`,
			"--menu-item-padding-inline": "7.5px",
			"--slider-thumb-corner-radius": "1.5px",
			"--tab-scroll-arrow-size": "4px",
			"--tab-scroll-arrow-size-large": "5.333px",
			"--tab-min-width-medium": "84px",
			"--tab-height-large": "36px",
			"--tab-large-padding-top": "4.5px",
			// H-R25: the former component knobs, as derivations.
			"--assistant-header-gap": "6px",
			"--assistant-accessory-icon-medium": "21px",
			"--assistant-accessory-icon-large": "30px",
			"--button-toolbar-square-button-width": "36px",
			"--desktop-icon-label-gap": "5px",
			"--disclosure-triangle-offset": "6px",
			"--file-browser-list-icon-spacing": "2px",
			"--menu-sub-menu-offset-block": "24px",
			"--menu-sub-menu-offset-inline": "12px",
			"--picker-swatch-size": "30px",
			"--picker-layout-gap": "12px",
			"--quick-time-undocked-video-inset": "4px",
			"--quick-time-controls-end-reserve": "24px",
			"--quick-time-volume-bar-length": "60px",
			"--quick-time-volume-bar-offset": "21px",
			"--quick-time-thumb-rise": "6px",
			"--quick-time-thumb-shift-inline": "3px",
			"--quick-time-volume-track-top": "3px",
			"--quick-time-progress-track-top": "3px",
			"--quick-time-progress-track-height": "9px",
			"--radio-offset-top": "6px",
			"--tab-gap": "12px",
			"--tab-padding-inline": "18px",
			"--tab-scroll-button-min-width": "36px",
			"--tab-small-row-indent": "6px",
			"--tab-small-padding-inline": "12px",
			"--tab-small-icon-size": "9px",
			"--tab-large-padding-inline": "24px",
			"--text-editor-auto-min-height": "36px",
			"--time-picker-period-min-width": "48px",
			// H-R28b: the title-bar cap offset, its own role.
			"--window-title-cap-offset": "3px",
			// H 6.2b: the multipliers in H 6.1's files.
			"--window-utility-control-box-size": "6px",
			"--appearance-manager-swatch-label-gap": "2px",
			"--drive-setup-list-min-height": "96px",
			"--startup-screen-panel-gap": "18px",
			"--startup-screen-panel-padding-block": "36px",
			"--startup-screen-panel-padding-inline": "48px",
			"--startup-screen-extensions-inset": "12px",
			"--control-group-legend-overhang": "6.3px",
			"--keyboard-equivalent-display-inset": "32px",
			"--slider-vertical-min-height": "96px",
			"--slider-tick-length": "4.5px",
			"--slider-tick-labels-height": "14.4px",
			"--table-sort-arrow-height": "6px",
			"--window-frame-body-padding": "12px",
			"--window-title-bar-rows": "20px",
			"--window-control-box-glyph-inset": "5px",
			"--window-utility-control-box-glyph-inset": "3px",
			"--window-utility-dot-cell": "3px",
			"--ui-font-line-height": "16px",
		};
		for (const [k, v] of Object.entries(expected)) expect(vars[k], k).toBe(v);
		expect(Object.keys(expected)).toHaveLength(121);
	});

	it("derives from the inputs, not constants", () => {
		const theme = withDefaultThemeMetrics({
			...getTheme("default"),
			measurements: {
				...getTheme("default").measurements,
				window: {
					...getTheme("default").measurements.window,
					controlSize: 16,
					paddingSize: 8,
				},
			},
			typography: { ...getTheme("default").typography, uiSize: 12 },
			desktop: { ...getTheme("default").desktop, iconSize: 32 },
		});
		const vars = getThemeVars(theme) as Record<string, string>;
		expect(vars["--window-collapsed-height"]).toBe("20px");
		// Platinum's band is the control size and eight border widths
		// (`menuBar.bandBorders`): 24 at Control Size 16, 20 at 12, so it
		// follows the Metrics tab (H-R25); a theme without the knob derives
		// it from the control size alone.
		expect(vars["--menu-bar-height"]).toBe("24px");
		const { menuBar: _band, ...noBand } = theme.measurements;
		const band = CLASSICY_THEME_DERIVATIONS.find(
			(d) => d.cssVar === "--menu-bar-height",
		);
		expect(
			band?.compute({
				measurements: noBand as typeof theme.measurements,
				typography: theme.typography,
				desktop: theme.desktop,
			}),
		).toBe(40);
		expect(vars["--popup-height"]).toBe("34px");
		expect(vars["--window-frame-inset"]).toBe("6.4px");
		// Three frame lines, whatever the padding (Inside Macintosh's
		// three-pixel border; round 3 of the window-core track).
		expect(vars["--window-zoom-margin"]).toBe("3px");
		expect(vars["--window-resize-inset"]).toBe("7px");
		// Platinum's small text is Geneva 10, round(uiSize × 5/6) by its knobs
		// `uiText.smallFontNumerator`/`smallFontDenominator` (without them it is the UI size × 0.8,
		// unrounded, as the calc() the readers replaced:
		// ClassicyThemeDerivations.metricScaling.test.ts).
		expect(vars["--ui-font-size-small"]).toBe("10px");
		expect(vars["--ui-font-size-compact"]).toBe("10px");
		expect(vars["--desktop-icon-cell"]).toBe("64px");
		expect(vars["--desktop-icon-padding"]).toBe("8px");
	});

	it("keeps the pre-existing derivations unchanged", () => {
		const vars = getThemeVars(getTheme("default")) as Record<string, string>;
		expect(vars["--control-row-height"]).toBe("18px");
		expect(vars["--edit-field-height"]).toBe("22px");
	});

	it("derives from borderSize", () => {
		const theme = withDefaultThemeMetrics({
			...getTheme("default"),
			measurements: {
				...CLASSICY_DEFAULT_THEME_METRICS,
				window: { ...CLASSICY_DEFAULT_THEME_METRICS.window, borderSize: 2 },
			},
		});
		const vars = getThemeVars(theme) as Record<string, string>;
		expect(vars["--control-frame-width"]).toBe("4px");
		expect(vars["--control-bevel-lg"]).toBe("8px");
		expect(vars["--button-default-ring"]).toBe("6px");
		expect(vars["--edit-field-height"]).toBe("24px");
		expect(vars["--help-button-height"]).toBe("22px");
	});

	// H-R5: the focus ring's width and inset (H 3.1), the control corner
	// radius and the window shadow offset (H 6.1), named derivations of the
	// border.
	it("emits the focus ring, corner radius and window shadow derivations", () => {
		const vars = getThemeVars(getTheme("default")) as Record<string, string>;
		expect(vars["--focus-ring-width"]).toBe("1px");
		expect(vars["--focus-ring-inset"]).toBe("3px");
		expect(vars["--control-corner-radius"]).toBe("2px");
		expect(vars["--window-shadow-offset"]).toBe("2px");
		const thick = getThemeVars(
			withDefaultThemeMetrics({
				...getTheme("default"),
				measurements: {
					...CLASSICY_DEFAULT_THEME_METRICS,
					window: { ...CLASSICY_DEFAULT_THEME_METRICS.window, borderSize: 2 },
				},
			}),
		) as Record<string, string>;
		expect(thick["--focus-ring-width"]).toBe("2px");
		expect(thick["--focus-ring-inset"]).toBe("6px");
		expect(thick["--control-corner-radius"]).toBe("4px");
		expect(thick["--window-shadow-offset"]).toBe("4px");
	});

	// H-R27b: the stripes' period is two bands, derived from the one knob, so
	// the band width and the period can never disagree.
	it("derives the progress bar's stripe period from its stripe width", () => {
		const vars = getThemeVars(getTheme("default")) as Record<string, string>;
		expect(vars["--progress-bar-stripe-width"]).toBe("10px");
		expect(vars["--progress-bar-stripe-period"]).toBe("20px");
		const base = getTheme("default");
		const wide = getThemeVars({
			...base,
			measurements: { ...base.measurements, progressBar: { stripeWidth: 7 } },
		}) as Record<string, string>;
		expect(wide["--progress-bar-stripe-period"]).toBe("14px");
	});

	// H 6.1: Part E's window frame insets its title bar by the frame inset
	// rounded down to a whole pixel; the rounding is the derivation's, so the
	// stylesheet carries no 1px rounding step.
	it("emits the window frame inset rounded down to a whole pixel", () => {
		const vars = getThemeVars(getTheme("default")) as Record<string, string>;
		expect(vars["--window-frame-inset"]).toBe("4.8px");
		expect(vars["--window-frame-inset-whole"]).toBe("4px");
		const padded = (paddingSize: number) =>
			(
				getThemeVars(
					withDefaultThemeMetrics({
						...getTheme("default"),
						measurements: {
							...CLASSICY_DEFAULT_THEME_METRICS,
							window: { ...CLASSICY_DEFAULT_THEME_METRICS.window, paddingSize },
						},
					}),
				) as Record<string, string>
			)["--window-frame-inset-whole"];
		expect(padded(8)).toBe("6px"); // 6.4
		expect(padded(5)).toBe("4px"); // exactly 4
		expect(padded(10)).toBe("8px"); // exactly 8
	});

	// H-R19: half the item gap is one role with one name, read by HyperCard's
	// compact rows (and Drive Setup's list in H 6.1), not a family knob.
	it("emits half the item gap as --layout-item-gap-half", () => {
		for (const theme of getAllThemes()) {
			const vars = getThemeVars(theme) as Record<string, string>;
			expect(vars["--layout-item-gap-half"], theme.id).toBe("2px");
		}
		const wide = getThemeVars(
			withDefaultThemeMetrics({
				...getTheme("default"),
				measurements: {
					...CLASSICY_DEFAULT_THEME_METRICS,
					layout: { ...CLASSICY_DEFAULT_THEME_METRICS.layout, itemGap: 7 },
				},
			}),
		) as Record<string, string>;
		expect(wide["--layout-item-gap-half"]).toBe("3.5px");
		expect(
			Object.keys(getThemeVars(getTheme("default"))).filter(
				(k) =>
					k === "--hyper-card-item-padding-y" || k === "--picker-wheel-inset",
			),
		).toEqual([]);
	});

	// Owner decision D12 (docs/theming-audit.md §7): the --hig-* names are gone
	// outright — no deprecated aliases, nothing emitted under the old names.
	it("emits no --hig-* name at all", () => {
		for (const theme of getAllThemes()) {
			const higKeys = Object.keys(getThemeVars(theme)).filter((k) =>
				k.startsWith("--hig-"),
			);
			expect(higKeys, theme.id).toEqual([]);
		}
	});
});

describe("classicyMeasurementVars", () => {
	it("emits a package measurement family as kebab-case px variables", () => {
		const theme = getTheme("default");
		const measurements = {
			...theme.measurements,
			controlStrip: { cellHeight: 22, moduleWidth: 30 },
		};
		const vars = classicyMeasurementVars(measurements);
		expect(vars["--control-strip-cell-height"]).toBe("22px");
		expect(vars["--control-strip-module-width"]).toBe("30px");
		const themeVars = getThemeVars({ ...theme, measurements }) as Record<
			string,
			string
		>;
		expect(themeVars["--control-strip-cell-height"]).toBe("22px");
		expect(themeVars["--control-strip-module-width"]).toBe("30px");
	});

	it("the walker reproduces every input variable byte-identically", () => {
		// The 20 inputs getThemeVars emitted one by one before the walker:
		// window 6, control 3, button 3, groupBox 5, layout 3. They come
		// first; Platinum's knob variables (22 families, H 2.1) follow.
		const vars = classicyMeasurementVars(getTheme("default").measurements);
		expect(Object.keys(vars)).toHaveLength(20 + PLATINUM_KNOB_COUNT);
		expect(Object.fromEntries(Object.entries(vars).slice(0, 20))).toEqual({
			"--window-border-size": "1px",
			"--window-control-size": "12px",
			"--window-padding-size": "6px",
			"--window-scrollbar-size": "17px",
			"--window-title-bar-height": "19px",
			"--window-utility-title-bar-height": "10px",
			"--control-height": "20px",
			"--control-label-gap": "5px",
			"--control-static-text-height": "16px",
			"--button-min-width": "58px",
			"--button-text-padding": "8px",
			"--button-gap": "12px",
			"--group-box-margin-side": "10px",
			"--group-box-margin-top": "12px",
			"--group-box-margin-bottom": "10px",
			"--group-box-title-pad": "3px",
			"--group-box-gap": "12px",
			"--layout-item-gap": "4px",
			"--layout-group-gap": "16px",
			"--layout-dialog-edge": "12px",
		});
	});

	it("ignores non-numeric leaves", () => {
		const vars = classicyMeasurementVars({
			...getTheme("default").measurements,
			controlStrip: { cellHeight: "22", moduleWidth: 30 },
		} as unknown as ClassicyThemeMeasurements);
		expect(vars).not.toHaveProperty("--control-strip-cell-height");
		expect(vars["--control-strip-module-width"]).toBe("30px");
	});

	it("ignores families and keys that are not camelCase names", () => {
		// Over the core five, so the count is the 20 core inputs plus the one
		// valid leaf (Platinum's own families would add PLATINUM_KNOB_COUNT).
		const vars = classicyMeasurementVars({
			...CLASSICY_DEFAULT_THEME_METRICS,
			"x:0;color:red": { cellHeight: 1 },
			ControlStrip: { cellHeight: 4 },
			controlStrip: { "a;b": 2, "": 3, CellHeight: 5, cellHeight: 22 },
		} as unknown as ClassicyThemeMeasurements);
		expect(
			Object.keys(vars).filter((name) => !/^--[a-z][a-z0-9-]*$/.test(name)),
		).toEqual([]);
		expect(vars["--control-strip-cell-height"]).toBe("22px");
		expect(Object.keys(vars)).toHaveLength(21);
	});

	it("a package family cannot override a variable getThemeVars sets itself", () => {
		const theme = getTheme("default");
		const vars = getThemeVars({
			...theme,
			measurements: {
				...theme.measurements,
				color: { black: 7 },
				help: { buttonWidth: 99 },
			},
		}) as Record<string, string>;
		expect(vars["--color-black"]).toBe("#000000");
		expect(vars["--help-button-width"]).toBe("20px");
	});

	it("leaves getThemeVars unchanged for every built-in theme", () => {
		const themes = getAllThemes();
		expect(themes.map((t) => t.id)).toEqual(Object.keys(themeVarsBaseline));
		for (const theme of themes) {
			expect(getThemeVars(theme), theme.id).toEqual(
				(themeVarsBaseline as Record<string, unknown>)[theme.id],
			);
		}
	});
});

describe("classicyMeasurementVars — name collisions", () => {
	const SINK_ID = "measurement-collision-test";
	const warnings = (): ClassicyLogEntry[] => {
		const entries: ClassicyLogEntry[] = [];
		registerClassicyLogSink({
			id: SINK_ID,
			onLog: (entry) => {
				if (entry.level === "warn") entries.push(entry);
			},
		});
		return entries;
	};

	afterEach(() => {
		unregisterClassicyLogSink(SINK_ID);
		vi.restoreAllMocks();
	});

	it("a core input always wins over a package family with the same variable name", () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		const entries = warnings();
		const theme = getTheme("default");
		const measurements = {
			...theme.measurements,
			windowTitle: { barHeight: 40 },
		};
		expect(
			classicyMeasurementVars(measurements)["--window-title-bar-height"],
		).toBe("19px");
		expect(
			(getThemeVars({ ...theme, measurements }) as Record<string, string>)[
				"--window-title-bar-height"
			],
		).toBe("19px");
		expect(entries).toHaveLength(1);
		expect(entries[0].subsystem).toBe("ClassicyAppearance");
		expect(entries[0].message).toContain("windowTitle.barHeight");
		expect(entries[0].message).toContain("window.titleBarHeight");
	});

	it("the first of two colliding package families wins, warning once", () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		const entries = warnings();
		// The core five only: Platinum's own `menuFrame` and `menu` families
		// would put menuFrame first in key order.
		const measurements = {
			...CLASSICY_DEFAULT_THEME_METRICS,
			menu: { frameWidth: 3 },
			menuFrame: { width: 5 },
		} as ClassicyThemeMeasurements;
		expect(classicyMeasurementVars(measurements)["--menu-frame-width"]).toBe(
			"3px",
		);
		classicyMeasurementVars(measurements);
		expect(entries).toHaveLength(1);
		expect(entries[0].subsystem).toBe("ClassicyAppearance");
		expect(entries[0].message).toContain("menu.frameWidth");
		expect(entries[0].message).toContain("menuFrame.width");
	});

	it("a package leaf cannot make a reserved derivation name, warning once", () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		const entries = warnings();
		const theme = getTheme("default");
		const measurements = {
			...theme.measurements,
			menu: { minWidth: 400, frameWidth: 3 },
		};
		const vars = classicyMeasurementVars(measurements);
		expect(vars).not.toHaveProperty("--menu-min-width");
		expect(vars["--menu-frame-width"]).toBe("3px");
		classicyMeasurementVars(measurements);
		expect(
			(getThemeVars({ ...theme, measurements }) as Record<string, string>)[
				"--menu-min-width"
			],
		).toBe("180px");
		expect(entries).toHaveLength(1);
		expect(entries[0].subsystem).toBe("ClassicyAppearance");
		expect(entries[0].message).toContain("menu.minWidth");
		expect(entries[0].message).toContain("--menu-min-width");
	});
	// G13: every variable getThemeVars derives is reserved, so a package
	// leaf that would make one (`help.buttonWidth` → `--help-button-width`) is
	// skipped and the derivation stands. A name splits into a family (its
	// first segment) and a camelCase key (the rest), or into nothing when no
	// leaf makes it: a measurement name never puts a hyphen before a digit,
	// so `--color-system-01` has no leaf (`color.system01` makes
	// `--color-system01`), and no package can shadow it.
	const leafFor = (name: string): [string, string] | undefined => {
		const [family, ...rest] = name.slice(2).split("-");
		const key = rest
			.map((part, i) =>
				i === 0 ? part : part[0].toUpperCase() + part.slice(1),
			)
			.join("");
		return classicyMeasurementVarName(family, key) === name
			? [family, key]
			: undefined;
	};
	// The palette names no leaf can make: the numbered system and theme colors.
	const UNMAKEABLE = /^--color-(system|theme)-0[1-7]$/;
	const expectReserved = (names: readonly string[]) => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		const theme = getTheme("default");
		const expected = getThemeVars(theme) as Record<string, string>;
		for (const name of names) {
			const leaf = leafFor(name);
			// Only the numbered colors may lack a leaf; any other name is tested.
			expect(leaf === undefined, name).toBe(UNMAKEABLE.test(name));
			if (!leaf) continue;
			const [family, key] = leaf;
			const measurements = {
				...theme.measurements,
				[family]: {
					...(theme.measurements[family] as object | undefined),
					[key]: 997,
				},
			} as ClassicyThemeMeasurements;
			expect(classicyMeasurementVars(measurements), name).not.toHaveProperty(
				name,
			);
			expect(
				(getThemeVars({ ...theme, measurements }) as Record<string, string>)[
					name
				],
				name,
			).toBe(expected[name]);
		}
	};

	// M7: a package family must not make Classicy's own root variables
	// (--classicy-layout-*, --classicy-art-*), which the desktop root sets
	// after the theme's, or whose unset fallbacks a stylesheet relies on.
	it("skips a package leaf that takes the --classicy- prefix", () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		const entries = warnings();
		const vars = classicyMeasurementVars({
			...getTheme("default").measurements,
			classicy: { artHalftone: 4, layoutGrowBoxCorner: 2 },
			classicyLayout: { iconGridOrigin: 3 },
			classic: { artHalftone: 5 },
		});
		expect(
			Object.keys(vars).filter((n) => n.startsWith("--classicy-")),
		).toEqual([]);
		expect(vars["--classic-art-halftone"]).toBe("5px");
		expect(entries.map((e) => e.message).join("\n")).toContain(
			"classicy.artHalftone",
		);
	});

	// H-R16: the --color- names are the palette's; no measurement family may
	// emit into them, whether or not getThemeVars sets that exact name.
	it("skips a package leaf that makes a --color- palette name (H-R16)", () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		const entries = warnings();
		const vars = classicyMeasurementVars({
			...CLASSICY_DEFAULT_THEME_METRICS,
			colorPicker: { wheelMax: 240 },
			color: { accent: 3 },
			colorful: { stripeWidth: 2 },
		} as ClassicyThemeMeasurements);
		expect(Object.keys(vars).filter((n) => n.startsWith("--color-"))).toEqual(
			[],
		);
		expect(vars["--colorful-stripe-width"]).toBe("2px");
		const messages = entries.map((e) => e.message).join("\n");
		expect(messages).toContain("colorPicker.wheelMax");
		expect(messages).toContain("color.accent");
		expect(messages).toContain("--color- prefix");
	});

	it("emits the color picker's knobs as --picker-* (H-R16)", () => {
		const vars = getThemeVars(getTheme("default")) as Record<string, string>;
		expect(vars["--picker-wheel-max"]).toBe("240px");
		expect(vars["--picker-unit-width"]).toBe("14px");
		const inputs = classicyMeasurementVars(getTheme("default").measurements);
		expect(Object.keys(inputs).filter((n) => n.startsWith("--color-"))).toEqual(
			[],
		);
	});

	it("reserves every pre-existing derived variable against package leaves", () => {
		expect(CLASSICY_THEME_DERIVED_VARS).toHaveLength(15);
		expectReserved(CLASSICY_THEME_DERIVED_VARS);
	});

	it("reserves every named derivation against package leaves", () => {
		expectReserved(CLASSICY_THEME_DERIVATIONS.map((d) => d.cssVar));
	});

	it("reserves every palette, font and desktop variable against package leaves", () => {
		// getThemeVars sets them after the inputs, so a package leaf making one
		// (`desktop.iconSize` → `--desktop-icon-size`) would be overwritten
		// without a word: a package knob that can never take effect.
		expectReserved(CLASSICY_THEME_NON_MEASUREMENT_VARS);
	});

	it("lists only variables getThemeVars emits", () => {
		const vars = getThemeVars(getTheme("default")) as Record<string, string>;
		for (const name of [
			...CLASSICY_THEME_DERIVED_VARS,
			...CLASSICY_THEME_NON_MEASUREMENT_VARS,
		]) {
			expect(vars, name).toHaveProperty(name);
		}
	});

	it("reserves every variable getThemeVars sets beyond the measurement inputs", () => {
		// The other direction: a variable added to getThemeVars later fails
		// here until it is listed, and so reserved.
		for (const theme of getAllThemes()) {
			const inputs = classicyMeasurementVars(theme.measurements);
			const unreserved = Object.keys(getThemeVars(theme)).filter(
				(name) => !(name in inputs) && !isReservedClassicyThemeVar(name),
			);
			expect(unreserved, theme.id).toEqual([]);
		}
	});
});

// Story 0195-wuo, fix round 2: a theme with no picture (the Desktop tab's
// None, or a color theme) draws none: `none`, not `url("")`, which resolves
// to the page's own URL and asks the browser to load it as an image.
describe("getThemeVars: no desktop picture", () => {
	it("emits none for an empty picture, and url() for a picture", () => {
		const base = getTheme("default");
		const none = {
			...structuredClone(base),
			desktop: { ...base.desktop, backgroundImage: "" },
		};
		expect(getThemeVars(none)["--desktop-background-image"]).toBe("none");
		expect(getThemeVars(base)["--desktop-background-image"]).toMatch(
			/^url\("[^"]+"\)$/,
		);
	});

	it("emits none for a picture that resolves to nothing", () => {
		const base = getTheme("default");
		const unknown = {
			...structuredClone(base),
			desktop: { ...base.desktop, backgroundImage: "not-registered.png" },
		};
		expect(getThemeVars(unknown)["--desktop-background-image"]).toBe("none");
	});
});
