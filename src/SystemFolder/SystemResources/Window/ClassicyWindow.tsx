import { isClassicyWindowRestoreRect } from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates";
import type {
	ClassicyStoreSystemAppWindow,
	ClassicyStoreSystemAppWindowRect,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { useFrontAppId } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontApp";
import { isFloatingExtensionWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontAppId";
import { useSoundDispatch } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext";
import { useClassicyAppQuitMenu } from "@/SystemFolder/SystemResources/App/ClassicyAppQuitMenu";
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
	type PointerEvent as ReactPointerEvent,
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
import { useClassicyAppIdentity } from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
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
	classicyAppPalettesHidden,
	isClassicyPrimaryWindow,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import {
	getAppWindow,
	listAppWindows,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	fitClassicyWindowContents,
	useClassicyWholePixelWindow,
} from "@/SystemFolder/SystemResources/Window/useClassicyWholePixelWindow.internal";

// Pixels the pointer must travel with the button held before a title bar
// mousedown becomes a window drag; anything less is treated as a click.
const dragThreshold = 4;

import {
	classicyWindowPagePath,
	classicyWindowPageTitle,
} from "@/SystemFolder/SystemResources/Analytics/ClassicyAnalyticsPath";
import { useClassicyAnalytics } from "@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics";
import {
	classicyHasHelpAnchorWithin,
	startClassicyWhatsThis,
} from "@/SystemFolder/SystemResources/BalloonHelp/ClassicyWhatsThis.internal";
import {
	type ClassicyDesktopBox,
	classicyContainingBlockOrigin,
	classicyDesktopBox,
	classicyPointWithinDesktop,
	classicyScreenMenuBarUnderside,
	useClassicyDesktopResizeEpoch,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";
import { classicyActiveUiScale } from "@/SystemFolder/SystemResources/Desktop/ClassicyUiScale";
import { onClassicyPointerStreamLost } from "@/SystemFolder/SystemResources/File/ClassicyPointerStreamLost.internal";
import { onClassicyEscapeCancel } from "@/SystemFolder/SystemResources/Keyboard/useClassicyEscapeCancel.internal";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import { useClassicyPatternOriginElements } from "@/SystemFolder/SystemResources/PatternOrigin/ClassicyPatternOrigin.internal";
import { ClassicyScrollArea } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea";
import { ClassicySmallScrollBarsContext } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollBarSize.internal";
import { useClassicyFitsScrollBars } from "@/SystemFolder/SystemResources/ScrollArea/useClassicyFitsScrollBars";
import {
	type ClassicyTaskbarBandArg,
	classicyTaskbarHasBand,
	classicyTaskbarInsetsOf,
	useClassicyTaskbarInsets,
} from "@/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarBand.internal";
import { isClassicyGestureButton } from "@/SystemFolder/SystemResources/Utils/ClassicyMousePolicy";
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
import { ClassicyWindowAlertTypeContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowAlertType.internal";
import {
	classicyModalOpensInBackground,
	classicyUserIsActive,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowAttention.internal";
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
import {
	type ClassicyWindowArrowKey,
	type ClassicyWindowKeyboardMode,
	type ClassicyWindowKeyboardModeEnd,
	classicyKeyboardSizingEdges,
	classicyWindowKeyboardStep,
	classicyWindowSizingEdgesAt,
	startClassicyWindowKeyboardMode,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowKeyboardMove.internal";
import {
	type ClassicyWindowType,
	classicyWindowKind,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowKind";
import {
	type ClassicyWindowChromeEdges,
	classicyMaximizedWindowRect,
	classicyWindowChromeEdges,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowMaximize";
import { ClassicyWindowMenuBar } from "@/SystemFolder/SystemResources/Window/ClassicyWindowMenuBar";
import {
	ClassicyWindowModalOwnerContext,
	useClassicyApplicationModal,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowModality.internal";
import {
	type ClassicyWindowOutlineHandle,
	startClassicyWindowOutline,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowOutline";
import {
	type ClassicyPopupMove,
	type ClassicyPopupPress,
	classicyPopupHeldLeft,
	classicyPopupHeldPointer,
	classicyPopupInDockBand,
	classicyPopupMove,
	classicyPopupReaches,
	classicyPopupRelease,
	classicyPopupTabTop,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowPopup.internal";
import {
	type ClassicyWindowCommand,
	type ClassicyWindowGeometry,
	type ClassicyWindowPlacement,
	type ClassicyWindowRegistration,
	registerClassicyWindow,
	unregisterClassicyWindow,
	updateClassicyWindow,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowRegistry.internal";
import {
	type ClassicyWindowRect,
	type ClassicyWindowSizingEdges,
	computeClassicyWindowEdgeResize,
	computeClassicyWindowGrabOffset,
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
	type ClassicyWindowSystemMenuCommand,
	type ClassicyWindowSystemMenuHandlers,
	classicyWindowSystemMenuItemId,
	classicyWindowSystemMenuItemIdPrefix,
	classicyWindowSystemMenuItems,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowSystemMenu";
import { takeClassicyTabDoubleClick } from "@/SystemFolder/SystemResources/Window/ClassicyWindowTabDoubleClick.internal";
import {
	ClassicyWindowTitleBar,
	type ClassicyZoomBoxKeys,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar";
import { useClassicyWindowViewState } from "@/SystemFolder/SystemResources/Window/ClassicyWindowViewState.internal";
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
//
// The taskbar is part of that room the way the menu bar is: `band` is the
// height a mounted taskbar takes along the desktop's bottom
// (`useClassicyTaskbarBand`, 0 with no taskbar), or, docked to another edge
// (plan 0020-w98 E4), its insets on every edge (`ClassicyTaskbarBandArg`, a
// number being the bottom's). The same functions keep it out of the room, so
// a window keeps to the work area (WIG Ch.6, p.84: "excluding the space used
// by the taskbar"), the floor moving right of a left taskbar and below a top
// one, the room and the ceiling stopping at a right one's left edge. Every
// one defaults it to 0, so a desktop with no taskbar computes what it always
// computed.
const windowViewportFloor = (
	menuBarHeight: number,
	band: ClassicyTaskbarBandArg = 0,
): [number, number] => {
	const { left, top } = classicyTaskbarInsetsOf(band);
	return [left, menuBarHeight + top];
};

// The largest right/bottom a resize that moves the right or bottom edge may
// reach (`computeClassicyWindowResize`'s `ceiling`), in viewport px as the
// gesture measures the window: no limit across unless a taskbar is docked
// right, and the taskbar's top down (the desktop's bottom less its band),
// the bottom clampWindowPositionToViewport keeps a window above, so the
// resize and the release clamp agree.
const windowViewportCeiling = (
	band: ClassicyTaskbarBandArg,
	from?: Element | null,
): [number, number] => {
	const { right, bottom } = classicyTaskbarInsetsOf(band);
	const box = classicyDesktopBox(from);
	return [
		right > 0 ? box.left + box.width - right : Number.POSITIVE_INFINITY,
		box.top + box.height - bottom,
	];
};

// The largest right/bottom a frame-edge sizing drag may reach
// (`computeClassicyWindowEdgeResize`'s `ceiling`): the work area's right and
// bottom, the desktop's right edge and the taskbar's top (its bottom edge
// with no taskbar). Windows confines a sizing drag's pointer to the work
// area (Wine's `sys_command_size_move` clips it to the monitor's `rcWork`),
// so an edge never passes it; and the release clamp keeps a window inside
// the same box, so it never moves a window the user has just sized.
const windowWorkAreaCeiling = (
	band: ClassicyTaskbarBandArg,
	from?: Element | null,
): [number, number] => {
	const { right, bottom } = classicyTaskbarInsetsOf(band);
	const box = classicyDesktopBox(from);
	return [box.left + box.width - right, box.top + box.height - bottom];
};

// The corners of a pop-up window's two grow boxes.
const POPUP_GROW_BOX_CORNERS = ["top-left", "top-right"] as const;

// A pop-up window's tab as it is drawn, counted from its window: how far in it
// starts, its size, and how far above the window's bottom edge (the desktop's,
// while it is docked) its top is. All 0 where nothing is laid out.
const popupTabBox = (el: HTMLElement | null, scale: number) => {
	const box = el?.getBoundingClientRect();
	const tab = el
		?.querySelector(":scope > .classicyWindowTitleBar > .classicyWindowTitle")
		?.getBoundingClientRect();
	if (!box || !tab) return { left: 0, width: 0, height: 0, above: 0 };
	return {
		left: (tab.left - box.left) / scale,
		width: tab.width / scale,
		height: tab.height / scale,
		above: (box.bottom - tab.top) / scale,
	};
};

// The tab a document window's title makes, for the outline of a drag that would
// dock it: from its icon, or its title where it has none, to the title's end,
// and as high as the title area, which is itself as wide as the bar.
const dockedTabSize = (el: HTMLElement, scale: number) => {
	const area = el.querySelector(
		":scope > .classicyWindowTitleBar > .classicyWindowTitle",
	);
	const title = (
		area?.querySelector(":scope > .classicyWindowTitleText") ?? area
	)?.getBoundingClientRect();
	const start =
		area
			?.querySelector(":scope > .classicyWindowIcon")
			?.getBoundingClientRect() ?? title;
	if (!area || !title || !start) return { width: 0, height: 0 };
	return {
		width: (title.right - start.left) / scale,
		height: area.getBoundingClientRect().height / scale,
	};
};

// The most a pop-up window's content may be high, its top under the menu bar:
// `frame` is its frame's height. Its shadow is not counted: that lies under
// the desktop's bottom edge, and a resize, which stops at the menu bar, would
// store more than is drawn.
const popupMaxHeight = (menuBarHeight: number, frame: number) =>
	`calc(100% - ${menuBarHeight}px - ${frame}px)`;

// A move of a pop-up window's tab, measured at the press in the desktop's own
// (layout) pixels (`armPopupMove`).
type ClassicyWindowPopupGesture = {
	press: ClassicyPopupPress;
	move: ClassicyPopupMove;
	bounds: ClassicyWindowDragBounds;
	// Where the desktop's corner is, in the viewport's pixels over the scale.
	corner: [number, number];
	// The window's left and width, and its tab in it.
	left: number;
	width: number;
	tab: { left: number; width: number; height: number };
	// The window at its full height: that height, the content height that
	// draws it, and how far down it the tab's top is.
	fullHeight: number;
	fullContentHeight: number;
	tabInset: number;
};

// What docks a document window at the desktop's bottom edge, measured at the
// press in the desktop's own (layout) pixels (`armDocking`).
type ClassicyWindowDockGesture = {
	bounds: ClassicyWindowDragBounds;
	// Where the desktop's corner is, in the viewport's pixels over the scale.
	corner: [number, number];
	// The desktop's bottom.
	bottom: number;
	// The pressed point's place in the window.
	grab: [number, number];
	width: number;
	tab: { width: number; height: number };
};

// Where a pop-up window's move has it: on the desktop's bottom edge
// (`docked`), open or closed, or free of it, with its tab's top at `tabTop`.
type ClassicyWindowPopupPlace = {
	docked: boolean;
	closed: boolean;
	left: number;
	tabTop: number;
};

// The eight corner arms of a sizing border (`layout.window.frameEdges:
// "resize"`), each `[corner, arm]`: `h` lies along the top or bottom edge,
// `v` along a side. Each sizes both edges of its corner, as Windows' corner
// hit zones do (Wine's `NC_HandleNCHitTest`).
const FRAME_CORNER_ARMS: readonly [
	Extract<
		ClassicyWindowSizingEdges,
		"top-left" | "top-right" | "bottom-left" | "bottom-right"
	>,
	"h" | "v",
][] = [
	["top-left", "h"],
	["top-left", "v"],
	["top-right", "h"],
	["top-right", "v"],
	["bottom-left", "h"],
	["bottom-left", "v"],
	["bottom-right", "h"],
	["bottom-right", "v"],
];

// The most content a frame-edge or keyboard sizing gesture may size a
// window to, read at its start, so the size caps (windowStyle) draw it at
// the size it stores: `fromPlace`, the room the caps give right of and
// below where they count from (the window's place, or where a move began),
// for an edge that moves away from it (right, bottom), the place staying;
// `fromFloor`, the room from the viewport floor, for an edge that moves the
// place (left, top), which may go as far as the floor. Picked per axis by
// `classicyEdgeResizeMaximum`.
type ClassicyWindowEdgeResizeCaps = {
	fromPlace: [number, number];
	fromFloor: [number, number];
};

// `computeClassicyWindowEdgeResize`'s `maximum` for `edges`: on each axis,
// the room from the place where the far edge moves, else from the floor.
const classicyEdgeResizeMaximum = (
	edges: ClassicyWindowSizingEdges,
	caps: ClassicyWindowEdgeResizeCaps,
): [number, number] => [
	edges.includes("right") ? caps.fromPlace[0] : caps.fromFloor[0],
	edges.startsWith("bottom") ? caps.fromPlace[1] : caps.fromFloor[1],
];

// How far (px) a window's size may pass its caps' room before it counts as
// drawn smaller (`scrollable="whenCapped"`): the caps' `100%` is the block's
// possibly fractional width, the room read here its whole-pixel one.
const CAPPED_TOLERANCE = 0.5;

// A window's size caps counted from its place (`capOrigin` unheld).
const UNHELD_CAPS: [number, number] = [
	Number.POSITIVE_INFINITY,
	Number.POSITIVE_INFINITY,
];

// The largest content size CSS draws a window at when its size caps
// (windowStyle) count from `origin`: its containing block's padding box (an
// absolutely positioned box's percentage resolves against it whatever that
// block's own height) right of and below `origin`, less a taskbar's band on
// the right and bottom edges (`band`: the work area, as the placement
// counts it), `reach` (the window's frame and drop shadow,
// `classicyWindowFrameReach`) and `margin` (the zoom margin, none under the
// Windows shell). So a sizing gesture or a placement stores no more than the
// window is drawn at. No limit outside a laid-out containing block (jsdom
// has no `offsetParent`). Read once per gesture.
const windowContentCap = (
	el: HTMLElement,
	origin: readonly [number, number],
	reach: readonly [number, number],
	margin: number,
	band: ClassicyTaskbarBandArg = 0,
): [number, number] => {
	const block = el.offsetParent;
	if (!(block instanceof HTMLElement))
		return [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
	const { right, bottom } = classicyTaskbarInsetsOf(band);
	return [
		Math.max(0, block.clientWidth - right - origin[0] - reach[0] - margin),
		Math.max(0, block.clientHeight - bottom - origin[1] - reach[1] - margin),
	];
};

// A taskbar's band on one edge as a term of a size cap's calc() (windowStyle):
// ` - <px>px`, or nothing with no band there, so a desktop with no taskbar
// writes the caps it always wrote.
const capBandCss = (px: number): string => (px > 0 ? ` - ${px}px` : "");

// A press on a sizing border's edge or corner arm takes the pointer's
// capture, so every move and the release go to it wherever the pointer
// goes (over another window, the desktop or an iframe) and the browser
// keeps showing its resize cursor, as Windows keeps the sizing cursor
// through the drag. Button 1 only; the gesture itself starts on the
// press's mousedown.
const captureSizingPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
	if (e.button !== 0) return;
	e.currentTarget.setPointerCapture?.(e.pointerId);
};

// An edge that neither moves nor sizes its window (a fixed border under
// `layout.window.frameEdges: "resize"`, WIG Ch.6 "Window Frames", p.76):
// its press keeps the focus and the text selection where they are, as an
// edge press always did, and does nothing else.
const holdFrameEdge = (e: MouseEvent<HTMLDivElement>) => {
	e.preventDefault();
};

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

// The title bar's box names under the Windows shell's flags, Windows' button
// names (WIG Ch.6 "Title Bar Buttons", p.80): under `window.collapse:
// "minimize"` the collapse box is Minimize; under `window.zoom: "maximize"`
// the zoom box is Maximize, and Restore while the window is maximized ("the
// Maximize button is replaced by the Restore button", "Maximizing Windows",
// p.84). Module-level, keyed by flag, so each keeps one identity.
const SHELL_TITLE_BAR_LABELS = {
	minimize: { collapse: "Minimize" },
	maximize: { zoom: "Maximize" },
	restore: { zoom: "Restore" },
	minimizeMaximize: { collapse: "Minimize", zoom: "Maximize" },
	minimizeRestore: { collapse: "Minimize", zoom: "Restore" },
} as const;

// A keyboard Move or Size mode in progress (the registry's `move` and `size`
// commands, plan 0020-w98 §5 "Keyboard Move and Size"). The travel is
// applied to `base`, the rect the mode stands on: the start, then the rect
// each arrow and each edge choice leaves, so an arrow at a limit moves
// nothing and the next one back moves at once, as Windows clamps its
// tracking point to where it has an effect. `reference` is the pointer
// position the mouse's travel counts from, taken at its first move since
// the last re-base (the browser cannot put the pointer on the caption, as
// Windows does).
type ClassicyWindowKeyboardModeState = {
	mode: ClassicyWindowKeyboardMode;
	stop: () => void;
	// Where the window was when the mode started, for ESC: its stored
	// position and size, and (Size) the inline geometry the steps overwrite.
	startPosition: [number, number];
	startRecordSize: [number, number];
	startInline: { width: string; height: string; left: string; top: string };
	base: ClassicyWindowRect;
	travel: [number, number];
	reference: [number, number] | null;
	// Size: the edges being moved, `null` until an arrow or the mouse picks
	// one; the frame's chrome, the content size the caps draw at most
	// (`ClassicyWindowEdgeResizeCaps`), and the sizing border's thickness and
	// corner reach the mouse's pick reads.
	edges: ClassicyWindowSizingEdges | null;
	chrome: [number, number];
	maximum: ClassicyWindowEdgeResizeCaps;
	frame: number;
	reach: number;
	// Where the mode has put the window: its outer left/top and content size.
	position: [number, number];
	size: [number, number];
	changed: boolean;
};

// The rect a window at `position` with `contentSize` and `chrome` occupies
// (frame included), in the store's coordinates.
const windowRectAt = (
	position: [number, number],
	contentSize: [number, number],
	chrome: [number, number],
): ClassicyWindowRect => ({
	left: position[0],
	top: position[1],
	right: position[0] + contentSize[0] + chrome[0],
	bottom: position[1] + contentSize[1] + chrome[1],
});

// A chrome of nothing on every side: the maximized rect's when the window's
// element is not mounted yet.
const NO_CHROME: ClassicyWindowChromeEdges = {
	left: 0,
	top: 0,
	right: 0,
	bottom: 0,
};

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
// `bottomBand` (default 0) is the taskbar's band along the desktop's bottom: a
// percentage height is a share of the room left between the two bands. Given
// as insets (a taskbar docked to another edge), a side band comes off the
// width a percentage width is a share of, and a top band off the height.
export function resolveSize(
	size: [ClassicyWindowSizeDimension, ClassicyWindowSizeDimension],
	menuBarHeight: number = readClassicyThemeVar("--menu-bar-height"),
	bottomBand: ClassicyTaskbarBandArg = 0,
): [number, number] {
	// The desktop is measured only for a percentage: a numeric size reads no
	// layout (this runs while a window renders). The taskbar's band comes
	// off the room as the menu bar's does.
	const band = classicyTaskbarInsetsOf(bottomBand);
	const desktop = () =>
		typeof document !== "undefined"
			? document.getElementById("classicyDesktop")
			: null;
	const dw = () =>
		(desktop()?.clientWidth ??
			(typeof window !== "undefined" ? window.innerWidth : 800)) -
		band.left -
		band.right;
	const dh = () =>
		(desktop()?.clientHeight ??
			(typeof window !== "undefined" ? window.innerHeight : 600)) -
		menuBarHeight -
		band.top -
		band.bottom;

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
 * window persists is measured here. The rect is the viewport's and grows with
 * the interface's scale (#365), which the inline size and the chrome do not
 * count, so it is brought back to layout pixels first.
 */
export function classicyWindowContentSize(el: HTMLElement): [number, number] {
	const rect = el.getBoundingClientRect();
	const scale = classicyActiveUiScale();
	const [chromeWidth, chromeHeight] = classicyWindowChromeSize(el);
	return [
		Math.max(0, rect.width / scale - chromeWidth),
		Math.max(0, rect.height / scale - chromeHeight),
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

// A room's size (`[width, height]`), as against a taskbar's band (a number,
// the bottom's, or insets), which `resolvePosition` and
// `clampWindowPositionToViewport` also take in its place.
const isClassicyWindowViewport = (
	value: readonly [number, number] | ClassicyTaskbarBandArg | undefined,
): value is readonly [number, number] => Array.isArray(value);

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
 *
 * `bottomBand` (default 0) is the taskbar's band along the room's bottom: a
 * `"center"` y centers within the height above it, and `"bottom"` sits on
 * it. Given as insets (a taskbar docked to another edge), every axis keeps
 * to the work area the bands leave: `"left"` and `"top"` start past a left
 * or top band, `"right"` ends at a right one. The band may also be passed
 * in `viewport`'s place (a number or insets, as Windows 98's callers give
 * it), the room then the page's desktop.
 */
export function resolvePosition(
	pos: [ClassicyWindowPositionX, ClassicyWindowPositionY],
	windowSize: [number, number],
	menuBarHeight: number = readClassicyThemeVar("--menu-bar-height"),
	centering: ClassicyWindowCentering = "exact",
	viewport?: readonly [number, number] | ClassicyTaskbarBandArg,
	macPlace?: Partial<ClassicyWindowMacPlace>,
	bottomBand: ClassicyTaskbarBandArg = 0,
): [number, number] {
	const room = isClassicyWindowViewport(viewport) ? viewport : undefined;
	const band = classicyTaskbarInsetsOf(
		isClassicyWindowViewport(viewport) ? bottomBand : (viewport ?? bottomBand),
	);
	const [roomW, roomH] = room ?? classicyWindowRoom();
	const vw = roomW - band.right;
	const vh = roomH - band.bottom;
	const minX = band.left;
	const minY = menuBarHeight + band.top;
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
		x = minX;
	} else if (pos[0] === "right") {
		x = Math.max(minX, vw - windowSize[0]);
	} else if (
		pos[1] === "alert" ||
		pos[1] === "standardFile" ||
		pos[1] === "navigation"
	) {
		x =
			minX +
			Math.max(0, Math.floor((vw - minX - windowSize[0] - shadow()[0]) / 2));
	} else if (pos[1] === "finderAlert") {
		x = minX + Math.max(0, Math.round((vw - minX - windowSize[0]) / 2));
	} else {
		x = Math.max(minX, minX + center(vw - minX - windowSize[0]));
	}

	let y: number;
	if (typeof pos[1] === "number") {
		y = pos[1];
	} else if (typeof pos[1] === "object") {
		y = Math.max(minY, Math.round(vh - pos[1].bottom - windowSize[1]));
	} else if (pos[1] === "top") {
		y = minY;
	} else if (pos[1] === "bottom") {
		y = Math.max(minY, vh - windowSize[1]);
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
		y = Math.max(minY, band.top + center(vh - band.top - windowSize[1]));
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
 *
 * `bottomBand` (default 0) is the taskbar's band along the room's bottom,
 * which the window then stays above: `y` is capped at the room's height less
 * the band and the window's height, never above the menu bar's floor. Given
 * as insets (a taskbar docked to another edge), the window keeps to the work
 * area on every side: right of a left band, below a top one, left of a right
 * one. As in `resolvePosition`, the band may come in `viewport`'s place.
 */
export function clampWindowPositionToViewport(
	position: [number, number],
	windowSize: [number, number],
	menuBarHeight: number = readClassicyThemeVar("--menu-bar-height"),
	viewport?: readonly [number, number] | ClassicyTaskbarBandArg,
	bottomBand: ClassicyTaskbarBandArg = 0,
): [number, number] {
	const room = isClassicyWindowViewport(viewport) ? viewport : undefined;
	const band = classicyTaskbarInsetsOf(
		isClassicyWindowViewport(viewport) ? bottomBand : (viewport ?? bottomBand),
	);
	const [minX, minY] = windowViewportFloor(menuBarHeight, band);
	const [roomW, roomH] = room ?? classicyWindowRoom();
	const vw = roomW - band.right;
	const vh = roomH - band.bottom;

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
 * below `menuBarHeight`, the band a window opens clear of. A taskbar's
 * `band` (default none) comes off the desktop as the menu bar's does: the
 * bounds and the clamp keep to the work area (`classicyWorkAreaBox`).
 */
export function holdClassicyWindowPosition(
	position: [number, number],
	frameSize: readonly [number, number],
	menuBarHeight: number,
	desktopSize: readonly [number, number],
	menuBarUnderside: number = menuBarHeight,
	band: ClassicyTaskbarBandArg = 0,
): [number, number] {
	const bounds = classicyWindowDragBounds(
		classicyWorkAreaBox(
			{ left: 0, top: 0, width: desktopSize[0], height: desktopSize[1] },
			band,
		),
		menuBarUnderside,
	);
	if (isClassicyWindowWithinDragReach(position, frameSize, bounds))
		return position;
	return clampWindowPositionToViewport(
		position,
		[frameSize[0], frameSize[1]],
		menuBarHeight,
		desktopSize,
		band,
	);
}

/**
 * The desktop box less a taskbar's bands (`ClassicyTaskbarBandArg`, none with
 * no taskbar): the work area, which a drag's bounds keep to as they keep to
 * the menu bar's underside (WIG Ch.6, p.84), so a window is never dragged
 * into the taskbar's band, nor held there.
 */
export function classicyWorkAreaBox(
	box: ClassicyDesktopBox,
	band: ClassicyTaskbarBandArg = 0,
): ClassicyDesktopBox {
	const { left, top, right, bottom } = classicyTaskbarInsetsOf(band);
	return {
		left: box.left + left,
		top: box.top + top,
		width: Math.max(0, box.width - left - right),
		height: Math.max(0, box.height - top - bottom),
	};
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
	 * closes, a non-closable one beeps. Under a package whose layout says
	 * `dialog.caption: "titled"` (Windows 98) a modal draws a Close box
	 * whatever this says: a non-closable one's runs `onCaptionClose`, and is
	 * drawn unavailable without it. Defaults to `true`.
	 */
	closable?: boolean;
	/**
	 * What a non-closable modal's caption Close box does under a package
	 * whose layout says `dialog.caption: "titled"` (Windows 95/98, where
	 * every dialog and message box has a Close box: WIG Ch.8 "Appearance and
	 * Behavior", p.145, Figure 8.1; "Message Box Types", p.166, Figure 8.17).
	 * Pass the path the dialog's own dismissing button runs, its Cancel, or
	 * a message box's only button (Windows' `DefDlgProc` turns a dialog's
	 * Close into its Cancel; a message box's into its Cancel, else, with OK
	 * alone, its OK). The window pop-up menu's Close, ALT+F4 and a
	 * double-click on the title bar's icon run it too. Without it that Close
	 * box is drawn unavailable and none of them closes the dialog, as
	 * Windows grays a Yes/No message box's Close. Read only on a `modal`
	 * window that is not `closable`, under that layout: everywhere else it
	 * changes nothing (Escape / Command-period included, which the dialog's
	 * own keys handle).
	 */
	onCaptionClose?: () => void;
	/**
	 * Draw the zoom box (HIGOS8 p.104), left of the collapse box. Never drawn
	 * on `modal` windows. See `zoomMode` and `idealSize`. Under a package
	 * whose layout says `window.zoom: "maximize"` (Windows 98) the box is
	 * Maximize, and Restore while maximized (WIG Ch.6 "Maximizing Windows",
	 * pp.84–85): the window fills the work area with its frame outside it,
	 * and returns to the rect it had, which its record keeps (`restoreRect`)
	 * across a reload; a utility window draws no box there. Defaults to
	 * `true`.
	 */
	zoomable?: boolean;
	/**
	 * Draw the collapse (window-shade) box at the far right of the title bar
	 * (HIGOS8 p.103). Option-click collapses or expands every open window;
	 * windows with `collapsable={false}` and modals are skipped when another
	 * window's box is Option-clicked. Double-clicking the title bar collapses
	 * too, when the desktop's `doubleClickTitleToCollapse` preference is on
	 * (under a package whose layout says `window.titleDoubleClick: "zoom"`,
	 * Windows 98, it maximizes or restores the window instead, and never
	 * collapses it). Under a package whose layout says `window.collapse: "minimize"` (the
	 * Windows shell) the box is Minimize (WIG Ch.6 "Minimizing Windows",
	 * p.85): the window leaves the screen, keeps its taskbar button and comes
	 * back when it is activated; a `modal` or utility window draws no box
	 * there. Defaults to `true`.
	 */
	collapsable?: boolean;
	/**
	 * Draw the grow box at the bottom-right corner. A non-resizable window
	 * ignores any persisted size and always opens at `initialSize`. Under a
	 * package whose layout says `window.frameEdges: "resize"` (Windows 98)
	 * a resizable window also sizes from any edge of its frame and from its
	 * corners (WIG Ch.6 "Sizing Borders", p.83), and a non-resizable one's
	 * frame neither moves nor sizes it. Defaults to `true`.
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
	 * counts as overflow and draws a second set of bars. `"whenCapped"`: the
	 * window is drawn as `false` while it is drawn at its size, and scrolls
	 * as `true` only while its size caps (the room the desktop leaves it)
	 * draw it smaller, so a window whose contents keep a fixed layout (About
	 * This Computer) renders exactly as a non-scrolling one at its size and
	 * stays whole, scrolled, on a desktop too small for it. Defaults to
	 * `true`.
	 */
	scrollable?: boolean | "whenCapped";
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
	 * How thick the scroll bars are, the window's own and those of every
	 * `ClassicyScrollArea` inside it: `"small"` or `"normal"`. Unset, they
	 * are small in a utility window (`windowType="utility"`) and normal in
	 * any other. A package without `layout.scrollBar.small` ignores it.
	 */
	scrollBarSize?: "normal" | "small";
	/**
	 * Whether the Windows taskbar gives this window a button (plan 0020-w98
	 * §2; WIG Ch.10 "Taskbar Window Buttons", p.211: "secondary windows ...
	 * do not appear on the taskbar"; Ch.8 p.145). Read only by the taskbar's
	 * membership, which a package mounts only under `layout.taskbar`
	 * (Windows 98), so it changes nothing under any other package. A modal
	 * and a palette (`windowType="utility"`) never have one; pass `false` for
	 * a modeless secondary window (a preferences or About window), which then
	 * has none either. Defaults to `true`.
	 */
	taskbarButton?: boolean;
	/**
	 * Make this a modal dialog (HIGOS8 p.57). The window portals into the
	 * desktop above an input-blocking scrim (clicking outside beeps), traps Tab
	 * focus, cancels on Escape / Command-period, and draws no zoom box. It is a
	 * movable modal dialog box unless `movable={false}` or `type="error"`. Its
	 * store record is dropped on unmount, so a modal keeps no geometry between
	 * openings. Under a package whose layout says `dialog.caption: "titled"`
	 * (Windows 98) its caption is always titled, with its app's display name
	 * when `title` is empty, always has a Close box (`onCaptionClose`), and it
	 * always moves by its caption, `movable={false}` and `type="error"`
	 * included (WIG Ch.8, pp.145, 164, 166). Under `dialog.modality:
	 * "application"` (Windows 98) it draws no scrim and blocks only its own
	 * app's other windows (they are `inert`; a press there beeps and brings
	 * the dialog back), unless it is of `type="error"` (WIG Ch.10, p.212).
	 * Defaults to `false`.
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
	 * (see `resolvePosition`). Under a package whose
	 * `layout.window.alertPosition` is `"center"` (Windows 98, whose message
	 * boxes open centered in the work area), an `"alert"` top is drawn as
	 * `"center"` and a fixed modal keeps its `"center"`. A window at a symbolic position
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
	 * contents as they are), and the base sheet draws no inactive look of
	 * its own. Defaults to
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
	 * chrome, even while a document window has focus. `"popup"` is a window
	 * that rests on the desktop's bottom edge behind a tab, under a package
	 * that draws one (`layout.window.popup`); under any other package, and on
	 * a modal, it is a document window. Defaults to `"document"`.
	 */
	windowType?: ClassicyWindowType;
	/**
	 * Called when a drag makes a pop-up window a document window (`false`): its
	 * tab was lifted to the place it has with the window open in full, and let
	 * go off the desktop's bottom edge. The window's record then holds the
	 * place it was let go at; the app draws it there by changing `windowType`.
	 * Without it a lifted tab stops at the window's full height.
	 *
	 * Called with `true` when a drag docks a document window: it was let go
	 * with the pointer within 20 pixels of the desktop's bottom, under a
	 * package that draws pop-up windows. The record is then collapsed, centered
	 * on the pointer, and keeps its top. Without it, and on a modal, no drag
	 * docks the window.
	 */
	onPopupChange?: (popup: boolean) => void;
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
	 * Utility-only. The side the title bar runs along: `"top"` across the top,
	 * `"left"` down the left side, with the close box at its top, the zoom and
	 * collapse boxes at its bottom and no title text (`utilityTitle` is
	 * ignored; `title` still names the window). Collapsed, a side-titled
	 * window keeps its height and gives up its width. Only a utility window
	 * reads it: a document or `modal` window's bar is always on top, and so is
	 * every bar under a package whose layout has no `window.sideTitleBar`. A
	 * side-titled window does not support `header`, which would stand as a
	 * column beside the content. Defaults to `"top"`.
	 */
	titleBarSide?: "top" | "left";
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
	 * remembered and restored on un-zoom. Ignored under a package whose
	 * layout says `window.zoom: "maximize"`: Windows has one maximized state.
	 * Defaults to `"full"`.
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
	 * Ignored under `window.zoom: "maximize"`, which fills the work area.
	 */
	idealSize?: [ClassicyWindowSizeDimension, ClassicyWindowSizeDimension];
	/**
	 * Window header styling (#183, HIGOS8 p.50). `"list"` removes the header's
	 * bottom separator line (list-view column header); `"standard"` keeps the
	 * bevel. `"status"` makes the header the window's status bar (WIG Ch.7
	 * "Status Bars", p.96): drawn under the contents instead of over them
	 * (`classicyWindowHeaderStatus`, `role="status"`), the contents giving up
	 * its height as for a header; the Finder's folder windows under
	 * `layout.finder.commands` "windows" pass it. Defaults to `"standard"`.
	 */
	headerVariant?: "standard" | "list" | "status";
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
	/**
	 * A modeless window that offers context-sensitive Help as a dialog does:
	 * under a package whose layout says `balloonHelp.contextHelp`
	 * "whatsThis" (Windows 98) it draws the "?" caption box while its
	 * content holds a described control, as a modal does (a property sheet,
	 * WIG Ch.8 "Property Sheets", p.145: Explorer's Properties and Taskbar
	 * Properties carry the "?" box). Absent or `false`, only a modal that is
	 * not an alert does; under any other package nothing changes.
	 */
	contextHelp?: boolean;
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
	onCaptionClose,
	zoomable = true,
	collapsable = true,
	resizable = true,
	scrollable = true,
	fitsScrollBars,
	scrollBarSize,
	taskbarButton = true,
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
	appMenu: givenAppMenu,
	contextMenu,
	analyticsPath,
	analyticsExclude,
	zoomIconPath,
	onCloseFunc,
	onBeforeClose,
	children,
	windowType = "document",
	onPopupChange,
	alwaysOnTop = false,
	utilityTitle = false,
	titleBarSide = "top",
	onZoomBox,
	zoomMode = "full",
	idealSize,
	headerVariant = "standard",
	contentFrame = false,
	placard,
	backgroundColor,
	initialFocusRef,
	clickThrough,
	contextHelp = false,
	className,
	style,
}) => {
	// The app's automatic Quit item (`ClassicyApp`'s `quitMenuItem`) ends
	// the File menu of a non-modal window's menus.
	const appMenu = useClassicyAppQuitMenu(givenAppMenu, appId, modal);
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
	// The alert box this window holds (`ClassicyAlert`), read by the opening
	// error sound below; a ref, so a type change never sounds it again.
	const alertType = useContext(ClassicyWindowAlertTypeContext);
	const alertTypeRef = useRef(alertType);
	alertTypeRef.current = alertType;
	const { showContextMenu, hideContextMenu } = useClassicyContextualMenu();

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
	// The kind it is drawn as, which everything below reads: a pop-up window
	// only under a package that draws one, and never a modal.
	const kind = classicyWindowKind(
		modal && windowType === "popup" ? "document" : windowType,
		layout,
	);
	// Small scroll bars (`layout.scrollBar.small`): on request, and by default
	// in a utility window; one whose app asked for normal bars is marked too,
	// so the core's own narrowing of a windoid's bars leaves it out.
	const drawsSmallScrollBars = layout.scrollBar?.small === true;
	const smallScrollBars =
		drawsSmallScrollBars &&
		(scrollBarSize ?? (windowType === "utility" ? "small" : "normal")) ===
			"small";
	const fullScrollBars =
		drawsSmallScrollBars && windowType === "utility" && !smallScrollBars;
	// A palette whose title bar runs down its left side (`titleBarSide`),
	// under a package that draws one (`layout.window.sideTitleBar`).
	const sideBar =
		windowType === "utility" &&
		!modal &&
		titleBarSide === "left" &&
		layout.window.sideTitleBar === true;
	// The window's scroll position, kept on its record and put back when it
	// opens again (`window.restoreViewState`, WIG Ch.2 "Persistence", p.12);
	// both members undefined without the key.
	const viewState = useClassicyWindowViewState(appId, id);
	const centering: ClassicyWindowCentering = layout.window.centering ?? "exact";
	// What a grow-box resize adds to the pointer's distance from the anchored
	// corner: `--window-resize-inset`, or the offset of the press itself
	// (startResizeWindow).
	const resizeOffset = layout.window.resizeOffset ?? "inset";
	// How a move and a resize show themselves while the button is down: an
	// outline the package draws, the window staying where it is, or the
	// window itself (ClassicyWindowOutline.ts).
	const dragFeedback = useClassicyWindowDragFeedback();
	// What the zoom box does under the active package (`layout.window.zoom`,
	// plan 0020-w98 §5 "Maximize and restore"). `"standard"` (the default,
	// every package but the Windows shell): Mac OS 8's standard state, as
	// always. `"maximize"`: the window fills the work area, its frame just
	// outside it (`classicyMaximizedWindowRect`), and returns to the rect it
	// had. Only a primary window maximizes: a dialog has no Maximize button
	// and neither has a palette, whose caption holds Close alone and whose
	// menu is Close, Move and Size (WIG Ch.8 "Appearance and Behavior",
	// p.145, Figure 8.1; "Palette Windows", p.164, Figure 8.16), so their zoom
	// is ignored there (`zoomIgnored`), as their collapse is under minimize.
	const maximizes = layout.window.zoom === "maximize";
	const zoomIgnored =
		maximizes && !isClassicyPrimaryWindow({ modal, windowType: kind });
	const maximizable = maximizes && !zoomIgnored;
	// The margin a window's size caps (windowStyle), its opening place
	// (`placeInRoom`) and a grow-box resize keep clear of the desktop's right
	// and bottom edges: the zoom margin a standard state leaves
	// (`--window-zoom-margin`), and none under the Windows shell, which
	// maximizes instead of zooming and sizes a window to the screen's edge.
	const capMarginCss = maximizes ? "0px" : "var(--window-zoom-margin)";
	const capMarginOf = (el?: HTMLElement | null): number =>
		maximizes ? 0 : readClassicyThemeVar("--window-zoom-margin", undefined, el);
	// Whether the window draws a zoom box (a modal's bar never draws one).
	const zoomsByBox = zoomable && !zoomIgnored;
	// A double-click on the caption (`layout.window.titleDoubleClick`).
	// `"collapse"` (the default): the desktop's `doubleClickTitleToCollapse`
	// preference decides, as always. `"zoom"` (Windows 95/98 as shipped:
	// Wine's `NC_HandleNCLButtonDblClk` sends SC_MAXIMIZE or SC_RESTORE when
	// the window has a Maximize box): the zoom box's toggle, whatever the
	// preference says (it stays stored and applies again under another
	// package), and nothing on a window that cannot zoom or on a modal's
	// caption, never a collapse.
	const titleDoubleClickZooms = layout.window.titleDoubleClick === "zoom";
	// What the four frame edges do (`layout.window.frameEdges`, plan 0020-w98
	// §5 "Frame-edge sizing"). `"move"` (the default, every package but the
	// Windows shell): Mac OS 8's frame is a drag region, so a press moves the
	// window, as always. `"resize"` (Windows 95/98, WIG Ch.6 "Sizing
	// Borders", p.83): a resizable window's frame is its sizing border
	// (`sizingBorder`, below); a fixed one's edges do nothing.
	const frameEdgesSize = layout.window.frameEdges === "resize";
	// Whether the window has the window pop-up (system) menu
	// (`layout.window.systemMenu`, plan 0020-w98 §5). Off (the default, every
	// package but the Windows shell): a right-click on the title bar shows
	// the window's or its app's `contextMenu`, as anywhere in the window,
	// and the title bar's icon is inert. On (Windows 95/98, WIG Ch.6 "Title
	// Bars", "Title Bar Icons", "Title Bar Buttons", pp.76–80; Ch.7 "The
	// Window Pop-up Menu", p.102): a right-click anywhere in the title bar,
	// a press on its icon and the registry's `systemMenu` command (ALT+SPACE,
	// a taskbar button's right-click) open it, and a double-click on the
	// icon closes the window.
	const systemMenuEnabled = layout.window.systemMenu === true;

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
	// The taskbar's bands on every edge (none with no taskbar, so every
	// package without one computes what it always did; plan 0020-w98 E4 docks
	// it to any edge): the geometry below keeps them out of the room it gives
	// the window, and a re-render on their change re-clamps every record into
	// the work area.
	const taskbarBand = useClassicyTaskbarInsets();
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

	// How a modal is captioned (`layout.dialog.caption`, plan 0020-w98 §6).
	// `"plain"` (the default, Mac OS 8, every package but Windows 98): the
	// title it is given, a Close box only when `closable`, and an alert or a
	// `movable={false}` modal fixed in place, as always. `"titled"` (Windows
	// 95/98: WIG Ch.8 "Appearance and Behavior", p.145, Figure 8.1;
	// "Message Boxes", p.164; "Message Box Types", p.166, Figure 8.17): a
	// modal's caption names its context, its app, when given no title; its
	// Close box is always drawn, closing a closable modal, running
	// `onCaptionClose` for any other, and unavailable with neither (Windows
	// grays the Close of a message box with no Cancel: ReactOS's
	// `MessageBoxProc` removes `SC_CLOSE`, and Wine's `draw_close_button`
	// grays the box for a missing or grayed `SC_CLOSE`); and every
	// secondary window moves by its caption, an alert included. Only a modal
	// changes: every other window is captioned as always.
	const titledCaption = modal && layout.dialog?.caption === "titled";
	// What the caption's Close box runs when the modal is not closable.
	const captionClose = titledCaption && !closable ? onCaptionClose : undefined;
	// Whether its Close (the box, the pop-up menu's Close, ALT+F4, the
	// icon's double-click) does anything.
	const closesByCaption = closable || captionClose !== undefined;
	// The title the caption shows: the `title` prop, or, under a titled
	// caption, its app's display name for an untitled modal (an alert): a
	// message box's title "identifies the context in which the message is
	// displayed—usually the name of the object" or application (p.164). The
	// root's accessible name follows it.
	const appIdentity = useClassicyAppIdentity(appId, {
		name: currentApp?.name || appId.replace(/\.app$/, ""),
		icon: "",
	});
	const shownTitle = titledCaption && title === "" ? appIdentity.name : title;
	// The icon the caption draws: the window's own (Mac OS 8.5's proxy icon,
	// drawn only for a window that represents an item), or, under the
	// window pop-up menu (`layout.window.systemMenu`, Windows 98, where every
	// window's caption carries its control-menu icon: WIG Ch.6 "Title Bar
	// Icons", p.78), a document's, as Windows 98's package has drawn it.
	const genericFileIcon = useClassicyAsset("icons", "system.files.file") ?? "";
	const captionIcon =
		icon || (layout.window.systemMenu === true ? genericFileIcon : undefined);

	// A modal of type "error" (an alert) or with `movable={false}` cannot be
	// moved (a fixed modal dialog box); every other modal can (a movable one),
	// and, under a titled caption, every modal (WIG p.145: a secondary window
	// moves by its title bar). Only "error" carries the alert semantics (the
	// beep, the error scrim and the red band), which key on `type` below,
	// never on this value.
	const fixedModal = modal && !titledCaption && (type === "error" || !movable);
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
	// Under a package whose alerts open centered (`layout.window.
	// alertPosition: "center"`, Windows 98: user32's MessageBox centers its
	// box in the work area, as Wine's `MSGBOX_OnInit` does), the alert
	// position is the center: an `"alert"` top becomes `"center"`, and a
	// fixed modal keeps its `"center"`.
	const alertsCentered = layout.window.alertPosition === "center";
	// biome-ignore lint/correctness/useExhaustiveDependencies: positionYKey stands for positionY, by value
	const initialPosition = useMemo<
		[ClassicyWindowPositionX, ClassicyWindowPositionY]
	>(() => {
		if (alertsCentered)
			return positionY === "alert"
				? [positionX, "center"]
				: [positionX, positionY];
		return fixedModal && positionY === "center"
			? [positionX, "alert"]
			: [positionX, positionY];
	}, [alertsCentered, fixedModal, positionX, positionYKey]);

	// An application-modal dialog (`layout.dialog.modality` "application",
	// Windows: WIG Ch.10 p.212, Ch.8 p.147) draws no desktop-wide scrim; an
	// alert of type "error" and a system-modal dialog (the desktop's and the
	// shell's, `ClassicyWindowModalOwnerContext` "system") keep it. One the
	// taskbar owns ("taskbar": Run) disables no app's windows; any other
	// disables its own app's (`useClassicyApplicationModal`, below).
	const modalOwner = useContext(ClassicyWindowModalOwnerContext);
	const applicationModal =
		modal &&
		layout.dialog?.modality === "application" &&
		type !== "error" &&
		modalOwner !== "system";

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
		() =>
			resolveSize([initialWidth, initialHeight], menuBarHeight, taskbarBand),
		[initialWidth, initialHeight, menuBarHeight, taskbarBand],
	);
	const resolvedMinimumSize = useMemo(
		() =>
			resolveSize([minimumWidth, minimumHeight], menuBarHeight, taskbarBand),
		[minimumWidth, minimumHeight, menuBarHeight, taskbarBand],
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
	// What's This? on dialogs (WIG Ch.8 "Appearance and Behavior", p.145;
	// Ch.12 "Context-Sensitive Help", p.273): under a layout that declares
	// `balloonHelp.contextHelp` "whatsThis", a modal that is not an alert
	// (a message box has no "?" button) draws the "?" caption box while its
	// content holds a described control, checked after every commit (the
	// anchors register in their own effects, which run first). Its press
	// starts the mode over this window. Absent the key nothing is checked.
	// A modeless window with `contextHelp` (a property sheet) offers it too.
	const offersHelpBox =
		layout.balloonHelp?.contextHelp === "whatsThis" &&
		((modal === true && alertType === undefined) || contextHelp);
	const [hasHelpContent, setHasHelpContent] = useState(false);
	useEffect(() => {
		if (!offersHelpBox) return;
		const contents = contentsRef.current;
		const has = contents !== null && classicyHasHelpAnchorWithin(contents);
		setHasHelpContent((prev) => (prev === has ? prev : has));
	});
	const helpBoxShown = offersHelpBox && hasHelpContent;
	const startWhatsThisHere = useCallback(
		() => startClassicyWhatsThis(windowRef.current ?? undefined),
		[],
	);
	const pendingSizeRef = useRef<[number, number] | null>(null);
	const isDraggingRef = useRef(false);
	const isResizingRef = useRef(false);
	// #248: once the user has manually dragged or resized the window, the
	// content-resize observer below must never silently move it again — an
	// async re-layout (e.g. an image finishing load) must not undo a manual
	// move.
	const userRepositionedRef = useRef(false);
	const pendingDragRef = useRef(false);
	// A press on a pop-up window's tab that a release on the tab turns into a
	// click, which opens or closes the window (`stopChangeWindow`): when it
	// came (its event's `timeStamp`), or null.
	const tabPressRef = useRef<number | null>(null);
	// Whether a drag has just docked the window, whose place its tab, not drawn
	// yet, has still to hold on the desktop.
	const justDockedRef = useRef(false);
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
		// The whole-interface scale (#365) captured when the move armed: the
		// gesture runs in the viewport's (scaled) space, and `draggedPosition`
		// and `endMoveGesture` divide the result back to layout px with this,
		// not the live scale, so a scale change mid-drag never mixes the old
		// baseline with new-scale pointer coordinates. 1 at life size.
		scale: number;
		// A pop-up window's move, which has rules of its own.
		popup?: ClassicyWindowPopupGesture;
		// A document window's that docks at the desktop's bottom edge.
		dock?: ClassicyWindowDockGesture;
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
	// The corner of the grow box pressed: the package's, or, on a pop-up
	// window, which has one in each top corner, that one's.
	const resizeCornerRef = useRef(layout.window.growBoxCorner);
	// How far the press was from the pointer that gives the drawn size
	// (`computeClassicyWindowResize`), taken off a pop-up window's pointer:
	// its grow boxes are drawn below the corner they move. [0, 0] for others.
	const resizeGrabRef = useRef<[number, number]>([0, 0]);
	// A frame-edge sizing gesture's own inputs (`startEdgeResize`), beside
	// the rect and chrome above: the edges it moves, the press's pointer, and
	// the content sizes the caps draw at most; null for a grow-box resize and
	// between gestures.
	const edgeResizeRef = useRef<{
		edges: ClassicyWindowSizingEdges;
		startPointer: [number, number];
		maximum: ClassicyWindowEdgeResizeCaps;
	} | null>(null);
	// `--window-resize-inset`, or the press's offset per axis under
	// `layout.window.resizeOffset: "grab"`, read once when a resize gesture
	// starts (startResizeWindow); null until the first gesture.
	const resizeInsetRef = useRef<number | readonly [number, number] | null>(
		null,
	);
	// The desktop's box, read once when a resize gesture starts: the pointer
	// a resize follows goes no further than the desktop's last pixel, as a
	// Mac's pointer stops at the screen's edge (8.1's GrowWindow); the size
	// itself stops sooner, at `resizeLimitRef`. null until the first gesture.
	const resizeBoundsRef = useRef<ClassicyDesktopBox | null>(null);
	// The least size the window can still be used at (its title bar whole
	// above its grow box, its boxes clear of one another), measured off the
	// drawn window when a resize gesture starts: no resize gives less.
	const resizeSmallestRef = useRef<[number, number]>([0, 0]);
	// The farthest right and bottom a resize's frame may reach (viewport
	// pixels): the desktop's edges, less a taskbar's band on the right and
	// bottom (the work area's), the shadow and the cap margin (the
	// zoom margin; none under the Windows shell), where the size caps end, so
	// a resize to the corner stops with the shadow that margin in and is
	// drawn at the size it stores. A window already past it keeps its size
	// under a pointer that grows it (`computeClassicyWindowResize`).
	const resizeLimitRef = useRef<[number, number]>([
		Number.POSITIVE_INFINITY,
		Number.POSITIVE_INFINITY,
	]);
	// The whole-interface scale (#365) read when a resize gesture starts. The
	// gesture measures the window and the desktop with getBoundingClientRect
	// (the scaled viewport's space) but stores the size and position as layout
	// px, so every captured rect, origin, bound and limit above is divided into
	// layout px at capture and the live pointer is divided by this in the move
	// handlers. Held for the gesture (not re-read mid-drag), so the baseline and
	// the pointer always share one scale. 1 at life size, where all of this is
	// the identity.
	const resizeScaleRef = useRef<number>(1);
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
		watchEscapeCancel();
	};
	// While a press lasts, Escape takes the move or resize back under a
	// layout that declares `input.escapeCancels` (WIG Ch.4 "Shortcut Keys",
	// p.27: ESC cancels "a direct manipulation operation"; Windows' own
	// move and size loop restores the rect on ESC): the window returns to
	// the position and size the press found (`gestureStartRef`) and the
	// gesture ends. Absent the key, nothing listens.
	const gestureStartRef = useRef<{
		position: [number, number];
		recordSize: [number, number];
		drawnSize: [number, number];
		inline: { width: string; height: string; left: string; top: string };
	} | null>(null);
	const stopEscapeCancelRef = useRef<(() => void) | null>(null);
	const stopEscapeCancel = () => {
		stopEscapeCancelRef.current?.();
		stopEscapeCancelRef.current = null;
	};
	const escapeCancelRef = useRef<() => void>(() => {});
	const watchEscapeCancel = () => {
		stopEscapeCancel();
		const el = windowRef.current;
		gestureStartRef.current = {
			position:
				kind === "popup" ? recordPosition() : [ws.position[0], ws.position[1]],
			recordSize: [ws.size[0], ws.size[1]],
			drawnSize: [size[0], size[1]],
			inline: {
				width: el?.style.width ?? "",
				height: el?.style.height ?? "",
				left: el?.style.left ?? "",
				top: el?.style.top ?? "",
			},
		};
		stopEscapeCancelRef.current = onClassicyEscapeCancel(
			() => escapeCancelRef.current(),
			layout,
		);
	};
	// A keyboard Move or Size mode in progress (`startKeyboardMode`), or null,
	// and what its input does, updated every render (as docMoveHandlerRef
	// is) so the mode's document listeners always see fresh state.
	const keyboardModeRef = useRef<ClassicyWindowKeyboardModeState | null>(null);
	const keyboardModeHandlersRef = useRef<{
		onArrow: (key: ClassicyWindowArrowKey) => void;
		onPointerMove: (pointer: [number, number]) => void;
		onEnd: (end: ClassicyWindowKeyboardModeEnd) => void;
	}>({ onArrow: () => {}, onPointerMove: () => {}, onEnd: () => {} });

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
			stopEscapeCancelRef.current?.();
			stopEscapeCancelRef.current = null;
		};
	}, []);

	// Where the window opens, for a window `windowSize` big, on the desktop
	// `el` is on (the page's desktop before the window is in the page): in
	// the room there (`classicyWindowRoom`), under the menu bar as drawn
	// there, counting the shadow `el` paints at Mac OS's own places. The
	// window is kept where its size caps (windowStyle) draw it whole: its
	// frame, its drop shadow and the cap margin inside the room, as far as
	// the room holds them. One larger than that is placed as its caps will
	// draw it, at the room's size less its shadow and margins (both margins
	// across, so a centered one stays centered; none above, under the band),
	// and is clamped to the band and the margin, where the caps count from.
	const placeInRoom = useCallback(
		(
			el: HTMLElement | null,
			windowSize: [number, number],
			clampSize: [number, number] = windowSize,
		): [number, number] => {
			const room = classicyWindowRoom(el);
			const [shadowX, shadowY] = el ? classicyWindowShadowReach(el) : [0, 0];
			const margin = maximizes
				? 0
				: readClassicyThemeVar("--window-zoom-margin", undefined, el);
			const insets = classicyTaskbarInsetsOf(taskbarBand);
			const [minX, minY] = windowViewportFloor(menuBarHeight, taskbarBand);
			const roomW = room[0] - insets.right - minX - shadowX - 2 * margin;
			const roomH = room[1] - insets.bottom - minY - shadowY - margin;
			const fitToRoom = (frame: [number, number]): [number, number] => [
				Math.min(frame[0], Math.max(0, roomW)),
				Math.min(frame[1], Math.max(0, roomH)),
			];
			const fitted = fitToRoom(windowSize);
			const clampFitted = fitToRoom(clampSize);
			return clampWindowPositionToViewport(
				resolvePosition(
					initialPosition,
					fitted,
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
					// The taskbar's band comes off the room as the menu bar's does.
					taskbarBand,
				),
				[clampFitted[0] + shadowX + margin, clampFitted[1] + shadowY + margin],
				menuBarHeight,
				room,
				taskbarBand,
			);
		},
		[initialPosition, menuBarHeight, centering, taskbarBand, maximizes],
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
	// The width a pop-up window is laid out at, which holds its left inside the
	// desktop (`ws`, below): a release changes both in one render, before the
	// new width is in the page, so the left is held again once it is.
	const [popupWidth, setPopupWidth] = useState(0);
	// The content height an open pop-up window is docked at, lifted or lowered
	// there by its tab; null for its full height, its own. It lasts until the
	// window closes and is no part of the record.
	const [dockedHeight, setDockedHeight] = useState<number | null>(null);
	// What is drawn during a move of a pop-up window under the live feedback;
	// null where the press found it. `top` is a freed window's, and `height` as
	// the docked height is.
	const [popupMoving, setPopupMoving] = useState<{
		docked: boolean;
		closed: boolean;
		left: number;
		top: number;
		height: number | null;
	} | null>(null);
	const popupDrawn = kind === "popup" ? popupMoving : null;
	const popupHeight =
		kind === "popup" ? (popupDrawn ? popupDrawn.height : dockedHeight) : null;
	// The bounds of a drag of a pop-up window, in the desktop's own pixels.
	const popupBounds = (
		el: HTMLElement | null,
		scale: number,
	): ClassicyWindowDragBounds => {
		const { width, height } = classicyDesktopBox(el);
		return classicyWindowDragBounds(
			classicyWorkAreaBox({ left: 0, top: 0, width, height }, taskbarBand),
			classicyScreenMenuBarUnderside(el, menuBarHeight * scale) / scale,
		);
	};
	// The left, `left` or the nearest to it, that keeps a pop-up window's tab on
	// the desktop; null where no tab is laid out.
	const popupLeftHeldByTab = (
		el: HTMLElement | null,
		left: number,
	): number | null => {
		const scale = classicyActiveUiScale();
		const tab = popupTabBox(el, scale);
		if (!(tab.width > 0)) return null;
		return (
			classicyPopupHeldLeft(
				left + tab.left,
				tab.width,
				popupBounds(el, scale),
			) - tab.left
		);
	};
	// The width a window has rolled up, 0 for one that is open. A package can
	// draw it narrower than the open window, which is the width `ws` reads in
	// the render that rolls it up: held by that one, a window that hangs past
	// the desktop's left edge would be wholly off it.
	const [collapsedWidth, setCollapsedWidth] = useState(0);
	const isCollapsed = currentWindow?.collapsed === true;
	useLayoutEffect(() => {
		setCollapsedWidth(isCollapsed ? (windowNode?.offsetWidth ?? 0) : 0);
	}, [isCollapsed, windowNode]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: desktopEpoch, popupWidth and collapsedWidth are triggers: the desktop's box and the window's width are read when they change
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
			windowType: kind,
		};

		if (currentWindow) {
			// Maximized (`window.zoom: "maximize"`): the frame lies just
			// outside the work area by design, at a negative left and above
			// the top band, so the stored rect stands unclamped.
			if (maximizable && currentWindow.zoomed === true) {
				return currentWindow;
			}
			// While this mount's move is under way the record holds what the
			// move put there, a position within reach by construction: it is
			// drawn as it is, and no layout is read per move. A pop-up window's
			// move writes nothing there, and its left stays held.
			if (isDraggingRef.current && kind !== "popup") return currentWindow;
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
			// A pop-up window rests on the desktop's bottom edge (windowStyle),
			// so only its left is held, inside the desktop's width: the whole
			// window's when it is open, its tab's when it is closed, as a slide
			// leaves it. Its stored top is not drawn: it passes through, and is
			// where the window is drawn when its kind is a document window's
			// again.
			if (kind === "popup") {
				const [left, top] = currentWindow.position;
				const held = currentWindow.collapsed
					? popupLeftHeldByTab(windowNode, left)
					: null;
				if (held !== null) return { ...currentWindow, position: [held, top] };
				const width = windowNode?.offsetWidth || currentWindow.size[0];
				return {
					...currentWindow,
					position: [Math.max(0, Math.min(left, desktop.width - width)), top],
				};
			}
			// A taskbar's band is held clear of as the menu bar's is, on
			// every render: a window that registered before the taskbar
			// measured its band (the same commit) is drawn above it at once.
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
					taskbarBand,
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
		maximizable,
		menuBarHeight,
		placedPosition,
		resolvedPosition,
		resolvedSize,
		resolvedMinimumSize,
		windowNode,
		taskbarBand,
		kind,
		desktopEpoch,
		popupWidth,
		collapsedWidth,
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
		kind,
		sideBar,
		closable,
		zoomable,
		collapsable,
		// The size of the grow box, which is that of the bars.
		smallScrollBars,
		fullScrollBars,
	]);
	// How far past its content box the window's ink reaches on the right and
	// at the bottom: its frame (padding and border, both sides) and its drop
	// shadow. The height and width caps (windowStyle) keep that ink inside
	// the desktop, as a zoom's standard state does. Measured once the window
	// is laid out, again when what draws its frame or shadow may change (the
	// theme, the package, the window's kind, its activation); it does not
	// depend on the window's size or place. A collapsed window needs none,
	// but for a side-titled one, which keeps its height cap. A pop-up
	// window's is its frame alone (`popupMaxHeight`).
	const [frameReach, setFrameReach] = useState<[number, number]>([0, 0]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: keyed on what draws the frame and its shadow (the theme, the package, the window's kind and activation), not on the size or place, which the measurement does not depend on
	useLayoutEffect(() => {
		const el = windowRef.current;
		if (!el || (ws.collapsed && !sideBar) || ws.closed) return;
		const next =
			kind === "popup"
				? classicyWindowChromeSize(el)
				: classicyWindowFrameReach(el);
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
		kind,
		sideBar,
		modal,
	]);
	// Where the window's size caps (windowStyle) count the room from: its
	// place, so a window opened or left (by a desktop that shrank) taller or
	// wider than the room right of and below it is drawn at that room, its
	// frame and grow box on the desktop. A window the user moves is not
	// squashed by the move, as Mac OS 8's DragWindow never resizes one: from
	// the move's start the caps count from the highest and leftmost place the
	// window has had since (`capOrigin`, per axis; infinite: the place), so
	// it may be dragged past the desktop's right or bottom edge at the size
	// it has. That holds until the desktop shrinks along the axis, which
	// leaves the window counted from its place again, and until the window
	// closes; a window drawn again after a reload counts from its place.
	const [capOrigin, setCapOrigin] = useState<[number, number]>(UNHELD_CAPS);
	const capFrom: [number, number] = [
		Math.min(capOrigin[0], ws.position[0]),
		Math.min(capOrigin[1], ws.position[1]),
	];
	// The taskbar's band on the right and bottom edges, which the caps leave
	// out of the room as the placement (`placeInRoom`) does: they count to
	// the work area's right and bottom, so a window opened or left over-tall
	// above a taskbar keeps its frame and grow box clear of it.
	const capBand = classicyTaskbarInsetsOf(taskbarBand);
	const holdCapOrigin = () => {
		const at = ws.position;
		setCapOrigin((prev) => [
			Math.min(prev[0], at[0]),
			Math.min(prev[1], at[1]),
		]);
	};
	useEffect(() => {
		if (ws.closed) setCapOrigin(UNHELD_CAPS);
	}, [ws.closed]);
	// The desktop's size when last seen, so a shrink along an axis is told
	// from a growth.
	const capDesktopRef = useRef<[number, number] | null>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: desktopEpoch is a trigger: the desktop's box is read when it changes
	useEffect(() => {
		const box = classicyDesktopBox(windowNode);
		const prev = capDesktopRef.current;
		capDesktopRef.current = [box.width, box.height];
		if (!prev) return;
		const shrank = [box.width < prev[0], box.height < prev[1]];
		if (!shrank[0] && !shrank[1]) return;
		setCapOrigin((held) => {
			const next: [number, number] = [
				shrank[0] ? Number.POSITIVE_INFINITY : held[0],
				shrank[1] ? Number.POSITIVE_INFINITY : held[1],
			];
			return next[0] === held[0] && next[1] === held[1] ? held : next;
		});
	}, [desktopEpoch, windowNode]);
	// The most content a gesture that lifts the caps (a frame-edge or
	// keyboard resize) may size the window to, so the caps that count from
	// wherever the gesture leaves it draw it as stored: a right or bottom
	// edge, which leaves the place where it is, the room the caps give from
	// where they count now (`capFrom`); a left or top edge, which may move
	// the place as far as the band, the room from that floor.
	const gestureContentCaps = (
		el: HTMLElement,
	): ClassicyWindowEdgeResizeCaps => {
		const margin = capMarginOf(el);
		return {
			fromPlace: windowContentCap(el, capFrom, frameReach, margin, taskbarBand),
			fromFloor: windowContentCap(
				el,
				windowViewportFloor(menuBarHeight, taskbarBand),
				frameReach,
				margin,
				taskbarBand,
			),
		};
	};
	const drawnMinimumSize = useMemo<[number, number]>(
		() => [
			Math.max(resolvedMinimumSize[0], resizable ? smallestSize[0] : 0),
			Math.max(resolvedMinimumSize[1], resizable ? smallestSize[1] : 0),
		],
		[resolvedMinimumSize, resizable, smallestSize],
	);
	// biome-ignore lint/correctness/useExhaustiveDependencies: the sizes are triggers: the width is read when what draws it changes
	useLayoutEffect(() => {
		if (kind === "popup") setPopupWidth(windowRef.current?.offsetWidth ?? 0);
	}, [kind, size[0], drawnMinimumSize[0]]);
	useEffect(() => {
		if (kind !== "popup" || ws.collapsed || ws.closed) setDockedHeight(null);
	}, [kind, ws.collapsed, ws.closed]);

	useEffect(() => {
		wsPositionRef.current = ws.position as [number, number];
	}, [ws.position]);

	// What the store's `collapsed` means under the active package
	// (`layout.window.collapse`, plan 0020-w98 §5 "Minimize"). `"shade"` (the
	// default, every package but the Windows shell): WindowShade, so `shaded`
	// is `ws.collapsed` and nothing below changes. `"minimize"`: a primary
	// window leaves the screen (`minimized`) and keeps its whole tree
	// mounted; a modal or a palette has no taskbar button to come back from,
	// so its collapse is ignored (`collapseIgnored`): drawn expanded, its
	// stored flag kept for a package that shades it. Render decisions read
	// `shaded`; the guards that must not measure or move a window that is not
	// drawn at its size read `collapsedOrMinimized`.
	const minimizes = layout.window.collapse === "minimize";
	const collapseIgnored =
		minimizes && !isClassicyPrimaryWindow({ modal, windowType: kind });
	const minimized = ws.collapsed === true && minimizes && !collapseIgnored;
	const recordShaded = ws.collapsed === true && !minimizes;
	// A pop-up window's move may draw a closed one open, and the reverse.
	const shaded = popupDrawn ? popupDrawn.closed : recordShaded;
	const collapsedOrMinimized = recordShaded || minimized;
	// Maximized: zoomed under `window.zoom: "maximize"` (a palette's or a
	// dialog's ignored zoom excepted). It neither moves nor sizes, draws no
	// frame edges or grow box, is not re-centered, and its root carries
	// `classicyWindowMaximized`; the rect is re-applied when the work area
	// changes (below).
	const maximized = maximizable && ws.zoomed === true;
	// The sizing border (`layout.window.frameEdges: "resize"`): a resizable
	// window drawn at its size has one, its four edges and eight corner arms
	// sizing it, and its root carries `classicyWindowSizingBorder`. A
	// maximized window has none (Windows sizes no maximized window: Wine's
	// `sys_command_size_move` returns at once), and neither has a shaded or
	// minimized one, which is not drawn at its size. A pop-up window has no
	// frame to press: only its tab moves it.
	const sizingBorder =
		frameEdgesSize &&
		resizable &&
		!maximized &&
		!collapsedOrMinimized &&
		kind !== "popup";
	// A minimized app's palettes go with it (WIG Ch.8, p.145): under
	// minimize, a palette is hidden while its app has an open primary window
	// and every one is minimized, read from the app record already subscribed.
	const hiddenWithApp =
		minimizes && kind === "utility" && !modal
			? classicyAppPalettesHidden(currentApp)
			: false;

	// The frame the window draws, `[width, height]`, measured where its
	// width does not depend on its place. A box sized by its content (an
	// alert, a dialog: `width: auto`) is only as wide as the room right of
	// its left edge lets it be, so measured where an estimate put it, it
	// would be narrower than its content, placed by that width, wider, and
	// moved again (three places in three frames, Reset PRAM's alert on a
	// 640×480 desktop). With a symbolic left it is measured at the room's
	// left edge, where it has all the room it can have; a numeric left is
	// where it is drawn. Its size caps are lifted while it is measured, since
	// they count from where it is now: the frame it would draw uncapped is
	// what `placeInRoom` fits to the room.
	const measureFrame = (el: HTMLElement): [number, number] => {
		const symbolicLeft = typeof initialPosition[0] !== "number";
		const { left, maxWidth, maxHeight } = el.style;
		if (symbolicLeft) el.style.left = "0px";
		el.style.maxWidth = "none";
		el.style.maxHeight = "none";
		const rect = el.getBoundingClientRect();
		if (symbolicLeft) el.style.left = left;
		el.style.maxWidth = maxWidth;
		el.style.maxHeight = maxHeight;
		return [rect.width, rect.height];
	};

	// The width cap (windowStyle, which says what it counts), also set while
	// a collapsed window is measured as the open one it was (below).
	const maxWidthCap = `calc(100%${capBandCss(capBand.right)} - ${capFrom[0]}px - ${frameReach[0]}px - ${capMarginCss})`;

	// `read` with a shaded side-titled window laid out as when it is open, the
	// inline sizes and the whole pixels `useClassicyWholePixelWindow` fits it
	// to included, and everything put back after: its hidden contents
	// give it no width, and so wrap at every word. Synchronous, so nothing of
	// it is painted.
	const measuredOpen = <R,>(el: HTMLElement, read: () => R): R => {
		const { width, height, minWidth, maxWidth } = el.style;
		el.classList.remove("collapsed");
		el.style.width = size[0] === 0 ? "auto" : `${size[0]}px`;
		el.style.height = size[1] === 0 ? "auto" : `${size[1]}px`;
		el.style.minWidth = `${drawnMinimumSize[0]}px`;
		el.style.maxWidth = maxWidthCap;
		const contents = el.querySelector<HTMLElement>(
			":scope > .classicyWindowContents",
		);
		const { paddingBottom = "", paddingRight = "" } = contents?.style ?? {};
		if (centering === "wholePixel")
			fitClassicyWindowContents(el, [size[0] === 0, size[1] === 0]);
		try {
			return read();
		} finally {
			if (contents) {
				contents.style.paddingBottom = paddingBottom;
				contents.style.paddingRight = paddingRight;
			}
			el.classList.add("collapsed");
			el.style.width = width;
			el.style.height = height;
			el.style.minWidth = minWidth;
			el.style.maxWidth = maxWidth;
		}
	};

	// The height a side-titled window sized by its contents (`height: auto`)
	// keeps while it is shaded: the one it has open, where its squeezed
	// contents would make it taller. Measured in the commit that shades it
	// (or draws it shaded, after a reload), and drawn before the browser
	// paints. Null until then, and while it cannot be measured (a hidden
	// app's window, jsdom).
	const [sideShadedHeight, setSideShadedHeight] = useState<number | null>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: run when the window is shaded, its element changes or its app is shown, and when what lays it out open may change (the theme, the package, its frame); the rest is read as it is then
	useLayoutEffect(() => {
		const el = windowRef.current;
		if (!el || !shaded || !sideBar || size[1] !== 0) return;
		const drawn = measuredOpen(el, () => classicyWindowContentSize(el)[1]);
		if (drawn > 0) setSideShadedHeight(drawn);
	}, [
		shaded,
		sideBar,
		size[0],
		size[1],
		windowNode,
		currentApp?.hidden === true,
		activeTheme,
		packageId,
		frameReach[0],
	]);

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
		// Nor while the keyboard moves or sizes it.
		!keyboardModeRef.current &&
		// A collapsed window is its title bar, rolled up in place (the
		// WindowShade): placing it again by that height would carry the bar
		// to the middle of the screen, or down to its bottom anchor. Off the
		// screen (minimized, or a palette hidden with its app) the window
		// measures 0 × 0, and a maximized one keeps the work area's rect.
		!collapsedOrMinimized &&
		!hiddenWithApp &&
		!maximized;

	// Placed before it is first drawn: a window becoming open (mounting open,
	// reopening, or its app shown again) is measured as laid out, in this
	// commit, and drawn where that frame belongs (Mac OS draws an alert once,
	// in place). The place goes on the element at once, so what this commit's
	// later layout effects measure (the zoom rectangles' end) is where it
	// shows, and into the state the next render draws, which runs before the
	// browser paints. Not laid out (a hidden app's window, jsdom): left to the
	// observer below. A window opened at numeric coordinates is drawn there,
	// unless its measured frame would not fit there (the place before it was
	// laid out counted its content size alone): then it is moved in by the
	// same clamp, once, as it first opens (a window with a record is drawn
	// where the record has it).
	const appHiddenForPlacement = currentApp?.hidden === true;
	const opensAtNumericPlace = () =>
		!hasSymbolicPosition &&
		!currentWindow &&
		!userRepositionedRef.current &&
		!isDraggingRef.current &&
		!isResizingRef.current &&
		!keyboardModeRef.current &&
		!collapsedOrMinimized &&
		!hiddenWithApp &&
		!maximized;
	// biome-ignore lint/correctness/useExhaustiveDependencies: run when the window opens, its element changes or its app is shown; the rest is read as it is then
	useLayoutEffect(() => {
		if (
			ws.closed ||
			appHiddenForPlacement ||
			!(placesByFrame() || opensAtNumericPlace())
		)
			return;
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
		// A pop-up window's top stays `auto` (windowStyle), here and wherever a
		// gesture writes the element's place: React does not write a style that
		// has not changed, so a top set here would keep it off the bottom edge.
		if (kind !== "popup") el.style.top = `${position[1]}px`;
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
	// Whether the size caps (windowStyle) draw the window smaller than its
	// size, measured for `scrollable="whenCapped"` alone (below), and so
	// whether such a window scrolls (`scrolls`).
	const [capped, setCapped] = useState(false);
	// While such a window is capped, the size its contents' inner box
	// (`classicyWindowContentsInner`) has at the window's size, given it as a
	// minimum, so the contents keep their layout and scroll instead of
	// reflowing; null otherwise (no inline minimum, the box drawn as a
	// non-scrolling window's). Counted from `capInsideRef`: how much smaller
	// than the window's content box the inner box is, measured while no
	// scroll bar is drawn.
	const [capInnerMinimum, setCapInnerMinimum] = useState<
		[number, number] | null
	>(null);
	const capInsideRef = useRef<[number, number] | null>(null);
	const contentsInnerRef = useRef<HTMLDivElement | null>(null);
	const scrolls =
		scrollable === true || (scrollable === "whenCapped" && capped);
	// Whether the contents' scroll area draws a head (a list's column titles
	// above its scrolling region, `classicyScrollAreaHead`), which then takes
	// over the header's bottom edge: the header is marked
	// `classicyWindowHeaderAboveHead` meanwhile.
	const [contentsHasHead, setContentsHasHead] = useState(false);
	// A shaded window's contents have no room (no height, or no width beside a
	// side title bar) and overflow whatever they hold: it keeps the bars it had
	// open, which a zoom from a side bar counts (`measuredOpen`), and takes up
	// what was reported last when it opens. Bars drawn while it is shaded would
	// take their own room from the open window, where contents that fit with
	// less than a bar to spare would then keep them.
	const shadedRef = useRef(shaded);
	shadedRef.current = shaded;
	const reportedOverflowRef = useRef(false);
	const onContentOverflow = useCallback(
		(overflow: { vertical: boolean; horizontal: boolean }) => {
			reportedOverflowRef.current = overflow.vertical || overflow.horizontal;
			if (!shadedRef.current) setContentOverflows(reportedOverflowRef.current);
		},
		[],
	);
	useLayoutEffect(() => {
		if (!shaded) setContentOverflows(reportedOverflowRef.current);
	}, [shaded]);
	// A placard lives in the horizontal scroll bar's gutter (HIGOS8 p.46), so
	// a window with one keeps its bars. A package whose layout keeps the bars
	// in the fits state (System 7: "If the document is no larger than the
	// window, the scroll bars are inactive", HIG p.160) keeps them for a
	// document window, one with a size box; a utility window or one the user
	// cannot resize stays bare until its content overflows. `fitsScrollBars`
	// overrides either way (a movie or a card is not a document).
	const packageKeepsFitsBars = useClassicyFitsScrollBars();
	const keepsFitsBars =
		fitsScrollBars ?? (packageKeepsFitsBars && resizable && kind !== "utility");
	const showScrollBars =
		scrolls && (contentOverflows || Boolean(placard) || keepsFitsBars);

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
		// A minimized window (or a palette hidden with its app) is off the
		// screen, so it holds no keyboard (`window.collapse: "minimize"`).
		active:
			!ws.closed &&
			!!ws.focused &&
			currentApp?.hidden !== true &&
			!minimized &&
			!hiddenWithApp,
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

	// Under the Windows shell a modal that an inactive app opens while the
	// user is not working in the page opens in the background, its app's
	// taskbar button flashing (`classicyModalOpensInBackground`, plan 0020-w98
	// E3). Decided once, as the window first renders.
	const opensInBackgroundRef = useRef<boolean | null>(null);
	if (opensInBackgroundRef.current === null) {
		opensInBackgroundRef.current = classicyModalOpensInBackground({
			modal,
			hasTaskbar: layout.taskbar !== undefined,
			appFocused: currentApp?.focused === true,
			userActive: classicyUserIsActive(),
		});
	}
	const opensInBackground = opensInBackgroundRef.current;
	// Such a dialog takes the keyboard only once the user activates it: its
	// initial focus (the default button, else its first control) moves in
	// then, unless the click that activated it already put the focus inside.
	useEffect(() => {
		if (!opensInBackground || !modal || ws.closed || !ws.focused) return;
		const root = windowRef.current;
		if (!root || root.contains(document.activeElement)) return;
		const target =
			initialFocusRef?.current ??
			root.querySelector<HTMLElement>(
				'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',
			) ??
			root;
		target.focus({ preventScroll: true });
	}, [opensInBackground, modal, ws.closed, ws.focused, initialFocusRef]);

	const windowRegistered = useRef(false);
	// The kind last sent with `ClassicyWindowOpen`.
	const sentKindRef = useRef(kind);
	const lastMenuBarSignatureRef = useRef<string | undefined>(undefined);
	useEffect(() => {
		// It registers once, and again when its kind has changed (its prop, or
		// the active package), so the record says what is drawn. A closed one
		// waits until it is next open: the reducer reopens a window that
		// registers.
		const kindChanged = sentKindRef.current !== kind && !ws.closed;
		if (!windowRegistered.current || kindChanged) {
			windowRegistered.current = true;
			sentKindRef.current = kind;
			// A genuinely new window is focused by the ClassicyWindowOpen handler;
			// a persisted window re-registering must not steal focus. Menu-closure
			// refresh for the focused window happens in the ws.focused effect below.
			// #278: collapsable/modal come from props, not `ws` — a persisted
			// record restored into `ws` may predate them or be stale. The
			// kind is `kind` for the same reason: `ws` holds the record's.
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
					windowType: kind,
					...(opensInBackground ? { background: true } : {}),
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
		kind,
		opensInBackground,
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
		stopEscapeCancel();
		pendingDragRef.current = false;
		tabPressRef.current = null;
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
		edgeResizeRef.current = null;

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
		return resizeStoredPosition(position ?? drawnPosition(fallback));
	};

	// The position a resize stores for a window drawn at `position`: a pop-up
	// window's stored top is not where it is drawn, and is kept for the day it
	// is a document window.
	const resizeStoredPosition = (
		position: [number, number],
	): [number, number] =>
		kind === "popup" ? [position[0], ws.position[1]] : position;

	// The move's feedback with the pointer at this point: the window itself
	// carried there, or, under the outline feedback, its outline, drawn while
	// the pointer is inside the drag's bounds and gone outside them (the
	// window stays where it is until the release).
	const followDrag = (clientX: number, clientY: number) => {
		const popup = moveGestureRef.current?.popup;
		if (popup) {
			followPopupDrag(popup, clientX, clientY);
			return;
		}
		const position = draggedPosition(clientX, clientY);
		const outline = outlineRef.current;
		if (!outline) {
			setMoving(true, position);
			return;
		}
		const gesture = moveGestureRef.current;
		const docking = docksHere(gesture?.dock, clientX, clientY);
		if (docking) {
			// A pop-up window's there: its tab centered on the pointer, its top
			// the dragged window's, and its body from the dragged left.
			const { dock, pointer } = docking;
			placePopupOutline(
				outline,
				position[0],
				dock.width,
				position[1],
				pointer[0] - dock.tab.width / 2,
				dock.tab,
			);
			return;
		}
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
		// getBoundingClientRect is in the viewport's (scaled) space; the window's
		// stored position is layout px, so divide out the whole-interface scale
		// (#365). At the default scale of 1 this changes nothing.
		const scale = classicyActiveUiScale();
		return [(rect.left - originX) / scale, (rect.top - originY) / scale];
	};

	// The record's own place, which a pop-up window's move stores where it
	// changes none: the drawn one is held on the desktop, and has no top.
	const recordPosition = (): [number, number] => {
		const [left, top] = currentWindow?.position ?? ws.position;
		return [left, top];
	};

	// A pop-up window as it is open at its full height, which a closed or a
	// lowered one does not show: drawn so, read, and put back in one pass, so
	// nothing of it is painted. Lengths are the viewport's over `scale`.
	const measurePopupAtFullHeight = (el: HTMLElement, scale: number) => {
		const measure = () => {
			const height = el.getBoundingClientRect().height / scale;
			return {
				height,
				contentHeight: Math.max(0, height - classicyWindowChromeSize(el)[1]),
				tabAbove: popupTabBox(el, scale).above,
			};
		};
		if (!ws.collapsed && dockedHeight === null) return measure();
		// A taller window may scroll its contents less far.
		const scrolled = Array.from(el.querySelectorAll("*"))
			.filter((part) => part.scrollTop !== 0 || part.scrollLeft !== 0)
			.map((part) => [part, part.scrollTop, part.scrollLeft] as const);
		const { className } = el;
		const { height, minHeight, maxHeight } = el.style;
		// A closed window has its header in the page, not displayed.
		const header = el.querySelector<HTMLElement>(
			":scope > .classicyWindowHeader",
		);
		const headerDisplay = header?.style.display ?? "";
		if (header) header.style.display = "";
		el.classList.remove("collapsed");
		el.style.height = size[1] === 0 ? "auto" : `${size[1]}px`;
		el.style.minHeight = `${drawnMinimumSize[1]}px`;
		el.style.maxHeight = popupMaxHeight(
			menuBarHeight,
			classicyWindowChromeSize(el)[1],
		);
		const measured = measure();
		el.className = className;
		Object.assign(el.style, { height, minHeight, maxHeight });
		if (header) header.style.display = headerDisplay;
		for (const [part, top, left] of scrolled) {
			part.scrollTop = top;
			part.scrollLeft = left;
		}
		return measured;
	};

	// Arms the move of a pop-up window's tab. The window's bottom edge is the
	// desktop's and its left is known, so both place the pointer on the
	// desktop, wherever that is in the page and whatever its scale.
	const armPopupMove = (
		el: HTMLElement,
		clientX: number,
		clientY: number,
		scale: number,
	): ClassicyWindowPopupGesture => {
		const box = el.getBoundingClientRect();
		const bottom = classicyDesktopBox(el).height;
		const left = ws.position[0];
		const corner: [number, number] = [
			box.left / scale - left,
			box.bottom / scale - bottom,
		];
		const tab = popupTabBox(el, scale);
		const full = measurePopupAtFullHeight(el, scale);
		const closedTabTop = bottom - tab.height;
		const closed = ws.collapsed === true;
		return {
			press: {
				closed,
				point: [clientX / scale - corner[0], clientY / scale - corner[1]],
				tabTop: closed ? closedTabTop : bottom - tab.above,
				closedTabTop,
				fullTabTop: bottom - full.tabAbove,
				canFree: onPopupChange !== undefined,
			},
			move: { axis: null, free: false },
			bounds: popupBounds(el, scale),
			corner,
			left,
			width: box.width / scale,
			tab,
			fullHeight: full.height,
			fullContentHeight: full.contentHeight,
			tabInset: full.height - full.tabAbove,
		};
	};

	// What the move of a document window that may dock needs; undefined for any
	// other window: one whose app does not take the change of kind, a modal, a
	// palette, and every window under a package that draws no pop-up window.
	const armDocking = (
		el: HTMLElement,
		clientX: number,
		clientY: number,
		scale: number,
	): ClassicyWindowDockGesture | undefined => {
		if (
			kind !== "document" ||
			modal ||
			layout.window.popup !== true ||
			!onPopupChange
		)
			return undefined;
		const box = el.getBoundingClientRect();
		const [originX, originY] = classicyContainingBlockOrigin(el);
		return {
			bounds: popupBounds(el, scale),
			corner: [originX / scale, originY / scale],
			bottom: classicyDesktopBox(el).height,
			grab: [(clientX - box.left) / scale, (clientY - box.top) / scale],
			width: box.width / scale,
			tab: dockedTabSize(el, scale),
		};
	};

	// Whether a move let go there docks its window, and if so, where the
	// pointer is on the desktop; else null.
	const docksHere = (
		dock: ClassicyWindowDockGesture | undefined,
		clientX: number,
		clientY: number,
	) => {
		if (!dock) return null;
		const pointer = popupPointer(dock, clientX, clientY);
		return classicyPopupInDockBand(pointer, dock.bounds)
			? { dock, pointer }
			: null;
	};

	const popupPointer = (
		{ corner }: { corner: [number, number] },
		clientX: number,
		clientY: number,
	): [number, number] => {
		const scale = moveGestureRef.current?.scale ?? 1;
		return [clientX / scale - corner[0], clientY / scale - corner[1]];
	};

	// The window's left moved across with the pointer, as it is or, docked,
	// held so that its tab stays on the desktop.
	const popupMovedLeft = (
		{ press, bounds, left, tab }: ClassicyWindowPopupGesture,
		pointer: readonly [number, number],
		docked: boolean,
	): number => {
		const moved = left + pointer[0] - press.point[0];
		if (!docked) return moved;
		return (
			classicyPopupHeldLeft(moved + tab.left, tab.width, bounds) - tab.left
		);
	};

	// The content height that docks the window with its tab's top at `tabTop`;
	// null for its full height.
	const popupDockedHeight = (
		{ press, fullContentHeight }: ClassicyWindowPopupGesture,
		tabTop: number,
	): number | null =>
		tabTop <= press.fullTabTop
			? null
			: Math.max(0, fullContentHeight - (tabTop - press.fullTabTop));

	// Where the move has the window with the pointer there: null outside the
	// drag's bounds, where it is as the press found it.
	const popupPlaceAt = (
		popup: ClassicyWindowPopupGesture,
		pointer: [number, number],
	): ClassicyWindowPopupPlace | null => {
		const { press, move, bounds, width } = popup;
		if (!classicyPopupReaches(pointer, bounds)) return null;
		if (move.axis === "slide")
			return {
				docked: true,
				closed: true,
				left: popupMovedLeft(popup, pointer, true),
				tabTop: press.closedTabTop,
			};
		const tabTop = classicyPopupTabTop(
			press,
			classicyPopupHeldPointer(press, pointer, bounds),
		);
		if (move.free && !classicyPopupInDockBand(pointer, bounds))
			return {
				docked: false,
				closed: false,
				left: popupMovedLeft(popup, pointer, false),
				tabTop,
			};
		const left = move.free ? popupMovedLeft(popup, pointer, true) : popup.left;
		const closed = tabTop >= press.closedTabTop;
		// Open, the whole window is held on the desktop (`ws`).
		const room = classicyDesktopBox(windowRef.current).width - width;
		return {
			docked: true,
			closed,
			left: closed ? left : Math.max(0, Math.min(left, room)),
			tabTop,
		};
	};

	// Draws the outline of a pop-up window with its tab's top at `tabTop`: the
	// tab and the body under it, down to the desktop's bottom edge, or the tab
	// alone where the body has no height left.
	const placePopupOutline = (
		outline: ClassicyWindowOutlineHandle,
		left: number,
		width: number,
		tabTop: number,
		tabLeft: number,
		tab: { width: number; height: number },
	) => {
		const bodyTop = tabTop + tab.height;
		const bodyHeight = classicyDesktopBox(windowRef.current).height - bodyTop;
		if (bodyHeight > 0)
			outline.place([left, bodyTop], [width, bodyHeight], {
				left: tabLeft,
				width: tab.width,
				height: tab.height,
			});
		else outline.place([tabLeft, tabTop], [tab.width, tab.height]);
	};

	// The move's feedback for a pop-up window: the outline of its tab, of the
	// open pop-up window or of the document window it has become, or, live,
	// the window drawn so.
	const followPopupDrag = (
		popup: ClassicyWindowPopupGesture,
		clientX: number,
		clientY: number,
	) => {
		const pointer = popupPointer(popup, clientX, clientY);
		popup.move = classicyPopupMove(popup.press, popup.move, pointer);
		const place = popupPlaceAt(popup, pointer);
		const { width, tab, fullHeight, tabInset } = popup;
		const outline = outlineRef.current;
		if (!outline) {
			setPopupMoving(
				place && {
					docked: place.docked,
					closed: place.closed,
					left: place.left,
					top: place.tabTop - tabInset,
					height: place.docked ? popupDockedHeight(popup, place.tabTop) : null,
				},
			);
			return;
		}
		if (!place) {
			outline.place(null, [0, 0]);
			return;
		}
		const { docked, left, tabTop } = place;
		if (!docked) {
			outline.place([left, tabTop - tabInset], [width, fullHeight]);
			return;
		}
		placePopupOutline(outline, left, width, tabTop, left + tab.left, tab);
	};

	// Carries out what letting a pop-up window's tab go at `point` does
	// (`classicyPopupRelease`) and returns the place to store. With no point
	// (the pointer stream lost) nothing changes.
	const endPopupMove = (
		popup: ClassicyWindowPopupGesture,
		pointer: [number, number] | undefined,
	): [number, number] => {
		setPopupMoving(null);
		const stored = recordPosition();
		if (!pointer) return stored;
		const move = classicyPopupMove(popup.press, popup.move, pointer);
		const outcome = classicyPopupRelease(
			popup.press,
			move,
			pointer,
			popup.bounds,
		);
		const collapsed = ws.collapsed === true;
		// A window that came free and was docked again has moved across.
		const docked: [number, number] = [
			move.free ? popupMovedLeft(popup, pointer, true) : stored[0],
			stored[1],
		];
		switch (outcome.to) {
			case "toggle":
				setCollapse(!collapsed);
				return stored;
			case "slide":
				return [popupMovedLeft(popup, pointer, true), stored[1]];
			case "open":
				setDockedHeight(popupDockedHeight(popup, outcome.tabTop));
				if (collapsed) setCollapse(false);
				return docked;
			case "closed":
				if (!collapsed) setCollapse(true);
				return docked;
			case "window": {
				setDockedHeight(null);
				// It keeps its full height as a document window, low on the
				// desktop too: its size caps count from the desktop's top left,
				// as after any move (`capOrigin`).
				const floor = windowViewportFloor(menuBarHeight, taskbarBand);
				setCapOrigin((prev) => [
					Math.min(prev[0], floor[0]),
					Math.min(prev[1], floor[1]),
				]);
				onPopupChange?.(false);
				if (collapsed) setCollapse(false);
				return [
					popupMovedLeft(popup, pointer, false),
					classicyPopupTabTop(popup.press, pointer) - popup.tabInset,
				];
			}
		}
	};

	// Arms a move at the pressed point (`pressed` false: a move with no press
	// of this mount behind it, which carries the window by its corner).
	const armMoveGesture = (clientX: number, clientY: number, pressed = true) => {
		const el = windowRef.current;
		const rect = pressed ? el?.getBoundingClientRect() : undefined;
		const [originX, originY] = classicyContainingBlockOrigin(el);
		// The gesture runs in the viewport's (scaled) space (`grab` and `bounds`
		// come from getBoundingClientRect); the stored position is layout px, so
		// bring the baseline up to the viewport's space (#365). Scale 1: no-op.
		const scale = classicyActiveUiScale();
		const origin: [number, number] = [
			ws.position[0] * scale,
			ws.position[1] * scale,
		];
		// The desktop box's width and height are layout px (`clientWidth`/
		// `clientHeight`), but the pointer, `grab` and `origin` are in the
		// viewport's scaled space, so scale the box's extents to the viewport
		// before building the bounds — otherwise at a scale above 1 the right
		// and bottom bounds fall short and a drag toward those edges snaps the
		// window back (#365). Its `left`/`top` are already viewport (the taskbar
		// band and the drawn bar's underside are too), so they are left as they
		// are, and the fallback underside (used only where no bar is drawn) is
		// scaled to match. Scale 1: no-op.
		const box = classicyDesktopBox(el);
		const viewportBox =
			scale === 1
				? box
				: { ...box, width: box.width * scale, height: box.height * scale };
		const gesture = {
			origin,
			grab: [
				(rect ? clientX - rect.left : 0) + originX,
				(rect ? clientY - rect.top : 0) + originY,
			] as [number, number],
			// Four pixels under the menu bar as it is drawn, which is not
			// always the band `menuBarHeight` keeps windows clear of.
			// The taskbar's band comes off the desktop as the menu bar's does.
			bounds: classicyWindowDragBounds(
				classicyWorkAreaBox(viewportBox, taskbarBand),
				classicyScreenMenuBarUnderside(el, menuBarHeight * scale),
			),
			last: origin,
			scale,
			popup:
				kind === "popup" && el && pressed
					? armPopupMove(el, clientX, clientY, scale)
					: undefined,
			dock: el && pressed ? armDocking(el, clientX, clientY, scale) : undefined,
		};
		justDockedRef.current = false;
		moveGestureRef.current = gesture;
		return gesture;
	};

	// Where the move puts the window with the pointer at this point: with it
	// inside the drag's bounds, and back where the move found it outside them
	// (Mac OS 8.1's DragWindow, `ClassicyWindowDrag.internal.ts`). Where a
	// release docks the window it is at the pointer, below the bounds too, and
	// at the desktop's last row for a pointer under the desktop, so that it
	// stays in sight.
	const draggedPosition = (
		clientX: number,
		clientY: number,
	): [number, number] => {
		const gesture =
			moveGestureRef.current ?? armMoveGesture(clientX, clientY, false);
		const docking = docksHere(gesture.dock, clientX, clientY);
		if (docking) {
			const { dock, pointer } = docking;
			gesture.last = [
				pointer[0] - dock.grab[0],
				Math.min(pointer[1], dock.bottom - 1) - dock.grab[1],
			];
			return gesture.last;
		}
		const raw = classicyDraggedWindowPosition(
			[clientX, clientY],
			gesture.grab,
			gesture.origin,
			gesture.bounds,
		);
		// The result is in the viewport's (scaled) space (both the moved
		// `pointer - grab` and the out-of-bounds `origin` baseline are); store
		// the window's position back in layout px (#365), with the scale the
		// gesture armed at so a mid-drag scale change cannot mix baselines.
		// Scale 1: no-op.
		const scale = gesture.scale;
		gesture.last = [raw[0] / scale, raw[1] / scale];
		return gesture.last;
	};

	// Docks a document window let go at the desktop's bottom edge, closed to its
	// tab, and returns the place to store: as Mac OS 8.5 does, by the pointer
	// and not by the grab, on a whole pixel (a window may be an odd number of
	// them wide), and with the top it had, for the day it is a document window
	// again.
	const dockWindow = (left: number, top: number): [number, number] => {
		justDockedRef.current = true;
		onPopupChange?.(true);
		// Of a collapsed window it would clear the zoom by expanding it.
		if (!ws.collapsed) setCollapse(true);
		return [Math.round(left), top];
	};

	// Ends the move: the window stays where the pointer was let go, by the
	// same rule (let go outside the bounds, it is back where the move found
	// it), or, with no point (the pointer stream lost), where the move last
	// put it. A pop-up window's opens, closes, docks or comes free
	// (`endPopupMove`), and a document window's may dock it (`dockWindow`).
	const endMoveGesture = (point?: [number, number]): [number, number] => {
		const gesture = moveGestureRef.current;
		if (gesture?.popup) {
			const { popup } = gesture;
			const pointer = point && popupPointer(popup, ...point);
			moveGestureRef.current = null;
			return endPopupMove(popup, pointer);
		}
		const docking = point && docksHere(gesture?.dock, ...point);
		moveGestureRef.current = null;
		if (gesture && docking)
			return dockWindow(
				docking.pointer[0] - docking.dock.width / 2,
				gesture.origin[1] / gesture.scale,
			);
		if (!gesture) return drawnPosition(wsPositionRef.current);
		if (!point) return gesture.last;
		const raw = classicyDraggedWindowPosition(
			point,
			gesture.grab,
			gesture.origin,
			gesture.bounds,
		);
		// Viewport (scaled) space → layout px, as `draggedPosition` does, with
		// the gesture's captured scale (#365).
		const scale = gesture.scale;
		return [raw[0] / scale, raw[1] / scale];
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

	// Escape during a press (`watchEscapeCancel`): a press not yet a drag
	// ends; a move puts the window back where the press found it; a resize
	// puts back the size, the inline geometry and the position. The release
	// that follows finds no gesture (the refs are cleared) and the window
	// where it started.
	escapeCancelRef.current = () => {
		stopWatchingPointerStream();
		stopEscapeCancelRef.current = null;
		const start = gestureStartRef.current;
		gestureStartRef.current = null;
		pendingDragRef.current = false;
		tabPressRef.current = null;
		if (!start || (!isDraggingRef.current && !isResizingRef.current)) return;
		const wasResizing = isResizingRef.current;
		isDraggingRef.current = false;
		isResizingRef.current = false;
		endOutline();
		setPopupMoving(null);
		edgeResizeRef.current = null;
		pendingSizeRef.current = null;
		if (wasResizing) {
			const el = windowRef.current;
			if (el) Object.assign(el.style, start.inline);
			setSize(start.drawnSize);
			desktopEventDispatch({
				type: "ClassicyWindowResize",
				resizing: false,
				window: ws,
				size: start.recordSize,
				app: { id: appId },
			});
		}
		setDragging(false);
		setMoving(false, start.position);
		emit("dragEnd", {
			kind: wasResizing ? "resize" : "move",
			lost: false,
			canceled: true,
			input: "keyboard",
		});
	};

	// Both resize move handlers: the size from the corner opposite the grow
	// box (the rect measured on press, not the store position) and, for any
	// grow box but bottom-right, the left/top that keep that corner in place.
	const applyResize = (clientX: number, clientY: number) => {
		const edgeResize = edgeResizeRef.current;
		if (edgeResize) {
			applyEdgeResize(edgeResize, clientX, clientY);
			return;
		}
		const corner = resizeCornerRef.current;
		// The gesture's rect, origin, bounds and limit were captured in layout
		// px; the pointer is in the scaled viewport's space, so divide it by the
		// gesture's scale before clamping it to the (layout) bounds (#365). A
		// no-op at life size.
		const scale = resizeScaleRef.current || 1;
		const pointer = classicyPointWithinDesktop(
			[clientX / scale, clientY / scale],
			resizeBoundsRef.current,
		);
		const grab = resizeGrabRef.current;
		const { size, position } = computeClassicyWindowResize(
			corner,
			resizeRectRef.current,
			[pointer[0] - grab[0], pointer[1] - grab[1]],
			chromeRef.current,
			resizeInsetRef.current ??
				readClassicyThemeVar(
					"--window-resize-inset",
					undefined,
					windowRef.current,
				),
			// The minimum windowStyle draws, so the moved edge stops there.
			[drawnMinimumSize[0], collapsedOrMinimized ? 0 : drawnMinimumSize[1]],
			// The floor, where the gesture's rectangle is measured: from the
			// corner the window's position counts from. The taskbar's band
			// comes off it as the menu bar's does.
			[
				resizeOriginRef.current[0] +
					windowViewportFloor(menuBarHeight, taskbarBand)[0],
				resizeOriginRef.current[1] +
					windowViewportFloor(menuBarHeight, taskbarBand)[1],
			],
			resizeSmallestRef.current,
			resizeLimitRef.current,
			// The taskbar's top, which the release clamp keeps the window
			// above: given only while a band is published (undefined takes the
			// default, no limit), so a desktop with no taskbar resizes with
			// the numbers it always had.
			classicyTaskbarHasBand(taskbarBand)
				? windowViewportCeiling(taskbarBand, windowRef.current)
				: undefined,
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
			// A pop-up window rests on the desktop's bottom edge.
			if (kind !== "popup")
				el.style.top = `${position[1] - resizeOriginRef.current[1]}px`;
		}
	};

	// A frame-edge sizing drag's move (`layout.window.frameEdges: "resize"`):
	// the named edges follow the pointer's travel since the press, the others
	// stay (`computeClassicyWindowEdgeResize`), each moving edge stopped at
	// the viewport floor, the work area's right and bottom
	// (`windowWorkAreaCeiling`), the minimum size and the size the caps draw
	// at most (`classicyEdgeResizeMaximum`), so the release clamp leaves the
	// window where the user left it, drawn at the size it stores.
	const applyEdgeResize = (
		edgeResize: NonNullable<typeof edgeResizeRef.current>,
		clientX: number,
		clientY: number,
	) => {
		// The rect and start pointer were captured in layout px; the live
		// pointer is in the scaled viewport's space, so divide it by the
		// gesture's scale (#365). A no-op at life size.
		const scale = resizeScaleRef.current || 1;
		const { size, position } = computeClassicyWindowEdgeResize(
			edgeResize.edges,
			resizeRectRef.current,
			edgeResize.startPointer,
			[clientX / scale, clientY / scale],
			chromeRef.current,
			resolvedMinimumSize,
			windowViewportFloor(menuBarHeight, taskbarBand),
			windowWorkAreaCeiling(taskbarBand),
			classicyEdgeResizeMaximum(edgeResize.edges, edgeResize.maximum),
		);
		pendingSizeRef.current = size;
		const el = windowRef.current;
		if (!el) return;
		el.style.width = `${size[0]}px`;
		el.style.height = `${size[1]}px`;
		if (edgeResize.edges.includes("left")) el.style.left = `${position[0]}px`;
		if (edgeResize.edges.startsWith("top")) el.style.top = `${position[1]}px`;
	};

	const startResizeWindow = (
		e: MouseEvent<HTMLDivElement>,
		corner = layout.window.growBoxCorner,
	) => {
		e.preventDefault();
		// Under `layout.mouse` "windows" only button 1 sizes (WIG Ch.4
		// "Mouse Actions", pp.24-25); absent the key, every button, as before.
		if (!isClassicyGestureButton(e, layout)) return;
		edgeResizeRef.current = null;
		resizeCornerRef.current = corner;
		capturePressPointer(e);
		track("resize", { type: "ClassicyWindow", ...analyticsArgs });
		// Under a whole-interface scale (#365) the window's own rect comes back
		// in the scaled viewport's space — it is a descendant of the zoomed
		// desktop — while the desktop's box and the containing-block origin
		// come back already in layout px (CSS `zoom` reports the zoomed element
		// itself unzoomed, its descendants zoomed). The size and position are
		// stored in layout px, so divide only the window rect (and the live
		// pointer, in the move handler) by the scale held for the gesture; the
		// desktop box, origin, bounds and limit are left as the layout px they
		// already are. A no-op at life size.
		const scale = classicyActiveUiScale();
		resizeScaleRef.current = scale;
		const rect = windowRef?.current?.getBoundingClientRect();
		const left = (rect?.left ?? 0) / scale;
		const top = (rect?.top ?? 0) / scale;
		// The gesture's rectangle is the viewport's; the window's position
		// counts from its containing block's corner (already layout px).
		resizeOriginRef.current = classicyContainingBlockOrigin(windowRef.current);
		const startPosition: [number, number] = [
			left - resizeOriginRef.current[0],
			top - resizeOriginRef.current[1],
		];
		wsPositionRef.current = startPosition;
		resizeRectRef.current = {
			left,
			top,
			right: (rect?.right ?? 0) / scale,
			bottom: (rect?.bottom ?? 0) / scale,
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
			const margin = capMarginOf(windowRef.current);
			// The work area's right and bottom, a taskbar's band left out as
			// the caps leave it, so the size stored is the size drawn.
			resizeLimitRef.current = [
				bounds.left + bounds.width - capBand.right - shadowX - margin,
				bounds.top + bounds.height - capBand.bottom - shadowY - margin,
			];
		}
		// Seed the gesture with the size the window is drawn at, in the same
		// (content) box its inline width/height use — clientWidth would add the
		// frame padding and make the window jump on mousedown (#291).
		const applied = drawnWindowSize();
		const startSize: [number, number] = [
			applied?.[0] || resolvedSize[0],
			applied?.[1] || resolvedSize[1],
		];
		// Read once per gesture: the mousemove handlers use the ref, so a
		// drag never forces a style read per move.
		const inset = readClassicyThemeVar(
			"--window-resize-inset",
			undefined,
			windowRef.current,
		);
		resizeInsetRef.current = inset;
		resizeGrabRef.current = [0, 0];
		if (resizeOffset === "grab") {
			// Under "grab" the press's own offset takes the inset's place, its
			// pointer in layout px and on the desktop as `applyResize` has it, so
			// a pointer that has not moved gives the size the window is drawn at.
			// That is `startSize`, or the minimum windowStyle draws where the size
			// stored is smaller (a resize past the minimum stores the raw size):
			// an offset from the smaller size would leave the grow box still until
			// the pointer had made up the difference. It is measured from the
			// corner pressed, which on a pop-up window is one of its two.
			resizeInsetRef.current = computeClassicyWindowGrabOffset(
				corner,
				resizeRectRef.current,
				classicyPointWithinDesktop(
					[e.clientX / scale, e.clientY / scale],
					resizeBoundsRef.current,
				),
				[
					Math.max(startSize[0], drawnMinimumSize[0]),
					Math.max(
						startSize[1],
						collapsedOrMinimized ? 0 : drawnMinimumSize[1],
					),
				],
			);
		} else if (kind === "popup") {
			const { left, right, top } = resizeRectRef.current;
			const [chromeX, chromeY] = chromeRef.current;
			resizeGrabRef.current = [
				e.clientX / scale -
					(corner.endsWith("left")
						? left + chromeX + inset
						: right - chromeX - inset),
				e.clientY / scale - (top + chromeY + inset),
			];
		}
		isResizingRef.current = true;
		resizePositionRef.current = null;
		endOutline();
		if (dragFeedback === "outline" && windowRef.current)
			outlineRef.current = startClassicyWindowOutline(
				windowRef.current,
				"grow",
				corner,
			);
		watchPointerStream();
		desktopEventDispatch({
			type: "ClassicyWindowPosition",
			app: {
				id: appId,
			},
			window: ws,
			position: resizeStoredPosition(startPosition),
		});
		setResize(true, startSize);
		setZoom(false, true, "resize");
		setSize(startSize);
		setDockedHeight(null);
		emit("dragStart", { kind: "resize" });
	};

	// A press on a sizing border's edge or corner arm (`layout.window.frameEdges:
	// "resize"`, plan 0020-w98 §5 "Frame-edge sizing"; WIG Ch.6 "Sizing
	// Borders", p.83): a resize gesture that moves `edges`, through the grow
	// box's machinery (the refs, the inline width and height, the release
	// through `endResize` and `setMoving`, and the pointer-stream watch). The
	// window is activated at once: "the action of sizing the window
	// implicitly makes it active" (p.83). Button 1 only.
	const startEdgeResize =
		(edges: ClassicyWindowSizingEdges) => (e: MouseEvent<HTMLDivElement>) => {
			e.preventDefault();
			if (e.button !== 0 || !isClassicyGestureButton(e, layout)) return;
			const el = windowRef.current;
			if (!el) return;
			setActive();
			track("resize", { type: "ClassicyWindow", ...analyticsArgs });
			// The window's own rect is in the scaled viewport's space (#365),
			// the stored size and position layout px, so divide the rect (and
			// the pointers, in the move handler) by the scale held for the
			// gesture. The floor, ceiling and content caps come from the desktop
			// box and offsets, which are already layout px. A no-op at life size.
			const scale = classicyActiveUiScale();
			resizeScaleRef.current = scale;
			const rect = el.getBoundingClientRect();
			wsPositionRef.current = [rect.left / scale, rect.top / scale];
			resizeRectRef.current = {
				left: rect.left / scale,
				top: rect.top / scale,
				right: rect.right / scale,
				bottom: rect.bottom / scale,
			};
			chromeRef.current = classicyWindowChromeSize(el);
			edgeResizeRef.current = {
				edges,
				startPointer: [e.clientX / scale, e.clientY / scale],
				maximum: gestureContentCaps(el),
			};
			isResizingRef.current = true;
			watchPointerStream();
			desktopEventDispatch({
				type: "ClassicyWindowPosition",
				app: {
					id: appId,
				},
				window: ws,
				position: wsPositionRef.current,
			});
			// The size the window is drawn at, in its content box (#291), as
			// the grow box seeds its gesture.
			const applied = drawnWindowSize();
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
		// Nor does a maximized window: dragging its caption does nothing in
		// Windows 95/98, and its frame edges are not drawn.
		if (maximized) return;
		// Under `layout.mouse` "windows" only button 1 moves a window (WIG
		// Ch.4 "Mouse Actions", pp.24-25); absent the key, every button.
		if (!isClassicyGestureButton(e, layout)) return;
		// A pop-up window's tab moves by the press that clicks it: it opens and
		// closes at the end of a move too.
		if (kind === "popup" && tabPressRef.current === null) return;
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
		// Under the system menu the title bar's icon is no drag handle: its
		// press opens the window pop-up menu (`onSystemMenuIconMouseDown`),
		// and arms no move, as Windows' HTSYSMENU press tracks the menu.
		if (
			systemMenuEnabled &&
			e.target instanceof Element &&
			e.target.closest(".classicyWindowIcon")
		)
			return;
		// Every button's press comes here; only a plain one is the tab's.
		tabPressRef.current =
			kind === "popup" && e.button === 0 && !e.ctrlKey ? e.timeStamp : null;
		startMoveWindow(e);
		if (ws.focused && !modal) restoreKeyboardFocus();
		// An inactive window comes forward at the press on its title bar, and
		// then drags (8.1 and 8.5).
		if (e.button === 0) activateAtPress();
	};

	const promoteDragIfNeeded = (clientX: number, clientY: number) => {
		if (!pendingDragRef.current) return;
		const popup = moveGestureRef.current?.popup;
		if (popup) {
			// Its tab has tolerances of its own, one for each way it goes.
			const { axis } = classicyPopupMove(
				popup.press,
				popup.move,
				popupPointer(popup, clientX, clientY),
			);
			if (!axis) return;
		} else {
			const distance = Math.hypot(
				clientX - dragStartPointRef.current[0],
				clientY - dragStartPointRef.current[1],
			);
			if (distance < dragThreshold) return;
		}
		pendingDragRef.current = false;
		isDraggingRef.current = true;
		// The move does not squash the window (capOrigin).
		holdCapOrigin();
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
		} else if (popup) {
			// Marked as moving, its record's place kept.
			setMoving(true, recordPosition());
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
		// A press on a pop-up window's tab let go on the tab, no drag between.
		const tabPressedAt = tabPressRef.current;
		const tabClicked =
			tabPressedAt !== null &&
			!wasDragging &&
			!wasResizing &&
			e.target instanceof Element &&
			e.target.closest(".classicyWindowTitle") !== null;
		// Clear refs so the document-level mouseup handler knows this event
		// was already handled by the element and skips double-processing.
		stopEscapeCancel();
		pendingDragRef.current = false;
		tabPressRef.current = null;
		isDraggingRef.current = false;
		isResizingRef.current = false;
		endOutline();
		edgeResizeRef.current = null;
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
		// After the focus (`setActive`, above), so the window comes forward
		// and opens in one pass. `collapsable` is about the collapse box, which
		// a pop-up window does not have.
		if (tabClicked) {
			setCollapse(!ws.collapsed);
			// The tab is gone from under the pointer: a double click's second
			// press must not reach what lies there now.
			takeClassicyTabDoubleClick(e.nativeEvent, tabPressedAt);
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
		return kind === "utility" || ws.focused;
	}, [ws.focused, kind]);

	const front = modal || isActive();

	const appearance = useClassicyAppearance(
		"Window",
		{
			// WindowShade only: a minimized window is not drawn at all
			// (`classicyWindowMinimized`, below), and a modal's or palette's
			// ignored collapse is drawn expanded.
			collapsed: shaded,
			active: front,
			inactive: !front,
			dragging: ws.moving,
			// `expanded` while the window is zoomed (the store's `zoomed`): the
			// geometry stays inline (#208), but a package may key a rule on the
			// state. Windows replaces a maximized window's Maximize button with
			// Restore (WIG Ch.6 "Maximizing Windows" (pp.84–85), "Title Bar
			// Buttons" (p.80)); Platinum and System 7 read it not at all.
			expanded: ws.zoomed === true,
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
			kind !== "utility" &&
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
			// An alert box's carries its type, for the pack's type sound.
			const openingType = alertTypeRef.current;
			player(
				openingType
					? { type: "ClassicySoundPlayError", alertType: openingType }
					: { type: "ClassicySoundPlayError" },
			);
		}
	}, [modal, player, type, playAlertSound]);

	const toggleCollapse = () => {
		// Under minimize a modal's or palette's collapse is ignored: its box
		// and its title's double-click do nothing (its stored flag is kept).
		if (collapsable && !collapseIgnored) {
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
				// A pop-up window has no collapse box: its `collapsed` is
				// whether it is closed to its tab.
				if (w.windowType === "popup") return;
				if (w.collapsed === toCollapse) return;
				// #278: other windows that opted out of collapsing (no collapse
				// box to undo it) and modal dialogs are left as they are. The
				// clicked window itself is exempt — its own collapse box is what
				// was clicked, so its behavior is unchanged.
				const isClicked = appKey === appId && w.id === id;
				if (!isClicked && (w.collapsable === false || w.modal)) return;
				// Under minimize only a primary window minimizes and restores
				// (a palette's stored collapse is ignored there, and kept): the
				// windows with a Minimize box, as the reducer's guard has it.
				if (minimizes && !isClassicyPrimaryWindow(w)) return;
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
		// Under minimize the click must not reach the root's setActive (a
		// window that was not focused) or ClassicyApp's container, whose
		// ClassicyAppActivate would refocus the app's last-accessed window,
		// the one just minimized, and so restore it at once. Under every
		// other package it bubbles, as it always has.
		if (minimizes) e.stopPropagation();
		if (e.altKey) {
			collapseOrExpandAll(!ws.collapsed);
			return;
		}
		toggleCollapse();
	};

	const setCollapse = (toCollapse: boolean) => {
		if (toCollapse) {
			track("collapse", { type: "ClassicyWindow", ...analyticsArgs });
			// WindowShade clears the zoom; a minimize keeps it, so a maximized
			// window comes back maximized (Windows' SC_MINIMIZE keeps the
			// maximized placement, SC_RESTORE from the taskbar returns to it).
			if (!minimizes) setZoom(false, true, "collapse");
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

	// An open pop-up window that is not the focused window of the front
	// application closes to its tab, one found so when the page loads
	// included. It waits for its record: until the open reaches the store, `ws`
	// is a made-up state that is open and not focused. A move under way is
	// waited for too, and `ws.dragging` runs this again as it ends.
	const leftFront =
		kind === "popup" &&
		currentWindow !== undefined &&
		!ws.closed &&
		!ws.collapsed &&
		!(ws.focused && isFrontApp);
	// biome-ignore lint/correctness/useExhaustiveDependencies: run when the window leaves the front or a move of it ends; setCollapse is read as it is then
	useEffect(() => {
		if (leftFront && !isDraggingRef.current) setCollapse(true);
	}, [leftFront, ws.dragging]);

	// A window that has just docked lies by the pointer, and only now is its
	// tab, whose place on it is the package's, in the page: the place that
	// keeps the tab on the desktop is the one it keeps.
	// biome-ignore lint/correctness/useExhaustiveDependencies: run when the docked window's tab is first drawn; the rest is read as it is then
	useLayoutEffect(() => {
		if (!justDockedRef.current || kind !== "popup" || !ws.collapsed) return;
		justDockedRef.current = false;
		const [left, top] = recordPosition();
		const held = popupLeftHeldByTab(windowRef.current, left);
		if (held !== null && held !== left) setMoving(false, [held, top]);
	}, [kind, ws.collapsed]);

	const toggleZoom = () => {
		setActive();
		if (zoomsByBox) {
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

	// The rect a maximized window takes (`window.zoom: "maximize"`): the
	// desktop less the menu bar's band (0 under window placement) and the
	// taskbar's, its frame outside (`classicyMaximizedWindowRect`).
	const computeMaximizedRect = (): ClassicyStoreSystemAppWindowRect => {
		const desktop =
			typeof document !== "undefined"
				? document.getElementById("classicyDesktop")
				: null;
		const el = windowRef.current;
		return classicyMaximizedWindowRect({
			width:
				desktop?.clientWidth ??
				(typeof window !== "undefined" ? window.innerWidth : 800),
			height:
				desktop?.clientHeight ??
				(typeof window !== "undefined" ? window.innerHeight : 600),
			top: menuBarHeight,
			bottomBand: taskbarBand,
			chrome: el ? classicyWindowChromeEdges(el) : NO_CHROME,
		});
	};

	// The rect the window opened at: its initial size at its initial
	// position, resolved and clamped against that size (not the current one,
	// which while maximized is the work area's). A maximized window with no
	// remembered rect is restored to it (`applyZoom`).
	const computeInitialRect = (): ClassicyStoreSystemAppWindowRect => ({
		position: clampWindowPositionToViewport(
			resolvePosition(
				initialPosition,
				resolvedSize,
				menuBarHeight,
				centering,
				taskbarBand,
			),
			resolvedSize,
			menuBarHeight,
			taskbarBand,
		),
		size: [resolvedSize[0], resolvedSize[1]],
	});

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
		// 3). `--window-zoom-margin` is the border. A taskbar's band comes
		// off the edge it lies on, as the menu bar's does: the room is the
		// work area.
		const bandLeft = taskbarBand.left;
		const roomTop =
			classicyScreenMenuBarUnderside(el, menuBarHeight) +
			taskbarBand.top +
			margin;
		const shadow = el ? classicyWindowShadowReach(el) : [0, 0];
		const stdW = Math.max(
			resolvedMinimumSize[0],
			dw -
				taskbarBand.left -
				taskbarBand.right -
				margin * 2 -
				shadow[0] -
				chromeW,
		);
		const stdH = Math.max(
			resolvedMinimumSize[1],
			dh - roomTop - taskbarBand.bottom - margin - shadow[1] - chromeH,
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
			return { position: [bandLeft + margin, curTop], size: [stdW, curH] };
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
				// Up to whole pixels: a size a fraction under the contents'
				// wraps their last word or brings scroll bars. Less than a
				// layout unit (a 64th) over a whole pixel is the measurement's
				// own error (650.006 for 650), not a part of the contents.
				const wholeFit = (length: number) => Math.ceil(length - 0.01);
				const [drawnW, drawnH] = classicyWindowContentSize(el);
				const fitW = wholeFit(inner.scrollWidth + (drawnW - inner.clientWidth));
				const fitH = wholeFit(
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
			position: [bandLeft + margin, roomTop],
			size: [targetW, targetH],
		};
	};

	// Flip the zoom flag (+ zoom event/track) without touching geometry. Used
	// both by the zoom toggle and by resize/collapse, which clear the flag
	// without restoring the remembered user state. `cause` tells a package
	// which: the zoom event fires wherever the zoom sound plays (Platinum's
	// hooks play it), collapse and resize-start included, and only
	// `cause: "zoom"` is the zoom box.
	// `restore` (a maximize only, `window.zoom: "maximize"`) is the rect to
	// return to, stored as the record's `restoreRect`; every other zoom sends
	// none, so its dispatch is the one it always was.
	const setZoomFlag = (
		toZoom: boolean,
		playSound: boolean = true,
		cause: "zoom" | "collapse" | "resize" = "zoom",
		restore?: ClassicyStoreSystemAppWindowRect,
	) => {
		// A shaded or minimized window expands first; a modal's or palette's
		// ignored collapse (under minimize) is kept.
		if (collapsedOrMinimized) {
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
			...(restore ? { restore } : {}),
		});
	};

	// #208: standard-state vs user-state. Remember the user's rect before zoom
	// and restore it on un-zoom.
	const applyZoom = (toZoom: boolean) => {
		if (toZoom) {
			const before: ClassicyStoreSystemAppWindowRect = {
				position: [ws.position[0], ws.position[1]],
				size: [size[0], size[1]],
			};
			userStateRef.current = before;
			if (maximizable) {
				// Maximize (`window.zoom: "maximize"`, WIG Ch.6 "Maximizing
				// Windows", p.84): the work area's rect, whatever `zoomMode` and
				// `idealSize` say (Windows has one maximized state). The rect it
				// had goes with the zoom, as the record's `restoreRect`, so
				// Restore survives a reload; one that is not two pairs of finite
				// numbers is not sent.
				const maximizedRect = computeMaximizedRect();
				setZoomFlag(
					true,
					true,
					"zoom",
					isClassicyWindowRestoreRect(before) ? before : undefined,
				);
				setSize(maximizedRect.size);
				setResize(false, maximizedRect.size);
				setMoving(false, maximizedRect.position);
				return;
			}
			// The state is the open window's, also from its bar (`measuredOpen`).
			const el = windowRef.current;
			const standard =
				el && shaded && sideBar
					? measuredOpen(el, computeStandardRect)
					: computeStandardRect();
			setZoomFlag(true);
			setSize(standard.size);
			// Persist the size the window is now drawn at — clicks no longer
			// write one as a side effect (#291).
			setResize(false, standard.size);
			setMoving(false, standard.position);
		} else {
			setZoomFlag(false);
			// The rect from before the zoom: this mount's, else the record's
			// `restoreRect` (a window maximized under `window.zoom:
			// "maximize"`, before a reload or a package switch; read under
			// every package, and only when it holds finite numbers), else,
			// under maximize only, the rect the window opened at (a window
			// zoomed under another package, or maximized with none stored).
			// Under every other layout a zoom with no rect remembered keeps its
			// geometry, as it always has.
			const storedRect = currentWindow?.restoreRect;
			const previous =
				userStateRef.current ??
				(isClassicyWindowRestoreRect(storedRect) ? storedRect : null) ??
				(maximizable ? computeInitialRect() : null);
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
		// Under the system menu a right-click anywhere in the title bar, its
		// icon and boxes included, shows the window pop-up menu at the
		// pointer (WIG Ch.6, pp.76 and 80; Ch.7, p.102; Wine's
		// `NC_HandleNCRButtonDown` for HTCAPTION and HTSYSMENU). Elsewhere in
		// the window the contextual menu resolves as always.
		if (systemMenuEnabled && isOwnTitleBarTarget(e.target)) {
			openSystemMenu({
				at: [e.clientX, e.clientY],
				placement: "click",
				focusFirstItem: false,
			});
			return;
		}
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

	// The size a gesture starts from: the applied size, or, on an axis where
	// the size caps (windowStyle) draw the window smaller than that (a
	// desktop that shrank under it), the drawn size, so a gesture that lifts
	// the caps (a resize) starts where the window shows and never jumps.
	const drawnWindowSize = (): [number, number] | undefined => {
		const applied = appliedWindowSize();
		const el = windowRef.current;
		if (!applied || !el) return applied;
		const drawn = classicyWindowContentSize(el);
		return [
			drawn[0] > 0 && drawn[0] < applied[0] - 0.5 ? drawn[0] : applied[0],
			drawn[1] > 0 && drawn[1] < applied[1] - 0.5 ? drawn[1] : applied[1],
		];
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
		// A minimized window is not drawn at all (display: none), so it has
		// no size to measure either.
		if (!resizable || collapsedOrMinimized) return;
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

	// A keyboard Move or Size mode the window can no longer carry out (it
	// closed, minimized, was hidden with its app or maximized, or, sizing,
	// was shaded, by a path other than the input the mode holds: a host's
	// dispatch) ends where it is. Before the maximized rect is re-applied
	// (the effect below), so that rect wins. The mode and its end are read
	// through refs; the dependencies are the triggers.
	useEffect(() => {
		const mode = keyboardModeRef.current;
		if (!mode) return;
		if (
			ws.closed ||
			minimized ||
			hiddenWithApp ||
			maximized ||
			(mode.mode === "size" && shaded)
		)
			keyboardModeHandlersRef.current.onEnd({ commit: true, lost: false });
	}, [ws.closed, minimized, hiddenWithApp, maximized, shaded]);

	// A maximized window keeps the work area's rect (plan 0020-w98 §5): on
	// mount (after a reload or a package switch: the record says zoomed, the
	// geometry may be another package's standard state or another viewport's),
	// when it is maximized, restored from the taskbar or reopened, when the
	// menu bar's or the taskbar's band changes, and when the desktop resizes,
	// as Windows moves a maximized window with the work area. Updated every
	// render, as docMoveHandlerRef is, so the observer's stable callback sees
	// fresh state; it writes only what differs, so a re-run is quiet.
	const reapplyMaximizedRectRef = useRef<() => void>(() => {});
	reapplyMaximizedRectRef.current = () => {
		if (!maximized || collapsedOrMinimized || ws.closed) return;
		if (isDraggingRef.current || isResizingRef.current) return;
		const rect = computeMaximizedRect();
		const drawnDiffers = size[0] !== rect.size[0] || size[1] !== rect.size[1];
		// The record's size too: a window maximized while minimized (from its
		// pop-up menu) could not store the size it is drawn at (setResize
		// stores nothing for a window that is not drawn), so it is stored
		// here, once the window is drawn again.
		const storedDiffers =
			ws.size?.[0] !== rect.size[0] || ws.size?.[1] !== rect.size[1];
		if (drawnDiffers) setSize(rect.size);
		if (drawnDiffers || storedDiffers) setResize(false, rect.size);
		if (
			ws.position[0] !== rect.position[0] ||
			ws.position[1] !== rect.position[1]
		) {
			setMoving(false, rect.position);
		}
	};
	// biome-ignore lint/correctness/useExhaustiveDependencies: the dependencies are the triggers (the ref reads fresh state): becoming maximized or drawn again, and a band changing
	useEffect(() => {
		reapplyMaximizedRectRef.current();
	}, [maximized, collapsedOrMinimized, ws.closed, menuBarHeight, taskbarBand]);
	// The desktop's size, while maximized: a ResizeObserver on
	// `#classicyDesktop`, or, with no desktop or no observer (outside a
	// desktop, jsdom), the viewport's resize.
	useEffect(() => {
		if (!maximized) return;
		const reapply = () => reapplyMaximizedRectRef.current();
		const desktop =
			typeof document !== "undefined"
				? document.getElementById("classicyDesktop")
				: null;
		if (desktop && typeof ResizeObserver !== "undefined") {
			const observer = new ResizeObserver(reapply);
			observer.observe(desktop);
			return () => observer.disconnect();
		}
		if (typeof window === "undefined") return;
		window.addEventListener("resize", reapply);
		return () => window.removeEventListener("resize", reapply);
	}, [maximized]);

	// Re-clamping on a desktop resize (the shell addendum's B14; WIG Ch.10
	// "Plug and Play Support", p.213: when the screen's size changes, windows
	// are moved back into the work area). Under a layout with a taskbar a
	// ResizeObserver on `#classicyDesktop` (else the viewport's resize)
	// clamps the window's stored position into the work area, with the
	// release clamp, and writes `ClassicyWindowMove` only when that moves
	// it. A maximized window re-applies its rect instead (above); a window
	// being moved or sized is left to its gesture. Updated every render, so
	// the observer's stable callback reads the stored record now.
	const reclampToWorkAreaRef = useRef<() => void>(() => {});
	reclampToWorkAreaRef.current = () => {
		if (!currentWindow || currentWindow.closed || maximized) return;
		if (isDraggingRef.current || isResizingRef.current) return;
		if (keyboardModeRef.current) return;
		const stored = currentWindow.position;
		const next = clampWindowPositionToViewport(
			stored,
			currentWindow.size,
			menuBarHeight,
			taskbarBand,
		);
		if (next[0] === stored[0] && next[1] === stored[1]) return;
		setMoving(false, next);
	};
	const reclampsOnResize = layout.taskbar !== undefined;
	useEffect(() => {
		if (!reclampsOnResize) return;
		const reclamp = () => reclampToWorkAreaRef.current();
		const desktop =
			typeof document !== "undefined"
				? document.getElementById("classicyDesktop")
				: null;
		if (desktop && typeof ResizeObserver !== "undefined") {
			const observer = new ResizeObserver(reclamp);
			observer.observe(desktop);
			return () => observer.disconnect();
		}
		if (typeof window === "undefined") return;
		window.addEventListener("resize", reclamp);
		return () => window.removeEventListener("resize", reclamp);
	}, [reclampsOnResize]);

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

	// An application modal's hold on its app: the app's other windows are
	// inert, and a press over one beeps and brings the dialog forward, as a
	// disabled owner window does in Windows (MB_APPLMODAL).
	useClassicyApplicationModal({
		enabled:
			applicationModal &&
			modalOwner !== "taskbar" &&
			!ws.closed &&
			currentApp?.hidden !== true,
		appId,
		windowId: id,
		modalRef: windowRef,
		onBlockedPress: () => {
			player({ type: "ClassicySoundPlayError" });
			setActive();
		},
	});

	// #194/#197: modal windows trap Tab focus within themselves and bind the
	// dialog-wide Cancel equivalent. Scoped to this window so stacked modals
	// don't cross-fire.
	useFocusTrap({
		ref: windowRef,
		enabled: modal,
		// A dialog opened in the background takes no focus as it opens (the
		// effect above gives it the focus once the user activates it).
		autoFocus: modal && !opensInBackground,
		initialFocusRef,
	});
	useKeyboardEquivalents({
		enabled: modal,
		targetRef: windowRef,
		onCancel: modal ? onModalCancel : undefined,
	});

	// The keyboard Move and Size modes (the registry's `move` and `size`
	// commands, which the Windows shell's window pop-up menu runs; plan
	// 0020-w98 §5 "Keyboard Move and Size", WIG Ch.6 "Moving Windows" and
	// "Sizing Borders", p.83; Windows' SC_MOVE/SC_SIZE loop, Wine's
	// `WINPOS_SysCommandSizeMove`). While one lasts its document listeners
	// (`startClassicyWindowKeyboardMode`) hold the keys and the mouse
	// buttons: each arrow moves the window, or the edges being sized,
	// `CLASSICY_WINDOW_KEYBOARD_STEP` (8 px), the mouse moves them by its
	// travel with no button held, ENTER, a button-1 release or a lost pointer
	// stream ends the mode where it is (through the release clamp), and ESC
	// puts the window back. Move shows the package's drag band through the
	// store's `moving` (the root's `dragging`), Size through `resizing`
	// (`classicyWindowResizing`), as a pointer drag does.

	// Moves the window to `position` (Move): the store's position, as a
	// title-bar drag writes it, drawn clamped to the viewport by `ws`.
	const moveByKeyboard = (
		mode: ClassicyWindowKeyboardModeState,
		position: [number, number],
	) => {
		if (position[0] === mode.position[0] && position[1] === mode.position[1])
			return;
		mode.position = position;
		mode.changed = true;
		emit("change", { kind: "move", input: "keyboard" });
		setMoving(true, position);
	};

	// Sizes the window by the mode's travel from its base (Size): the chosen
	// edges move, the others stay (`computeClassicyWindowEdgeResize`), each
	// stopping at the menu bar's underside or the screen's left, at the work
	// area's right and bottom, at `minimumSize` and at the size the caps
	// draw at most (`classicyEdgeResizeMaximum`), as a frame-edge drag stops. Written to the inline style, as
	// that drag writes it, and stored when the mode ends.
	const sizeByKeyboard = (mode: ClassicyWindowKeyboardModeState) => {
		if (!mode.edges) return;
		const { size: next, position } = computeClassicyWindowEdgeResize(
			mode.edges,
			mode.base,
			[0, 0],
			mode.travel,
			mode.chrome,
			resolvedMinimumSize,
			windowViewportFloor(menuBarHeight, taskbarBand),
			windowWorkAreaCeiling(taskbarBand),
			classicyEdgeResizeMaximum(mode.edges, mode.maximum),
		);
		if (
			next[0] === mode.size[0] &&
			next[1] === mode.size[1] &&
			position[0] === mode.position[0] &&
			position[1] === mode.position[1]
		)
			return;
		mode.size = next;
		mode.position = position;
		mode.changed = true;
		const el = windowRef.current;
		if (el) {
			el.style.width = `${next[0]}px`;
			el.style.height = `${next[1]}px`;
			el.style.left = `${position[0]}px`;
			if (kind !== "popup") el.style.top = `${position[1]}px`;
		}
		emit("change", { kind: "resize", input: "keyboard" });
	};

	// The travel starts again from where the window now is.
	const rebaseKeyboardMode = (mode: ClassicyWindowKeyboardModeState) => {
		mode.base = windowRectAt(mode.position, mode.size, mode.chrome);
		mode.travel = [0, 0];
		mode.reference = null;
	};

	// Ends the mode in progress: committed, the window stays where the mode
	// left it (Move through the release clamp; Size storing the size it
	// drew, and leaving a zoom's standard state as a grow-box resize does);
	// canceled (ESC), it goes back to where the mode started. Either way the
	// store's `moving` or `resizing` is cleared.
	const finishKeyboardMode = ({
		commit,
		lost,
	}: ClassicyWindowKeyboardModeEnd) => {
		const mode = keyboardModeRef.current;
		if (!mode) return;
		keyboardModeRef.current = null;
		mode.stop();
		const moved = commit && mode.changed;
		if (moved) userRepositionedRef.current = true;
		if (mode.mode === "move") {
			setMoving(
				false,
				commit
					? clampWindowPositionToViewport(
							mode.position,
							ws.size,
							menuBarHeight,
							taskbarBand,
						)
					: mode.startPosition,
			);
			emit("dragEnd", {
				kind: "move",
				lost,
				canceled: !commit,
				input: "keyboard",
			});
			return;
		}
		const el = windowRef.current;
		if (!moved && el) Object.assign(el.style, mode.startInline);
		if (moved) setSize(mode.size);
		desktopEventDispatch({
			type: "ClassicyWindowResize",
			resizing: false,
			window: ws,
			size: moved ? mode.size : mode.startRecordSize,
			app: { id: appId },
		});
		if (moved) {
			setMoving(
				false,
				clampWindowPositionToViewport(
					mode.position,
					mode.size,
					menuBarHeight,
					taskbarBand,
				),
			);
			if (ws.zoomed) setZoom(false, true, "resize");
		}
		emit("dragEnd", {
			kind: "resize",
			lost,
			canceled: !commit,
			input: "keyboard",
		});
	};

	keyboardModeHandlersRef.current = {
		onArrow: (key) => {
			const mode = keyboardModeRef.current;
			if (!mode) return;
			const step = classicyWindowKeyboardStep(key);
			if (mode.mode === "move") {
				moveByKeyboard(
					mode,
					clampWindowPositionToViewport(
						[mode.position[0] + step[0], mode.position[1] + step[1]],
						ws.size,
						menuBarHeight,
						taskbarBand,
					),
				);
				rebaseKeyboardMode(mode);
				return;
			}
			// The first arrow picks its edge, one across it adds the corner;
			// neither moves anything (`classicyKeyboardSizingEdges`).
			const edges = classicyKeyboardSizingEdges(mode.edges, key);
			if (edges !== mode.edges) {
				mode.edges = edges;
				rebaseKeyboardMode(mode);
				return;
			}
			mode.travel = [mode.travel[0] + step[0], mode.travel[1] + step[1]];
			sizeByKeyboard(mode);
			rebaseKeyboardMode(mode);
		},
		onPointerMove: (pointer) => {
			const mode = keyboardModeRef.current;
			if (!mode) return;
			if (mode.mode === "size" && !mode.edges) {
				// No edge yet: the mouse picks the one it crosses
				// (`classicyWindowSizingEdgesAt`), and travels from there.
				const el = windowRef.current;
				if (!el) return;
				const rect = el.getBoundingClientRect();
				const edges = classicyWindowSizingEdgesAt(
					{
						left: rect.left,
						top: rect.top,
						right: rect.right,
						bottom: rect.bottom,
					},
					pointer,
					mode.frame,
					mode.reach,
				);
				if (!edges) return;
				mode.edges = edges;
				mode.reference = pointer;
				return;
			}
			if (!mode.reference) {
				mode.reference = pointer;
				return;
			}
			mode.travel = [
				pointer[0] - mode.reference[0],
				pointer[1] - mode.reference[1],
			];
			if (mode.mode === "move")
				moveByKeyboard(mode, [
					mode.base.left + mode.travel[0],
					mode.base.top + mode.travel[1],
				]);
			else sizeByKeyboard(mode);
		},
		onEnd: finishKeyboardMode,
	};

	// Starts a keyboard mode on the window, activating it ("the implicit
	// action of moving the window activates it", WIG p.83). `false`, starting
	// nothing, with no element or when another mode is in effect on the page.
	const startKeyboardMode = (mode: ClassicyWindowKeyboardMode): boolean => {
		const el = windowRef.current;
		if (!el) return false;
		const applied = drawnWindowSize();
		const startSize: [number, number] = [
			applied?.[0] || resolvedSize[0],
			applied?.[1] || resolvedSize[1],
		];
		const chrome = classicyWindowChromeSize(el);
		const startPosition: [number, number] = [ws.position[0], ws.position[1]];
		const state: ClassicyWindowKeyboardModeState = {
			mode,
			stop: () => {},
			startPosition,
			startRecordSize: [ws.size[0], ws.size[1]],
			startInline: {
				width: el.style.width,
				height: el.style.height,
				left: el.style.left,
				top: el.style.top,
			},
			base: windowRectAt(startPosition, startSize, chrome),
			travel: [0, 0],
			reference: null,
			edges: null,
			chrome,
			maximum: gestureContentCaps(el),
			frame:
				mode === "size"
					? readClassicyThemeVar("--window-frame-inset", undefined, el)
					: 0,
			reach:
				mode === "size"
					? readClassicyThemeVar("--window-title-bar-height", undefined, el)
					: 0,
			position: startPosition,
			size: startSize,
			changed: false,
		};
		const stop = startClassicyWindowKeyboardMode({
			onArrow: (key) => keyboardModeHandlersRef.current.onArrow(key),
			onPointerMove: (pointer) =>
				keyboardModeHandlersRef.current.onPointerMove(pointer),
			onEnd: (end) => keyboardModeHandlersRef.current.onEnd(end),
		});
		if (!stop) return false;
		state.stop = stop;
		keyboardModeRef.current = state;
		if (mode === "move") holdCapOrigin();
		setActive();
		if (mode === "move") {
			track("move", { type: "ClassicyWindow", ...analyticsArgs });
			emit("dragStart", { kind: "move", input: "keyboard" });
			setMoving(true, startPosition);
		} else {
			track("resize", { type: "ClassicyWindow", ...analyticsArgs });
			emit("dragStart", { kind: "resize", input: "keyboard" });
			desktopEventDispatch({
				type: "ClassicyWindowResize",
				resizing: true,
				window: ws,
				size: state.startRecordSize,
				app: { id: appId },
			});
		}
		return true;
	};

	// A mode still in progress when the window unmounts ends where it is, so
	// its listeners go and the store's gesture flag is cleared.
	useEffect(
		() => () => {
			keyboardModeHandlersRef.current.onEnd({ commit: true, lost: false });
		},
		[],
	);

	// Whether it moves by its title bar: not a fixed modal (an alert, or
	// `movable={false}`).
	const movesByTitleBar = !fixedModal;
	// Whether it draws a collapse box: none on a modal or palette under
	// minimize, which has no taskbar button to come back from.
	const collapsesByBox = collapsable && !collapseIgnored;
	// Under `window.zoom: "maximize"` (the Windows shell) a primary window's
	// Minimize and Maximize come as a pair: one with either box draws both,
	// the one it lacks unavailable, as Windows 95/98 draws them (Wine's
	// `NC_DrawCaption`: "In win95 the two buttons are always there / But if
	// the menu item is not in the menu they're disabled"; the Calculator's
	// grayed Maximize). WIG Ch.6 "Title Bar Buttons" (p.80) would leave an
	// unsupported button out; the OS as shipped wins. Under every other
	// layout a box is drawn only when the window has it, as always.
	const pairsCaptionBoxes =
		maximizes &&
		isClassicyPrimaryWindow({ modal, windowType: kind }) &&
		zoomsByBox !== collapsesByBox;
	const zoomBoxDisabled = pairsCaptionBoxes && !zoomsByBox;
	const collapseBoxDisabled = pairsCaptionBoxes && !collapsesByBox;

	// The window pop-up (system) menu (`layout.window.systemMenu: true`, plan
	// 0020-w98 §5; WIG Ch.7 "The Window Pop-up Menu", p.102): its items
	// (`classicyWindowSystemMenuItems`, each enabled as Windows enables it and
	// running the registry command of its name, so the box's sounds,
	// analytics, veto and geometry stay where they live) in the desktop's one
	// contextual menu, with no Help item (a Windows pop-up menu has none),
	// taking the keyboard while it is open (the arrows walk it, ESC closes
	// it), as Windows' menu loop does. Opened at the pointer (`"click"`: a
	// right-click on the title bar, a taskbar button's right-click), or
	// dropped from the caption (`"corner"`: a press on the icon, ALT+SPACE,
	// the latter with its first item selected). The window is activated
	// first unless it is off the screen (minimized, or a palette hidden with
	// its app), whose menu opens without restoring it, and only at a given
	// point: it draws nothing to drop the menu from. `false`, opening
	// nothing, under a layout without the system menu, or for a closed or
	// off-screen window given no point.
	const liveRecord = (): ClassicyStoreSystemAppWindow | undefined =>
		typeof useAppManager.getState === "function"
			? getAppWindow(
					useAppManager.getState().System.Manager.Applications.apps[appId],
					id,
				)
			: currentWindow;
	// Where the menu drops from: the caption's bottom-left corner, as Wine's
	// `NC_GetSysPopupPos` places the system menu (the system button's square
	// at the caption's left, the popup's top-left at its bottom-left), the
	// icon drawn or not; a window drawing no caption, its own top-left.
	const systemMenuCorner = (): [number, number] => {
		const el = windowRef.current;
		if (!el) return [ws.position[0], ws.position[1]];
		const bar = el.querySelector<HTMLElement>(
			":scope > .classicyWindowTitleBar",
		);
		const barRect = bar?.getBoundingClientRect();
		if (barRect && (barRect.width > 0 || barRect.height > 0))
			return [barRect.left, barRect.bottom];
		const rect = el.getBoundingClientRect();
		return [rect.left, rect.top];
	};
	const openSystemMenu = ({
		at,
		placement,
		focusFirstItem,
		anchor,
	}: {
		at?: [number, number];
		placement: "click" | "corner";
		focusFirstItem: boolean;
		anchor?: Element;
	}): boolean => {
		if (!systemMenuEnabled || ws.closed) return false;
		const offScreen = minimized || hiddenWithApp;
		if (offScreen && !at) return false;
		// The live record: a taskbar button's right-click activates the
		// window in the same event, before this render has caught up.
		if (!offScreen && liveRecord()?.focused !== true) setActive();
		track("contextMenu", {
			type: "ClassicyWindow",
			show: true,
			...analyticsArgs,
		});
		const run = (type: ClassicyWindowSystemMenuCommand) => () => {
			runCommandRef.current({ type });
		};
		const handlers: ClassicyWindowSystemMenuHandlers = {
			restore: run("restore"),
			move: run("move"),
			size: run("size"),
			minimize: run("minimize"),
			maximize: run("maximize"),
			close: run("close"),
		};
		const items = classicyWindowSystemMenuItems(
			{
				appId,
				windowId: id,
				kind: modal ? "modal" : kind === "utility" ? "utility" : "document",
				minimized: collapsedOrMinimized,
				// A window minimized while maximized is not maximized: Windows
				// clears WS_MAXIMIZE as it minimizes (keeping
				// WPF_RESTORETOMAXIMIZED), so its menu offers Maximize beside
				// Restore (Wine's `MENU_InitSysMenuPopup`), and either brings
				// it back maximized.
				maximized: ws.zoomed === true && !zoomIgnored && !minimized,
				offScreen,
				movable: movesByTitleBar,
				resizable,
				minimizable: collapsesByBox,
				maximizable: zoomsByBox && !modal,
				// The Close box's path: closable, or a titled caption's
				// `onCaptionClose`.
				closable: closesByCaption,
			},
			handlers,
		);
		showContextMenu(items, at ?? systemMenuCorner(), {
			helpItem: false,
			placement,
			focusFirstItem,
			keyboard: true,
			anchor,
		});
		return true;
	};
	// Whether a right-click's target lies in this window's own title bar
	// (not one a `ClassicyWindowFrame` in its contents draws).
	const isOwnTitleBarTarget = (target: EventTarget | null): boolean => {
		if (!(target instanceof Element)) return false;
		const bar = target.closest(".classicyWindowTitleBar");
		return bar !== null && bar.parentElement === windowRef.current;
	};
	// A press on the title bar's icon (button 1; WIG Ch.6 "Title Bar Icons",
	// p.78, and Ch.7, p.102: "for compatibility", as Windows 95/98 shipped)
	// drops the menu from the caption and arms no move
	// (`onTitleMouseDown`). The icon is the menu's anchor, so the menu's
	// outside-press listener, in place before the press that opened it
	// reaches the document, leaves presses on the icon to this handler. The
	// press that ends a double-click's first click (`detail` 2) opens
	// nothing, the double-click closing the window
	// (`onSystemMenuIconDoubleClick`). A press while a contextual menu is
	// open opens nothing either: this window's menu it closes (a second
	// click on the icon, as in Windows), any other closes itself (its
	// outside-press listener), as Windows' menu loop eats the click that
	// ends a menu. Held, the press chooses the item it is released over, as
	// Windows tracks a menu with the button down.
	const onSystemMenuIconMouseDown = (e: MouseEvent<HTMLDivElement>) => {
		if (e.button !== 0) return;
		e.preventDefault();
		if (e.detail >= 2) return;
		if (document.querySelector(".classicyContextMenuWrapper")) {
			if (
				document.getElementById(
					classicyWindowSystemMenuItemId(appId, id, "close"),
				)
			)
				hideContextMenu();
			return;
		}
		if (
			!openSystemMenu({
				at: systemMenuCorner(),
				placement: "corner",
				focusFirstItem: false,
				anchor: e.currentTarget,
			})
		)
			return;
		const prefix = classicyWindowSystemMenuItemIdPrefix(appId, id);
		const chooseOnRelease = (up: globalThis.MouseEvent) => {
			document.removeEventListener("mouseup", chooseOnRelease, true);
			if (up.button !== 0 || !(up.target instanceof Element)) return;
			const item = up.target.closest<HTMLElement>(
				".classicyContextMenuWrapper li.classicyMenuItem",
			);
			if (item?.id.startsWith(prefix)) item.click();
		};
		document.addEventListener("mouseup", chooseOnRelease, true);
	};
	// A double-click on the icon closes the window (WIG Ch.6, p.78; Wine's
	// `NC_HandleNCLButtonDblClk` sends SC_CLOSE for HTSYSMENU), through the
	// caption Close box's path, the veto included, and nothing when it cannot
	// close; the menu its first press opened goes. It never reaches the
	// caption's own double-click (a maximize).
	const onSystemMenuIconDoubleClick = (e: MouseEvent<HTMLDivElement>) => {
		e.stopPropagation();
		hideContextMenu();
		runCommandRef.current({ type: "close" });
	};

	// The window registry (plan 0020-w98 §5, "Shared plumbing"): what the
	// store record does not hold (the title, the icon, the capabilities) and
	// this window's own commands, for a surface that lists windows or acts on
	// one (the Windows shell's taskbar and window pop-up menu). Each command
	// runs the path its box or click runs, so the sounds, analytics, the
	// onBeforeClose veto and the zoom geometry stay here. Updated every render
	// so a command always sees fresh state, the indirection docMoveHandlerRef
	// uses; the entry's `run` calls through it, so the registration below
	// re-runs only when a published value changes. Registering changes no DOM
	// and no store.
	const runCommandRef = useRef<(command: ClassicyWindowCommand) => boolean>(
		() => false,
	);
	runCommandRef.current = (command) => {
		// A closed window draws nothing for a command to act on.
		if (ws.closed) return false;
		if (
			command.type === "move" ||
			command.type === "size" ||
			command.type === "place"
		) {
			// One mode at a time, and none during a pointer gesture.
			if (
				keyboardModeRef.current ||
				pendingDragRef.current ||
				isDraggingRef.current ||
				isResizingRef.current
			)
				return false;
		} else if (keyboardModeRef.current) {
			// Any other command ends a keyboard mode where it is first.
			finishKeyboardMode({ commit: true, lost: false });
		}
		switch (command.type) {
			case "activate":
				setActive();
				return true;
			case "minimize":
				// Under minimize a modal or palette has no Minimize box.
				if (!collapsable || collapseIgnored || ws.collapsed) return false;
				setCollapse(true);
				return true;
			case "restore":
				// A minimized window comes back as it was, maximized included;
				// a palette's or a dialog's zoom ignored under maximize is
				// nothing to restore.
				if (collapsedOrMinimized) setCollapse(false);
				else if (ws.zoomed && !zoomIgnored) applyZoom(false);
				else return false;
				setActive();
				return true;
			case "maximize":
				// The zoom box's path; a modal draws none, nor, under
				// maximize, a palette.
				if (!zoomsByBox || modal) return false;
				if (ws.zoomed) {
					// Minimized while maximized: it comes back maximized, as
					// Windows' SC_MAXIMIZE shows a minimized window maximized.
					// Already maximized on the screen: nothing to do.
					if (!minimized) return false;
					setCollapse(false);
					setActive();
					return true;
				}
				applyZoom(true);
				setActive();
				return true;
			case "close":
				// The caption Close box's action: a closable window closes; a
				// non-closable modal under a titled caption runs its
				// `onCaptionClose`; anything else cannot close (a Yes/No
				// message box), as Windows ignores ALT+F4 and the icon's
				// double-click when Close is unavailable.
				if (closable) {
					close();
					return true;
				}
				if (captionClose) {
					captionClose();
					return true;
				}
				return false;
			case "move":
				// The keyboard Move mode (Windows' SC_MOVE). Refused for a
				// window that does not move (a fixed modal: an alert, or
				// `movable={false}`), one that is maximized (Wine's
				// `WINPOS_SysCommandSizeMove` returns at once for a zoomed
				// window), and one that is not drawn (minimized, or a palette
				// hidden with its app). A shaded window moves, as by its title
				// bar.
				if (fixedModal || maximized || minimized || hiddenWithApp) return false;
				return startKeyboardMode("move");
			case "size":
				// The keyboard Size mode (Windows' SC_SIZE): a resizable
				// window drawn at its size, as for its sizing border.
				if (!resizable || maximized || collapsedOrMinimized || hiddenWithApp)
					return false;
				return startKeyboardMode("size");
			case "place":
				return placeWindow(command);
			case "systemMenu":
				// The window pop-up menu: at the point given (a taskbar
				// button's right-click), else dropped from the caption with
				// its first item selected, as ALT+SPACE opens it.
				return command.at
					? openSystemMenu({
							at: command.at,
							placement: "click",
							focusFirstItem: false,
						})
					: openSystemMenu({ placement: "corner", focusFirstItem: true });
			default:
				return false;
		}
	};
	// Whether the window is drawn on the desktop: open, its app shown, not
	// minimized or shaded, and not a palette hidden with its app.
	const drawnOnDesktop = () =>
		!ws.closed &&
		currentApp?.hidden !== true &&
		!collapsedOrMinimized &&
		!hiddenWithApp;
	// The rect a Restore returns a maximized window to, as `applyZoom(false)`
	// finds it: this mount's, else the record's `restoreRect`, else the rect
	// it opened at.
	const maximizedRestoreRect = (): ClassicyStoreSystemAppWindowRect => {
		const storedRect = currentWindow?.restoreRect;
		return (
			userStateRef.current ??
			(isClassicyWindowRestoreRect(storedRect) ? storedRect : null) ??
			computeInitialRect()
		);
	};
	// The registry's `geometry` (the taskbar's Cascade and Tile): read when
	// asked, through a ref as the commands are, so it sees fresh state.
	const geometryRef = useRef<() => ClassicyWindowGeometry | undefined>(
		() => undefined,
	);
	geometryRef.current = () => {
		if (!drawnOnDesktop()) return undefined;
		const drawn = appliedWindowSize() ?? size;
		const rect: ClassicyWindowPlacement = {
			position: [ws.position[0], ws.position[1]],
			size: [drawn[0], drawn[1]],
		};
		const restore = maximized ? maximizedRestoreRect() : rect;
		const el = windowRef.current;
		const edges = el ? classicyWindowChromeEdges(el) : NO_CHROME;
		return {
			rect,
			restoreRect: {
				position: [restore.position[0], restore.position[1]],
				size: [restore.size[0], restore.size[1]],
			},
			maximized,
			chrome: [edges.left + edges.right, edges.top + edges.bottom],
			minimumSize: [resolvedMinimumSize[0], resolvedMinimumSize[1]],
		};
	};
	// The registry's `place` command (the taskbar's Cascade, Tile and their
	// Undo; Windows' `CascadeWindows`, `TileWindows`, `SetWindowPlacement`):
	// the rect given, with no activation and no sound. A maximized window is
	// restored first, its zoom cleared and the rect it remembered dropped
	// (the zoom event carries `cause: "resize"`, the geometry changing by an
	// arrangement, not the zoom box). With `maximized` (a window that can
	// maximize) the rect becomes the one its Restore returns to, and the
	// window takes the work area, as its Maximize does.
	const placeWindow = (
		command: Extract<ClassicyWindowCommand, { type: "place" }>,
	): boolean => {
		if (fixedModal || !drawnOnDesktop()) return false;
		const position: [number, number] = [
			Math.round(command.position[0]),
			Math.round(command.position[1]),
		];
		// Sized as the window can be drawn: never below its minimum, nor
		// larger than its size caps (windowStyle) let CSS draw it at the new
		// place, so the stored size is the drawn one.
		const el = windowRef.current;
		const [widthCap, heightCap] = el
			? windowContentCap(
					el,
					[
						Math.min(capOrigin[0], position[0]),
						Math.min(capOrigin[1], position[1]),
					],
					frameReach,
					capMarginOf(el),
					taskbarBand,
				)
			: [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
		const nextSize: [number, number] | undefined =
			resizable && command.size
				? [
						Math.max(
							resolvedMinimumSize[0],
							Math.min(widthCap, Math.round(command.size[0])),
						),
						Math.max(
							resolvedMinimumSize[1],
							Math.min(heightCap, Math.round(command.size[1])),
						),
					]
				: undefined;
		if (command.maximized === true && maximizable) {
			const before: ClassicyStoreSystemAppWindowRect = {
				position,
				size: nextSize ?? [size[0], size[1]],
			};
			userStateRef.current = before;
			const maximizedRect = computeMaximizedRect();
			setZoomFlag(
				true,
				false,
				"resize",
				isClassicyWindowRestoreRect(before) ? before : undefined,
			);
			setSize(maximizedRect.size);
			setResize(false, maximizedRect.size);
			setMoving(false, maximizedRect.position);
			return true;
		}
		if (maximized) {
			setZoomFlag(false, false, "resize");
			userStateRef.current = null;
		}
		if (nextSize) {
			setSize(nextSize);
			setResize(false, nextSize);
		}
		userRepositionedRef.current = true;
		setMoving(false, position);
		return true;
	};

	// The registration, keyed on the values it publishes: the first run
	// registers, a later one updates the entry in place (the window keeps its
	// place in the list), and the effect after it unregisters on unmount or
	// when the window's ids change. StrictMode's phantom cleanup unregisters
	// and its re-run registers again.
	const registrationRef = useRef<ClassicyWindowRegistration | null>(null);
	useEffect(() => {
		const entry = {
			appId,
			windowId: id,
			// The title its caption shows (a titled caption's untitled modal:
			// its app's display name).
			title: shownTitle,
			// The icon its taskbar button and window lists show: the caption's,
			// else a document's.
			icon: captionIcon || genericFileIcon,
			modal,
			windowType: kind,
			// Whether its Close closes it (a titled caption's non-closable
			// modal: through `onCaptionClose`).
			closable: closesByCaption,
			// Whether it draws a zoom box: under maximize, a palette or a
			// dialog has no Maximize button.
			zoomable: zoomsByBox,
			collapsable: collapsesByBox,
			resizable,
			movable: movesByTitleBar,
			taskbarButton,
			geometry: () => geometryRef.current(),
			run: (command: ClassicyWindowCommand) => runCommandRef.current(command),
		};
		const current = registrationRef.current;
		if (current && updateClassicyWindow(current, entry)) return;
		registrationRef.current = registerClassicyWindow(entry);
	}, [
		appId,
		id,
		shownTitle,
		captionIcon,
		genericFileIcon,
		modal,
		kind,
		closesByCaption,
		zoomsByBox,
		collapsesByBox,
		resizable,
		movesByTitleBar,
		taskbarButton,
	]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the window's ids, which the body does not read: a new id is a new registration, so the old one goes first
	useEffect(
		() => () => {
			const registration = registrationRef.current;
			registrationRef.current = null;
			if (registration) unregisterClassicyWindow(registration);
		},
		[appId, id],
	);

	// The boxes' names under the shell's flags (none under any other
	// layout, so the title bar keeps "Close", "Zoom" and "Collapse").
	const titleBarLabels = minimizes
		? maximizes
			? ws.zoomed
				? SHELL_TITLE_BAR_LABELS.minimizeRestore
				: SHELL_TITLE_BAR_LABELS.minimizeMaximize
			: SHELL_TITLE_BAR_LABELS.minimize
		: maximizes
			? ws.zoomed
				? SHELL_TITLE_BAR_LABELS.restore
				: SHELL_TITLE_BAR_LABELS.maximize
			: undefined;

	// A resize in progress in this mount (the store's `resizing` alone may
	// be one a reload left), which lifts the size caps (windowStyle).
	const resizingNow =
		ws.resizing === true &&
		(isResizingRef.current || keyboardModeRef.current?.mode === "size");
	// `scrollable="whenCapped"`: whether the caps draw the window smaller than
	// its size on either axis (its minimum, which CSS draws at least, counted),
	// from the room they count (`windowContentCap`, as windowStyle writes
	// them), read when the size, the place they count from, the frame, the
	// taskbar or the desktop changes. Never while it is not drawn at its
	// size (shaded, maximized, sized: the caps lifted) or closed. Any other
	// `scrollable` clears what it measured, so a window that stops being
	// `"whenCapped"` keeps no stale inner minimum (and measures afresh if it
	// becomes one again).
	// biome-ignore lint/correctness/useExhaustiveDependencies: desktopEpoch is a trigger (the desktop's box is read when it changes), and the theme and package give the cap margin read here
	useLayoutEffect(() => {
		if (scrollable !== "whenCapped") {
			capInsideRef.current = null;
			setCapped(false);
			setCapInnerMinimum(null);
			return;
		}
		const el = windowRef.current;
		let next = false;
		const inner = contentsInnerRef.current;
		if (el && inner && !scrolls && !shaded && !maximized && !ws.closed) {
			const drawn = classicyWindowContentSize(el);
			const box = inner.getBoundingClientRect();
			// The box is the viewport's, the size the desktop's own (#365).
			const scale = classicyActiveUiScale();
			if (box.width > 0 && box.height > 0)
				capInsideRef.current = [
					drawn[0] - box.width / scale,
					drawn[1] - box.height / scale,
				];
		}
		if (el && !shaded && !maximized && !resizingNow && !ws.closed) {
			// A pop-up window's room is the desktop's height under the menu bar,
			// wherever its stored top is, and it has no cap across.
			const cap: [number, number] =
				kind === "popup"
					? [
							Number.POSITIVE_INFINITY,
							Math.min(
								windowContentCap(el, [0, menuBarHeight], frameReach, 0)[1],
								popupHeight ?? Number.POSITIVE_INFINITY,
							),
						]
					: windowContentCap(
							el,
							capFrom,
							frameReach,
							capMarginOf(el),
							taskbarBand,
						);
			const minimum = [
				drawnMinimumSize[0],
				popupHeight === null ? drawnMinimumSize[1] : 0,
			];
			next = [0, 1].some(
				(i) =>
					size[i] > 0 &&
					size[i] > Math.max(cap[i], minimum[i]) + CAPPED_TOLERANCE,
			);
		}
		setCapped(next);
		const inside = capInsideRef.current;
		const minimum: [number, number] | null =
			next && inside
				? [Math.max(0, size[0] - inside[0]), Math.max(0, size[1] - inside[1])]
				: null;
		setCapInnerMinimum((prev) =>
			prev === minimum ||
			(prev && minimum && prev[0] === minimum[0] && prev[1] === minimum[1])
				? prev
				: minimum,
		);
	}, [
		scrollable,
		scrolls,
		size[0],
		size[1],
		capFrom[0],
		capFrom[1],
		frameReach[0],
		frameReach[1],
		kind,
		menuBarHeight,
		taskbarBand,
		desktopEpoch,
		shaded,
		maximized,
		resizingNow,
		ws.closed,
		drawnMinimumSize[0],
		drawnMinimumSize[1],
		popupHeight,
		activeTheme,
		packageId,
	]);

	const windowStyle = useMemo(
		() => ({
			// Shaded: no inline height, so `.collapsed` (ClassicyWindow.scss)
			// sizes the window to its title bar by the cascade alone. With its
			// bar down the side it is the width that goes, and the height
			// stays (`sideShadedHeight`, where its contents gave it). A
			// minimized window keeps its size, out of sight.
			width: shaded && sideBar ? undefined : size[0] === 0 ? "auto" : size[0],
			// A pop-up window docked lower than its full height has that one,
			// whatever its minimum.
			height:
				shaded && !sideBar
					? undefined
					: (popupHeight ??
						(size[1] !== 0
							? size[1]
							: ((shaded ? sideShadedHeight : null) ?? "auto"))),
			left: popupDrawn ? popupDrawn.left : ws.position[0],
			// A pop-up window rests on the desktop's bottom edge, open or
			// closed, but while a live move has it free. Its stored top is
			// kept and not drawn.
			...(kind === "popup"
				? popupDrawn && !popupDrawn.docked
					? { top: popupDrawn.top, bottom: "auto" }
					: { top: "auto", bottom: 0 }
				: { top: ws.position[1] }),
			// A package can roll a window up to something narrower than its
			// minimum, as an icon with its name: no stylesheet beats an inline
			// minimum, so a shaded window's is read through a property.
			minWidth:
				shaded && sideBar
					? 0
					: shaded
						? `var(--window-collapsed-min-width, ${drawnMinimumSize[0]}px)`
						: drawnMinimumSize[0],
			minHeight:
				(shaded && !sideBar) || popupHeight !== null ? 0 : drawnMinimumSize[1],
			// The caps keep the window's ink (its frame and drop shadow,
			// `frameReach`) inside the desktop, the cap margin (the zoom margin,
			// `--window-zoom-margin`, as a zoom's standard state leaves it; none
			// under the Windows shell) clear of its right and bottom edges, a
			// taskbar's band (`capBand`) left out of the room as the placement
			// leaves it, from
			// where they count (`capFrom`: the window's place, or where a move
			// began). So a zoom is drawn at the size it stores, and a window
			// opened at any place, or left taller or wider than a desktop that
			// shrank, shows its frame and grow box; the minimum size
			// (`minWidth`, `minHeight`) is the floor. A resize stores no more
			// than these (`computeClassicyWindowResize`'s `limit`), and a resize
			// in progress lifts them, since the gesture keeps to its own limits
			// and moves the place they count from. A maximized window fills the
			// work area (`classicyWindowMaximized` lifts the stylesheet's cap
			// too); a shaded one is its title bar, which down the side is as
			// tall as the open window, so there the height's cap stays. A pop-up
			// window's height is capped under the menu bar instead, during a
			// resize too, since its bottom edge does not move; one wider than the
			// desktop is cut at the right.
			...((shaded && !sideBar) || maximized
				? {}
				: kind === "popup"
					? {
							maxHeight: popupMaxHeight(menuBarHeight, frameReach[1]),
							maxWidth: "none",
						}
					: resizingNow
						? { maxHeight: "none", maxWidth: "none" }
						: {
								maxHeight: `calc(100%${capBandCss(capBand.bottom)} - ${capFrom[1]}px - ${frameReach[1]}px - ${capMarginCss})`,
								...(shaded ? {} : { maxWidth: maxWidthCap }),
							}),
			// Inside the floating layer (356, above the palettes and the
			// Control Strip, under the modal bands): the window's recency rank
			// among every extension's floating windows. See `floatingLayerOf`.
			// A pop-up window's sheet says which of its parts take presses.
			...(floatingRank >= 0
				? {
						zIndex: floatingRank + 1,
						...(kind === "popup" ? {} : { pointerEvents: "auto" as const }),
					}
				: {}),
		}),
		[
			kind,
			menuBarHeight,
			popupDrawn,
			popupHeight,
			floatingRank,
			size[0],
			size[1],
			shaded,
			sideBar,
			sideShadedHeight,
			maximized,
			ws.position[0],
			ws.position[1],
			capFrom[1],
			capMarginCss,
			capBand.bottom,
			maxWidthCap,
			resizingNow,
			drawnMinimumSize[0],
			drawnMinimumSize[1],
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
		kind !== "utility" &&
		!modal &&
		!shaded;

	// A collapsed window draws no header. A pop-up window keeps its own in the
	// page all the same, not displayed: a press on its closed tab measures the
	// height it opens at (`measurePopupAtFullHeight`).
	const headerMounted = !!header && (!shaded || kind === "popup");
	const headerStyle = shaded ? { display: "none" } : undefined;

	// An array literal, so the class co-occurrence guard reads its classes.
	const contentsClasses = [
		!modal && !isActive()
			? dimContents
				? "classicyWindowContentsDimmed"
				: "classicyWindowContentsNotDimmed"
			: "",
		scrolls ? "" : "classicyWindowNoScroll",
		modal === true ? "classicyWindowContentsModal" : "classicyWindowContents",
		header ? "classicyWindowContentsWithHeader" : "",
		// The contents holding the modeless-dialog frame (`contentFrame`), so a
		// package can style the holder without `:has()` (Firefox before 121).
		contentFrame ? "classicyWindowContentsWithFrame" : "",
		classicyStateClasses({ collapsed: shaded }),
	];
	const contentsStyle = backgroundColor
		? ({
				"--classicy-window-contents-bg": backgroundColor,
			} as CSSProperties)
		: undefined;
	const contentsInner = (
		<div
			ref={contentsInnerRef}
			// `scrollable="whenCapped"` while capped: the size it has at the
			// window's size as its minimum (above).
			style={
				scrollable === "whenCapped" && capInnerMinimum
					? { minWidth: capInnerMinimum[0], minHeight: capInnerMinimum[1] }
					: undefined
			}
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
			aria-label={shownTitle || undefined}
			// Package, then consumer, then the window's own geometry; neither
			// may set the stacking.
			style={{
				...withoutStateOwnedStyle(appearance.style),
				...withoutStateOwnedStyle(style),
				...windowStyle,
			}}
			className={classNames(
				"classicyWindow",
				kind === "utility"
					? "classicyWindowUtility"
					: kind === "popup"
						? "classicyWindowPopup"
						: "classicyWindowDocument",
				// A utility window whose bar draws its title (`utilityTitle`):
				// a package may give that bar a height of its own, and the
				// window's collapsed height with it.
				kind === "utility" && utilityTitle && !sideBar && title !== ""
					? "classicyWindowUtilityTitled"
					: "",
				// Under `window.sideTitleBar` only: a palette with its bar down
				// its left side (`titleBarSide`).
				{ classicyWindowUtilitySide: sideBar },
				appearance.className,
				isFrontApp && !isActive() ? "classicyWindowActiveApp" : "",
				kind === "utility"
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
				// An application modal of a background app leaves the band, so
				// the focused app's windows come in front of it, as they do in
				// Windows.
				modal &&
					type !== "error" &&
					!(applicationModal && currentApp?.focused !== true)
					? "classicyWindowModalFront"
					: "",
				modal && type === "error" ? "classicyWindowRed" : "",
				// A fixed modal (HIG7 p.190: no drag region, and so no title bar
				// in System 7) as opposed to a movable one: the window the move
				// gesture refuses, an alert or `movable={false}`. Both packages
				// drop its bar; Platinum's fixed alert draws its red rings around
				// the contents instead (HIGOS8 Figure 3-5, story 0236-2f8).
				fixedModal ? "classicyWindowModalFixed" : "",
				scrolls ? "" : "classicyWindowNoScroll",
				// A window that cannot be sized (`resizable={false}`: no grow box).
				// Windows gives it the fixed frame, with no sizing border (WIG
				// Ch.6 "Window Frames" (p.76)), which a package can draw from this
				// class; Platinum and System 7 read it not at all.
				resizable ? "" : "classicyWindowNoResize",
				// Under `window.frameEdges: "resize"` only: a window whose frame
				// is a sizing border (resizable, drawn at its size, not
				// maximized), which keys the edges' and corner arms' resize
				// cursors and thickness. No other package emits it.
				sizingBorder ? "classicyWindowSizingBorder" : "",
				scrolls && !showScrollBars ? "classicyWindowScrollBarsHidden" : "",
				// Under `scrollBar.small` only: a window whose bars are small,
				// and a utility window that keeps normal ones.
				smallScrollBars ? "classicyWindowSmallScrollBars" : "",
				fullScrollBars ? "classicyWindowFullScrollBars" : "",
				showsMenuBar ? "classicyWindowWithMenuBar" : "",
				zoomHidden ? "classicyWindowZoomHidden" : "",
				// Under `window.collapse: "minimize"` only: a minimized window,
				// or a palette hidden with its app, leaves the screen
				// (`display: none`), its tree kept mounted. No other package
				// emits it.
				minimized || hiddenWithApp ? "classicyWindowMinimized" : "",
				// Under `window.zoom: "maximize"` only: a maximized window,
				// whose one base rule lifts the height reserve so it fills the
				// work area. No other package emits it (a zoomed window there
				// carries `expanded` alone).
				maximized ? "classicyWindowMaximized" : "",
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
			// per release). stopChangeWindow reads e.target only to tell a click
			// on a pop-up window's tab, and never calls stopPropagation, so bound
			// here it sees every descendant's release exactly once.
			onMouseUp={stopChangeWindow}
			onClick={setActive}
			onContextMenu={onContextMenuHandler}
		>
			{/* The window's own answer, around all it draws: its header and its
			    placard may hold scroll areas too. A modal window, portaled out of
			    the window it was opened from, still inherits that one's contexts,
			    so every window gives its own. */}
			<ClassicySmallScrollBarsContext.Provider value={smallScrollBars}>
				{/* #205: drag the window from the narrow frame on all four sides,
					    not just the title bar. Each edge reuses the title-bar move logic.
					    Under `window.frameEdges: "resize"` (the Windows shell) an edge
					    sizes a window with a sizing border instead, and a fixed
					    border's edges do nothing. */}
				{/* A maximized window's frame is off the screen and neither moves
			    nor sizes it, so its edges are not drawn; nor are a pop-up
			    window's, which only its tab moves. */}
				{!shaded &&
					!maximized &&
					kind !== "popup" &&
					(["top", "right", "bottom", "left"] as const).map((edge) => (
						// biome-ignore lint/a11y/noStaticElementInteractions: frame edge is a mouse-only drag handle
						<div
							key={edge}
							className={classNames(
								"classicyWindowFrameEdge",
								`classicyWindowFrameEdge-${edge}`,
							)}
							role="presentation"
							onPointerDown={sizingBorder ? captureSizingPointer : undefined}
							onMouseDown={
								frameEdgesSize
									? sizingBorder
										? startEdgeResize(edge)
										: holdFrameEdge
									: startMoveWindow
							}
							// stopChangeWindow is bound once, on the root classicyWindow
							// element (below); mouseup here bubbles to it, so a second
							// binding on this descendant would double-invoke the handler.
						></div>
					))}
				{/* A sizing border's corners (`window.frameEdges: "resize"` only):
			    two arms each, along the top or bottom edge and along the side,
			    which size both of the corner's edges. */}
				{sizingBorder &&
					FRAME_CORNER_ARMS.map(([corner, arm]) => (
						// biome-ignore lint/a11y/noStaticElementInteractions: a corner arm is a mouse-only sizing handle
						<div
							key={`${corner}-${arm}`}
							className={classNames(
								"classicyWindowFrameCorner",
								`classicyWindowFrameCorner-${corner}-${arm}`,
							)}
							role="presentation"
							onPointerDown={captureSizingPointer}
							onMouseDown={startEdgeResize(corner)}
						></div>
					))}
				<ClassicyWindowTitleBar
					title={shownTitle}
					icon={captionIcon}
					hideIcon={hideIcon}
					iconVolume={iconVolume}
					variant={kind === "utility" ? "utility" : "document"}
					// A palette's bar shows its title: by the window's own prop (Mac OS
					// 8.5's Application Switcher palette, between two bands), or
					// under `layout.window.utilityTitle` (a Windows tool window's
					// small caption, before the band). A bar down the side has no
					// title text.
					utilityTitle={
						!sideBar && (utilityTitle || layout.window.utilityTitle === true)
					}
					utilityTitleLayout={
						layout.window.utilityTitle === true ? "leading" : "bands"
					}
					modal={modal === true}
					// Under a titled caption a modal always draws its Close box:
					// its `onCaptionClose` when it is not closable, else drawn
					// unavailable. Every other window draws one when closable, but
					// a pop-up window: its bar holds its tab and no box, whatever
					// the props say, and a double-click on the tab does nothing.
					onClose={
						kind === "popup" ? undefined : closable ? close : captionClose
					}
					closeDisabled={kind !== "popup" && titledCaption && !closesByCaption}
					// Each box names itself in a tooltip
					// (`layout.window.captionTooltips`, Windows 98 as shipped).
					buttonTooltips={layout.window.captionTooltips === true}
					onZoom={
						kind !== "popup" && zoomsByBox && !onZoomBox
							? toggleZoom
							: undefined
					}
					onZoomKeys={
						kind !== "popup" && zoomsByBox && onZoomBox
							? pressZoomBox
							: undefined
					}
					// Under maximize, Windows' pair: the box a primary window
					// lacks, drawn unavailable beside the one it has.
					zoomDisabled={kind !== "popup" && zoomBoxDisabled}
					// A maximizing layout ignores `zoomMode` (one maximized state).
					zoomMode={maximizes ? "full" : zoomMode}
					// Under minimize a modal or palette has no Minimize box: neither
					// has a taskbar button to come back from.
					onCollapse={
						kind !== "popup" && collapsesByBox ? onCollapseBoxClick : undefined
					}
					collapseDisabled={kind !== "popup" && collapseBoxDisabled}
					onCollapseKey={toggleCollapse}
					// The "?" box, under What's This? (`balloonHelp.contextHelp`
					// "whatsThis"), on a dialog with described content.
					onHelp={
						kind !== "popup" && helpBoxShown ? startWhatsThisHere : undefined
					}
					labels={titleBarLabels}
					onTitleMouseDown={onTitleMouseDown}
					// Under the system menu only: the icon opens the window pop-up
					// menu and its double-click closes the window; without the
					// flag the icon stays inert.
					onIconMouseDown={
						systemMenuEnabled ? onSystemMenuIconMouseDown : undefined
					}
					onIconDoubleClick={
						systemMenuEnabled ? onSystemMenuIconDoubleClick : undefined
					}
					// stopChangeWindow is bound once, on the root classicyWindow
					// element; the title's mouseup bubbles to it (see comment there).
					onTitleDoubleClick={
						kind === "popup"
							? undefined
							: titleDoubleClickZooms
								? zoomsByBox && !modal
									? toggleZoom
									: undefined
								: doubleClickTitleToCollapse
									? toggleCollapse
									: undefined
					}
				/>
				{showsMenuBar && appMenu && (
					<ClassicyWindowMenuBar
						appId={appId}
						windowId={id}
						menuItems={appMenu}
					/>
				)}
				{headerMounted && headerVariant !== "status" && (
					<div
						style={headerStyle}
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
							scrollable={scrolls}
							vertical={showScrollBars ? "always" : "never"}
							horizontal={showScrollBars ? "always" : "never"}
							onOverflowChange={onContentOverflow}
							onHeadChange={setContentsHasHead}
							initialScroll={viewState.initialScroll}
							onScrollSettled={viewState.onScrollSettled}
						>
							{contentsInner}
						</ClassicyScrollArea>
					</ClassicyWindowActiveContext.Provider>
				)}
				{/* A status bar (`headerVariant` "status"): the header, under the
			    contents. */}
				{headerMounted && headerVariant === "status" && (
					<div
						style={headerStyle}
						className={classNames(
							"classicyWindowHeader",
							"classicyWindowHeaderStatus",
							isActive() ? "" : "classicyWindowHeaderDimmed",
						)}
						role="status"
					>
						{header}
					</div>
				)}
				{/* #196: a Platinum placard status region pinned to the window's
					    bottom-left, to the left of the horizontal scroll bar. Hidden
					    while collapsed and kept clear of the bottom-right resizer. */}
				{placard && !shaded && (
					<div
						className={classNames(
							"classicyWindowPlacardBar",
							isActive() ? "" : "classicyWindowPlacardBarDimmed",
						)}
					>
						{placard}
					</div>
				)}
				{/* No grow box while maximized: Windows hides the size grip. A
					    pop-up window, whose bottom edge is the desktop's, has one
					    in each top corner instead of the package's. */}
				{resizable &&
					!shaded &&
					!maximized &&
					(kind === "popup" ? POPUP_GROW_BOX_CORNERS : [undefined]).map(
						(corner) => (
							// biome-ignore lint/a11y/noStaticElementInteractions: resize handle is mouse-only drag target
							<div
								key={corner ?? "package"}
								className={classNames(
									"classicyWindowResizer",
									isActive() ? "" : "classicyWindowResizerDimmed",
								)}
								data-classicy-corner={corner}
								role="presentation"
								onMouseDown={(e) => startResizeWindow(e, corner)}
								// stopChangeWindow is bound once, on the root classicyWindow
								// element; mouseup here bubbles to it (see comment there). Its
								// resize cursor is CSS (ClassicyWindow.scss).
							></div>
						),
					)}
			</ClassicySmallScrollBarsContext.Provider>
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
				{applicationModal ? null : modalScrim}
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
