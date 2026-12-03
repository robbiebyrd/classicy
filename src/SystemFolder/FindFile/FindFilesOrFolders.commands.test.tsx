// Windows 98's Find: All Files on a whole desktop, its commands and entry
// points (finder round 6): Stop keeps the items found so far and watches
// nothing; a header click sorts at once and a second reverses; the File
// menu's access keys are its own; F3 in My Computer and the other Finder
// windows; Start ▸ Find and the Start button's Find...; the results' keys,
// Browse for Folder, a double-click, Case Sensitive and the Date page.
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
import { produce } from "immer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dispatchAnimationEnd } from "@/__tests__/animationEnd";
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
import {
	FINDER_CONTROL_PANEL_WINDOW_ID,
	FINDER_MY_COMPUTER_WINDOW_ID,
} from "@/SystemFolder/Finder/FinderShellFolderIds";
import type { ClassicyFindCriterion } from "@/SystemFolder/FindFile/ClassicyFindCriteria";
import type * as SearchModule from "@/SystemFolder/FindFile/ClassicyFindFileSearch";
import {
	FIND_FILE_APP_ID,
	FIND_FILE_LOOK_IN_MY_COMPUTER,
	FIND_FILE_WINDOW_ID,
} from "@/SystemFolder/FindFile/FindFileContext";
import { classicyFindFilesKeyTarget } from "@/SystemFolder/FindFile/useClassicyFindFilesKey.internal";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import {
	clearClassicyFileClipboard,
	getClassicyFileClipboard,
} from "@/SystemFolder/SystemResources/File/ClassicyFileClipboard";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { CLASSICY_START_MENU_ITEM_PREFIX } from "@/SystemFolder/SystemResources/Taskbar/ClassicyStartMenuItems.internal";
import { CLASSICY_START_BUTTON_MENU_IDS } from "@/SystemFolder/SystemResources/Taskbar/ClassicyTaskbar";

type SearchArgs = Parameters<typeof SearchModule.searchClassicyFileSystem>;

