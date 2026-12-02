// Windows 98's Find: All Files on a whole desktop (finder round 5): under a
// package whose layout says `find.window: "filesOrFolders"`, Find File is
// Start ▸ Find ▸ Files or Folders…, F3 and the Start button's Find..., one
// window with Name & Location, Date and Advanced, Find Now, Stop and New
// Search, and the results under "n file(s) found". Mac OS 8.1's Find File
// stays under every other package.
import "@/__tests__/withPlatinum";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	registerTestTaskbarPackage,
	TEST_TASKBAR_LAYOUT,
} from "@/__tests__/testTaskbarPackage";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import type * as SearchModule from "@/SystemFolder/FindFile/ClassicyFindFileSearch";
import {
	registerClassicyFindSource,
	unregisterClassicyFindSource,
} from "@/SystemFolder/FindFile/ClassicyFindSources";
import {
	FIND_FILE_APP_ID,
	FIND_FILE_WINDOW_ID,
} from "@/SystemFolder/FindFile/FindFileContext";
import { classicyFindFilesKeyTarget } from "@/SystemFolder/FindFile/useClassicyFindFilesKey.internal";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { classicyStartMenuItems } from "@/SystemFolder/SystemResources/Taskbar/ClassicyStartMenuItems.internal";
import { classicyStartButtonMenuItems } from "@/SystemFolder/SystemResources/Taskbar/ClassicyTaskbar";

const searches = vi.hoisted(() => ({
	files: undefined as Promise<unknown> | undefined,
}));
vi.mock(
	"@/SystemFolder/FindFile/ClassicyFindFileSearch",
	async (importOriginal) => {
		const actual = await importOriginal<typeof SearchModule>();
		return {
			...actual,
			searchClassicyFileSystem: (
				...args: Parameters<typeof actual.searchClassicyFileSystem>
			) => {
				const search = actual.searchClassicyFileSystem(...args);
				searches.files = search;
				return search;
			},
		};
	},
);

const searchEnds = () =>
	act(async () => {
		await searches.files?.catch(() => {});
	});

const PACKAGE_ID = "test-find-files";
const findFile = () =>
	useAppManager.getState().System.Manager.Applications.apps[FIND_FILE_APP_ID];

const findWindow = () =>
	document
		.querySelector<HTMLElement>(`[id$="${FIND_FILE_WINDOW_ID}"]`)
		?.closest<HTMLElement>(".classicyWindow");

const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop controlStrip={false} />
		</ClassicyAppManagerProvider>,
	);

const openFind = async (lookIn?: string) => {
	act(() => {
		dispatch({
			type: "ClassicyAppFindFileShowFind",
			...(lookIn ? { lookIn } : {}),
		});
	});
	await waitFor(() => expect(findWindow()).toBeTruthy());
	return findWindow() as HTMLElement;
};

const setField = (id: string, value: string) => {
	const field = document.getElementById(id) as HTMLInputElement;
	fireEvent.change(field, { target: { value } });
};

