import type { MouseEvent } from "react";
import { CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID } from "@/Appearance/ClassicyAppearanceDefaults";
import {
	getClassicyAppearancePackage,
	getRegisteredClassicyAppearancePackageOrDefault,
	listClassicyAppearancePackages,
} from "@/Appearance/ClassicyAppearancePackageRegistry";
import { portableClassicyWallpaper } from "@/Appearance/ClassicyWallpaperIndex";
import { getClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import { applyClassicyAppearanceOption } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceOptions";
import { activatableClassicyPackageTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyBuiltInThemes.internal";
import {
	assignImportedClassicyThemeIdentity,
	classicyCustomThemeSlotId,
	cloneClassicyTheme,
	editActiveClassicyTheme,
	findClassicyTheme,
	listClassicyPackageBuiltInThemes,
	listClassicyThemes,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyCustomTheme";
import { isClassicyFontSmoothingChange } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyFontSmoothing";
import {
	isDeclaredThemeColorFamily,
	setThemeColorFamily,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeColorFamilies";
import { setThemeColor } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeColorTargets";
import {
	readClassicyLoadedThemes,
	readClassicyTheme,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFile";
import {
	CLASSICY_THEME_FONT_SIZE_KEYS,
	CLASSICY_THEME_FONT_SIZE_MAX,
	CLASSICY_THEME_FONT_SIZE_MIN,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFontSizes";
import {
	classicyThemeMetricPath,
	updateClassicyMeasurementPin,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMeasurementPins";
import {
	isValidThemeMetricFamily,
	setThemeMetric,
	setThemeMetricFamily,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetricTargets";
import {
	hasActiveTheme,
	hasAlertSound,
	hasAlertVolume,
	hasApp,
	hasAppAndHelpItems,
	hasAppearanceOptionChange,
	hasAvailableThemes,
	hasBackgroundImage,
	hasBackgroundPosition,
	hasBackgroundRepeat,
	hasBackgroundSize,
	hasCollapsed,
	hasDesktopAppRef,
	hasDisableBalloonHelp,
	hasDoubleClickTitleToCollapse,
	hasDrive,
	hasErrorDialogMessage,
	hasFont,
	hasFontFamilyFont,
	hasFontFamilySize,
	hasFontSize,
	hasImportableTheme,
	hasMenuBar,
	hasModuleHidden,
	hasModuleOrder,
	hasMouseEvent,
	hasPackageId,
	hasScrollArrows,
	hasShowName,
	hasSmartScrolling,
	hasStripPosition,
	hasStripWidth,
	hasThemeColorChange,
	hasThemeColorFamilyChange,
	hasThemeMetricChange,
	hasThemeMetricFamilyChange,
	hasUiScale,
	hasVisible,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates";
import { markAppFocused } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import type {
	ActionMessage,
	ClassicyStore,
	ClassicyStoreSystemManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { dispatchToPlugin } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { getClassicySoundPack } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundPacks";
import type { ClassicyIconBalloonHelp } from "@/SystemFolder/SystemResources/BalloonHelp/useClassicyBalloonHelp";
import type { ClassicyDesktopIconGrid } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconGridMap";
import { CLASSICY_SYSTEM_MENU_APP_PREFIX } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyAppSwitcherUtils";
import {
	type ClassicyStoreFileDialogs,
	nextClassicyFileDialogs,
} from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileDialogMemory.internal";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import { canonicalChord } from "@/SystemFolder/SystemResources/Menu/ClassicyKeyboardShortcut";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import {
	classicyEditableShortcuts,
	classicyShortcutOverrideChord,
	isClassicyAppGlobalShortcutId,
	isClassicyShortcutOverrideId,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenuShortcutOverrides";
import type { ClassicyStoreRecentItems } from "@/SystemFolder/SystemResources/RecentItems/ClassicyRecentItems";
import { readShortcutDisposition } from "@/SystemFolder/SystemResources/Shortcut/ClassicyShortcut";
import {
	type ClassicyTaskbarEdge,
	isClassicyTaskbarEdge,
} from "@/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarBand.internal";
import { isValidHttpUrl } from "@/SystemFolder/SystemResources/Utils/urlValidation";

/**
 * The Control Strip's persisted state. The modules themselves are runtime
 * registrations (`registerClassicyControlStripModule`); this holds only the
 * user's arrangement of them, keyed by module id, so settings for a module
 * that is not registered right now are kept for when it returns.
 */
export interface ClassicyStoreControlStrip {
	/** Shown or hidden from the Control Strip control panel. */
	visible: boolean;
	/** Unset until the user collapses or expands it (`defaultCollapsed` applies). */
	collapsed?: boolean;
	/** Module area width in px; unset until the user sizes it (`defaultWidth` applies). */
	width?: number | null;
	/** Module ids the user has hidden. */
	hiddenModules: string[];
	/** The user's module order; listed ids lead, in this order. */
	moduleOrder: string[];
	/**
	 * The screen edge the strip is docked to; unset until the user Control-drags
	 * it (the lower left applies).
	 */
	edge?: ClassicyControlStripEdge;
	/**
	 * Distance in px from the desktop's bottom edge to the strip's; unset until
	 * the user Control-drags it (0, the bottom, applies).
	 */
	bottom?: number;
}

export type ClassicyControlStripEdge = "left" | "right";

/**
 * The desktop's system dialogs (see `systemDialog`): the Special menu's
 * confirmation alerts, Empty Trash and Reset PRAM, a desktop state
 * adapter's choice (`"syncChoice"`: use the account's copy or keep this
 * desktop, ClassicyStateSync.internal.ts), and the Windows shell's
 * own (`CLASSICY_SHELL_SYSTEM_DIALOGS`), opened from its Start menu: Shut
 * Down Windows, Run and Log Off Windows (plan 0020-w98 E2).
 */
export type ClassicyDesktopSystemDialog =
	| "emptyTrash"
	| "resetPram"
	| "syncChoice"
	| ClassicyShellSystemDialog;

/**
 * The Windows shell's system dialogs, which the desktop opens only while the
 * active package's layout declares a `taskbar`: its Start menu's (Run, Log
 * Off Windows, Shut Down Windows) and `"taskbarDrop"`, the message box a
 * file dropped on a taskbar window button shows (the shell addendum's B15).
 */
export type ClassicyShellSystemDialog =
	| "shutDown"
	| "run"
	| "logOff"
	| "taskbarDrop";

/**
 * Every `ClassicyShellSystemDialog`: the Start menu's, in its order, then
 * the taskbar's message box.
 */
export const CLASSICY_SHELL_SYSTEM_DIALOGS: readonly ClassicyShellSystemDialog[] =
	["run", "logOff", "shutDown", "taskbarDrop"];

/** Whether `dialog` is one of the Windows shell's (`ClassicyShellSystemDialog`). */
export const isClassicyShellSystemDialog = (
	dialog: unknown,
): dialog is ClassicyShellSystemDialog =>
	typeof dialog === "string" &&
	(CLASSICY_SHELL_SYSTEM_DIALOGS as readonly string[]).includes(dialog);

export interface ClassicyStoreSystemDesktopManagerIcon {
	appId: string;
	appName: string;
	icon: string;
	label?: string;
	kind: string;
	location?: [number, number];
	onClickFunc?: (event: MouseEvent) => void;
	event?: string;
	eventData?: Record<string, unknown>;
	/** When true, double-clicking fires only `event` and does NOT also dispatch
	 *  ClassicyDesktopIconOpen. Required for icons whose appId is not a
	 *  registered app — a URL shortcut, say — because ClassicyDesktopIconOpen
	 *  calls openApp(), which would conjure a phantom app entry for it. */
	noLaunch?: boolean;
	/**
	 * The file system item the icon stands for: a drive, or an item in the
	 * Desktop Folder (`classicyDesktopItemIconAction`). A drive or folder icon
	 * with one accepts Finder drags; a Desktop Folder item opens through the
	 * file system and can be dragged back into a window.
	 */
	filePath?: string;
	contextMenu?: ClassicyMenuItem[];
	/** When true, the icon exists in the store (so it populates the derived
	 * Applications folder) but is NOT drawn on the desktop. Used by apps that
	 * pass `showDesktopIcon={false}` and stay in the Applications folder. */
	hidden?: boolean;
	/** When false, the icon is excluded from the derived Applications folder.
	 * Undefined means included, so icons persisted before this field existed
	 * keep their current behavior. */
	inApplications?: boolean;
	/** Balloon help shown when the pointer rests on the icon. Stock copy for
	 * system kinds (trash, drive) is resolved at render time instead — see
	 * ClassicyDesktopIconBalloons. */
	balloonHelp?: ClassicyIconBalloonHelp;
}

export interface ClassicyStoreSystemDesktopManager
	extends ClassicyStoreSystemManager {
	selectedIcons?: string[];
	/**
	 * The desktop selection's anchor (WIG Ch.5 "Selection Adjustment",
	 * pp.38-39): the icon a plain or Control-click last selected, which a
	 * Shift-click's rectangle starts from (`ClassicyDesktopIconSelect`).
	 * Written under `layout.selection.modifiers` `"windows"` and by
	 * `ClassicyDesktopIconSelect`; session state, never persisted
	 * (`sanitizeStateForPersistence`).
	 */
	selectionAnchor?: string | null;
	/**
	 * The desktop's focus icon (comctl32's LVIS_FOCUSED; WIG Ch.5
	 * "Keyboard Selection", p.43): the icon last pressed or moved to, the
	 * desktop's one Tab stop under `layout.selection.iconNavigation`
	 * `"roving"` (`classicyDesktopFocusIconId` falls back to the first icon).
	 * Written under that key and by `ClassicyDesktopIconSelect` and
	 * `ClassicyDesktopIconMoveFocus`; session state, never persisted.
	 */
	focusIcon?: string | null;
	systemMenu: ClassicyMenuItem[];
	appMenu: ClassicyMenuItem[];
	/** The app whose menus `appMenu` holds, written with it by every writer
	 *  (`focusWindow`, `ClassicyWindowMenu`, `ClassicyDesktopFocus`). Under a
	 *  modal with no menus of its own the bar keeps `appMenu` only when this
	 *  is the front application (`ClassicyModalMenus.ts`). Session-only:
	 *  `sanitizeStateForPersistence` drops it. */
	appMenuAppId?: string;
	icons: ClassicyStoreSystemDesktopManagerIcon[];
	selectBox: {
		size: [number, number];
		start: [number, number];
		active: boolean;
	};
	disableBalloonHelp: boolean;
	/**
	 * Whether the Application menu's title shows the front application's name
	 * beside its icon (Mac OS 8.5: TN1142's Menu Manager, "It is now possible
	 * to remove the current application's name from the application menu"),
	 * set by dragging the title's grip (`ClassicyDesktopSetAppMenuName`) and
	 * kept for every application. Undefined (state built by hand, or saved
	 * before it existed) is shown. A package that draws the title as its icon
	 * alone (System 7) draws it so either way.
	 */
	appMenuShowsName?: boolean;
	/**
	 * The icon grid the icons' stored locations were laid out in
	 * (`ClassicyDesktopIconGridFollow.internal.ts`): when the desktop draws another
	 * (a package or theme switch, a desktop saved under another package),
	 * the icons are carried to the same column and row of the new grid and
	 * this becomes it. Persisted; absent (state saved before it existed, or
	 * a new desktop), the icons stay put and the record starts.
	 */
	iconGrid?: ClassicyDesktopIconGrid;
	/** The Control Strip's persisted arrangement. Optional for state built
	 * by hand; the defaults always carry it. */
	controlStrip?: ClassicyStoreControlStrip;
	/** The Windows shell's taskbar preferences (`layout.taskbar`), written
	 * only by the taskbar's own controls, so a desktop that never drew a
	 * taskbar never carries it (the default state has none). */
	taskbar?: ClassicyStoreTaskbar;
	/** When true, double-clicking a window's title bar collapses it (Appearance
	 * control-panel option). Defaults to true. */
	doubleClickTitleToCollapse?: boolean;
	/** The whole-interface scale factor (Appearance control-panel option,
	 * #365): the desktop root is drawn at this `zoom`, so everything grows
	 * together. 1 is life size; absent is read as 1. */
	uiScale?: number;
	/** Optional app-supplied items appended to the standard Help menu, keyed by
	 * the owning app's id. Written by `useClassicyHelpMenu`; the menu bar renders
	 * only the focused app's entries. Entries here are NOT searched by
	 * `findAppAboutItem`, so an "About <App>…" item registered through this slot
	 * is deliberately immune to the Apple-menu About hoist. */
	helpMenu?: Record<string, ClassicyMenuItem[]>;
	/**
	 * A stop alert the desktop shows (`ClassicyDesktopShowErrorDialog`).
	 * `finder` marks the Finder's own (its refusals and its alias alerts),
	 * which open where the Finder opens its alerts (`ClassicyAlert`'s
	 * `"finderAlert"`); any other (an application's, a host's) opens at the
	 * alert position, where Mac OS opens an application's alert.
	 */
	errorDialog?: { title?: string; message: string; finder?: true } | null;
	/** The system dialog on screen, if any: the Special menu's Empty Trash or
	 * Reset PRAM alert, a state adapter's choice, or, under a layout with a
	 * taskbar, the Windows shell's Shut Down, Run or Log Off dialog
	 * (`ClassicyDesktopShowSystemDialog`). Session-only — never persisted. */
	systemDialog?: ClassicyDesktopSystemDialog | null;
	/** Bumped when the filesystem tree is replaced out-of-band (adapter
	 * reconcile) so useClassicyFileSystem rebuilds from localStorage. */
	fsVersion?: number;
	/** Pending Drive Setup operation requested via a ClassicyDesktopDriveSetup*
	 * event; consumed and cleared by DriveSetupController. */
	driveSetupRequest?: {
		action: "initialize" | "sync" | "backup";
		drive: string;
	} | null;
	/** Bumped on each Drive Setup request so the controller's effect re-fires
	 * even for a repeated identical request. */
	driveSetupRequestId?: number;
	/** Pending "open this URL in the real browser" request, set by
	 *  ClassicyDesktopOpenUrl and consumed by ClassicyOpenUrlController. Only
	 *  the browser dispositions land here — the "classicy" disposition is a
	 *  pure store mutation and is applied in the reducer directly. */
	openUrlRequest?: {
		url: string;
		disposition: "browser" | "browser-new";
	} | null;
	/** Bumped on each request so the controller's effect re-fires even for a
	 *  repeated identical request. */
	openUrlRequestId?: number;
	/** Recent Items (Apple Menu Options): the applications and documents
	 *  used most recently, and the panel's settings. Persisted. Optional for
	 *  state built by hand; the defaults always carry it. */
	recentItems?: ClassicyStoreRecentItems;
	/** What the Navigation Services file dialogs remember (Mac OS 8.5): each
	 *  application's Open and Save place, size, folder, selection and sort,
	 *  and the Favorites and Recent menus (`ClassicyFileDialogMemory.internal.ts`).
	 *  Persisted. */
	fileDialogs?: ClassicyStoreFileDialogs;
	/**
	 * The user's own keyboard shortcuts for the bundled apps' menu items
	 * (WIG Ch.4 "Shortcut Keys", p.27): a stable shortcut id
	 * (`CLASSICY_BUNDLED_MENU_SHORTCUTS`) to a canonical chord
	 * (`"control+o"`). Written only under the active package's
	 * `layout.keyboard.editableShortcuts` (`ClassicyDesktopSetShortcutOverride`,
	 * `ClassicyDesktopResetShortcutOverrides`) and applied only under it
	 * (`useClassicyMenuItemShortcut`); absent from the default state, kept
	 * by `sanitizeStateForPersistence`, validated on load
	 * (`migrateClassicyState`).
	 */
	shortcutOverrides?: Record<string, string>;
	/** The Finder Special menu's Restart or Shut Down (the Mac packages,
	 *  `ClassicyDesktopEndSession`), consumed by `ClassicyShutdownController`.
	 *  Session-only — cleared the moment the controller takes it, so a reload
	 *  never replays it. */
	sessionEndRequest?: "restart" | "shutDown" | null;
	/** Bumped on each request so the controller's effect re-fires even for a
	 *  repeated identical request (the same rail `openUrlRequestId` uses). */
	sessionEndRequestId?: number;
}

/**
 * The taskbar's persisted preferences (plan 0020-w98 E1), each optional with
 * Windows 98's default when absent.
 */
export interface ClassicyStoreTaskbar {
	/** Toolbars ▸ Quick Launch: the Quick Launch toolbar shown beside the
	 * Start button. Absent (the default) is shown, as Windows 98 installs it;
	 * `ClassicyDesktopTaskbarSetQuickLaunch` writes it. */
	quickLaunch?: boolean;
	/** The Run dialog's earlier commands, most recent first, at most
	 * `CLASSICY_RUN_HISTORY_LIMIT` (Windows 98's RunMRU, which the Open box
	 * lists and the dialog opens with the first of). Absent until a command
	 * runs; `ClassicyDesktopTaskbarAddRunCommand` writes it (plan 0020-w98 E2). */
	runHistory?: string[];
	/** The Shut Down Windows dialog's last choice, which it opens with, as
	 * Windows 98 remembered it ("Shutdown Setting"). Absent is Shut down;
	 * `ClassicyDesktopTaskbarSetShutDownChoice` writes it (plan 0020-w98 E2). */
	shutDownChoice?: ClassicyShutDownChoice;
	/** The screen edge the taskbar is docked to (plan 0020-w98 E4), moved by
	 * dragging the bar's empty area. Absent (the default) is the bottom, as
	 * Windows 98 installs it; `ClassicyDesktopTaskbarSetEdge` writes it. */
	edge?: ClassicyTaskbarEdge;
	/** The taskbar's size on each edge (the shell addendum's B5), set by
	 * dragging its inner edge, kept per edge as Windows keeps a rect for each
	 * (ReactOS `CTrayWindow::m_TrayRects`): rows of window buttons at the top
	 * and bottom (a whole number, 1 or more), the width in px at the left and
	 * right. Absent for an edge (the default) is one row, or the package's
	 * width; `ClassicyDesktopTaskbarSetSize` writes it. */
	size?: Partial<Record<ClassicyTaskbarEdge, number>>;
	/** Taskbar Properties' "Always on top": the taskbar stays above every
	 * window. Absent (the default) is on, as Windows 98 installs it; off, a
	 * window covers it until it is pressed. `ClassicyDesktopTaskbarSetOptions`
	 * writes it (plan 0020-w98 E4). */
	alwaysOnTop?: boolean;
	/** Taskbar Properties' "Auto hide": the taskbar slides off its edge,
	 * leaving a 2 px strip, until the pointer reaches that edge. Absent (the
	 * default) is off; `ClassicyDesktopTaskbarSetOptions` writes it. */
	autoHide?: boolean;
	/** Taskbar Properties' "Show small icons in Start menu": the Start menu's
	 * first level takes small icons and no banner. Absent (the default) is
	 * off; `ClassicyDesktopTaskbarSetOptions` writes it. */
	smallStartMenuIcons?: boolean;
	/** Taskbar Properties' "Show Clock": the clock in the status area. Absent
	 * (the default) is shown; `ClassicyDesktopTaskbarSetOptions` writes it. A
	 * host's `DateAndTime.show: false` hides it whatever this says. */
	showClock?: boolean;
}

/**
 * Taskbar Properties' options (plan 0020-w98 E4), as
 * `ClassicyDesktopTaskbarSetOptions` takes them: any of them, each a boolean.
 */
export type ClassicyTaskbarOptions = Pick<
	ClassicyStoreTaskbar,
	"alwaysOnTop" | "autoHide" | "smallStartMenuIcons" | "showClock"
>;

/** The keys of `ClassicyTaskbarOptions`. */
export const CLASSICY_TASKBAR_OPTION_KEYS: readonly (keyof ClassicyTaskbarOptions)[] =
	["alwaysOnTop", "autoHide", "smallStartMenuIcons", "showClock"];

/**
 * Taskbar Properties' options as they stand, each with Windows 98's default
 * when absent: Always on top and Show Clock on, Auto hide and small icons
 * off.
 */
export const classicyTaskbarOptions = (
	taskbar: ClassicyStoreTaskbar | undefined,
): Required<ClassicyTaskbarOptions> => ({
	alwaysOnTop: taskbar?.alwaysOnTop !== false,
	autoHide: taskbar?.autoHide === true,
	smallStartMenuIcons: taskbar?.smallStartMenuIcons === true,
	showClock: taskbar?.showClock !== false,
});

/**
 * The taskbar's stored size on `edge` (`ClassicyStoreTaskbar.size`): at the
 * top and bottom its rows of window buttons, a whole number of at least 1
 * (1 when nothing valid is stored); at a side its width in px, or
 * `undefined` for the package's own width. Pure.
 */
export const classicyTaskbarSize = (
	taskbar: ClassicyStoreTaskbar | undefined,
	edge: ClassicyTaskbarEdge,
): number | undefined => {
	const stored =
		taskbar?.size && Object.hasOwn(taskbar.size, edge)
			? taskbar.size[edge]
			: undefined;
	const valid =
		typeof stored === "number" && Number.isFinite(stored) && stored >= 1;
	if (edge === "top" || edge === "bottom")
		return valid ? Math.floor(stored) : 1;
	return valid ? Math.round(stored) : undefined;
};

/** The edge the taskbar is docked to: the stored one, else the bottom. */
export const classicyTaskbarEdge = (
	taskbar: ClassicyStoreTaskbar | undefined,
): ClassicyTaskbarEdge =>
	isClassicyTaskbarEdge(taskbar?.edge) ? taskbar.edge : "bottom";

/**
 * What the Shut Down Windows dialog does (plan 0020-w98 E2), in the order
 * Windows 98 SE's shell32 dialog lists the ones Classicy can do: Stand by,
 * Shut down, Restart.
 */
export type ClassicyShutDownChoice = "standBy" | "shutDown" | "restart";

/** Every `ClassicyShutDownChoice`, in the dialog's order. */
export const CLASSICY_SHUT_DOWN_CHOICES: readonly ClassicyShutDownChoice[] = [
	"standBy",
	"shutDown",
	"restart",
];

/** Whether `choice` is a `ClassicyShutDownChoice`. */
export const isClassicyShutDownChoice = (
	choice: unknown,
): choice is ClassicyShutDownChoice =>
	typeof choice === "string" &&
	(CLASSICY_SHUT_DOWN_CHOICES as readonly string[]).includes(choice);

/**
 * The most commands the Run dialog keeps: Windows' RunMRU holds one per
 * letter of its `MRUList`, a to z.
 */
export const CLASSICY_RUN_HISTORY_LIMIT = 26;

/**
 * The Run dialog's history with `command` first: trimmed, once (compared
 * without case, as Windows compares its MRU entries, the newest spelling
 * kept), at most `CLASSICY_RUN_HISTORY_LIMIT` long. A blank command, or a
 * history that is not a list of strings (a hand-edited save), gives the
 * history as it was, cleaned.
 */
export const classicyRunHistoryWith = (
	history: unknown,
	command: string,
): string[] => {
	const earlier = Array.isArray(history)
		? history.filter(
				(entry): entry is string =>
					typeof entry === "string" && entry.trim() !== "",
			)
		: [];
	const next = typeof command === "string" ? command.trim() : "";
	if (next === "") return earlier.slice(0, CLASSICY_RUN_HISTORY_LIMIT);
	const key = next.toLocaleLowerCase();
	return [
		next,
		...earlier.filter((entry) => entry.trim().toLocaleLowerCase() !== key),
	].slice(0, CLASSICY_RUN_HISTORY_LIMIT);
};

/** The default Control Strip arrangement: shown, nothing hidden or reordered. */
export const defaultClassicyControlStripState =
	(): ClassicyStoreControlStrip => ({
		visible: true,
		hiddenModules: [],
		moduleOrder: [],
	});

const controlStripState = (ds: ClassicyStore): ClassicyStoreControlStrip => {
	ds.System.Manager.Desktop.controlStrip ??= defaultClassicyControlStripState();
	return ds.System.Manager.Desktop.controlStrip;
};

// Whether the active theme holds the package font `family`
// (`typography.families`), the only fonts ChangeFont and ChangeFontSize edit.
const hasActiveThemeFontFamily = (ds: ClassicyStore, family: string) => {
	const families =
		ds.System.Manager.Appearance.activeTheme?.typography?.families;
	return !!families && Object.hasOwn(families, family);
};

export const classicyDesktopEventHandler = (
	ds: ClassicyStore,
	action: ActionMessage,
) => {
	switch (action.type) {
		case "ClassicyDesktopAppMenuAdd": {
			if (!hasDesktopAppRef(action)) break;
			const menuItem = {
				id: `${CLASSICY_SYSTEM_MENU_APP_PREFIX}${action.app.id}`,
				title: action.app.name,
				image: action.app.icon,
				event: "ClassicyAppOpen",
				eventData: {
					app: {
						id: action.app.id,
						name: action.app.name,
						icon: action.app.icon,
					},
				},
			};

			const exists = ds.System.Manager.Desktop.systemMenu.findIndex(
				(i) => i.id === menuItem.id,
			);
			if (exists >= 0) {
				ds.System.Manager.Desktop.systemMenu[exists] = menuItem;
			} else {
				ds.System.Manager.Desktop.systemMenu.push(menuItem);
			}

			break;
		}
		case "ClassicyDesktopAppMenuRemove": {
			if (!hasApp(action)) break;
			const exists = ds.System.Manager.Desktop.systemMenu.findIndex(
				(i) =>
					i && i.id === `${CLASSICY_SYSTEM_MENU_APP_PREFIX}${action.app.id}`,
			);
			if (exists >= 0) {
				ds.System.Manager.Desktop.systemMenu.splice(exists, 1);
			}
			break;
		}
		case "ClassicyDesktopHelpMenuAdd": {
			if (!hasAppAndHelpItems(action)) break;
			if (!ds.System.Manager.Desktop.helpMenu) {
				ds.System.Manager.Desktop.helpMenu = {};
			}
			ds.System.Manager.Desktop.helpMenu[action.app.id] = action.helpItems;
			break;
		}
		case "ClassicyDesktopHelpMenuRemove": {
			if (!hasApp(action)) break;
			const helpMenu = ds.System.Manager.Desktop.helpMenu;
			if (!helpMenu) break;
			delete helpMenu[action.app.id];
			break;
		}
		case "ClassicyDesktopFocus": {
			if (
				hasMouseEvent(action) &&
				(action.e.target as Record<string, unknown>).id === "classicyDesktop"
			) {
				markAppFocused(ds, "Finder.app");
				// A Shift-press keeps the selection (the rectangle it starts
				// toggles icons against it); under Windows' keys a Shift or
				// Control rectangle does (`keepIconSelection`,
				// `classicyDesktopSelectPress`'s `keep`; WIG Ch.5 "Region
				// Selection", p.42).
				if (action.keepSelection !== true && action.keepIconSelection !== true)
					ds.System.Manager.Desktop.selectedIcons = [];
				ds.System.Manager.Desktop.selectBox.active = true;
				ds.System.Manager.Desktop.selectBox.start = [
					action.e.clientX,
					action.e.clientY,
				];
			}

			// The desktop's own menus are the Finder's.
			if (hasMenuBar(action)) {
				ds.System.Manager.Desktop.appMenu = action.menuBar;
				ds.System.Manager.Desktop.appMenuAppId = "Finder.app";
			}

			break;
		}
		case "ClassicyDesktopDrag": {
			if (!hasMouseEvent(action)) break;
			ds.System.Manager.Desktop.selectBox.start = [
				action.e.clientX - ds.System.Manager.Desktop.selectBox.start[0],
				action.e.clientY - ds.System.Manager.Desktop.selectBox.start[1],
			];

			ds.System.Manager.Desktop.selectBox.size = [0, 0];
			break;
		}
		case "ClassicyDesktopStop": {
			ds.System.Manager.Desktop.selectBox.active = false;
			ds.System.Manager.Desktop.selectBox.size = [0, 0];
			ds.System.Manager.Desktop.selectBox.start = [0, 0];
			break;
		}
		case "ClassicyDesktopChangeTheme": {
			if (!hasActiveTheme(action)) break;
			// J-R19: the active package's host-loaded themes, then its own
			// built-ins (defaults and presets, J-R22; the package resolved as
			// the hooks resolve it, J-R16), then custom themes, so an id shared
			// with another package's built-in finds the active package's theme.
			// Activate a copy, so edits to the active theme can never alias the
			// stored entry; a package's own theme is completed as a package
			// switch completes its defaults (J-R21: wallpaper, metrics).
			const appearance = ds.System.Manager.Appearance;
			const pkg = getRegisteredClassicyAppearancePackageOrDefault(
				appearance.packageId,
			);
			const activePackage = pkg ?? {
				id: CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
			};
			const foundTheme = findClassicyTheme(
				appearance,
				action.activeTheme,
				activePackage,
			);
			if (!foundTheme) break;
			appearance.activeTheme =
				pkg && listClassicyPackageBuiltInThemes(pkg).includes(foundTheme)
					? activatableClassicyPackageTheme(pkg, foundTheme)
					: cloneClassicyTheme(foundTheme);
			break;
		}
		case "ClassicyDesktopChangeAppearancePackage": {
			if (!hasPackageId(action)) break;
			// Registered packages only, the default one included: the
			// fallback package's core theme is never activated as theme data.
			const pkg = getClassicyAppearancePackage(action.packageId);
			if (!pkg) {
				classicyLog(
					"warn",
					"ClassicyAppearance",
					`Appearance package "${action.packageId}" is not registered.`,
				);
				break;
			}
			const appearance = ds.System.Manager.Appearance;
			appearance.packageId = pkg.id;
			// Keep a theme already made for the package; otherwise start from
			// the package's defaults (a copy, as ChangeTheme activates). The
			// preset list is left alone.
			if (appearance.activeTheme.package !== pkg.id) {
				appearance.activeTheme = activatableClassicyPackageTheme(
					pkg,
					pkg.defaults,
				);
			}
			break;
		}
		case "ClassicyDesktopImportTheme": {
			// The payload is untrusted (it came from a file): the predicate
			// validates it against ClassicyThemeSchema, and readClassicyTheme
			// strips undeclared keys and resolves the wallpaper for this build.
			if (!hasImportableTheme(action)) break;
			const read = readClassicyTheme(action.theme);
			if (!read.ok) {
				// A valid theme can still be refused (its Appearance Package is
				// not installed): say why instead of ignoring the import.
				classicyLog("warn", "ClassicyAppearance", read.error);
				ds.System.Manager.Desktop.errorDialog = {
					title: "Appearance",
					message: read.error,
				};
				break;
			}
			const appearance = ds.System.Manager.Appearance;
			// Always a new entry: the payload's id is ignored, so an import
			// can never overwrite an existing custom theme, shadow a built-in or
			// the active package's own themes (ChangeTheme finds those first), or
			// take a registered package's Custom fork slot.
			const imported = assignImportedClassicyThemeIdentity(
				read.theme,
				[
					...listClassicyThemes(appearance),
					...listClassicyPackageBuiltInThemes(
						getRegisteredClassicyAppearancePackageOrDefault(
							appearance.packageId,
						) ?? {},
					),
				],
				listClassicyAppearancePackages().map((pkg) =>
					classicyCustomThemeSlotId(pkg.id),
				),
			);
			if (!appearance.customThemes) appearance.customThemes = [];
			appearance.customThemes.push(imported);
			// Activate a copy, exactly as ChangeTheme does; being a custom theme,
			// later edits modify it in place rather than forking.
			appearance.activeTheme = cloneClassicyTheme(imported);
			break;
		}
		// Every theme edit below goes through editActiveClassicyTheme: the first
		// edit made on a built-in forks it into the "Custom" theme (built-ins are
		// never mutated), later edits modify the active custom theme in place.
		// Two forms: `{ colorKey, index?, color }` for the 28 core colors, and
		// `{ family, key, color }` for a package color, validated against the
		// `colorFamilies` the active theme's own package declares (the theme
		// is what is written, and the Colors tab lists that package's colors;
		// an unregistered package declares none).
		case "ClassicyDesktopChangeColor": {
			const appearance = ds.System.Manager.Appearance;
			if (hasThemeColorChange(action)) {
				const target = action;
				editActiveClassicyTheme(appearance, (theme) =>
					setThemeColor(theme, target, target.color),
				);
				break;
			}
			if (!hasThemeColorFamilyChange(action)) break;
			const target = action;
			const themePackage =
				appearance.activeTheme.package ??
				CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID;
			const declared =
				getClassicyAppearancePackage(themePackage)?.colorFamilies;
			if (!isDeclaredThemeColorFamily(declared, target)) {
				classicyLog(
					"warn",
					"ClassicyDesktopManager",
					`ClassicyDesktopChangeColor rejected: "${target.family}.${target.key}" is not a color of the active theme's package ("${themePackage}")`,
				);
				break;
			}
			editActiveClassicyTheme(appearance, (theme) => {
				setThemeColorFamily(theme, target, target.color);
			});
			break;
		}
		// Same fork-on-first-edit semantics for the layout metrics
		// (`measurements.<family>`). The core form `{ metricKey, value }` is
		// validated against CLASSICY_THEME_METRIC_TARGETS (key allowlist and
		// min–max); the family form `{ family, key, value }` against the knobs
		// the active Appearance Package declares (allowlist and the knob's own
		// bounds), creating a declared knob a theme does not carry yet.
		case "ClassicyDesktopChangeMetric": {
			const appearance = ds.System.Manager.Appearance;
			// An edit to the theme's own package default while another package
			// draws it is recorded (`updateClassicyMeasurementPin`, story
			// 0235-xgi), so it draws and persists as the theme's own; the record
			// changing makes it an edit, which forks a built-in.
			if (hasThemeMetricChange(action)) {
				const target = action;
				const path = classicyThemeMetricPath(target.metricKey);
				editActiveClassicyTheme(appearance, (theme) => {
					setThemeMetric(theme, target, target.value);
					if (path)
						updateClassicyMeasurementPin(
							theme,
							path.family,
							path.key,
							appearance.packageId,
						);
				});
				break;
			}
			if (!hasThemeMetricFamilyChange(action)) break;
			const target = action;
			// Resolved as resolveClassicyAppearancePackage does (an unregistered
			// id means the default package). The Options tab offers only knobs
			// that pass isThemeMetricFamilyTarget and have bounds (J-R18, J-R20),
			// so every edit it offers is accepted here.
			const knobs = getRegisteredClassicyAppearancePackageOrDefault(
				appearance.packageId,
			)?.knobs;
			if (!isValidThemeMetricFamily(target, target.value, knobs)) {
				classicyLog(
					"warn",
					"ClassicyDesktopManager",
					`ClassicyDesktopChangeMetric rejected: "${target.family}.${target.key}" is not a knob of the active package ("${appearance.packageId}"), or the value is out of range`,
					{ value: target.value },
				);
				break;
			}
			let written = false;
			editActiveClassicyTheme(appearance, (theme) => {
				written = setThemeMetricFamily(theme, target, target.value, knobs);
				if (written)
					updateClassicyMeasurementPin(
						theme,
						target.family,
						target.key,
						appearance.packageId,
					);
			});
			if (!written) {
				// Only a family carried as something other than an object
				// (tampered or legacy state) gets here: it is left alone.
				classicyLog(
					"warn",
					"ClassicyDesktopManager",
					`ClassicyDesktopChangeMetric rejected: measurements.${target.family} is not an object`,
				);
			}
			break;
		}
		// One theme value by dotted path (`sound.pack`, `desktop.iconSize`):
		// the path is allowlisted and walked through own properties, and only
		// the written field (a scalar, or an object or tuple replaced whole) is
		// validated, against its own sub-schema. A refused write changes
		// nothing, so it never forks.
		case "ClassicyDesktopChangeAppearanceOption": {
			if (!hasAppearanceOptionChange(action)) break;
			// Ruling 10: a new sound pack must be shared (no `packageId`) or the
			// active package's, as the Sound tab offers them (re-picking the
			// current pack changes nothing either way).
			if (
				action.path === "sound.pack" &&
				typeof action.value === "string" &&
				action.value !== ds.System.Manager.Appearance.activeTheme.sound.pack
			) {
				const owner = getClassicySoundPack(action.value)?.packageId;
				const activeId =
					getRegisteredClassicyAppearancePackageOrDefault(
						ds.System.Manager.Appearance.packageId,
					)?.id ?? CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID;
				if (owner !== undefined && owner !== activeId) {
					classicyLog(
						"warn",
						"ClassicyDesktopManager",
						`ClassicyDesktopChangeAppearanceOption rejected: sound pack "${action.value}" belongs to package "${owner}", not the active package ("${activeId}")`,
					);
					break;
				}
			}
			editActiveClassicyTheme(ds.System.Manager.Appearance, (theme) => {
				const r = applyClassicyAppearanceOption(
					theme,
					action.path,
					action.value,
				);
				if (!r.ok)
					classicyLog(
						"warn",
						"ClassicyDesktopManager",
						`ClassicyDesktopChangeAppearanceOption rejected: ${r.reason}`,
						{ path: action.path },
					);
			});
			break;
		}
		case "ClassicyDesktopChangeBackground": {
			if (!hasBackgroundImage(action)) break;
			editActiveClassicyTheme(ds.System.Manager.Appearance, (theme) => {
				// A registered wallpaper is stored by filename, whichever form
				// the action names it in (getThemeVars resolves it at render):
				// bare for the theme's own package, `<package>|<file>` for
				// another's.
				theme.desktop.backgroundImage = portableClassicyWallpaper(
					action.backgroundImage,
					theme.package ?? CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
				);
				theme.desktop.backgroundSize = "auto";
			});
			break;
		}
		case "ClassicyDesktopChangeBackgroundPosition": {
			if (!hasBackgroundPosition(action)) break;
			editActiveClassicyTheme(ds.System.Manager.Appearance, (theme) => {
				theme.desktop.backgroundPosition = action.backgroundPosition;
			});
			break;
		}
		case "ClassicyDesktopChangeBackgroundRepeat": {
			if (!hasBackgroundRepeat(action)) break;
			editActiveClassicyTheme(ds.System.Manager.Appearance, (theme) => {
				theme.desktop.backgroundRepeat = action.backgroundRepeat;
			});
			break;
		}
		case "ClassicyDesktopChangeBackgroundSize": {
			if (!hasBackgroundSize(action)) break;
			editActiveClassicyTheme(ds.System.Manager.Appearance, (theme) => {
				theme.desktop.backgroundSize = action.backgroundSize;
			});
			break;
		}
		case "ClassicyDesktopChangeAlertSound": {
			if (!hasAlertSound(action)) break;
			ds.System.Manager.Appearance.alertSound = action.alertSound;
			break;
		}
		case "ClassicyDesktopChangeAlertVolume": {
			// A whole-number percentage, clamped like ClassicyVolumeSet.
			if (!hasAlertVolume(action)) break;
			ds.System.Manager.Appearance.alertVolume = Math.round(
				Math.min(100, Math.max(0, action.alertVolume)),
			);
			break;
		}
		case "ClassicyDesktopSetSmartScrolling": {
			if (!hasSmartScrolling(action)) break;
			ds.System.Manager.Appearance.smartScrolling = action.smartScrolling;
			ds.System.Manager.Appearance.scrollArrows = action.smartScrolling
				? "together"
				: "single";
			break;
		}
		case "ClassicyDesktopSetScrollArrows": {
			if (!hasScrollArrows(action)) break;
			ds.System.Manager.Appearance.scrollArrows = action.arrows;
			// A host that reads the boolean sees split arrows only for "single".
			ds.System.Manager.Appearance.smartScrolling = action.arrows !== "single";
			break;
		}
		case "ClassicyDesktopChangeFont": {
			// A package font (`family`): only one the active theme holds, checked
			// before the edit, so a refused change never forks a built-in theme.
			if (action.family !== undefined) {
				if (
					!hasFontFamilyFont(action) ||
					!hasActiveThemeFontFamily(ds, action.family)
				)
					break;
				const { family, font } = action;
				editActiveClassicyTheme(ds.System.Manager.Appearance, (theme) => {
					const families = theme.typography.families;
					if (families && Object.hasOwn(families, family))
						families[family] = { ...families[family], font };
				});
				break;
			}
			if (!hasFont(action)) break;
			editActiveClassicyTheme(ds.System.Manager.Appearance, (theme) => {
				switch (action.fontType) {
					case "body":
					case "ui":
					case "header":
					case "mono":
					case "digital":
					// The small UI text's family (optional; System 7's Geneva).
					case "uiSmall":
					// Apple Guide's body text family (optional; Platinum's
					// Classicy Schoolbook 12).
					case "appleGuideBody":
						theme.typography[action.fontType] = action.font;
						break;
				}
			});
			break;
		}
		// "Smooth all fonts on screen" and its size (Mac OS 8.5's Fonts tab),
		// checked before the edit so a refused change forks nothing.
		case "ClassicyDesktopChangeFontSmoothing": {
			if (!isClassicyFontSmoothingChange(action)) break;
			editActiveClassicyTheme(ds.System.Manager.Appearance, (theme) => {
				if (action.smoothFonts !== undefined)
					theme.typography.smoothFonts = action.smoothFonts;
				if (action.smoothFontsSize !== undefined)
					theme.typography.smoothFontsSize = action.smoothFontsSize;
			});
			break;
		}
		// The key and size are checked before the edit, so a refused change
		// never forks a built-in theme.
		case "ClassicyDesktopChangeFontSize": {
			if (action.family !== undefined) {
				if (
					!hasFontFamilySize(action) ||
					!hasActiveThemeFontFamily(ds, action.family)
				) {
					classicyLog(
						"warn",
						"ClassicyDesktopManager",
						`ClassicyDesktopChangeFontSize rejected: family must name a font of the active theme's typography.families and fontSize be a number from ${CLASSICY_THEME_FONT_SIZE_MIN} to ${CLASSICY_THEME_FONT_SIZE_MAX}`,
						{ family: action.family, fontSize: action.fontSize },
					);
					break;
				}
				const { family, fontSize } = action;
				editActiveClassicyTheme(ds.System.Manager.Appearance, (theme) => {
					const families = theme.typography.families;
					if (families && Object.hasOwn(families, family))
						families[family] = { ...families[family], size: fontSize };
				});
				break;
			}
			if (!hasFontSize(action)) {
				classicyLog(
					"warn",
					"ClassicyDesktopManager",
					`ClassicyDesktopChangeFontSize rejected: fontType must be one of ${CLASSICY_THEME_FONT_SIZE_KEYS.join(", ")} and fontSize a number from ${CLASSICY_THEME_FONT_SIZE_MIN} to ${CLASSICY_THEME_FONT_SIZE_MAX}`,
					{ fontType: action.fontType, fontSize: action.fontSize },
				);
				break;
			}
			const { fontType, fontSize } = action;
			editActiveClassicyTheme(ds.System.Manager.Appearance, (theme) => {
				theme.typography[fontType] = fontSize;
			});
			break;
		}
		case "ClassicyDesktopLoadThemes": {
			if (!hasAvailableThemes(action)) break;
			// Host themes are validated like imported ones (a backgroundImage
			// lands in a CSS url(), font sizes are bounded), and completed: a
			// theme written before the metric groups or Appearance Packages
			// existed gets them, so the next ChangeTheme never clones a
			// metric-less or package-less theme into activeTheme. An invalid
			// entry is dropped with a warning; a list with nothing valid left
			// is refused, so a bad batch never empties the theme list.
			const { themes, dropped } = readClassicyLoadedThemes(
				action.availableThemes,
			);
			for (const { index, id, issue } of dropped) {
				classicyLog(
					"warn",
					"ClassicyDesktopManager",
					`ClassicyDesktopLoadThemes dropped ${id === undefined ? `entry ${index}` : `theme "${id}" (entry ${index})`}: ${issue}`,
				);
			}
			if (themes.length === 0 && dropped.length > 0) {
				classicyLog(
					"warn",
					"ClassicyDesktopManager",
					"ClassicyDesktopLoadThemes rejected: no valid theme was given, so the theme list is unchanged",
				);
				break;
			}
			ds.System.Manager.Appearance.availableThemes = themes;
			break;
		}
		// The Navigation Services file dialogs' memory: a dialog's place, and
		// the Favorites and Recent menus (ClassicyFileDialogMemory.internal.ts
		// checks each payload).
		case "ClassicyDesktopFileDialogRemember":
		case "ClassicyDesktopFileDialogFavorites":
		case "ClassicyDesktopFileDialogRecent": {
			const next = nextClassicyFileDialogs(
				ds.System.Manager.Desktop.fileDialogs,
				action as unknown as Record<string, unknown>,
			);
			if (next) ds.System.Manager.Desktop.fileDialogs = next;
			break;
		}
		case "ClassicyDesktopSetShortcutOverride": {
			// Only a package that lets the user edit shortcuts writes one
			// (Windows 98), so another package's persisted bytes never change.
			if (
				!classicyEditableShortcuts(
					getClassicyAppearanceLayout(ds.System.Manager.Appearance.packageId),
				)
			)
				break;
			const { itemId } = action as { itemId?: unknown };
			// An app's own id for a global command is never stored: the
			// command is set once, under its global id (#402).
			if (
				!isClassicyShortcutOverrideId(itemId) ||
				isClassicyAppGlobalShortcutId(itemId)
			)
				break;
			const chord = classicyShortcutOverrideChord(
				(action as { shortcut?: unknown }).shortcut,
			);
			if (!chord) break;
			const desktop = ds.System.Manager.Desktop;
			// The item's own chord again is no override: the map keeps only
			// what differs, and loses the key when nothing does.
			const own = (action as { defaultShortcut?: unknown }).defaultShortcut;
			if (typeof own === "string" && canonicalChord(own) === chord) {
				if (desktop.shortcutOverrides) {
					delete desktop.shortcutOverrides[itemId];
					if (Object.keys(desktop.shortcutOverrides).length === 0)
						delete desktop.shortcutOverrides;
				}
				break;
			}
			desktop.shortcutOverrides ??= {};
			desktop.shortcutOverrides[itemId] = chord;
			break;
		}
		case "ClassicyDesktopResetShortcutOverrides": {
			if (
				!classicyEditableShortcuts(
					getClassicyAppearanceLayout(ds.System.Manager.Appearance.packageId),
				)
			)
				break;
			const desktop = ds.System.Manager.Desktop;
			if (!desktop.shortcutOverrides) break;
			const { itemIds } = action as { itemIds?: unknown };
			if (Array.isArray(itemIds)) {
				for (const id of itemIds) {
					if (
						isClassicyShortcutOverrideId(id) &&
						Object.hasOwn(desktop.shortcutOverrides, id)
					)
						delete desktop.shortcutOverrides[id];
				}
				if (Object.keys(desktop.shortcutOverrides).length > 0) break;
			}
			delete desktop.shortcutOverrides;
			break;
		}
		case "ClassicyDesktopSetBalloonHelp": {
			if (!hasDisableBalloonHelp(action)) break;
			ds.System.Manager.Desktop.disableBalloonHelp = action.disableBalloonHelp;
			break;
		}
		case "ClassicyDesktopSetAppMenuName": {
			if (!hasShowName(action)) break;
			ds.System.Manager.Desktop.appMenuShowsName = action.showName;
			break;
		}
		case "ClassicyDesktopTaskbarSetQuickLaunch": {
			if (!hasVisible(action)) break;
			ds.System.Manager.Desktop.taskbar ??= {};
			ds.System.Manager.Desktop.taskbar.quickLaunch = action.visible;
			break;
		}
		case "ClassicyDesktopTaskbarAddRunCommand": {
			// The Run dialog's history (plan 0020-w98 E2): written only when a
			// command runs, so a desktop that never ran one carries none.
			if (typeof action.command !== "string" || action.command.trim() === "")
				break;
			ds.System.Manager.Desktop.taskbar ??= {};
			ds.System.Manager.Desktop.taskbar.runHistory = classicyRunHistoryWith(
				ds.System.Manager.Desktop.taskbar.runHistory,
				action.command,
			);
			break;
		}
		case "ClassicyDesktopTaskbarSetShutDownChoice": {
			if (!isClassicyShutDownChoice(action.choice)) break;
			ds.System.Manager.Desktop.taskbar ??= {};
			ds.System.Manager.Desktop.taskbar.shutDownChoice = action.choice;
			break;
		}
		case "ClassicyDesktopTaskbarClearHistory": {
			// Taskbar Properties' Clear (plan 0020-w98 E4): the Run dialog's
			// history goes with Start ▸ Documents' (which is session state).
			if (ds.System.Manager.Desktop.taskbar?.runHistory !== undefined)
				delete ds.System.Manager.Desktop.taskbar.runHistory;
			break;
		}
		case "ClassicyDesktopTaskbarSetEdge": {
			// Docking (plan 0020-w98 E4): written when a drag of the taskbar
			// ends on another edge.
			if (!isClassicyTaskbarEdge(action.edge)) break;
			ds.System.Manager.Desktop.taskbar ??= {};
			ds.System.Manager.Desktop.taskbar.edge = action.edge;
			break;
		}
		case "ClassicyDesktopTaskbarSetSize": {
			// Sizing (the shell addendum's B5): written when a drag of the
			// taskbar's inner edge ends, for the edge it is docked to.
			if (!isClassicyTaskbarEdge(action.edge)) break;
			const size = action.size;
			if (typeof size !== "number" || !Number.isFinite(size) || size < 1) break;
			const horizontal = action.edge === "top" || action.edge === "bottom";
			ds.System.Manager.Desktop.taskbar ??= {};
			ds.System.Manager.Desktop.taskbar.size = {
				...ds.System.Manager.Desktop.taskbar.size,
				[action.edge]: horizontal ? Math.floor(size) : Math.round(size),
			};
			break;
		}
		case "ClassicyDesktopTaskbarSetOptions": {
			// Taskbar Properties' OK and Apply (plan 0020-w98 E4): each boolean
			// option given is written; anything else is ignored.
			const options = action.options;
			if (typeof options !== "object" || options === null) break;
			for (const key of CLASSICY_TASKBAR_OPTION_KEYS) {
				const value = (options as Record<string, unknown>)[key];
				if (typeof value !== "boolean") continue;
				ds.System.Manager.Desktop.taskbar ??= {};
				ds.System.Manager.Desktop.taskbar[key] = value;
			}
			break;
		}
		case "ClassicyDesktopControlStripSetVisible": {
			if (!hasVisible(action)) break;
			controlStripState(ds).visible = action.visible;
			break;
		}
		case "ClassicyDesktopControlStripSetCollapsed": {
			if (!hasCollapsed(action)) break;
			controlStripState(ds).collapsed = action.collapsed;
			break;
		}
		case "ClassicyDesktopControlStripSetWidth": {
			if (!hasStripWidth(action)) break;
			controlStripState(ds).width =
				action.width === null ? null : Math.round(action.width);
			break;
		}
		case "ClassicyDesktopControlStripSetPosition": {
			if (!hasStripPosition(action)) break;
			const strip = controlStripState(ds);
			strip.edge = action.edge;
			strip.bottom = Math.round(action.bottom);
			break;
		}
		case "ClassicyDesktopControlStripSetModuleHidden": {
			if (!hasModuleHidden(action)) break;
			const strip = controlStripState(ds);
			const others = strip.hiddenModules.filter((id) => id !== action.moduleId);
			strip.hiddenModules = action.hidden
				? [...others, action.moduleId]
				: others;
			break;
		}
		case "ClassicyDesktopControlStripSetModuleOrder": {
			if (!hasModuleOrder(action)) break;
			controlStripState(ds).moduleOrder = Array.from(
				new Set(action.moduleOrder),
			);
			break;
		}
		case "ClassicyDesktopSetDoubleClickTitleToCollapse": {
			if (!hasDoubleClickTitleToCollapse(action)) break;
			ds.System.Manager.Desktop.doubleClickTitleToCollapse =
				action.doubleClickTitleToCollapse;
			break;
		}
		case "ClassicyDesktopChangeUiScale": {
			if (!hasUiScale(action)) break;
			ds.System.Manager.Desktop.uiScale = action.uiScale;
			break;
		}
		case "ClassicyDesktopShowErrorDialog": {
			if (!hasErrorDialogMessage(action)) break;
			ds.System.Manager.Desktop.errorDialog = {
				title: typeof action.title === "string" ? action.title : undefined,
				message: action.message,
				...(action.finder === true ? { finder: true as const } : {}),
			};
			break;
		}
		case "ClassicyDesktopCloseErrorDialog": {
			ds.System.Manager.Desktop.errorDialog = null;
			break;
		}
		case "ClassicyDesktopShowSystemDialog": {
			// Unknown values close the dialog rather than open a blank one.
			// The Windows shell's dialogs open only under a layout with a
			// taskbar (their Start menu's); under any other they are unknown.
			const shell =
				isClassicyShellSystemDialog(action.dialog) &&
				getClassicyAppearanceLayout(ds.System.Manager.Appearance?.packageId)
					.taskbar !== undefined;
			ds.System.Manager.Desktop.systemDialog =
				action.dialog === "emptyTrash" ||
				action.dialog === "resetPram" ||
				action.dialog === "syncChoice" ||
				shell
					? (action.dialog as ClassicyDesktopSystemDialog)
					: null;
			break;
		}
		case "ClassicyDesktopFileSystemVersionBump": {
			ds.System.Manager.Desktop.fsVersion =
				(ds.System.Manager.Desktop.fsVersion ?? 0) + 1;
			break;
		}
		case "ClassicyDesktopDriveSetupInitialize":
		case "ClassicyDesktopDriveSetupSync":
		case "ClassicyDesktopDriveSetupBackup": {
			if (!hasDrive(action)) break;
			const action_ =
				action.type === "ClassicyDesktopDriveSetupInitialize"
					? "initialize"
					: action.type === "ClassicyDesktopDriveSetupSync"
						? "sync"
						: "backup";
			ds.System.Manager.Desktop.driveSetupRequest = {
				action: action_,
				drive: action.drive,
			};
			ds.System.Manager.Desktop.driveSetupRequestId =
				(ds.System.Manager.Desktop.driveSetupRequestId ?? 0) + 1;
			break;
		}
		case "ClassicyDesktopDriveSetupClearRequest": {
			ds.System.Manager.Desktop.driveSetupRequest = null;
			break;
		}
		case "ClassicyDesktopOpenUrl": {
			// No `url` key at all is ignored, as before hasUrl narrowed both
			// cases together. But `url` present as "" must not be silently
			// dropped the same way: hasUrl's `.length > 0` check makes it false
			// for "no url field" and "empty url" alike, so it can't tell them
			// apart on its own (its contract is unchanged; other call sites may
			// rely on that). Coercing to "" here and routing it through the
			// same isValidHttpUrl check as any other bad URL is deliberate:
			// isValidHttpUrl("") already returns false, so an empty string
			// falls into the existing "cannot be opened" error dialog below
			// instead of vanishing with no error and no action.
			//
			// Side effect, noted deliberately rather than left incidental: a
			// non-string `url` (e.g. `url: 123`) used to fail hasUrl and break
			// silently too, the same as "no url field". It now coerces to ""
			// the same as an empty string and surfaces the same error dialog —
			// an improvement, and in keeping with "present but useless" being
			// treated the same regardless of exactly how it's useless.
			if (!("url" in action)) break;
			const url = typeof action.url === "string" ? action.url : "";

			// Shortcut targets are untrusted data: they persist to localStorage
			// and, in consumers that sync the file system, to a remote store.
			if (!isValidHttpUrl(url)) {
				ds.System.Manager.Desktop.errorDialog = {
					message: "This shortcut points to an address that cannot be opened.",
					finder: true,
				};
				break;
			}

			const disposition = readShortcutDisposition(action.disposition);
			if (disposition === "classicy") {
				// Opening an in-desktop window is a pure store mutation, so it
				// needs no side-effect rail. Dispatching in-reducer follows the
				// pattern Finder uses to hand a file to its owning app: route
				// through the plugin registry (dispatchToPlugin) rather than
				// importing classicyWebViewerEventHandler directly, since
				// ClassicyAppManager already imports this module — a direct
				// import back would be circular. This relies on WebViewerContext
				// having self-registered via its own import elsewhere in the
				// module graph (WebViewer.tsx does this for the running app); a
				// deliberate eager import of WebViewerContext here, instead, was
				// tried and reproducibly throws "Cannot access
				// 'pluginEventHandlers' before initialization" under the full
				// suite, because it forces ClassicyAppManager's module body to
				// resume mid-evaluation, before its own `pluginEventHandlers`
				// const is initialized.
				ds = dispatchToPlugin(ds, "ClassicyAppWebViewer", {
					type: "ClassicyAppWebViewerOpenUrl",
					url,
					title: typeof action.title === "string" ? action.title : url,
				});
				break;
			}

			// window.open and location.assign are side effects and must not run
			// inside a reducer; the controller performs them.
			ds.System.Manager.Desktop.openUrlRequest = {
				url,
				disposition,
			};
			ds.System.Manager.Desktop.openUrlRequestId =
				(ds.System.Manager.Desktop.openUrlRequestId ?? 0) + 1;
			break;
		}
		case "ClassicyDesktopClearOpenUrlRequest": {
			ds.System.Manager.Desktop.openUrlRequest = null;
			break;
		}
		case "ClassicyDesktopEndSession": {
			// The Finder Special menu's Restart and Shut Down (Mac OS). Only
			// under a Mac package: a layout with a taskbar is Windows 98, which
			// shuts down and restarts from its Start menu, not Special. The
			// side effects (quit guards, the reload or the dark screen) run in
			// ClassicyShutdownController, not here.
			const end = action.end;
			if (end !== "restart" && end !== "shutDown") break;
			if (
				getClassicyAppearanceLayout(ds.System.Manager.Appearance?.packageId)
					.taskbar !== undefined
			)
				break;
			ds.System.Manager.Desktop.sessionEndRequest = end;
			ds.System.Manager.Desktop.sessionEndRequestId =
				(ds.System.Manager.Desktop.sessionEndRequestId ?? 0) + 1;
			break;
		}
		case "ClassicyDesktopClearSessionEndRequest": {
			ds.System.Manager.Desktop.sessionEndRequest = null;
			break;
		}
	}
	return ds;
};
