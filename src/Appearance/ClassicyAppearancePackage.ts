import type { CSSProperties } from "react";
import { useSyncExternalStore } from "react";
import type { z } from "zod";
import type {
	ClassicyAssetKind,
	ClassicyAssetTree,
} from "@/Appearance/ClassicyAssetRegistry";
import type { ClassicyAssetSource } from "@/Appearance/ClassicyAssetSource";
import type { ClassicyIconDimming } from "@/Appearance/ClassicyIconDimming";
import type {
	ClassicyComponentName,
	ClassicyState,
} from "@/Appearance/vocabulary/ClassicyVocabulary";
import type { ClassicyTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import type { ClassicySoundPack } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundPacks";
import type {
	ClassicyPatternOrigin,
	ClassicyPatternOriginComponent,
	ClassicyPatternOriginElements,
} from "./ClassicyAppearanceDefaults";
import {
	CLASSICY_FALLBACK_APPEARANCE_PACKAGE,
	getRegisteredClassicyAppearancePackageOrDefault,
	listClassicyAppearancePackages,
	subscribeClassicyAppearancePackages,
} from "./ClassicyAppearancePackageRegistry";

export {
	CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
	CLASSICY_PATTERN_ORIGIN_COMPONENTS,
	type ClassicyPatternOrigin,
	type ClassicyPatternOriginComponent,
	type ClassicyPatternOriginElements,
} from "./ClassicyAppearanceDefaults";
export {
	CLASSICY_FALLBACK_APPEARANCE_PACKAGE,
	getClassicyAppearancePackage,
	getRegisteredClassicyAppearancePackageOrDefault,
	listClassicyAppearancePackages,
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
	subscribeClassicyAppearancePackages,
	unregisterClassicyAppearancePackage,
} from "./ClassicyAppearancePackageRegistry";

/**
 * Where a package puts the pieces whose position differs between systems.
 * Read through `useClassicyAppearanceLayout` (useClassicyAppearanceLayout.ts).
 */
export type ClassicyAppearanceLayout = {
	window: {
		growBoxCorner: "bottom-right" | "bottom-left" | "top-right" | "top-left";
		/**
		 * Where a window opened at a symbolic `"center"` position lands, and
		 * whether windows keep to whole device pixels. Optional.
		 * `"wholePixel"` (Platinum's and System 7's): rounded to a whole pixel
		 * (`Math.round`), a content-sized window's height and width rounded up
		 * to whole device pixels and every window shifted onto the device grid
		 * under a container at a fractional page offset
		 * (`useClassicyWholePixelWindow`), so one-pixel lines and bitmap text
		 * stay crisp in every engine. `"exact"` (the default): at exactly half
		 * the free space, on a half pixel when that space is odd.
		 */
		centering?: "exact" | "wholePixel";
		/**
		 * How a window move and resize show themselves while the button is
		 * down. Optional. `"outline"` (Platinum and System 7, as Mac OS 8.5,
		 * 8.1 and System 7.5 draw them): the window stays drawn where it is
		 * while an outline follows the pointer, and it moves or takes its new
		 * size at the release. A move draws `DragWindow`'s outline of the
		 * frame and its shadow (`data-classicy-part` `drag-outline`), gone
		 * while the pointer is outside the drag's bounds; a resize draws
		 * `GrowWindow`'s grow image (`grow-outline`, with
		 * `grow-outline-content` and `grow-outline-grow-box` inside it). Each
		 * is drawn by the package, in a layer the core appends to the desktop
		 * (`ClassicyWindowOutline.ts`). `"live"` (the default, so a package
		 * that declares nothing keeps it): the window itself follows the
		 * pointer, drawn by the package's `.dragging` and
		 * `.classicyWindowResizing` rules. A host may choose either for every
		 * package with `ClassicyDesktop`'s `windowDragFeedback`.
		 */
		dragFeedback?: "outline" | "live";
		/**
		 * Where the Finder's own alerts open (`ClassicyAlert`'s
		 * `position="finderAlert"`: Empty Trash, Reset PRAM, its refusal
		 * alerts). Optional. `"alertPosition"` (the default; System 7.5.3's
		 * Finder, whose 114 px alert sits at y 89 on a 640×480 screen): where
		 * every alert opens. `"finderPosition"` (Platinum; the Mac OS 8.1
		 * Finder, whose 104 px alert sits at y 87, 123 and 159 on 640×480,
		 * 832×624 and 1024×768 screens): a quarter of the height the alert
		 * leaves, less 28 px (`ClassicyWindow`'s `"finderAlert"` top).
		 * `"finderMovable"` (Platinum; the Mac OS 8.5 Finder): there, as a
		 * movable alert box with no title text (a red title bar the user
		 * can drag), its content where 8.1's fixed box was and its title
		 * bar above it (y 66, 102 and 138 for 8.5's 374 × 125 window on
		 * those screens); an application's or a host's alerts are as they
		 * were.
		 */
		finderAlerts?: "alertPosition" | "finderPosition" | "finderMovable";
	};
	menuBar: { placement: "screen" | "window" };
	desktop: {
		iconGridOrigin: "top-right" | "top-left" | "bottom-right" | "bottom-left";
	};
	/**
	 * How the scroll bars behave (`ClassicyScrollArea`). Optional, as is each
	 * key: a package that leaves one out keeps Mac OS 8's behavior.
	 */
	scrollBar?: {
		/**
		 * `"live"` (the default, Mac OS 8): dragging the thumb scrolls the
		 * content as it goes. `"onRelease"` (System 7, HIG p.165): the thumb
		 * stays put while a drag outline (`data-classicy-part`
		 * `scroll-drag-outline`) follows the pointer, and the content scrolls
		 * when the button comes up; a pointer more than the theme's
		 * `--scroll-bar-snap-back` (else the bar's thickness, "the width of
		 * the scroll box") from the bar snaps the outline back over the thumb,
		 * and a release there scrolls nothing. Escape cancels the drag; the
		 * keys and the wheel wait until it ends.
		 */
		thumbDrag?: "live" | "onRelease";
		/**
		 * `"hidden"` (the default; Mac OS 8's document windows): a document
		 * window draws its bars only while its content overflows. `"shown"`
		 * (System 7, HIG p.160): a document window keeps both bars (the
		 * default of `ClassicyWindow`'s `fitsScrollBars` for a resizable,
		 * non-utility window) while the content fits, drawn in the `fits`
		 * state (no thumb). A list (`ClassicyListBox`, Standard File's)
		 * follows `listFitsBars`, and this only where that is not set:
		 * Platinum sets it `"shown"`, as Mac OS 8.1's lists keep their bar.
		 */
		fitsBars?: "hidden" | "shown";
		/**
		 * The same for a list alone (`ClassicyListBox`, Standard File's list):
		 * `"shown"` keeps its vertical bar, in the `fits` state, while its rows
		 * fit, whatever the windows do. Defaults to `fitsBars`. Platinum sets
		 * `"shown"`: Mac OS 8.1's List Manager lists (Easy Open's, Standard
		 * File's, the Chooser's, Find File's path pane) keep a dimmed bar while
		 * its document windows draw none (the finder fix round's finding 11).
		 */
		listFitsBars?: "hidden" | "shown";
		/**
		 * `"element"` (the default): nothing is published, and a track's
		 * pattern lies where the package's stylesheet anchors it. `"window"`
		 * (System 7, as QuickDraw aligned a pattern to its window port): the
		 * core publishes the window's content origin (inside the frame, under
		 * the title bar) on each bar and on its track, from that element's
		 * padding-box corner, as `--classicy-scroll-origin-x` / `-y` in whole
		 * pixels, kept current as the window resizes or anything in it
		 * scrolls; the package positions its pattern by them.
		 */
		patternOrigin?: "element" | "window";
	};
	/**
	 * Where the patterns a package fills its parts with are laid from, by
	 * component (`CLASSICY_PATTERN_ORIGIN_COMPONENTS`). Optional, as is each
	 * key: a component left out, or set to `"element"` (the default), has
	 * nothing published and no watcher, and its pattern lies where the
	 * package's stylesheet anchors it (the part's own corner). `"window"`
	 * (System 7, as QuickDraw laid a pattern from its window's port, so a
	 * dithered part keeps the window's phase wherever it sits): the core
	 * publishes the window's content origin (inside the frame, under the
	 * title bar; outside a window, the desktop's corner). `"desktop"`: the
	 * core publishes the desktop's corner (outside a desktop, the
	 * viewport's), for a pattern that keeps one phase across the whole
	 * screen, wherever the part's window is. Either is published on each of the component's
	 * pattern-bearing elements, from the element's padding-box corner, as
	 * `--classicy-pattern-origin-x` / `-y` in whole pixels, and kept current
	 * as anything moves the element against it: a `ControlGroup`'s fieldset;
	 * a `PopUpMenu`'s button and its indicator; a `Separator`'s rule; a
	 * `Slider`'s range input and its tick rail. `elements` names any other
	 * element by CSS selector (a dimmed label the core's dither mixins mask,
	 * say), with its origin: every window, and the desktop for what lies
	 * outside windows (menus, the menu bar), publishes it on the elements
	 * in it that match, on the same signals, and removes it from an element
	 * that no longer matches. The scroll bars have their own declaration,
	 * `scrollBar.patternOrigin`.
	 */
	patternOrigin?: {
		readonly [C in ClassicyPatternOriginComponent]?: ClassicyPatternOrigin;
	} & { readonly elements?: readonly ClassicyPatternOriginElements[] };
	/**
	 * How a slider with a ghost indicator (`ClassicySlider`'s `ghost`)
	 * drags. Optional, as is each key: a package that leaves one out keeps
	 * live dragging.
	 */
	slider?: {
		/**
		 * `"live"` (the default): the indicator follows the pointer and the
		 * value changes as it goes, the ghost with it. `"onRelease"`
		 * (Platinum, HIGOS8 p.34, Figure 2-17): the indicator stays where it
		 * was while the ghost follows the pointer, and the value changes, once,
		 * when the button comes up; a lost pointer stream drops it. A slider
		 * without a ghost drags live under either (the HIG's "live feedback").
		 */
		thumbDrag?: "live" | "onRelease";
	};
	/**
	 * How the file dialog (`ClassicyFileDialog`, Standard File) is framed.
	 * Optional, as is each key.
	 */
	fileDialog?: {
		/**
		 * `"movable"` (the default, Mac OS 8, HIGOS8 p.59): a movable modal
		 * window with a title bar. `"fixed"` (System 7, `*-755-dialog-
		 * standardfile-layout.png`): a fixed modal dialog box, the double frame
		 * alone, no title bar.
		 */
		frame?: "movable" | "fixed";
		/**
		 * `"tree"` (the default, Mac OS 8): folders expand in place under
		 * disclosure triangles. `"flat"` (System 7.5's Standard File): the
		 * list shows one folder's contents, every row by its small icon, a
		 * folder entered by a double-click or Open, and the pop-up lists the
		 * folder's path upward (each level by its small icon), then the other
		 * volumes.
		 */
		navigation?: "tree" | "flat";
		/**
		 * `"plain"` (the default, Mac OS 8): the Save box opens with the
		 * modal's first control focused. `"selected"` (System 7.5,
		 * `*-dialog-standardfile-save.png`): it opens with its name field
		 * focused and the default name selected.
		 */
		saveName?: "plain" | "selected";
		/**
		 * Which dialog it is. `"standardFile"` (the default): the Standard
		 * File box `frame`, `navigation` and `saveName` describe.
		 * `"navigation"` (Platinum: Mac OS 8.5's Navigation Services 1.1
		 * dialogs, NavSvcs; `frame`, `navigation` and `saveName` are then
		 * ignored): a movable, resizable window titled "Open: <app>" or
		 * "Save: <app>", centered under the menu bar or where the
		 * application last left it, with a Location pop-up and Shortcuts,
		 * Favorites and Recent buttons over a list of Name and Date Modified
		 * (Open's a tree, Save's one folder), a Show or Name row, a message
		 * line and Help, Cancel and the default button under a divider.
		 */
		kind?: "standardFile" | "navigation";
	};
	/**
	 * How the file browser (`ClassicyFileBrowser`, the Finder's windows)
	 * draws its list view. Optional, as is each key.
	 */
	fileBrowser?: {
		/**
		 * Where the list view's column titles go. `"inList"` (the default, Mac
		 * OS 8): the list's first row, pinned while it scrolls, beside the
		 * vertical bar. `"aboveList"` (System 7, HIG p.218,
		 * `*-755-finder-list-row-selected.png`): above the list's scrolling
		 * region, in its scroll area's head (`classicyScrollAreaHead`), the
		 * window's full width, so the vertical bar starts under them; they
		 * scroll sideways with the rows (`ClassicyTable`'s `headerPlacement`).
		 * The window's header, when it has one, is marked
		 * `classicyWindowHeaderAboveHead` meanwhile.
		 */
		listColumnTitles?: "inList" | "aboveList";
	};
	/**
	 * The Application Switcher (`ApplicationSwitcher.app`). Optional, as is
	 * each key.
	 */
	applicationSwitcher?: {
		/**
		 * `"tearOff"` (the default, Mac OS 8.5): dragging past the bottom of
		 * the Application menu tears it off into the floating palette of the
		 * open applications. `"none"` (System 7.5, which had no palette): the
		 * menu does not tear off and the palette is not drawn, though its
		 * state is kept for a package that draws it. The keyboard chord is
		 * behavior every package shares.
		 */
		palette?: "tearOff" | "none";
	};
};

/**
 * A package's tunable measurements, as UI metadata: family → key →
 * `{ label, min, max, default }`. The values themselves are theme data, under
 * `defaults.measurements.<family>.<key>`; `classicyKnobsToSchema` turns the
 * metadata into the package's `options` schema.
 */
export type ClassicyAppearanceKnobs = Record<
	string,
	Record<string, { label: string; min: number; max: number; default: number }>
>;

/**
 * A package's own named colors, as UI metadata: family → `{ label, colors:
 * key → { label } }`. The values themselves are theme data, under
 * `defaults.color.families.<family>.<key>` (every declared key must have
 * one), emitted as `--package-color-<family>-<key>`; the Appearance
 * Manager's Colors tab lists the declared ones under each family's label,
 * and `ClassicyDesktopChangeColor { family, key, color }` edits only those.
 */
export type ClassicyAppearanceColorFamilies = Record<
	string,
	{ label: string; colors: Record<string, { label: string }> }
>;

/**
 * Every event a component may emit to a package (`ClassicyAppearanceEvent`),
 * in the contract's order. Frozen.
 */
export const CLASSICY_APPEARANCE_EVENTS = Object.freeze([
	"mount",
	"unmount",
	"press",
	"release",
	"click",
	"open",
	"close",
	"focus",
	"blur",
	"collapse",
	"expand",
	"zoom",
	"select",
	"change",
	"dragStart",
	"dragEnd",
] as const);

/** A component lifecycle or interaction moment a package may react to. */
export type ClassicyAppearanceEvent =
	(typeof CLASSICY_APPEARANCE_EVENTS)[number];

/**
 * How the user drove an event that a component emits from both a pointer
 * path and a keyboard path: `detail.input`. A package uses it
 * to tell, say, a mouse press on a tab from an arrow key landing on it.
 */
export type ClassicyAppearanceInput = "pointer" | "keyboard";

/**
 * How a gesture ended: `lost` is true when it ended because the pointer
 * stream was lost (the window blurred, a `pointercancel`, the page turned
 * hidden), false when it ended any other way (a release, a key release; for
 * a file drag, Escape or its source unmounting too). Host callbacks fired at
 * a gesture's end take it as their trailing argument
 * (`ClassicySplitView`'s `onResizeCommit`, `ClassicySlider`'s
 * `onCommitFunc`), and it is what a package `dragEnd` or `release` detail
 * carries (`ClassicyAppearanceDragEnd`, `ClassicyAppearanceRelease`).
 */
export type ClassicyGestureEnd = { lost: boolean };

/**
 * What every `dragEnd` and `release` detail carries beside the component's
 * own fields (`ClassicyGestureEnd`): `detail.lost`. A package uses it to,
 * say, skip a drop sound for a gesture the user never let go of.
 */
export type ClassicyAppearanceDragEnd = ClassicyGestureEnd;

/**
 * What every `release` detail carries beside the component's own fields:
 * `lost` (`ClassicyGestureEnd`) and `canceled`, true when the press did not
 * end with a release over the control (let go elsewhere: dragged off, a held
 * menu let go over an item or outside; or lost, so a lost release is always
 * canceled too, as a lost file drag is). Every `press` meets exactly one
 * `release`, so a package uses `canceled` to, say, play a button-up click
 * only for a press the user let go of over the control.
 */
export type ClassicyAppearanceRelease = ClassicyGestureEnd & {
	canceled: boolean;
};

/**
 * A component's `emit` (`useClassicyAppearance`): a `dragEnd` must carry
 * `lost` (`ClassicyAppearanceDragEnd`), and a `release` `lost` and
 * `canceled` (`ClassicyAppearanceRelease`), with their own fields; any other
 * event takes the component's own detail, or none.
 */
export type ClassicyAppearanceEmit = <E extends ClassicyAppearanceEvent>(
	event: E,
	...detail: ClassicyAppearanceEmitDetail<E>
) => void;

/**
 * The detail `ClassicyAppearanceEmit` takes for `event`, as a rest tuple: a
 * required one carrying `lost` for `dragEnd`, `lost` and `canceled` for
 * `release`, an optional one of any shape otherwise. Named so a narrower
 * emitter (`ClassicyTable`'s `emitDrag`) stays assignable from `emit`.
 */
export type ClassicyAppearanceEmitDetail<E extends ClassicyAppearanceEvent> =
	E extends "release"
		? [detail: ClassicyAppearanceRelease & Record<string, unknown>]
		: E extends "dragEnd"
			? [detail: ClassicyAppearanceDragEnd & Record<string, unknown>]
			: [detail?: unknown];

/** What a package hook adds to a component's root element. */
export type ClassicyAppearanceDecoration = {
	className?: string;
	style?: CSSProperties;
	attrs?: Record<string, string>;
};

export type ClassicyAppearanceContext = {
	component: ClassicyComponentName;
	event: ClassicyAppearanceEvent;
	element: HTMLElement | null;
	state: Partial<Record<ClassicyState, boolean>>;
	detail?: unknown;
};

/** Returning nothing keeps the previous decoration; `{}` clears it. */
export type ClassicyAppearanceHandler = (
	ctx: ClassicyAppearanceContext,
	// biome-ignore lint/suspicious/noConfusingVoidType: the contract's type, so a handler may simply not return.
) => ClassicyAppearanceDecoration | void;

export type ClassicyAppearanceHooks = {
	/**
	 * What the package adds to a component's root for its state. It must be a
	 * pure function of `(component, state)`: its result is memoized on the
	 * component's state classes and the package, so anything else it reads
	 * (the active theme, the store, the time) goes stale until one of those
	 * changes.
	 */
	decorate?: (
		component: ClassicyComponentName,
		state: Partial<Record<ClassicyState, boolean>>,
	) => ClassicyAppearanceDecoration | undefined;
	on?: Partial<
		Record<
			ClassicyComponentName,
			Partial<Record<ClassicyAppearanceEvent, ClassicyAppearanceHandler>>
		>
	>;
};

/** A package's display override for one app (by app id). Display only:
 *  the app's id, action types, routing and saved state never change. */
export type ClassicyAppIdentityOverride = {
	/** Shown wherever the app's name is shown. */
	name?: string;
	/** Shown wherever the app's icon is shown. */
	icon?: ClassicyAssetSource;
	/** Balloon-help copy for the app's desktop icon when the app supplies none. */
	description?: string;
};

/**
 * An Appearance Package: a complete look (CSS, default theme, presets,
 * arrangement, assets, sounds, behavior hooks) that the desktop can switch
 * to as a unit. Register one with `registerClassicyAppearancePackage`.
 */
export type ClassicyAppearancePackage = {
	/** Kebab-case, e.g. "platinum". */
	id: string;
	name: string;
	/**
	 * The package's icon, shown beside its name (the Appearance Manager's
	 * Themes tab). Without one, a generic package glyph is shown.
	 */
	icon?: ClassicyAssetSource;
	/**
	 * Compiled CSS, already one `@layer classicy.package { … }` block scoped
	 * under `.classicyDesktop[data-classicy-appearance=<id>]`.
	 */
	css: string;
	/** The package's default theme (color, typography, measurements, desktop, sound). */
	defaults: ClassicyTheme;
	/** Built-in themes offered with the package (Platinum's 21). */
	presets?: ClassicyTheme[];
	/**
	 * The id of the built-in theme (`defaults` or one of `presets`) whose
	 * measurements complete a theme of another package while this package
	 * draws it (`classicyDrawnThemeMeasurements`, story 0235-xgi): its knobs
	 * fill every key the foreign theme carries no edit of. Absent, the
	 * package's `defaults`. System 7 names its color preset, so a color theme
	 * of another package draws System 7's color look, not its 1-bit one.
	 * A foreign theme naming an `assetVariant` that one of this package's
	 * built-ins names completes from that built-in instead (its defaults
	 * first, then its presets in order) and draws this package's art of that
	 * variant, so a theme naming `bw` draws System 7's 1-bit look.
	 */
	foreignThemeDefaults?: string;
	/** UI metadata per measurements family/key. */
	knobs?: ClassicyAppearanceKnobs;
	/** UI metadata per color family/key (`defaults.color.families`). */
	colorFamilies?: ClassicyAppearanceColorFamilies;
	/** Built from `knobs` by `classicyKnobsToSchema(knobs)`. */
	// biome-ignore lint/suspicious/noExplicitAny: the contract's type; each package's knobs give the shape.
	options?: z.ZodObject<any>;
	layout: ClassicyAppearanceLayout;
	/** Descriptive: the package's assets, registered through the asset registries. */
	assets?: Partial<Record<ClassicyAssetKind, ClassicyAssetTree>>;
	/** Descriptive: the package's sound packs, registered through the sound pack registry. */
	sounds?: ClassicySoundPack[];
	/** Per-app display overrides keyed by app id (`"MoviePlayer.app"`); read with `useClassicyAppIdentity`. */
	apps?: Readonly<Record<string, ClassicyAppIdentityOverride>>;
	/**
	 * The id of the screen saver this package prefers: in effect when the
	 * user's stored choice is not offered under the package. A registered saver
	 * that names this package (or none); an unknown id is warned about once and
	 * ignored.
	 */
	defaultScreenSaver?: string;
	/**
	 * The standard Help menu's wording. `aboutTitle` is its first item, the
	 * one that opens the Apple Guide "About Help" topic: HIGOS8 Figure 4-2
	 * (Mac OS 8) reads "About Help", HIGOS7 Figure 4-88 (System 7)
	 * "About Balloon Help…". Absent, the item reads "About Balloon Help…".
	 */
	helpMenu?: { aboutTitle?: string };
	/**
	 * How the package dims an icon per pixel (a hidden application's icon in
	 * the Application menu), drawn on a canvas by the core
	 * (`ClassicyIconDimming.ts`); without a rule, or for an icon a canvas
	 * cannot read, the package's stylesheet dims it.
	 */
	iconDimming?: ClassicyIconDimming;
	/**
	 * The package draws its chrome text through `--ui-font-chrome`,
	 * `--ui-font-chrome-small` and their `-smoothing` variables
	 * (`ClassicyFontSmoothing.ts`), so Mac OS 8.5's "Smooth all fonts on
	 * screen" changes what it draws: the Appearance Manager's Fonts tab offers
	 * the option (and its size) only while such a package draws. Platinum sets
	 * it; System 7, whose 7.5 had no such option, does not.
	 */
	fontSmoothing?: boolean;
	hooks?: ClassicyAppearanceHooks;
};

/** Registered packages in registration order; re-renders on any change. */
export const useClassicyAppearancePackages = (): ClassicyAppearancePackage[] =>
	useSyncExternalStore(
		subscribeClassicyAppearancePackages,
		listClassicyAppearancePackages,
		listClassicyAppearancePackages,
	);

// Read as possibly absent: a hand-built state may lack it until
// migrateClassicyState fills it, and a missing id means the default package.
// Mocked stores in tests may lack the slice altogether.
const selectPackageId = (state: ClassicyStore): string | undefined =>
	state.System?.Manager?.Appearance?.packageId;

// The store-free registry helper (shared with the reducers, J-R16), then the
// frozen structure-only fallback.
const resolve = (packageId: string | undefined): ClassicyAppearancePackage =>
	getRegisteredClassicyAppearancePackageOrDefault(packageId) ??
	CLASSICY_FALLBACK_APPEARANCE_PACKAGE;

/**
 * The package that applies to `packageId`: that package when registered, else
 * the default package (`CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`) when
 * registered, else the first registered package, else (no package registered
 * at all) `CLASSICY_FALLBACK_APPEARANCE_PACKAGE`. With no argument it
 * reads the store's active package id at call time, for reducers, effects and
 * other non-hook callers; components use `useActiveClassicyAppearancePackage`.
 */
export const resolveClassicyAppearancePackage = (
	packageId: string | undefined = selectPackageId(useAppManager.getState()),
): ClassicyAppearancePackage => resolve(packageId);

/**
 * The active package: the store's `packageId` resolved as
 * `resolveClassicyAppearancePackage` resolves it (that package, else the
 * registered default, else the first registered, else
 * `CLASSICY_FALLBACK_APPEARANCE_PACKAGE`). Re-renders when the store's id or
 * the registry changes.
 */
export const useActiveClassicyAppearancePackage =
	(): ClassicyAppearancePackage => {
		const packageId = useAppManager(selectPackageId);
		useClassicyAppearancePackages();
		return resolve(packageId);
	};