describe("Find: All Files under a package that asks for it", {
	timeout: 30_000,
}, () => {
	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
		searches.files = undefined;
		registerTestTaskbarPackage(
			{ ...TEST_TASKBAR_LAYOUT, find: { window: "filesOrFolders" } },
			PACKAGE_ID,
		);
		act(() =>
			dispatch({
				type: "ClassicyDesktopChangeAppearancePackage",
				packageId: PACKAGE_ID,
			}),
		);
		const fs = new ClassicyFileSystem();
		fs.writeFile("Macintosh HD:Find Test:Projects:Plan.txt", "a Big plan", {
			_type: ClassicyFileSystemEntryFileType.TextFile,
		});
		fs.writeFile("Macintosh HD:Find Test:Notes.txt", "notes", {
			_type: ClassicyFileSystemEntryFileType.TextFile,
		});
	});

	afterEach(() => {
		cleanup();
		act(() =>
			dispatch({
				type: "ClassicyDesktopChangeAppearancePackage",
				packageId: "platinum",
			}),
		);
	});

	it("opens Windows 98's window: its title, pages, buttons and animation, and no Mac Find", async () => {
		renderDesktop();
		const win = await openFind();
		expect(within(win).getByText("Find: All Files")).toBeInTheDocument();
		for (const tab of ["Name & Location", "Date", "Advanced"])
			expect(within(win).getByRole("tab", { name: tab })).toBeInTheDocument();
		for (const button of ["Find Now", "Stop", "New Search", "Browse..."])
			expect(
				within(win).getByRole("button", { name: button }),
			).toBeInTheDocument();
		expect(within(win).getByRole("button", { name: "Stop" })).toBeDisabled();
		expect(
			win.querySelector('[data-classicy-part="find-animation"]'),
		).toBeTruthy();
		expect(within(win).getByLabelText("Include subfolders")).toBeChecked();
		// Not Mac OS 8.1's Find File: no criteria rows, no Items Found.
		expect(
			document.getElementById("classicy-find-file-row-0-value"),
		).toBeNull();
		// Not an Apple menu item, so Start ▸ Settings ▸ Control Panel lists
		// it not.
		expect(
			useAppManager
				.getState()
				.System.Manager.Desktop.systemMenu.some((i) =>
					i?.id?.endsWith(FIND_FILE_APP_ID),
				),
		).toBe(false);
	});

	it("titles itself by what Named and Containing text ask for", async () => {
		renderDesktop();
		const win = await openFind();
		setField(`${FIND_FILE_APP_ID}_named`, "plan");
		await waitFor(() =>
			expect(
				within(win).getByText("Find: Files named plan"),
			).toBeInTheDocument(),
		);
		setField(`${FIND_FILE_APP_ID}_containing`, "big");
		await waitFor(() =>
			expect(
				within(win).getByText("Find: Files named plan containing text big"),
			).toBeInTheDocument(),
		);
	});

	it("finds by wildcard name under a folder's subfolders, and lists Name, In Folder, Size, Type and Modified under its count", async () => {
		renderDesktop();
		const win = await openFind("Macintosh HD:Find Test");
		setField(`${FIND_FILE_APP_ID}_named`, "*.txt");
		fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
		await searchEnds();
		await waitFor(() =>
			expect(screen.getAllByText("2 file(s) found")[0]).toBeInTheDocument(),
		);
		expect(screen.getAllByText("Monitoring New Items")[0]).toBeInTheDocument();
		const shown = findWindow() as HTMLElement;
		const headers = Array.from(shown.querySelectorAll("thead th")).map((th) =>
			th.textContent?.replace("Up Arrow", "").trim(),
		);
		expect(headers.slice(0, 5)).toEqual([
			"Name",
			"In Folder",
			"Size",
			"Type",
			"Modified",
		]);
		const row = shown.querySelector(
			'tr[data-row-id="Macintosh HD:Find Test:Projects:Plan.txt"]',
		) as HTMLElement;
		expect(row).toBeTruthy();
		expect(row.textContent).toContain("Macintosh HD:Find Test:Projects");
		expect(row.textContent).toContain("1 KB");
	});

	it("looks in the folder Show Find names, without its subfolders when unchecked", async () => {
		renderDesktop();
		const win = await openFind("Macintosh HD:Find Test");
		fireEvent.click(within(win).getByLabelText("Include subfolders"));
		setField(`${FIND_FILE_APP_ID}_named`, "txt");
		fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
		await searchEnds();
		await waitFor(() =>
			expect(screen.getAllByText("1 file(s) found")[0]).toBeInTheDocument(),
		);
		expect(
			findWindow()?.querySelector(
				'tr[data-row-id="Macintosh HD:Find Test:Notes.txt"]',
			),
		).toBeTruthy();
	});

	it("runs a finished search again when the tree changes: Monitoring New Items", async () => {
		renderDesktop();
		const win = await openFind();
		setField(`${FIND_FILE_APP_ID}_named`, "plan");
		fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
		await searchEnds();
		await waitFor(() =>
			expect(screen.getAllByText("1 file(s) found")[0]).toBeInTheDocument(),
		);
		act(() => {
			new ClassicyFileSystem().writeFile(
				"Macintosh HD:Find Test:Plan B.txt",
				"b",
				{ _type: ClassicyFileSystemEntryFileType.TextFile },
			);
		});
		await waitFor(() =>
			expect(screen.getAllByText("2 file(s) found")[0]).toBeInTheDocument(),
		);
	});

	it("asks before New Search clears the results", async () => {
		renderDesktop();
		const win = await openFind();
		setField(`${FIND_FILE_APP_ID}_named`, "plan");
		fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
		await searchEnds();
		await waitFor(() =>
			expect(screen.getAllByText("1 file(s) found")[0]).toBeInTheDocument(),
		);
		fireEvent.click(within(win).getByRole("button", { name: "New Search" }));
		await waitFor(() =>
			expect(
				screen.getByText("This will clear your current search."),
			).toBeInTheDocument(),
		);
		fireEvent.click(screen.getByRole("button", { name: "OK" }));
		await waitFor(() =>
			expect(screen.queryAllByText("1 file(s) found")[0] ?? null).toBeNull(),
		);
		expect(screen.getAllByText("Find: All Files")[0]).toBeInTheDocument();
	});

	it("searches the registered sources on their page, and opens a result", async () => {
		const opened = vi.fn();
		registerClassicyFindSource({
			id: "test-site",
			name: "Test Site",
			search: async (words) => [
				{ name: `About ${words}`, kind: "Page", open: opened },
			],
		});
		try {
			renderDesktop();
			const win = await openFind();
			const sourcesTab = within(win).getByRole("tab", {
				name: "Search Internet",
			});
			fireEvent.mouseDown(sourcesTab, { button: 0 });
			fireEvent.mouseUp(sourcesTab, { button: 0 });
			fireEvent.click(sourcesTab);
			fireEvent.change(
				document.getElementById("classicy-find-file-words") as HTMLInputElement,
				{ target: { value: "plans" } },
			);
			await act(async () => {
				fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
			});
			await waitFor(() =>
				expect(screen.getAllByText("About plans")[0]).toBeInTheDocument(),
			);
			const row = (findWindow() as HTMLElement).querySelector(
				".classicyFindFilesResults tr[data-row-id]",
			) as HTMLElement;
			expect(row.textContent).toContain("Test Site");
			expect(row.textContent).toContain("Page");
			fireEvent.doubleClick(row);
			expect(opened).toHaveBeenCalled();
		} finally {
			unregisterClassicyFindSource("test-site");
		}
	});

	it("opens on F3 from the desktop, and the browser's find stays closed", async () => {
		renderDesktop();
		const event = new KeyboardEvent("keydown", {
			key: "F3",
			bubbles: true,
			cancelable: true,
		});
		act(() => {
			document.body.dispatchEvent(event);
		});
		expect(event.defaultPrevented).toBe(true);
		await waitFor(() => expect(findFile()?.open).toBe(true));
	});
});

