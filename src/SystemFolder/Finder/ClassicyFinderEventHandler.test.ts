import { describe, expect, it } from "vitest";
import type { ClassicyTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { classicyDesktopStateEventReducer } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { listAppWindows } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	classicyFinderEventHandler,
	FINDER_ABOUT_THIS_COMPUTER_WINDOW_ID,
	isFinderData,
} from "@/SystemFolder/Finder/FinderContext";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
// Side-effect import: registers the "ClassicyAppWebViewer" plugin handler so
// classicyDesktopEventHandler's dispatchToPlugin call (reached via the
// shortcut-routing branch below) can find it. In the running app this
// registration happens because WebViewer.tsx imports WebViewerContext.tsx;
// this test exercises the reducer in isolation, so it triggers that same
// registration directly instead — see ClassicyDesktopOpenUrl.test.ts.
import "@/SystemFolder/WebViewer/WebViewerContext";
import { windowsRecord } from "@/__tests__/windowsRecord";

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

// Helper to get Finder's openPaths from a store
function openPaths(ds: ClassicyStore): string[] {
	const data = ds.System.Manager.Applications.apps["Finder.app"]?.data ?? {};
	return isFinderData(data) ? (data.openPaths ?? []) : [];
}

describe("classicyFinderEventHandler — guard", () => {
	it("returns ds unchanged when Finder.app is not registered", () => {
		const ds = makeStore();
		delete ds.System.Manager.Applications.apps["Finder.app"];

		const result = classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFolder",
				path: "/Users/test",
			},
			"trusted",
		);

		expect(result).toBe(ds);
		expect(ds.System.Manager.Applications.apps["Finder.app"]).toBeUndefined();
	});
});

describe("classicyFinderEventHandler — ClassicyAppFinderOpenFolder", () => {
	it("adds path when openPaths does not exist yet", () => {
		const ds = makeStore();
		// data starts as {} — no openPaths key

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFolder",
				path: "/Users/test",
			},
			"trusted",
		);

		expect(openPaths(ds)).toEqual(["/Users/test"]);
	});

	it("adds path to existing openPaths", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].data = {
			openPaths: ["/Users/existing"],
		};

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFolder",
				path: "/Users/new",
			},
			"trusted",
		);

		expect(openPaths(ds)).toContain("/Users/existing");
		expect(openPaths(ds)).toContain("/Users/new");
		expect(openPaths(ds)).toHaveLength(2);
	});

	it("deduplicates when the same path is added twice", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].data = {
			openPaths: ["/Users/test"],
		};

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFolder",
				path: "/Users/test",
			},
			"trusted",
		);

		expect(openPaths(ds)).toEqual(["/Users/test"]);
		expect(openPaths(ds)).toHaveLength(1);
	});

	// Mac OS 8.1 (Infinite Mac): opening a folder whose window is open brings
	// that window to the front, expanded. Found during the feature-review
	// integration.
	it("brings the folder's open window to the front, expanded", () => {
		const ds = makeStore();
		const finder = ds.System.Manager.Applications.apps["Finder.app"];
		finder.data = { openPaths: ["HD", "HD:Docs"] };
		finder.windows = windowsRecord(
			{ id: "HD", closed: false, focused: false, collapsed: true, zOrder: 1 },
			{ id: "HD:Docs", closed: false, focused: true, zOrder: 2 },
		) as never;

		classicyFinderEventHandler(
			ds,
			{ type: "ClassicyAppFinderOpenFolder", path: "HD" },
			"trusted",
		);

		const windows = Object.fromEntries(
			listAppWindows(finder).map((w) => [w.id, w]),
		);
		expect(windows.HD.focused).toBe(true);
		expect(windows.HD.collapsed).toBe(false);
		expect(windows.HD.zOrder ?? 0).toBeGreaterThan(
			windows["HD:Docs"].zOrder ?? 0,
		);
		expect(windows["HD:Docs"].focused).toBe(false);
		expect(finder.lastAccessedWindowId).toBe("HD");
	});

	it("leaves a closed window to reopen as it mounts", () => {
		const ds = makeStore();
		const finder = ds.System.Manager.Applications.apps["Finder.app"];
		finder.windows = windowsRecord(
			{ id: "HD", closed: true, focused: false, zOrder: 1 },
			{ id: "HD:Docs", closed: false, focused: true, zOrder: 2 },
		) as never;

		classicyFinderEventHandler(
			ds,
			{ type: "ClassicyAppFinderOpenFolder", path: "HD" },
			"trusted",
		);

		const windows = Object.fromEntries(
			listAppWindows(finder).map((w) => [w.id, w]),
		);
		expect(openPaths(ds)).toContain("HD");
		expect(windows.HD.closed).toBe(true);
		expect(windows["HD:Docs"].focused).toBe(true);
	});
});

