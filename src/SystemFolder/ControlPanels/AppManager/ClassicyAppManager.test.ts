import { describe, expect, it, vi } from "vitest";
import { getClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import type { ClassicyTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import type {
	ClassicyStore,
	ClassicyStoreSystemAppWindow,
	DeepPartial,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	classicyAppEventHandler,
	classicyDesktopStateEventReducer,
	closeApp,
	DefaultAppManagerState,
	deFocusApps,
	focusApp,
	focusWindow,
	loadApp,
	mergeClassicyState,
	openApp,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { registerApp } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import {
	countAppWindows,
	getAppWindow,
	listAppWindows,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import platinumJson from "../../../../packages/appearance/platinum/src/platinum.json";
// Side-effect imports: register app plugins so ClassicyAppFinder* and
// ClassicyAppMoviePlayer* events are handled by classicyDesktopStateEventReducer.
import "@/SystemFolder/Finder/FinderContext";
import "@/SystemFolder/QuickTime/MoviePlayer/MoviePlayerContext";
import { windowsRecord } from "@/__tests__/windowsRecord";
import { APPLE_GUIDE_APP_ID } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideContext";
import { APPLICATION_SWITCHER_APP_ID } from "@/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcherContext";
import { SCREEN_SAVER_APP_ID } from "@/SystemFolder/Extensions/ScreenSaver/ClassicyScreenSaverContext";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { markClassicyWindowMounted } from "@/SystemFolder/SystemResources/Window/ClassicyMountedWindows.internal";

function makeStore(
	overrides: Partial<{
		minDateTime: string | null;
		maxDateTime: string | null;
		boundaryLocked: boolean;
		paused: boolean;
		dateTime: string;
	}> = {},
): ClassicyStore {
	return {
		System: {
			Manager: {
				DateAndTime: {
					show: true,
					dateTime: new Date().toISOString(),
					timeZoneOffset: "0",
					militaryTime: false,
					displaySeconds: true,
					displayPeriod: true,
					displayDay: true,
					displayLongDay: false,
					flashSeparators: false,
					paused: false,
					minDateTime: null,
					maxDateTime: null,
					boundaryLocked: false,
					dateTimeLocked: false,
					syncTimeOnly: false,
					...overrides,
				},
				Sound: { volume: 100, labels: {}, disabled: [] },
				Desktop: {
					selectedIcons: [],
					icons: [],
					systemMenu: [],
					appMenu: [],
					selectBox: { size: [0, 0], start: [0, 0], active: false },
					disableBalloonHelp: false,
				},
				Applications: {
					focusedAppId: "Finder.app",
					apps: {
						"Finder.app": {
							id: "Finder.app",
							name: "Finder",
							icon: "",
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
					packageId: "platinum",
					availableThemes: [],
					activeTheme: {} as ClassicyTheme,
				},
				Boot: { paradeIcons: [] },
				Keyboard: { app: {}, system: [], global: {} },
			},
		},
	};
}

// Re-review M-R1 of story 0231-8c6: `focusApp` (reached by a container
// click's ClassicyAppActivate, ClassicyAppFocus, ClassicyAppOpen and window
// succession) never marks an extension focused when it has no document
// window to restore; it raises its most recent open window through
// focusWindow (floating when menuless), or does nothing. The front
// application here is Calculator, its window focused.
describe("focusApp — every kind of extension", () => {
	const win = (
		id: string,
		extra: Partial<ClassicyStoreSystemAppWindow> = {},
	): ClassicyStoreSystemAppWindow => ({
		id,
		closed: false,
		focused: false,
		size: [200, 100],
		position: [0, 0],
		minimumSize: [0, 0],
		zOrder: 10,
		...extra,
	});
	const MENUS = [{ id: "file", title: "File" }];
	const withFront = (
		extensionId: string,
		windows: ClassicyStoreSystemAppWindow[],
	) => {
		const ds = makeStore();
		const apps = ds.System.Manager.Applications.apps;
		apps["Finder.app"].focused = false;
		apps["Calculator.app"] = {
			id: "Calculator.app",
			name: "Calculator",
			icon: "",
			open: true,
			focused: true,
			lastFocusedAt: 50,
			data: {},
			windows: windowsRecord(win("calc", { focused: true, zOrder: 100 })),
		};
		apps[extensionId] = {
			id: extensionId,
			name: extensionId.replace(".app", ""),
			icon: "",
			open: true,
			focused: false,
			extension: true,
			data: {},
			windows: windowsRecord(...windows),
		};
		ds.System.Manager.Applications.focusedAppId = "Calculator.app";
		return ds;
	};
	const ACTIVATIONS = ["ClassicyAppActivate", "ClassicyAppFocus"] as const;
	// ClassicyAppOpen needs the app's name and icon (`hasDesktopAppRef`).
	const run = (ds: ClassicyStore, type: string, id: string) =>
		classicyDesktopStateEventReducer(ds, {
			type,
			app: { id, name: id.replace(".app", ""), icon: "" },
		});
	const expectCalculatorKeepsTheFocus = (ds: ClassicyStore, id: string) => {
		const apps = ds.System.Manager.Applications.apps;
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Calculator.app");
		expect(apps["Calculator.app"].focused).toBe(true);
		expect(getAppWindow(apps["Calculator.app"], "calc")?.focused).toBe(true);
		expect(apps[id].focused).toBeFalsy();
	};

	for (const type of [...ACTIVATIONS, "ClassicyAppOpen"]) {
		it(`${type}: an extension with no window (the Screen Saver) changes nothing`, () => {
			const ds = withFront(SCREEN_SAVER_APP_ID, []);
			run(ds, type, SCREEN_SAVER_APP_ID);
			expectCalculatorKeepsTheFocus(ds, SCREEN_SAVER_APP_ID);
		});
	}

	for (const type of ACTIVATIONS) {
		it(`${type}: an extension whose only window is closed changes nothing`, () => {
			const ds = withFront("Ext.app", [win("doc", { closed: true })]);
			run(ds, type, "Ext.app");
			expectCalculatorKeepsTheFocus(ds, "Ext.app");
			expect(
				getAppWindow(ds.System.Manager.Applications.apps["Ext.app"], "doc")
					?.focused,
			).toBe(false);
		});

		it(`${type}: an extension with only a menuless utility window (the Application Switcher's palette) raises it, floating`, () => {
			const ds = withFront(APPLICATION_SWITCHER_APP_ID, [
				win("applications", { windowType: "utility" }),
			]);
			run(ds, type, APPLICATION_SWITCHER_APP_ID);
			expectCalculatorKeepsTheFocus(ds, APPLICATION_SWITCHER_APP_ID);
			const palette = getAppWindow(
				ds.System.Manager.Applications.apps[APPLICATION_SWITCHER_APP_ID],
				"applications",
			);
			expect(palette?.focused).toBe(true);
			expect(palette?.zOrder).toBeGreaterThan(100);
		});

		it(`${type}: an extension whose utility window publishes menus becomes the front application with it`, () => {
			const ds = withFront("Tools.app", [
				win("palette", { windowType: "utility", menuBar: MENUS }),
			]);
			run(ds, type, "Tools.app");
			const apps = ds.System.Manager.Applications.apps;
			expect(ds.System.Manager.Applications.focusedAppId).toBe("Tools.app");
			expect(getAppWindow(apps["Tools.app"], "palette")?.focused).toBe(true);
			expect(getAppWindow(apps["Calculator.app"], "calc")?.focused).toBe(false);
			expect(ds.System.Manager.Desktop.appMenu).toEqual(MENUS);
		});

		it(`${type}: Apple Guide's menuless document window floats over the front application`, () => {
			const ds = withFront(APPLE_GUIDE_APP_ID, [
				win("apple_guide_about-balloon-help"),
			]);
			run(ds, type, APPLE_GUIDE_APP_ID);
			expectCalculatorKeepsTheFocus(ds, APPLE_GUIDE_APP_ID);
			expect(
				getAppWindow(
					ds.System.Manager.Applications.apps[APPLE_GUIDE_APP_ID],
					"apple_guide_about-balloon-help",
				)?.focused,
			).toBe(true);
		});

		it(`${type}: an extension's document window that publishes menus takes the front`, () => {
			const ds = withFront("Viewer.app", [win("doc", { menuBar: MENUS })]);
			run(ds, type, "Viewer.app");
			expect(ds.System.Manager.Applications.focusedAppId).toBe("Viewer.app");
			expect(
				getAppWindow(ds.System.Manager.Applications.apps["Viewer.app"], "doc")
					?.focused,
			).toBe(true);
		});

		it(`${type}: an extension's modal (the Notification Manager's alert over its dialog) takes the focus, as a modal never floats`, () => {
			const ds = withFront("Ext.app", [win("n1-alert-token", { modal: true })]);
			run(ds, type, "Ext.app");
			const apps = ds.System.Manager.Applications.apps;
			expect(ds.System.Manager.Applications.focusedAppId).toBe("Ext.app");
			expect(getAppWindow(apps["Ext.app"], "n1-alert-token")?.focused).toBe(
				true,
			);
			expect(getAppWindow(apps["Calculator.app"], "calc")?.focused).toBe(false);
		});
	}
});

describe("deFocusApps", () => {
	it("defocuses the tracked focused app and its windows", () => {
		const ds = makeStore();
		// focusedAppId is "Finder.app" in makeStore; set its window as focused
		ds.System.Manager.Applications.apps["Finder.app"].windows = windowsRecord({
			id: "w1",
			closed: false,
			size: [400, 300],
			position: [0, 0],
			minimumSize: [100, 100],
			focused: true,
		});

		deFocusApps(ds);

		expect(ds.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			false,
		);
		expect(
			listAppWindows(ds.System.Manager.Applications.apps["Finder.app"])[0]
				.focused,
		).toBe(false);
		expect(ds.System.Manager.Applications.focusedAppId).toBeUndefined();
	});
});

describe("focusApp", () => {
	it("sets the target app as focused and others as unfocused", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: {},
			data: {},
		};

		focusApp(ds, "Notes.app");

		expect(ds.System.Manager.Applications.apps["Notes.app"].focused).toBe(true);
		expect(ds.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			false,
		);
	});

	it("stamps lastFocusedAt so the app can later win successor selection", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: {},
			data: {},
		};

		focusApp(ds, "Notes.app");

		expect(
			ds.System.Manager.Applications.apps["Notes.app"].lastFocusedAt,
		).toEqual(expect.any(Number));
	});

	it("focuses the default non-closed window and does NOT reopen closed windows", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: windowsRecord(
				{
					id: "main",
					closed: false,
					default: true,
					size: [400, 300],
					position: [0, 0],
					minimumSize: [100, 100],
				},
				{
					id: "secondary",
					closed: true,
					default: false,
					size: [400, 300],
					position: [0, 0],
					minimumSize: [100, 100],
				},
			),
			data: {},
		};

		focusApp(ds, "Notes.app");

		const windows = listAppWindows(
			ds.System.Manager.Applications.apps["Notes.app"],
		);
		expect(windows.find((w) => w.id === "main")?.focused).toBe(true);
		// Closed windows are never reopened by activation
		expect(windows.find((w) => w.id === "secondary")?.closed).toBe(true);
		expect(windows.find((w) => w.id === "secondary")?.focused).toBeFalsy();
	});

	it("activates the app with NO focused window when all its windows are closed", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: windowsRecord({
				id: "main",
				closed: true,
				default: true,
				size: [400, 300],
				position: [0, 0],
				minimumSize: [100, 100],
			}),
			data: {},
		};

		focusApp(ds, "Notes.app");

		expect(ds.System.Manager.Applications.apps["Notes.app"].focused).toBe(true);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Notes.app");
		const windows = listAppWindows(
			ds.System.Manager.Applications.apps["Notes.app"],
		);
		expect(windows.every((w) => !w.focused)).toBe(true);
		expect(windows.every((w) => w.closed)).toBe(true);
	});

	it("focuses the last window when no default window exists and multiple windows are present", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: windowsRecord(
				{
					id: "first",
					closed: false,
					size: [400, 300],
					position: [0, 0],
					minimumSize: [100, 100],
				},
				{
					id: "second",
					closed: false,
					size: [400, 300],
					position: [0, 0],
					minimumSize: [100, 100],
				},
				{
					id: "last",
					closed: false,
					size: [400, 300],
					position: [0, 0],
					minimumSize: [100, 100],
				},
			),
			data: {},
		};

		focusApp(ds, "Notes.app");

		const lastWindow = getAppWindow(
			ds.System.Manager.Applications.apps["Notes.app"],
			"last",
		);
		expect(lastWindow?.closed).toBe(false);
		expect(lastWindow?.focused).toBe(true);
	});

	it("does not throw when app does not exist", () => {
		const ds = makeStore();
		expect(() => focusApp(ds, "Nonexistent.app")).not.toThrow();
	});
});

