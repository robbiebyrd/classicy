import {
	hasApp,
	hasAppAndWindow,
	hasMenuBar,
	hasWindowDragging,
	hasWindowMove,
	hasWindowPosition,
	hasWindowResizing,
	hasWindowZoomed,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates";
import {
	focusApp,
	focusWindow,
	mayClassicyWindowReopen,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import type {
	ActionMessage,
	ClassicyStore,
	ClassicyStoreSystemAppWindow,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	countAppWindows,
	getAppWindow,
	listAppWindows,
	mostRecentAppWindow,
	removeAppWindow,
	setAppWindow,
	updateAppWindow,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { frontAppIdOf } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontAppId";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

const initialWindowState = {
	closed: false,
	collapsed: false,
	dragging: false,
	moving: false,
	resizing: false,
	sounding: false,
	zoomed: false,
};

export type ClassicyWindowAction =
	// Open the Window's Context Menu
	// The menus the bar shows, `app` the app they belong to (the front app
	// when it is not given).
	| {
			type: "ClassicyWindowMenu";
			menuBar: ClassicyMenuItem[];
			app?: { id: string };
	  }
	// Open a Window
	| {
			type: "ClassicyWindowOpen";
			app: { id: string };
			window: {
				id: string;
				minimumSize: [number, number];
				size: [number, number];
				/**
				 * Where a new window opens, taken as given ([0, 0] included).
				 * Omit it, or set `autoPosition`, to have the window cascaded.
				 */
				position?: [number, number];
				/**
				 * The window supplied no position: a new window is cascaded
				 * down and right of the app's others (30 + 10·n, n = the app's
				 * window count), whatever `position` holds.
				 */
				autoPosition?: boolean;
				menuBar?: ClassicyMenuItem[];
				windowType?: "document" | "utility";
				collapsable?: boolean;
				modal?: boolean;
			};
	  }
	// Focus a Window
	| {
			type: "ClassicyWindowFocus";
			app: { id: string };
			window: { id: string; menuBar: ClassicyMenuItem[] };
	  }
	// Close a Window
	| { type: "ClassicyWindowClose"; app: { id: string }; window: { id: string } }
	// Close a Window and destroy its entry
	| {
			type: "ClassicyWindowDestroy";
			app: { id: string };
			window: { id: string };
	  }
	// Collapse (or Minimize) a window
	| {
			type: "ClassicyWindowCollapse";
			app: { id: string };
			window: { id: string };
	  }
	// Expand (or Un-Minimize) a window
	| {
			type: "ClassicyWindowExpand";
			app: { id: string };
			window: { id: string };
	  }
	// Drag a window around
	| {
			type: "ClassicyWindowDrag";
			app: { id: string };
			window: { id: string };
			dragging: boolean;
	  }
	// Zoom a Window
	| {
			type: "ClassicyWindowZoom";
			app: { id: string };
			window: { id: string };
			zoomed: boolean;
	  }
	// Set a Window's Position
	| {
			type: "ClassicyWindowPosition";
			app: { id: string };
			window: { id: string };
			position: [number, number];
	  }
	// Resize a Window
	| {
			type: "ClassicyWindowResize";
			app: { id: string };
			window: { id: string };
			resizing: boolean;
			size: [number, number];
	  }
	// Move a Window
	| {
			type: "ClassicyWindowMove";
			app: { id: string };
			window: { id: string };
			position: [number, number];
			moving: boolean;
	  }
	// Refresh a window's stored menuBar record (does not require focus)
	| {
			type: "ClassicyWindowSetMenuBar";
			app: { id: string };
			windowId: string;
			menuBar: ClassicyMenuItem[];
	  };

export const classicyWindowEventHandler = (
	ds: ClassicyStore,
	action: ActionMessage,
) => {
	// The single write path for every per-window update below. A missing app
	// or window is a no-op.
	const updateWindow = (
		appId: string,
		windowId: string,
		update:
			| Partial<ClassicyStoreSystemAppWindow>
			| ((w: ClassicyStoreSystemAppWindow) => void),
	) => {
		updateAppWindow(
			ds.System.Manager.Applications.apps[appId],
			windowId,
			update,
		);
		return ds;
	};

	switch (action.type) {
		case "ClassicyWindowOpen": {
			if (!hasAppAndWindow(action)) break;
			const app = ds.System.Manager.Applications.apps[action.app.id];
			if (!app) break;
			const win = action.window as {
				id: string;
				position?: [number, number];
				autoPosition?: unknown;
				minimumSize: [number, number];
				size: [number, number];
				menuBar?: ClassicyMenuItem[];
				windowType?: "document" | "utility";
				collapsable?: unknown;
				modal?: unknown;
				fixedModal?: unknown;
			};
			// #278: persist the window's collapsable/modal props so Option-click
			// collapse-all can skip windows that opted out. Only real booleans
			// are written — a malformed payload leaves the record untouched.
			const flags: Partial<ClassicyStoreSystemAppWindow> = {};
			if (typeof win.collapsable === "boolean")
				flags.collapsable = win.collapsable;
			if (typeof win.modal === "boolean") flags.modal = win.modal;
			if (typeof win.fixedModal === "boolean")
				flags.fixedModal = win.fixedModal;
			// An app launched for a document opens only that document's
			// windows (and its dialogs and palettes): another of its windows
			// mounting with the launch (a main window, one the user closed
			// before the quit) registers closed, until the launch's end opens
			// it should nothing else have opened (story 0226-a6f).
			const mayOpen = mayClassicyWindowReopen(app, win.id, {
				modal: win.modal,
				windowType: win.windowType ?? getAppWindow(app, win.id)?.windowType,
			});
			if (!getAppWindow(app, win.id)) {
				// G18: only a window that supplied no position is cascaded, by the
				// number already registered. The signal is explicit: [0, 0] is a
				// real position (a top-left window under window placement, whose
				// menu-bar band is 0).
				let paddedPosition: [number, number];
				if (win.autoPosition === true || !Array.isArray(win.position)) {
					const offset = countAppWindows(app) * 10;
					paddedPosition = [30 + offset, 30 + offset];
				} else {
					paddedPosition = win.position;
				}
				setAppWindow(app, {
					...initialWindowState,
					id: win.id,
					minimumSize: win.minimumSize,
					size: win.size,
					position: paddedPosition,
					closed: !mayOpen,
					hidden: false,
					menuBar: win.menuBar,
					windowType: win.windowType,
					...flags,
				} as ClassicyStoreSystemAppWindow);
				// A genuinely new window opens focused (Mac behavior); re-registered
				// persisted windows must not steal focus.
				if (mayOpen) ds = focusWindow(ds, action.app.id, win.id);
			} else {
				const existing = getAppWindow(app, win.id);
				// A window closed earlier this session and now registering again
				// is being reopened (e.g. a dialog the app unmounts on Cancel and
				// mounts again later): bring it to the front like a new window.
				// Anything else is a persisted window re-registering after a
				// reload or remount, which must not steal focus.
				const reopening = !!existing?.closed && !!existing?.closedThisSession;
				// Read before the update below: the record is a live draft.
				const wasClosed = existing?.closed === true;
				if (wasClosed && !mayOpen) {
					ds = updateWindow(action.app.id, win.id, { ...flags });
					break;
				}
				// A persisted record may predate #278 (no flags) or the props may
				// have changed since; the mounting component's props win.
				ds = updateWindow(action.app.id, win.id, {
					closed: false,
					closedThisSession: false,
					...flags,
				});
				// A window reopening as it mounts in the front app, which has no
				// window in front (relaunched after a quit, a document's window
				// mounting again), takes focus: nothing is taken from another
				// window. A launch leaves that to its end, which fronts the window
				// the app last had in front (settleAppLaunch).
				const frontless =
					wasClosed &&
					app.focused === true &&
					app.launching !== true &&
					!listAppWindows(app).some(
						(w) => w.id !== win.id && w.focused && !w.closed,
					);
				if (reopening || frontless) {
					ds = focusWindow(ds, action.app.id, win.id);
				}
			}
			break;
		}
		case "ClassicyWindowFocus": {
			if (!hasAppAndWindow(action)) break;
			if (!ds.System.Manager.Applications.apps[action.app.id]) break;
			// Prefer fresh appMenu from component props (has closures) over stored menuBar
			const appObj = action.app as Record<string, unknown>;
			const winObj = action.window as Record<string, unknown>;
			const freshMenu =
				(Array.isArray(appObj.appMenu) ? appObj.appMenu : null) ||
				(Array.isArray(winObj.menuBar) ? winObj.menuBar : null);
			ds = focusWindow(
				ds,
				action.app.id,
				action.window.id,
				(freshMenu as ClassicyMenuItem[] | null) ?? undefined,
			);
			break;
		}
		case "ClassicyWindowClose": {
			if (!hasAppAndWindow(action)) break;
			ds = updateWindow(action.app.id, action.window.id, {
				closed: true,
				closedThisSession: true,
				focused: false,
			});
			// An extension that held focus through a window with menus and has
			// no open window with menus left hands focus on to the front application.
			if (
				ds.System.Manager.Applications.focusedAppId === action.app.id &&
				ds.System.Manager.Applications.apps[action.app.id]?.extension ===
					true &&
				!listAppWindows(
					ds.System.Manager.Applications.apps[action.app.id],
				).some((w) => !w.closed && (w.menuBar?.length ?? 0) > 0)
			) {
				const next = frontAppIdOf(ds.System.Manager.Applications);
				if (next && next !== action.app.id) focusApp(ds, next);
				break;
			}
			// Promote a sibling only when this app holds the bar — closing a
			// background app's window must not steal global focus. The front
			// application, not the raw focus flag, so a floating extension
			// window holding the flag changes nothing.
			if (frontAppIdOf(ds.System.Manager.Applications) !== action.app.id) {
				break;
			}
			const nextFocus = mostRecentAppWindow(
				listAppWindows(
					ds.System.Manager.Applications.apps[action.app.id],
				).filter(
					(w) =>
						!w.closed &&
						w.id !== action.window.id &&
						w.windowType !== "utility",
				),
			);
			if (nextFocus) {
				ds = focusWindow(ds, action.app.id, nextFocus.id);
			}
			break;
		}

		case "ClassicyWindowDestroy": {
			if (!hasAppAndWindow(action)) break;
			if (!ds.System.Manager.Applications.apps[action.app.id]) break;
			// Capture focus ownership BEFORE the record is filtered out — once
			// the window is gone there is no way to tell it held focus, and a
			// modal unmounting would leave focus dangling on a window that no
			// longer exists (#223).
			const destroyed = getAppWindow(
				ds.System.Manager.Applications.apps[action.app.id],
				action.window.id,
			);
			const heldFocus =
				destroyed?.focused === true &&
				ds.System.Manager.Applications.focusedAppId === action.app.id;
			removeAppWindow(
				ds.System.Manager.Applications.apps[action.app.id],
				action.window.id,
			);
			// Tidiness, not correctness: pickWindowToRestore already filters
			// lastAccessedWindowId against surviving windows, and the next focus
			// succession overwrites it anyway, so a stale pointer here is
			// harmless. Clear it so the field doesn't linger naming a window that
			// no longer exists, before focus succession runs below.
			if (
				ds.System.Manager.Applications.apps[action.app.id]
					.lastAccessedWindowId === action.window.id
			) {
				ds.System.Manager.Applications.apps[
					action.app.id
				].lastAccessedWindowId = undefined;
			}
			// Hand focus to a surviving sibling using the same succession rules
			// as ClassicyWindowClose (lastAccessed → highest zOrder → default,
			// skipping utility palettes). Removal happens first so the destroyed
			// window can never select itself.
			if (heldFocus) {
				// An extension hands focus back to the dialog still open under the
				// closed window (its most recent open modal), else to its own menu
				// window (it stays the front application), else to the front
				// application.
				const owner = ds.System.Manager.Applications.apps[action.app.id];
				const open = owner?.extension
					? listAppWindows(owner).filter((w) => !w.closed)
					: [];
				const successor =
					mostRecentAppWindow(open.filter((w) => w.modal)) ??
					mostRecentAppWindow(open.filter((w) => (w.menuBar?.length ?? 0) > 0));
				if (successor) {
					ds = focusWindow(ds, action.app.id, successor.id);
				} else {
					const target = owner?.extension
						? (frontAppIdOf(ds.System.Manager.Applications) ?? action.app.id)
						: action.app.id;
					focusApp(ds, target);
				}
			}
			break;
		}
		case "ClassicyWindowMenu": {
			if (hasMenuBar(action)) {
				ds.System.Manager.Desktop.appMenu = action.menuBar;
				ds.System.Manager.Desktop.appMenuAppId = hasApp(action)
					? action.app.id
					: frontAppIdOf(ds.System.Manager.Applications);
			}
			break;
		}
		case "ClassicyWindowSetMenuBar": {
			if (
				hasMenuBar(action) &&
				hasApp(action) &&
				typeof (action as { windowId?: unknown }).windowId === "string"
			) {
				const windowId = (action as { windowId?: unknown }).windowId as string;
				const menuBar = action.menuBar;
				updateWindow(action.app.id, windowId, (w) => {
					w.menuBar = menuBar;
				});
			}
			break;
		}

		case "ClassicyWindowResize": {
			if (!hasWindowResizing(action)) break;
			updateWindow(action.app.id, action.window.id, {
				resizing: action.resizing,
				size: action.size,
			});
			break;
		}
		case "ClassicyWindowDrag": {
			if (!hasWindowDragging(action)) break;
			updateWindow(action.app.id, action.window.id, {
				dragging: action.dragging,
			});
			break;
		}
		case "ClassicyWindowZoom": {
			if (!hasWindowZoomed(action)) break;
			updateWindow(action.app.id, action.window.id, { zoomed: action.zoomed });
			break;
		}
		case "ClassicyWindowCollapse": {
			if (!hasAppAndWindow(action)) break;
			updateWindow(action.app.id, action.window.id, { collapsed: true });
			break;
		}
		case "ClassicyWindowExpand": {
			if (!hasAppAndWindow(action)) break;
			updateWindow(action.app.id, action.window.id, { collapsed: false });
			break;
		}
		case "ClassicyWindowMove": {
			if (!hasWindowMove(action)) break;
			updateWindow(action.app.id, action.window.id, {
				position: action.position,
				moving: action.moving,
			});
			break;
		}
		case "ClassicyWindowPosition": {
			if (!hasWindowPosition(action)) break;
			updateWindow(action.app.id, action.window.id, {
				position: action.position,
			});
			break;
		}
	}
	return ds;
};
