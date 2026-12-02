import {
	act,
	cleanup,
	fireEvent,
	render,
	waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { activateTestWindowsKeysPackage } from "@/__tests__/testWindowsKeysPackage";
import {
	dispatch,
	sanitizeStateForPersistence,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	FINDER_CONTROL_PANEL_WINDOW_ID,
	FINDER_MY_COMPUTER_WINDOW_ID,
	isClassicyFinderShellFolderWindowId,
} from "@/SystemFolder/Finder/FinderShellFolderIds";
import {
	classicyControlPanelFolderItems,
	classicyFinderShowsMyComputer,
	classicyMyComputerItems,
} from "@/SystemFolder/Finder/FinderShellFolders";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { CLASSICY_START_MENU_CONTROL_PANEL_PREFIX } from "@/SystemFolder/SystemResources/Taskbar/ClassicyStartMenuItems.internal";

// My Computer and its Control Panel (Windows 98 SE's shell folders): Finder
// windows that stand for no path, shown only under a package that shows the
// startup disk as My Computer (`desktopIcons.startupDisk`).
const captured: Record<string, { title?: string; icon?: string } | undefined> =
	{};

vi.mock("@/SystemFolder/SystemResources/Window/ClassicyWindow", () => ({
	ClassicyWindow: ({
		id,
		title,
		icon,
		header,
		children,
	}: {
		id: string;
		title?: string;
		icon?: string;
		header?: ReactNode;
		children?: ReactNode;
	}) => {
		captured[id] = { title, icon };
		return (
			<div data-testid={`classicy-window-${id}`}>
				<div data-testid={`header-${id}`}>{header}</div>
				{children}
			</div>
		);
	},
}));

vi.mock("@/SystemFolder/SystemResources/File/ClassicyFileBrowser", () => ({
	ClassicyFileBrowser: () => null,
}));

import { Finder } from "./Finder";

const MY_COMPUTER_ICON = "/icons/my-computer.png";

const showsMyComputer = () =>
	activateTestWindowsKeysPackage(
		{},
		{
			desktopIcons: {
				startupDisk: { name: "My Computer", icon: MY_COMPUTER_ICON },
			},
		},
	);

const finderData = () =>
	useAppManager.getState().System.Manager.Applications.apps["Finder.app"]
		?.data as Record<string, unknown> | undefined;

const windowEl = (id: string) =>
	document.querySelector(`[data-testid="classicy-window-${id}"]`);

const iconNames = (id: string) =>
	Array.from(windowEl(id)?.querySelectorAll(".classicyIcon") ?? []).map(
		(icon) => icon.querySelector("img")?.getAttribute("alt"),
	);

const iconNamed = (id: string, name: string) =>
	Array.from(windowEl(id)?.querySelectorAll(".classicyIcon") ?? []).find(
		(icon) => icon.querySelector("img")?.getAttribute("alt") === name,
	) as HTMLElement | undefined;

let restore: (() => void) | undefined;

afterEach(() => {
	cleanup();
	for (const folder of ["myComputer", "controlPanel"])
		act(() => dispatch({ type: "ClassicyAppFinderCloseShellFolder", folder }));
	act(() =>
		dispatch({ type: "ClassicyAppFinderCloseFolder", path: "Macintosh HD" }),
	);
	restore?.();
	restore = undefined;
	for (const key of Object.keys(captured)) delete captured[key];
});

describe("My Computer's items", () => {
	it("lists the drives in the tree's order, never the Trash, then Control Panel", () => {
		const fs = new ClassicyFileSystem("myComputerItemsTest");
		fs.mkDir("Trash");
		const items = classicyMyComputerItems(fs, "/cp.png", () => "/drive.png");
		const drives = Object.keys(fs.filterByType("", "drive"));
		expect(drives.length).toBeGreaterThan(0);
		expect(items.map((item) => item.name)).toEqual([
			...drives,
			"Control Panel",
		]);
		expect(items.at(-1)).toMatchObject({
			kind: "folder",
			icon: "/cp.png",
			open: {
				type: "ClassicyAppFinderOpenShellFolder",
				folder: "controlPanel",
			},
		});
		expect(items[0]).toMatchObject({
			kind: "drive",
			path: drives[0],
			open: { type: "ClassicyAppFinderOpenFolder", path: drives[0] },
		});
	});

	it("lists Start ▸ Settings ▸ Control Panel's entries, each opening its panel", () => {
		const items = classicyControlPanelFolderItems(
			[
				{
					id: `${CLASSICY_START_MENU_CONTROL_PANEL_PREFIX}Sound.app`,
					title: "Sounds",
					image: "/sound.png",
					event: "ClassicyAppOpen",
					eventData: { app: { id: "Sound.app", name: "Sound" } },
				},
				{ id: "spacer" },
			],
			CLASSICY_START_MENU_CONTROL_PANEL_PREFIX,
		);
		expect(items).toEqual([
			{
				id: "panel:Sound.app",
				name: "Sounds",
				icon: "/sound.png",
				kind: "controlPanel",
				appId: "Sound.app",
				open: {
					type: "ClassicyAppOpen",
					app: { id: "Sound.app", name: "Sound" },
				},
			},
		]);
	});
});

describe("ClassicyAppFinderOpenShellFolder", () => {
	it("changes nothing under a package that declares no startup disk", () => {
		render(<Finder />);
		expect(classicyFinderShowsMyComputer()).toBe(false);
		act(() =>
			dispatch({
				type: "ClassicyAppFinderOpenShellFolder",
				folder: "myComputer",
			}),
		);
		expect(finderData()?.shellFolders).toBeUndefined();
		expect(windowEl(FINDER_MY_COMPUTER_WINDOW_ID)).toBeNull();
	});

	it("opens My Computer, titled and drawn as the package shows the startup disk", async () => {
		restore = showsMyComputer();
		render(<Finder />);
		act(() =>
			dispatch({
				type: "ClassicyAppFinderOpenShellFolder",
				folder: "myComputer",
			}),
		);
		expect(finderData()?.shellFolders).toEqual(["myComputer"]);
		await waitFor(() =>
			expect(captured[FINDER_MY_COMPUTER_WINDOW_ID]).toBeDefined(),
		);
		expect(captured[FINDER_MY_COMPUTER_WINDOW_ID]).toEqual({
			title: "My Computer",
			icon: MY_COMPUTER_ICON,
		});
		const names = iconNames(FINDER_MY_COMPUTER_WINDOW_ID);
		expect(names).toContain("Macintosh HD");
		expect(names.at(-1)).toBe("Control Panel");
		expect(names).not.toContain("Trash");
		// Explorer's status bar: the objects and the zone.
		const parts = Array.from(
			document.querySelectorAll(
				`[data-testid="header-${FINDER_MY_COMPUTER_WINDOW_ID}"] .classicyWindowStatusPart`,
			),
		).map((part) => part.textContent);
		expect(parts[0]).toBe(`${names.length} object(s)`);
		expect(parts[2]).toBe("My Computer");
	});

	it("opens a drive's own window, and Control Panel's, from My Computer", async () => {
		restore = showsMyComputer();
		render(<Finder />);
		act(() =>
			dispatch({
				type: "ClassicyAppFinderOpenShellFolder",
				folder: "myComputer",
			}),
		);
		await waitFor(() =>
			expect(
				iconNamed(FINDER_MY_COMPUTER_WINDOW_ID, "Macintosh HD"),
			).toBeDefined(),
		);
		fireEvent.doubleClick(
			iconNamed(FINDER_MY_COMPUTER_WINDOW_ID, "Macintosh HD") as HTMLElement,
		);
		expect(finderData()?.openPaths).toContain("Macintosh HD");

		fireEvent.doubleClick(
			iconNamed(FINDER_MY_COMPUTER_WINDOW_ID, "Control Panel") as HTMLElement,
		);
		expect(finderData()?.shellFolders).toEqual(["myComputer", "controlPanel"]);
		await waitFor(() =>
			expect(captured[FINDER_CONTROL_PANEL_WINDOW_ID]?.title).toBe(
				"Control Panel",
			),
		);
	});

	it("closes a shell folder's window and forgets it", () => {
		restore = showsMyComputer();
		render(<Finder />);
		act(() =>
			dispatch({
				type: "ClassicyAppFinderOpenShellFolder",
				folder: "controlPanel",
			}),
		);
		act(() =>
			dispatch({
				type: "ClassicyAppFinderCloseShellFolder",
				folder: "controlPanel",
			}),
		);
		expect(finderData()?.shellFolders).toBeUndefined();
	});

	it("draws no shell folder once the package no longer shows My Computer", async () => {
		restore = showsMyComputer();
		render(<Finder />);
		act(() =>
			dispatch({
				type: "ClassicyAppFinderOpenShellFolder",
				folder: "myComputer",
			}),
		);
		await waitFor(() =>
			expect(windowEl(FINDER_MY_COMPUTER_WINDOW_ID)).not.toBeNull(),
		);
		restore();
		restore = undefined;
		await waitFor(() =>
			expect(windowEl(FINDER_MY_COMPUTER_WINDOW_ID)).toBeNull(),
		);
	});

	it("is session state: never persisted, nor its windows' records", () => {
		restore = showsMyComputer();
		render(<Finder />);
		act(() =>
			dispatch({
				type: "ClassicyAppFinderOpenShellFolder",
				folder: "myComputer",
			}),
		);
		const saved = sanitizeStateForPersistence(useAppManager.getState());
		const finder = saved.System.Manager.Applications.apps["Finder.app"];
		expect(
			(finder.data as Record<string, unknown>).shellFolders,
		).toBeUndefined();
		expect(getAppWindow(finder, FINDER_MY_COMPUTER_WINDOW_ID)).toBeUndefined();
		expect(
			isClassicyFinderShellFolderWindowId(FINDER_MY_COMPUTER_WINDOW_ID),
		).toBe(true);
		expect(isClassicyFinderShellFolderWindowId("Macintosh HD")).toBe(false);
	});
});