describe("openApp", () => {
	it("creates a new app entry when app is not registered", () => {
		const ds = makeStore();
		openApp(ds, "Calculator.app", "Calculator", "calc-icon.png");
		expect(ds.System.Manager.Applications.apps["Calculator.app"]).toBeDefined();
		expect(ds.System.Manager.Applications.apps["Calculator.app"].open).toBe(
			true,
		);
	});

	it("sets open=true and reopens the windows that are mounted", () => {
		const ds = makeStore();
		const closedWindow = (id: string) => ({
			id,
			closed: true,
			size: [400, 300] as [number, number],
			position: [0, 0] as [number, number],
			minimumSize: [100, 100] as [number, number],
		});
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: false,
			focused: false,
			windows: windowsRecord(closedWindow("main"), closedWindow("doc")),
			data: {},
		};
		const release = markClassicyWindowMounted("Notes.app", "main");

		openApp(ds, "Notes.app", "Notes", "notes-icon.png");
		release();

		const notes = ds.System.Manager.Applications.apps["Notes.app"];
		expect(notes.open).toBe(true);
		expect(getAppWindow(notes, "main")?.closed).toBe(false);
		// Not on screen to draw (story 0226-a6f, R1): it reopens itself if
		// and when its ClassicyWindow mounts, never as an open record with
		// nothing on screen.
		expect(getAppWindow(notes, "doc")?.closed).toBe(true);
	});
});

describe("closeApp", () => {
	it("sets open=false and closes all windows", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: true,
			windows: windowsRecord({
				id: "main",
				closed: false,
				size: [400, 300],
				position: [0, 0],
				minimumSize: [100, 100],
			}),
			data: {},
		};

		closeApp(ds, "Notes.app");

		expect(ds.System.Manager.Applications.apps["Notes.app"].open).toBe(false);
		expect(ds.System.Manager.Applications.apps["Notes.app"].focused).toBe(
			false,
		);
		expect(
			listAppWindows(ds.System.Manager.Applications.apps["Notes.app"])[0]
				.closed,
		).toBe(true);
	});
});

