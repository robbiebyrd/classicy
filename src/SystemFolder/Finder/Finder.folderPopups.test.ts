import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@/__tests__/test-utils";
import { windowsRecord } from "@/__tests__/windowsRecord";
import type { ClassicyTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	type ActionMessage,
	type ClassicyStore,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppManifest } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { Finder } from "@/SystemFolder/Finder/Finder";
import {
	classicyFinderEventHandler,
	FinderDataSchema,
} from "@/SystemFolder/Finder/FinderContext";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

// The windows' records are what is tested, not what the windows list.
vi.mock("@/SystemFolder/SystemResources/File/ClassicyFileBrowser", () => ({
	ClassicyFileBrowser: () => null,
}));

const APPLICATIONS = "Macintosh HD:Applications";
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
		let ds = reduce(makeStore({ folderPopups: { [NOTES]: true } }), {
			type: "ClassicyAppFinderSetFolderPopup",
			path: DOCUMENTS,
			popup: true,
		});
		expect(finderOf(ds).data?.folderPopups).toEqual({
			[NOTES]: true,
			[DOCUMENTS]: true,
		});

		ds = reduce(ds, {
			type: "ClassicyAppFinderSetFolderPopup",
			path: DOCUMENTS,
			popup: false,
		});
		expect(finderOf(ds).data?.folderPopups).toEqual({ [NOTES]: true });

		ds = reduce(ds, {
			type: "ClassicyAppFinderSetFolderPopup",
			path: NOTES,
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

	it("lists the action in the Finder's manifest", () => {
		const params =
			getAppManifest("Finder.app")?.actions?.ClassicyAppFinderSetFolderPopup
				?.params;
		expect(params?.safeParse({ path: DOCUMENTS, popup: false }).success).toBe(
			true,
		);
		expect(params?.safeParse({ path: DOCUMENTS }).success).toBe(false);
		expect(params?.safeParse({ popup: true }).success).toBe(false);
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

	it("expands an open pop-up folder's window when the folder is opened", () => {
		for (const [type, action] of opens) {
			const ds = reduce(
				makeStore({ folderPopups: { [DOCUMENTS]: true } }, [
					{ id: DOCUMENTS, closed: false, collapsed: true },
				]),
				action,
			);
			expect(getAppWindow(finderOf(ds), DOCUMENTS)?.collapsed, type).toBe(
				false,
			);
		}
	});

	it("leaves the closed tab of a folder that was open already", () => {
		const ds = reduce(
			makeStore(
				{
					openPaths: [DOCUMENTS],
					folderPopups: { [DOCUMENTS]: true, [NOTES]: true },
				},
				[{ id: DOCUMENTS, closed: false, collapsed: true }, closedTab(NOTES)],
			),
			{ type: "ClassicyAppFinderOpenFolders", paths: [DOCUMENTS, NOTES] },
		);
		expect(getAppWindow(finderOf(ds), DOCUMENTS)?.collapsed).toBe(true);
		expect(getAppWindow(finderOf(ds), NOTES)?.collapsed).toBe(false);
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

// The Finder sends its whole list of open folders again as it mounts and
// each time the list changes.
describe("a pop-up folder's closed tab in the mounted Finder", () => {
	const reset = () =>
		act(() => {
			useAppManager.setState(structuredClone(DefaultAppManagerState), true);
		});
	beforeEach(reset);
	afterEach(reset);

	const send = (action: ActionMessage) => act(() => dispatch(action));
	const tabCollapsed = () =>
		getAppWindow(finderOf(useAppManager.getState()), DOCUMENTS)?.collapsed;

	it("stays closed as other folders open and close, and after a reload", () => {
		const { unmount } = render(createElement(Finder));
		send({
			type: "ClassicyAppFinderSetFolderPopup",
			path: DOCUMENTS,
			popup: true,
		});
		send({ type: "ClassicyAppFinderOpenFolder", path: DOCUMENTS });
		expect(tabCollapsed()).toBe(false);
		send({
			type: "ClassicyWindowCollapse",
			app: { id: "Finder.app" },
			window: { id: DOCUMENTS },
		});
		expect(tabCollapsed()).toBe(true);

		send({ type: "ClassicyAppFinderOpenFolder", path: APPLICATIONS });
		expect(tabCollapsed(), "another folder opened").toBe(true);
		send({ type: "ClassicyAppFinderCloseFolder", path: APPLICATIONS });
		expect(tabCollapsed(), "another folder closed").toBe(true);

		unmount();
		render(createElement(Finder));
		expect(tabCollapsed(), "mounted again").toBe(true);

		send({ type: "ClassicyAppFinderOpenFolder", path: DOCUMENTS });
		expect(tabCollapsed(), "opened by the person").toBe(false);
	});
});