describe("classicyFinderEventHandler — ClassicyAppFinderOpenFolders", () => {
	it("merges multiple paths into openPaths", () => {
		const ds = makeStore();

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFolders",
				paths: ["/Users/a", "/Users/b"],
			},
			"trusted",
		);

		expect(openPaths(ds)).toEqual(
			expect.arrayContaining(["/Users/a", "/Users/b"]),
		);
		expect(openPaths(ds)).toHaveLength(2);
	});

	it("deduplicates across existing paths and new paths", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].data = {
			openPaths: ["/Users/a"],
		};

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFolders",
				paths: ["/Users/a", "/Users/b"],
			},
			"trusted",
		);

		expect(openPaths(ds)).toEqual(
			expect.arrayContaining(["/Users/a", "/Users/b"]),
		);
		expect(openPaths(ds)).toHaveLength(2);
	});

	it("handles empty appData gracefully", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].data =
			null as unknown as Record<string, unknown>;

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFolders",
				paths: ["/Users/c"],
			},
			"trusted",
		);

		expect(openPaths(ds)).toEqual(["/Users/c"]);
	});
});

describe("classicyFinderEventHandler — ClassicyAppFinderCloseFolder", () => {
	it("removes the specified path from openPaths", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].data = {
			openPaths: ["/Users/a", "/Users/b"],
		};

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderCloseFolder",
				path: "/Users/a",
			},
			"trusted",
		);

		expect(openPaths(ds)).toEqual(["/Users/b"]);
	});

	it("is a no-op when the path is not in openPaths", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].data = {
			openPaths: ["/Users/a"],
		};

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderCloseFolder",
				path: "/Users/nonexistent",
			},
			"trusted",
		);

		expect(openPaths(ds)).toEqual(["/Users/a"]);
	});

	it("handles missing openPaths key gracefully", () => {
		const ds = makeStore();
		// data exists but no openPaths key

		expect(() =>
			classicyFinderEventHandler(
				ds,
				{
					type: "ClassicyAppFinderCloseFolder",
					path: "/Users/a",
				},
				"trusted",
			),
		).not.toThrow();

		expect(openPaths(ds)).toEqual([]);
	});

	it("marks the matching window as closed and unfocused", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].data = {
			openPaths: ["/Users/a"],
		};
		ds.System.Manager.Applications.apps["Finder.app"].windows = windowsRecord({
			id: "/Users/a",
			closed: false,
			focused: true,
		} as never);

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderCloseFolder",
				path: "/Users/a",
			},
			"trusted",
		);

		const win = listAppWindows(
			ds.System.Manager.Applications.apps["Finder.app"],
		)[0];
		expect(win.closed).toBe(true);
		expect(win.focused).toBe(false);
	});

	it("does not modify windows when no window matches the closed path", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].data = {
			openPaths: ["/Users/a", "/Users/b"],
		};
		ds.System.Manager.Applications.apps["Finder.app"].windows = windowsRecord({
			id: "/Users/b",
			closed: false,
			focused: false,
		} as never);

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderCloseFolder",
				path: "/Users/a",
			},
			"trusted",
		);

		const win = listAppWindows(
			ds.System.Manager.Applications.apps["Finder.app"],
		)[0];
		expect(win.closed).toBe(false);
	});
});

describe("classicyDesktopStateEventReducer routes ClassicyAppFinder* events", () => {
	it("routes ClassicyAppFinderOpenFolder via the reducer", () => {
		const ds = makeStore();

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFolder",
			path: "/Users/routed",
		});

		expect(openPaths(result)).toContain("/Users/routed");
	});
});