describe("ClassicyAppClose — focus transfer", () => {
	it("focuses another open app when one exists after closing", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: true,
			windows: {},
			data: {},
		};

		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppClose",
			app: { id: "Notes.app" },
		});

		// Notes.app is now closed and unfocused
		expect(ds.System.Manager.Applications.apps["Notes.app"].open).toBe(false);
		expect(ds.System.Manager.Applications.apps["Notes.app"].focused).toBe(
			false,
		);

		// The remaining open app (Finder) becomes focused
		expect(ds.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			true,
		);
	});

	it("does not crash and leaves no focused app when no other app is open", () => {
		const ds = makeStore();
		// Close Finder so there are no open apps after closing Notes
		ds.System.Manager.Applications.apps["Finder.app"].open = false;
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: true,
			windows: {},
			data: {},
		};

		expect(() =>
			classicyDesktopStateEventReducer(ds, {
				type: "ClassicyAppClose",
				app: { id: "Notes.app" },
			}),
		).not.toThrow();

		expect(ds.System.Manager.Applications.apps["Notes.app"].open).toBe(false);
		expect(ds.System.Manager.Applications.apps["Notes.app"].focused).toBe(
			false,
		);
		// No app should be focused
		const anyFocused = Object.values(ds.System.Manager.Applications.apps).some(
			(app) => app.focused,
		);
		expect(anyFocused).toBe(false);
	});

	it("transfers focus to the MOST RECENTLY focused app, not the first-opened one", () => {
		// Regression: the close handler used Object.values(apps).find(v => v.open),
		// which returns the first app in insertion order (always Finder) rather than
		// the app the user was last in. Quitting the front app should hand the menu
		// bar to whichever OTHER app was focused most recently.
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Alpha.app"] = {
			id: "Alpha.app",
			name: "Alpha",
			icon: "",
			open: true,
			focused: false,
			lastFocusedAt: 100,
			windows: {},
			data: {},
		};
		ds.System.Manager.Applications.apps["Gamma.app"] = {
			id: "Gamma.app",
			name: "Gamma",
			icon: "",
			open: true,
			focused: false,
			lastFocusedAt: 200,
			windows: {},
			data: {},
		};
		ds.System.Manager.Applications.apps["Beta.app"] = {
			id: "Beta.app",
			name: "Beta",
			icon: "",
			open: true,
			focused: true,
			lastFocusedAt: 300,
			windows: {},
			data: {},
		};

		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppClose",
			app: { id: "Beta.app" },
		});

		// Gamma (lastFocusedAt 200) beats Alpha (100); Finder is never a peer.
		expect(ds.System.Manager.Applications.apps["Gamma.app"].focused).toBe(true);
		expect(ds.System.Manager.Applications.apps["Alpha.app"].focused).toBe(
			false,
		);
		expect(ds.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			false,
		);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Gamma.app");
	});

	it("never hands focus to a background extension", () => {
		const ds = makeStore();
		// An extension with a very recent timestamp must still be skipped.
		ds.System.Manager.Applications.apps["Ext.app"] = {
			id: "Ext.app",
			name: "Ext",
			icon: "",
			open: true,
			focused: false,
			extension: true,
			lastFocusedAt: 999,
			windows: {},
			data: {},
		};
		ds.System.Manager.Applications.apps["Alpha.app"] = {
			id: "Alpha.app",
			name: "Alpha",
			icon: "",
			open: true,
			focused: false,
			lastFocusedAt: 100,
			windows: {},
			data: {},
		};
		ds.System.Manager.Applications.apps["Beta.app"] = {
			id: "Beta.app",
			name: "Beta",
			icon: "",
			open: true,
			focused: true,
			lastFocusedAt: 300,
			windows: {},
			data: {},
		};

		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppClose",
			app: { id: "Beta.app" },
		});

		expect(ds.System.Manager.Applications.apps["Ext.app"].focused).toBe(false);
		expect(ds.System.Manager.Applications.apps["Alpha.app"].focused).toBe(true);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Alpha.app");
	});

	it("falls back to Finder when the closed app was the only non-Finder app open", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: true,
			lastFocusedAt: 300,
			windows: {},
			data: {},
		};

		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppClose",
			app: { id: "Notes.app" },
		});

		expect(ds.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			true,
		);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Finder.app");
	});

	it("ignores a focus/activate for an app that is already closed", () => {
		// Regression: a click on an in-window control that quits its own app
		// (e.g. a dialog's Quit button) bubbles up to ClassicyApp's container,
		// which dispatches ClassicyAppActivate AFTER the ClassicyAppClose —
		// the closed app must not steal focus back.
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: true,
			windows: windowsRecord({
				id: "gate",
				closed: false,
				size: [300, 200],
				position: [0, 0],
				minimumSize: [100, 100],
			}),
			data: {},
		};

		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppClose",
			app: { id: "Notes.app" },
		});
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppActivate",
			app: { id: "Notes.app" },
		});

		expect(ds.System.Manager.Applications.apps["Notes.app"].focused).toBe(
			false,
		);
		expect(ds.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			true,
		);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Finder.app");
	});
});

describe("focusApp (ClassicyAppActivate)", () => {
	it("marks the target app as focused", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: {},
			data: {},
		};

		focusApp(ds, "Notes.app");

		expect(ds.System.Manager.Applications.apps["Notes.app"].focused).toBe(true);
	});

	it("marks all other apps as unfocused", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: {},
			data: {},
		};
		ds.System.Manager.Applications.apps["Finder.app"].focused = true;

		focusApp(ds, "Notes.app");

		expect(ds.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			false,
		);
	});

	it("unfocuses windows of other apps", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].windows = windowsRecord({
			id: "w1",
			closed: false,
			focused: true,
			size: [400, 300],
			position: [0, 0],
			minimumSize: [100, 100],
		});
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: {},
			data: {},
		};

		focusApp(ds, "Notes.app");

		expect(
			listAppWindows(ds.System.Manager.Applications.apps["Finder.app"])[0]
				.focused,
		).toBe(false);
	});

	it("updates focusedAppId to the newly activated app", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: {},
			data: {},
		};

		focusApp(ds, "Notes.app");

		expect(ds.System.Manager.Applications.focusedAppId).toBe("Notes.app");
	});

	it("defocuses windows of other apps", () => {
		const ds = makeStore();
		// Finder.app is the previously focused app (focusedAppId = "Finder.app")
		ds.System.Manager.Applications.apps["Finder.app"].windows = windowsRecord({
			id: "finder-w1",
			closed: false,
			focused: true,
			size: [400, 300],
			position: [0, 0],
			minimumSize: [100, 100],
		});
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: {},
			data: {},
		};
		// A third app that is also not focused — its windows must not be touched
		ds.System.Manager.Applications.apps["Calculator.app"] = {
			id: "Calculator.app",
			name: "Calculator",
			icon: "",
			open: true,
			focused: false,
			windows: windowsRecord({
				id: "calc-w1",
				closed: false,
				focused: false,
				size: [300, 200],
				position: [0, 0],
				minimumSize: [100, 100],
			}),
			data: {},
		};

		focusApp(ds, "Notes.app");

		// Previously focused app's windows are defocused
		expect(
			listAppWindows(ds.System.Manager.Applications.apps["Finder.app"])[0]
				.focused,
		).toBe(false);
		expect(
			listAppWindows(ds.System.Manager.Applications.apps["Calculator.app"])[0]
				.focused,
		).toBe(false);
	});
});

describe("deFocusApps — focusedAppId tracking", () => {
	it("clears focusedAppId after defocusing", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.focusedAppId = "Finder.app";
		ds.System.Manager.Applications.apps["Finder.app"].focused = true;

		deFocusApps(ds);

		expect(ds.System.Manager.Applications.focusedAppId).toBeUndefined();
	});

	it("only defocuses the previously-focused app and its windows", () => {
		const ds = makeStore();
		// Finder.app is the focused app
		ds.System.Manager.Applications.apps["Finder.app"].focused = true;
		ds.System.Manager.Applications.apps["Finder.app"].windows = windowsRecord({
			id: "w1",
			closed: false,
			focused: true,
			size: [400, 300],
			position: [0, 0],
			minimumSize: [100, 100],
		});
		// Another unfocused app
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: windowsRecord({
				id: "notes-w1",
				closed: false,
				focused: false,
				size: [400, 300],
				position: [0, 0],
				minimumSize: [100, 100],
			}),
			data: {},
		};

		deFocusApps(ds);

		expect(ds.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			false,
		);
		expect(
			listAppWindows(ds.System.Manager.Applications.apps["Finder.app"])[0]
				.focused,
		).toBe(false);
		// Notes.app was already defocused — no state change needed there
		expect(ds.System.Manager.Applications.apps["Notes.app"].focused).toBe(
			false,
		);
	});

	it("is a no-op when focusedAppId is undefined", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.focusedAppId = undefined;
		ds.System.Manager.Applications.apps["Finder.app"].focused = false;

		// Should not throw and should leave state intact
		expect(() => deFocusApps(ds)).not.toThrow();
		expect(ds.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			false,
		);
	});
});

describe("focusApp — focusedAppId tracking", () => {
	it("updates focusedAppId when focusing an app", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: {},
			data: {},
		};

		focusApp(ds, "Notes.app");

		expect(ds.System.Manager.Applications.focusedAppId).toBe("Notes.app");
	});
});

describe("loadApp", () => {
	it("registers an unknown app with open=false", () => {
		const ds = makeStore();
		loadApp(ds, "Calculator.app", "Calculator", "calc-icon.png");
		const app = ds.System.Manager.Applications.apps["Calculator.app"];
		expect(app).toBeDefined();
		expect(app.open).toBe(false);
		expect(app.id).toBe("Calculator.app");
		expect(app.name).toBe("Calculator");
	});

	it("keeps an already-registered app's state, refreshing its name and icon", () => {
		const ds = makeStore();
		// Pre-register with open=true and custom name to verify state is not reset
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Original Name",
			icon: "original-icon.png",
			open: true,
			focused: true,
			windows: windowsRecord({
				id: "w1",
				closed: false,
				size: [400, 300],
				position: [0, 0],
				minimumSize: [100, 100],
			}),
			data: { custom: "value" },
		};

		loadApp(ds, "Notes.app", "New Name", "new-icon.png");

		const app = ds.System.Manager.Applications.apps["Notes.app"];
		expect(app.open).toBe(true);
		expect(app.focused).toBe(true);
		expect(app.data).toEqual({ custom: "value" });
		// Name and icon are code-derived identity, refreshed on every load.
		expect(app.name).toBe("New Name");
		expect(app.icon).toBe("new-icon.png");
		expect(countAppWindows(app)).toBe(1);
	});
});

