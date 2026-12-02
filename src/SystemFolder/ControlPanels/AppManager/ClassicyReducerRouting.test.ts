import { describe, expect, it, vi } from "vitest";
import type { ClassicyTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { classicyDesktopStateEventReducer } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
// Side-effect imports: register app plugins so ClassicyAppFinder* and
// ClassicyAppMoviePlayer* events are handled by classicyDesktopStateEventReducer.
import "@/SystemFolder/Finder/FinderContext";
import "@/SystemFolder/QuickTime/MoviePlayer/MoviePlayerContext";
import { windowsRecord } from "@/__tests__/windowsRecord";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

vi.mock("@img/icons/system/quicktime/player.png", () => ({
	default: "player-icon.png",
}));
vi.mock("@img/icons/system/macos.png", () => ({ default: "macos-icon.png" }));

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

// ─── ClassicyWindow* prefix routing ──────────────────────────────────────────

describe("prefix routing: ClassicyWindow*", () => {
	it("ClassicyWindowFocus routes to window handler — target window becomes focused", () => {
		const ds = makeStore();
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

	it("ClassicyWindowClose routes to window handler — target window is marked closed", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["Finder.app"].windows = windowsRecord({
			id: "w1",
			closed: false,
			focused: true,
			size: [400, 300],
			position: [0, 0],
			minimumSize: [100, 100],
		});

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyWindowClose",
			app: { id: "Finder.app" },
			window: { id: "w1" },
		});

		const w1 = getAppWindow(
			result.System.Manager.Applications.apps["Finder.app"],
			"w1",
		);
		expect(w1?.closed).toBe(true);
	});
});

// ─── ClassicyDesktop* prefix routing ─────────────────────────────────────────

describe("prefix routing: ClassicyDesktop*", () => {
	it("ClassicyDesktopStop routes to desktop handler — selectBox is reset", () => {
		const ds = makeStore();
		ds.System.Manager.Desktop.selectBox = {
			size: [200, 150],
			start: [50, 60],
			active: true,
		};

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyDesktopStop",
		});

		expect(result.System.Manager.Desktop.selectBox.active).toBe(false);
		expect(result.System.Manager.Desktop.selectBox.size).toEqual([0, 0]);
		expect(result.System.Manager.Desktop.selectBox.start).toEqual([0, 0]);
	});

	it("ClassicyDesktopSetBalloonHelp routes to desktop handler — disableBalloonHelp is updated", () => {
		const ds = makeStore();

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyDesktopSetBalloonHelp",
			disableBalloonHelp: true,
		});

		expect(result.System.Manager.Desktop.disableBalloonHelp).toBe(true);
	});

	it("ClassicyDesktopFileSystemVersionBump routes to desktop handler — fsVersion increments", () => {
		const ds = makeStore();

		const once = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyDesktopFileSystemVersionBump",
		});
		expect(once.System.Manager.Desktop.fsVersion).toBe(1);

		const twice = classicyDesktopStateEventReducer(once, {
			type: "ClassicyDesktopFileSystemVersionBump",
		});
		expect(twice.System.Manager.Desktop.fsVersion).toBe(2);
	});

	it("ClassicyDesktopDriveSetupInitialize records a request and bumps the id", () => {
		const ds = makeStore();
		const next = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyDesktopDriveSetupInitialize",
			drive: "Macintosh HD",
		});
		expect(next.System.Manager.Desktop.driveSetupRequest).toEqual({
			action: "initialize",
			drive: "Macintosh HD",
		});
		expect(next.System.Manager.Desktop.driveSetupRequestId).toBe(1);
	});

	it("Sync and Backup set their action and each bump the id", () => {
		let ds = makeStore();
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyDesktopDriveSetupSync",
			drive: "Macintosh HD",
		});
		expect(ds.System.Manager.Desktop.driveSetupRequest?.action).toBe("sync");
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyDesktopDriveSetupBackup",
			drive: "Macintosh HD",
		});
		expect(ds.System.Manager.Desktop.driveSetupRequest?.action).toBe("backup");
		expect(ds.System.Manager.Desktop.driveSetupRequestId).toBe(2);
	});

	it("ClearRequest nulls the pending request", () => {
		let ds = makeStore();
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyDesktopDriveSetupInitialize",
			drive: "Macintosh HD",
		});
		ds = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyDesktopDriveSetupClearRequest",
		});
		expect(ds.System.Manager.Desktop.driveSetupRequest).toBeNull();
	});
});

