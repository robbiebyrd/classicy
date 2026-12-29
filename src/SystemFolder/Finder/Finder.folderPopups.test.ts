import { describe, expect, it } from "vitest";
import { windowsRecord } from "@/__tests__/windowsRecord";
import type { ClassicyTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import type {
	ActionMessage,
	ClassicyStore,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	classicyFinderEventHandler,
	FinderDataSchema,
} from "@/SystemFolder/Finder/FinderContext";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

const DOCUMENTS = "Macintosh HD:Documents";
const NOTES = "Macintosh HD:Documents:Notes";

/** A store holding what the Finder's reducer reads, with `data` and `windows`. */
function makeStore(
	data: Record<string, unknown> = {},
	windows: { id: string; closed: boolean; collapsed: boolean }[] = [],
): ClassicyStore {
	return {
		System: {
			Manager: {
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
							windows: windowsRecord(...windows),
							open: true,
							focused: true,
							noDesktopIcon: true,
							data,
						},
					},
					fileTypeHandlers: {},
				},
				Appearance: {
					packageId: "platinum",
					availableThemes: [],
					activeTheme: {} as ClassicyTheme,
				},
			},
		},
	} as unknown as ClassicyStore;
}

const finderOf = (ds: ClassicyStore) =>
	ds.System.Manager.Applications.apps["Finder.app"];

const reduce = (ds: ClassicyStore, action: ActionMessage) =>
	classicyFinderEventHandler(ds, action, "trusted");

/** What Close All Windows leaves of a closed tab. */
const closedTab = (id: string) => ({ id, closed: true, collapsed: true });

describe("the Finder's pop-up folders", () => {
	it("adds and removes a pop-up folder", () => {
		let ds = reduce(makeStore(), {
			type: "ClassicyAppFinderSetFolderPopup",
			path: DOCUMENTS,
			popup: true,
		});
		expect(finderOf(ds).data?.folderPopups).toEqual({ [DOCUMENTS]: true });

		ds = reduce(ds, {
			type: "ClassicyAppFinderSetFolderPopup",
			path: DOCUMENTS,
			popup: false,
		});
		expect(finderOf(ds).data?.folderPopups).toEqual({});
	});

	it("ignores a bad action", () => {
		for (const bad of [
			{ popup: true },
			{ path: NOTES, popup: "yes" },
			{ path: NOTES },
		]) {
			const folderPopups = { [DOCUMENTS]: true };
			const ds = reduce(makeStore({ openPaths: [DOCUMENTS], folderPopups }), {
				type: "ClassicyAppFinderSetFolderPopup",
				...bad,
			});
			expect(finderOf(ds).data).toEqual({
				openPaths: [DOCUMENTS],
				folderPopups: { [DOCUMENTS]: true },
			});
			expect(finderOf(ds).data?.folderPopups).toBe(folderPopups);
		}
	});

	it("carries a pop-up folder to its new path", () => {
		const ds = reduce(
			makeStore({ folderPopups: { [DOCUMENTS]: true, [NOTES]: true } }),
			{
				type: "ClassicyAppFinderPathsMoved",
				moves: [{ from: DOCUMENTS, to: "Macintosh HD:Papers" }],
			},
		);
		expect(finderOf(ds).data?.folderPopups).toEqual({
			"Macintosh HD:Papers": true,
			"Macintosh HD:Papers:Notes": true,
		});
	});

	it("accepts the map in the Finder's data schema", () => {
		expect(
			FinderDataSchema.parse({ folderPopups: { "a:b": true } }).folderPopups,
		).toEqual({ "a:b": true });
		expect(
			FinderDataSchema.safeParse({ folderPopups: { "a:b": false } }).success,
		).toBe(false);
	});

	const opens: [string, ActionMessage][] = [
		[
			"ClassicyAppFinderOpenFolder",
			{ type: "ClassicyAppFinderOpenFolder", path: DOCUMENTS },
		],
		[
			"ClassicyAppFinderOpenFolders",
			{ type: "ClassicyAppFinderOpenFolders", paths: [DOCUMENTS] },
		],
		[
			"ClassicyAppFinderRevealItem",
			{ type: "ClassicyAppFinderRevealItem", path: `${DOCUMENTS}:Read Me` },
		],
		// A folder sent as a file to open: the reducer opens it as
		// ClassicyAppFinderOpenFolder does.
		[
			"ClassicyAppFinderOpenFile",
			{
				type: "ClassicyAppFinderOpenFile",
				path: DOCUMENTS,
				file: { _type: ClassicyFileSystemEntryFileType.Directory },
			},
		],
	];

	it("opens a closed pop-up folder's window when the folder is opened", () => {
		for (const [type, action] of opens) {
			const ds = reduce(
				makeStore({ folderPopups: { [DOCUMENTS]: true } }, [
					closedTab(DOCUMENTS),
				]),
				action,
			);
			const record = getAppWindow(finderOf(ds), DOCUMENTS);
			expect(record?.collapsed, type).toBe(false);
			// The window clears `closed` itself, as it mounts.
			expect(record?.closed, type).toBe(true);
		}
	});

	it("leaves a collapsed window of another folder as it was", () => {
		for (const [type, action] of opens) {
			const ds = reduce(
				makeStore({ folderPopups: { [NOTES]: true } }, [closedTab(DOCUMENTS)]),
				action,
			);
			expect(getAppWindow(finderOf(ds), DOCUMENTS)?.collapsed, type).toBe(true);
		}
	});
});