describe("ClassicyAppLoad — code-derived identity", () => {
	it("refreshes the record's name and icon on every load", () => {
		const ds = makeStore();
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppLoad",
			app: { id: "A.app", name: "A", icon: "a.png" },
		});
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppLoad",
			app: { id: "A.app", name: "A2", icon: "b.png" },
		});
		expect(ds.System.Manager.Applications.apps["A.app"]).toMatchObject({
			name: "A2",
			icon: "b.png",
		});
	});
});

describe("ClassicyAppLoad — an extension out of the startup parade", () => {
	it("sets noBootParade from bootParade: false on every load, and clears it", () => {
		const ds = makeStore();
		const load = (extra: Record<string, unknown>) =>
			classicyDesktopStateEventReducer(ds, {
				type: "ClassicyAppLoad",
				app: { id: "Bg.app", name: "Bg", icon: "bg.png" },
				extension: true,
				...extra,
			});
		load({ bootParade: false });
		expect(ds.System.Manager.Applications.apps["Bg.app"].noBootParade).toBe(
			true,
		);
		load({});
		expect(
			ds.System.Manager.Applications.apps["Bg.app"].noBootParade,
		).toBeUndefined();
		load({ bootParade: false });
		expect(ds.System.Manager.Applications.apps["Bg.app"].noBootParade).toBe(
			true,
		);
		// Only an extension takes it.
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppLoad",
			app: { id: "Fg.app", name: "Fg", icon: "fg.png" },
			bootParade: false,
		});
		expect(
			ds.System.Manager.Applications.apps["Fg.app"].noBootParade,
		).toBeUndefined();
	});
});

describe("ClassicyAppLoad — app contextMenu", () => {
	it("stores contextMenu on a newly loaded app", () => {
		const ds = makeStore();
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppLoad",
			app: { id: "Menu.app", name: "Menu App", icon: "icon.png" },
			contextMenu: [{ id: "m1", title: "App Item" }],
		});
		expect(ds.System.Manager.Applications.apps["Menu.app"].contextMenu).toEqual(
			[{ id: "m1", title: "App Item" }],
		);
	});

	it("refreshes contextMenu on an already-loaded app (persisted state is stale)", () => {
		const ds = makeStore();
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppLoad",
			app: { id: "Menu.app", name: "Menu App", icon: "icon.png" },
			contextMenu: [{ id: "m1", title: "Old Item" }],
		});
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppLoad",
			app: { id: "Menu.app", name: "Menu App", icon: "icon.png" },
			contextMenu: [{ id: "m2", title: "New Item" }],
		});
		expect(ds.System.Manager.Applications.apps["Menu.app"].contextMenu).toEqual(
			[{ id: "m2", title: "New Item" }],
		);
	});

	it("clears contextMenu when the app no longer declares one", () => {
		const ds = makeStore();
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppLoad",
			app: { id: "Menu.app", name: "Menu App", icon: "icon.png" },
			contextMenu: [{ id: "m1", title: "Old Item" }],
		});
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppLoad",
			app: { id: "Menu.app", name: "Menu App", icon: "icon.png" },
		});
		expect(
			ds.System.Manager.Applications.apps["Menu.app"].contextMenu,
		).toBeUndefined();
	});
});

describe("focusApp — appMenu propagation", () => {
	it("sets ds.System.Manager.Desktop.appMenu when the focused window has menuBar and is the default window", () => {
		const ds = makeStore();
		const menu = [{ id: "file", title: "File" }];
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: windowsRecord({
				id: "main",
				closed: false,
				default: true,
				size: [400, 300],
				position: [0, 0],
				minimumSize: [100, 100],
				menuBar: menu,
			}),
			data: {},
		};

		focusApp(ds, "Notes.app");

		expect(ds.System.Manager.Desktop.appMenu).toBe(menu);
	});

	it("does not set ds.System.Manager.Desktop.appMenu when the focused window has no menuBar", () => {
		const ds = makeStore();
		ds.System.Manager.Desktop.appMenu = [];
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: windowsRecord({
				id: "main",
				closed: false,
				default: true,
				size: [400, 300],
				position: [0, 0],
				minimumSize: [100, 100],
			}),
			data: {},
		};

		focusApp(ds, "Notes.app");

		expect(ds.System.Manager.Desktop.appMenu).toEqual([]);
	});
});

describe("generic OpenFile / CloseFile", () => {
	it("stores the path in app.data.openFiles on OpenFile", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: false,
			windows: {},
			data: {},
		};

		classicyAppEventHandler(ds, {
			type: "ClassicyAppNotesOpenFile",
			app: { id: "Notes.app" },
			path: "Macintosh HD:Documents:readme.txt",
		});

		expect(
			ds.System.Manager.Applications.apps["Notes.app"].data?.openFiles,
		).toEqual(["Macintosh HD:Documents:readme.txt"]);
		expect(ds.System.Manager.Applications.apps["Notes.app"].open).toBe(true);
	});

	it("does not duplicate paths on repeated OpenFile", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			windows: {},
			data: { openFiles: ["Macintosh HD:Documents:readme.txt"] },
		};

		classicyAppEventHandler(ds, {
			type: "ClassicyAppNotesOpenFile",
			app: { id: "Notes.app" },
			path: "Macintosh HD:Documents:readme.txt",
		});

		expect(
			ds.System.Manager.Applications.apps["Notes.app"].data?.openFiles,
		).toEqual(["Macintosh HD:Documents:readme.txt"]);
	});

	it("removes the path from app.data.openFiles on CloseFile", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			windows: {},
			data: {
				openFiles: [
					"Macintosh HD:Documents:readme.txt",
					"Macintosh HD:Documents:notes.txt",
				],
			},
		};

		classicyAppEventHandler(ds, {
			type: "ClassicyAppNotesCloseFile",
			app: { id: "Notes.app" },
			path: "Macintosh HD:Documents:readme.txt",
		});

		expect(
			ds.System.Manager.Applications.apps["Notes.app"].data?.openFiles,
		).toEqual(["Macintosh HD:Documents:notes.txt"]);
	});

	it("is a no-op when the app does not exist", () => {
		const ds = makeStore();

		expect(() =>
			classicyAppEventHandler(ds, {
				type: "ClassicyAppGhostOpenFile",
				app: { id: "Ghost.app" },
				path: "Macintosh HD:test",
			}),
		).not.toThrow();
	});
});

