import type { ClassicyStoreSystemAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { useFrontAppId } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontApp";
import { isFloatingExtensionWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontAppId";
import { useSoundDispatch } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext";
import { useClassicyContextualMenu } from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualMenuProvider";
import {
	useFocusTrap,
	useKeyboardEquivalents,
} from "@/SystemFolder/SystemResources/Keyboard/useKeyboardEquivalents";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { classicyBoxShadowInkBox } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuPlacement.internal";
import { withoutZIndex } from "@/SystemFolder/SystemResources/Utils/withoutZIndex.internal";
import "./ClassicyWindow.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	cloneElement,
	type FC as FunctionalComponent,
	type MouseEvent,
	type ReactNode,
	type RefObject,
	useCallback,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import type { ClassicyAppearanceLayout } from "@/Appearance/ClassicyAppearancePackage";
import { useClassicyAppearance } from "@/Appearance/useClassicyAppearance";
import { withClassicyAppearanceInput } from "@/Appearance/useClassicyAppearanceInput.internal";
import {
	classicyLayoutThemeVars,
	useClassicyAppearanceLayout,
} from "@/Appearance/useClassicyAppearanceLayout";
import { classicyStateClasses } from "@/Appearance/vocabulary/ClassicyVocabulary";
import {
	type ClassicyTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { readClassicyThemeVar } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetricReader";
import {
	getAppWindow,
	listAppWindows,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { useClassicyWholePixelWindow } from "@/SystemFolder/SystemResources/Window/useClassicyWholePixelWindow.internal";

// Pixels the pointer must travel with the button held before a title bar
// mousedown becomes a window drag; anything less is treated as a click.
const dragThreshold = 4;

import {
	classicyWindowPagePath,
	classicyWindowPageTitle,
} from "@/SystemFolder/SystemResources/Analytics/ClassicyAnalyticsPath";
import { useClassicyAnalytics } from "@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics";
import {
	type ClassicyDesktopBox,
	classicyContainingBlockOrigin,
	classicyDesktopBox,
	classicyPointWithinDesktop,
	classicyScreenMenuBarUnderside,
	useClassicyDesktopResizeEpoch,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";
import { onClassicyPointerStreamLost } from "@/SystemFolder/SystemResources/File/ClassicyPointerStreamLost.internal";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import { useClassicyPatternOriginElements } from "@/SystemFolder/SystemResources/PatternOrigin/ClassicyPatternOrigin.internal";
import { ClassicyScrollArea } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea";
import { useClassicyFitsScrollBars } from "@/SystemFolder/SystemResources/ScrollArea/useClassicyFitsScrollBars";
import {
	ClassicyFloatingLayerContext,
	classicyFallbackFloatingLayer,
} from "@/SystemFolder/SystemResources/Window/ClassicyFloatingLayer";
import {
	classicyHoldsEditableText,
	setClassicyModalWindowTraits,
} from "@/SystemFolder/SystemResources/Window/ClassicyModalWindowTraits.internal";
import {
	isClassicyWindowMounted,
	markClassicyWindowMounted,
} from "@/SystemFolder/SystemResources/Window/ClassicyMountedWindows.internal";
import { ClassicyWindowActiveContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowActiveContext";
import {
	type ClassicyWindowDragBounds,
	classicyDraggedWindowPosition,
	classicyWindowDragBounds,
	isClassicyPointInWindowDragBounds,
	isClassicyPressReleaseMissed,
	isClassicyWindowWithinDragReach,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowDrag.internal";
import { useClassicyWindowDragFeedback } from "@/SystemFolder/SystemResources/Window/ClassicyWindowDragFeedback";
import {
	type ClassicyWindowFirstClickState,
	useClassicyWindowFirstClick,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowFirstClick.internal";
import { useClassicyWindowKeyboardFocus } from "@/SystemFolder/SystemResources/Window/ClassicyWindowKeyboardFocus.internal";
import { ClassicyWindowMenuBar } from "@/SystemFolder/SystemResources/Window/ClassicyWindowMenuBar";
import {
	type ClassicyWindowOutlineHandle,
	startClassicyWindowOutline,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowOutline";
import {
	type ClassicyWindowRect,
	computeClassicyWindowResize,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowResize";
import {
	classicyWindowRoom,
	classicyWindowStructureShadow,
	classicyWindowTitleBarDepth,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal";
import { ClassicyWindowSelfPaddingContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowSelfPadding.internal";
import { classicyWindowSmallestSize } from "@/SystemFolder/SystemResources/Window/ClassicyWindowSmallestSize.internal";
import {
	ClassicyWindowTitleBar,
	type ClassicyZoomBoxKeys,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar";
import {
	type ClassicyZoomOrigin,
	classicyWindowZoomRect,
	findClassicyZoomIcon,
	playClassicyZoomRects,
	takeClassicyWindowZoomSource,
} from "@/SystemFolder/SystemResources/Window/ClassicyZoomRects";
import {
	takeClassicyWindowCloseZoomSkip,
	waitForClassicyLaunchZoom,
} from "@/SystemFolder/SystemResources/Window/ClassicyZoomSources.internal";

export type ClassicyWindowPositionX = number | "left" | "center" | "right";
export type ClassicyWindowPositionY =
	| number
	| "top"
	| "center"
	| "bottom"
	| "alert"
	| "finderAlert"
	| "standardFile"
	| "navigation"
	| { bottom: number };

/**
 * The alert position's share of the free height above a window: Mac OS puts
 * an alert or dialog box "horizontally centered on the screen" with
 * "one-fifth of the vertical desktop area (not including the menu bar) above
 * it and the rest below" (HIGOS7 1995 p. 150, Figure 5-19; its checklist,
 * p. 357), as the Window Manager's `kWindowAlertPositionOnMainScreen` does
 * ("about one-fifth of the screen is above it", Mac OS 8.5 Window Manager
 * reference). What Mac OS 8.1 places is the alert's structure, its frame
 * and the 1 px shadow it casts on the right and bottom: Stickies' close
 * alert, a 366 × 129 frame, sits at (136, 86) on a 640×480 screen, (232,
 * 114) on 832×624 and (328, 143) on 1024×768 (Infinite Mac), each
 * `x = floor((W - w - s) / 2)` and `y = bar + floor((H - bar - h - s) / 5)`
 * with the 20 px menu bar and the 1 px shadow `s`. System 7.5.3's frames
 * cast none (its 384 px Finder alert at x 128 on 640×480).
 *
 * The Standard File box takes the fifth of the whole screen's height, menu
 * bar included, rounded to the nearest pixel, under the bar
 * (`"standardFile"`), and is centered across as an alert is: 8.1's, a
 * 356 × 223 frame and its shadow, at (141, 71) on 640×480, (237, 100) on
 * 832×624 and y 129 on 1024×768; System 7.5.3's, 360 × 227, at (140, 71) on
 * 640×480 (rounding down gives 70 there).
 */
export const CLASSICY_ALERT_POSITION_DIVISOR = 5;

/**
 * Where the Mac OS 8.1 Finder opens its own alerts (`"finderAlert"`), which
 * is not the alert position: Empty Trash's caution alert, the "name is
 * already taken" and "startup disk cannot be removed" stop alerts and the
 * Printing Manager's "no printer" alert are one box, 374 × 104, whose top
 * is at y 87 on a 640×480 screen, 123 on 832×624 and 159 on 1024×768
 * (Infinite Mac): a quarter of the height the box leaves, less
 * `CLASSICY_FINDER_ALERT_POSITION_INSET`, the menu bar not counted apart
 * (`(H - h - 28) / 4`, exact at all three sizes).
 */
export const CLASSICY_FINDER_ALERT_POSITION_DIVISOR = 4;
/** See `CLASSICY_FINDER_ALERT_POSITION_DIVISOR`. In px. */
export const CLASSICY_FINDER_ALERT_POSITION_INSET = 28;

export type ClassicyWindowSizeDimension = number | `${number}%`;

// The floor: the desktop's left edge and the menu bar's band, `menuBarHeight`
// (the desktop root's live `--menu-bar-height`: the theme's, or 0 under
// window placement), counted from the desktop's corner. It is where a window
// opens, zooms and is brought back (clampWindowPositionToViewport, for a
// window opening or one out of the pointer's reach), and where a left or top
// edge a resize moves stops; resolveSize, resolvePosition and the zoom's
// standard state keep the band (its y) out of the room they give a window.
// It is not where a drag stops: a drag follows DragWindow's bounds
// (ClassicyWindowDrag.internal.ts), past any edge and under the menu bar.
const windowViewportFloor = (menuBarHeight: number): [number, number] => [
	0,
	menuBarHeight,
];

// The geometry prop defaults, module-level so they keep one identity. The
// memos that read them key on their values anyway (a caller's inline arrays
// are new on every render), so no render re-measures the desktop for them.
const DEFAULT_INITIAL_SIZE: [
	ClassicyWindowSizeDimension,
	ClassicyWindowSizeDimension,
] = [350, 0];
const DEFAULT_INITIAL_POSITION: [
	ClassicyWindowPositionX,
	ClassicyWindowPositionY,
] = [110, 110];
const DEFAULT_MINIMUM_SIZE: [
	ClassicyWindowSizeDimension,
	ClassicyWindowSizeDimension,
] = [300, 0];
// The opening estimate of a window that already has a record, which draws
// the record's place instead: nothing is measured for it.
const NO_ESTIMATE: [number, number] = [0, 0];

// The --menu-bar-height the desktop root carries for `theme` under `layout`
// (the theme's, then the layout's override: 0 under window placement), or
// undefined (the reader's default-theme fallback) with no theme. It seeds the
// window's height before the desktop has applied the variables, i.e. on the
// boot render.
const themeMenuBarHeight = (
	theme: ClassicyTheme | undefined,
	layout: ClassicyAppearanceLayout,
	packageId: string | undefined,
): number | undefined => {
	if (!theme) return undefined;
	const vars: Record<string, string> = {
		...(getThemeVars(theme, packageId) as Record<string, string>),
		...classicyLayoutThemeVars(layout),
	};
	const value = Number.parseFloat(vars["--menu-bar-height"]);
	return Number.isFinite(value) ? value : undefined;
};

// `menuBarHeight` defaults to a live read of `--menu-bar-height`; a caller on a
// render path passes the value it already read, so no render forces a style
// read (ClassicyWindow reads it once per theme and menu-bar placement).
export function resolveSize(
	size: [ClassicyWindowSizeDimension, ClassicyWindowSizeDimension],
	menuBarHeight: number = readClassicyThemeVar("--menu-bar-height"),
): [number, number] {
	// The desktop is measured only for a percentage: a numeric size reads no
	// layout (this runs while a window renders).
	const desktop = () =>
		typeof document !== "undefined"
			? document.getElementById("classicyDesktop")
			: null;
	const dw = () =>
		desktop()?.clientWidth ??
		(typeof window !== "undefined" ? window.innerWidth : 800);
	const dh = () =>
		(desktop()?.clientHeight ??
			(typeof window !== "undefined" ? window.innerHeight : 600)) -
		menuBarHeight;

	const resolve = (
		dim: ClassicyWindowSizeDimension,
		max: () => number,
	): number => {
		if (typeof dim === "number") return dim;
		const pct = parseFloat(dim);
		if (!Number.isNaN(pct)) return Math.round((pct / 100) * max());
		return 0;
	};

	return [resolve(size[0], dw), resolve(size[1], dh)];
}

/**
 * The size a window applies as its inline `width`/`height`, measured off the
 * DOM. `.classicyWindow` is content-box, so its frame padding and border sit
 * outside that box while a bounding rect includes them. Storing the rect made
 * the window draw that much larger on every remount (#291), so any size the
 * window persists is measured here.
 */
export function classicyWindowContentSize(el: HTMLElement): [number, number] {
	const rect = el.getBoundingClientRect();
	const [chromeWidth, chromeHeight] = classicyWindowChromeSize(el);
	return [
		Math.max(0, rect.width - chromeWidth),
		Math.max(0, rect.height - chromeHeight),
	];
}

/**
 * The window's chrome — frame padding plus border, both sides — that sits
 * outside its content-box size. Room on the desktop is outer space, so a
 * target derived from it must drop this before it is applied as a size.
 */
export function classicyWindowChromeSize(el: HTMLElement): [number, number] {
	const style = getComputedStyle(el);
	const px = (value: string) => Number.parseFloat(value) || 0;
	return [
		px(style.paddingLeft) +
			px(style.paddingRight) +
			px(style.borderLeftWidth) +
			px(style.borderRightWidth),
		px(style.paddingTop) +
			px(style.paddingBottom) +
			px(style.borderTopWidth) +
			px(style.borderBottomWidth),
	];
}

/**
 * How far the window's drop shadow (its outer `box-shadow`) reaches past
 * its frame on the right and at the bottom: the part of the structure
 * region a zoom's standard state keeps clear of the desktop's edges too.
 */
export function classicyWindowShadowReach(el: HTMLElement): [number, number] {
	const box = el.getBoundingClientRect();
	const ink = classicyBoxShadowInkBox(el);
	return [
		Math.max(0, ink.right - box.right),
		Math.max(0, ink.bottom - box.bottom),
	];
}

/**
 * How far a window's ink reaches past its content box on the right and at
 * the bottom: its frame on both sides (`classicyWindowChromeSize`) and its
 * drop shadow past the frame (`classicyWindowShadowReach`). A zoom's
 * standard state leaves that much, and the zoom margin, of the desktop's
 * room outside its size; the window's size caps (windowStyle) do the same.
 */
export function classicyWindowFrameReach(el: HTMLElement): [number, number] {
	const [chromeW, chromeH] = classicyWindowChromeSize(el);
	const [shadowX, shadowY] = classicyWindowShadowReach(el);
	return [chromeW + shadowX, chromeH + shadowY];
}

/**
 * Where a window at a symbolic `"center"` lands: the active package's
 * `layout.window.centering` (`"exact"` unless it says `"wholePixel"`).
 */
export type ClassicyWindowCentering = NonNullable<
	ClassicyAppearanceLayout["window"]["centering"]
>;

/**
 * What Mac OS counts, besides the screen, when it opens a window at one of
 * its own places (`resolvePosition`'s `"alert"` and `"standardFile"`).
 */
export type ClassicyWindowMacPlace = {
	/**
	 * How far down from the desktop's top the screen menu bar is drawn, its
	 * bottom line included (`classicyScreenMenuBarUnderside`, the one
	 * measurement of the bar that the drag bounds count too): Mac OS 8.1's
	 * bar is 20 rows.
	 */
	menuBarUnderside: number;
	/**
	 * The px the window paints past its frame on its right and on its
	 * bottom, `[right, bottom]`: the shadow Mac OS 8.1 places as part of the
	 * window (Platinum's frame casts one as wide as its border, 1 px; System
	 * 7's none). `classicyWindowStructureShadow` measures it.
	 */
	shadow: readonly [number, number];
	/**
	 * The rows the window draws above its content region's frame: a movable
	 * alert box's title bar and the line under it (21 under Platinum, Mac OS
	 * 8.5's), 0 for a window that draws none, such as a fixed alert box.
	 * `classicyWindowTitleBarDepth` measures it. A `"finderAlert"` window
	 * places its content where the Finder places a fixed box, raised by it.
	 */
	titleBar: number;
};

/**
 * A window's opening position, `pos` resolved against the room it opens in:
 * `viewport` (a width and height), else the room on the page's desktop
 * (`classicyWindowRoom`: the desktop's box, which an embedded desktop makes
 * smaller than the browser window, cut only where the page cannot be
 * scrolled to it; the viewport when no desktop is laid out). A window passes the room on its
 * own desktop. A `"center"` axis is centered exactly (on a half pixel when
 * the free space is odd), or, with `centering` `"wholePixel"`, rounded to a
 * whole pixel.
 *
 * Three tops are Mac OS's own places for a box, each on whole pixels
 * whatever `centering` says (Mac OS has no half pixels) and never above the
 * menu bar's underside as drawn (`macPlace.menuBarUnderside`, else
 * `classicyScreenMenuBarUnderside` on the page's desktop, else
 * `menuBarHeight`):
 * - `"alert"`, the alert position, where Mac OS opens alerts and fixed
 *   modal dialog boxes: the window's structure (its frame and the
 *   `macPlace.shadow` it casts, else none) centered across, rounded down, under the bar,
 *   with a fifth of the height left under the bar beside the structure
 *   above it, rounded down (`CLASSICY_ALERT_POSITION_DIVISOR`);
 * - `"standardFile"`, where Mac OS 8.1 and System 7.5.3 open the Standard
 *   File box: across as an alert, and under the bar a fifth of the whole
 *   height beside the frame, rounded to the nearest pixel;
 * - `"finderAlert"`, where the Mac OS 8.1 Finder opens its own alerts: the
 *   frame centered across, rounded, and a quarter of the height beside it
 *   less 28 px (`CLASSICY_FINDER_ALERT_POSITION_DIVISOR`, `…_INSET`),
 *   rounded down. A movable alert box there (Mac OS 8.5's Finder) keeps
 *   its content where 8.1 put the fixed box and draws its title bar above
 *   it: the content region, `h - t` high for the title bar's `t` rows
 *   (`macPlace.titleBar`, else none), is placed so, and the window rises by
 *   `t`, never above the bar: `max(bar, floor((H - (h - t) - 28) / 4) - t)`,
 *   (133, 66) for 8.5's 374 × 125 window on 640×480, (229, 102) on 832×624
 *   and (325, 138) on 1024×768.
 *
 * - `"navigation"`, where Mac OS 8.5's Navigation Services opens a dialog
 *   it has no place stored for, "in the center of the main screen -- that
 *   is, the one with the menu bar" (NavSvcs.8): the structure (frame and
 *   shadow) centered across, rounded down, and centered under the bar,
 *   rounded down: `x = floor((W - w - s) / 2)`, `y = bar + floor((H - bar -
 *   h - s) / 2)` (8.5's 429 × 293 Save and its shadow at (105, 103) on
 *   640×480, its 287-row Open at (105, 106)).
 *
 * A `{ bottom: n }` top puts the window's bottom edge `n` px above the
 * room's, its top on a whole pixel and never above the menu bar's band
 * (Apple Guide's corner: a window sized by its content is placed by the
 * height it turns out to have).
 */
export function resolvePosition(
	pos: [ClassicyWindowPositionX, ClassicyWindowPositionY],
	windowSize: [number, number],
	menuBarHeight: number = readClassicyThemeVar("--menu-bar-height"),
	centering: ClassicyWindowCentering = "exact",
	viewport?: readonly [number, number],
	macPlace?: Partial<ClassicyWindowMacPlace>,
): [number, number] {
	const [vw, vh] = viewport ?? classicyWindowRoom();
	// Read only by the places that count them (`macPlace` may measure them
	// when read).
	const bar = () =>
		macPlace?.menuBarUnderside ??
		classicyScreenMenuBarUnderside(undefined, menuBarHeight);
	const shadow = () => macPlace?.shadow ?? [0, 0];
	const titleBar = () => macPlace?.titleBar ?? 0;
	const center = (free: number) =>
		centering === "wholePixel" ? Math.round(free / 2) : free / 2;

	let x: number;
	if (typeof pos[0] === "number") {
		x = pos[0];
	} else if (pos[0] === "left") {
		x = 0;
	} else if (pos[0] === "right") {
		x = Math.max(0, vw - windowSize[0]);
	} else if (
		pos[1] === "alert" ||
		pos[1] === "standardFile" ||
		pos[1] === "navigation"
	) {
		x = Math.max(0, Math.floor((vw - windowSize[0] - shadow()[0]) / 2));
	} else if (pos[1] === "finderAlert") {
		x = Math.max(0, Math.round((vw - windowSize[0]) / 2));
	} else {
		x = Math.max(0, center(vw - windowSize[0]));
	}

	let y: number;
	if (typeof pos[1] === "number") {
		y = pos[1];
	} else if (typeof pos[1] === "object") {
		y = Math.max(menuBarHeight, Math.round(vh - pos[1].bottom - windowSize[1]));
	} else if (pos[1] === "top") {
		y = menuBarHeight;
	} else if (pos[1] === "bottom") {
		y = Math.max(menuBarHeight, vh - windowSize[1]);
	} else if (pos[1] === "alert") {
		const under = bar();
		y =
			under +
			Math.max(
				0,
				Math.floor(
					(vh - under - windowSize[1] - shadow()[1]) /
						CLASSICY_ALERT_POSITION_DIVISOR,
				),
			);
	} else if (pos[1] === "standardFile") {
		y =
			bar() +
			Math.max(
				0,
				Math.round((vh - windowSize[1]) / CLASSICY_ALERT_POSITION_DIVISOR),
			);
	} else if (pos[1] === "navigation") {
		const under = bar();
		y =
			under +
			Math.max(0, Math.floor((vh - under - windowSize[1] - shadow()[1]) / 2));
	} else if (pos[1] === "finderAlert") {
		const t = titleBar();
		y = Math.max(
			bar(),
			Math.floor(
				(vh - (windowSize[1] - t) - CLASSICY_FINDER_ALERT_POSITION_INSET) /
					CLASSICY_FINDER_ALERT_POSITION_DIVISOR,
			) - t,
		);
	} else {
		y = Math.max(menuBarHeight, center(vh - windowSize[1]));
	}

	return [x, y];
}

/**
 * #248: clamp a window rect so it stays fully inside the room it opens in
 * (`viewport`, a width and height, else `classicyWindowRoom()`, as
 * `resolvePosition` has it) when it fits; for a window larger than that
 * room, only the top-left corner is guaranteed on-screen — the title bar and
 * its close box may still render off-screen in that case. Pure and exported
 * so it's unit-testable without a real ResizeObserver.
 *
 * It places a window that opens, and brings back one out of reach; a window
 * the user dragged past an edge stays there (`holdClassicyWindowPosition`).
 */
export function clampWindowPositionToViewport(
	position: [number, number],
	windowSize: [number, number],
	menuBarHeight: number = readClassicyThemeVar("--menu-bar-height"),
	viewport?: readonly [number, number],
): [number, number] {
	const [minX, minY] = windowViewportFloor(menuBarHeight);
	const [vw, vh] = viewport ?? classicyWindowRoom();

	const maxX = Math.max(minX, vw - windowSize[0]);
	const maxY = Math.max(minY, vh - windowSize[1]);

	const x = Math.min(Math.max(position[0], minX), maxX);
	const y = Math.min(Math.max(position[1], minY), maxY);

	return [x, y];
}

/**
 * Where a window with a stored `position` is drawn on a desktop
 * `desktopSize` wide and high. Mac OS 8.1 lets a window be dragged past any
 * edge and under the menu bar, as far as the pointer holding it may go
 * (`ClassicyWindowDrag.internal.ts`), and it stays where it is let go: so a
 * position a drag could have made (some point of the `frameSize` frame within
 * the drag's bounds) is drawn as stored. Any other is out of the pointer's
 * reach (the desktop shrank, or a larger one saved it) and is brought back
 * by `clampWindowPositionToViewport`, wholly into view when the window fits.
 * The drag's bounds start four pixels under `menuBarUnderside`, the menu bar
 * as drawn (`classicyScreenMenuBarUnderside`; `menuBarHeight` when not
 * given), the same bounds a drag keeps to; a window brought back is placed
 * below `menuBarHeight`, the band a window opens clear of.
 */
export function holdClassicyWindowPosition(
	position: [number, number],
	frameSize: readonly [number, number],
	menuBarHeight: number,
	desktopSize: readonly [number, number],
	menuBarUnderside: number = menuBarHeight,
): [number, number] {
	const bounds = classicyWindowDragBounds(
		{ left: 0, top: 0, width: desktopSize[0], height: desktopSize[1] },
		menuBarUnderside,
	);
	if (isClassicyWindowWithinDragReach(position, frameSize, bounds))
		return position;
	return clampWindowPositionToViewport(
		position,
		[frameSize[0], frameSize[1]],
		menuBarHeight,
		desktopSize,
	);
}

interface ClassicyWindowProps {
	/**
	 * Title-bar text. Also the window's accessible name and the analytics
	 * pageview title. Utility windows draw no title. Defaults to `""`.
	 */
	title?: string;
	/**
	 * Window id, unique within its app. Keys the window's record in
	 * `apps[appId].windows` (persisted position, size, collapsed/zoomed state)
	 * and, with `appId`, forms the DOM id `${appId}_${id}`.
	 */
	id: string;
	/** Id of the owning `ClassicyApp`. The window must render inside that app. */
	appId: string;
	/**
	 * The proxy icon drawn beside the title of a titled document window, for
	 * a window that represents an item (a folder, disk or document), as Mac
	 * OS 8.5 draws one. Without it the title stands alone, as in a window
	 * whose application sets no proxy (SimpleText's "untitled").
	 */
	icon?: string;
	/** Hide the title-bar icon. Defaults to `false`. */
	hideIcon?: boolean;
	/**
	 * The icon stands for a volume (a disk): Mac OS 8.5 draws no proxy for an
	 * inactive disk window, the title keeping its place. Defaults to `false`.
	 */
	iconVolume?: boolean;
	/**
	 * Register the window closed. Only the first registration reads it: once
	 * the window has a store record, that record's `closed` flag wins. A closed
	 * window renders nothing. Defaults to `false`.
	 */
	hidden?: boolean;
	/**
	 * Draw the close box at the left of the title bar (HIGOS8 p.101). On a
	 * `modal` window it also decides Escape / Command-period: a closable modal
	 * closes, a non-closable one beeps. Defaults to `true`.
	 */
	closable?: boolean;
	/**
	 * Draw the zoom box (HIGOS8 p.104), left of the collapse box. Never drawn
	 * on `modal` windows. See `zoomMode` and `idealSize`. Defaults to `true`.
	 */
	zoomable?: boolean;
	/**
	 * Draw the collapse (window-shade) box at the far right of the title bar
	 * (HIGOS8 p.103). Option-click collapses or expands every open window;
	 * windows with `collapsable={false}` and modals are skipped when another
	 * window's box is Option-clicked. Double-clicking the title bar collapses
	 * too, when the desktop's `doubleClickTitleToCollapse` preference is on.
	 * Defaults to `true`.
	 */
	collapsable?: boolean;
	/**
	 * Draw the grow box at the bottom-right corner. A non-resizable window
	 * ignores any persisted size and always opens at `initialSize`. Defaults to
	 * `true`.
	 */
	resizable?: boolean;
	/**
	 * Scroll the contents with Classicy's own scroll bars (a
	 * `ClassicyScrollArea`, drawn by the Appearance Package). The bars appear only
	 * while the content overflows the window (or a `placard` needs the
	 * bottom gutter), and then both are drawn, as in Mac OS 8 — the other
	 * axis shows an empty track so the grow box keeps its corner. Content
	 * that fills the window and scrolls itself (a full-window text area,
	 * `ClassicySplitView` panes) must pass `false`, or that inner scrolling
	 * counts as overflow and draws a second set of bars. Defaults to `true`.
	 */
	scrollable?: boolean;
	/**
	 * Keep both scroll bars drawn while the content fits, each in the `fits`
	 * state (no thumb), as System 7 draws a document window's bars (HIG7
	 * p.160). Defaults to the active package's `layout.scrollBar.fitsBars`
	 * for a document window (resizable, not `windowType="utility"`), else
	 * `false`. Pass `false` for a window whose content is not a document
	 * the bars would scroll (a movie, a picture, a HyperCard card), `true`
	 * to keep them whatever the package says. No effect when `scrollable`
	 * is `false` or on a modal.
	 */
	fitsScrollBars?: boolean;
	/**
	 * Make this a modal dialog (HIGOS8 p.57). The window portals into the
	 * desktop above an input-blocking scrim (clicking outside beeps), traps Tab
	 * focus, cancels on Escape / Command-period, and draws no zoom box. It is a
	 * movable modal dialog box unless `movable={false}` or `type="error"`. Its
	 * store record is dropped on unmount, so a modal keeps no geometry between
	 * openings. Defaults to `false`.
	 */
	modal?: boolean;
	/**
	 * On a `modal` window, `false` makes a modal dialog box that the user
	 * cannot move (HIGOS8 p.60, "non-movable modal dialog box", as opposed to
	 * the movable modal dialog box of p.59): the move gesture is refused and
	 * the root carries `classicyWindowModalFixed` (Platinum and System 7 drop
	 * its title bar, HIGOS8 figure 3-3, so pass `closable={false}` and
	 * `collapsable={false}`). Unlike `type="error"` it is not an alert: it
	 * does not beep when it opens, draws the ordinary modal scrim and stacks
	 * in the modal-front band with the other dialogs. An error modal is fixed
	 * whatever this says. Has no effect on non-modal windows (a development
	 * build warns, once per window). Defaults to `true`.
	 */
	movable?: boolean;
	/**
	 * Stretch the inner content area to the full height of the window, for
	 * content that should fill it rather than size to itself. Defaults to off.
	 */
	growable?: boolean;
	/**
	 * Mark this as the app's default window: when the app is focused with no
	 * last-accessed or previously focused window to restore, this one is
	 * focused. Defaults to `false`.
	 */
	defaultWindow?: boolean;
	/**
	 * Opening content-box size `[width, height]`; the frame padding and border
	 * sit outside it. Each dimension is pixels or a `"${number}%"` of the
	 * desktop (height measured below the menu bar); `0` sizes that axis to its
	 * content. A resizable window opens at its persisted size instead once it
	 * has one. Defaults to `[350, 0]`.
	 */
	initialSize?: [ClassicyWindowSizeDimension, ClassicyWindowSizeDimension];
	/**
	 * Opening position `[x, y]`, in pixels or as `"left" | "center" | "right"`
	 * and `"top" | "center" | "bottom"`, or one of Mac OS's own places for a
	 * box, each centered across on a whole pixel: `"alert"` (the alert
	 * position: a fifth of the free height above the window, HIGOS7 p. 150; a
	 * fixed modal takes it for `"center"`, as Mac OS opens alerts and fixed
	 * dialog boxes there), `"finderAlert"` (where the Mac OS 8.1 Finder
	 * opens its own alerts) and `"standardFile"` (where the Standard File box
	 * opens); or `{ bottom: n }`, the window's bottom edge `n` px above the
	 * desktop's. All are measured against the desktop the window opens in
	 * (see `resolvePosition`). A window at a symbolic position
	 * is placed again as its content resizes after mount, until the user moves
	 * or resizes it and never while it is collapsed; a numeric one never moves
	 * on its own. Either is clamped to the desktop, and a persisted position
	 * wins once the window has one. Defaults to `[110, 110]`.
	 */
	initialPosition?: [ClassicyWindowPositionX, ClassicyWindowPositionY];
	/**
	 * Minimum content-box size, in the same units as `initialSize`; `0` sets no
	 * minimum on that axis. Also the lower bound for a zoom. Defaults to
	 * `[300, 0]`.
	 */
	minimumSize?: [ClassicyWindowSizeDimension, ClassicyWindowSizeDimension];
	/**
	 * Content for the window header, a beveled strip between the title bar and
	 * the contents (HIGOS8 p.50), e.g. a toolbar or list column headings. Hidden
	 * while collapsed. See `headerVariant`.
	 */
	header?: ReactNode;
	/**
	 * The menus this window publishes to the menu bar while it is focused, and
	 * whose keyboard equivalents fire app-wide. Memoize it: an inline literal
	 * defeats the store-write guard. Omitting it does not clear the bar — the
	 * window's last stored menu stays.
	 */
	appMenu?: ClassicyMenuItem[];
	/**
	 * Right-click menu for this window. Resolution is innermost-first: a
	 * `ClassicyContextualMenuTarget` inside the window wins, then this prop,
	 * then the app's `contextMenu`. With neither, right-click shows nothing (the
	 * browser's menu stays suppressed). Right-clicking focuses the window first.
	 */
	contextMenu?: ClassicyMenuItem[];
	/**
	 * Override the generated analytics pageview path, otherwise
	 * `/<app>/<window>` from `classicyWindowPagePath(appId, id)`. Pass one
	 * whenever the window id is built from user or consumer data (a file name,
	 * a URL), building it with `classicyWindowPagePath(appId, "<safe-token>")`.
	 */
	analyticsPath?: string;
	/**
	 * Suppress this window's analytics pageviews entirely. Interaction events
	 * (move, zoom, close, …) are still tracked. Defaults to `false`.
	 */
	analyticsExclude?: boolean;
	/**
	 * The file system path of the folder (or drive) this window shows. When
	 * the window closes it zooms back to that item's icon, or the nearest
	 * enclosing folder's or drive's that shows, as the Finder's windows do
	 * (`findClassicyZoomIcon`). The zoom out of an icon when the window opens
	 * needs no prop: it follows `noteClassicyWindowZoomSource`.
	 */
	zoomIconPath?: string;
	/**
	 * Picks the class an inactive (non-modal) window's contents carry:
	 * `classicyWindowContentsDimmed`, else `classicyWindowContentsNotDimmed`,
	 * for an Appearance Package to style. Neither shipped package fades
	 * either (Mac OS 8.1, 8.5 and System 7.5 draw an inactive window's
	 * contents as they are), and the base sheet dims nothing. Defaults to
	 * `true`.
	 */
	dimContents?: boolean;
	/**
	 * Called with the window id after the window closes (after the
	 * `ClassicyWindowClose` dispatch). Not called when `onBeforeClose` vetoes.
	 */
	onCloseFunc?: (id: string) => void;
	/**
	 * Close veto hook (#236). Called before a close actually happens — from the
	 * close box, Escape/Cmd-. on a modal, or any other path that funnels through
	 * this component's internal `close()`. Return (or resolve) `false` to cancel
	 * the close; anything else lets it proceed. Runs BEFORE `onCloseFunc`, the
	 * close sound/analytics, and the `ClassicyWindowClose` dispatch — none of
	 * those fire when the veto cancels. A promise-returning callback is awaited,
	 * so an app can show its own confirmation UI (e.g. a save-changes alert)
	 * before deciding.
	 */
	onBeforeClose?: (id: string) => boolean | Promise<boolean>;
	/** The window's contents. */
	children?: ReactNode;
	/**
	 * Dialog flavor. `"error"` on a `modal` window makes a fixed alert: it
	 * cannot be dragged, beeps when it opens, stacks in the red error band
	 * above other modals and carries `classicyWindowModalFixed` on its root
	 * (a package may drop a fixed modal's title bar). For a fixed modal that
	 * is not an alert, use `movable={false}` instead. Has no visual effect on
	 * non-modal windows. Defaults to `"default"`.
	 */
	type?: string;
	/**
	 * On a `type="error"` modal, `false` keeps it from playing the alert
	 * sound when it opens (an alert whose sound is played elsewhere, as a
	 * notification's is). Its scrim still beeps at a click outside. Defaults
	 * to `true`. `ClassicyAlert` passes its `playSound` here.
	 */
	playAlertSound?: boolean;
	/**
	 * Platinum window class (#205). `"document"` (default) uses the standard
	 * 19px HIG title bar; `"utility"` renders a tool-palette style crosshatch
	 * top drag region with no title. A utility window always draws its active
	 * chrome, even while a document window has focus. Defaults to
	 * `"document"`.
	 */
	windowType?: "document" | "utility";
	/**
	 * Utility-only. When true, a `windowType="utility"` palette floats above
	 * every app's windows — even when its own app is backgrounded — instead of
	 * dropping behind the focused app (the default #234 behavior). Still sits
	 * below error modals. No-op on document windows. Defaults to `false`.
	 */
	alwaysOnTop?: boolean;
	/**
	 * Utility-only. Draws `title` in the windoid's drag region, between two
	 * bands of its texture and with no proxy icon, as Mac OS 8.5's
	 * Application Switcher palette does (HIGOS8 p.103 allows a utility
	 * window a title). No-op on document windows. Defaults to `false`.
	 */
	utilityTitle?: boolean;
	/**
	 * Replaces what the zoom box does: called with the Option and Shift keys
	 * held at the press, instead of zooming. Returns whether the window now
	 * draws larger, the `zoomed` of the `zoom` event the package hears (its
	 * zoom sound). For a window whose zoom box sets an option, as the
	 * Application Switcher's palette shows or hides its names, Option-click
	 * changes its icon size and Option-Shift-click its orientation (Mac OS
	 * 8.5). Drawn only when `zoomable`.
	 */
	onZoomBox?: (keys: ClassicyZoomBoxKeys) => boolean;
	/**
	 * Zoom-box behavior (#208, HIGOS8 p.104). `"full"` zooms both axes to the
	 * standard state (see `idealSize`); `"horizontal"` widens to the desktop
	 * keeping the current height; `"vertical"` heightens to the desktop keeping
	 * the current width. Zoom targets are content-box sizes, clamped between
	 * `minimumSize` and the room on the desktop. The user's pre-zoom rect is
	 * remembered and restored on un-zoom. Defaults to `"full"`.
	 */
	zoomMode?: "full" | "horizontal" | "vertical";
	/**
	 * The window's "standard state" size for a full zoom (HIGOS8 Ch.5 "Zoom
	 * Boxes", p.104): the size best suited to the content. A content-box size,
	 * like `initialSize`, in the same pixel or percentage units. When set, a
	 * full zoom targets this size (clamped to the available desktop) rather than
	 * filling the screen — the HIG is explicit that an app "should never simply
	 * assume that the standard state should be as large as the screen." When
	 * omitted, the zoom fits the current content, falling back to the available
	 * desktop. Percentages count from the room a full zoom fills (the
	 * window's desktop under its menu bar, less the zoom margin and the
	 * window's frame and shadow), so `["100%", "100%"]` is the
	 * screen-filling standard state, for a window
	 * whose contents fill it (a text editor, which a content fit would leave
	 * at its size): SimpleText's, as Mac OS 8.5's SimpleText zooms to fill
	 * the screen.
	 */
	idealSize?: [ClassicyWindowSizeDimension, ClassicyWindowSizeDimension];
	/**
	 * Window header styling (#183, HIGOS8 p.50). `"list"` removes the header's
	 * bottom separator line (list-view column header); `"standard"` keeps the
	 * bevel. Defaults to `"standard"`.
	 */
	headerVariant?: "standard" | "list";
	/**
	 * Draw a 2px active/inactive content-region frame around the window body
	 * (#203, HIGOS8 p.51), used to distinguish a modeless dialog from a plain
	 * window. Defaults to `false`.
	 */
	contentFrame?: boolean;
	/**
	 * Optional Platinum placard (#196, HIGOS8 p.46). When provided, this node
	 * is mounted in a status region at the window's bottom-left edge — to the
	 * LEFT of the horizontal scroll bar, where the HIG places a placard (often a
	 * magnification/status pop-up such as `ClassicyPlacard`). It is hidden while
	 * the window is collapsed.
	 */
	placard?: ReactNode;
	/**
	 * Background color for the window contents area. Accepts any CSS color
	 * value — hex, rgb()/rgba(), or a `var(--…)` reference. When omitted,
	 * theme defaults apply (`--color-window-document` for standard windows,
	 * `--color-window-frame` for modal windows).
	 */
	backgroundColor?: string;
	/**
	 * The element that should take keyboard focus when this window becomes the
	 * focused window (#270) — e.g. a list box, so arrow keys work without a
	 * click first. Focused (without scrolling) on each transition of the
	 * store's `focused` flag to true while the window is open (collapsed or
	 * not: a collapsed window keeps the keyboard), when it has no focus of its
	 * own to take back, unless focus is already somewhere inside the window (an input the user
	 * just clicked keeps it). Also re-applied when the title bar of the
	 * already-focused window is clicked. For a modal it is the focus trap's
	 * initial target instead. Opt-in: omitted, nothing is focused.
	 */
	initialFocusRef?: RefObject<HTMLElement | null>;
	/**
	 * A CSS selector of the elements in the contents whose first click, while
	 * the window is not the active one, acts as it does in the active window
	 * as well as bringing the window forward. Every other first click in a
	 * document window's contents only brings it forward (HIG7 p.139: no caret
	 * moved, no button pressed, no selection changed; Mac OS 8.1 and 8.5). The
	 * Finder passes its icon views' icons: the first click on an icon in an
	 * inactive Finder window selects it too (8.1 and 8.5). Omitted, none.
	 */
	clickThrough?: string;
	/** Extra class names, merged onto the root `.classicyWindow` after the component's own. */
	className?: string;
	/**
	 * Inline style for the root `.classicyWindow`. The window's own geometry
	 * (`width`, `height`, `left`, `top`, `minWidth`, `minHeight`) always wins —
	 * the stored position and size can be changed only through the window props
	 * and the store, never by this style — so use it for everything else
	 * (margins, opacity, custom properties).
	 *
	 * Stacking and the drag, resize and inactive paint belong to the window
	 * states (ClassicyWindow.scss), so consumer values for them may be
	 * overridden or ignored: `zIndex` is always dropped (the focus, floating,
	 * modal and alert bands set it), and `border`, `borderColor`, `background`,
	 * `boxShadow`, `cursor`, `filter`, `userSelect` and `overflow` are state
	 * paint not to rely on.
	 */
	style?: CSSProperties;
}

/**
 * A consumer style without the keys the window states own (`zIndex`). The
 * window's geometry is not stripped here: it wins because `windowStyle` is
 * spread after this result.
 */
const withoutStateOwnedStyle = withoutZIndex;

/**
 * A Mac OS 8 Platinum window (HIGOS8 Ch.5, p.99): title bar with close box on
 * the left and zoom and collapse boxes on the right (p.101), a draggable frame,
 * Platinum scroll bars and a grow box. It is the component for any app window
 * or non-modal `<dialog>`; with `modal` it becomes an app-specific modal dialog
 * (for plain alerts prefer `ClassicyAlert`, for About boxes
 * `ClassicyAboutWindow`).
 *
 * A window must render inside its `ClassicyApp` and registers itself in the
 * window manager (`apps[appId].windows[id]`) on mount, which persists its
 * position, size and collapsed/zoomed state. That stored size is the
 * content-box size its inline `width`/`height` apply — the frame padding and
 * border sit outside it — and zoom targets are content-box sizes too. Moving,
 * focusing, collapsing, zooming and closing dispatch `ClassicyWindow*` events
 * and emit the matching Window appearance events, whose sounds come from the
 * active Appearance Package's hooks (Platinum's window sounds); opening and
 * focusing emit analytics pageviews (see `analyticsPath`).
 *
 * ```tsx
 * <ClassicyApp id="TV.app" name="TV" icon={icon} defaultWindow="main">
 *   <ClassicyWindow id="main" appId="TV.app" title="TV" appMenu={appMenu}
 *     initialSize={[400, 300]} initialPosition={["center", "center"]}>
 *     …
 *   </ClassicyWindow>
 * </ClassicyApp>
 * ```
 */
export const ClassicyWindow: FunctionalComponent<ClassicyWindowProps> = ({
	id,
	title = "",
	appId,
	icon,
	hideIcon = false,
	iconVolume = false,
	hidden = false,
	closable = true,
	zoomable = true,
	collapsable = true,
	resizable = true,
	scrollable = true,
	fitsScrollBars,
	modal = false,
	movable = true,
	type = "default",
	playAlertSound = true,
	growable,
	defaultWindow = false,
	initialSize = DEFAULT_INITIAL_SIZE,
	initialPosition: initialPositionProp = DEFAULT_INITIAL_POSITION,
	minimumSize = DEFAULT_MINIMUM_SIZE,
	dimContents = true,
	header,
	appMenu,
	contextMenu,
	analyticsPath,
	analyticsExclude,
	zoomIconPath,
	onCloseFunc,
	onBeforeClose,
	children,
	windowType = "document",
	alwaysOnTop = false,
	utilityTitle = false,
	onZoomBox,
	zoomMode = "full",
	idealSize,
	headerVariant = "standard",
	contentFrame = false,
	placard,
	backgroundColor,
	initialFocusRef,
	clickThrough,
	className,
	style,
}) => {
	const currentApp = useAppManager(
		(state) => state.System.Manager.Applications.apps[appId],
	);
	// The app holding the bar keeps its windows' layer and its menus' freshness
	// while a floating extension window (Apple Guide) holds the focus flag.
	const frontAppId = useFrontAppId();
	const isFrontApp = !!currentApp?.focused || frontAppId === appId;
	// A floating extension window (Apple Guide's) draws above the front app's
	// windows, and floating windows stack among themselves by recency: its rank
	// among every extension's open floating windows by `zOrder`, and how many
	// there are.
	const floatingLayerCtx = useContext(ClassicyFloatingLayerContext);
	const isFloatingWindow = isFloatingExtensionWindow(
		currentApp ?? { extension: false },
		appMenu,
		modal,
	);
	const floatingStack = useAppManager((s) => {
		if (!isFloatingWindow) return "";
		const all = s.System.Manager.Applications.apps;
		const record = getAppWindow(all[appId], id);
		// Before its record registers, a new window is the top one.
		const mine = record ? (record.zOrder ?? 0) : Number.POSITIVE_INFINITY;
		// Every extension's floating windows stack together, by recency.
		const peers = Object.values(all)
			.filter((a) => a.extension === true)
			.flatMap((a) => listAppWindows(a))
			.filter((w) => !w.closed && !w.modal && !w.menuBar?.length);
		const below = peers.filter((w) => (w.zOrder ?? 0) < mine).length;
		return `${below}/${peers.length + (record ? 0 : 1)}`;
	});
	const [floatingRank, floatingCount] = floatingStack
		? floatingStack.split("/").map(Number)
		: [-1, 0];
	// #206: double-click-title-to-collapse is a desktop preference (Appearance
	// checkbox in the HIG), defaulting on. Optional chaining keeps this safe when
	// the Desktop slice is absent (e.g. isolated unit tests).
	const doubleClickTitleToCollapse =
		useAppManager(
			(state) => state.System.Manager.Desktop?.doubleClickTitleToCollapse,
		) ?? true;
	const currentWindow = getAppWindow(currentApp, id);
	const desktopEventDispatch = useAppManagerDispatch();
	const player = useSoundDispatch();
	const { showContextMenu } = useClassicyContextualMenu();

	const windowRef = useRef<HTMLDivElement | null>(null);
	// The window's live element, mirrored into state so the observers on it
	// re-attach when the node changes (a remount into another parent). The
	// root's callback ref, `setWindowElement` (with the close zoom, below),
	// sets both.
	const [windowNode, setWindowNode] = useState<HTMLDivElement | null>(null);
	const nodeKeyedRef = useMemo(() => ({ current: windowNode }), [windowNode]);
	// The elements a package lays a pattern in from a fixed origin
	// (`layout.patternOrigin.elements`): this window's.
	useClassicyPatternOriginElements(nodeKeyedRef);
	const layout = useClassicyAppearanceLayout();
	const centering: ClassicyWindowCentering = layout.window.centering ?? "exact";
	// How a move and a resize show themselves while the button is down: an
	// outline the package draws, the window staying where it is, or the
	// window itself (ClassicyWindowOutline.ts).
	const dragFeedback = useClassicyWindowDragFeedback();

	// `--menu-bar-height`, read once per theme and menu-bar placement instead
	// of on every render: a drag re-renders on each mousemove, and a read
	// there forces a style recalc per move. Read in a layout effect, after the
	// commit that applies new variables to the desktop root (a read during
	// render would still see the old ones), from the window's own element,
	// which inherits them from the desktop it is in. Both reads fall back to
	// the ACTIVE theme's and layout's value, not the default theme's: on the
	// boot render no desktop carries the variables yet, and the window
	// registers (ClassicyWindowOpen) with the geometry of that first render.
	// The key is the theme and the placement: the desktop root spreads
	// getThemeVars(theme), then the layout's override (window placement
	// leaves the screen bar headless, so its band is 0; see
	// classicyLayoutThemeVars). This value is also the floor
	// (`windowViewportFloor`) a flipped-corner resize stops at and a window
	// opens and is brought back below.
	const activeTheme = useAppManager(
		(state) => state.System.Manager.Appearance?.activeTheme,
	);
	// The package drawing it (story 0235-xgi): its knobs, whatever the theme's.
	const packageId = useAppManager(
		(state) => state.System.Manager.Appearance?.packageId,
	);
	const [menuBarHeight, setMenuBarHeight] = useState(() =>
		readClassicyThemeVar(
			"--menu-bar-height",
			themeMenuBarHeight(activeTheme, layout, packageId),
		),
	);
	const menuBarPlacement = layout.menuBar.placement;
	// biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the placement, not the whole layout: only the placement changes --menu-bar-height
	useLayoutEffect(() => {
		setMenuBarHeight(
			readClassicyThemeVar(
				"--menu-bar-height",
				themeMenuBarHeight(activeTheme, layout, packageId),
				windowRef.current,
			),
		);
	}, [activeTheme, packageId, menuBarPlacement]);

	// A modal of type "error" (an alert) or with `movable={false}` cannot be
	// moved (a fixed modal dialog box); every other modal can (a movable one).
	// Only "error" carries the alert semantics (the beep, the error scrim and
	// the red band), which key on `type` below, never on this value.
	const fixedModal = modal && (type === "error" || !movable);
	// A fixed modal dialog box opens where Mac OS opens alerts and dialog
	// boxes, the alert position (HIGOS7 p. 150; Mac OS 8.1's alerts and its
	// fixed Standard File box sit there, measured on Infinite Mac), not in
	// the middle of the screen: a `"center"` top becomes `"alert"`.
	// Kept by its values, not the array's identity: most apps pass an inline
	// array, and a new identity on every render of the parent would place the
	// window again while it is drawn (a drag re-renders a parent that reads
	// its app's record on every mouse move).
	const [positionX, positionY] = initialPositionProp;
	const positionYKey =
		typeof positionY === "object" ? `bottom:${positionY.bottom}` : positionY;
	// biome-ignore lint/correctness/useExhaustiveDependencies: positionYKey stands for positionY, by value
	const initialPosition = useMemo<
		[ClassicyWindowPositionX, ClassicyWindowPositionY]
	>(
		() =>
			fixedModal && positionY === "center"
				? [positionX, "alert"]
				: [positionX, positionY],
		[fixedModal, positionX, positionYKey],
	);

	// `movable` applies to modals only (a document window always moves). Say
	// so once per window, in development, rather than drop it silently.
	const movableIgnoredWarned = useRef(false);
	useEffect(() => {
		if (process.env.NODE_ENV === "production") return;
		if (modal || movable || movableIgnoredWarned.current) return;
		movableIgnoredWarned.current = true;
		classicyLog(
			"warn",
			"Window",
			"movable={false} has no effect on a non-modal window; pass modal to make a fixed modal dialog box",
			{ appId, id },
		);
	}, [modal, movable, appId, id]);

	// How many mounted descendants lay themselves out from the window's edge
	// (useClassicyWindowSelfPadding: an alert, the input and keyboard-
	// equivalent dialogs, a dialog-layout form). A modal marks its inner area
	// while any do, so a package's dialog inset can skip them without
	// `:has()`. Claims are counted, not flagged, so one going never clears
	// another's.
	const [selfPaddingClaims, setSelfPaddingClaims] = useState(0);
	const claimSelfPadding = useCallback(() => {
		setSelfPaddingClaims((n) => n + 1);
		return () => setSelfPaddingClaims((n) => n - 1);
	}, []);

	// By value, as the position is (above): an inline size is a new array on
	// every render of the parent.
	const [initialWidth, initialHeight] = initialSize;
	const [minimumWidth, minimumHeight] = minimumSize;
	const resolvedSize = useMemo(
		() => resolveSize([initialWidth, initialHeight], menuBarHeight),
		[initialWidth, initialHeight, menuBarHeight],
	);
	const resolvedMinimumSize = useMemo(
		() => resolveSize([minimumWidth, minimumHeight], menuBarHeight),
		[minimumWidth, minimumHeight, menuBarHeight],
	);

	// Non-resizable windows can't be user-resized, so persisted size from the
	// store is useless and can cause collapse if localStorage is stale.
	const [size, setSize] = useState<[number, number]>(
		resizable ? (currentWindow?.size ?? resolvedSize) : resolvedSize,
	);

	const { track, page } = useClassicyAnalytics();
	const analyticsArgs = useMemo(() => {
		return {
			appId,
			id,
			icon,
			hidden,
			closable,
			zoomable,
			collapsable,
			resizable,
			scrollable,
			modal,
			windowType: type,
			growable,
			defaultWindow,
			initialSize,
			initialPosition,
			minimumSize,
		};
	}, [
		appId,
		closable,
		collapsable,
		defaultWindow,
		growable,
		hidden,
		icon,
		id,
		initialPosition,
		initialSize,
		minimumSize,
		modal,
		resizable,
		scrollable,
		type,
		zoomable,
	]);

	const contentsRef = useRef<HTMLDivElement | null>(null);
	const pendingSizeRef = useRef<[number, number] | null>(null);
	const isDraggingRef = useRef(false);
	const isResizingRef = useRef(false);
	// #248: once the user has manually dragged or resized the window, the
	// content-resize observer below must never silently move it again — an
	// async re-layout (e.g. an image finishing load) must not undo a manual
	// move.
	const userRepositionedRef = useRef(false);
	const pendingDragRef = useRef(false);
	const dragStartPointRef = useRef<[number, number]>([0, 0]);
	// A move gesture, from the press that arms it to its end: where the window
	// was (`origin`, its own left/top), what turns a pointer position into a
	// left/top (`grab`: the pressed point's place in the window, plus the
	// corner the window's left/top count from: the desktop's, not the
	// viewport's), the bounds the pointer keeps its say in (Mac OS 8.1's
	// DragWindow, `ClassicyWindowDrag.internal.ts`) and the position the
	// gesture last set. Read once per gesture, so a move reads no layout.
	const moveGestureRef = useRef<{
		origin: [number, number];
		grab: [number, number];
		bounds: ClassicyWindowDragBounds;
		last: [number, number];
	} | null>(null);
	const wsPositionRef = useRef<[number, number]>([0, 0]);
	// A resize gesture's anchor: the rect and chrome measured on grow-box press.
	const resizeRectRef = useRef<ClassicyWindowRect>({
		left: 0,
		top: 0,
		right: 0,
		bottom: 0,
	});
	const chromeRef = useRef<[number, number]>([0, 0]);
	// Where the window's containing block starts in the viewport, read on
	// grow-box press: the gesture measures in the viewport, the window's
	// left/top count from there.
	const resizeOriginRef = useRef<[number, number]>([0, 0]);
	// `--window-resize-inset`, read once when a resize gesture starts
	// (startResizeWindow); null until the first gesture.
	const resizeInsetRef = useRef<number | null>(null);
	// The desktop's box, read once when a resize gesture starts: the grow box
	// goes no further than the desktop's last pixel, as a Mac's pointer, and
	// so its grow box, stops at the screen's edge (8.1's GrowWindow). null
	// until the first gesture.
	const resizeBoundsRef = useRef<ClassicyDesktopBox | null>(null);
	// The least size the window can still be used at (its title bar whole
	// above its grow box, its boxes clear of one another), measured off the
	// drawn window when a resize gesture starts: no resize gives less.
	const resizeSmallestRef = useRef<[number, number]>([0, 0]);
	// The farthest right and bottom a resize's frame may reach (viewport
	// pixels): the desktop's edges less the shadow and the zoom margin.
	const resizeLimitRef = useRef<[number, number]>([
		Number.POSITIVE_INFINITY,
		Number.POSITIVE_INFINITY,
	]);
	// Under the outline feedback (`dragFeedback`), the outline a move or a
	// resize draws while the window stays where it is (null otherwise, and
	// for a window on no desktop, which then moves live), the border box's
	// size a move's outline traces, and the position a resize takes at its
	// release (any grow box but bottom-right moves an edge).
	const outlineRef = useRef<ClassicyWindowOutlineHandle | null>(null);
	const outlineSizeRef = useRef<[number, number]>([0, 0]);
	const resizePositionRef = useRef<[number, number] | null>(null);
	const endOutline = () => {
		outlineRef.current?.remove();
		outlineRef.current = null;
	};
	// The pointer of the press under way in the window (its pointerdown's),
	// which a move or resize captures: under the outline feedback the window
	// stays put, so the pointer crosses whatever lies below it, and a frame
	// (a web view's iframe) would take its moves and its release.
	const pressPointerRef = useRef<{
		id: number;
		target: EventTarget | null;
	} | null>(null);
	const capturePressPointer = (e: MouseEvent<HTMLElement>) => {
		const pointer = pressPointerRef.current;
		pressPointerRef.current = null;
		const target = e.target;
		if (!pointer || pointer.target !== target) return;
		if (!(target instanceof Element) || !target.setPointerCapture) return;
		try {
			// The element pressed, so the press's own mouse events keep
			// their target (a double-click on the title still collapses).
			target.setPointerCapture(pointer.id);
		} catch {
			// The pointer is no longer active (its release already came).
		}
	};
	// A window that goes mid-gesture takes its outline with it.
	// biome-ignore lint/correctness/useExhaustiveDependencies: unmount only; endOutline reads a ref
	useEffect(() => endOutline, []);
	// #208: the user's window rect captured just before a zoom, restored on un-zoom.
	const userStateRef = useRef<{
		position: [number, number];
		size: [number, number];
	} | null>(null);
	const docMoveHandlerRef = useRef<(e: globalThis.MouseEvent) => void>(
		() => {},
	);
	// `lost`: ended by the pointer stream being lost, not by a release.
	// `point`: where the pointer was let go, when the end says.
	const docUpHandlerRef = useRef<
		(lost: boolean, point?: [number, number]) => void
	>(() => {});
	// While a press lasts (a title-bar or frame press that may become a move,
	// or a resize), the pointer stream is watched: lost (the window blurs, a
	// pointercancel, the page is hidden), the gesture ends where it is,
	// through docUpHandlerRef, as a release there would end it. The window
	// keeps the geometry it was dragged to rather than jumping back, and the
	// store's dragging/moving/resizing flags are cleared, so it never follows
	// the pointer back with no button held.
	const stopWatchingPointerStreamRef = useRef<(() => void) | null>(null);
	const stopWatchingPointerStream = () => {
		stopWatchingPointerStreamRef.current?.();
		stopWatchingPointerStreamRef.current = null;
	};
	const watchPointerStream = () => {
		stopWatchingPointerStream();
		stopWatchingPointerStreamRef.current = onClassicyPointerStreamLost(() =>
			docUpHandlerRef.current(true),
		);
	};

	useEffect(() => {
		const moveHandler = (e: globalThis.MouseEvent) =>
			docMoveHandlerRef.current(e);
		const upHandler = (e: globalThis.MouseEvent) =>
			docUpHandlerRef.current(false, [e.clientX, e.clientY]);
		document.addEventListener("mousemove", moveHandler);
		document.addEventListener("mouseup", upHandler);
		return () => {
			document.removeEventListener("mousemove", moveHandler);
			document.removeEventListener("mouseup", upHandler);
			stopWatchingPointerStreamRef.current?.();
			stopWatchingPointerStreamRef.current = null;
		};
	}, []);

	// Where the window opens, for a window `windowSize` big, on the desktop
	// `el` is on (the page's desktop before the window is in the page): in
	// the room there (`classicyWindowRoom`), under the menu bar as drawn
	// there, counting the shadow `el` paints at Mac OS's own places.
	const placeInRoom = useCallback(
		(
			el: HTMLElement | null,
			windowSize: [number, number],
			clampSize: [number, number] = windowSize,
		): [number, number] => {
			const room = classicyWindowRoom(el);
			return clampWindowPositionToViewport(
				resolvePosition(
					initialPosition,
					windowSize,
					menuBarHeight,
					centering,
					room,
					// Measured only if the place counts them (an alert's, Standard
					// File's, the Finder's), never for a numeric or centered one.
					{
						get menuBarUnderside() {
							return classicyScreenMenuBarUnderside(el, menuBarHeight);
						},
						get shadow(): [number, number] {
							return el ? classicyWindowStructureShadow(el) : [0, 0];
						},
						get titleBar() {
							return el ? classicyWindowTitleBarDepth(el) : 0;
						},
					},
				),
				clampSize,
				menuBarHeight,
				room,
			);
		},
		[initialPosition, menuBarHeight, centering],
	);

	// Clamp against `size` (the actual rendered/persisted dimensions), not
	// `resolvedSize` (derived from the initialSize prop alone) — a resizable
	// window's real size can already differ from its initial default by the
	// time this runs. An estimate for a window sized by its content: it is
	// placed by its measured frame before it is first drawn (below). Only a
	// window with no record yet is drawn there (one with a record is drawn at
	// the record's place), so once it has one this measures nothing while
	// the window renders.
	const hasRecord = currentWindow !== undefined;
	const resolvedPosition = useMemo<[number, number]>(
		() =>
			hasRecord
				? NO_ESTIMATE
				: placeInRoom(windowRef.current, resolvedSize, size),
		[hasRecord, placeInRoom, resolvedSize, size],
	);

	// #248: only a symbolic position (e.g. "center") should ever re-center as
	// content resizes after mount — a window opened at explicit numeric
	// coordinates must never silently move.
	const hasSymbolicPosition = useMemo(
		() => initialPosition.some((value) => typeof value !== "number"),
		[initialPosition],
	);

	// A window at a symbolic position is placed by its laid-out frame before
	// it is first drawn (the layout effect below), never drawn first at the
	// estimate above and then moved. Until its record registers, that place
	// is held here, and in a ref for the open dispatch, which can run before
	// the render that carries the state.
	const [placedPosition, setPlacedPosition] = useState<[number, number] | null>(
		null,
	);
	const placedPositionRef = useRef<[number, number] | null>(null);

	// The desktop resizing is when a window may fall out of the pointer's
	// reach: it is held again then (below), at once.
	const desktopEpoch = useClassicyDesktopResizeEpoch(windowNode);
	// biome-ignore lint/correctness/useExhaustiveDependencies: desktopEpoch is a trigger: the desktop's box is read when it changes
	const ws = useMemo(() => {
		const initialWindowState: ClassicyStoreSystemAppWindow = {
			collapsed: false,
			focused: false,
			dragging: false,
			moving: false,
			resizing: false,
			zoomed: false,
			size: resolvedSize,
			position: resolvedPosition,
			closed: hidden,
			menuBar: appMenu || [],
			default: defaultWindow,
			id: id,
			appId: appId,
			minimumSize: [0, 0],
			windowType: windowType,
		};

		if (currentWindow) {
			// While this mount's move is under way the record holds what the
			// move put there, a position within reach by construction: it is
			// drawn as it is, and no layout is read per move.
			if (isDraggingRef.current) return currentWindow;
			// A window is drawn where it is stored, past an edge or under the
			// menu bar included, as far as a drag could have left it (Mac OS
			// 8.1 keeps a window where it is let go). One out of the pointer's
			// reach (restored from a since-shrunk desktop, or content that grew
			// after its position was saved) is brought back — clamped with the
			// window's own size, not resolvedSize, since a
			// resized-and-persisted window's real size can exceed its default.
			// That size is the frame's, measured where the window is laid out
			// (an auto dimension is stored as 0, which would let the clamp
			// leave the window wholly past the far edge, and a collapsed window
			// is its title bar); the stored size stands in until then.
			const desktop = classicyDesktopBox(windowNode);
			return {
				...currentWindow,
				position: holdClassicyWindowPosition(
					currentWindow.position,
					[
						windowNode?.offsetWidth || currentWindow.size[0],
						windowNode?.offsetHeight || currentWindow.size[1],
					],
					menuBarHeight,
					[desktop.width, desktop.height],
					classicyScreenMenuBarUnderside(windowNode, menuBarHeight),
				),
			};
		}

		return {
			...initialWindowState,
			appId,
			minimumSize: resolvedMinimumSize,
			position: placedPosition ?? resolvedPosition,
		} as ClassicyStoreSystemAppWindow;
	}, [
		appId,
		appMenu,
		currentWindow,
		defaultWindow,
		hidden,
		id,
		menuBarHeight,
		placedPosition,
		resolvedPosition,
		resolvedSize,
		resolvedMinimumSize,
		windowNode,
		windowType,
		desktopEpoch,
	]);

	// The minimum the window is drawn at: its own (`minimumSize`), and never
	// less than the least size it can be used at (its title bar whole above
	// its grow box; `classicyWindowSmallestSize`), so a size stored too small
	// (by a release in the title bar's band before every resize was held to
	// it, or under a package with a shorter title bar) still draws usable.
	// Measured once the resizable window is laid out, again when what draws
	// its title bar may change; it does not depend on the window's size.
	const [smallestSize, setSmallestSize] = useState<[number, number]>([0, 0]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: keyed on what lays out the title bar and the grow box (the theme, the package, the boxes shown), not on the size, which the measurement does not depend on
	useLayoutEffect(() => {
		const el = windowRef.current;
		if (!el || !resizable || ws.collapsed || ws.closed) return;
		const next = classicyWindowSmallestSize(el, classicyWindowChromeSize(el));
		setSmallestSize((prev) =>
			prev[0] === next[0] && prev[1] === next[1] ? prev : next,
		);
	}, [
		resizable,
		ws.collapsed,
		ws.closed,
		activeTheme,
		packageId,
		menuBarPlacement,
		windowType,
		closable,
		zoomable,
		collapsable,
	]);
	// How far past its content box the window's ink reaches on the right and
	// at the bottom: its frame (padding and border, both sides) and its drop
	// shadow. The height and width caps (windowStyle) keep that ink inside
	// the desktop, as a zoom's standard state does. Measured once the window
	// is laid out, again when what draws its frame or shadow may change (the
	// theme, the package, the window's kind, its activation); it does not
	// depend on the window's size or place.
	const [frameReach, setFrameReach] = useState<[number, number]>([0, 0]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: keyed on what draws the frame and its shadow (the theme, the package, the window's kind and activation), not on the size or place, which the measurement does not depend on
	useLayoutEffect(() => {
		const el = windowRef.current;
		if (!el || ws.collapsed || ws.closed) return;
		const next = classicyWindowFrameReach(el);
		setFrameReach((prev) =>
			prev[0] === next[0] && prev[1] === next[1] ? prev : next,
		);
	}, [
		ws.collapsed,
		ws.closed,
		ws.focused,
		activeTheme,
		packageId,
		menuBarPlacement,
		windowType,
		modal,
	]);
	const drawnMinimumSize = useMemo<[number, number]>(
		() => [
			Math.max(resolvedMinimumSize[0], resizable ? smallestSize[0] : 0),
			Math.max(resolvedMinimumSize[1], resizable ? smallestSize[1] : 0),
		],
		[resolvedMinimumSize, resizable, smallestSize],
	);

	useEffect(() => {
		wsPositionRef.current = ws.position as [number, number];
	}, [ws.position]);

	// The frame the window draws, `[width, height]`, measured where its
	// width does not depend on its place. A box sized by its content (an
	// alert, a dialog: `width: auto`) is only as wide as the room right of
	// its left edge lets it be, so measured where an estimate put it, it
	// would be narrower than its content, placed by that width, wider, and
	// moved again (three places in three frames, Reset PRAM's alert on a
	// 640×480 desktop). With a symbolic left it is measured at the room's
	// left edge, where it has all the room it can have; a numeric left is
	// where it is drawn.
	const measureFrame = (el: HTMLElement): [number, number] => {
		const symbolicLeft = typeof initialPosition[0] !== "number";
		const left = el.style.left;
		if (symbolicLeft) el.style.left = "0px";
		const rect = el.getBoundingClientRect();
		if (symbolicLeft) el.style.left = left;
		return [rect.width, rect.height];
	};

	// Whether the window is placed again by its frame: only one at a
	// symbolic position, which nothing has moved by hand, and not while it is
	// rolled up.
	const placesByFrame = () =>
		hasSymbolicPosition &&
		// An in-progress or already-committed manual move/resize wins; an
		// async re-layout must never undo it.
		!userRepositionedRef.current &&
		!isDraggingRef.current &&
		!isResizingRef.current &&
		// A collapsed window is its title bar, rolled up in place (the
		// WindowShade): placing it again by that height would carry the bar
		// to the middle of the screen, or down to its bottom anchor.
		!ws.collapsed;

	// Placed before it is first drawn: a window becoming open (mounting open,
	// reopening, or its app shown again) is measured as laid out, in this
	// commit, and drawn where that frame belongs (Mac OS draws an alert once,
	// in place). The place goes on the element at once, so what this commit's
	// later layout effects measure (the zoom rectangles' end) is where it
	// shows, and into the state the next render draws, which runs before the
	// browser paints. Not laid out (a hidden app's window, jsdom): left to the
	// observer below.
	const appHiddenForPlacement = currentApp?.hidden === true;
	// biome-ignore lint/correctness/useExhaustiveDependencies: run when the window opens, its element changes or its app is shown; the rest is read as it is then
	useLayoutEffect(() => {
		if (ws.closed || appHiddenForPlacement || !placesByFrame()) return;
		const el = windowRef.current;
		if (!el) return;
		const frame = measureFrame(el);
		if (!(frame[0] > 0 && frame[1] > 0)) return;
		const position = placeInRoom(el, frame);
		if (
			Math.round(position[0]) === Math.round(ws.position[0]) &&
			Math.round(position[1]) === Math.round(ws.position[1])
		) {
			return;
		}
		el.style.left = `${position[0]}px`;
		el.style.top = `${position[1]}px`;
		wsPositionRef.current = position;
		if (currentWindow) {
			setMoving(false, position);
		} else {
			placedPositionRef.current = position;
			setPlacedPosition(position);
		}
	}, [ws.closed, windowNode, appHiddenForPlacement]);

	// #248: placed before it is drawn (above), but a window's content can
	// change size after it opens (an <img> finishing load, a font arriving):
	// centering is run again against the box's real, current size and the
	// window kept in its room. Updated every render so the observer's stable
	// callback (see the mount-only effect below) always sees fresh state —
	// the same indirection docMoveHandlerRef/docUpHandlerRef use above.
	const handleContentResizeRef = useRef<() => void>(() => {});
	handleContentResizeRef.current = () => {
		if (!placesByFrame()) return;
		const el = windowRef.current;
		if (!el) return;
		const recentered = placeInRoom(el, measureFrame(el));
		if (
			Math.round(recentered[0]) === Math.round(wsPositionRef.current[0]) &&
			Math.round(recentered[1]) === Math.round(wsPositionRef.current[1])
		) {
			return;
		}
		setMoving(false, recentered);
	};

	// jsdom has no ResizeObserver (same guard as ClassicyTabs); the observer
	// simply never fires there, which is a no-op unless the helper above is
	// unit-tested directly against a mocked ResizeObserver. Re-attached
	// whenever the window opens/closes so a window that starts hidden picks
	// up observation once its content actually mounts.
	// biome-ignore lint/correctness/useExhaustiveDependencies: ws.closed isn't read in the effect body — it's an intentional re-attachment trigger so a window that starts hidden re-observes once it becomes visible
	useEffect(() => {
		if (typeof ResizeObserver === "undefined") return;
		// The live node (mirrored into state by the ref callback), so the
		// observer follows the window if its element is replaced.
		const el = windowNode;
		if (!el) return;
		const observer = new ResizeObserver(() => handleContentResizeRef.current());
		observer.observe(el);
		return () => observer.disconnect();
	}, [ws.closed, windowNode]);

	// Whole device pixels under a `"wholePixel"` package: a content-sized
	// window's height and width, and every window's place under a container
	// at a fractional page offset (useClassicyWholePixelWindow.internal.ts).
	useClassicyWholePixelWindow(windowNode, centering === "wholePixel", [
		size[0] === 0,
		size[1] === 0 && !ws.collapsed,
	]);

	// Scroll bars only while there is something to scroll. The contents'
	// ClassicyScrollArea draws both bars (Mac OS 8 style) only while its
	// content overflows on either axis, and none otherwise; it always
	// scrolls. Decided here rather than left to the area's per-axis `auto`
	// because a lone vertical bar would run the full height and its end
	// arrows would sit under the grow box. The area measures its viewport
	// (resize, content and load changes, by a pixel's tolerance) and reports
	// overflow through `onOverflowChange`, so the window keeps no observer of
	// its own.
	const [contentOverflows, setContentOverflows] = useState(false);
	// Whether the contents' scroll area draws a head (a list's column titles
	// above its scrolling region, `classicyScrollAreaHead`), which then takes
	// over the header's bottom edge: the header is marked
	// `classicyWindowHeaderAboveHead` meanwhile.
	const [contentsHasHead, setContentsHasHead] = useState(false);
	const onContentOverflow = useCallback(
		(overflow: { vertical: boolean; horizontal: boolean }) =>
			setContentOverflows(overflow.vertical || overflow.horizontal),
		[],
	);
	// A placard lives in the horizontal scroll bar's gutter (HIGOS8 p.46), so
	// a window with one keeps its bars. A package whose layout keeps the bars
	// in the fits state (System 7: "If the document is no larger than the
	// window, the scroll bars are inactive", HIG p.160) keeps them for a
	// document window, one with a size box; a utility window or one the user
	// cannot resize stays bare until its content overflows. `fitsScrollBars`
	// overrides either way (a movie or a card is not a document).
	const packageKeepsFitsBars = useClassicyFitsScrollBars();
	const keepsFitsBars =
		fitsScrollBars ??
		(packageKeepsFitsBars && resizable && windowType !== "utility");
	const showScrollBars =
		scrollable && (contentOverflows || Boolean(placard) || keepsFitsBars);

	const pageviewPath = useMemo(
		() => analyticsPath ?? classicyWindowPagePath(appId, id),
		[analyticsPath, appId, id],
	);
	const wasOpenRef = useRef(false);
	const wasFocusedRef = useRef(false);

	// GA pageviews for a windowing UI: a window becoming open is a navigation
	// in its own right, and an open window gaining focus is a second, distinct
	// navigation — both emit, even when they land on the same path. Emission
	// waits until the window is actually registered in the store: a brand-new
	// window's first render has no store entry yet (currentWindow is
	// undefined, ws falls back to an unfocused synthetic state), so the effect
	// below returns before touching wasOpenRef/wasFocusedRef. That means the
	// first commit where currentWindow is defined is what counts as "just
	// opened" — a single emit, even though that commit already has the window
	// focused (the ClassicyWindowOpen reducer focuses a genuinely new window,
	// so registration and focus land in the same store update). A window that
	// opens unfocused (e.g. several windows restored on reload) emits on open,
	// then emits again whenever it's later focused. wasOpenRef/wasFocusedRef
	// track the previous commit's state so repeats (no open/focus transition)
	// stay silent.
	useEffect(() => {
		if (!currentWindow) return;

		const isOpen = !ws.closed;
		const isFocused = isOpen && !!ws.focused;
		const justOpened = isOpen && !wasOpenRef.current;
		const justFocused = isFocused && !wasFocusedRef.current;
		wasOpenRef.current = isOpen;
		wasFocusedRef.current = isFocused;

		if (analyticsExclude || !isOpen) return;
		if (!justOpened && !justFocused) return;

		page(
			pageviewPath,
			classicyWindowPageTitle(currentApp?.name, title, pageviewPath),
		);
	}, [
		currentWindow,
		ws.closed,
		ws.focused,
		analyticsExclude,
		pageviewPath,
		currentApp?.name,
		title,
		page,
	]);

	// The keyboard belongs to the active window (Mac OS 8.1: a window that
	// comes forward again has its insertion point back, and a collapsed one
	// still takes typing). The window remembers the element of its contents
	// that last had the DOM focus (not a box of its title bar), gives the
	// focus up when it stops being the active window, and takes it back when
	// it is active again: by a switch, the window in front closing, its
	// application being shown, or a press in it that landed on nothing that
	// takes the focus. With nothing to take back (its first
	// activation) the focus goes to `initialFocusRef`, so its keyboard
	// navigation works without a click first (#270). It never steals the focus
	// from something already inside it — clicking an input in a background
	// window focuses the input on mousedown, before the click focuses the
	// window — nor while a modal window is up. Only the TRANSITIONS of the
	// store's focused flag move the DOM focus: not a render, and not the
	// mount (of several windows restored together only the one the store has
	// focused ever transitions). Separate from the analytics wasFocusedRef,
	// whose semantics (open counts, collapse doesn't matter) differ. Modals
	// are left to the focus trap below, and a floating extension window
	// neither remembers nor gives up (it is active beside the front
	// application's window, which keeps the keyboard).
	const { restoreKeyboardFocus } = useClassicyWindowKeyboardFocus({
		windowRef,
		windowNode,
		enabled: !modal,
		remembers: !isFloatingWindow,
		active: !ws.closed && !!ws.focused && currentApp?.hidden !== true,
		initialFocusRef,
	});

	// Zoom rectangles (ClassicyZoomRects.ts). Opening: a window that becomes
	// open (mounting open, or closed → open) takes the source an icon left
	// for it (`noteClassicyWindowZoomSource`) and, when a zoom draws, stays
	// laid out but undrawn (`classicyWindowZoomHidden`: transparent, still
	// taking the pointer and the keyboard, as the Mac queued the clicks and
	// keys made during the zoom for the window) until its last rectangle is
	// erased. Measured in a layout effect, so the window never shows before
	// its rectangles. A window that was already open takes none (the 7.5
	// Finder drew none for a folder whose window was open). With no source
	// of its own, a window of an application whose launch zoom runs waits
	// for it (8.1 drew the launched application's window after its zoom).
	// The zoom ends early when the window closes, unmounts or opens again;
	// an effect torn down and run again at once (StrictMode) starts the same
	// zoom over.
	const [zoomHidden, setZoomHidden] = useState(false);
	const zoomWasOpenRef = useRef(false);
	const zoomInterruptedRef = useRef<
		{ origin: ClassicyZoomOrigin } | { launch: true } | null
	>(null);
	useLayoutEffect(() => {
		const open = !ws.closed;
		const opened = open && !zoomWasOpenRef.current;
		zoomWasOpenRef.current = open;
		const interrupted = zoomInterruptedRef.current;
		zoomInterruptedRef.current = null;
		if (!open) return;
		const origin = opened
			? takeClassicyWindowZoomSource(appId, id)
			: interrupted && "origin" in interrupted
				? interrupted.origin
				: undefined;
		const el = windowRef.current;
		if (!el) return;
		if (!origin) {
			if (!opened && !(interrupted && "launch" in interrupted)) return;
			const stopWaiting = waitForClassicyLaunchZoom(appId, () =>
				setZoomHidden(false),
			);
			if (!stopWaiting) return;
			setZoomHidden(true);
			return () => {
				stopWaiting();
				zoomInterruptedRef.current = { launch: true };
				setZoomHidden(false);
			};
		}
		const desktop =
			origin.desktop ?? el.closest<HTMLElement>(".classicyDesktop");
		if (!desktop) return;
		let ended = false;
		const zoom = playClassicyZoomRects({
			desktop,
			icon: origin.rect,
			window: classicyWindowZoomRect(el),
			direction: "open",
			onEnd: () => {
				ended = true;
				setZoomHidden(false);
			},
		});
		if (!zoom) return;
		setZoomHidden(true);
		return () => {
			if (ended) return;
			zoom.cancel();
			zoomInterruptedRef.current = { origin };
			setZoomHidden(false);
		};
	}, [ws.closed, appId, id]);

	// Closing: the root element leaves the DOM (the record closed, or the
	// window unmounted). Its box is read as it goes (a callback ref is
	// detached before its element is removed), and a tick later, unless the
	// element came back (StrictMode's phantom detach) or the record is not
	// closed (a window unmounting open, or renamed under a new id), the
	// rectangles run from that box back to the icon `zoomIconPath` names.
	const zoomIconPathRef = useRef(zoomIconPath);
	useLayoutEffect(() => {
		zoomIconPathRef.current = zoomIconPath;
	}, [zoomIconPath]);
	const setWindowElement = useCallback(
		(el: HTMLDivElement | null) => {
			const previous = windowRef.current;
			windowRef.current = el;
			setWindowNode(el);
			if (el || !previous?.isConnected) return;
			const path = zoomIconPathRef.current;
			if (path === undefined) return;
			const desktop = previous.closest<HTMLElement>(".classicyDesktop");
			if (!desktop) return;
			// Its whole box, its shadow included, read as it goes.
			const box = classicyWindowZoomRect(previous);
			setTimeout(() => {
				if (windowRef.current || !desktop.isConnected) return;
				if (typeof useAppManager.getState !== "function") return;
				const record = getAppWindow(
					useAppManager.getState().System.Manager.Applications.apps[appId],
					id,
				);
				if (!record?.closed) return;
				if (takeClassicyWindowCloseZoomSkip(appId, id)) return;
				const icon = findClassicyZoomIcon(desktop, path);
				if (!icon) return;
				playClassicyZoomRects({
					desktop,
					icon: icon.rect,
					window: box,
					direction: "close",
				});
			}, 0);
		},
		[appId, id],
	);

	const windowRegistered = useRef(false);
	const lastMenuBarSignatureRef = useRef<string | undefined>(undefined);
	useEffect(() => {
		if (!windowRegistered.current) {
			windowRegistered.current = true;
			// A genuinely new window is focused by the ClassicyWindowOpen handler;
			// a persisted window re-registering must not steal focus. Menu-closure
			// refresh for the focused window happens in the ws.focused effect below.
			// #278: collapsable/modal come from props, not `ws` — a persisted
			// record restored into `ws` may predate them or be stale.
			// G18: the window always supplies a position (`initialPosition`,
			// default [110, 110], resolved and clamped), so it never asks the
			// reducer for the cascade (`autoPosition`); [0, 0] opens at [0, 0].
			// A window with no record opens where it was placed by its frame
			// before it was drawn, which this effect's `ws` may not hold yet.
			desktopEventDispatch({
				type: "ClassicyWindowOpen",
				window: {
					...ws,
					...(currentWindow || !placedPositionRef.current
						? {}
						: { position: placedPositionRef.current }),
					collapsable,
					modal,
					fixedModal,
				},
				app: {
					id: appId,
				},
			});
		}
	}, [
		appId,
		ws,
		currentWindow,
		collapsable,
		modal,
		fixedModal,
		desktopEventDispatch,
	]);

	// A modal window is ephemeral: it carries no persisted geometry, and
	// leaving its record in the store makes the next open a "known id", which
	// the ClassicyWindowOpen handler deliberately does not focus. Dropping the
	// record on unmount is what lets each modal open take focus (#222) and each
	// dismissal hand focus back (#223). Document windows are excluded — their
	// records hold position/size that must survive an unmount and a reload.
	//
	// The ref reset is required for StrictMode correctness: React's dev-mode
	// double-invoke tears this effect down immediately after first mount,
	// reusing the same component instance (refs survive that phantom cycle).
	// Without resetting windowRegistered here, the registration effect above
	// sees it already `true` on the StrictMode re-run and skips re-dispatching
	// ClassicyWindowOpen, so the just-destroyed record never comes back even
	// though the window stays mounted and visible. Resetting the ref keeps the
	// two effects symmetric: destroying the record un-registers the instance,
	// so registration is allowed to fire again — whether that's a StrictMode
	// phantom remount or a genuine one. Do not remove this reset.
	useEffect(() => {
		if (!modal) return;
		return () => {
			windowRegistered.current = false;
			desktopEventDispatch({
				type: "ClassicyWindowDestroy",
				window: { id },
				app: { id: appId },
			});
		};
	}, [modal, id, appId, desktopEventDispatch]);

	// While a modal is up the menu bars keep the front app's menus, dimmed,
	// and what stays usable depends on the modal (ClassicyModalMenus.ts):
	// its kind travels in its record (`fixedModal`), and whether it holds an
	// editable text field the window records here as its content changes. A
	// layout effect on the live node, so the trait is there before the
	// registration (a passive effect) makes the modal the bar's.
	useLayoutEffect(() => {
		const node = windowNode ?? windowRef.current;
		if (!modal || ws.closed || !node) return;
		const record = () =>
			setClassicyModalWindowTraits(appId, id, {
				editsText: classicyHoldsEditableText(node),
				// A movable alert box (ClassicyAlert's red title bar).
				alert: node.classList.contains("classicyAlertMovableWindow"),
			});
		record();
		const observer =
			typeof MutationObserver === "function"
				? new MutationObserver(record)
				: undefined;
		observer?.observe(node, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: ["disabled", "readonly", "contenteditable", "type"],
		});
		return () => {
			observer?.disconnect();
			setClassicyModalWindowTraits(appId, id, undefined);
		};
	}, [modal, ws.closed, windowNode, appId, id]);

	// A document window that unmounts while its record is still open — an app
	// hiding it by no longer rendering it (a settings window's Cancel button)
	// rather than through the close box — is closed in the store, so focus
	// passes to the app's most recently focused window and a later remount
	// counts as a reopen. Deferred a tick and skipped if a window with this id
	// is mounted again by then — StrictMode's phantom teardown remounts
	// synchronously, and a remount (same instance or a new one) must not have
	// its record closed out from under it.
	//
	// The mount itself is counted in one registry, by app and window id
	// (`ClassicyMountedWindows.internal.ts`), which openApp reads too: it
	// reopens only a window that is on screen to draw, and one that is not
	// reopens itself when it mounts (ClassicyWindowOpen).
	useEffect(() => {
		const release = markClassicyWindowMounted(appId, id);
		if (modal) return release;
		return () => {
			release();
			setTimeout(() => {
				if (isClassicyWindowMounted(appId, id)) return;
				if (typeof useAppManager.getState !== "function") return;
				const record = getAppWindow(
					useAppManager.getState().System.Manager.Applications.apps[appId],
					id,
				);
				if (!record || record.closed) return;
				desktopEventDispatch({
					type: "ClassicyWindowClose",
					app: { id: appId },
					window: { id },
				});
			}, 0);
		};
	}, [modal, id, appId, desktopEventDispatch]);

	useEffect(() => {
		if (!appMenu) return;
		// Guard the record write behind a structural signature: inline appMenu
		// literals produce a new identity every render, and writing the apps
		// slice re-renders whole-slice selectors — dispatching on identity alone
		// loops (SimpleText/PDFViewer regression, see 7687143). Functions are
		// stripped so closure churn doesn't count as a structural change.
		const signature = JSON.stringify(appMenu, (_key, value) =>
			typeof value === "function" ? undefined : value,
		);
		if (signature !== lastMenuBarSignatureRef.current) {
			lastMenuBarSignatureRef.current = signature;
			desktopEventDispatch({
				type: "ClassicyWindowSetMenuBar",
				app: { id: appId },
				windowId: id,
				menuBar: appMenu,
			});
		}
		// The window holding the bar: the focused one, or the front app's last
		// accessed one while a floating extension window holds the focus flag.
		// A closed window never publishes (it can stay mounted when closed).
		const holdsBar =
			!ws.closed &&
			(ws.focused ||
				(frontAppId === appId && currentApp?.lastAccessedWindowId === id));
		// An extension's window or a modal with an empty menu leaves the bar
		// alone: under a modal the bar keeps the front app's menus, dimmed.
		const leavesBar =
			appMenu.length === 0 && (currentApp?.extension === true || modal);
		if (holdsBar && !leavesBar) {
			desktopEventDispatch({
				type: "ClassicyWindowMenu",
				menuBar: appMenu,
				app: { id: appId },
			});
		}
	}, [
		ws.focused,
		ws.closed,
		appMenu,
		appId,
		id,
		desktopEventDispatch,
		frontAppId,
		currentApp?.lastAccessedWindowId,
		currentApp?.extension,
		modal,
	]);

	// Updated every render so the stable document listeners always see fresh state.
	docMoveHandlerRef.current = (e: globalThis.MouseEvent) => {
		if (endMissedRelease(e)) return;
		promoteDragIfNeeded(e.clientX, e.clientY);
		if (!isDraggingRef.current && !isResizingRef.current) return;
		// Skip when mouse is still inside the window — the React onMouseMove
		// handler covers that, emits included, so each move reports once.
		if (windowRef.current?.contains(e.target as Node)) return;

		if (isResizingRef.current) {
			applyResize(e.clientX, e.clientY);
			emit("change", { kind: "resize" });
		}

		if (isDraggingRef.current) {
			emit("change", { kind: "move" });
			followDrag(e.clientX, e.clientY);
		}
	};

	// Every release (the document hears those on the window too, after
	// stopChangeWindow), or the pointer stream lost.
	docUpHandlerRef.current = (lost, point) => {
		stopWatchingPointerStream();
		pendingDragRef.current = false;
		if (!isDraggingRef.current && !isResizingRef.current) {
			moveGestureRef.current = null;
			return;
		}
		const wasResizing = isResizingRef.current;
		const wasDragging = isDraggingRef.current;
		userRepositionedRef.current = true;
		isDraggingRef.current = false;
		isResizingRef.current = false;
		endOutline();

		emit("dragEnd", { kind: wasResizing ? "resize" : "move", lost });
		setActive();
		if (wasResizing || ws.resizing) {
			endResize();
		}
		if (pendingSizeRef.current) {
			setSize(pendingSizeRef.current);
			pendingSizeRef.current = null;
		}
		setDragging(false);
		setMoving(
			false,
			wasDragging
				? endMoveGesture(point)
				: resizedPosition(wsPositionRef.current),
		);
	};

	// Where a resize leaves the window: the position its outline took (an
	// edge the grow box moved), else where it is drawn.
	const resizedPosition = (fallback: [number, number]): [number, number] => {
		const position = resizePositionRef.current;
		resizePositionRef.current = null;
		return position ?? drawnPosition(fallback);
	};

	// The move's feedback with the pointer at this point: the window itself
	// carried there, or, under the outline feedback, its outline, drawn while
	// the pointer is inside the drag's bounds and gone outside them (the
	// window stays where it is until the release).
	const followDrag = (clientX: number, clientY: number) => {
		const position = draggedPosition(clientX, clientY);
		const outline = outlineRef.current;
		if (!outline) {
			setMoving(true, position);
			return;
		}
		const gesture = moveGestureRef.current;
		outline.place(
			gesture &&
				isClassicyPointInWindowDragBounds([clientX, clientY], gesture.bounds)
				? position
				: null,
			outlineSizeRef.current,
		);
	};

	// The window's own left/top as it is drawn: its rectangle, counted from
	// the corner its position counts from (its containing block's: the
	// desktop's, which is the viewport's for a full-page desktop only).
	const drawnPosition = (fallback: [number, number]): [number, number] => {
		const el = windowRef.current;
		const rect = el?.getBoundingClientRect();
		if (!el || !rect) return [fallback[0], fallback[1]];
		const [originX, originY] = classicyContainingBlockOrigin(el);
		return [rect.left - originX, rect.top - originY];
	};

	// Arms a move at the pressed point (`pressed` false: a move with no press
	// of this mount behind it, which carries the window by its corner).
	const armMoveGesture = (clientX: number, clientY: number, pressed = true) => {
		const el = windowRef.current;
		const rect = pressed ? el?.getBoundingClientRect() : undefined;
		const [originX, originY] = classicyContainingBlockOrigin(el);
		const origin: [number, number] = [ws.position[0], ws.position[1]];
		const gesture = {
			origin,
			grab: [
				(rect ? clientX - rect.left : 0) + originX,
				(rect ? clientY - rect.top : 0) + originY,
			] as [number, number],
			// Four pixels under the menu bar as it is drawn, which is not
			// always the band `menuBarHeight` keeps windows clear of.
			bounds: classicyWindowDragBounds(
				classicyDesktopBox(el),
				classicyScreenMenuBarUnderside(el, menuBarHeight),
			),
			last: origin,
		};
		moveGestureRef.current = gesture;
		return gesture;
	};

	// Where the move puts the window with the pointer at this point: with it
	// inside the drag's bounds, and back where the move found it outside them
	// (Mac OS 8.1's DragWindow, `ClassicyWindowDrag.internal.ts`).
	const draggedPosition = (
		clientX: number,
		clientY: number,
	): [number, number] => {
		const gesture =
			moveGestureRef.current ?? armMoveGesture(clientX, clientY, false);
		gesture.last = classicyDraggedWindowPosition(
			[clientX, clientY],
			gesture.grab,
			gesture.origin,
			gesture.bounds,
		);
		return gesture.last;
	};

	// Ends the move: the window stays where the pointer was let go, by the
	// same rule (let go outside the bounds, it is back where the move found
	// it), or, with no point (the pointer stream lost), where the move last
	// put it.
	const endMoveGesture = (point?: [number, number]): [number, number] => {
		const gesture = moveGestureRef.current;
		moveGestureRef.current = null;
		if (!gesture) return drawnPosition(wsPositionRef.current);
		return point
			? classicyDraggedWindowPosition(
					point,
					gesture.grab,
					gesture.origin,
					gesture.bounds,
				)
			: gesture.last;
	};

	// A move that says no button is down while a press is being followed: the
	// release was missed, and the move is taken as the release, there.
	const endMissedRelease = (e: globalThis.MouseEvent): boolean => {
		if (!isClassicyPressReleaseMissed(e)) return false;
		if (
			!pendingDragRef.current &&
			!isDraggingRef.current &&
			!isResizingRef.current
		)
			return false;
		docUpHandlerRef.current(true, [e.clientX, e.clientY]);
		return true;
	};

	// Both resize move handlers: the size from the corner opposite the grow
	// box (the rect measured on press, not the store position) and, for any
	// grow box but bottom-right, the left/top that keep that corner in place.
	const applyResize = (clientX: number, clientY: number) => {
		const corner = layout.window.growBoxCorner;
		const { size, position } = computeClassicyWindowResize(
			corner,
			resizeRectRef.current,
			classicyPointWithinDesktop([clientX, clientY], resizeBoundsRef.current),
			chromeRef.current,
			resizeInsetRef.current ??
				readClassicyThemeVar(
					"--window-resize-inset",
					undefined,
					windowRef.current,
				),
			// The minimum windowStyle draws, so the moved edge stops there.
			[drawnMinimumSize[0], ws.collapsed ? 0 : drawnMinimumSize[1]],
			// The floor, where the gesture's rectangle is measured: from the
			// corner the window's position counts from.
			[
				resizeOriginRef.current[0] + windowViewportFloor(menuBarHeight)[0],
				resizeOriginRef.current[1] + windowViewportFloor(menuBarHeight)[1],
			],
			resizeSmallestRef.current,
			resizeLimitRef.current,
		);
		pendingSizeRef.current = size;
		const el = windowRef.current;
		if (!el) return;
		const outline = outlineRef.current;
		if (outline) {
			// The grow image of the new size, drawn as the window would be
			// (at least its minimum), the window keeping its own until the
			// release.
			const at: [number, number] =
				corner === "bottom-right"
					? [wsPositionRef.current[0], wsPositionRef.current[1]]
					: [
							position[0] - resizeOriginRef.current[0],
							position[1] - resizeOriginRef.current[1],
						];
			resizePositionRef.current = at;
			outline.place(at, [
				Math.max(size[0], drawnMinimumSize[0]) + chromeRef.current[0],
				Math.max(size[1], drawnMinimumSize[1]) + chromeRef.current[1],
			]);
			return;
		}
		el.style.width = `${size[0]}px`;
		el.style.height = `${size[1]}px`;
		if (corner !== "bottom-right") {
			el.style.left = `${position[0] - resizeOriginRef.current[0]}px`;
			el.style.top = `${position[1] - resizeOriginRef.current[1]}px`;
		}
	};

	const startResizeWindow = (e: MouseEvent<HTMLDivElement>) => {
		e.preventDefault();
		capturePressPointer(e);
		track("resize", { type: "ClassicyWindow", ...analyticsArgs });
		const rect = windowRef?.current?.getBoundingClientRect();
		const left = rect?.left ?? 0;
		const top = rect?.top ?? 0;
		// The gesture's rectangle is the viewport's; the window's position
		// counts from its containing block's corner.
		resizeOriginRef.current = classicyContainingBlockOrigin(windowRef.current);
		const startPosition: [number, number] = [
			left - resizeOriginRef.current[0],
			top - resizeOriginRef.current[1],
		];
		wsPositionRef.current = startPosition;
		resizeRectRef.current = {
			left,
			top,
			right: rect?.right ?? 0,
			bottom: rect?.bottom ?? 0,
		};
		chromeRef.current = windowRef.current
			? classicyWindowChromeSize(windowRef.current)
			: [0, 0];
		resizeSmallestRef.current = windowRef.current
			? classicyWindowSmallestSize(windowRef.current, chromeRef.current)
			: [0, 0];
		resizeBoundsRef.current = classicyDesktopBox(windowRef.current);
		{
			const bounds = resizeBoundsRef.current;
			const [shadowX, shadowY] = windowRef.current
				? classicyWindowShadowReach(windowRef.current)
				: [0, 0];
			const margin = readClassicyThemeVar(
				"--window-zoom-margin",
				undefined,
				windowRef.current,
			);
			resizeLimitRef.current = [
				bounds.left + bounds.width - shadowX - margin,
				bounds.top + bounds.height - shadowY - margin,
			];
		}
		// Read once per gesture: the mousemove handlers use the ref, so a
		// drag never forces a style read per move.
		resizeInsetRef.current = readClassicyThemeVar(
			"--window-resize-inset",
			undefined,
			windowRef.current,
		);
		isResizingRef.current = true;
		resizePositionRef.current = null;
		endOutline();
		if (dragFeedback === "outline" && windowRef.current)
			outlineRef.current = startClassicyWindowOutline(
				windowRef.current,
				"grow",
				layout.window.growBoxCorner,
			);
		watchPointerStream();
		desktopEventDispatch({
			type: "ClassicyWindowPosition",
			app: {
				id: appId,
			},
			window: ws,
			position: startPosition,
		});
		// Seed the gesture with the size the window is drawn at, in the same
		// (content) box its inline width/height use — clientWidth would add the
		// frame padding and make the window jump on mousedown (#291).
		const applied = appliedWindowSize();
		const startSize: [number, number] = [
			applied?.[0] || resolvedSize[0],
			applied?.[1] || resolvedSize[1],
		];
		setResize(true, startSize);
		setZoom(false, true, "resize");
		setSize(startSize);
		emit("dragStart", { kind: "resize" });
	};

	const startMoveWindow = (e: MouseEvent<HTMLDivElement>) => {
		e.preventDefault();
		if (fixedModal) {
			// A fixed modal dialog box (an alert, or `movable={false}`) never moves
			return;
		}
		capturePressPointer(e);
		// Only arm a potential drag; it becomes a real drag once the pointer
		// travels past dragThreshold (see promoteDragIfNeeded). A bare click
		// must not enter drag state so double-click can collapse the window.
		armMoveGesture(e.clientX, e.clientY);
		dragStartPointRef.current = [e.clientX, e.clientY];
		pendingDragRef.current = true;
		watchPointerStream();
	};

	// #270: a title-bar click on the ALREADY-focused window is no focus
	// transition, so the window takes its keyboard focus back here (e.g.
	// after a menu click left the document body focused). An unfocused
	// window gets it from the focused-transition effect once the click
	// focuses it.
	const onTitleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
		startMoveWindow(e);
		if (ws.focused && !modal) restoreKeyboardFocus();
		// An inactive window comes forward at the press on its title bar, and
		// then drags (8.1 and 8.5).
		if (e.button === 0) activateAtPress();
	};

	const promoteDragIfNeeded = (clientX: number, clientY: number) => {
		if (!pendingDragRef.current) return;
		const distance = Math.hypot(
			clientX - dragStartPointRef.current[0],
			clientY - dragStartPointRef.current[1],
		);
		if (distance < dragThreshold) return;
		pendingDragRef.current = false;
		isDraggingRef.current = true;
		track("move", { type: "ClassicyWindow", ...analyticsArgs });
		// Under the outline feedback the window stays where it is while its
		// outline follows the pointer, from this first move on.
		endOutline();
		const el = windowRef.current;
		if (dragFeedback === "outline" && el) {
			const box = el.getBoundingClientRect();
			outlineSizeRef.current = [box.width, box.height];
			outlineRef.current = startClassicyWindowOutline(el, "drag");
		}
		if (outlineRef.current) {
			followDrag(clientX, clientY);
		} else {
			// Move to the pointer-derived position immediately: the mousemove
			// handlers still see stale (pre-drag) store state during this
			// event, so a drag delivered in a single fast mousemove would
			// otherwise be lost.
			desktopEventDispatch({
				type: "ClassicyWindowMove",
				app: {
					id: appId,
				},
				window: ws,
				moving: true,
				position: draggedPosition(clientX, clientY),
			});
		}
		emit("dragStart", { kind: "move" });
		setDragging(true);
	};

	const changeWindow = (e: MouseEvent<HTMLDivElement>) => {
		if (endMissedRelease(e.nativeEvent)) return;
		promoteDragIfNeeded(e.clientX, e.clientY);
		// Only prevent default when actually moving/resizing — unconditional
		// preventDefault() on mousemove breaks native range-input thumb dragging.
		if (ws.resizing || ws.dragging || ws.moving) {
			e.preventDefault();
			setActive(e);
		}

		// Only a press in this mount resizes: a persisted `resizing` left over
		// from a reload has no measured rect to anchor on.
		if (ws.resizing && isResizingRef.current) {
			applyResize(e.clientX, e.clientY);
			emit("change", { kind: "resize" });
		}

		if (ws.dragging) {
			emit("change", { kind: "move" });
			followDrag(e.clientX, e.clientY);
		}
	};

	const stopChangeWindow = (e: MouseEvent<HTMLDivElement>) => {
		// Bound to onMouseUp on the window ROOT, so this runs on every release
		// anywhere in the window -- most of which are plain clicks, not gestures.
		// Report only a gesture that actually happened, or "halt" degenerates
		// into "clicked" (it was 24% of all analytics volume in production).
		// Gate on the refs rather than ws.*: ws is the store's async echo, while
		// isDraggingRef is set only past dragThreshold and isResizingRef only on
		// resize start -- the same signal docUpHandlerRef already trusts. Both
		// are cleared further down, so this must stay above that reset.
		if (isDraggingRef.current || isResizingRef.current) {
			track("halt", { type: "ClassicyWindow", ...analyticsArgs });
			userRepositionedRef.current = true;
		}
		// Only prevent default when actually stopping a drag or resize.
		// Unconditional preventDefault() breaks Safari's native range input
		// release, causing the page to freeze after slider interactions.
		if (ws.resizing || ws.dragging || ws.moving) {
			e.preventDefault();
			emit("dragEnd", {
				kind: isResizingRef.current || ws.resizing ? "resize" : "move",
				lost: false,
			});
		}
		const wasResizing = isResizingRef.current;
		const wasDragging = isDraggingRef.current;
		// Clear refs so the document-level mouseup handler knows this event
		// was already handled by the element and skips double-processing.
		pendingDragRef.current = false;
		isDraggingRef.current = false;
		isResizingRef.current = false;
		endOutline();
		setActive();
		// Most releases are plain clicks: they must not write a size at all, or
		// the store drifts from the size the window is actually drawn at (#291).
		if (wasResizing || ws.resizing) {
			endResize();
		}
		if (pendingSizeRef.current) {
			setSize(pendingSizeRef.current);
			pendingSizeRef.current = null;
		}
		setDragging(false);
		// A move ends where the pointer is let go, by the drag's own rule; a
		// resize stores the window where it is drawn. A plain click stores
		// the record's own place, never the drawn one: a window the desktop
		// holds back while it is smaller is drawn somewhere else than it is
		// stored, and returns to its stored place when the desktop grows.
		if (wasDragging) {
			setMoving(false, endMoveGesture([e.clientX, e.clientY]));
		} else {
			moveGestureRef.current = null;
			setMoving(
				false,
				wasResizing || ws.resizing
					? resizedPosition(ws.position as [number, number])
					: ((currentWindow?.position ?? ws.position) as [number, number]),
			);
		}
	};

	const setDragging = (toDrag: boolean) => {
		desktopEventDispatch({
			type: "ClassicyWindowDrag",
			dragging: toDrag,
			app: {
				id: appId,
			},
			window: ws,
		});
	};

	const setMoving = (
		toMove: boolean,
		toPosition: [number, number] = [0, 0],
	) => {
		desktopEventDispatch({
			type: "ClassicyWindowMove",
			moving: toMove,
			position: toPosition,
			app: {
				id: appId,
			},
			window: ws,
		});
	};

	// Visual active state — distinct from programmatic focus (ws.focused). Tool
	// palettes (windowType "utility") are floating windows: they always show
	// their active chrome and never render the washed-out inactive treatment,
	// even while the document window owns focus and the menu bar. Focus itself
	// (ws.focused, menu-bar ownership, ClassicyWindowFocus) is left untouched, so
	// a palette is never programmatically the focused window.
	const isActive = useCallback(() => {
		return windowType === "utility" || ws.focused;
	}, [ws.focused, windowType]);

	const front = modal || isActive();

	const appearance = useClassicyAppearance(
		"Window",
		{
			collapsed: ws.collapsed,
			active: front,
			inactive: !front,
			dragging: ws.moving,
		},
		windowRef,
	);
	const { emit } = appearance;

	const setActive = useCallback(
		(_e?: MouseEvent<HTMLDivElement>) => {
			// A floating window under a newer floating sibling is raised by a
			// click even though it is already focused.
			const raisesFloating =
				floatingRank >= 0 && floatingRank < floatingCount - 1;
			if (ws.focused && raisesFloating) {
				desktopEventDispatch({
					type: "ClassicyWindowFocus",
					app: { id: appId, appMenu: appMenu },
					window: ws,
				});
			}
			if (!ws.focused) {
				// Inside the guard so "focus" means the window BECAME focused.
				// The root binds both onMouseUp (which calls setActive) and
				// onClick (which calls it again), so tracking above this line
				// billed one ordinary click as two focus events -- and kept
				// firing for clicks in a window that was already focused.
				track("focus", { type: "ClassicyWindow", ...analyticsArgs });
				emit("focus", withClassicyAppearanceInput());
				desktopEventDispatch({
					type: "ClassicyWindowFocus",
					app: {
						id: appId,
						appMenu: appMenu,
					},
					window: ws,
				});
			}
		},
		[
			ws,
			appId,
			appMenu,
			desktopEventDispatch,
			track,
			analyticsArgs,
			emit,
			floatingRank,
			floatingCount,
		],
	);

	// Brings the window forward at a press: focused, its application in
	// front (a focused window of an application behind is brought forward
	// too). Mac OS 8.1 and 8.5 activate a window at the press on it, before
	// any movement (the window-core report, round 3).
	const activateAtPress = () => {
		if (!ws.focused) {
			setActive();
			return;
		}
		if (isFrontApp) return;
		desktopEventDispatch({
			type: "ClassicyWindowFocus",
			app: { id: appId, appMenu: appMenu },
			window: ws,
		});
	};

	// The first click in a document window that is not the active one only
	// brings it forward (ClassicyWindowFirstClick.internal.ts). Floating
	// windows, utility windows and modals keep their own rules.
	const firstClickRef = useRef<ClassicyWindowFirstClickState>({
		inactive: false,
		activate: () => {},
	});
	firstClickRef.current = {
		inactive:
			!ws.closed &&
			!modal &&
			windowType !== "utility" &&
			!isFloatingWindow &&
			!(ws.focused && isFrontApp),
		activate: activateAtPress,
		clickThrough,
	};
	useClassicyWindowFirstClick(windowNode, firstClickRef);

	useEffect(() => {
		// This ensures that once a window has opened it becomes the focus.
		// setActive();
		if (modal && type === "error" && playAlertSound) {
			player({ type: "ClassicySoundPlayError" });
		}
	}, [modal, player, type, playAlertSound]);

	const toggleCollapse = () => {
		if (collapsable) {
			setCollapse(!ws.collapsed);
		}
	};

	// #206: Option-click collapses (or expands) every open window at once. The
	// current window's collapsed state decides the direction for all of them.
	const collapseOrExpandAll = (toCollapse: boolean) => {
		if (typeof useAppManager.getState !== "function") {
			// Test/mocked store without a real Zustand instance — fall back to self.
			setCollapse(toCollapse);
			return;
		}
		const apps = useAppManager.getState().System.Manager.Applications.apps;
		// Once, from the clicked window, for every window it collapses.
		emit(
			toCollapse ? "collapse" : "expand",
			withClassicyAppearanceInput({ all: true }),
		);
		Object.entries(apps).forEach(([appKey, app]) => {
			listAppWindows(app).forEach((w) => {
				if (w.closed) return;
				if (w.collapsed === toCollapse) return;
				// #278: other windows that opted out of collapsing (no collapse
				// box to undo it) and modal dialogs are left as they are. The
				// clicked window itself is exempt — its own collapse box is what
				// was clicked, so its behavior is unchanged.
				const isClicked = appKey === appId && w.id === id;
				if (!isClicked && (w.collapsable === false || w.modal)) return;
				desktopEventDispatch({
					type: toCollapse ? "ClassicyWindowCollapse" : "ClassicyWindowExpand",
					window: w,
					app: { id: appKey },
				});
			});
		});
	};

	// #206: the collapse box. Option-click collapses/expands ALL windows.
	const onCollapseBoxClick = (e: MouseEvent<HTMLDivElement>) => {
		if (e.altKey) {
			collapseOrExpandAll(!ws.collapsed);
			return;
		}
		toggleCollapse();
	};

	const setCollapse = (toCollapse: boolean) => {
		if (toCollapse) {
			track("collapse", { type: "ClassicyWindow", ...analyticsArgs });
			setZoom(false, true, "collapse");
			emit("collapse", withClassicyAppearanceInput());
			desktopEventDispatch({
				type: "ClassicyWindowCollapse",
				window: ws,
				app: {
					id: appId,
				},
			});
		} else {
			track("expand", { type: "ClassicyWindow", ...analyticsArgs });
			emit("expand", withClassicyAppearanceInput());
			desktopEventDispatch({
				type: "ClassicyWindowExpand",
				window: ws,
				app: {
					id: appId,
				},
			});
		}
	};

	const toggleZoom = () => {
		setActive();
		if (zoomable) {
			applyZoom(!ws.zoomed);
		}
	};

	// `onZoomBox`: the zoom box sets the owner's option instead of zooming;
	// the package still hears a zoom (its sound).
	const pressZoomBox = (keys: ClassicyZoomBoxKeys) => {
		setActive();
		if (!zoomable || !onZoomBox) return;
		const grew = onZoomBox(keys);
		emit("zoom", withClassicyAppearanceInput({ zoomed: grew, cause: "zoom" }));
	};

	// #208: compute the "standard state" rect the window zooms to. `full` fills
	// the available desktop; `horizontal`/`vertical` grow a single axis and keep
	// the other at its current value.
	const computeStandardRect = (): {
		position: [number, number];
		size: [number, number];
	} => {
		const margin = readClassicyThemeVar(
			"--window-zoom-margin",
			undefined,
			windowRef.current,
		);
		// The desktop the window is on (its padding box; the viewport with
		// none laid out), not the page's first.
		const el = windowRef.current;
		const { width: dw, height: dh } = classicyDesktopBox(el);
		// Every size returned here is applied as the window's content-box
		// width/height, so the desktop's outer room loses the window's chrome
		// first, and the current size is the content size, not the rect (#291).
		const [chromeW, chromeH] = el ? classicyWindowChromeSize(el) : [0, 0];
		// The room a zoom fills: the Window Manager's default standard state,
		// "the entire gray region on the main screen, minus a three-pixel
		// border on all sides" (Inside Macintosh: Macintosh Toolbox
		// Essentials, "The Window State Data Record"), the gray region being
		// the desktop under the menu bar as it is drawn. The border counts the
		// window's drop shadow: Mac OS 8.5's Note Pad zoomed to the frame
		// (3,23)-(635,475), its shadow at x 636 and y 476, three pixels from
		// every edge and under the 20-row bar (the window-core report, round
		// 3). `--window-zoom-margin` is the border.
		const roomTop = classicyScreenMenuBarUnderside(el, menuBarHeight) + margin;
		const shadow = el ? classicyWindowShadowReach(el) : [0, 0];
		const stdW = Math.max(
			resolvedMinimumSize[0],
			dw - margin * 2 - shadow[0] - chromeW,
		);
		const stdH = Math.max(
			resolvedMinimumSize[1],
			dh - roomTop - margin - shadow[1] - chromeH,
		);

		// The axis a one-way zoom keeps is the size the window already applies,
		// so it is carried over exactly rather than re-measured.
		const [curW, curH] = appliedWindowSize() ?? resolvedSize;
		const [drawnLeft, drawnTop] = drawnPosition(
			ws.position as [number, number],
		);
		const curLeft = Math.round(drawnLeft);
		const curTop = Math.round(drawnTop);

		if (zoomMode === "horizontal") {
			return { position: [margin, curTop], size: [stdW, curH] };
		}
		if (zoomMode === "vertical") {
			return {
				position: [curLeft, roomTop],
				size: [curW, stdH],
			};
		}

		// Full zoom targets the "standard state" — the size best suited to the
		// content — NOT the whole screen (HIGOS8 Ch.5, p.104). Prefer an explicit
		// idealSize (a content-box size, like initialSize); otherwise fit the
		// current content (its inner scroll extent plus what surrounds it); fall
		// back to filling the desktop only when no usable measurement is
		// available. Everything is clamped to [min, desktop].
		const clamp = (v: number, lo: number, hi: number) =>
			Math.min(Math.max(v, lo), Math.max(lo, hi));
		let targetW = stdW;
		let targetH = stdH;
		if (idealSize) {
			// Percentages count from the room a zoom fills on the window's own
			// desktop, so ["100%", "100%"] is the whole of it: the
			// screen-filling standard state (SimpleText's). Unrounded, so 100%
			// is the room exactly, as a fill is.
			const ofRoom = (dim: ClassicyWindowSizeDimension, room: number) =>
				typeof dim === "number"
					? dim
					: (Number.parseFloat(dim) / 100) * room || 0;
			const [iw, ih] = [ofRoom(idealSize[0], stdW), ofRoom(idealSize[1], stdH)];
			targetW = clamp(iw, resolvedMinimumSize[0], stdW);
			targetH = clamp(ih, resolvedMinimumSize[1], stdH);
		} else {
			const inner = el?.querySelector<HTMLElement>(
				".classicyWindowContentsInner",
			);
			if (el && inner) {
				// Everything in the window's content box around the inner
				// scroller (title bar, headers, scroll bars), measured against the
				// same layout pass as inner.clientWidth/Height.
				// Rounded: the extents are whole pixels, and the measurement
				// carries the layout's sub-pixel error (649.994 for 650).
				const [drawnW, drawnH] = classicyWindowContentSize(el);
				const fitW = Math.round(
					inner.scrollWidth + (drawnW - inner.clientWidth),
				);
				const fitH = Math.round(
					inner.scrollHeight + (drawnH - inner.clientHeight),
				);
				if (Number.isFinite(fitW) && fitW > 0) {
					targetW = clamp(fitW, resolvedMinimumSize[0], stdW);
				}
				if (Number.isFinite(fitH) && fitH > 0) {
					targetH = clamp(fitH, resolvedMinimumSize[1], stdH);
				}
			}
		}
		return {
			position: [margin, roomTop],
			size: [targetW, targetH],
		};
	};

	// Flip the zoom flag (+ zoom event/track) without touching geometry. Used
	// both by the zoom toggle and by resize/collapse, which clear the flag
	// without restoring the remembered user state. `cause` tells a package
	// which: the zoom event fires wherever the zoom sound plays (Platinum's
	// hooks play it), collapse and resize-start included, and only
	// `cause: "zoom"` is the zoom box.
	const setZoomFlag = (
		toZoom: boolean,
		playSound: boolean = true,
		cause: "zoom" | "collapse" | "resize" = "zoom",
	) => {
		if (ws.collapsed) {
			setCollapse(false);
		}
		if (playSound) {
			emit("zoom", withClassicyAppearanceInput({ zoomed: toZoom, cause }));
		}
		track(toZoom ? "zoom" : "minimize", {
			type: "ClassicyWindow",
			...analyticsArgs,
		});
		desktopEventDispatch({
			type: "ClassicyWindowZoom",
			zoomed: toZoom,
			window: ws,
			app: {
				id: appId,
			},
		});
	};

	// #208: standard-state vs user-state. Remember the user's rect before zoom
	// and restore it on un-zoom.
	const applyZoom = (toZoom: boolean) => {
		if (toZoom) {
			userStateRef.current = {
				position: [ws.position[0], ws.position[1]],
				size: [size[0], size[1]],
			};
			const standard = computeStandardRect();
			setZoomFlag(true);
			setSize(standard.size);
			// Persist the size the window is now drawn at — clicks no longer
			// write one as a side effect (#291).
			setResize(false, standard.size);
			setMoving(false, standard.position);
		} else {
			setZoomFlag(false);
			const previous = userStateRef.current;
			if (previous) {
				setSize(previous.size);
				setResize(false, previous.size);
				setMoving(false, previous.position);
				userStateRef.current = null;
			}
		}
	};

	// Backward-compatible alias: earlier callers used `setZoom(false)` purely to
	// clear the zoomed flag (resize/collapse), never to restore a rect.
	const setZoom = setZoomFlag;

	const onContextMenuHandler = (e: MouseEvent<HTMLDivElement>) => {
		if (e.defaultPrevented) return;
		// Claim the right-click: neither the desktop menu nor the native
		// browser menu may appear over a window.
		e.preventDefault();
		e.stopPropagation();
		setActive();
		const items = contextMenu ?? currentApp?.contextMenu;
		track("contextMenu", {
			type: "ClassicyWindow",
			show: !!items,
			...analyticsArgs,
		});
		if (items && items.length > 0) {
			showContextMenu(items, [e.clientX, e.clientY]);
		}
	};

	// The size the window's inline width/height apply. A known size is used
	// as-is; only an "auto" (0) dimension is measured off the DOM, because a
	// measurement picks up the browser's sub-pixel layout rounding (#291).
	const appliedWindowSize = (): [number, number] | undefined => {
		if (size[0] && size[1]) return size;
		if (!windowRef.current) return undefined;
		const measured = classicyWindowContentSize(windowRef.current);
		return [size[0] || measured[0], size[1] || measured[1]];
	};

	// `nextSize` is in the window's content box (what its inline width/height
	// apply); omitted, the window's applied size is used (#291).
	const setResize = (toResize: boolean, nextSize?: [number, number]) => {
		// Guard where the size is read, not in the SCSS: while collapsed, the
		// window's DOM height is forced to the collapsed title-bar height — 15 px,
		// or 6 px for a utility window — by `.classicyWindow.collapsed`
		// (ClassicyWindow.scss; G 2.2 names that height
		// `--window-collapsed-height`), so a measurement here
		// would persist that collapsed height as the window's real size.
		// Skipping the dispatch entirely while collapsed leaves the last
		// expanded size in the store untouched, so it survives a
		// collapse/expand cycle intact.
		if (!resizable || ws.collapsed) return;
		const resolved = nextSize ?? appliedWindowSize();
		if (!resolved) return;
		desktopEventDispatch({
			type: "ClassicyWindowResize",
			resizing: toResize,
			window: ws,
			size: resolved,
			app: {
				id: appId,
			},
		});
	};

	// Ends a resize gesture with the size the window is about to be drawn at:
	// the last pointer-derived size (already written to the inline style), or,
	// for a gesture that never moved, its current applied size.
	const endResize = () => {
		setResize(false, pendingSizeRef.current ?? undefined);
	};

	// #236: onBeforeClose is a veto, not a notification — it runs first, and a
	// `false` (sync or resolved) result stops everything below it: no sound, no
	// analytics, no ClassicyWindowClose dispatch, no onCloseFunc. setActive()
	// still runs unconditionally first, matching the pre-existing behavior of
	// focusing a window before closing it (including when the close is later
	// vetoed — the window ends up focused, which is the right state for the
	// user to act on whatever the veto is asking about).
	const finishClose = () => {
		track("close", { type: "ClassicyWindow", show: true, ...analyticsArgs });
		// The close box (a click, Return or Space) or a modal's Escape.
		emit("close", withClassicyAppearanceInput());
		desktopEventDispatch({
			type: "ClassicyWindowClose",
			app: {
				id: appId,
			},
			window: ws,
		});
		if (typeof onCloseFunc === "function") {
			onCloseFunc(id);
		}
	};

	const close = () => {
		setActive();
		if (typeof onBeforeClose !== "function") {
			finishClose();
			return;
		}
		const result = onBeforeClose(id);
		if (
			typeof result === "object" &&
			result !== null &&
			typeof (result as Promise<boolean>).then === "function"
		) {
			void (result as Promise<boolean>).then((proceed) => {
				if (proceed) finishClose();
			});
			return;
		}
		if (result) finishClose();
	};

	// #194/#197: a modal window dismisses on Escape / Command-period (Cancel).
	// Closable modals close; a fixed modal with no close box just beeps.
	const onModalCancel = () => {
		if (closable) {
			close();
		} else {
			player({ type: "ClassicySoundPlayError" });
		}
	};

	// #197: clicking outside a modal (on the scrim) beeps and does nothing else.
	const onModalScrimClick = (e: MouseEvent<HTMLDivElement>) => {
		e.preventDefault();
		e.stopPropagation();
		player({ type: "ClassicySoundPlayError" });
	};

	// #194/#197: modal windows trap Tab focus within themselves and bind the
	// dialog-wide Cancel equivalent. Scoped to this window so stacked modals
	// don't cross-fire.
	useFocusTrap({
		ref: windowRef,
		enabled: modal,
		autoFocus: modal,
		initialFocusRef,
	});
	useKeyboardEquivalents({
		enabled: modal,
		targetRef: windowRef,
		onCancel: modal ? onModalCancel : undefined,
	});

	const windowStyle = useMemo(
		() => ({
			width: size[0] === 0 ? "auto" : size[0],
			// Collapsed: no inline height, so `.collapsed` (ClassicyWindow.scss)
			// sizes the window to its title bar by the cascade alone.
			height: ws.collapsed ? undefined : size[1] === 0 ? "auto" : size[1],
			left: ws.position[0],
			top: ws.position[1],
			minWidth: drawnMinimumSize[0],
			minHeight: ws.collapsed ? 0 : drawnMinimumSize[1],
			// The caps keep the window's ink (its frame and drop shadow,
			// `frameReach`) inside the desktop, the zoom margin
			// (`--window-zoom-margin`) clear of its right and bottom edges, as a
			// zoom's standard state leaves them, so a zoom is drawn at the size
			// it stores and a window opened under the menu bar's band, or left
			// taller than a desktop that shrank, still shows its frame and grow
			// box. The height reaches from the window's top, but never less
			// than the stylesheet's cap (`--window-max-height-reserve`), so a
			// window dragged low is not squashed below it; the width likewise
			// from its left, never less than a full zoom's width, so a window
			// dragged right is not squashed below that. A resize stores no more
			// than these (`computeClassicyWindowResize`'s `limit`).
			...(ws.collapsed
				? {}
				: {
						maxHeight: `max(calc(100% - var(--window-max-height-reserve)), calc(100% - ${ws.position[1]}px - ${frameReach[1]}px - var(--window-zoom-margin)))`,
						maxWidth: `max(calc(100% - ${frameReach[0]}px - var(--window-zoom-margin) - var(--window-zoom-margin)), calc(100% - ${ws.position[0]}px - ${frameReach[0]}px - var(--window-zoom-margin)))`,
					}),
			// Inside the floating layer (356, above the palettes and the
			// Control Strip, under the modal bands): the window's recency rank
			// among every extension's floating windows. See `floatingLayerOf`.
			...(floatingRank >= 0
				? { zIndex: floatingRank + 1, pointerEvents: "auto" as const }
				: {}),
		}),
		[
			floatingRank,
			size[0],
			size[1],
			ws.collapsed,
			ws.position[0],
			ws.position[1],
			drawnMinimumSize[0],
			drawnMinimumSize[1],
			frameReach[0],
			frameReach[1],
		],
	);

	const desktopRoot =
		typeof document !== "undefined"
			? (document.getElementById("classicyDesktop") ?? document.body)
			: null;

	// menuBar.placement "window": the window draws its own menus under the
	// title bar (the screen bar is headless). Utility windows and modals (Mac
	// OS 8 movable modals have no menu bar) get none, nor does a collapsed
	// window. The root's classicyWindowWithMenuBar keys the bar's height and
	// the contents' shrink without :has().
	const showsMenuBar =
		layout.menuBar.placement === "window" &&
		(appMenu?.length ?? 0) > 0 &&
		windowType !== "utility" &&
		!modal &&
		!ws.collapsed;

	// An array literal, so the class co-occurrence guard reads its classes.
	const contentsClasses = [
		!modal && !isActive()
			? dimContents
				? "classicyWindowContentsDimmed"
				: "classicyWindowContentsNotDimmed"
			: "",
		scrollable === true ? "" : "classicyWindowNoScroll",
		modal === true ? "classicyWindowContentsModal" : "classicyWindowContents",
		header ? "classicyWindowContentsWithHeader" : "",
		classicyStateClasses({ collapsed: ws.collapsed }),
	];
	const contentsStyle = backgroundColor
		? ({
				"--classicy-window-contents-bg": backgroundColor,
			} as CSSProperties)
		: undefined;
	const contentsInner = (
		<div
			className={classNames(
				"classicyWindowContentsInner",
				modal === true ? "classicyWindowContentsModalInner" : "",
				modal === true && selfPaddingClaims > 0
					? "classicyWindowContentsSelfPadded"
					: "",
				growable ? "classicyWindowContentsInnerGrow" : "",
				contentFrame && isActive() ? "classicyWindowContentsFramed" : "",
				contentFrame && !isActive()
					? "classicyWindowContentsFramed classicyWindowContentsFramedDimmed"
					: "",
			)}
		>
			{" "}
			<ClassicyWindowSelfPaddingContext.Provider value={claimSelfPadding}>
				{children}
			</ClassicyWindowSelfPaddingContext.Provider>
		</div>
	);

	const windowContent = !ws.closed && (
		// biome-ignore lint/a11y/useKeyWithClickEvents: application container captures clicks for focus
		<div
			{...appearance.attrs}
			id={[appId, id].join("_")}
			ref={setWindowElement}
			role="application"
			aria-label={title || undefined}
			// Package, then consumer, then the window's own geometry; neither
			// may set the stacking.
			style={{
				...withoutStateOwnedStyle(appearance.style),
				...withoutStateOwnedStyle(style),
				...windowStyle,
			}}
			className={classNames(
				"classicyWindow",
				windowType === "utility"
					? "classicyWindowUtility"
					: "classicyWindowDocument",
				// A utility window whose bar draws its title (`utilityTitle`):
				// a package may give that bar a height of its own, and the
				// window's collapsed height with it.
				windowType === "utility" && utilityTitle && title !== ""
					? "classicyWindowUtilityTitled"
					: "",
				appearance.className,
				isFrontApp && !isActive() ? "classicyWindowActiveApp" : "",
				windowType === "utility"
					? alwaysOnTop || isFrontApp
						? "classicyWindowFloating"
						: "classicyWindowBackgrounded"
					: "",
				// The live feedback's look; under the outline feedback the
				// window keeps its own while its outline is drawn.
				ws.resizing && dragFeedback === "live" ? "classicyWindowResizing" : "",
				modal ? "classicyWindowModal" : "",
				// Non-error modals (File Open/Save and other dialogs) stack in the
				// modal-front band, above utility/tool palettes but below error
				// alerts (classicyWindowRed). Error modals keep the red alert band.
				modal && type !== "error" ? "classicyWindowModalFront" : "",
				modal && type === "error" ? "classicyWindowRed" : "",
				// A fixed modal (HIG7 p.190: no drag region, and so no title bar
				// in System 7) as opposed to a movable one: the window the move
				// gesture refuses, an alert or `movable={false}`. Both packages
				// drop its bar; Platinum's fixed alert draws its red rings around
				// the contents instead (HIGOS8 Figure 3-5, story 0236-2f8).
				fixedModal ? "classicyWindowModalFixed" : "",
				scrollable ? "" : "classicyWindowNoScroll",
				scrollable && !showScrollBars ? "classicyWindowScrollBarsHidden" : "",
				showsMenuBar ? "classicyWindowWithMenuBar" : "",
				zoomHidden ? "classicyWindowZoomHidden" : "",
				className,
			)}
			onPointerDown={(e) => {
				pressPointerRef.current = { id: e.pointerId, target: e.target };
			}}
			onMouseMove={changeWindow}
			// Bound ONLY here, at the outermost element, rather than on the frame
			// edges/title bar/resizer too: those are all descendants, so a mouseup
			// on any of them bubbles up and would re-fire the handler a second
			// time (duplicate "halt" analytics, sound, and resize/move dispatches
			// per release). stopChangeWindow itself never reads e.target or
			// calls stopPropagation, so it doesn't matter which descendant was
			// actually released on — binding once here is behavior-preserving.
			onMouseUp={stopChangeWindow}
			onClick={setActive}
			onContextMenu={onContextMenuHandler}
		>
			{/* #205: drag the window from the narrow frame on all four sides,
					    not just the title bar. Each edge reuses the title-bar move logic. */}
			{!ws.collapsed &&
				(["top", "right", "bottom", "left"] as const).map((edge) => (
					// biome-ignore lint/a11y/noStaticElementInteractions: frame edge is a mouse-only drag handle
					<div
						key={edge}
						className={classNames(
							"classicyWindowFrameEdge",
							`classicyWindowFrameEdge-${edge}`,
						)}
						role="presentation"
						onMouseDown={startMoveWindow}
						// stopChangeWindow is bound once, on the root classicyWindow
						// element (below); mouseup here bubbles to it, so a second
						// binding on this descendant would double-invoke the handler.
					></div>
				))}
			<ClassicyWindowTitleBar
				title={title}
				icon={icon}
				hideIcon={hideIcon}
				iconVolume={iconVolume}
				variant={windowType === "utility" ? "utility" : "document"}
				utilityTitle={utilityTitle}
				modal={modal === true}
				onClose={closable ? close : undefined}
				onZoom={zoomable && !onZoomBox ? toggleZoom : undefined}
				onZoomKeys={zoomable && onZoomBox ? pressZoomBox : undefined}
				onCollapse={collapsable ? onCollapseBoxClick : undefined}
				onCollapseKey={toggleCollapse}
				onTitleMouseDown={onTitleMouseDown}
				// stopChangeWindow is bound once, on the root classicyWindow
				// element; the title's mouseup bubbles to it (see comment there).
				onTitleDoubleClick={
					doubleClickTitleToCollapse ? toggleCollapse : undefined
				}
			/>
			{showsMenuBar && appMenu && (
				<ClassicyWindowMenuBar
					appId={appId}
					windowId={id}
					menuItems={appMenu}
				/>
			)}
			{header && !ws.collapsed && (
				<div
					className={classNames(
						"classicyWindowHeader",
						headerVariant === "list" ? "classicyWindowHeaderList" : "",
						contentsHasHead ? "classicyWindowHeaderAboveHead" : "",
						isActive() ? "" : "classicyWindowHeaderDimmed",
					)}
				>
					{header}
				</div>
			)}
			{/* A modal's contents never scroll (a dialog is laid out to fit);
			    every other window scrolls in a ClassicyScrollArea, which draws
			    Classicy's own bars: both, or none (see showScrollBars). */}
			{modal === true ? (
				<div
					ref={contentsRef}
					className={classNames(contentsClasses)}
					style={contentsStyle}
				>
					{contentsInner}
				</div>
			) : (
				<ClassicyWindowActiveContext.Provider value={isActive()}>
					<ClassicyScrollArea
						className={classNames(contentsClasses)}
						style={contentsStyle}
						viewportRef={contentsRef}
						scrollable={scrollable}
						vertical={showScrollBars ? "always" : "never"}
						horizontal={showScrollBars ? "always" : "never"}
						onOverflowChange={onContentOverflow}
						onHeadChange={setContentsHasHead}
					>
						{contentsInner}
					</ClassicyScrollArea>
				</ClassicyWindowActiveContext.Provider>
			)}
			{/* #196: a Platinum placard status region pinned to the window's
					    bottom-left, to the left of the horizontal scroll bar. Hidden
					    while collapsed and kept clear of the bottom-right resizer. */}
			{placard && !ws.collapsed && (
				<div
					className={classNames(
						"classicyWindowPlacardBar",
						isActive() ? "" : "classicyWindowPlacardBarDimmed",
					)}
				>
					{placard}
				</div>
			)}
			{resizable && !ws.collapsed && (
				// biome-ignore lint/a11y/noStaticElementInteractions: resize handle is mouse-only drag target
				<div
					className={classNames(
						"classicyWindowResizer",
						isActive() ? "" : "classicyWindowResizerDimmed",
					)}
					role="presentation"
					onMouseDown={startResizeWindow}
					// stopChangeWindow is bound once, on the root classicyWindow
					// element; mouseup here bubbles to it (see comment there). Its
					// resize cursor is CSS (ClassicyWindow.scss).
				></div>
			)}
		</div>
	);

	// Only a mounted-and-open modal draws its scrim. A closed modal that stays
	// mounted (e.g. an error dialog hidden via ClassicyWindowClose rather than
	// unmounted) must drop the scrim too — otherwise the input-blocking backdrop
	// outlives the window and locks the whole page.
	if (modal && desktopRoot && !ws.closed) {
		// A hidden app's modal (the Application menu's Hide commands) is
		// portaled outside the app's hidden container, so it and its scrim
		// hide themselves, kept mounted, as the app's other windows are.
		const appHidden = currentApp?.hidden === true;
		// #197: modal windows render an input-blocking scrim; clicking it beeps.
		const modalScrim = (
			// biome-ignore lint/a11y/noStaticElementInteractions: scrim is a mouse-only backdrop
			<div
				className={classNames(
					"classicyWindowModalScrim",
					modal && type === "error" ? "classicyWindowModalScrimError" : "",
				)}
				style={appHidden ? { display: "none" } : undefined}
				role="presentation"
				onMouseDown={onModalScrimClick}
			></div>
		);
		return createPortal(
			<>
				{modalScrim}
				{appHidden && windowContent
					? cloneElement(windowContent, {
							style: {
								...(windowContent.props as { style?: CSSProperties }).style,
								display: "none",
							},
						} as { style: CSSProperties })
					: windowContent}
			</>,
			desktopRoot,
		);
	}

	// A floating window draws in the desktop's floating layer, not in place:
	// the desktop's own element when there is one (nothing is drawn until the
	// layer has committed, so the window mounts once, in it), else, outside a
	// desktop, a layer found or appended under the root.
	if (isFloatingWindow && !ws.closed) {
		const layer = floatingLayerCtx
			? floatingLayerCtx.element
			: desktopRoot && classicyFallbackFloatingLayer(desktopRoot);
		return layer ? createPortal(windowContent, layer) : null;
	}

	return <>{windowContent}</>;
};
