import { CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID } from "@/Appearance/ClassicyAppearanceDefaults";
import type {
	ClassicyTheme,
	ClassicyThemeMeasurements,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";

// The core theme floor (H-R13): what the core itself guarantees every theme
// of every package, so it never reads an Appearance Package's data to render
// a structure. Plain data, copied from Platinum's `defaults` (its values, so
// Platinum renders as it always has) and never read from it: the core holds
// no import of Platinum (`@classicy/appearance-platinum`).
// ClassicyCoreTheme.test.ts pins every value to platinum.json and the knob
// set to AGENT-REFERENCE §8's table.

/** `value` frozen, and every object and array inside it. */
const deepFreeze = <T>(value: T): Readonly<T> => {
	if (value && typeof value === "object") {
		for (const inner of Object.values(value)) deepFreeze(inner);
		Object.freeze(value);
	}
	return value;
};

/**
 * The measurements every theme is completed with, whatever its package
 * (`classicyThemeMeasurementDefaults` merges the registered package's own
 * values over these): the core five families (`CLASSICY_DEFAULT_THEME_METRICS`)
 * and every structural knob ("Structural: yes", AGENT-REFERENCE §8), the 203
 * knobs a base stylesheet (`classicy.base`), component code (the `zoomRects`
 * path and pace) or the SCSS vocabulary (`dither.tileSize`) reads, and those
 * Platinum's own partials read without a fallback: `ChangeTheme` may draw
 * any package's theme under Platinum, whose sheet then reads that theme's
 * variables (story 0225-ci7: the menu marks' grid, the checkbox's, the
 * slider, the menu frame, the scroll-bar grip, the windoid texture, the
 * Control Strip's bevel and the QuickTime caption's shadow; stories 0228-e9l
 * and 0230-n6c: the selection and zoom rectangles' pens and checkers; the
 * Application Switcher palette's named buttons' least width; since
 * story 0235-xgi such a theme is also completed from the drawing package's
 * own defaults, `classicyDrawnThemeMeasurements`, and they stay here so no
 * theme's variables change). Only
 * Platinum's optional knobs stay in its `platinum.json` alone: the
 * `fileBrowserList` knobs (its list view's icon size and row padding, and
 * Mac OS 8.5's list columns and name cell), which the file browser and
 * Platinum's sheet read with a fallback, the `appleMenuOptions` field width
 * and row pitch, read the same way, the Navigation Services dialog's four
 * `fileDialog` sizes, `zoomRects.enabled`, the zoom rectangles' opt-in, a package's own (read
 * with a fallback of 0), and `menuBar.bandBorders`, the screen bar's band
 * (read with the control size × 2.5 as its fallback). Frozen all the way
 * down.
 */
export const CLASSICY_CORE_MEASUREMENT_DEFAULTS: Readonly<ClassicyThemeMeasurements> =
	deepFreeze({
		window: {
			borderSize: 1,
			controlSize: 12,
			paddingSize: 6,
			scrollbarSize: 17,
			titleBarHeight: 19,
			utilityTitleBarHeight: 10,
		},
		control: { height: 20, labelGap: 5, staticTextHeight: 16 },
		button: { minWidth: 58, textPadding: 8, gap: 12 },
		groupBox: {
			marginSide: 10,
			marginTop: 12,
			marginBottom: 10,
			titlePad: 3,
			gap: 12,
		},
		layout: { itemGap: 4, groupGap: 16, dialogEdge: 12 },
		controlStrip: {
			cellHeight: 22,
			narrowCellWidth: 13,
			moduleWidth: 30,
			borderWidth: 1,
			bevelWidth: 1,
			pressedShift: 1,
			collapseGlyphLeft: 2,
			collapseGlyphTop: 7,
			scrollGlyphLeft: 2,
			scrollGlyphTop: 6,
			moduleIconLeft: 2,
			moduleIconTop: 3,
			moduleArrowLeft: 22,
			moduleArrowTop: 7,
		},
		menuFrame: {
			borderWidth: 1,
			bevelWidth: 1,
			shadowWidth: 1,
			shadowStart: 1,
			shadowGap: 0,
		},
		pager: {
			borderWidth: 1,
			arrowWidth: 42,
			cellHeight: 36,
			glyphHalfHeight: 8,
			glyphDepth: 11,
			punchHalfHeight: 5,
			punchDepth: 7,
			pageMinWidth: 32,
			pageTopBorder: 2,
			fontSize: 12,
		},
		balloonHelp: {
			cornerRadius: 8,
			minWidth: 80,
			maxWidth: 220,
			titleGap: 3,
			tailOffset: 12,
			tailInset: 8,
		},
		popUpSlider: {
			width: 17,
			height: 73,
			trackLeft: 4,
			trackTop: 3,
			thumbLeft: 1,
		},
		scrollbar: { thumbGripWidth: 7, thumbGripHeight: 8 },
		hyperCard: {
			fontSize: 11,
			handleSize: 6,
			paletteMaxWidth: 220,
			indent: 12,
		},
		finder: {
			padding: 8,
			aboutBannerWidth: 260,
			aboutBannerHeight: 120,
			aboutBannerShadowOffset: 4,
			aboutBannerShadowBlur: 6,
			aboutRowGap: 12,
			aboutIconSize: 56,
			aboutLabelWidth: 80,
			aboutValueWidth: 60,
		},
		// A guide topic's window, as Mac OS 8.1 opens one (Infinite Mac,
		// 640×480 and 1024×768 alike; About Help measured): a 341 × 146 px
		// content area (349 × 164 with 8.1's windoid frame), 6 px from the
		// screen's left edge and its bottom 21 px above the screen's, whatever
		// the Control Strip does (AppleGuideWindow); inside, a 23 px header, the
		// body's 12 px text on a 14 px line pitch, a 1 px rule and a 25 px
		// footer holding the pager, 58 × 19 by these sizes and 8.1's 57 × 19
		// as Platinum draws it (its own sizes: the `pager` family is
		// every other pager's).
		appleGuide: {
			contentWidth: 341,
			panelLines: 6,
			windowLeft: 6,
			windowBottom: 21,
			headerHeight: 23,
			headerPaddingX: 5,
			headerFontSize: 12,
			bodyFontSize: 12,
			bodyLineHeight: 14,
			bodyPaddingTop: 7,
			bodyPaddingBottom: 6,
			bodyPaddingX: 11,
			paragraphGap: 14,
			listIndent: 10,
			listItemGap: 0,
			footerHeight: 25,
			footerPaddingX: 3,
			footerPaddingTop: 3,
			pagerCellHeight: 14,
			pagerArrowWidth: 19,
			pagerPageWidth: 16,
			pagerGlyphHalfHeight: 6,
			pagerGlyphDepth: 7,
			pagerPunchHalfHeight: 4,
			pagerPunchDepth: 5,
		},
		picker: {
			wheelMax: 240,
			labelOverhang: 14,
			modeListWidth: 90,
			itemPaddingY: 3,
			crayonHoverLift: 8,
			crayonSelectedLift: 5,
			boxLipHeight: 22,
			fieldWidth: 44,
			unitWidth: 14,
		},
		dialog: {
			alertMinWidth: 280,
			alertMaxWidth: 460,
			alertLabelOffset: 1,
			inputMinWidth: 300,
			inputMaxWidth: 460,
			keyboardEquivalentMinWidth: 300,
			keyboardEquivalentMaxWidth: 420,
			fileDialogMinHeight: 220,
			// Mac OS Easy Open's dialog, 437 px wide with its frame, as Mac OS
			// 8.1 draws it (read by Platinum's _EasyOpen.scss; the finder fix
			// round's finding 13).
			openWithWidth: 437,
			// Easy Open's stop alert (no application to offer), 380 px wide
			// with its frame, as 8.1 draws it (finder round 3, finder 3).
			openWithAlertWidth: 380,
		},
		formControl: { fileInputHiddenSize: 1 },
		controlPanel: { listMaxHeight: 180, colorsScrollMaxHeight: 210 },
		// Platinum's determinate bar's art grid and the startup screen's bar,
		// Mac OS 8.5's 160 x 12 frame (Platinum's _ProgressBar.scss and
		// _StartupScreen.scss; the 8.5 audit's F12), on the floor for
		// 0225-ci7's reason.
		progressBar: {
			stripeWidth: 10,
			pixel: 1,
			startupWidth: 160,
			startupHeight: 12,
		},
		boot: { halftoneTile: 4 },
		helpButton: { glyphSize: 14 },
		// `markPixel`: the grid of Platinum's menu marks (_marks.scss), on
		// the floor so a theme of another package drawn under Platinum still
		// draws its checks and diamond (story 0225-ci7, review K1).
		// Mac OS 8.5's Navigation Services dialogs (ClassicyNavigationDialog.scss,
		// ClassicyFileDialog.tsx read them).
		navDialog: {
			titleBarHeight: 20,
			inset: 14,
			listRightInset: 15,
			buttonRightInset: 14,
			locationTop: 13,
			locationWidth: 200,
			locationHeight: 20,
			bevelTop: 10,
			bevelWidth: 36,
			bevelHeight: 27,
			listTop: 41,
			listBottom: 104,
			saveListBottom: 95,
			formatRowHeight: 29,
			headerHeight: 21,
			rowHeight: 20,
			rowIndent: 20,
			triangleLeft: 7,
			iconLeft: 19,
			nameLeft: 37,
			showBottom: 75,
			showLabelWidth: 42,
			showWidth: 224,
			messageBottom: 54,
			saveMessageBottom: 49,
			nameBottom: 65,
			nameFieldLeft: 71,
			nameFieldWidth: 220,
			nameFieldHeight: 22,
			newBottom: 66,
			dividerBottom: 41,
			buttonBottom: 14,
			buttonWidth: 83,
			buttonHeight: 20,
			cancelRight: 109,
			gripInset: 3,
			gripSize: 12,
			newFolderWidth: 251,
			newFolderHeight: 124,
		},
		// The menu bar's titles and the menus' rows as Mac OS 8.5 draws them
		// (Platinum's `_Menu.scss` and `_PopUpMenu.scss` read them).
		menu: {
			popUpMaxHeight: 300,
			markPixel: 1,
			firstTitleLeft: 9,
			imageSize: 16,
			markInset: 4,
			textInset: 21,
			imageInset: 19,
			imageTextInset: 39,
			textEnd: 12,
			shortcutEnd: 16,
			arrowEnd: 7,
			scrollArrowInset: 19,
			scrollArrowEdge: 6,
			rowHeight: 16,
			imageRowHeight: 18,
			dividerHeight: 6,
			dividerTop: 2,
			// Mac OS 8.5's submenu over its parent menu's right black border
			// (the Recent Applications and Control Panels submenus: 5 px).
			submenuOverlap: 5,
		},
		table: { resizerWidth: 15 },
		stripMenu: { overlap: 3 },
		// `pixel`: the grid of Platinum's checkbox marks (_marks.scss; the
		// box's bevel follows the window metrics), on the floor for the same
		// reason (story 0225-ci7, fix round 3).
		checkbox: { pixel: 1 },
		// Platinum's own partials' knobs (_Window.scss, _QuickTimeMovieEmbed
		// .scss, _Slider.scss), on the floor for the same reason: a theme of
		// another package drawn under Platinum emitted none of them, and its
		// slider lost its art (story 0225-ci7).
		utilityTitleBar: { textureWidth: 3, textureHeight: 3 },
		quickTime: { captionShadowBlur: 3 },
		slider: {
			pixel: 1,
			channel: 7,
			thumbAlong: 15,
			thumbAcross: 17,
			thumbRise: 3,
			tickWidth: 3,
			tickHeight: 8,
		},
		// The dither vocabulary's switch (`_dither.scss`): 0 is plain ink.
		dither: { tileSize: 0 },
		// The selection rectangle's pen and checker, Platinum's
		// (_SelectionMarquee.scss), on the floor for 0225-ci7's reason: a
		// theme of another package drawn under Platinum still draws it
		// (story 0228-e9l).
		selectionMarquee: { width: 2, tileSize: 2 },
		// The zoom rectangles' path and pace (ClassicyZoomRects.ts): Mac OS
		// 8.1's, the six steps nearest the window of an 11-step path, each
		// 1.4 times the last, one a tick, all kept to the end; and their pen
		// and checker, Platinum's (_ZoomRects.scss), for the same reason as
		// the selection rectangle's. Not `enabled`: a package opts in with
		// its own knob (read with a fallback of 0), as it must also draw the
		// rectangles (story 0230-n6c).
		zoomRects: {
			steps: 11,
			growthPercent: 140,
			firstStep: 5,
			trail: 0,
			rate: 60,
			width: 2,
			tileSize: 2,
		},
		// The Application Switcher palette's named buttons' least width,
		// Mac OS 8.5's 150 (Platinum's _ApplicationSwitcher.scss), on the floor
		// for 0225-ci7's reason (integration review G round 3, F5).
		applicationSwitcher: { namedButtonWidth: 150 },
		// The Application menu title's geometry, Mac OS 8.5's (Platinum's
		// _Menu.scss): the bar's right end, the title's paddings, the gap
		// between its icon and its name, its icon's size and the clock's end
		// before the title's grip; on the floor for 0225-ci7's reason
		// (integration review G round 6, W14/B3). System 7 overrides five of
		// the six in its own `menuBar` family; its icon-only title reads no
		// `switcherTitleGap`, so it keeps the floor's. Then the screen menu
		// bar's titles, Platinum's (_MenuBar.scss: Mac OS 8.5's strides,
		// highlight and Apple title), on the floor for 0225-ci7's reason (the
		// window-chrome track's round 2). Not `bandBorders`: the band's knob
		// is optional, read with the control size × 2.5 as its fallback.
		menuBar: {
			endInset: 11,
			switcherTitleStart: 6,
			switcherTitleGap: 5,
			switcherTitleEnd: 7,
			titleArtSize: 16,
			clockEnd: 6,
			titleGap: 13,
			titleInset: 6,
			appleTitleStart: 6,
			appleTitleEnd: 6,
		},
		// The window outlines' pens and checkers, Platinum's (_Window.scss):
		// the drag outline's band (Mac OS 8.5's two pixels) and the grow
		// image's line (one), on the floor for the selection rectangle's
		// reason (the window-core report, round 3).
		dragOutline: { width: 2, tileSize: 2 },
		growOutline: { width: 1, tileSize: 2 },
	});

/**
 * The theme the core starts from and falls back to while no Appearance
 * Package is registered: Platinum's `defaults` (id `"default"`, package
 * `"platinum"`, the same palette, typography and desktop values) with no
 * wallpaper (`desktop.backgroundImage: ""`, the wallpapers being a package's
 * files) and `CLASSICY_CORE_MEASUREMENT_DEFAULTS` as its measurements. It is
 * the store's initial active theme and `CLASSICY_FALLBACK_APPEARANCE_PACKAGE`'s
 * defaults; a built-in of the package it names, so that package's registration
 * replaces it with its own `default` theme. Frozen all the way down.
 */
export const CLASSICY_CORE_DEFAULT_THEME: Readonly<ClassicyTheme> = deepFreeze({
	id: "default",
	name: "Default",
	package: CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
	color: {
		outline: 0x6666cc,
		select: 0xdddddd,
		highlight: 0xccccff,
		window: {
			border: 0x000000,
			borderOutset: 0xffffff,
			borderInset: 0xcccccc,
			frame: 0xcccccc,
			title: 0x000000,
			document: 0xffffff,
		},
		black: 0x000000,
		white: 0xffffff,
		alert: 0xffff00,
		error: 0xff0000,
		system: [
			0xeeeeee, 0xdddddd, 0xcccccc, 0xaaaaaa, 0x808080, 0x393939, 0x202020,
		],
		theme: [
			0xeeeeee, 0xccccff, 0x9999ff, 0x6666cc, 0x333399, 0x000088, 0x000055,
		],
	},
	sound: { pack: "platinum", disabled: [] },
	typography: {
		ui: '"Charcoal", "ChicagoFLF", "Geneva", sans-serif',
		uiSize: 12,
		header: '"AppleGaramond", serif',
		headerSize: 22,
		body: '"Geneva", serif',
		bodySize: 14,
		mono: "Monaco",
		monoSize: 14,
		digital: "VCR OSD Mono",
		digitalSize: 14,
	},
	measurements: CLASSICY_CORE_MEASUREMENT_DEFAULTS,
	desktop: {
		iconSize: 32,
		iconFontSize: 10,
		backgroundImage: "",
		backgroundColor: 0x6666cc,
		backgroundRepeat: "repeat",
		backgroundPosition: "center",
		backgroundSize: "auto",
	},
});