describe("file type registration", () => {
	it("registers file types on an app and updates fileTypeHandlers", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["SimpleText.app"] = {
			id: "SimpleText.app",
			name: "SimpleText",
			icon: "",
			open: false,
			windows: {},
			data: {},
		};

		classicyAppEventHandler(ds, {
			type: "ClassicyAppRegisterFileTypes",
			app: { id: "SimpleText.app" },
			fileTypes: [
				ClassicyFileSystemEntryFileType.File,
				ClassicyFileSystemEntryFileType.Shortcut,
			],
		});

		expect(
			ds.System.Manager.Applications.apps["SimpleText.app"].handlesFileTypes,
		).toEqual([
			ClassicyFileSystemEntryFileType.File,
			ClassicyFileSystemEntryFileType.Shortcut,
		]);
		// fileTypeHandlers should now point to SimpleText for these types
		expect(
			ds.System.Manager.Applications.fileTypeHandlers[
				ClassicyFileSystemEntryFileType.File
			],
		).toBe("SimpleText.app");
		expect(
			ds.System.Manager.Applications.fileTypeHandlers[
				ClassicyFileSystemEntryFileType.Shortcut
			],
		).toBe("SimpleText.app");
	});

	it("does not override fileTypeHandlers if a non-Finder app already owns the type", () => {
		const ds = makeStore();
		// Pre-set a custom handler
		ds.System.Manager.Applications.fileTypeHandlers[
			ClassicyFileSystemEntryFileType.File
		] = "ExistingEditor.app";
		ds.System.Manager.Applications.apps["SimpleText.app"] = {
			id: "SimpleText.app",
			name: "SimpleText",
			icon: "",
			open: false,
			windows: {},
			data: {},
		};

		classicyAppEventHandler(ds, {
			type: "ClassicyAppRegisterFileTypes",
			app: { id: "SimpleText.app" },
			fileTypes: [ClassicyFileSystemEntryFileType.File],
		});

		// Should not override the existing non-Finder handler
		expect(
			ds.System.Manager.Applications.fileTypeHandlers[
				ClassicyFileSystemEntryFileType.File
			],
		).toBe("ExistingEditor.app");
	});

	it("does not duplicate file types on repeated registration", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["SimpleText.app"] = {
			id: "SimpleText.app",
			name: "SimpleText",
			icon: "",
			open: false,
			windows: {},
			data: {},
			handlesFileTypes: [ClassicyFileSystemEntryFileType.File],
		};

		classicyAppEventHandler(ds, {
			type: "ClassicyAppRegisterFileTypes",
			app: { id: "SimpleText.app" },
			fileTypes: [
				ClassicyFileSystemEntryFileType.File,
				ClassicyFileSystemEntryFileType.Directory,
			],
		});

		expect(
			ds.System.Manager.Applications.apps["SimpleText.app"].handlesFileTypes,
		).toEqual([
			ClassicyFileSystemEntryFileType.File,
			ClassicyFileSystemEntryFileType.Directory,
		]);
	});

	it("unregisters file types via ClassicyAppUnregisterFileTypes", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["SimpleText.app"] = {
			id: "SimpleText.app",
			name: "SimpleText",
			icon: "",
			open: false,
			windows: {},
			data: {},
			handlesFileTypes: [
				ClassicyFileSystemEntryFileType.File,
				ClassicyFileSystemEntryFileType.Shortcut,
			],
		};

		classicyAppEventHandler(ds, {
			type: "ClassicyAppUnregisterFileTypes",
			app: { id: "SimpleText.app" },
			fileTypes: [ClassicyFileSystemEntryFileType.Shortcut],
		});

		expect(
			ds.System.Manager.Applications.apps["SimpleText.app"].handlesFileTypes,
		).toEqual([ClassicyFileSystemEntryFileType.File]);
	});

	it("resets fileTypeHandlers to Finder.app when the unregistering app owned the mapping", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["SimpleText.app"] = {
			id: "SimpleText.app",
			name: "SimpleText",
			icon: "",
			open: false,
			windows: {},
			data: {},
			handlesFileTypes: [
				ClassicyFileSystemEntryFileType.File,
				ClassicyFileSystemEntryFileType.Shortcut,
			],
		};
		ds.System.Manager.Applications.fileTypeHandlers[
			ClassicyFileSystemEntryFileType.Shortcut
		] = "SimpleText.app";

		classicyAppEventHandler(ds, {
			type: "ClassicyAppUnregisterFileTypes",
			app: { id: "SimpleText.app" },
			fileTypes: [ClassicyFileSystemEntryFileType.Shortcut],
		});

		expect(
			ds.System.Manager.Applications.fileTypeHandlers[
				ClassicyFileSystemEntryFileType.Shortcut
			],
		).toBe("Finder.app");
	});

	it("does not touch fileTypeHandlers entries owned by other apps on unregister", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["SimpleText.app"] = {
			id: "SimpleText.app",
			name: "SimpleText",
			icon: "",
			open: false,
			windows: {},
			data: {},
			handlesFileTypes: [ClassicyFileSystemEntryFileType.File],
		};
		ds.System.Manager.Applications.fileTypeHandlers[
			ClassicyFileSystemEntryFileType.File
		] = "OtherEditor.app";

		classicyAppEventHandler(ds, {
			type: "ClassicyAppUnregisterFileTypes",
			app: { id: "SimpleText.app" },
			fileTypes: [ClassicyFileSystemEntryFileType.File],
		});

		expect(
			ds.System.Manager.Applications.fileTypeHandlers[
				ClassicyFileSystemEntryFileType.File
			],
		).toBe("OtherEditor.app");
	});

	it("sets a default file type handler via ClassicyAppSetDefaultFileTypeHandler", () => {
		const ds = makeStore();

		classicyAppEventHandler(ds, {
			type: "ClassicyAppSetDefaultFileTypeHandler",
			app: { id: "SimpleText.app" },
			fileType: ClassicyFileSystemEntryFileType.File,
		});

		expect(
			ds.System.Manager.Applications.fileTypeHandlers[
				ClassicyFileSystemEntryFileType.File
			],
		).toBe("SimpleText.app");
	});

	it("defaults all file types to Finder.app in initial state", () => {
		const ds = makeStore();

		for (const fileType of Object.values(ClassicyFileSystemEntryFileType)) {
			expect(ds.System.Manager.Applications.fileTypeHandlers[fileType]).toBe(
				"Finder.app",
			);
		}
	});
});

describe("ClassicyAppFinderOpenFile — QuickTime malformed JSON", () => {
	it("calls console.warn with context when _data is malformed JSON", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		const ds = makeStore();

		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: { _creator: "QuickTime", _data: "{ not valid json {{" },
		});

		expect(warnSpy).toHaveBeenCalledWith(
			expect.stringContaining("ClassicyFinder"),
			expect.objectContaining({ error: expect.any(SyntaxError) }),
		);
		warnSpy.mockRestore();
	});

	it("does not call console.warn when _data is valid JSON", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		const ds = makeStore();

		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_creator: "QuickTime",
				_data: JSON.stringify({ url: "https://example.com/video.mp4" }),
			},
		});

		expect(warnSpy).not.toHaveBeenCalled();
		warnSpy.mockRestore();
	});
});

describe("registerApp — a prefix routes to one handler", () => {
	it("does not register the same prefix twice — second call is a no-op", () => {
		// Register with a unique prefix so we don't collide with other tests.
		// Register twice; without the guard the handler would be invoked twice.
		const handler = vi.fn((ds: ClassicyStore) => ds);
		const uniquePrefix = `ClassicyAppIdempotencyTest_${Date.now()}`;
		const app = {
			id: `${uniquePrefix}.app`,
			description: "Idempotency test app.",
			prefix: uniquePrefix,
			handler,
		};

		registerApp(app);
		registerApp(app);

		const ds = makeStore();
		classicyDesktopStateEventReducer(ds, { type: `${uniquePrefix}Action` });

		expect(handler).toHaveBeenCalledTimes(1);
	});

	it("routes a prefix a second app also claims to the first app's handler alone", () => {
		const first = vi.fn((ds: ClassicyStore) => ds);
		const second = vi.fn((ds: ClassicyStore) => ds);
		const uniquePrefix = `ClassicyAppFirstWinsTest_${Date.now()}`;

		registerApp({
			id: `${uniquePrefix}One.app`,
			description: "First app.",
			prefix: uniquePrefix,
			handler: first,
		});
		registerApp({
			id: `${uniquePrefix}Two.app`,
			description: "Second app.",
			prefix: uniquePrefix,
			handler: second,
		});

		classicyDesktopStateEventReducer(makeStore(), {
			type: `${uniquePrefix}Action`,
		});

		expect(first).toHaveBeenCalledTimes(1);
		expect(second).not.toHaveBeenCalled();
	});
});

describe("classicyDesktopStateEventReducer", () => {
	it("returns unchanged state for unrecognized action type", () => {
		const ds = makeStore();
		const original = ds;
		const result = classicyDesktopStateEventReducer(ds, {
			type: "UnknownAction",
		});
		expect(result).toBe(original);
	});

	it("returns state with the new app registered for ClassicyAppOpen", () => {
		const ds = makeStore();
		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppOpen",
			app: { id: "Calculator.app", name: "Calculator", icon: "" },
		});
		expect(
			result.System.Manager.Applications.apps["Calculator.app"],
		).toBeDefined();
		expect(result.System.Manager.Applications.apps["Calculator.app"].open).toBe(
			true,
		);
	});

	it("routes ClassicyWindowFocus: sets the target window and app as focused", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].focused = false;
		ds.System.Manager.Applications.apps["Finder.app"].windows = windowsRecord(
			{
				id: "w1",
				closed: false,
				focused: false,
				size: [400, 300],
				position: [0, 0],
				minimumSize: [100, 100],
			},
			{
				id: "w2",
				closed: false,
				focused: true,
				size: [400, 300],
				position: [0, 0],
				minimumSize: [100, 100],
			},
		);

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyWindowFocus",
			app: { id: "Finder.app" },
			window: { id: "w1" },
		});

		// The target app is now focused
		expect(result.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			true,
		);

		// The target window is focused; the other window is not
		const w1 = getAppWindow(
			result.System.Manager.Applications.apps["Finder.app"],
			"w1",
		);
		const w2 = getAppWindow(
			result.System.Manager.Applications.apps["Finder.app"],
			"w2",
		);
		expect(w1?.focused).toBe(true);
		expect(w2?.focused).toBe(false);
	});

	it("emits console.warn for unhandled actions in development", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		const ds = makeStore();
		classicyDesktopStateEventReducer(ds, { type: "UnknownXYZAction" });
		expect(warnSpy).toHaveBeenCalledWith(
			expect.stringContaining("Unhandled action type"),
			expect.objectContaining({ type: "UnknownXYZAction" }),
		);
		warnSpy.mockRestore();
	});
});