// ─── ClassicyDesktopIcon* prefix routing ─────────────────────────────────────

describe("prefix routing: ClassicyDesktopIcon*", () => {
	it("ClassicyDesktopIconFocus routes to icon handler — selectedIcons contains the target icon", () => {
		const ds = makeStore();

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyDesktopIconFocus",
			iconId: "HardDrive",
		});

		expect(result.System.Manager.Desktop.selectedIcons).toEqual(["HardDrive"]);
	});

	it("ClassicyDesktopIconClearFocus routes to icon handler — selectedIcons is emptied", () => {
		const ds = makeStore();
		ds.System.Manager.Desktop.selectedIcons = ["HardDrive"];

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyDesktopIconClearFocus",
		});

		expect(result.System.Manager.Desktop.selectedIcons).toEqual([]);
	});
});

// ─── ClassicyApp* prefix routing ─────────────────────────────────────────────

describe("prefix routing: ClassicyApp*", () => {
	it("ClassicyAppOpen routes to app handler — app is registered as open", () => {
		const ds = makeStore();

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppOpen",
			app: { id: "Calculator.app", name: "Calculator", icon: "calc.png" },
		});

		expect(
			result.System.Manager.Applications.apps["Calculator.app"],
		).toBeDefined();
		expect(result.System.Manager.Applications.apps["Calculator.app"].open).toBe(
			true,
		);
	});

	it("ClassicyAppClose routes to app handler — app is marked as closed", () => {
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

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppClose",
			app: { id: "Notes.app" },
		});

		expect(result.System.Manager.Applications.apps["Notes.app"].open).toBe(
			false,
		);
		expect(result.System.Manager.Applications.apps["Notes.app"].focused).toBe(
			false,
		);
	});
});

// ─── ClassicyManagerDateTime* prefix routing ─────────────────────────────────

describe("prefix routing: ClassicyManagerDateTime*", () => {
	it("ClassicyManagerDateTimeSet routes to datetime handler — dateTime is updated", () => {
		const ds = makeStore();
		const newDate = new Date("2024-06-15T12:00:00.000Z");

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyManagerDateTimeSet",
			dateTime: newDate,
		});

		expect(result.System.Manager.DateAndTime.dateTime).toBe(
			newDate.toISOString(),
		);
	});

	it("ClassicyManagerDateTimeTZSet routes to datetime handler — timeZoneOffset is updated", () => {
		const ds = makeStore();

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyManagerDateTimeTZSet",
			tzOffset: "-5",
		});

		expect(result.System.Manager.DateAndTime.timeZoneOffset).toBe("-5");
	});
});

// ─── ClassicyAppFinderOpenFile cross-app routing ──────────────────────────────