describe("classicyFinderEventHandler — ClassicyAppFinderAboutThisComputerOpen", () => {
	const aboutWindowId = FINDER_ABOUT_THIS_COMPUTER_WINDOW_ID;

	it("focuses a previously-closed About This Computer window on re-open", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.focusedAppId = "SimpleText.app";
		ds.System.Manager.Applications.apps["Finder.app"].focused = false;
		ds.System.Manager.Applications.apps["Finder.app"].windows = windowsRecord({
			id: aboutWindowId,
			closed: true,
			focused: false,
		} as never);

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderAboutThisComputerOpen",
			},
			"trusted",
		);

		const app = ds.System.Manager.Applications.apps["Finder.app"];
		expect(app.focused).toBe(true);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Finder.app");
		expect(listAppWindows(app)[0].focused).toBe(true);
	});

	it("focuses Finder on first open, before the window has registered", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.focusedAppId = "SimpleText.app";
		ds.System.Manager.Applications.apps["Finder.app"].focused = false;

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderAboutThisComputerOpen",
			},
			"trusted",
		);

		const app = ds.System.Manager.Applications.apps["Finder.app"];
		expect(app.focused).toBe(true);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("Finder.app");
	});

	it("sets showAboutThisComputer without clobbering other Finder data", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].data = {
			openPaths: ["/Users/a"],
		};

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderAboutThisComputerOpen",
			},
			"trusted",
		);

		const data = ds.System.Manager.Applications.apps["Finder.app"].data;
		expect(
			isFinderData(data ?? {}) &&
				(data as { showAboutThisComputer?: boolean }).showAboutThisComputer,
		).toBe(true);
		expect(openPaths(ds)).toEqual(["/Users/a"]);
	});
});

describe("classicyFinderEventHandler — no-op actions", () => {
	it("ClassicyAppFinderEmptyTrash does not throw and returns ds", () => {
		const ds = makeStore();

		expect(() =>
			classicyFinderEventHandler(
				ds,
				{ type: "ClassicyAppFinderEmptyTrash" },
				"trusted",
			),
		).not.toThrow();
	});

	it("ClassicyAppFinderOpenFile does not throw and returns ds", () => {
		const ds = makeStore();

		expect(() =>
			classicyFinderEventHandler(
				ds,
				{
					type: "ClassicyAppFinderOpenFile",
					path: "/Users/file.txt",
				},
				"trusted",
			),
		).not.toThrow();
	});
});

describe("classicyFinderEventHandler — ClassicyAppFinderOpenFile with a system file", () => {
	it("shows the system-file error dialog and does not route to any handler", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["SimpleText.app"] = {
			id: "SimpleText.app",
			name: "SimpleText",
			icon: "",
			windows: {},
			open: false,
			focused: false,
			data: {},
		};
		ds.System.Manager.Applications.fileTypeHandlers[
			ClassicyFileSystemEntryFileType.TextFile
		] = "SimpleText.app";

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFile",
				path: "Macintosh HD:System Folder:Finder",
				file: {
					_type: ClassicyFileSystemEntryFileType.TextFile,
					_system: true,
				},
			},
			"trusted",
		);

		expect(ds.System.Manager.Desktop.errorDialog).toEqual({
			message: "This file is used by the system software. It cannot be opened.",
			finder: true,
		});
		expect(
			ds.System.Manager.Applications.apps["SimpleText.app"].data?.openFiles,
		).toBeUndefined();
	});

	it("blocks a system file even when the file type resolves to a registered handler", () => {
		const ds = makeStore();
		// makeStore's default fileTypeHandlers maps every type to "Finder.app",
		// so without the guard this would route straight through to Finder's
		// own openFiles list instead of showing the system-file error.
		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFile",
				path: "Macintosh HD:System Folder:System",
				file: {
					_type: ClassicyFileSystemEntryFileType.File,
					_system: true,
				},
			},
			"trusted",
		);

		expect(ds.System.Manager.Desktop.errorDialog).toEqual({
			message: "This file is used by the system software. It cannot be opened.",
			finder: true,
		});
		expect(
			ds.System.Manager.Applications.apps["Finder.app"].data?.openFiles,
		).toBeUndefined();
	});

	it("asks which application should open a non-system file with no registered handler for its type", () => {
		const ds = makeStore();
		// fileTypeHandlers is a typed Record; widen it to allow deletion in tests
		delete (
			ds.System.Manager.Applications.fileTypeHandlers as Partial<
				typeof ds.System.Manager.Applications.fileTypeHandlers
			>
		)[ClassicyFileSystemEntryFileType.File];

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFile",
				path: "Macintosh HD:Utilities:Terminal.app",
				file: { _type: ClassicyFileSystemEntryFileType.File },
			},
			"trusted",
		);

		// Mac OS 8.1's Easy Open dialog, not an error (fix round 3, R2-2).
		expect(ds.System.Manager.Desktop.errorDialog ?? null).toBeNull();
		expect(ds.System.Manager.Applications.apps["Finder.app"].data).toEqual(
			expect.objectContaining({
				openWith: {
					path: "Macintosh HD:Utilities:Terminal.app",
					kind: `${ClassicyFileSystemEntryFileType.File}|`,
				},
			}),
		);
		expect(
			ds.System.Manager.Applications.apps["Finder.app"].data?.openFiles,
		).toBeUndefined();
	});
});