describe("mergeClassicyState", () => {
	it("merges a nested primitive without touching siblings", () => {
		const base = makeStore();
		const merged = mergeClassicyState(base, {
			System: {
				Manager: { DateAndTime: { dateTime: "2001-09-11T12:40:00.000Z" } },
			},
		});
		expect(merged.System.Manager.DateAndTime.dateTime).toBe(
			"2001-09-11T12:40:00.000Z",
		);
		// sibling fields retained from base
		expect(merged.System.Manager.DateAndTime.show).toBe(
			base.System.Manager.DateAndTime.show,
		);
		expect(merged.System.Manager.DateAndTime.militaryTime).toBe(
			base.System.Manager.DateAndTime.militaryTime,
		);
		// unrelated managers retained
		expect(merged.System.Manager.Sound.volume).toBe(
			base.System.Manager.Sound.volume,
		);
	});

	it("replaces arrays wholesale rather than concatenating", () => {
		const base = makeStore();
		base.System.Manager.Desktop.systemMenu = [{ id: "a" }, { id: "b" }];
		const merged = mergeClassicyState(base, {
			System: { Manager: { Desktop: { systemMenu: [{ id: "z" }] } } },
		} as DeepPartial<ClassicyStore>);
		expect(merged.System.Manager.Desktop.systemMenu).toEqual([{ id: "z" }]);
	});

	it("override primitive wins over base", () => {
		const base = makeStore();
		const merged = mergeClassicyState(base, {
			System: { Manager: { Sound: { volume: 25 } } },
		});
		expect(merged.System.Manager.Sound.volume).toBe(25);
	});

	it("skips override keys whose value is undefined", () => {
		const base = makeStore();
		base.System.Manager.DateAndTime.timeZoneOffset = "-5";
		const merged = mergeClassicyState(base, {
			System: { Manager: { DateAndTime: { timeZoneOffset: undefined } } },
		});
		expect(merged.System.Manager.DateAndTime.timeZoneOffset).toBe("-5");
	});

	it("does not mutate the base argument", () => {
		const base = makeStore();
		const before = base.System.Manager.DateAndTime.dateTime;
		mergeClassicyState(base, {
			System: {
				Manager: { DateAndTime: { dateTime: "2001-09-11T12:40:00.000Z" } },
			},
		});
		expect(base.System.Manager.DateAndTime.dateTime).toBe(before);
	});
});

function makeWindow(id: string, overrides: Record<string, unknown> = {}) {
	return {
		id,
		closed: false,
		focused: false,
		size: [400, 300] as [number, number],
		position: [0, 0] as [number, number],
		minimumSize: [100, 100] as [number, number],
		...overrides,
	};
}

describe("deFocusApps — global sweep", () => {
	it("clears focus flags on ALL apps and windows, even when focusedAppId is stale", () => {
		const ds = makeStore();
		// Corrupted state: two apps and two windows focused, pointer already cleared
		ds.System.Manager.Applications.focusedAppId = undefined;
		ds.System.Manager.Applications.apps["Finder.app"].focused = true;
		ds.System.Manager.Applications.apps["Finder.app"].windows = windowsRecord(
			makeWindow("fw", { focused: true }),
		);
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: true,
			windows: windowsRecord(makeWindow("nw", { focused: true })),
			data: {},
		};

		deFocusApps(ds);

		const apps = ds.System.Manager.Applications.apps;
		expect(apps["Finder.app"].focused).toBe(false);
		expect(listAppWindows(apps["Finder.app"])[0].focused).toBe(false);
		expect(apps["Notes.app"].focused).toBe(false);
		expect(listAppWindows(apps["Notes.app"])[0].focused).toBe(false);
		expect(ds.System.Manager.Applications.focusedAppId).toBeUndefined();
	});
});

describe("focusWindow", () => {
	function makeTwoAppStore() {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].windows = windowsRecord(
			makeWindow("fw1", { focused: true }),
		);
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: windowsRecord(makeWindow("nw1"), makeWindow("nw2")),
			data: {},
		};
		return ds;
	}

	it("focuses the target window and app and defocuses everything else globally", () => {
		const ds = makeTwoAppStore();

		focusWindow(ds, "Notes.app", "nw2");

		const apps = ds.System.Manager.Applications.apps;
		expect(apps["Notes.app"].focused).toBe(true);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Notes.app");
		expect(getAppWindow(apps["Notes.app"], "nw2")?.focused).toBe(true);
		expect(getAppWindow(apps["Notes.app"], "nw1")?.focused).toBe(false);
		expect(apps["Finder.app"].focused).toBe(false);
		expect(listAppWindows(apps["Finder.app"])[0].focused).toBe(false);
		// Global invariant: exactly one focused window across the whole store
		const focusedCount = Object.values(apps)
			.flatMap((a) => listAppWindows(a))
			.filter((w) => w.focused).length;
		expect(focusedCount).toBe(1);
	});

	it("stamps zOrder on the window and lastAccessedWindowId on the app", () => {
		const ds = makeTwoAppStore();

		focusWindow(ds, "Notes.app", "nw1");

		const app = ds.System.Manager.Applications.apps["Notes.app"];
		expect(app.lastAccessedWindowId).toBe("nw1");
		expect(getAppWindow(app, "nw1")?.zOrder).toBeTypeOf("number");
	});

	it("prefers the provided menuBar over the window's stored menuBar", () => {
		const ds = makeTwoAppStore();
		const storedMenu = [{ id: "stored", title: "Stored" }];
		const freshMenu = [{ id: "fresh", title: "Fresh" }];
		listAppWindows(
			ds.System.Manager.Applications.apps["Notes.app"],
		)[0].menuBar = storedMenu;

		focusWindow(ds, "Notes.app", "nw1", freshMenu);

		expect(ds.System.Manager.Desktop.appMenu).toBe(freshMenu);
	});

	it("falls back to the window's stored menuBar when no menuBar is provided", () => {
		const ds = makeTwoAppStore();
		const storedMenu = [{ id: "stored", title: "Stored" }];
		listAppWindows(
			ds.System.Manager.Applications.apps["Notes.app"],
		)[0].menuBar = storedMenu;

		focusWindow(ds, "Notes.app", "nw1");

		expect(ds.System.Manager.Desktop.appMenu).toBe(storedMenu);
	});

	it("leaves Desktop.appMenu unchanged when neither menu is available", () => {
		const ds = makeTwoAppStore();
		const existingMenu = [{ id: "existing", title: "Existing" }];
		ds.System.Manager.Desktop.appMenu = existingMenu;

		focusWindow(ds, "Notes.app", "nw1");

		expect(ds.System.Manager.Desktop.appMenu).toBe(existingMenu);
	});

	it("does not change closed or collapsed flags", () => {
		const ds = makeTwoAppStore();
		listAppWindows(
			ds.System.Manager.Applications.apps["Notes.app"],
		)[0].collapsed = true;

		focusWindow(ds, "Notes.app", "nw1");

		const nw1 = listAppWindows(
			ds.System.Manager.Applications.apps["Notes.app"],
		)[0];
		expect(nw1.collapsed).toBe(true);
		expect(nw1.closed).toBe(false);
		expect(nw1.focused).toBe(true);
	});

	it("still focuses the app when the window id is unknown", () => {
		const ds = makeTwoAppStore();

		focusWindow(ds, "Notes.app", "does-not-exist");

		expect(ds.System.Manager.Applications.apps["Notes.app"].focused).toBe(true);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Notes.app");
		const anyWindowFocused = Object.values(ds.System.Manager.Applications.apps)
			.flatMap((a) => listAppWindows(a))
			.some((w) => w.focused);
		expect(anyWindowFocused).toBe(false);
		expect(
			ds.System.Manager.Applications.apps["Notes.app"].lastAccessedWindowId,
		).toBeUndefined();
	});

	it("does not throw and changes nothing when the app does not exist", () => {
		const ds = makeTwoAppStore();

		expect(() => focusWindow(ds, "Nope.app", "w")).not.toThrow();

		// Pre-existing focus is untouched
		expect(ds.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			true,
		);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Finder.app");
	});
});