describe("ClassicyAppFinderOpenFile cross-app orchestration", () => {
	it("opens MoviePlayer and sets document URL for a valid QuickTime document", () => {
		const ds = makeStore();
		const doc = {
			url: "https://example.com/movie.mp4",
			name: "My Movie",
			type: "video",
		};

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_creator: "QuickTime",
				_data: JSON.stringify(doc),
			},
		});

		expect(
			result.System.Manager.Applications.apps["MoviePlayer.app"],
		).toBeDefined();
		expect(
			result.System.Manager.Applications.apps["MoviePlayer.app"].open,
		).toBe(true);
	});

	it("opens MoviePlayer when _data is already a parsed object (not a JSON string)", () => {
		const ds = makeStore();
		const doc = {
			url: "https://example.com/audio.mp3",
			name: "My Audio",
			type: "audio",
		};

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_creator: "QuickTime",
				_data: doc,
			},
		});

		expect(
			result.System.Manager.Applications.apps["MoviePlayer.app"],
		).toBeDefined();
		expect(
			result.System.Manager.Applications.apps["MoviePlayer.app"].open,
		).toBe(true);
	});

	it("does NOT open MoviePlayer when file has no _creator field", () => {
		const ds = makeStore();

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_data: JSON.stringify({
					url: "https://example.com/movie.mp4",
					name: "Movie",
					type: "video",
				}),
			},
		});

		expect(
			result.System.Manager.Applications.apps["MoviePlayer.app"],
		).toBeUndefined();
	});

	it("does NOT open MoviePlayer when _data URL is not a valid http/https URL", () => {
		const ds = makeStore();

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_creator: "QuickTime",
				_data: JSON.stringify({
					url: "javascript:alert(1)",
					name: "Evil",
					type: "video",
				}),
			},
		});

		expect(
			result.System.Manager.Applications.apps["MoviePlayer.app"],
		).toBeUndefined();
	});

	it("does NOT open MoviePlayer when _data is malformed JSON", () => {
		const ds = makeStore();

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_creator: "QuickTime",
				_data: "{ this is not valid json",
			},
		});

		expect(
			result.System.Manager.Applications.apps["MoviePlayer.app"],
		).toBeUndefined();
	});

	it("does NOT open MoviePlayer when file is missing entirely", () => {
		const ds = makeStore();

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
		});

		expect(
			result.System.Manager.Applications.apps["MoviePlayer.app"],
		).toBeUndefined();
	});
});

// ─── ClassicyAppFinderOpenFile file-type routing ─────────────────────────────