describe("classicyFinderEventHandler — ClassicyAppFinderOpenFile with an app shortcut", () => {
	const withTVApp = (open: boolean): ClassicyStore => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["TV.app"] = {
			id: "TV.app",
			name: "TV",
			icon: "/icons/tv.png",
			windows: windowsRecord({
				id: "tv_main",
				default: true,
				closed: !open,
				focused: false,
				size: [400, 300] as [number, number],
				position: [0, 0] as [number, number],
				minimumSize: [0, 0] as [number, number],
			}),
			open,
			focused: false,
			data: {},
		};
		return ds;
	};

	const openShortcut = (ds: ClassicyStore, creator?: string) =>
		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFile",
				path: "Macintosh HD:Applications:TV",
				file: {
					_type: ClassicyFileSystemEntryFileType.AppShortcut,
					_icon: "/icons/tv.png",
					...(creator ? { _creator: creator } : {}),
				},
			},
			"trusted",
		);

	it("opens and focuses a closed app", () => {
		const ds = withTVApp(false);

		openShortcut(ds, "TV.app");

		const app = ds.System.Manager.Applications.apps["TV.app"];
		expect(app.open).toBe(true);
		expect(app.focused).toBe(true);
		// Its window reopens as its ClassicyWindow mounts with the app, not
		// before: a record never reads open with nothing on screen (story
		// 0226-a6f, R1). No ClassicyApp is mounted here, so no launch is
		// tracked (nothing would end it).
		expect(listAppWindows(app)[0].closed).toBe(true);
		expect(app.launching).toBeUndefined();
		expect(ds.System.Manager.Desktop.errorDialog).toBeUndefined();
	});

	it("focuses an already-open app and its default window", () => {
		const ds = withTVApp(true);
		ds.System.Manager.Applications.focusedAppId = "Finder.app";

		openShortcut(ds, "TV.app");

		const app = ds.System.Manager.Applications.apps["TV.app"];
		expect(app.focused).toBe(true);
		expect(listAppWindows(app)[0].focused).toBe(true);
		expect(ds.System.Manager.Applications.focusedAppId).toBe("TV.app");
	});

	it("shows an error dialog when the shortcut has no _creator", () => {
		const ds = withTVApp(false);

		openShortcut(ds, undefined);

		expect(ds.System.Manager.Desktop.errorDialog).toEqual({
			message: "The application that created this item could not be found.",
			finder: true,
		});
		expect(ds.System.Manager.Applications.apps["TV.app"].open).toBe(false);
	});

	it("shows an error dialog when the target app is not loaded, without creating a stub", () => {
		const ds = makeStore();

		openShortcut(ds, "Ghost.app");

		expect(ds.System.Manager.Desktop.errorDialog).toEqual({
			message: "The application that created this item could not be found.",
			finder: true,
		});
		expect(ds.System.Manager.Applications.apps["Ghost.app"]).toBeUndefined();
	});
});

describe("classicyFinderEventHandler — ClassicyAppFinderOpenFile (Extension)", () => {
	it("shows the Library error dialog and does not open any app", () => {
		const ds = makeStore();

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderOpenFile",
				file: {
					_type: ClassicyFileSystemEntryFileType.Extension,
					_creator: "ClockExt.app",
				},
				path: "Macintosh HD:System Folder:Extensions:Clock",
			},
			"trusted",
		);

		expect(ds.System.Manager.Desktop.errorDialog).toEqual({
			title: "Library",
			message:
				"This file adds functionality to your computer. It cannot be opened.",
			finder: true,
		});
		expect(ds.System.Manager.Applications.apps["ClockExt.app"]).toBeUndefined();
	});
});