describe("focusApp — restoration chain", () => {
	function makeChainStore() {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: windowsRecord(
				makeWindow("older", { zOrder: 1000 }),
				makeWindow("newer", { zOrder: 2000 }),
				makeWindow("untouched", { default: true }),
			),
			data: {},
		};
		return ds;
	}

	it("prefers lastAccessedWindowId over zOrder and default", () => {
		const ds = makeChainStore();
		ds.System.Manager.Applications.apps["Notes.app"].lastAccessedWindowId =
			"older";

		focusApp(ds, "Notes.app");

		const windows = listAppWindows(
			ds.System.Manager.Applications.apps["Notes.app"],
		);
		expect(windows.find((w) => w.id === "older")?.focused).toBe(true);
	});

	it("falls back to the highest-zOrder non-closed window when lastAccessedWindowId is stale", () => {
		const ds = makeChainStore();
		ds.System.Manager.Applications.apps["Notes.app"].lastAccessedWindowId =
			"gone-window";

		focusApp(ds, "Notes.app");

		const windows = listAppWindows(
			ds.System.Manager.Applications.apps["Notes.app"],
		);
		expect(windows.find((w) => w.id === "newer")?.focused).toBe(true);
	});

	it("skips a closed lastAccessedWindowId and falls back to zOrder", () => {
		const ds = makeChainStore();
		const app = ds.System.Manager.Applications.apps["Notes.app"];
		app.lastAccessedWindowId = "older";
		const older = getAppWindow(app, "older");
		if (older) older.closed = true;

		focusApp(ds, "Notes.app");

		expect(getAppWindow(app, "newer")?.focused).toBe(true);
		expect(getAppWindow(app, "older")?.closed).toBe(true);
	});

	it("falls back to the default window when no window has a zOrder", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: windowsRecord(
				makeWindow("plain"),
				makeWindow("main", { default: true }),
			),
			data: {},
		};

		focusApp(ds, "Notes.app");

		const windows = listAppWindows(
			ds.System.Manager.Applications.apps["Notes.app"],
		);
		expect(windows.find((w) => w.id === "main")?.focused).toBe(true);
	});

	it("focuses a collapsed last-accessed window without expanding it", () => {
		const ds = makeChainStore();
		const app = ds.System.Manager.Applications.apps["Notes.app"];
		app.lastAccessedWindowId = "older";
		const older = getAppWindow(app, "older");
		if (older) older.collapsed = true;

		focusApp(ds, "Notes.app");

		expect(getAppWindow(app, "older")?.focused).toBe(true);
		expect(getAppWindow(app, "older")?.collapsed).toBe(true);
	});

	it("updates lastAccessedWindowId to the restored window", () => {
		const ds = makeChainStore();

		focusApp(ds, "Notes.app");

		// "newer" wins via zOrder, and becomes the new last-accessed window
		expect(
			ds.System.Manager.Applications.apps["Notes.app"].lastAccessedWindowId,
		).toBe("newer");
	});
});

describe("ClassicyAppLoad — extensions", () => {
	it("creates an extension entry open and unfocused", () => {
		const ds = makeStore();
		classicyAppEventHandler(ds, {
			type: "ClassicyAppLoad",
			app: { id: "ClockExt.app", name: "Clock", icon: "/icons/clock.png" },
			extension: true,
		});

		const app = ds.System.Manager.Applications.apps["ClockExt.app"];
		expect(app.extension).toBe(true);
		expect(app.open).toBe(true);
		expect(app.focused).toBe(false);
		// Loading an extension must not steal focus from the focused app
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Finder.app");
	});

	it("still creates regular apps closed and without the flag", () => {
		const ds = makeStore();
		classicyAppEventHandler(ds, {
			type: "ClassicyAppLoad",
			app: { id: "TV.app", name: "TV", icon: "/icons/tv.png" },
		});

		const app = ds.System.Manager.Applications.apps["TV.app"];
		expect(app.open).toBe(false);
		expect(app.extension).toBeUndefined();
	});

	it("revives a persisted extension entry that was closed", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["ClockExt.app"] = {
			id: "ClockExt.app",
			name: "Clock",
			icon: "/icons/clock.png",
			windows: {},
			open: false,
			data: {},
		};

		classicyAppEventHandler(ds, {
			type: "ClassicyAppLoad",
			app: { id: "ClockExt.app", name: "Clock", icon: "/icons/clock.png" },
			extension: true,
		});

		const app = ds.System.Manager.Applications.apps["ClockExt.app"];
		expect(app.extension).toBe(true);
		expect(app.open).toBe(true);
	});

	it("clears the extension flag when a persisted extension remounts as a regular app", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["ClockExt.app"] = {
			id: "ClockExt.app",
			name: "Clock",
			icon: "/icons/clock.png",
			windows: {},
			open: true,
			extension: true,
			data: {},
		};

		classicyAppEventHandler(ds, {
			type: "ClassicyAppLoad",
			app: { id: "ClockExt.app", name: "Clock", icon: "/icons/clock.png" },
		});

		expect(
			ds.System.Manager.Applications.apps["ClockExt.app"].extension,
		).toBeUndefined();
	});

	it("resets a stale focused flag when reviving a persisted extension", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["ClockExt.app"] = {
			id: "ClockExt.app",
			name: "Clock",
			icon: "/icons/clock.png",
			windows: {},
			open: false,
			focused: true,
			data: {},
		};

		classicyAppEventHandler(ds, {
			type: "ClassicyAppLoad",
			app: { id: "ClockExt.app", name: "Clock", icon: "/icons/clock.png" },
			extension: true,
		});

		const app = ds.System.Manager.Applications.apps["ClockExt.app"];
		expect(app.extension).toBe(true);
		expect(app.open).toBe(true);
		expect(app.focused).toBe(false);
	});
});

describe("focus succession skips utility windows", () => {
	function addApp(
		ds: ReturnType<typeof makeStore>,
		id: string,
		windows: Array<Partial<ClassicyStoreSystemAppWindow> & { id: string }>,
		extra: Record<string, unknown> = {},
	) {
		ds.System.Manager.Applications.apps[id] = {
			id,
			name: id,
			icon: "",
			open: true,
			focused: false,
			windows: windowsRecord(
				...windows.map(
					(w): ClassicyStoreSystemAppWindow => ({
						closed: false,
						collapsed: false,
						dragging: false,
						moving: false,
						resizing: false,
						zoomed: false,
						focused: false,
						size: [400, 300],
						position: [100, 100],
						minimumSize: [100, 100],
						...w,
					}),
				),
			),
			data: {},
			...extra,
		};
	}

	it("focusApp restores the most-recent non-utility window, not the utility lastAccessed", () => {
		const ds = makeStore();
		addApp(
			ds,
			"TestApp",
			[
				{ id: "doc", zOrder: 5 },
				{ id: "palette", zOrder: 50, windowType: "utility" },
			],
			// lastAccessed points at the utility palette; it must be ignored.
			{ lastAccessedWindowId: "palette" },
		);
		focusApp(ds, "TestApp");
		const wins = listAppWindows(ds.System.Manager.Applications.apps.TestApp);
		expect(wins.find((w) => w.id === "doc")?.focused).toBe(true);
		expect(wins.find((w) => w.id === "palette")?.focused).toBe(false);
	});

	it("focusApp focuses no window when only utility windows are open", () => {
		const ds = makeStore();
		addApp(ds, "TestApp", [
			{ id: "palette", zOrder: 50, windowType: "utility" },
		]);
		focusApp(ds, "TestApp");
		const app = ds.System.Manager.Applications.apps.TestApp;
		expect(app.focused).toBe(true);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("TestApp");
		expect(listAppWindows(app).some((w) => w.focused === true)).toBe(false);
	});

	it("quitting an app focuses the successor app's non-utility window", () => {
		const ds = makeStore();
		// Successor app: a utility palette with a higher zOrder than its document.
		addApp(
			ds,
			"Successor",
			[
				{ id: "s-doc", zOrder: 5 },
				{ id: "s-palette", zOrder: 80, windowType: "utility" },
			],
			{ lastFocusedAt: 1000 },
		);
		// Front app that is quitting.
		addApp(ds, "Front", [{ id: "f-doc", zOrder: 9 }], {
			focused: true,
			lastFocusedAt: 2000,
		});
		ds.System.Manager.Applications.focusedAppId = "Front";

		classicyAppEventHandler(ds, {
			type: "ClassicyAppClose",
			app: { id: "Front" },
		});

		expect(ds.System.Manager.Applications.focusedAppId).toBe("Successor");
		const sWins = listAppWindows(ds.System.Manager.Applications.apps.Successor);
		expect(sWins.find((w) => w.id === "s-doc")?.focused).toBe(true);
		expect(sWins.find((w) => w.id === "s-palette")?.focused).toBe(false);
	});

	it("regression: focusApp still restores lastAccessed for a document-only app", () => {
		const ds = makeStore();
		addApp(
			ds,
			"TestApp",
			[
				{ id: "a", zOrder: 5 },
				{ id: "b", zOrder: 50 },
			],
			{ lastAccessedWindowId: "a" },
		);
		focusApp(ds, "TestApp");
		const wins = listAppWindows(ds.System.Manager.Applications.apps.TestApp);
		expect(wins.find((w) => w.id === "a")?.focused).toBe(true);
	});
});