describe("ClassicyAppFinderOpenFile file-type routing", () => {
	it("routes a TextFile to the default handler app via generic OpenFile", () => {
		const ds = makeStore();
		// Register SimpleText as the handler for text_file
		ds.System.Manager.Applications.apps["SimpleText.app"] = {
			id: "SimpleText.app",
			name: "SimpleText",
			icon: "",
			open: false,
			windows: {},
			data: {},
		};
		ds.System.Manager.Applications.fileTypeHandlers[
			ClassicyFileSystemEntryFileType.TextFile
		] = "SimpleText.app";

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_type: ClassicyFileSystemEntryFileType.TextFile,
				_data: "Hello world",
			},
			path: "Macintosh HD:Documents:Read Me.txt",
		});

		const app = result.System.Manager.Applications.apps["SimpleText.app"];
		expect(app.open).toBe(true);
		expect(app.data?.openFiles).toEqual(["Macintosh HD:Documents:Read Me.txt"]);
	});

	it("routes a Markdown file to the default handler app", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.apps["SimpleText.app"] = {
			id: "SimpleText.app",
			name: "SimpleText",
			icon: "",
			open: false,
			windows: {},
			data: {},
		};
		ds.System.Manager.Applications.fileTypeHandlers[
			ClassicyFileSystemEntryFileType.Markdown
		] = "SimpleText.app";

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_type: ClassicyFileSystemEntryFileType.Markdown,
				_data: "# Hello",
			},
			path: "Macintosh HD:Documents:Notes.md",
		});

		const app = result.System.Manager.Applications.apps["SimpleText.app"];
		expect(app.open).toBe(true);
		expect(app.data?.openFiles).toEqual(["Macintosh HD:Documents:Notes.md"]);
	});

	// No application opens a type the Finder still holds (every type's
	// default handler), or whose application is gone: the Finder asks which
	// application to open it with, as Mac OS 8.1's Easy Open did (fix round 3
	// of the feature-review integration, R2-2). It used to queue the file on
	// its own record, which drew a stub window showing the path.
	it("asks which application to open it with when no specific handler is registered", () => {
		const ds = makeStore();

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_type: ClassicyFileSystemEntryFileType.File,
				_data: "some data",
			},
			path: "Macintosh HD:Library:Extensions",
		});

		const finder = result.System.Manager.Applications.apps["Finder.app"];
		expect(finder.data?.openWith).toEqual({
			path: "Macintosh HD:Library:Extensions",
			kind: `${ClassicyFileSystemEntryFileType.File}|`,
		});
		expect(finder.data?.openFiles).toBeUndefined();
	});

	it("asks when fileTypeHandlers points at a missing app", () => {
		const ds = makeStore();
		ds.System.Manager.Applications.fileTypeHandlers[
			ClassicyFileSystemEntryFileType.TextFile
		] = "Ghost.app";

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_type: ClassicyFileSystemEntryFileType.TextFile,
				_data: "Hello world",
			},
			path: "Macintosh HD:Documents:Read Me.txt",
		});

		const finder = result.System.Manager.Applications.apps["Finder.app"];
		expect(finder.data?.openWith).toEqual({
			path: "Macintosh HD:Documents:Read Me.txt",
			kind: `${ClassicyFileSystemEntryFileType.TextFile}|`,
		});
		expect(finder.data?.openFiles).toBeUndefined();
		expect(result.System.Manager.Desktop.errorDialog ?? null).toBeNull();
	});

	it("asks, rather than refusing, when the Finder no longer claims the file type", () => {
		const ds = makeStore();
		// Point the handler at a non-existent app
		ds.System.Manager.Applications.fileTypeHandlers[
			ClassicyFileSystemEntryFileType.TextFile
		] = "Ghost.app";
		// Finder no longer claims to handle text files
		ds.System.Manager.Applications.apps["Finder.app"].handlesFileTypes = (
			ds.System.Manager.Applications.apps["Finder.app"].handlesFileTypes ?? []
		).filter((t) => t !== ClassicyFileSystemEntryFileType.TextFile);

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_type: ClassicyFileSystemEntryFileType.TextFile,
				_data: "Hello world",
			},
			path: "Macintosh HD:Documents:Read Me.txt",
		});

		expect(result.System.Manager.Desktop.errorDialog ?? null).toBeNull();
		const finder = result.System.Manager.Applications.apps["Finder.app"];
		expect(finder.data?.openWith).toEqual({
			path: "Macintosh HD:Documents:Read Me.txt",
			kind: `${ClassicyFileSystemEntryFileType.TextFile}|`,
		});
		expect(finder.data?.openFiles ?? []).not.toContain(
			"Macintosh HD:Documents:Read Me.txt",
		);
	});

	it("prefers QuickTime _creator routing over file-type routing", () => {
		const ds = makeStore();

		const result = classicyDesktopStateEventReducer(ds, {
			type: "ClassicyAppFinderOpenFile",
			file: {
				_type: ClassicyFileSystemEntryFileType.File,
				_creator: "QuickTime",
				_data: JSON.stringify({
					url: "https://example.com/video.mp4",
					name: "Video",
					type: "video",
				}),
			},
			path: "Macintosh HD:Videos:video.mp4",
		});

		// QuickTime routing should take priority — MoviePlayer opens, NOT the file-type handler
		expect(
			result.System.Manager.Applications.apps["MoviePlayer.app"],
		).toBeDefined();
		expect(
			result.System.Manager.Applications.apps["MoviePlayer.app"].open,
		).toBe(true);
		// Finder (file-type default) should NOT have the path in openFiles
		expect(
			result.System.Manager.Applications.apps["Finder.app"].data?.openFiles,
		).toBeUndefined();
	});
});

// ─── Default / unknown action routing ────────────────────────────────────────

describe("default routing: unknown action types", () => {
	it("returns state reference unchanged for an unrecognized action", () => {
		const ds = makeStore();
		const result = classicyDesktopStateEventReducer(ds, {
			type: "SomeCompletelyUnknownAction",
		});
		expect(result).toBe(ds);
	});

	it("emits console.warn for unhandled actions in non-production environment", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		const ds = makeStore();

		classicyDesktopStateEventReducer(ds, { type: "UnrecognizedPrefixXYZ" });

		expect(warnSpy).toHaveBeenCalledWith(
			expect.stringContaining("Unhandled action type"),
			expect.objectContaining({ type: "UnrecognizedPrefixXYZ" }),
		);
		warnSpy.mockRestore();
	});
});