const searches = vi.hoisted(() => ({
	files: undefined as Promise<unknown> | undefined,
	calls: [] as unknown[],
	// A search that finds what it is given, then waits for its abort.
	hold: undefined as string[] | undefined,
}));
vi.mock(
	"@/SystemFolder/FindFile/ClassicyFindFileSearch",
	async (importOriginal) => {
		const actual = await importOriginal<typeof SearchModule>();
		return {
			...actual,
			searchClassicyFileSystem: (...args: SearchArgs) => {
				searches.calls.push(args[1]);
				const held = searches.hold;
				if (held) {
					const [fs, options] = args;
					const search = new Promise<never>((_, reject) => {
						held.forEach((path, i) => {
							options.onResult?.({
								path,
								name: path.split(":").pop() ?? path,
								entry: fs.resolve(path) as never,
							});
							options.onProgress?.(i + 1);
						});
						options.signal?.addEventListener("abort", () =>
							reject(new DOMException("stopped", "AbortError")),
						);
					});
					searches.files = search;
					return search;
				}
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

const PACKAGE_ID = "test-find-files-commands";
const PLAN = "Macintosh HD:Find Test:Projects:Plan.txt";
const NOTES = "Macintosh HD:Find Test:Notes.txt";

const app = (id: string) =>
	useAppManager.getState().System.Manager.Applications.apps[id];

const findWindow = () =>
	document
		.querySelector<HTMLElement>(`[id$="${FIND_FILE_WINDOW_ID}"]`)
		?.closest<HTMLElement>(".classicyWindow");

const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop controlStrip={false} startupScreen={false} />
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

const lookInShown = () =>
	(document.getElementById(`${FIND_FILE_APP_ID}_look_in`) as HTMLInputElement)
		.value;

const status = () =>
	Array.from(
		(findWindow() as HTMLElement).querySelectorAll(".classicyWindowStatusPart"),
	).map((part) => part.textContent);

const row = (path: string) =>
	(findWindow() as HTMLElement).querySelector<HTMLElement>(
		`.classicyFindFilesResults tr[data-row-id="${CSS.escape(path)}"]`,
	);

const findTxt = async (win: HTMLElement) => {
	setField(`${FIND_FILE_APP_ID}_named`, "*.txt");
	fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
	await searchEnds();
	await waitFor(() => expect(status()[0]).toBe("2 file(s) found"));
};

const chooseItem = async (id: string, settled: () => void) => {
	const item = document.getElementById(id) as HTMLElement;
	expect(item).toBeTruthy();
	fireEvent.click(item);
	dispatchAnimationEnd(item);
	await waitFor(settled);
};

const useLayout = (extra: Record<string, unknown> = {}) => {
	registerTestTaskbarPackage(
		{ ...TEST_TASKBAR_LAYOUT, find: { window: "filesOrFolders" }, ...extra },
		PACKAGE_ID,
	);
	act(() =>
		dispatch({
			type: "ClassicyDesktopChangeAppearancePackage",
			packageId: PACKAGE_ID,
		}),
	);
};

describe("Find: All Files' commands", { timeout: 30_000 }, () => {
	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
		searches.files = undefined;
		searches.calls = [];
		searches.hold = undefined;
		clearClassicyFileClipboard();
		useLayout();
		const fs = new ClassicyFileSystem();
		fs.writeFile(PLAN, "a Big plan", {
			_type: ClassicyFileSystemEntryFileType.TextFile,
		});
		fs.writeFile(NOTES, "notes", {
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

	it("lists the items as they are found, keeps them on Stop, and runs nothing again when the tree changes", async () => {
		renderDesktop();
		const win = await openFind();
		searches.hold = [NOTES, PLAN];
		setField(`${FIND_FILE_APP_ID}_named`, "txt");
		fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
		expect(within(win).getByRole("button", { name: "Stop" })).toBeEnabled();
		// Shown while the search runs, a few times a second.
		await waitFor(() => expect(row(PLAN)).toBeTruthy());
		expect(status()).toEqual(["2 file(s) found", ""]);
		fireEvent.click(within(win).getByRole("button", { name: "Stop" }));
		await searchEnds();
		await waitFor(() =>
			expect(within(win).getByRole("button", { name: "Stop" })).toBeDisabled(),
		);
		expect(status()).toEqual(["2 file(s) found", ""]);
		expect(row(PLAN)).toBeTruthy();
		expect(row(NOTES)).toBeTruthy();
		// A change to the tree runs the stopped search no more.
		searches.hold = undefined;
		const calls = searches.calls.length;
		act(() => {
			new ClassicyFileSystem().writeFile(
				"Macintosh HD:Find Test:Plan B.txt",
				"b",
				{ _type: ClassicyFileSystemEntryFileType.TextFile },
			);
		});
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 300));
		});
		expect(searches.calls.length).toBe(calls);
		expect(status()).toEqual(["2 file(s) found", ""]);
		expect(screen.queryAllByText("Monitoring New Items")).toEqual([]);
	});

	it("keeps the items found so far when Stop comes before the first listing", async () => {
		renderDesktop();
		const win = await openFind();
		searches.hold = [NOTES, PLAN];
		setField(`${FIND_FILE_APP_ID}_named`, "txt");
		fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
		// The search has found both, but the list shows them only at its
		// first listing, 250 ms on: Stop comes first.
		expect(row(PLAN)).toBeNull();
		fireEvent.click(within(win).getByRole("button", { name: "Stop" }));
		await searchEnds();
		// Stop lists what is left at once, not at the listing due.
		expect(row(PLAN)).toBeTruthy();
		expect(row(NOTES)).toBeTruthy();
		expect(status()).toEqual(["2 file(s) found", ""]);
		// The listing that was due draws nothing more.
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 300));
		});
		expect(
			(findWindow() as HTMLElement).querySelectorAll(
				".classicyFindFilesResults tbody tr[data-row-id]",
			),
		).toHaveLength(2);
		expect(status()).toEqual(["2 file(s) found", ""]);
	});

	it("sorts by View ▸ Arrange Icons, and keeps a header's direction through New Search", async () => {
		const fs = new ClassicyFileSystem();
		const folder = "Macintosh HD:Find Test:Arrange";
		const [A, B, C] = ["A", "B", "C"].map((x) => `${folder}:Arrange ${x}.txt`);
		// By name A, B, C; by size C (5), A (10), B (20).
		for (const [file, data] of [
			[A, "0123456789"],
			[B, "01234567890123456789"],
			[C, "01234"],
		] as const)
			fs.writeFile(file as string, data, {
				_type: ClassicyFileSystemEntryFileType.TextFile,
			});
		renderDesktop();
		const win = await openFind(folder);
		const find = async () => {
			setField(`${FIND_FILE_APP_ID}_named`, "Arrange *.txt");
			fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
			await searchEnds();
			await waitFor(() => expect(status()[0]).toBe("3 file(s) found"));
		};
		await find();
		const order = () =>
			Array.from(
				(findWindow() as HTMLElement).querySelectorAll(
					".classicyFindFilesResults tbody tr[data-row-id]",
				),
			).map((tr) => tr.getAttribute("data-row-id"));
		const header = (title: string) =>
			Array.from(
				(findWindow() as HTMLElement).querySelectorAll<HTMLElement>(
					".classicyFindFilesResults th",
				),
			).find((th) => th.textContent?.startsWith(title));
		expect(order()).toEqual([A, B, C]);
		await chooseItem(`${FIND_FILE_APP_ID}_view_arrange_size`, () =>
			expect(order()).toEqual([C, A, B]),
		);
		expect(header("Size")?.getAttribute("aria-sort")).toBe("ascending");
		expect(header("Name")?.getAttribute("aria-sort")).not.toBe("ascending");
		await chooseItem(`${FIND_FILE_APP_ID}_view_arrange_name`, () =>
			expect(order()).toEqual([A, B, C]),
		);
		// Size's header: ascending, then descending.
		fireEvent.click(header("Size") as HTMLElement);
		fireEvent.click(header("Size") as HTMLElement);
		await waitFor(() =>
			expect(header("Size")?.getAttribute("aria-sort")).toBe("descending"),
		);
		expect(order()).toEqual([B, A, C]);
		// New Search clears the list; the next search lists by Size, down.
		fireEvent.click(within(win).getByRole("button", { name: "New Search" }));
		fireEvent.click(await screen.findByRole("button", { name: "OK" }));
		await waitFor(() => expect(order()).toEqual([]));
		await find();
		expect(header("Size")?.getAttribute("aria-sort")).toBe("descending");
		expect(order()).toEqual([B, A, C]);
	});

	it("sorts by a header at its first click and reverses at its second", async () => {
		renderDesktop();
		const win = await openFind("Macintosh HD:Find Test");
		await findTxt(win);
		const size = () =>
			Array.from(
				(findWindow() as HTMLElement).querySelectorAll<HTMLElement>(
					".classicyFindFilesResults th",
				),
			).filter((th) => th.textContent?.startsWith("Size"));
		const name = () =>
			Array.from(
				(findWindow() as HTMLElement).querySelectorAll<HTMLElement>(
					".classicyFindFilesResults th",
				),
			).find((th) => th.textContent?.startsWith("Name"));
		// The rows start sorted by name, and its header says so.
		expect(name()?.getAttribute("aria-sort")).toBe("ascending");
		fireEvent.click(size()[0] as HTMLElement);
		await waitFor(() =>
			expect(size()[0]?.getAttribute("aria-sort")).toBe("ascending"),
		);
		const order = () =>
			Array.from(
				(findWindow() as HTMLElement).querySelectorAll(
					".classicyFindFilesResults tbody tr[data-row-id]",
				),
			).map((tr) => tr.getAttribute("data-row-id"));
		// Notes (5 bytes) before Plan (10).
		expect(order()).toEqual([NOTES, PLAN]);
		fireEvent.click(size()[0] as HTMLElement);
		await waitFor(() =>
			expect(size()[0]?.getAttribute("aria-sort")).toBe("descending"),
		);
		expect(order()).toEqual([PLAN, NOTES]);
	});

	it("gives each of the File menu's items its own access key, with a selection", async () => {
		useLayout({ menu: { accessKeys: "explicit" } });
		renderDesktop();
		const win = await openFind("Macintosh HD:Find Test");
		await findTxt(win);
		fireEvent.click(row(PLAN) as HTMLElement);
		const file = document.getElementById(
			`${FIND_FILE_APP_ID}_file`,
		) as HTMLElement;
		expect(file).toBeTruthy();
		const items = Array.from(
			file.querySelectorAll<HTMLElement>(
				":scope > .classicyMenuWrapper > ul > li.classicyMenuItem",
			),
		);
		const keys = items
			.map(
				(item) =>
					item.querySelector('[data-classicy-part="access-key"]')?.textContent,
			)
			.filter((key): key is string => !!key)
			.map((key) => key.toLowerCase());
		expect(keys.length).toBeGreaterThan(3);
		expect(new Set(keys).size).toBe(keys.length);
		const titles = items.map((item) => item.textContent?.trim());
		expect(titles).not.toContain("Cut");
		expect(titles).not.toContain("Copy");
	});

	it("acts on the selection with Delete, F2, Alt+Enter, Ctrl+X and Ctrl+C", async () => {
		renderDesktop();
		const win = await openFind("Macintosh HD:Find Test");
		await findTxt(win);
		fireEvent.click(row(PLAN) as HTMLElement);
		const list = (findWindow() as HTMLElement).querySelector(
			".classicyFindFilesResults",
		) as HTMLElement;
		const target = list.querySelector("table") ?? list;
		fireEvent.keyDown(target, { key: "c", ctrlKey: true });
		expect(getClassicyFileClipboard()).toMatchObject({
			op: "copy",
			paths: [PLAN],
		});
		fireEvent.keyDown(target, { key: "x", ctrlKey: true });
		expect(getClassicyFileClipboard()).toMatchObject({
			op: "cut",
			paths: [PLAN],
		});
		fireEvent.keyDown(target, { key: "Enter", altKey: true });
		// Properties, not the row's Open.
		expect(app("SimpleText.app")?.open ?? false).toBe(false);
		await waitFor(() =>
			expect(
				JSON.stringify(app("Finder.app")?.data?.properties ?? null),
			).toContain("Plan.txt"),
		);
		fireEvent.keyDown(target, { key: "F2" });
		const rename = await waitFor(
			() =>
				(findWindow() as HTMLElement).querySelector(
					"input.classicyFindFilesRename",
				) as HTMLInputElement,
		);
		fireEvent.change(rename, { target: { value: "Plan 2.txt" } });
		fireEvent.keyDown(rename, { key: "Enter" });
		await waitFor(() =>
			expect(
				new ClassicyFileSystem().resolve(
					"Macintosh HD:Find Test:Projects:Plan 2.txt",
				),
			).toBeTruthy(),
		);
		await waitFor(() =>
			expect(row("Macintosh HD:Find Test:Projects:Plan 2.txt")).toBeTruthy(),
		);
		fireEvent.keyDown(target, { key: "Delete" });
		// Every Delete asks first while the Finder is mounted.
		await waitFor(() =>
			expect(
				JSON.stringify(app("Finder.app")?.data?.confirmDelete ?? "").includes(
					"Plan 2.txt",
				) ||
					!new ClassicyFileSystem().resolve(
						"Macintosh HD:Find Test:Projects:Plan 2.txt",
					),
			).toBe(true),
		);
	});

	it("opens a file result on a double-click", async () => {
		renderDesktop();
		const win = await openFind("Macintosh HD:Find Test");
		await findTxt(win);
		const finderOpens = () =>
			JSON.stringify(app("Finder.app")?.data ?? {}) +
			JSON.stringify(app("SimpleText.app") ?? {});
		const before = finderOpens();
		fireEvent.doubleClick(row(NOTES) as HTMLElement);
		await waitFor(() => expect(finderOpens()).not.toBe(before));
		expect(finderOpens()).toContain("Notes.txt");
	});

	it("opens Properties on an Alt double-click, not the file", async () => {
		renderDesktop();
		const win = await openFind("Macintosh HD:Find Test");
		await findTxt(win);
		const opens = () => JSON.stringify(app("SimpleText.app") ?? {});
		const before = opens();
		fireEvent.doubleClick(row(NOTES) as HTMLElement, { altKey: true });
		await waitFor(() =>
			expect(
				JSON.stringify(app("Finder.app")?.data?.properties ?? null),
			).toContain("Notes.txt"),
		);
		expect(opens()).toBe(before);
		expect(app("SimpleText.app")?.open ?? false).toBe(false);
	});

	it("looks in the folder Browse for Folder's OK chooses, and Cancel leaves it", async () => {
		renderDesktop();
		const win = await openFind();
		const before = lookInShown();
		fireEvent.click(within(win).getByRole("button", { name: "Browse..." }));
		const dialog = await waitFor(
			() => document.querySelector(".classicyFindFilesBrowse") as HTMLElement,
		);
		fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
		await waitFor(() =>
			expect(document.querySelector(".classicyFindFilesBrowse")).toBeNull(),
		);
		expect(lookInShown()).toBe(before);
		fireEvent.click(within(win).getByRole("button", { name: "Browse..." }));
		const again = await waitFor(
			() => document.querySelector(".classicyFindFilesBrowse") as HTMLElement,
		);
		const disk = within(again).getAllByText("Macintosh HD")[0] as HTMLElement;
		fireEvent.click(disk);
		fireEvent.click(within(again).getByRole("button", { name: "OK" }));
		await waitFor(() => expect(lookInShown()).toBe("Macintosh HD"));
	});

	it("searches by Options ▸ Case Sensitive and the Date page", async () => {
		renderDesktop();
		const win = await openFind("Macintosh HD:Find Test");
		setField(`${FIND_FILE_APP_ID}_containing`, "big");
		const criteria = () =>
			(searches.calls.at(-1) as { criteria: ClassicyFindCriterion[] }).criteria;
		fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
		await searchEnds();
		await waitFor(() => expect(status()[0]).toBe("1 file(s) found"));
		expect(criteria()).toContainEqual({
			key: "contents",
			operator: "contain",
			value: "big",
		});
		await chooseItem(`${FIND_FILE_APP_ID}_options_case`, () =>
			expect(
				document.querySelector(
					`#${FIND_FILE_APP_ID.replace(".", "\\.")}_options_case .classicyMenuItemCheck.checked`,
				),
			).toBeTruthy(),
		);
		fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
		await searchEnds();
		await waitFor(() => expect(status()[0]).toBe("0 file(s) found"));
		expect(criteria()).toContainEqual({
			key: "contents",
			operator: "containCase",
			value: "big",
		});
		// The Date page: Find all files modified during the previous month.
		fireEvent.click(
			document.getElementById(`${FIND_FILE_APP_ID}_date_find`) as HTMLElement,
		);
		fireEvent.click(within(win).getByRole("button", { name: "Find Now" }));
		await searchEnds();
		expect(
			criteria().some(
				(row) => row.key === "dateModified" && row.operator === "between",
			),
		).toBe(true);
	});

	it("dims the Date page's static texts with their rows", async () => {
		renderDesktop();
		const win = await openFind();
		const dimmed = () =>
			Object.fromEntries(
				[
					"classicyFindFilesDateAnd",
					"classicyFindFilesMonthsUnit",
					"classicyFindFilesDaysUnit",
				].map((name) => [
					name,
					(win.querySelector(`.${name}`) as HTMLElement).classList.contains(
						"disabled",
					),
				]),
			);
		const choose = (id: string) =>
			fireEvent.click(document.getElementById(id) as HTMLElement);
		// All files: every row is off.
		expect(dimmed()).toEqual({
			classicyFindFilesDateAnd: true,
			classicyFindFilesMonthsUnit: true,
			classicyFindFilesDaysUnit: true,
		});
		choose(`${FIND_FILE_APP_ID}_date_find`);
		for (const [range, on] of [
			["between", "classicyFindFilesDateAnd"],
			["months", "classicyFindFilesMonthsUnit"],
			["days", "classicyFindFilesDaysUnit"],
		] as const) {
			choose(`${FIND_FILE_APP_ID}_date_range_${range}`);
			await waitFor(() =>
				expect(dimmed()).toEqual({
					classicyFindFilesDateAnd: on !== "classicyFindFilesDateAnd",
					classicyFindFilesMonthsUnit: on !== "classicyFindFilesMonthsUnit",
					classicyFindFilesDaysUnit: on !== "classicyFindFilesDaysUnit",
				}),
			);
		}
		choose(`${FIND_FILE_APP_ID}_date_all`);
		await waitFor(() =>
			expect(Object.values(dimmed())).toEqual([true, true, true]),
		);
	});

	it("opens from Start ▸ Find ▸ Files or Folders...", async () => {
		renderDesktop();
		await waitFor(() => expect(app("FindFile.app")).toBeTruthy());
		const start = await waitFor(
			() => document.querySelector(".classicyTaskbarStart") as HTMLElement,
		);
		fireEvent.click(start);
		await chooseItem(`${CLASSICY_START_MENU_ITEM_PREFIX}find_files`, () =>
			expect(app(FIND_FILE_APP_ID)?.open).toBe(true),
		);
		await waitFor(() => expect(findWindow()).toBeTruthy());
	});

	it("opens from the Start button's Find..., looking in the Applications folder", async () => {
		renderDesktop();
		const start = await waitFor(
			() => document.querySelector(".classicyTaskbarStart") as HTMLElement,
		);
		fireEvent.mouseDown(start, { button: 2, clientX: 60, clientY: 750 });
		fireEvent.contextMenu(start, { clientX: 60, clientY: 750 });
		act(() => {
			fireEvent.mouseUp(start, { button: 2, clientX: 60, clientY: 750 });
		});
		await chooseItem(CLASSICY_START_BUTTON_MENU_IDS.find, () =>
			expect(app(FIND_FILE_APP_ID)?.open).toBe(true),
		);
		await waitFor(() => expect(findWindow()).toBeTruthy());
		await waitFor(() =>
			expect(lookInShown()).toBe("Macintosh HD:Applications"),
		);
	});

	it("opens on F3 in My Computer looking in My Computer, and keeps the browser's find closed", async () => {
		renderDesktop();
		await waitFor(() => expect(app("Finder.app")).toBeTruthy());
		act(() =>
			useAppManager.setState((state) =>
				produce(state, (draft) => {
					const finder = draft.System.Manager.Applications.apps["Finder.app"];
					if (!finder) return;
					for (const other of Object.values(
						draft.System.Manager.Applications.apps,
					))
						other.focused = false;
					finder.open = true;
					finder.focused = true;
					finder.windows = {
						...finder.windows,
						[FINDER_MY_COMPUTER_WINDOW_ID]: {
							id: FINDER_MY_COMPUTER_WINDOW_ID,
							focused: true,
							closed: false,
						} as never,
					};
				}),
			),
		);
		const event = new KeyboardEvent("keydown", {
			key: "F3",
			bubbles: true,
			cancelable: true,
		});
		act(() => {
			document.body.dispatchEvent(event);
		});
		expect(event.defaultPrevented).toBe(true);
		await waitFor(() => expect(findWindow()).toBeTruthy());
		await waitFor(() => expect(lookInShown()).toBe("My Computer"));
	});
});

describe("F3 in a Finder window that is no folder", () => {
	const state = (windowId: string) =>
		({
			System: {
				Manager: {
					Applications: {
						apps: {
							"Finder.app": {
								open: true,
								focused: true,
								windows: {
									[windowId]: { id: windowId, focused: true, closed: false },
								},
							},
						},
					},
				},
			},
		}) as never;
	const isFolder = (path: string) => path.startsWith("Macintosh HD");

	it("looks in My Computer from My Computer", () => {
		expect(
			classicyFindFilesKeyTarget(
				state(FINDER_MY_COMPUTER_WINDOW_ID),
				isFolder,
				undefined,
			),
		).toEqual({ lookIn: FIND_FILE_LOOK_IN_MY_COMPUTER });
	});

	it("takes Find's default from Control Panel or a Properties sheet, never leaving F3 to the browser", () => {
		for (const id of [
			FINDER_CONTROL_PANEL_WINDOW_ID,
			"properties:Macintosh HD:Notes.txt",
		])
			expect(
				classicyFindFilesKeyTarget(state(id), (path) => path === "x", "Desk"),
			).toEqual({ lookIn: undefined });
	});
});