describe("Find under Mac OS 8's packages", () => {
	beforeEach(() => {
		localStorage.clear();
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
	afterEach(() => cleanup());

	it("stays Find File: an Apple menu item, its rows, no F3", async () => {
		renderDesktop();
		await waitFor(() =>
			expect(
				useAppManager
					.getState()
					.System.Manager.Desktop.systemMenu.some((i) =>
						i?.id?.endsWith(FIND_FILE_APP_ID),
					),
			).toBe(true),
		);
		const event = new KeyboardEvent("keydown", {
			key: "F3",
			bubbles: true,
			cancelable: true,
		});
		act(() => {
			document.body.dispatchEvent(event);
		});
		expect(event.defaultPrevented).toBe(false);
		act(() => {
			dispatch({ type: "ClassicyAppFindFileShowFind", lookIn: "Macintosh HD" });
		});
		await waitFor(() =>
			expect(
				document.getElementById("classicy-find-file-row-0-value"),
			).toBeTruthy(),
		);
		// Nothing of Windows' stored.
		expect(findFile()?.data?.lookIn).toBeUndefined();
		expect(findFile()?.data?.lookInSeq).toBeUndefined();
	});
});

describe("F3's target", () => {
	const state = (apps: Record<string, unknown>) =>
		({
			System: { Manager: { Applications: { apps } } },
		}) as never;
	const isFolder = (path: string) => path.startsWith("Macintosh HD");

	it("is the focused Finder window's folder, else the desktop", () => {
		expect(
			classicyFindFilesKeyTarget(
				state({
					"Finder.app": {
						open: true,
						focused: true,
						windows: {
							"Macintosh HD:Documents": {
								id: "Macintosh HD:Documents",
								focused: true,
								closed: false,
							},
						},
					},
				}),
				isFolder,
				"Macintosh HD:Desktop Folder",
			),
		).toEqual({ lookIn: "Macintosh HD:Documents" });
		expect(
			classicyFindFilesKeyTarget(
				state({ "Finder.app": { open: true, focused: true, windows: {} } }),
				isFolder,
				"Macintosh HD:Desktop Folder",
			),
		).toEqual({ lookIn: "Macintosh HD:Desktop Folder" });
	});

	it("is none while another application is in front", () => {
		expect(
			classicyFindFilesKeyTarget(
				state({ "SimpleText.app": { open: true, focused: true, windows: {} } }),
				isFolder,
				undefined,
			),
		).toBeUndefined();
	});
});

describe("Start ▸ Find and the Start button's Find...", () => {
	it("lists Find ▸ Files or Folders... between Settings and Help when asked", () => {
		const shown = vi.fn();
		const items = classicyStartMenuItems({
			systemMenu: [],
			icons: [],
			mountedApps: new Set(),
			overrides: {},
			disableBalloonHelp: false,
			images: {
				about: "",
				programs: "",
				controlPanel: "",
				help: "",
				emptyTrash: "",
				resetPram: "",
				documents: "",
				run: "",
				logOff: "",
				shutDown: "",
				find: "find.png",
			},
			dispatch: shown,
			findFiles: true,
		});
		const titles = items.map((i) => i.title);
		const find = items.find((i) => i.title === "Find");
		expect(titles.indexOf("Find")).toBe(titles.indexOf("Settings") + 1);
		expect(titles.indexOf("Help")).toBe(titles.indexOf("Find") + 1);
		expect(find?.accessKey).toBe("F");
		const files = find?.menuChildren?.[0];
		expect(files?.title).toBe("Files or Folders...");
		expect(files?.accessKey).toBe("F");
		files?.onClickFunc?.();
		expect(shown).toHaveBeenCalledWith({ type: "ClassicyAppFindFileShowFind" });
		expect(
			classicyStartMenuItems({
				systemMenu: [],
				icons: [],
				mountedApps: new Set(),
				overrides: {},
				disableBalloonHelp: false,
				images: {
					about: "",
					programs: "",
					controlPanel: "",
					help: "",
					emptyTrash: "",
					resetPram: "",
					documents: "",
					run: "",
					logOff: "",
					shutDown: "",
				},
				dispatch: shown,
			}).some((i) => i.title === "Find"),
		).toBe(false);
	});

	it("adds Find... to the Start button's menu only with onFind", () => {
		const onFind = vi.fn();
		const items = classicyStartButtonMenuItems({
			onOpen: () => {},
			onExplore: () => {},
			onFind,
		});
		expect(items.map((i) => [i.title, i.accessKey])).toEqual([
			["Open", "O"],
			["Explore", "E"],
			["Find...", "F"],
		]);
		items[2]?.onClickFunc?.();
		expect(onFind).toHaveBeenCalled();
		expect(
			classicyStartButtonMenuItems({ onOpen: () => {}, onExplore: () => {} })
				.length,
		).toBe(2);
	});
});