describe("opening a shortcut entry", () => {
	it("routes to the Web Viewer for the classicy disposition", () => {
		const ds = classicyFinderEventHandler(
			makeStore(),
			{
				type: "ClassicyAppFinderOpenFile",
				path: "Macintosh HD:Press Room",
				file: {
					_type: ClassicyFileSystemEntryFileType.Shortcut,
					_url: "/press",
					_openIn: "classicy",
					_label: "Press Room",
				},
			},
			"trusted",
		);
		const app = ds.System.Manager.Applications.apps["WebViewer.app"];
		expect(app.open).toBe(true);
		expect(app.data?.openUrls).toEqual([
			{ url: "/press", title: "Press Room" },
		]);
	});

	it("queues a browser request for the browser-new disposition", () => {
		const ds = classicyFinderEventHandler(
			makeStore(),
			{
				type: "ClassicyAppFinderOpenFile",
				path: "Macintosh HD:Press Room",
				file: {
					_type: ClassicyFileSystemEntryFileType.Shortcut,
					_url: "/press",
					_openIn: "browser-new",
				},
			},
			"trusted",
		);
		expect(ds.System.Manager.Desktop.openUrlRequest).toEqual({
			url: "/press",
			disposition: "browser-new",
		});
	});

	// The entry name is the path's last segment; _label wins when present.
	it("titles the window from the entry name when _label is absent", () => {
		const ds = classicyFinderEventHandler(
			makeStore(),
			{
				type: "ClassicyAppFinderOpenFile",
				path: "Macintosh HD:For Teachers",
				file: {
					_type: ClassicyFileSystemEntryFileType.Shortcut,
					_url: "/teachers",
				},
			},
			"trusted",
		);
		expect(
			ds.System.Manager.Applications.apps["WebViewer.app"].data?.openUrls,
		).toEqual([{ url: "/teachers", title: "For Teachers" }]);
	});

	it("errors on a shortcut with no target", () => {
		const ds = classicyFinderEventHandler(
			makeStore(),
			{
				type: "ClassicyAppFinderOpenFile",
				path: "Macintosh HD:Broken",
				file: { _type: ClassicyFileSystemEntryFileType.Shortcut },
			},
			"trusted",
		);
		// The Finder's own alert, at the Finder's place (review of fix round
		// 4, finding 15).
		expect(ds.System.Manager.Desktop.errorDialog).toEqual({
			message: "The original item for this shortcut could not be found.",
			finder: true,
		});
	});

	// Distinct from "no target" above: _url is present but empty, not missing.
	// The guard checks `!== "string" || === ""`, so this must hit the same
	// error rather than falling through to classicyDesktopEventHandler with an
	// empty url.
	it("errors on a shortcut with an empty-string target", () => {
		const ds = classicyFinderEventHandler(
			makeStore(),
			{
				type: "ClassicyAppFinderOpenFile",
				path: "Macintosh HD:Broken",
				file: { _type: ClassicyFileSystemEntryFileType.Shortcut, _url: "" },
			},
			"trusted",
		);
		expect(ds.System.Manager.Desktop.errorDialog).toEqual({
			message: "The original item for this shortcut could not be found.",
			finder: true,
		});
	});
});

describe("classicyFinderEventHandler — ClassicyAppFinderPathsMoved", () => {
	const finderWindow = (id: string) => ({
		id,
		closed: false,
		focused: false,
		size: [300, 200] as [number, number],
		position: [40, 60] as [number, number],
		minimumSize: [0, 0] as [number, number],
	});

	it("moves open windows, their nested windows and view types with the folder", () => {
		const ds = makeStore();
		const finder = ds.System.Manager.Applications.apps["Finder.app"];
		finder.windows = windowsRecord(
			finderWindow("HD:Docs:Projects"),
			finderWindow("HD:Docs:Projects:2026"),
			finderWindow("HD:Docs"),
		);
		finder.data = {
			openPaths: ["HD:Docs:Projects", "HD:Docs:Projects:2026", "HD:Docs"],
			folderViews: { "HD:Docs:Projects": "list" },
		};

		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderPathsMoved",
				moves: [{ from: "HD:Docs:Projects", to: "HD:Archive:Projects" }],
			},
			"trusted",
		);

		expect(openPaths(ds)).toEqual([
			"HD:Archive:Projects",
			"HD:Archive:Projects:2026",
			"HD:Docs",
		]);
		const ids = listAppWindows(
			ds.System.Manager.Applications.apps["Finder.app"],
		).map((w) => w.id);
		expect(ids).toEqual(
			expect.arrayContaining([
				"HD:Archive:Projects",
				"HD:Archive:Projects:2026",
				"HD:Docs",
			]),
		);
		expect(ids).not.toContain("HD:Docs:Projects");
		const moved = listAppWindows(
			ds.System.Manager.Applications.apps["Finder.app"],
		).find((w) => w.id === "HD:Archive:Projects");
		expect(moved?.position).toEqual([40, 60]);
		expect(
			(
				ds.System.Manager.Applications.apps["Finder.app"].data as {
					folderViews: Record<string, string>;
				}
			).folderViews,
		).toEqual({ "HD:Archive:Projects": "list" });
	});

	it("leaves paths that merely share a prefix alone", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].data = {
			openPaths: ["HD:Docs:Projects 2"],
		};
		classicyFinderEventHandler(
			ds,
			{
				type: "ClassicyAppFinderPathsMoved",
				moves: [{ from: "HD:Docs:Projects", to: "HD:Archive:Projects" }],
			},
			"trusted",
		);
		expect(openPaths(ds)).toEqual(["HD:Docs:Projects 2"]);
	});
});