describe("keyboard shortcut registry reducer", () => {
	it("registers app chords under the appId (replacing prior claims)", () => {
		let ds = makeStore();
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyShortcutRegister",
			scope: "app",
			appId: "TextEditor.app",
			chords: ["command+s", "command+o"],
		});
		expect(ds.System.Manager.Keyboard.app["TextEditor.app"]).toEqual([
			"command+s",
			"command+o",
		]);
		// re-register replaces
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyShortcutRegister",
			scope: "app",
			appId: "TextEditor.app",
			chords: ["command+p"],
		});
		expect(ds.System.Manager.Keyboard.app["TextEditor.app"]).toEqual([
			"command+p",
		]);
	});

	it("registers system chords", () => {
		let ds = makeStore();
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyShortcutRegister",
			scope: "system",
			chords: ["control+s", "option+h"],
		});
		expect(ds.System.Manager.Keyboard.system).toEqual([
			"control+s",
			"option+h",
		]);
	});

	it("registers a global; a duplicate chord is ignored (first-wins)", () => {
		let ds = makeStore();
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyShortcutRegister",
			scope: "global",
			appId: "ExtA",
			chord: "control+space",
			event: "ExtAToggle",
		});
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyShortcutRegister",
			scope: "global",
			appId: "ExtB",
			chord: "control+space",
			event: "ExtBToggle",
		});
		expect(ds.System.Manager.Keyboard.global["control+space"]).toEqual({
			appId: "ExtA",
			event: "ExtAToggle",
			eventData: undefined,
		});
	});

	it("unregisters an app's claims and an owned global", () => {
		let ds = makeStore();
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyShortcutRegister",
			scope: "app",
			appId: "TextEditor.app",
			chords: ["command+s"],
		});
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyShortcutRegister",
			scope: "global",
			appId: "ExtA",
			chord: "control+space",
			event: "ExtAToggle",
		});
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyShortcutUnregister",
			scope: "app",
			appId: "TextEditor.app",
		});
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyShortcutUnregister",
			scope: "global",
			appId: "ExtA",
			chord: "control+space",
		});
		expect(ds.System.Manager.Keyboard.app["TextEditor.app"]).toBeUndefined();
		expect(ds.System.Manager.Keyboard.global["control+space"]).toBeUndefined();
	});
});

// Module-evaluation order: the default state is the core's own data
// (ClassicyCoreTheme.ts), so it never waits on the side-effect module that
// registers a package. This file must not import "@classicy/appearance-platinum".
describe("DefaultAppManagerState without the Platinum package module", () => {
	it("starts from the core default theme and lists no built-ins", () => {
		expect(getClassicyAppearancePackage("platinum")).toBeUndefined();
		const { availableThemes, activeTheme, packageId } =
			DefaultAppManagerState.System.Manager.Appearance;
		expect(packageId).toBe("platinum");
		// Built-ins come from the registered packages, which register later.
		expect(availableThemes).toEqual([]);
		expect(activeTheme).toBe(CLASSICY_CORE_DEFAULT_THEME);
		expect(activeTheme.id).toBe(platinumJson.defaults.id);
		expect(activeTheme.desktop.backgroundImage).toBe("");
	});
});

// Story 0214-c61: the Application menu's Hide <app>, Hide Others and Show All
// (HIG7 p.127: "hide the open windows of the active application or any other
// open applications"; 7.5.5's `*-755-appmenu-open.png`). A hidden app
// stays open, with its windows out of sight, until it is shown or focused.
describe("ClassicyAppHide, ClassicyAppHideOthers and ClassicyAppShowAll", () => {
	const withNotes = (focused: "Notes.app" | "Finder.app" = "Notes.app") => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			windows: {},
			data: {},
		};
		focusApp(ds, focused);
		return ds;
	};
	const apps = (ds: ClassicyStore) => ds.System.Manager.Applications.apps;

	it("hides the app and hands the menu bar to a visible one", () => {
		const ds = withNotes();
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppHide",
			app: { id: "Notes.app" },
		});
		expect(apps(ds)["Notes.app"].hidden).toBe(true);
		expect(apps(ds)["Notes.app"].open).toBe(true);
		expect(apps(ds)["Notes.app"].focused).toBe(false);
		expect(apps(ds)["Finder.app"].focused).toBe(true);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Finder.app");
	});

	it("hides nothing when no other app is visible", () => {
		const ds = withNotes();
		apps(ds)["Finder.app"].hidden = true;
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppHide",
			app: { id: "Notes.app" },
		});
		expect(apps(ds)["Notes.app"].hidden).not.toBe(true);
		expect(apps(ds)["Notes.app"].focused).toBe(true);
	});

	it("never hides an extension or a closed app", () => {
		const ds = withNotes("Finder.app");
		apps(ds)["Notes.app"].extension = true;
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppHide",
			app: { id: "Notes.app" },
		});
		expect(apps(ds)["Notes.app"].hidden).not.toBe(true);
		apps(ds)["Notes.app"].extension = false;
		apps(ds)["Notes.app"].open = false;
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppHide",
			app: { id: "Notes.app" },
		});
		expect(apps(ds)["Notes.app"].hidden).not.toBe(true);
	});

	it("hides every other open app but the Finder, the app keeping (or taking) the menu bar", () => {
		const ds = withNotes("Finder.app");
		apps(ds)["TextEdit.app"] = {
			id: "TextEdit.app",
			name: "TextEdit",
			icon: "",
			open: true,
			focused: false,
			windows: {},
			data: {},
		};
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppHideOthers",
			app: { id: "Notes.app" },
		});
		// The Finder is the desktop and is never hidden (#366); another open
		// app is.
		expect(apps(ds)["Finder.app"].hidden).not.toBe(true);
		expect(apps(ds)["TextEdit.app"].hidden).toBe(true);
		expect(apps(ds)["Notes.app"].hidden).not.toBe(true);
		expect(apps(ds)["Notes.app"].focused).toBe(true);
	});

	it("shows every hidden app", () => {
		const ds = withNotes();
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppHide",
			app: { id: "Notes.app" },
		});
		classicyDesktopStateEventReducer(ds, { type: "ClassicyAppShowAll" });
		expect(apps(ds)["Notes.app"].hidden).toBe(false);
		expect(apps(ds)["Finder.app"].focused).toBe(true);
	});

	it("shows a hidden app that takes focus", () => {
		const ds = withNotes();
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppHide",
			app: { id: "Notes.app" },
		});
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFocus",
			app: { id: "Notes.app" },
		});
		expect(apps(ds)["Notes.app"].hidden).toBe(false);
		expect(apps(ds)["Notes.app"].focused).toBe(true);
	});
});

// Review r0 Critical 2: every way an app takes focus shows it, not only
// focusApp: a window opening or taking focus, and the desktop's focusing the
// Finder.
describe("a hidden app that takes focus is shown", () => {
	const hiddenNotes = () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Notes.app"] = {
			id: "Notes.app",
			name: "Notes",
			icon: "",
			open: true,
			focused: false,
			hidden: true,
			windows: windowsRecord({
				id: "note",
				closed: false,
				focused: false,
			} as ClassicyStoreSystemAppWindow),
			data: {},
		};
		return ds;
	};
	const notes = (ds: ClassicyStore) =>
		ds.System.Manager.Applications.apps["Notes.app"];

	it("on ClassicyWindowOpen", () => {
		const ds = hiddenNotes();
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyWindowOpen",
			app: { id: "Notes.app" },
			window: { id: "other", size: [100, 100], position: [0, 0] },
		});
		expect(notes(ds).focused).toBe(true);
		expect(notes(ds).hidden).toBe(false);
	});

	it("on ClassicyWindowFocus", () => {
		const ds = hiddenNotes();
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyWindowFocus",
			app: { id: "Notes.app" },
			window: { id: "note" },
		});
		expect(notes(ds).focused).toBe(true);
		expect(notes(ds).hidden).toBe(false);
	});

	it("on the desktop's focusing the Finder (ClassicyDesktopIconFocus)", () => {
		const ds = hiddenNotes();
		ds.System.Manager.Applications.apps["Finder.app"].hidden = true;
		classicyDesktopStateEventReducer(ds, {
			type: "ClassicyDesktopIconFocus",
			iconId: "Finder.app",
		});
		expect(ds.System.Manager.Applications.apps["Finder.app"].focused).toBe(
			true,
		);
		expect(ds.System.Manager.Applications.apps["Finder.app"].hidden).toBe(
			false,
		);
	});

	it("and a closed app is never left hidden", () => {
		const ds = hiddenNotes();
		closeApp(ds, "Notes.app");
		expect(notes(ds).hidden).not.toBe(true);
	});
});
