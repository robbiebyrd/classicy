import type { ClassicyStoreSystemAppearanceManager } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons";
import { CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID } from "@/Appearance/ClassicyAppearanceDefaults";
import { resolveClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_THEME_FORMAT } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFormat.internal";
import {
	hasApp,
	hasAppAndFileType,
	hasAppAndFileTypes,
	hasAppAndPath,
	hasDesktopAppRef,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates";
import {
	type ClassicyActionTrust,
	checkClassicyActionTrust,
	classicyActionTrustOf,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust";
import {
	findClassicyAppEventHandler,
	getClassicyAppEventHandler,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppEventHandlers.internal";
import {
	classicyDocumentWindowId,
	closeApp,
	deFocusApps,
	focusApp,
	focusWindow,
	getDefaultAppForFileType,
	hideApp,
	hideOtherApps,
	loadApp,
	openApp,
	pickSuccessorApp,
	requestClassicyAppAttention,
	settleAppLaunch,
	showAllApps,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { focusClassicyReopenedWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyDocumentReopen";
import { migrateClassicyState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyStateMigrations";
import { classicyDateTimeManagerEventHandler } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeEventHandler";
import {
	CLASSICY_DEFAULT_DATE_FORMAT,
	CLASSICY_DEFAULT_TIME_FORMAT,
	type ClassicyDateFormat,
	type ClassicyTimeFormat,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateTimeFormats";
import type { ClassicyStoreSystemSoundManager } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext";
import {
	type ClassicyStoreSystemBootManager,
	classicyBootEventHandler,
} from "@/SystemFolder/SystemResources/Boot/ClassicyBootManager";
import { classicyDesktopIconEventHandler } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconContext";
import {
	classicyDrawnDesktopIconGrid,
	followClassicyDesktopIconGrid,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconGridFollow.internal";
import {
	type ClassicyStoreSystemDesktopManager,
	classicyDesktopEventHandler,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";
import { classicyWindowEventHandler } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopWindowManagerContext";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import {
	classicyRecentItemsEventHandler,
	defaultClassicyRecentItemsState,
	recordClassicyRecentDocument,
} from "@/SystemFolder/SystemResources/RecentItems/ClassicyRecentItems";
import type { DeepPartial } from "@/SystemFolder/SystemResources/Utils/deepMerge";
import { deepMergeReplacingArrays } from "@/SystemFolder/SystemResources/Utils/deepMerge";
import type { ClassicyWindowType } from "@/SystemFolder/SystemResources/Window/ClassicyWindowKind";

type JsonPrimitive = string | number | boolean | null;
type JsonObject = { [key: string]: JsonValue };
type JsonArray = Array<JsonValue>;
type JsonValue = JsonPrimitive | JsonObject | JsonArray;

export interface ClassicyStoreSystemAppManager
	extends ClassicyStoreSystemManager {
	apps: Record<string, ClassicyStoreSystemApp>;
	fileTypeHandlers: Record<ClassicyFileSystemEntryFileType, string>;
	focusedAppId?: string;
}

export interface ClassicyStoreSystemApp {
	id: string;
	name: string;
	icon: string;
	/** The app's windows keyed by window id. Read and write it through the
	 *  ClassicyAppWindows helpers (getAppWindow, listAppWindows, …). */
	windows: ClassicyStoreSystemAppWindows;
	open: boolean;
	data?: Record<string, unknown>;
	focused?: boolean;
	// Wall-clock (Date.now) of the app's most recent focus: the app-level
	// recency signal. Used to pick the successor that inherits the menu bar when
	// the front app quits, and the front app while an extension holds the focus
	// flag. (A window's `zOrder` is strictly increasing across apps too, but it
	// ranks windows, not apps.)
	lastFocusedAt?: number;
	lastAccessedWindowId?: string;
	noDesktopIcon?: boolean;
	extension?: boolean;
	/**
	 * Session state (stripped on save): `openApp` launched the app (it was
	 * not open) and its windows have not all mounted yet. `ClassicyApp`
	 * ends it (`ClassicyAppLaunchSettled`, `settleAppLaunch`), as a quit does.
	 */
	launching?: boolean;
	/**
	 * Session state (stripped on save): the launch was a document open
	 * (`openApp` with `document` or `windows`), so a window that mounts with
	 * the launch opens only when it shows the document
	 * (`mayClassicyWindowReopen`, read by `ClassicyWindowOpen`). A plain open,
	 * the launch's end or a quit ends it.
	 */
	launchedFor?: { documents: string[]; windows: string[] };
	/**
	 * Session state (stripped on save): how many times the running app was
	 * opened again with no window open (a plain `openApp` of an open app),
	 * as Finder 8 sends a running application the reopen application Apple
	 * event (TN1102). `ClassicyApp` calls its `onReopen` on each change, for
	 * the app to show a window as on launch. A quit clears it.
	 */
	reopened?: number;
	/**
	 * An extension kept out of the startup parade (`ClassicyApp`'s
	 * `bootIcon={false}`): code-derived, refreshed on every load.
	 */
	noBootParade?: boolean;
	/**
	 * Hidden by the Application menu's Hide commands (HIG7 p.127): the app
	 * stays open, its windows out of sight, until Show All or until it takes
	 * focus again (`focusApp` shows it). Never set on an extension.
	 */
	hidden?: boolean;
	/**
	 * Where the app's secondary windows were last left, for this session
	 * only (stripped in `sanitizeStateForPersistence`, kept when the app
	 * quits): its file dialog's last folder and its tab strips' last tabs,
	 * so each shows again as it was last accessed (WIG Ch.8 "Interaction
	 * with Other Windows", p.146; HIG7 p.146).
	 */
	session?: ClassicyStoreSystemAppSession;
	debug?: boolean;
	options?: Record<string, unknown>[];
	appMenu?: ClassicyMenuItem[];
	contextMenu?: ClassicyMenuItem[];
	handlesFileTypes?: ClassicyFileSystemEntryFileType[];
}

/** An app's session-only places (`ClassicyStoreSystemApp.session`). */
export interface ClassicyStoreSystemAppSession {
	/**
	 * The folder `ClassicyFileDialog` last showed for the app, Open and Save
	 * alike (`ClassicyAppRememberFileDialogFolder`): the volume's id and the
	 * folder names from its root.
	 */
	fileDialog?: { volumeId: string; path: string[] };
	/**
	 * The tab each of the app's remembering tab strips last showed, by the
	 * strip's key (`ClassicyAppRememberTab`, `useClassicySessionTab`).
	 */
	tabs?: Record<string, number>;
}

export interface ClassicyStoreSystemAppWindow {
	closed: boolean;
	id: string;
	appId?: string;
	title?: string;
	icon?: string;
	size: [number, number];
	position: [number, number];
	minimumSize: [number, number];
	focused?: boolean;
	default?: boolean;
	resizing?: boolean;
	zoomed?: boolean;
	/**
	 * The rect a maximized window returns to, written only by a window
	 * maximized under `layout.window.zoom: "maximize"` (the Windows shell,
	 * plan 0020-w98 §5: `ClassicyWindowZoom`'s `restore`) and deleted when the
	 * window un-zooms. Persisted, so Restore survives a reload; absent means
	 * none, so no other package's session ever writes it. Its reader uses it
	 * only when both pairs are finite numbers (`isClassicyWindowRestoreRect`).
	 */
	restoreRect?: ClassicyStoreSystemAppWindowRect;
	collapsed?: boolean;
	// Mirrors the window's `collapsable` prop (#278). Absent ⇒ collapsable;
	// only an explicit `false` opts the window out of Option-click
	// collapse-all / expand-all.
	collapsable?: boolean;
	dragging?: boolean;
	moving?: boolean;
	modal?: boolean;
	// Mirrors a modal window's kind: an alert or a dialog the user cannot
	// move (`type="error"` or `movable={false}`). Sent with
	// `ClassicyWindowOpen`, so the menu bars dim for the right kind from the
	// commit the modal opens in (`ClassicyModalMenus.ts`).
	fixedModal?: boolean;
	menuBar?: ClassicyMenuItem[];
	// The window's view state (`ClassicyWindowSetScroll`), written only under
	// a package's `layout.window.restoreViewState`: its scroll area's
	// `[scrollLeft, scrollTop]` and a document's caret offset, put back when
	// the window mounts again (`useClassicyWindowViewState`). Persisted.
	scroll?: [number, number];
	caret?: number;
	zOrder?: number;
	// Session-only: set when the window is closed during this page session, so
	// a later ClassicyWindowOpen for it counts as a reopen and brings it to the
	// front. Stripped before persistence, so a reload's re-registration of a
	// closed window never steals focus.
	closedThisSession?: boolean;
	/**
	 * Session-only: the window's app asks for the user's attention, so its
	 * taskbar button flashes (`ClassicyAppRequestAttention`, set only under
	 * the Windows shell, plan 0020-w98 E3). Cleared when the app is
	 * activated or the window closes; stripped before persistence.
	 */
	attention?: boolean;
	// Platinum window class (#205). Utility (tool-palette) windows are excluded
	// from automatic focus succession; absent ⇒ treated as "document". The
	// window writes the kind it is drawn as, so a pop-up window under a
	// package that draws none is recorded as "document".
	windowType?: ClassicyWindowType;
	options?: Record<string, JsonValue>[];
}

/**
 * A window's rect as the window applies it: its outer left/top (`position`)
 * and its content-box size (`size`), in px. A maximized window's
 * `restoreRect`.
 */
export interface ClassicyStoreSystemAppWindowRect {
	position: [number, number];
	size: [number, number];
}

/** An app's windows, keyed by window id (each entry's `id` equals its key). */
export type ClassicyStoreSystemAppWindows = Record<
	string,
	ClassicyStoreSystemAppWindow
>;

export interface ClassicyStore {
	System: ClassicyStoreSystem;
}

export type { DeepPartial } from "@/SystemFolder/SystemResources/Utils/deepMerge";

export interface ClassicyStoreSystem {
	Manager: {
		Desktop: ClassicyStoreSystemDesktopManager;
		Sound: ClassicyStoreSystemSoundManager;
		Applications: ClassicyStoreSystemAppManager;
		Appearance: ClassicyStoreSystemAppearanceManager;
		DateAndTime: ClassicyStoreSystemDateAndTimeManager;
		Boot: ClassicyStoreSystemBootManager;
		Keyboard: ClassicyStoreSystemKeyboardManager;
	};
}

export interface ClassicyStoreSystemKeyboardManager
	extends ClassicyStoreSystemManager {
	/** Canonical chords each app claims (auto-derived from its menu). Keyed by appId. */
	app: Record<string, string[]>;
	/** Always-active chords owned by the desktop's Apple/system/Help menus. */
	system: string[];
	/** Extension globals: canonical chord → dispatched action. Unique; first-wins. */
	global: Record<
		string,
		{
			appId: string;
			event: string;
			eventData?: Record<string, unknown>;
			/** The chord as the extension spelled it, for display. */
			shortcut?: string;
			/** What the chord does, for the Keyboard Shortcuts topic. */
			title?: string;
		}
	>;
}

export interface ClassicyStoreSystemDateAndTimeManager
	extends ClassicyStoreSystemManager {
	dateTime: string;
	timeZoneOffset: string;
	militaryTime: boolean;
	displaySeconds: boolean;
	displayPeriod: boolean;
	displayDay: boolean;
	displayLongDay: boolean;
	flashSeparators: boolean;
	show: boolean;
	paused: boolean;
	minDateTime: string | null;
	maxDateTime: string | null;
	boundaryLocked: boolean;
	/** When true, the Date & Time Manager's date/time editors are disabled
	 *  (timezone stays editable). Set by the host app, e.g. while a server
	 *  forces the clock. Not a write guard — DateTimeSet still applies. */
	dateTimeLocked: boolean;
	/** When true, ClassicyManagerDateTimeSync replaces only the time-of-day and
	 *  preserves the displayed calendar date. Set by the host app, e.g. for a
	 *  desktop pinned to a fictional date that still wants a real clock. */
	syncTimeOnly: boolean;
	/**
	 * The city chosen in Date & Time's Set Time Zone ("City, Country", one of
	 * `CLASSICY_TIME_ZONE_CITIES`), or null: "The time zone has not been
	 * specified." With a city, `timeZoneOffset` is its zone's (Mac OS 8.5).
	 */
	timeZoneCity?: string | null;
	/**
	 * Set Daylight-Saving Time Automatically (Mac OS 8.5; default true): with
	 * a city, its zone's rules set `timeZoneOffset` and
	 * `daylightSavingInEffect` as the clock runs.
	 */
	autoDaylightSaving?: boolean;
	/**
	 * Daylight-Saving Time is in effect: set by hand while automatic
	 * daylight-saving time is off (it moves the clock's zone an hour), read
	 * from the city's rules while it is on.
	 */
	daylightSavingInEffect?: boolean;
	/** Use a Network Time Server and its Server Options (Mac OS 8.5). */
	networkTime?: ClassicyNetworkTime;
	/** Date Formats (Mac OS 8.5): the short and long date. */
	dateFormat?: ClassicyDateFormat;
	/** Time Formats (Mac OS 8.5); the 24-hour clock is `militaryTime`. */
	timeFormat?: ClassicyTimeFormat;
	/**
	 * Saved state only, never the live store: a running clock saved under
	 * the `"offset"` clock persistence (`ClassicyClockPersistence`) is its
	 * lead over the host's clock in ms, in place of `dateTime`. The load
	 * turns it back into `dateTime` (the host's time now plus it) and drops
	 * it (`migrateClassicyState`).
	 */
	clockOffsetMs?: number;
}

/** Date & Time's network time server (Mac OS 8.5, the audit's D19). */
export interface ClassicyNetworkTime {
	/** Use a Network Time Server. */
	enabled: boolean;
	/** The Network Time Server pop-up's choice. */
	server: string;
	/** Update the time: automatically (when the clock differs), every N hours, or manually. */
	update: "automatic" | "every" | "manual";
	/** The N of "every N hours". */
	everyHours: number;
	/** When the clock was last synchronized (an ISO instant), or null. */
	lastSync: string | null;
}

/** The network time settings Date & Time starts with: off, Apple Americas. */
export const CLASSICY_DEFAULT_NETWORK_TIME: Readonly<ClassicyNetworkTime> =
	Object.freeze({
		enabled: false,
		server: "time.apple.com",
		update: "automatic",
		everyHours: 24,
		lastSync: null,
	});

// biome-ignore lint/complexity/noBannedTypes: Intentional empty base type extended by manager interfaces
export type ClassicyStoreSystemManager = {};

export {
	closeApp,
	deFocusApps,
	focusApp,
	focusWindow,
	getDefaultAppForFileType,
	hideApp,
	hideOtherApps,
	loadApp,
	openApp,
	showAllApps,
};

export type ActionMessage = Record<string, unknown> & {
	type: string;
};

/**
 * A plugin reducer. The kernel always passes `trust`, the trust it reduced
 * `action` under, normalized to `"trusted"` or `"untrusted"`
 * (`dispatchToPlugin` passes `"trusted"`). A handler that reduces a further
 * action on the action's behalf, from inside the reducer, MUST forward it
 * (`classicyDesktopStateEventReducer(ds, next, trust)`,
 * `routeClassicyAppOpenFile(…, trust)`), so the trust floor and the untrusted
 * allowlist apply to that action too. Forward the value received, or wrap it
 * in `classicyActionTrustOf` when the handler may be called directly without
 * one: the reducer's own `"trusted"` default would upgrade a missing trust.
 * A handler that never forwards may declare only `(ds, action)`.
 */
export type AppEventHandler = (
	ds: ClassicyStore,
	action: ActionMessage,
	trust: ClassicyActionTrust,
) => ClassicyStore;

/**
 * The registered plugin prefix the kernel routes `actionType` to — the first
 * registration it starts with, the same lookup `classicyDesktopStateEventReducer`
 * makes — or undefined when no plugin handler would receive it: none matches,
 * or a built-in route (`ClassicyWindow*`, `ClassicyDesktop*`, …), which the
 * kernel checks first, takes the type.
 */
export function findAppEventHandlerPrefix(
	actionType: string,
): string | undefined {
	if (findBuiltInRoute(actionType)) return undefined;
	return findClassicyAppEventHandler(actionType)?.prefix;
}

/**
 * Dispatch an action to the registered handler for the given prefix.
 * Used for cross-app orchestration without a direct import between apps.
 */
export function dispatchToPlugin(
	ds: ClassicyStore,
	prefix: string,
	action: ActionMessage,
): ClassicyStore {
	const plugin = getClassicyAppEventHandler(prefix);
	if (plugin) {
		return plugin.handler(ds, action, "trusted");
	}
	// Without this the caller's action vanishes silently — the symptom is "the
	// feature did nothing at all", with nothing to grep for. Almost always means
	// the owning app's context module was never pulled into the module graph.
	classicyLog("warn", "dispatchToPlugin", "No handler registered for prefix", {
		prefix,
		type: action.type,
	});
	return ds;
}

export const classicyAppEventHandler = (
	ds: ClassicyStore,
	action: ActionMessage,
) => {
	switch (action.type) {
		case "ClassicyAppOpen": {
			if (hasDesktopAppRef(action)) {
				openApp(ds, action.app.id, action.app.name, action.app.icon);
			}
			break;
		}
		case "ClassicyAppLoad": {
			if (hasDesktopAppRef(action)) {
				loadApp(
					ds,
					action.app.id,
					action.app.name,
					action.app.icon,
					Array.isArray(action.contextMenu)
						? (action.contextMenu as ClassicyMenuItem[])
						: undefined,
					action.extension === true,
					action.bootParade === false,
				);
			}
			break;
		}
		case "ClassicyAppClose": {
			const closingId = hasApp(action) ? action.app.id : undefined;
			if (closingId) {
				closeApp(ds, closingId);
			}

			// Hand the menu bar to the most recently focused OTHER app, so quitting
			// the front app immediately transfers control instead of leaving the
			// dead app's menu on screen. Finder is the floor: when no other real app
			// remains, fall back to it (the desktop menu bar with "Special"). If even
			// Finder is closed, no app owns the bar.
			const successorId = pickSuccessorApp(ds, closingId ?? "");
			const finderOpen =
				ds.System.Manager.Applications.apps["Finder.app"]?.open === true;

			if (successorId) {
				focusApp(ds, successorId);
			} else if (finderOpen) {
				focusApp(ds, "Finder.app");
			} else {
				deFocusApps(ds);
			}

			break;
		}
		// ClassicyApp: the windows that mount with a launch have registered.
		case "ClassicyAppLaunchSettled": {
			if (hasApp(action)) {
				settleAppLaunch(ds, action.app.id);
			}
			break;
		}
		case "ClassicyAppFocus": {
			if (hasApp(action)) {
				focusApp(ds, action.app.id);
			}
			break;
		}
		// The Application menu's Hide <app>, Hide Others and Show All.
		case "ClassicyAppHide": {
			if (hasApp(action)) {
				hideApp(ds, action.app.id);
			}
			break;
		}
		case "ClassicyAppHideOthers": {
			if (hasApp(action)) {
				hideOtherApps(ds, action.app.id);
			}
			break;
		}
		case "ClassicyAppShowAll": {
			showAllApps(ds);
			break;
		}
		// The Windows shell's attention signal (plan 0020-w98 E3): the app's
		// taskbar button flashes until the app is activated. A no-op under
		// every package without a taskbar.
		case "ClassicyAppRequestAttention": {
			if (hasApp(action)) {
				const windowId =
					typeof action.window === "object" &&
					action.window !== null &&
					typeof (action.window as { id?: unknown }).id === "string"
						? (action.window as { id: string }).id
						: undefined;
				requestClassicyAppAttention(ds, action.app.id, windowId);
			}
			break;
		}
		case "ClassicyAppActivate": {
			if (hasApp(action)) {
				focusApp(ds, action.app.id);
			}
			break;
		}
		case "ClassicyAppRegisterFileTypes": {
			if (hasAppAndFileTypes(action)) {
				const app = ds.System.Manager.Applications.apps[action.app.id];
				if (app) {
					const existing = app.handlesFileTypes ?? [];
					app.handlesFileTypes = Array.from(
						new Set([
							...existing,
							...(action.fileTypes as ClassicyFileSystemEntryFileType[]),
						]),
					);
				}
				for (const ft of action.fileTypes) {
					const current =
						ds.System.Manager.Applications.fileTypeHandlers[
							ft as ClassicyFileSystemEntryFileType
						];
					if (!current || current === "Finder.app") {
						ds.System.Manager.Applications.fileTypeHandlers[
							ft as ClassicyFileSystemEntryFileType
						] = action.app.id;
					}
				}
			}
			break;
		}
		case "ClassicyAppUnregisterFileTypes": {
			if (hasAppAndFileTypes(action)) {
				const app = ds.System.Manager.Applications.apps[action.app.id];
				if (app) {
					app.handlesFileTypes = (app.handlesFileTypes ?? []).filter(
						(t: ClassicyFileSystemEntryFileType) =>
							!(action.fileTypes as unknown[]).includes(t),
					);
					for (const ft of action.fileTypes) {
						const key = ft as ClassicyFileSystemEntryFileType;
						if (
							ds.System.Manager.Applications.fileTypeHandlers[key] ===
							action.app.id
						) {
							ds.System.Manager.Applications.fileTypeHandlers[key] =
								"Finder.app";
						}
					}
				}
			}
			break;
		}
		// Session places (never persisted): the file dialog's last folder and
		// a tab strip's last tab.
		case "ClassicyAppRememberFileDialogFolder": {
			const app = hasApp(action)
				? ds.System.Manager.Applications.apps[action.app.id]
				: undefined;
			const { volumeId, path } = action as {
				volumeId?: unknown;
				path?: unknown;
			};
			if (
				app &&
				typeof volumeId === "string" &&
				Array.isArray(path) &&
				path.every((name) => typeof name === "string")
			) {
				app.session = {
					...app.session,
					fileDialog: { volumeId, path: [...(path as string[])] },
				};
			}
			break;
		}
		case "ClassicyAppRememberTab": {
			const app = hasApp(action)
				? ds.System.Manager.Applications.apps[action.app.id]
				: undefined;
			const { tabs, index } = action as { tabs?: unknown; index?: unknown };
			if (
				app &&
				typeof tabs === "string" &&
				typeof index === "number" &&
				Number.isInteger(index) &&
				index >= 0
			) {
				app.session = {
					...app.session,
					tabs: { ...app.session?.tabs, [tabs]: index },
				};
			}
			break;
		}
		case "ClassicyAppSetDefaultFileTypeHandler": {
			if (hasAppAndFileType(action)) {
				ds.System.Manager.Applications.fileTypeHandlers[
					action.fileType as ClassicyFileSystemEntryFileType
				] = action.app.id;
			}
			break;
		}
		default: {
			if (action.type.endsWith("OpenFile") && hasAppAndPath(action)) {
				const app = ds.System.Manager.Applications.apps[action.app.id];
				if (app) {
					if (!app.data) app.data = {};
					const openFiles = app.data.openFiles;
					const alreadyQueued =
						Array.isArray(openFiles) && openFiles.includes(action.path);
					if (!Array.isArray(openFiles)) {
						app.data.openFiles = [action.path];
					} else if (!openFiles.includes(action.path)) {
						app.data.openFiles = [...openFiles, action.path];
					}
					// A document open: only the document's window
					// (`${id}_file_${path}`, the id ClassicyApp gives it) reopens,
					// and Recent Documents remembers the path when it names a file.
					// An app that draws its own windows for the queue under ids of
					// its own, and kept this path queued when its window closed
					// (it dispatches no CloseFile), has a window for it that the
					// kernel cannot name: every window it closed reopens, as a plain
					// open, so that one does (story 0226-a6f).
					const ownWindow =
						alreadyQueued &&
						app.open &&
						!getAppWindow(app, classicyDocumentWindowId(app.id, action.path));
					if (ownWindow) {
						openApp(ds, app.id, app.name, app.icon, { forOwnWindow: true });
						recordClassicyRecentDocument(ds, action.path);
					} else {
						openApp(ds, app.id, app.name, app.icon, { document: action.path });
					}
					// Under `document.reopenActivates`, an open document's own
					// window (ClassicyApp's file-window id) comes forward.
					focusClassicyReopenedWindow(
						ds,
						app.id,
						classicyDocumentWindowId(app.id, action.path),
						alreadyQueued,
					);
				}
			} else if (action.type.endsWith("CloseFile") && hasAppAndPath(action)) {
				const app = ds.System.Manager.Applications.apps[action.app.id];
				if (app?.data) {
					const openFiles = app.data.openFiles;
					if (Array.isArray(openFiles)) {
						app.data.openFiles = openFiles.filter(
							(p: unknown) => p !== action.path,
						);
					}
				}
			}
			break;
		}
	}

	return ds;
};

export const classicyShortcutEventHandler = (
	ds: ClassicyStore,
	action: ActionMessage,
): ClassicyStore => {
	const kb = ds.System.Manager.Keyboard;
	switch (action.type) {
		case "ClassicyShortcutRegister": {
			if (action.scope === "app" && typeof action.appId === "string") {
				kb.app[action.appId] = Array.isArray(action.chords)
					? [...new Set(action.chords as string[])]
					: [];
			} else if (action.scope === "system") {
				kb.system = Array.isArray(action.chords)
					? [...new Set(action.chords as string[])]
					: [];
			} else if (
				action.scope === "global" &&
				typeof action.chord === "string" &&
				action.chord !== "" &&
				typeof action.event === "string"
			) {
				if (kb.global[action.chord]) {
					classicyLog(
						"warn",
						"ClassicyShortcut",
						"global chord already registered; ignoring",
						{ chord: action.chord, by: action.appId },
					);
				} else {
					kb.global[action.chord] = {
						appId: String(action.appId ?? ""),
						event: action.event,
						eventData: action.eventData as Record<string, unknown> | undefined,
						...(typeof action.shortcut === "string"
							? { shortcut: action.shortcut }
							: {}),
						...(typeof action.title === "string"
							? { title: action.title }
							: {}),
					};
				}
			}
			break;
		}
		case "ClassicyShortcutUnregister": {
			if (action.scope === "app" && typeof action.appId === "string") {
				delete kb.app[action.appId];
			} else if (
				action.scope === "global" &&
				typeof action.chord === "string"
			) {
				const owner = kb.global[action.chord];
				if (owner && owner.appId === action.appId) {
					delete kb.global[action.chord];
				}
			}
			break;
		}
	}
	return ds;
};

/**
 * The kernel's built-in routes, by action-type prefix, in the order it checks
 * them (`ClassicyDesktopIcon` before `ClassicyDesktop`). They are consulted
 * before any plugin prefix.
 */
const BUILT_IN_ROUTES: ReadonlyArray<
	readonly [
		prefix: string,
		handler: (ds: ClassicyStore, action: ActionMessage) => ClassicyStore,
	]
> = [
	["ClassicyWindow", classicyWindowEventHandler],
	["ClassicyDesktopIcon", classicyDesktopIconEventHandler],
	["ClassicyDesktopRecentItems", classicyRecentItemsEventHandler],
	["ClassicyDesktop", classicyDesktopEventHandler],
	["ClassicyBootParadeIcon", classicyBootEventHandler],
	["ClassicyManagerDateTime", classicyDateTimeManagerEventHandler],
	["ClassicyShortcut", classicyShortcutEventHandler],
];

function findBuiltInRoute(actionType: string) {
	return BUILT_IN_ROUTES.find(([prefix]) => actionType.startsWith(prefix));
}

// The actions that can change the drawn package or the active theme, and
// so the desktop's icon grid.
const classicyAppearanceChangeAction = (type: string): boolean =>
	type.startsWith("ClassicyDesktopChange") ||
	type === "ClassicyDesktopImportTheme" ||
	type === "ClassicyDesktopLoadThemes";

export const classicyDesktopStateEventReducer = (
	ds: ClassicyStore,
	action: ActionMessage,
	trust: ClassicyActionTrust = "trusted",
) => {
	if ("debug" in action && process.env.NODE_ENV !== "production") {
		console.group("Desktop Event");
		console.log("Action: ", action);
		console.log("Start State: ", ds);
	}

	if ("type" in action) {
		// Kernel trust guard: an untrusted action (e.g. dispatched on behalf of
		// a HyperCard stack script) is rejected before ANY handler — built-in or
		// plugin — sees it, if its type falls under a guarded route. This must
		// run before the prefix routing below, since plugin handlers are also a
		// route into the reducer and are not otherwise distinguishable here.
		// One definite level for the check and for every handler: a value
		// other than "trusted" or "untrusted" reaches no handler as itself.
		const level = classicyActionTrustOf(trust);
		if (checkClassicyActionTrust(level, action.type)) {
			// The grid the icons are drawn in before an appearance change:
			// what they are carried from when the desktop records none.
			const gridBefore = classicyAppearanceChangeAction(action.type)
				? classicyDrawnDesktopIconGrid(ds.System.Manager.Appearance)
				: undefined;
			const builtIn = findBuiltInRoute(action.type);
			const plugin = builtIn
				? undefined
				: findClassicyAppEventHandler(action.type);
			if (builtIn) {
				ds = builtIn[1](ds, action);
			} else if (plugin) {
				ds = plugin.handler(ds, action, level);
			} else if (action.type.startsWith("ClassicyApp")) {
				ds = classicyAppEventHandler(ds, action);
			} else {
				classicyLog(
					"warn",
					"ClassicyDesktopStateEventReducer",
					"Unhandled action type",
					{ type: action.type },
				);
			}
			// A package, theme or measurement change may draw another icon
			// grid: the icons follow it in this same update.
			if (gridBefore) followClassicyDesktopIconGrid(ds, gridBefore);
		}
	}

	if ("debug" in action && process.env.NODE_ENV !== "production") {
		console.log("End State: ", ds);
		console.groupEnd();
	}

	return ds;
};

/**
 * Deep-merge `overrides` onto a structural clone of `base`.
 * Plain objects merge recursively; arrays and primitives from `overrides`
 * replace the base value wholesale; `undefined` override values are skipped;
 * `base` is never mutated. An app's `windows` record merges per window id.
 *
 * The result is passed through `migrateClassicyState`, so an override in an
 * older shape (e.g. a 0.x `windows` array, which replaces the base record
 * wholesale) comes out in the current shape.
 */
export function mergeClassicyState(
	base: ClassicyStore,
	overrides: DeepPartial<ClassicyStore>,
): ClassicyStore {
	return migrateClassicyState(deepMergeReplacingArrays(base, overrides));
}

export const DefaultAppManagerState: ClassicyStore = {
	System: {
		Manager: {
			DateAndTime: {
				show: true,
				dateTime: new Date().toISOString(),
				timeZoneOffset: (new Date().getTimezoneOffset() / -60).toString(),
				militaryTime: false,
				// Clock Options' defaults on Mac OS 8.1 and 8.5 (the audit's
				// D23): no seconds, AM/PM, no day of the week, no flashing.
				displaySeconds: false,
				displayPeriod: true,
				displayDay: false,
				displayLongDay: false,
				flashSeparators: false,
				paused: false,
				minDateTime: null,
				maxDateTime: null,
				boundaryLocked: false,
				dateTimeLocked: false,
				syncTimeOnly: false,
				timeZoneCity: null,
				autoDaylightSaving: true,
				daylightSavingInEffect: false,
				networkTime: { ...CLASSICY_DEFAULT_NETWORK_TIME },
				dateFormat: {
					...CLASSICY_DEFAULT_DATE_FORMAT,
					longOrder: [...CLASSICY_DEFAULT_DATE_FORMAT.longOrder],
					longSeparators: [...CLASSICY_DEFAULT_DATE_FORMAT.longSeparators],
				},
				timeFormat: { ...CLASSICY_DEFAULT_TIME_FORMAT },
			},
			Sound: {
				volume: 100,
				labels: {},
				disabled: [],
			},
			Desktop: {
				selectedIcons: [],
				icons: [],
				systemMenu: [
					{
						// Apple-menu "About This Computer" carries no keyboard equivalent
						// in the real Mac OS (HIGOS8 Ch.4); the earlier ⌃S was invented.
						id: "about",
						title: "About This Computer",
						event: "ClassicyAppFinderAboutThisComputerOpen",
						eventData: {},
					},
					{ id: "spacer" },
				],
				appMenu: [],
				selectBox: {
					size: [0, 0],
					start: [0, 0],
					active: false,
				},
				disableBalloonHelp: false,
				controlStrip: {
					visible: true,
					hiddenModules: [],
					moduleOrder: [],
				},
				doubleClickTitleToCollapse: true,
				uiScale: 1,
				errorDialog: null,
				fsVersion: 0,
				recentItems: defaultClassicyRecentItemsState(),
			},
			Applications: {
				focusedAppId: "Finder.app",
				apps: {
					"Finder.app": {
						id: "Finder.app",
						name: "Finder",
						// Platinum icons are registered by the ClassicyIcons import above
						icon: resolveClassicyAsset("icons", "system.macos") ?? "",
						windows: {},
						open: true,
						focused: true,
						noDesktopIcon: true,
						data: {},
						handlesFileTypes: Object.values(ClassicyFileSystemEntryFileType),
					},
				},
				fileTypeHandlers: Object.fromEntries(
					Object.values(ClassicyFileSystemEntryFileType).map((type) => [
						type,
						"Finder.app",
					]),
				) as Record<ClassicyFileSystemEntryFileType, string>,
			},
			Appearance: {
				packageId: CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
				// Built-ins come from the registered packages, which register
				// after this state is built: none are listed here (a list of the
				// core theme would shadow the default package's own "default"),
				// and ClassicyDesktop loads getAllThemes() when it mounts.
				availableThemes: [],
				// The core's own theme (no wallpaper, the core floor's
				// measurements), a built-in of the default package: that
				// package's registration replaces it with its own "default".
				activeTheme: CLASSICY_CORE_DEFAULT_THEME,
				customThemes: [],
				// The themes' format; a save made before formats has none.
				themeFormat: CLASSICY_THEME_FORMAT,
				// Alerts play at the full system volume until the user lowers it.
				alertVolume: 100,
				// Mac OS 8.0 shipped with Smart Scrolling on (arrows grouped at
				// the end of each bar).
				smartScrolling: true,
			},
			Boot: {
				paradeIcons: [],
			},
			Keyboard: {
				app: {},
				system: [],
				global: {},
			},
		},
	},
};
