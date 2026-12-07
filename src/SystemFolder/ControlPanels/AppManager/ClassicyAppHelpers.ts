import { getClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import type {
	ClassicyStore,
	ClassicyStoreSystemApp,
	ClassicyStoreSystemAppWindow,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { runClassicyAppQuitHandler } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppQuitHandlers.internal";
import {
	getAppWindow,
	listAppWindows,
	mostRecentAppWindow,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	frontAppIdOf,
	isFloatingExtensionWindow,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontAppId";
import { isClassicyAppMounted } from "@/SystemFolder/SystemResources/App/ClassicyMountedApps";
import type { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import {
	recordClassicyRecentApp,
	recordClassicyRecentDocument,
} from "@/SystemFolder/SystemResources/RecentItems/ClassicyRecentItems";
import { isClassicyWindowMounted } from "@/SystemFolder/SystemResources/Window/ClassicyMountedWindows.internal";

// An app id is library input (a host's `ClassicyApp` id, a stack's
// `ClassicyAppOpen`). Indexed plainly, `apps["__proto__"]` is
// `Object.prototype`, and assigned, it rewrites the record's prototype, so
// that id is never an app.
const RESERVED_APP_ID = "__proto__";

/** The app record with `appId`, or `undefined` when there is none of its own. */
const ownApp = (ds: ClassicyStore, appId: string) => {
	const apps = ds.System.Manager.Applications.apps;
	return Object.hasOwn(apps, appId) ? apps[appId] : undefined;
};

/** Whether `appId` may become a record key; logs a refusal. */
const isAssignableAppId = (appId: string) => {
	if (appId !== RESERVED_APP_ID) return true;
	classicyLog("warn", "ClassicyAppHelpers", "Ignoring reserved app id", {
		appId,
	});
	return false;
};

export function getDefaultAppForFileType(
	ds: ClassicyStore,
	fileType: ClassicyFileSystemEntryFileType,
): string | undefined {
	return ds.System.Manager.Applications.fileTypeHandlers[fileType];
}

export function deFocusApps(ds: ClassicyStore) {
	for (const app of Object.values(ds.System.Manager.Applications.apps)) {
		app.focused = false;
		for (const w of listAppWindows(app)) {
			// A floating extension window (Apple Guide's) stays active beside
			// the front application's window.
			if (!isFloatingExtensionWindow(app, w.menuBar, w.modal))
				w.focused = false;
		}
	}
	ds.System.Manager.Applications.focusedAppId = undefined;
	return ds;
}

/**
 * Marks `appId` the focused app: every other app and window unfocused, the
 * app focused, stamped and recorded as `focusedAppId`, and shown when it was
 * hidden (an app that takes focus is shown, HIG7 p.127). Every path that
 * gives an app the menu bar goes through here, so an app that is not open
 * (not running: its windows are not drawn) never takes the focus, and the
 * focus stays where it was.
 */
export function markAppFocused(ds: ClassicyStore, appId: string) {
	const app = ownApp(ds, appId);
	if (!app?.open) return;
	deFocusApps(ds);
	app.focused = true;
	app.lastFocusedAt = Date.now();
	if (app.hidden) app.hidden = false;
	// The app is activated, so its task button stops asking for attention
	// (`ClassicyAppRequestAttention`; WIG Ch.10 "Message Notification",
	// p.212: "until the user activates the window"). Set only under the
	// Windows shell, so under every other package there is nothing to clear.
	for (const w of listAppWindows(app)) if (w.attention) delete w.attention;
	ds.System.Manager.Applications.focusedAppId = appId;
}

/**
 * Whether windows minimize under the package `ds` is drawn with
 * (`layout.window.collapse: "minimize"`, the Windows shell, plan 0020-w98 §5
 * "Minimize"), read store-free for the stored package id, as every reducer
 * reads the layout.
 * Under every other package (`"shade"`, the default) a collapse is
 * WindowShade and nothing below that keys on it runs.
 */
export const classicyWindowsMinimize = (ds: ClassicyStore): boolean =>
	getClassicyAppearanceLayout(ds.System.Manager.Appearance?.packageId).window
		.collapse === "minimize";

/**
 * Whether the package `ds` is drawn with is the Windows 95/98 shell (its
 * layout declares `taskbar`, plan 0020-w98 §2), read store-free for the
 * stored package id, as `classicyWindowsMinimize` reads its flag. Under every
 * other package the desktop has no taskbar and nothing keyed on it runs.
 */
export const classicyHasTaskbar = (ds: ClassicyStore): boolean =>
	getClassicyAppearanceLayout(ds.System.Manager.Appearance?.packageId)
		.taskbar !== undefined;

type ClassicyWindowKind = Pick<
	ClassicyStoreSystemAppWindow,
	"modal" | "windowType"
>;

/**
 * A primary window: neither a modal dialog nor a palette (`windowType:
 * "utility"`). Under `window.collapse: "minimize"` only a primary window has
 * a taskbar button ("secondary windows do not appear on the taskbar", WIG
 * Ch.8, p.145), so only it can be minimized: a modal's or palette's stored
 * `collapsed` is ignored there, drawn expanded, and kept for a package that
 * shades it.
 */
export const isClassicyPrimaryWindow = (w: ClassicyWindowKind): boolean =>
	w.modal !== true && w.windowType !== "utility";

/**
 * Whether `w` is minimized under `window.collapse: "minimize"`: a collapsed
 * primary window. The same record is shaded under `"shade"`.
 */
export const isClassicyWindowMinimized = (
	w: ClassicyWindowKind & Pick<ClassicyStoreSystemAppWindow, "collapsed">,
): boolean => w.collapsed === true && isClassicyPrimaryWindow(w);

/**
 * Whether `app`'s palettes are hidden with it under `window.collapse:
 * "minimize"`: it has at least one open primary window, and every one is
 * minimized. Windows hides a minimized window's owned pop-ups (WIG Ch.8,
 * p.145; Wine `NC_HandleSysCommand`); Classicy's palettes belong to an app,
 * not a window, so they go when the app's last shown window does. An app
 * with palettes only keeps them.
 */
export function classicyAppPalettesHidden(
	app: ClassicyStoreSystemApp | undefined,
): boolean {
	const primary = listAppWindows(app).filter(
		(w) => !w.closed && isClassicyPrimaryWindow(w),
	);
	return primary.length > 0 && primary.every((w) => w.collapsed === true);
}

/**
 * Whether `w`, a window of `app`, is on screen under `window.collapse:
 * "minimize"`: open, not minimized, and, for a palette, not hidden with its
 * app (`classicyAppPalettesHidden`). A modal is on screen while it is open.
 */
export function isClassicyWindowShown(
	app: ClassicyStoreSystemApp | undefined,
	w: ClassicyStoreSystemAppWindow,
): boolean {
	if (w.closed) return false;
	if (w.windowType === "utility" && w.modal !== true)
		return !classicyAppPalettesHidden(app);
	return !isClassicyWindowMinimized(w);
}

// The primary windows of `app` that may take focus when another leaves the
// screen: open and not minimized, `exceptId` aside.
const shownPrimaryWindows = (
	app: ClassicyStoreSystemApp | undefined,
	exceptId?: string,
) =>
	listAppWindows(app).filter(
		(w) =>
			!w.closed &&
			w.id !== exceptId &&
			isClassicyPrimaryWindow(w) &&
			w.collapsed !== true,
	);

/**
 * Where focus goes, under `window.collapse: "minimize"`, when the focused
 * app `appId`'s window `windowId` leaves the screen (minimized, closed or
 * destroyed; plan 0020-w98 §5 "Minimize"). Windows activates "the next
 * top-level window in the Z order" (`ShowWindow`'s `SW_MINIMIZE`; Wine
 * `activate_other_window`), never a minimized one:
 *
 * 1. the app's own front primary window: open, not minimized, the highest
 *    `zOrder`, `windowId` aside. Classicy draws the focused app's windows
 *    above every other app's (`classicyWindowActiveApp`), so that window is
 *    the next one down;
 * 2. else the front such window of any other open app that is not hidden,
 *    Finder and extensions included (an Apple Guide window has a taskbar
 *    button, so it is a primary window here). `zOrder` is a focus
 *    timestamp (`focusWindow` stamps `max(Date.now(), top + 1)`), so it
 *    orders windows across apps too;
 * 3. else the desktop: Finder focused with no window focused (with no
 *    Finder record, no app at all), so the desktop's menus are the bar's.
 *
 * It never picks a minimized window, so passing focus on never restores
 * one, and never leaves an app focused with no window to show its menus.
 */
export function classicyVisibleSuccession(
	ds: ClassicyStore,
	appId: string,
	windowId: string,
): ClassicyStore {
	const own = mostRecentAppWindow(
		shownPrimaryWindows(ownApp(ds, appId), windowId),
	);
	if (own) return focusWindow(ds, appId, own.id);
	let next: { appId: string; window: ClassicyStoreSystemAppWindow } | undefined;
	for (const [id, app] of Object.entries(ds.System.Manager.Applications.apps)) {
		if (id === appId || !app.open || app.hidden === true) continue;
		const front = mostRecentAppWindow(shownPrimaryWindows(app));
		if (front && (!next || (front.zOrder ?? 0) > (next.window.zOrder ?? 0)))
			next = { appId: id, window: front };
	}
	if (next) return focusWindow(ds, next.appId, next.window.id);
	if (ownApp(ds, "Finder.app")) markAppFocused(ds, "Finder.app");
	else deFocusApps(ds);
	return ds;
}

/**
 * The window whose taskbar button stands for `app` when it asks for the
 * user's attention (`ClassicyAppRequestAttention`): `windowId` when it names
 * one of the app's open primary windows, else the app's front open primary
 * window (the highest `zOrder`), a minimized one included, since its button
 * is still on the taskbar. A modal or palette has no button, so it never is
 * one; `undefined` when the app has no open primary window.
 */
export function classicyAttentionWindow(
	app: ClassicyStoreSystemApp | undefined,
	windowId?: string,
): ClassicyStoreSystemAppWindow | undefined {
	const primary = listAppWindows(app).filter(
		(w) => !w.closed && isClassicyPrimaryWindow(w),
	);
	if (windowId !== undefined) {
		const named = primary.find((w) => w.id === windowId);
		if (named) return named;
	}
	return mostRecentAppWindow(primary);
}

/**
 * Flags `appId`'s window for attention (plan 0020-w98 E3, the shell addendum's
 * B17; WIG Ch.10 "Message Notification", p.212, Figure 10.3: "flash the
 * application's taskbar button ... until the user activates the window"),
 * as Windows' `FlashWindowEx` with `FLASHW_TRAY` does: sets the session-only
 * `attention` on `classicyAttentionWindow(app, windowId)`, whose taskbar
 * button then flashes. Only under the Windows shell (`classicyHasTaskbar`),
 * only for an open app that is not the focused one (an active app's button
 * is already pressed in), and only when the app has a window with a button.
 * Returns whether it set the flag. The flag is cleared when the app is
 * activated (`markAppFocused`) and when the window closes, and never
 * persisted (`sanitizeStateForPersistence`).
 */
export function requestClassicyAppAttention(
	ds: ClassicyStore,
	appId: string,
	windowId?: string,
): boolean {
	if (!classicyHasTaskbar(ds)) return false;
	const app = ownApp(ds, appId);
	if (!app?.open) return false;
	if (ds.System.Manager.Applications.focusedAppId === appId) return false;
	const win = classicyAttentionWindow(app, windowId);
	if (!win) return false;
	win.attention = true;
	return true;
}

export function focusWindow(
	ds: ClassicyStore,
	appId: string,
	windowId: string,
	menuBar?: ClassicyMenuItem[],
) {
	const app = ownApp(ds, appId);
	// An app that is not open is not running, so it has no window to bring
	// forward: a focus request for one of its windows (a dialog asked for
	// before the app was launched) changes nothing. Launched, the window
	// mounts and takes the focus as any new window does.
	if (!app?.open) return ds;
	const win0 = getAppWindow(app, windowId);
	// A floating extension window (no menus of its own: Apple Guide's) comes
	// to the top and is active, but leaves the front application, its menus,
	// chords and windows alone.
	// Decided without needing the record: a topic's first open focuses its
	// window before the window has registered.
	const floating = isFloatingExtensionWindow(
		app,
		menuBar ?? win0?.menuBar,
		win0?.modal,
	);
	if (!floating) markAppFocused(ds, appId);
	const win = getAppWindow(app, windowId);
	if (win) {
		// Under `window.collapse: "minimize"`, activating a minimized window
		// restores it: its taskbar button, ALT+TAB, or its app activated
		// (WIG Ch.6 "Restoring Windows", p.85). A modal's or palette's stored
		// collapse is not a minimize, so it is kept; under every other
		// package focus never touches `collapsed`.
		if (isClassicyWindowMinimized(win) && classicyWindowsMinimize(ds))
			win.collapsed = false;
		win.focused = true;
		// Strictly above every window, not just Date.now(): two focuses in the
		// same millisecond would otherwise tie, and succession would break the
		// tie by record order rather than recency. Across apps too, since the
		// floating windows of several extensions stack by recency together.
		const topZOrder = Math.max(
			0,
			...Object.values(ds.System.Manager.Applications.apps).flatMap((a) =>
				listAppWindows(a).map((w) => w.zOrder ?? 0),
			),
		);
		win.zOrder = Math.max(Date.now(), topZOrder + 1);
		app.lastAccessedWindowId = windowId;
		const menu = menuBar ?? win.menuBar;
		if (menu && !floating) {
			const desktop = ds.System.Manager.Desktop;
			if (win.modal === true && menu.length === 0) {
				// A modal with no menus of its own leaves the front
				// application's menus in the bar, which dims them (Mac OS keeps
				// every title, dimmed, under a modal: HIGOS7 1995 pp. 54,
				// 191-192): the menus already there when they are the front
				// app's (its own dialog, or an extension's over it), else that
				// app's most recent window's that has any, else none (its
				// `windowlessMenu`, or the desktop's for the Finder, follows).
				// Never another app's: an app launched straight into an alert
				// would otherwise show, and then leave live, the menus of the
				// app in front before it.
				const front = frontAppIdOf(ds.System.Manager.Applications);
				if (desktop.appMenuAppId !== front) {
					const frontApp = front ? ownApp(ds, front) : undefined;
					desktop.appMenu =
						(frontApp &&
							mostRecentAppWindow(
								listAppWindows(frontApp).filter(
									(w) => !w.closed && !w.modal && (w.menuBar?.length ?? 0) > 0,
								),
							)?.menuBar) ||
						[];
					desktop.appMenuAppId = front;
				}
			} else {
				desktop.appMenu = menu;
				desktop.appMenuAppId = appId;
			}
		}
	}
	return ds;
}

/**
 * Which window an app re-focuses when it is activated. In priority order:
 *
 * 1. the last-accessed window (`lastAccessedWindowId`), if still a candidate;
 * 2. the most recently focused candidate (highest `zOrder`);
 * 3. the app's `default` window;
 * 4. the most recently registered candidate.
 *
 * Steps 1-3 are decided by window data alone. Only the ties inside step 2
 * (equal zOrder) and step 4 fall back to the windows record's insertion order
 * (`listAppWindows`), and step 4 is reachable only from hand-built state:
 * opening a window focuses it, which stamps a zOrder. Insertion order is
 * registration order except for integer-like ids ("2"), which JavaScript
 * always enumerates first.
 */
export function pickWindowToRestore(app: ClassicyStoreSystemApp) {
	// Utility (tool-palette) windows float and never become the active document
	// window, so they are never a succession target. When only utility windows
	// remain, candidates is empty and focusApp keeps the app focused with no
	// focused window.
	const candidates = listAppWindows(app).filter(
		(w) => !w.closed && w.windowType !== "utility",
	);
	if (candidates.length === 0) return undefined;
	const lastAccessed = candidates.find(
		(w) => w.id === app.lastAccessedWindowId,
	);
	if (lastAccessed) return lastAccessed;
	const withZOrder = candidates.filter((w) => w.zOrder !== undefined);
	if (withZOrder.length > 0) {
		return mostRecentAppWindow(withZOrder);
	}
	return candidates.find((w) => w.default) ?? candidates.at(-1);
}

/**
 * Whether `w` is focused and on screen, so activating its app leaves it
 * focused: open and not minimized. A shaded window (WindowShade, the Mac
 * packages' collapse) and a collapsed palette or modal, which the Windows
 * shell draws expanded, are still on screen and keep the focus.
 */
const holdsFocus = (
	ds: ClassicyStore,
	w: ClassicyStoreSystemAppWindow,
): boolean =>
	w.focused === true &&
	!w.closed &&
	!(classicyWindowsMinimize(ds) && isClassicyWindowMinimized(w));

export function focusApp(ds: ClassicyStore, appId: string) {
	const app = ownApp(ds, appId);
	// A closed app can never take focus: in-window controls that quit their
	// own app bubble a ClassicyAppActivate after the ClassicyAppClose, and
	// honoring it would leave a closed app owning the menu bar.
	if (!app?.open) return;
	// Already in front with one of its windows focused: that window keeps
	// the focus. A click in a tool palette (HyperCard's Info palette) focuses
	// the palette, then bubbles to the app's container as a
	// `ClassicyAppActivate`; restoring here would hand the focus to the
	// document window behind (`pickWindowToRestore` passes over utility
	// windows), and the palette would give up the keyboard (#385). A
	// minimized window is restored as before.
	if (
		app.focused &&
		ds.System.Manager.Applications.focusedAppId === appId &&
		!app.hidden &&
		listAppWindows(app).some((w) => holdsFocus(ds, w))
	)
		return;
	const restore = pickWindowToRestore(app);
	if (restore) {
		focusWindow(ds, appId, restore.id);
	} else if (app.extension === true) {
		// An extension with no document window to restore never takes the focus
		// on its own: marked focused, it would unfocus the front application's
		// window while `frontAppIdOf` still names that application, so the bar
		// would show one app and the keyboard reach none. Its most recent open
		// window (a utility window, which `pickWindowToRestore` passes over: the
		// Application Switcher's palette, an Apple Guide topic's windoid) comes
		// forward through `focusWindow`, which floats a menuless one over the
		// front application, as a click in it does (the container's
		// `ClassicyAppActivate`); with no open window (the click on a topic's
		// close box that closed the last one) nothing changes.
		const latest = mostRecentAppWindow(
			listAppWindows(app).filter((w) => !w.closed),
		);
		if (latest) focusWindow(ds, appId, latest.id);
	} else {
		markAppFocused(ds, appId);
	}
}

/**
 * Pick the app that should inherit the menu bar when `closingAppId` quits.
 *
 * Returns the most-recently-focused OPEN, non-extension app, excluding Finder
 * (the floor, never a peer in the rotation) and the app being closed. Returns
 * undefined when only Finder remains — the caller falls back to Finder + the
 * desktop menu bar. Recency comes from `lastFocusedAt`; apps that have never
 * been focused (no timestamp) sort oldest.
 */
export function pickSuccessorApp(
	ds: ClassicyStore,
	closingAppId: string,
): string | undefined {
	const candidates = Object.values(ds.System.Manager.Applications.apps).filter(
		(app) =>
			app.open &&
			app.extension !== true &&
			app.id !== "Finder.app" &&
			app.id !== closingAppId,
	);
	if (candidates.length === 0) return undefined;
	const best = candidates.reduce((a, b) =>
		(b.lastFocusedAt ?? 0) > (a.lastFocusedAt ?? 0) ? b : a,
	);
	return best.id;
}

/** The open apps the Application menu lists: every one but extensions. */
const applicationMenuApps = (ds: ClassicyStore) =>
	Object.values(ds.System.Manager.Applications.apps).filter(
		(app) => app.open && app.extension !== true,
	);

/**
 * The open, shown app other than `appId` that takes the menu bar when
 * `appId` is hidden: the most recently focused one, Finder only when no
 * other is shown. `undefined` when every other app is hidden or none is
 * open, so `appId` stays shown (the Application menu dims Hide then).
 */
export function pickShownSuccessorApp(
	ds: ClassicyStore,
	appId: string,
): string | undefined {
	const shown = applicationMenuApps(ds).filter(
		(app) => app.id !== appId && app.hidden !== true,
	);
	const peers = shown.filter((app) => app.id !== "Finder.app");
	if (peers.length > 0)
		return peers.reduce((a, b) =>
			(b.lastFocusedAt ?? 0) > (a.lastFocusedAt ?? 0) ? b : a,
		).id;
	return shown[0]?.id;
}

/**
 * Hides `appId` (the Application menu's Hide <app>): its windows go out of
 * sight while it stays open, and, when it held the menu bar, the next shown
 * app takes it (`pickShownSuccessorApp`). Nothing happens to an extension, a
 * closed app, or the last shown app.
 */
export function hideApp(ds: ClassicyStore, appId: string) {
	// Finder is the desktop and is never hidden (#366): hiding it would take
	// its windows and the desktop out of sight and could hand the menu bar to
	// nothing. This guards every path into hiding — the Application menu's
	// "Hide Finder", the switcher palette's Option-click, and any direct call.
	if (appId === "Finder.app") return;
	const app = ownApp(ds, appId);
	if (!app?.open || app.extension === true || app.hidden === true) return;
	const successor = pickShownSuccessorApp(ds, appId);
	if (!successor) return;
	// The front application holds the bar even when an extension's window has
	// the focus flag, so hiding it hands the bar on either way.
	const holdsBar =
		app.focused || frontAppIdOf(ds.System.Manager.Applications) === appId;
	app.hidden = true;
	if (holdsBar) focusApp(ds, successor);
}

/**
 * Hides every open app but `appId` (Hide Others), which takes the menu bar
 * when it did not hold it.
 */
export function hideOtherApps(ds: ClassicyStore, appId: string) {
	const app = ownApp(ds, appId);
	if (!app?.open || app.extension === true) return;
	if (!app.focused) focusApp(ds, appId);
	// The Finder is the desktop and is never hidden (#366), so Hide Others
	// skips it the way hideApp does, rather than setting its flag directly.
	for (const other of applicationMenuApps(ds))
		if (other.id !== appId && other.id !== "Finder.app") other.hidden = true;
}

/** Shows every hidden app (Show All); the menu bar stays where it is. */
export function showAllApps(ds: ClassicyStore) {
	for (const app of Object.values(ds.System.Manager.Applications.apps))
		if (app.hidden) app.hidden = false;
}

/**
 * How `openApp` opens an app: plainly (a launch: the Apple menu, a desktop
 * icon) or for a document (`document` or `windows` given).
 */
export interface ClassicyOpenAppOptions {
	/**
	 * The file-system path of the document the app is opened for. It is
	 * remembered under Recent Documents when it names a file
	 * (`recordClassicyRecentDocument`), and the open is a document open. The
	 * document's window is the one with the id `${appId}_file_${document}`,
	 * the id `ClassicyApp` gives the windows it draws for `data.openFiles`.
	 */
	document?: string;
	/**
	 * The ids of the windows that show the document (an app that draws its
	 * own: the viewers, Web Viewer, HyperCard). Given, or with `document`,
	 * the open is a document open.
	 */
	windows?: readonly string[];
	/**
	 * A plain open made for a document whose window the kernel cannot name
	 * (the generic OpenFile queue's app that draws its own windows under
	 * ids of its own): it reopens like a plain open but is never a reopen,
	 * so `onReopen` never runs for a document open. Ignored for a document
	 * open (`document` or `windows`).
	 */
	forOwnWindow?: boolean;
}

/** The id `ClassicyApp` gives the window it draws for `path` in `data.openFiles`. */
export const classicyDocumentWindowId = (appId: string, path: string): string =>
	`${appId}_file_${path}`;

/** Does `windowId` show one of a document open's documents or windows? */
const showsClassicyDocument = (
	appId: string,
	windowId: string,
	open: { documents: readonly string[]; windows: readonly string[] },
): boolean =>
	open.windows.includes(windowId) ||
	open.documents.some(
		(document) => windowId === classicyDocumentWindowId(appId, document),
	);

/**
 * Open `appId` (creating its record when nothing loaded it and the id is
 * assignable) and bring it forward.
 *
 * - A **plain** open of an app that is running with a window open only
 *   brings it forward (`focusApp`), its windows as they were and a closed
 *   one left closed, as Mac OS 8.1's Process Manager activates a running
 *   application. Otherwise it reopens every window the app closed that is
 *   mounted; one that is not mounted (the app was quit, or the document it
 *   showed closed) reopens itself if and when it mounts
 *   (`ClassicyWindowOpen`), so no window record is left open with nothing
 *   on screen.
 * - A **document** open (`options.document` or `options.windows`) reopens
 *   only the document's windows (`${appId}_file_${document}`, or the ids
 *   named) and brings them to the front; every other window the app closed
 *   stays closed; a document window already open comes to the front too.
 *   When it launches the app (the app was not open, its
 *   `ClassicyApp` mounted), the windows that mount with the launch are held
 *   to the same rule (`launchedFor`, read by `mayClassicyWindowReopen`;
 *   modal and utility windows are never held), so after a quit, or on a
 *   first launch, a document open shows only that document, as while the
 *   app runs. `ClassicyApp` ends the launch once its windows have mounted
 *   (`ClassicyAppLaunchSettled`, `settleAppLaunch`, which opens the held
 *   windows after all when none of the app's windows opened); a plain open
 *   or a quit ends it too.
 *
 * - A plain open of an app that is **already running**, its launch over,
 *   with no window open (after the reopening above) counts a reopen
 *   (`reopened`), Finder 8's reopen application Apple event (Apple
 *   Technote TN1102, "Mac OS 8",
 *   https://developer.apple.com/library/archive/technotes/tn/tn1102.html):
 *   `ClassicyApp`'s `onReopen` shows a window, as on launch (SimpleText
 *   opens an untitled one). A document's open never counts, the
 *   `forOwnWindow` plain open included.
 *
 * Every open of an app that is there is remembered under Recent
 * Applications, and a document's path under Recent Documents.
 */
export function openApp(
	ds: ClassicyStore,
	appId: string,
	appName: string,
	appIcon: string,
	options: ClassicyOpenAppOptions = {},
) {
	const forDocument =
		options.document !== undefined || options.windows !== undefined;
	const open = {
		documents: options.document !== undefined ? [options.document] : [],
		windows: [...(options.windows ?? [])],
	};
	const findApp = ownApp(ds, appId);
	if (findApp) {
		const wasOpen = findApp.open;
		// A launch is tracked only for an app whose ClassicyApp is mounted:
		// that is what ends it (ClassicyAppLaunchSettled).
		const launching = !wasOpen && isClassicyAppMounted(appId);
		findApp.open = true;
		if (launching) findApp.launching = true;
		if (!forDocument) {
			delete findApp.launchedFor;
		} else if (launching) {
			findApp.launchedFor = open;
		} else if (findApp.launchedFor) {
			// A second document before the launch settled.
			findApp.launchedFor = {
				documents: [...findApp.launchedFor.documents, ...open.documents],
				windows: [...findApp.launchedFor.windows, ...open.windows],
			};
		}
		// Opened plainly while it runs with a window open (the Apple menu, its
		// icon): it comes forward with its windows as they were, a closed one
		// left closed, as Mac OS 8.1's Process Manager activates a running
		// application (Find File's closed Find window stays closed behind
		// Items Found; finding 17). With no window open it reopens them, below.
		const activateOnly =
			wasOpen && !forDocument && listAppWindows(findApp).some((w) => !w.closed);
		let documentWindow: string | undefined;
		for (const w of activateOnly ? [] : listAppWindows(findApp)) {
			// Not on screen: it reopens itself when it mounts, if it ever does.
			if (!isClassicyWindowMounted(appId, w.id)) continue;
			if (forDocument && !showsClassicyDocument(appId, w.id, open)) continue;
			if (w.closed) {
				w.closed = false;
				w.closedThisSession = false;
			}
			// A document's window, reopened or open already.
			if (forDocument) documentWindow = w.id;
		}
		focusApp(ds, appId);
		// The document's window comes to the front, over every other window
		// of the app, whether it was closed or open behind another of the
		// app's windows (its ClassicyWindowOpen, when it mounts again, finds
		// it open already and leaves the focus where it is).
		if (forDocument && documentWindow !== undefined)
			focusWindow(ds, appId, documentWindow);
		// Opened again while it runs with no window open: Finder 8's reopen
		// application Apple event (Apple Technote TN1102, "Mac OS 8",
		// https://developer.apple.com/library/archive/technotes/tn/tn1102.html:
		// "If no windows are open in the
		// application, the action taken should be similar to what happens
		// when the open application ('oapp') Apple event is received after
		// the application is launched"). The app shows a window, as on
		// launch, through ClassicyApp's onReopen; one with a window open,
		// even a palette or dialog, needs nothing more.
		// Not while the app is still launching (its windows have not mounted
		// yet; the launch shows them), nor for a document's open.
		if (
			wasOpen &&
			findApp.launching !== true &&
			!forDocument &&
			options.forOwnWindow !== true &&
			!listAppWindows(findApp).some((w) => !w.closed)
		)
			findApp.reopened = (findApp.reopened ?? 0) + 1;
	} else if (isAssignableAppId(appId)) {
		ds.System.Manager.Applications.apps[appId] = {
			id: appId,
			name: appName,
			icon: appIcon,
			windows: {},
			open: true,
			data: {},
			...(isClassicyAppMounted(appId)
				? { launching: true, ...(forDocument ? { launchedFor: open } : {}) }
				: {}),
		};
	}
	// A launch (only of an app that is really there: recordClassicyRecentApp),
	// then the document it opened, the newer of the two.
	recordClassicyRecentApp(ds, appId);
	if (options.document !== undefined)
		recordClassicyRecentDocument(ds, options.document);
}

/**
 * End `appId`'s launch (`ClassicyAppLaunchSettled`, which `ClassicyApp`
 * dispatches once the windows that mount with the launch have registered):
 * the document launch's rule for windows (`launchedFor`) ends, and, the app
 * being in front with no window focused, the window it last had in front
 * takes focus, as when a relaunch reopened every window at once.
 */
export function settleAppLaunch(ds: ClassicyStore, appId: string) {
	const app = ownApp(ds, appId);
	if (!app) return;
	const launching = app.launching === true;
	const forDocument = app.launchedFor !== undefined;
	delete app.launching;
	delete app.launchedFor;
	if (!launching || !app.open) return;
	// A document launch that opened no window of the app (its document shows
	// in a window of the app's own, not one the launch could name): fail
	// open, reopening every mounted window as a plain launch does, so the
	// app is never left in front with nothing on screen but a palette.
	// Its dialogs and palettes are not held (mayClassicyWindowReopen), so
	// they do not count: the app opened a window only if one of the windows
	// the hold applies to did.
	if (
		forDocument &&
		!listAppWindows(app).some(
			(w) => !w.closed && w.modal !== true && w.windowType !== "utility",
		)
	) {
		for (const w of listAppWindows(app)) {
			if (!w.closed || !isClassicyWindowMounted(appId, w.id)) continue;
			w.closed = false;
			w.closedThisSession = false;
		}
	}
	if (!app.focused) return;
	if (listAppWindows(app).some((w) => holdsFocus(ds, w))) return;
	const restore = pickWindowToRestore(app);
	if (restore) focusWindow(ds, appId, restore.id);
}

/**
 * Whether a window that mounts while its app is being launched for a
 * document (`launchedFor`) may open: when it shows the document, and always
 * for a modal window (a dialog the document's opening asks, such as a
 * HyperCard stack's `answer`) and a utility window (a palette, such as
 * HyperCard's Tools and Info), which accompany documents rather than
 * compete with them. Any other window waits for the launch's end, which
 * opens it after all when no window of the app opened (`settleAppLaunch`).
 */
export function mayClassicyWindowReopen(
	app: ClassicyStoreSystemApp,
	windowId: string,
	window: { modal?: unknown; windowType?: unknown } = {},
): boolean {
	const launch = app.launchedFor;
	if (!launch) return true;
	if (window.modal === true || window.windowType === "utility") return true;
	return showsClassicyDocument(app.id, windowId, launch);
}

export function loadApp(
	ds: ClassicyStore,
	appId: string,
	appName: string,
	appIcon: string,
	contextMenu?: ClassicyMenuItem[],
	extension?: boolean,
	noBootParade?: boolean,
) {
	const findApp = ownApp(ds, appId);
	// An extension out of the startup parade (`ClassicyApp`'s
	// `bootIcon={false}`), set or cleared from code on every load.
	const paradeFlag = extension && noBootParade ? { noBootParade: true } : {};
	if (!findApp) {
		if (!isAssignableAppId(appId)) return;
		ds.System.Manager.Applications.apps[appId] = {
			id: appId,
			name: appName,
			icon: appIcon,
			windows: {},
			// Extensions run in the background from the moment they load; their
			// windows can only render while the app is open. They never take
			// focus on load.
			open: extension === true,
			data: {},
			contextMenu,
			...(extension ? { extension: true, focused: false } : {}),
			...paradeFlag,
		};
	} else {
		// Code-derived, like desktop-icon re-adds: the record is the app's own
		// identity, and a package's display override is never written here.
		findApp.name = appName;
		findApp.icon = appIcon;
		// Always refresh: menu onClickFunc handlers do not survive localStorage
		// persistence, so a re-mounting app must overwrite the persisted value.
		findApp.contextMenu = contextMenu;
		if (extension) {
			// A persisted extension entry may have open: false (or a stale
			// focused flag) from an old session; extensions always run in the
			// background once mounted.
			findApp.extension = true;
			findApp.open = true;
			findApp.focused = false;
			if (noBootParade) findApp.noBootParade = true;
			else delete findApp.noBootParade;
		} else if (findApp.extension) {
			// The app was an extension in a previous session but mounts as a
			// regular app now — clear the stale flag so it isn't hidden from
			// the App Switcher or listed under System Folder/Extensions.
			delete findApp.extension;
			delete findApp.noBootParade;
		}
	}
}

/**
 * Quit `appId`: it closes, and so do its windows and the documents it had
 * open (the kernel's `data.openFiles` queue empties, and an app's own quit
 * handler closes the rest: Web Viewer's pages, HyperCard's stacks), as
 * quitting a Mac application closed its documents. So a later launch,
 * plain or by a document, never brings back a document the app had open
 * before it quit.
 */
export function closeApp(ds: ClassicyStore, appId: string) {
	const findApp = ownApp(ds, appId);
	if (findApp) {
		findApp.open = false;
		findApp.focused = false;
		delete findApp.hidden;
		delete findApp.launching;
		delete findApp.launchedFor;
		delete findApp.reopened;
		for (const w of listAppWindows(findApp)) {
			w.closed = true;
		}
		if (Array.isArray(findApp.data?.openFiles)) findApp.data.openFiles = [];
		// Documents kept elsewhere (Web Viewer's pages, HyperCard's stacks).
		runClassicyAppQuitHandler(findApp);
	}
}
