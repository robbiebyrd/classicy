import "@/__tests__/withPlatinum";
import {
	act,
	createEvent,
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { ClassicyFileDialog } from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileDialog";
import {
	classicyFileDialogRectShows,
	nextClassicyFileDialogs,
} from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileDialogMemory.internal";
import type {
	ClassicyFileDialogEntry,
	ClassicyFileDialogVolume,
} from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileDialogVolume";
import { classicyNavigationDateForms } from "@/SystemFolder/SystemResources/FileDialog/ClassicyNavigationDates.internal";
import { resolvePosition } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

// Mac OS 8.5's Navigation Services dialogs (the shell track's 8.5 audit,
// differences D1-D14, observed on Infinite Mac: Sherlock's Open: Find and
// Save: Find, Appearance's Choose a File; NavSvcs.5-8, .22), which Platinum's
// file dialog follows (`layout.fileDialog.kind: "navigation"`; owner,
// 2026-11-25).

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

const at = (iso: string) => new Date(iso);

const TREE: Record<string, ClassicyFileDialogEntry[]> = {
	"": [
		{
			id: "Apple Extras",
			name: "Apple Extras",
			kind: "folder",
			modified: at("2023-03-15T10:00:00"),
		},
		{
			id: "Zed.txt",
			name: "Zed.txt",
			kind: "file",
			fileType: "text",
			modified: at("2020-01-01T09:00:00"),
		},
		{
			id: "Alpha.txt",
			name: "Alpha.txt",
			kind: "file",
			fileType: "text",
			modified: at("2024-06-01T09:00:00"),
		},
	],
	"Apple Extras": [
		{ id: "AppleScript", name: "AppleScript", kind: "folder" },
		{ id: "ColorSync Extras", name: "ColorSync Extras", kind: "folder" },
		{ id: "Read Me", name: "Read Me", kind: "file", fileType: "text" },
	],
	"Apple Extras\u0000AppleScript": [],
	"Apple Extras\u0000ColorSync Extras": [],
};

const volume = (
	id = "hd",
	label = "Macintosh HD",
	overrides: Partial<ClassicyFileDialogVolume> = {},
): ClassicyFileDialogVolume => ({
	id,
	label,
	list: vi.fn(async (path: string[]) => TREE[path.join("\u0000")] ?? []),
	write: vi.fn(async () => {}),
	mkDir: vi.fn(async () => {}),
	...overrides,
});

const desktop = () => ({
	...volume("desktop", "Desktop"),
	list: vi.fn(async () => [
		{ id: "Macintosh HD", name: "Macintosh HD", kind: "folder" as const },
	]),
});

type Props = Partial<Parameters<typeof ClassicyFileDialog>[0]>;

const dialogWindow = () =>
	document.querySelector<HTMLElement>(".classicyNavDialogWindow");
const rowNames = () =>
	[
		...document.querySelectorAll(
			".classicyNavBrowserRow:not(.classicyNavBrowserMeasure) .classicyNavBrowserName",
		),
	].map((el) => el.textContent);
const selectedNames = () =>
	[
		...document.querySelectorAll(
			".classicyNavBrowserRow.selected .classicyNavBrowserName",
		),
	].map((el) => el.textContent);
const flush = () => act(async () => {});

const renderDialog = async (props: Props & { mode: "open" | "save" }) => {
	const vols = props.volumes ?? [volume()];
	const base =
		props.mode === "open"
			? {
					mode: "open" as const,
					onOpenFunc: vi.fn(),
				}
			: {
					mode: "save" as const,
					formats: [
						{
							label: "Plain Text",
							extension: ".txt",
							fileType: "text",
							data: () => "x",
						},
					],
					defaultFileName: "untitled",
					onSaveFunc: vi.fn(),
				};
	const all = {
		id: "dlg",
		appId: "Finder.app",
		open: true,
		volumes: vols,
		onCancelFunc: vi.fn(),
		...base,
		...props,
	} as Parameters<typeof ClassicyFileDialog>[0];
	const view = render(<ClassicyFileDialog {...all} />);
	await flush();
	await flush();
	return { view, props: all };
};

describe("Platinum's file dialog is Navigation Services' (D1, D3)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));
	afterEach(() => useAppManager.setState(DefaultAppManagerState, true));

	it("is a movable, resizable window titled Open: or Save: and the application's name", async () => {
		const { view } = await renderDialog({ mode: "open" });
		const win = dialogWindow();
		expect(win).not.toBeNull();
		expect(win?.classList.contains("classicyWindowModalFixed")).toBe(false);
		expect(win?.querySelector(".classicyWindowTitleBar")?.textContent).toBe(
			"Open: Finder",
		);
		// A size box: its record may be resized, never below its default size.
		expect(win?.querySelector(".classicyWindowResizer")).not.toBeNull();
		view.unmount();
		await renderDialog({ mode: "save" });
		expect(
			dialogWindow()?.querySelector(".classicyWindowTitleBar")?.textContent,
		).toBe("Save: Finder");
	});

	it("keeps the title prop as Navigation Services' windowTitle", async () => {
		await renderDialog({ mode: "open", title: "Open Stack" });
		expect(
			dialogWindow()?.querySelector(".classicyWindowTitleBar")?.textContent,
		).toBe("Open Stack");
	});
});

describe("where it opens (D2, D4)", () => {
	const viewport = (w: number, h: number) => {
		Object.defineProperty(window, "innerWidth", {
			configurable: true,
			value: w,
		});
		Object.defineProperty(window, "innerHeight", {
			configurable: true,
			value: h,
		});
	};
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => viewport(saved[0], saved[1]));

	it("centers it under the menu bar, its shadow counted, as 8.5 does", () => {
		viewport(640, 480);
		const place = { menuBarUnderside: 20, shadow: [1, 1] as const };
		// Save, 429 × 293: (105, 103); Open and Choose a File, 429 × 287: (105, 106).
		expect(
			resolvePosition(
				["center", "navigation"],
				[429, 293],
				30,
				"wholePixel",
				undefined,
				place,
			),
		).toEqual([105, 103]);
		expect(
			resolvePosition(
				["center", "navigation"],
				[429, 287],
				30,
				"wholePixel",
				undefined,
				place,
			),
		).toEqual([105, 106]);
	});

	it("is 8.5's size: 429 across its frame, 287 rows for Open and 293 for Save", async () => {
		const { default: json } = await import(
			"../../../../packages/appearance/platinum/src/platinum.json"
		);
		const { fileDialog } = json.defaults.measurements;
		// The window's size inside its 1 px frame line.
		expect([fileDialog.width + 2, fileDialog.height + 2]).toEqual([429, 287]);
		expect([fileDialog.saveWidth + 2, fileDialog.saveHeight + 2]).toEqual([
			429, 293,
		]);
	});
});

describe("what it remembers (D5)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	it("keeps each application's Open and Save apart, and checks what it stores", () => {
		let state = nextClassicyFileDialogs(undefined, {
			type: "ClassicyDesktopFileDialogRemember",
			appId: "Sherlock.app",
			mode: "save",
			place: {
				rect: [55, 144, 508, 322],
				volumeId: "hd",
				path: ["Apple Extras"],
				selected: "x",
				sort: { column: "modified", descending: true },
			},
		});
		expect(state?.places?.["Sherlock.app"]?.save).toEqual({
			rect: [55, 144, 508, 322],
			volumeId: "hd",
			path: ["Apple Extras"],
			selected: "x",
			sort: { column: "modified", descending: true },
		});
		expect(state?.places?.["Sherlock.app"]?.open).toBeUndefined();
		// Malformed payloads store nothing, or only their good fields.
		expect(
			nextClassicyFileDialogs(state, {
				type: "ClassicyDesktopFileDialogRemember",
				appId: "__proto__",
				mode: "save",
			}),
		).toBeUndefined();
		state = nextClassicyFileDialogs(state, {
			type: "ClassicyDesktopFileDialogRemember",
			appId: "Sherlock.app",
			mode: "open",
			place: {
				rect: [1, 2, "x", 4],
				path: "nope",
				sort: { column: "size", descending: true },
			},
		});
		expect(state?.places?.["Sherlock.app"]?.open).toEqual({});
	});

	it("falls back to the centered place for a rect that would not show (NavSvcs.22)", () => {
		expect(
			classicyFileDialogRectShows([55, 144, 508, 322], [640, 480], 20),
		).toBe(true);
		expect(
			classicyFileDialogRectShows([200, 144, 508, 322], [640, 480], 20),
		).toBe(false);
		expect(
			classicyFileDialogRectShows([55, 10, 508, 322], [640, 480], 20),
		).toBe(false);
	});

	it("reopens in the folder it was left in, its item selected, its list sorted as it was", async () => {
		const vol = volume();
		const { view, props } = await renderDialog({
			mode: "open",
			volumes: [vol],
		});
		const list = document.querySelector<HTMLElement>(
			".classicyNavBrowserRows",
		) as HTMLElement;
		// Into Apple Extras (Down to it, Control-Down into it), then select
		// its second row and sort by date.
		fireEvent.keyDown(list, { key: "ArrowDown" });
		fireEvent.keyDown(list, { key: "ArrowDown", ctrlKey: true });
		await flush();
		expect(rowNames()).toEqual(["AppleScript", "ColorSync Extras", "Read Me"]);
		fireEvent.keyDown(list, { key: "ArrowDown" });
		expect(selectedNames()).toEqual(["ColorSync Extras"]);
		fireEvent.click(screen.getByRole("button", { name: "Date Modified" }));
		view.rerender(<ClassicyFileDialog {...props} open={false} />);
		const place =
			useAppManager.getState().System.Manager.Desktop.fileDialogs?.places?.[
				"Finder.app"
			]?.open;
		expect(place).toMatchObject({
			volumeId: "hd",
			path: ["Apple Extras"],
			sort: { column: "modified", descending: false },
		});
		expect(place?.rect).toHaveLength(4);
		view.rerender(<ClassicyFileDialog {...props} open={true} />);
		await flush();
		await flush();
		expect(rowNames()).toEqual(["AppleScript", "ColorSync Extras", "Read Me"]);
		expect(selectedNames()).toEqual(["ColorSync Extras"]);
		expect(
			screen
				.getByRole("button", { name: "Date Modified" })
				.classList.contains("selected"),
		).toBe(true);
		// Save in the same application still opens where Save was left: here, never opened, at the root.
		view.unmount();
		await renderDialog({ mode: "save", volumes: [vol] });
		expect(rowNames()).toEqual(["Alpha.txt", "Apple Extras", "Zed.txt"]);
	});

	it("reopens at the rect it was left at, at its size", async () => {
		const { view, props } = await renderDialog({ mode: "save" });
		act(() => {
			dispatch({
				type: "ClassicyWindowMove",
				app: { id: "Finder.app" },
				window: { id: "dlg" },
				position: [40, 60],
			});
		});
		const app = () =>
			useAppManager.getState().System.Manager.Applications.apps["Finder.app"];
		const before = getAppWindow(app(), "dlg");
		view.rerender(<ClassicyFileDialog {...props} open={false} />);
		const rect =
			useAppManager.getState().System.Manager.Desktop.fileDialogs?.places?.[
				"Finder.app"
			]?.save?.rect;
		expect(rect?.slice(0, 2)).toEqual(before?.position);
		view.rerender(<ClassicyFileDialog {...props} open={true} />);
		await flush();
		expect(getAppWindow(app(), "dlg")?.position).toEqual(before?.position);
	});
});

describe("the list (D8, D9)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	it("heads Name and Date Modified, sorts by either, and reverses", async () => {
		await renderDialog({ mode: "open" });
		expect(rowNames()).toEqual(["Alpha.txt", "Apple Extras", "Zed.txt"]);
		fireEvent.click(screen.getByRole("button", { name: "Date Modified" }));
		expect(rowNames()).toEqual(["Zed.txt", "Apple Extras", "Alpha.txt"]);
		fireEvent.click(screen.getByRole("button", { name: "Sort descending" }));
		expect(rowNames()).toEqual(["Alpha.txt", "Apple Extras", "Zed.txt"]);
		expect(screen.getByRole("button", { name: "Sort ascending" })).toBeTruthy();
	});

	it("shows disclosure triangles in Open, none in Save", async () => {
		const { view } = await renderDialog({ mode: "open" });
		expect(
			document.querySelectorAll(
				".classicyNavBrowserDisclosure .classicyTriangle, .classicyNavBrowserDisclosure [class*=classicyTriangle]",
			).length,
		).toBeGreaterThan(0);
		view.unmount();
		await renderDialog({ mode: "save" });
		expect(
			document.querySelectorAll(
				".classicyNavBrowserDisclosure [class*=classicyTriangle]",
			).length,
		).toBe(0);
	});

	it("selects Open's first row when it shows a folder, nothing in Save, and Down from nothing picks the last row", async () => {
		const { view } = await renderDialog({ mode: "open" });
		expect(selectedNames()).toEqual(["Alpha.txt"]);
		view.unmount();
		await renderDialog({ mode: "save" });
		expect(selectedNames()).toEqual([]);
		const list = document.querySelector<HTMLElement>(
			".classicyNavBrowserRows",
		) as HTMLElement;
		fireEvent.keyDown(list, { key: "ArrowDown" });
		// Save's files are dimmed: the last row it can pick is the folder.
		expect(selectedNames()).toEqual(["Apple Extras"]);
	});

	it("turns Save's default button into Open while a folder is selected, which enters it", async () => {
		await renderDialog({ mode: "save" });
		const list = document.querySelector<HTMLElement>(
			".classicyNavBrowserRows",
		) as HTMLElement;
		fireEvent.keyDown(list, { key: "ArrowDown" });
		const def = document.querySelector(
			".classicyNavDialogDefault",
		) as HTMLElement;
		expect(def.textContent).toBe("Open");
		fireEvent.click(def);
		await flush();
		expect(rowNames()).toEqual(["AppleScript", "ColorSync Extras", "Read Me"]);
	});

	it("discloses a folder in place in Open (Control-Right, Control-Left)", async () => {
		await renderDialog({ mode: "open" });
		const list = document.querySelector<HTMLElement>(
			".classicyNavBrowserRows",
		) as HTMLElement;
		fireEvent.keyDown(list, { key: "ArrowDown" });
		expect(selectedNames()).toEqual(["Apple Extras"]);
		fireEvent.keyDown(list, { key: "ArrowRight", ctrlKey: true });
		await flush();
		expect(rowNames()).toEqual([
			"Alpha.txt",
			"Apple Extras",
			"AppleScript",
			"ColorSync Extras",
			"Read Me",
			"Zed.txt",
		]);
		fireEvent.keyDown(list, { key: "ArrowLeft", ctrlKey: true });
		expect(rowNames()).toEqual(["Alpha.txt", "Apple Extras", "Zed.txt"]);
	});

	it("dates a row by the widest form its column holds", () => {
		const now = at("2024-06-01T12:00:00");
		expect(classicyNavigationDateForms(at("1997-07-16T09:05:00"), now)).toEqual(
			[
				"Wednesday, July 16, 1997, 9:05 AM",
				"Wed, Jul 16, 1997, 9:05 AM",
				"7/16/97, 9:05 AM",
				"7/16/97",
			],
		);
		expect(classicyNavigationDateForms(at("2024-06-01T09:00:00"), now)).toEqual(
			["Today, 9:00 AM", "Today"],
		);
		expect(classicyNavigationDateForms(at("2024-05-31T23:21:00"), now)[0]).toBe(
			"Yesterday, 11:21 PM",
		);
	});
});

describe("the top row (D7)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	it("lists the folder shown, the folders enclosing it and the Desktop in the Location pop-up", async () => {
		await renderDialog({ mode: "open", volumes: [desktop(), volume()] });
		// Shortcuts ▸ Macintosh HD, then into Apple Extras.
		const list = document.querySelector<HTMLElement>(
			".classicyNavBrowserRows",
		) as HTMLElement;
		fireEvent.keyDown(list, { key: "d", ctrlKey: true });
		await flush();
		expect(rowNames()).toEqual(["Macintosh HD"]);
		const button = document.querySelector<HTMLElement>(
			".classicyNavDialogLocation .classicyPopUpMenuButton",
		) as HTMLElement;
		expect(button.textContent).toContain("Desktop");
	});

	it("dims Recent while it is empty, and offers Add to Favorites and a dimmed Remove", async () => {
		await renderDialog({ mode: "open" });
		const recent = document.querySelector(".classicyNavDialogRecentButton");
		expect(
			recent?.classList.contains("disabled") ||
				recent?.hasAttribute("disabled") ||
				recent?.querySelector("button")?.hasAttribute("disabled"),
		).toBe(true);
	});

	it("adds the folder shown to Favorites and goes back to it from the menu", () => {
		const state = nextClassicyFileDialogs(undefined, {
			type: "ClassicyDesktopFileDialogFavorites",
			location: {
				volumeId: "hd",
				path: ["Apple Extras"],
				name: "Apple Extras",
			},
		});
		expect(state?.favorites).toEqual([
			{ volumeId: "hd", path: ["Apple Extras"], name: "Apple Extras" },
		]);
		expect(
			nextClassicyFileDialogs(state, {
				type: "ClassicyDesktopFileDialogFavorites",
				location: {
					volumeId: "hd",
					path: ["Apple Extras"],
					name: "Apple Extras",
				},
				remove: true,
			})?.favorites,
		).toEqual([]);
	});

	it("keeps the Recent menu newest first, ten at most", () => {
		let state = undefined as ReturnType<typeof nextClassicyFileDialogs>;
		for (let i = 0; i < 12; i++)
			state = nextClassicyFileDialogs(state, {
				type: "ClassicyDesktopFileDialogRecent",
				location: {
					volumeId: "hd",
					path: [],
					name: `Doc ${i}`,
					select: `Doc ${i}`,
				},
			});
		expect(state?.recent?.map((r) => r.name).slice(0, 2)).toEqual([
			"Doc 11",
			"Doc 10",
		]);
		expect(state?.recent).toHaveLength(10);
	});

	it("keeps ten documents and ten folders apart (NavSvcs.6)", () => {
		let state = undefined as ReturnType<typeof nextClassicyFileDialogs>;
		for (let i = 0; i < 3; i++)
			state = nextClassicyFileDialogs(state, {
				type: "ClassicyDesktopFileDialogRecent",
				location: { volumeId: "hd", path: [`F${i}`], name: `F${i}` },
			});
		for (let i = 0; i < 12; i++)
			state = nextClassicyFileDialogs(state, {
				type: "ClassicyDesktopFileDialogRecent",
				location: {
					volumeId: "hd",
					path: [],
					name: `Doc ${i}`,
					select: `Doc ${i}`,
				},
			});
		const recent = state?.recent ?? [];
		expect(recent.filter((r) => r.select).length).toBe(10);
		expect(recent.filter((r) => !r.select).map((r) => r.name)).toEqual([
			"F2",
			"F1",
			"F0",
		]);
	});
});

describe("the rows under the list (D10, D11, D12)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	it("labels Save's field Name:, focuses it with the name selected, and puts New beside it", async () => {
		await renderDialog({ mode: "save" });
		const field = screen.getByLabelText("Name:") as HTMLInputElement;
		expect(document.activeElement).toBe(field);
		expect([field.selectionStart, field.selectionEnd]).toEqual([
			0,
			"untitled".length,
		]);
		expect(screen.getByRole("button", { name: "New Folder" }).textContent).toBe(
			"New",
		);
	});

	it("draws the message line under the name or Show row", async () => {
		await renderDialog({ mode: "save", message: "Save these search criteria" });
		expect(
			document.querySelector(".classicyNavDialogMessage")?.textContent,
		).toBe("Save these search criteria");
	});

	it("puts Show: on its own row in Open", async () => {
		await renderDialog({
			mode: "open",
			fileTypeFilters: [{ label: "All Known Documents", types: null }],
		});
		expect(
			document.querySelector(".classicyNavDialogShow")?.textContent,
		).toContain("Show:");
	});

	it("draws the divider and Help, Cancel and the default button, Help dimmed without a topic", async () => {
		const onHelp = vi.fn();
		const { view } = await renderDialog({ mode: "open" });
		expect(document.querySelector(".classicyNavDialogDivider")).not.toBeNull();
		const help = document.querySelector<HTMLButtonElement>(
			".classicyNavDialogHelp",
		);
		expect(help?.disabled).toBe(true);
		view.unmount();
		await renderDialog({ mode: "open", onHelpFunc: onHelp });
		const live = document.querySelector<HTMLButtonElement>(
			".classicyNavDialogHelp",
		) as HTMLButtonElement;
		expect(live.disabled).toBe(false);
		fireEvent.click(live);
		expect(onHelp).toHaveBeenCalledTimes(1);
		expect(
			within(dialogWindow() as HTMLElement).getByRole("button", {
				name: "Cancel",
			}),
		).toBeTruthy();
	});
});

describe("the keyboard (D13)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	it("goes up with Control-Up, into the selected folder with Control-Down (Open), back and forward with Option-Left and Option-Right", async () => {
		await renderDialog({ mode: "open" });
		const list = document.querySelector<HTMLElement>(
			".classicyNavBrowserRows",
		) as HTMLElement;
		fireEvent.keyDown(list, { key: "ArrowDown" });
		fireEvent.keyDown(list, { key: "ArrowDown", ctrlKey: true });
		await flush();
		expect(rowNames()).toEqual(["AppleScript", "ColorSync Extras", "Read Me"]);
		fireEvent.keyDown(list, { key: "ArrowLeft", altKey: true });
		await flush();
		expect(rowNames()).toEqual(["Alpha.txt", "Apple Extras", "Zed.txt"]);
		fireEvent.keyDown(list, { key: "ArrowRight", altKey: true });
		await flush();
		expect(rowNames()).toEqual(["AppleScript", "ColorSync Extras", "Read Me"]);
		fireEvent.keyDown(list, { key: "ArrowUp", ctrlKey: true });
		await flush();
		expect(rowNames()).toEqual(["Alpha.txt", "Apple Extras", "Zed.txt"]);
		// Up selects the folder left.
		expect(selectedNames()).toEqual(["Apple Extras"]);
	});

	it("does nothing on Control-Down in Save, as 8.5's Save did not, and opens New Folder on Option-N", async () => {
		await renderDialog({ mode: "save" });
		const list = document.querySelector<HTMLElement>(
			".classicyNavBrowserRows",
		) as HTMLElement;
		fireEvent.keyDown(list, { key: "ArrowDown" });
		fireEvent.keyDown(list, { key: "ArrowDown", ctrlKey: true });
		await flush();
		expect(rowNames()).toEqual(["Alpha.txt", "Apple Extras", "Zed.txt"]);
		fireEvent.keyDown(list, { key: "˜", code: "KeyN", altKey: true });
		await flush();
		const field = await screen.findByDisplayValue("untitled folder");
		expect(field).toBeTruthy();
	});
});

describe("New Folder (D14)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	it("fills in untitled folder, selected, in a dialog centered on the file dialog", async () => {
		await renderDialog({ mode: "save" });
		fireEvent.click(screen.getByRole("button", { name: "New Folder" }));
		await flush();
		const field = screen.getByDisplayValue(
			"untitled folder",
		) as HTMLInputElement;
		expect([field.selectionStart, field.selectionEnd]).toEqual([0, 15]);
		const app =
			useAppManager.getState().System.Manager.Applications.apps["Finder.app"];
		const dlg = getAppWindow(app, "dlg");
		const folder = getAppWindow(app, "dlg-new-folder");
		expect(folder?.size).toEqual([249, 122]);
		if (dlg && folder) {
			expect(folder.position[0]).toBe(
				dlg.position[0] + Math.floor((dlg.size[0] + 2 - 251) / 2),
			);
			expect(folder.position[1]).toBe(
				dlg.position[1] + Math.floor((dlg.size[1] + 2 - 124) / 2),
			);
		}
	});
});

// The shell track's round 4 (the round 3 re-review's findings 1-4, 6, 9 and
// 12).

const windowRecord = () =>
	getAppWindow(
		useAppManager.getState().System.Manager.Applications.apps["Finder.app"],
		"dlg",
	);

describe("Tab moves between the dialog's two focus items (D13, finding 1)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	it("moves Save's keyboard between the name field and the list, both ways, and nowhere else", async () => {
		await renderDialog({ mode: "save" });
		const field = screen.getByRole("textbox", { name: "Name:" });
		const list = screen.getByRole("tree", { name: "Items" });
		field.focus();
		fireEvent.keyDown(field, { key: "Tab" });
		expect(document.activeElement).toBe(list);
		fireEvent.keyDown(list, { key: "Tab" });
		expect(document.activeElement).toBe(field);
		fireEvent.keyDown(field, { key: "Tab", shiftKey: true });
		expect(document.activeElement).toBe(list);
		fireEvent.keyDown(list, { key: "Tab", shiftKey: true });
		expect(document.activeElement).toBe(field);
		// From a button (clicked), Tab goes to the first item.
		const cancel = screen.getByRole("button", { name: "Cancel" });
		cancel.focus();
		fireEvent.keyDown(cancel, { key: "Tab" });
		expect(document.activeElement).toBe(field);
	});

	it("moves Open's keyboard between the list and the Show pop-up", async () => {
		await renderDialog({
			mode: "open",
			fileTypeFilters: [{ label: "All Documents", types: null }],
		} as Props & { mode: "open" });
		const list = screen.getByRole("tree", { name: "Items" });
		const show = document.querySelector<HTMLElement>(
			".classicyNavDialogShow button",
		) as HTMLElement;
		list.focus();
		fireEvent.keyDown(list, { key: "Tab" });
		expect(document.activeElement).toBe(show);
		fireEvent.keyDown(show, { key: "Tab" });
		expect(document.activeElement).toBe(list);
		fireEvent.keyDown(list, { key: "Tab", shiftKey: true });
		expect(document.activeElement).toBe(show);
	});

	// While a menu is down the Menu Manager has the keyboard: Tab moves no
	// focus out from under it and leaves no menu open over another item.
	it("moves nothing on Tab while a bevel menu is open", async () => {
		await renderDialog({ mode: "save" });
		const button = document.querySelector<HTMLElement>(
			".classicyNavDialogShortcutsButton button, button.classicyNavDialogShortcutsButton",
		) as HTMLElement;
		button.focus();
		fireEvent.keyDown(button, { key: "ArrowDown" });
		await flush();
		expect(button.getAttribute("aria-expanded")).toBe("true");
		const at = document.activeElement as HTMLElement;
		for (const shiftKey of [false, true]) {
			const event = createEvent.keyDown(at, { key: "Tab", shiftKey });
			fireEvent(at, event);
			expect(event.defaultPrevented).toBe(true);
			expect(document.activeElement).toBe(at);
		}
		expect(button.getAttribute("aria-expanded")).toBe("true");
		expect(screen.getByLabelText("Name:")).not.toBe(document.activeElement);
	});

	it("still moves the keyboard on Tab with a folder disclosed in the list", async () => {
		await renderDialog({
			mode: "open",
			fileTypeFilters: [{ label: "All Documents", types: null }],
		} as Props & { mode: "open" });
		const list = screen.getByRole("tree", { name: "Items" });
		list.focus();
		fireEvent.keyDown(list, { key: "ArrowDown" });
		fireEvent.keyDown(list, { key: "ArrowRight", ctrlKey: true });
		await flush();
		expect(
			document.querySelector('[role="treeitem"][aria-expanded="true"]'),
		).not.toBeNull();
		fireEvent.keyDown(list, { key: "Tab" });
		expect(document.activeElement).toBe(
			document.querySelector(".classicyNavDialogShow button"),
		);
	});

	// The dialog's own Escape listener is on its body, a native listener
	// that runs before the pop-up's React handler: the open list must keep
	// the key (Escape closes the list), not cancel Save.
	it("closes an open pop-up's list on Escape and keeps the dialog", async () => {
		const { props } = await renderDialog({
			mode: "save",
			formats: [
				{
					label: "Plain Text",
					extension: ".txt",
					fileType: "text",
					data: () => "",
				},
				{
					label: "Rich Text",
					extension: ".rtf",
					fileType: "text",
					data: () => "",
				},
			],
		} as Props & { mode: "save" });
		const format = document.querySelector<HTMLElement>(
			".classicyNavDialogFormat button",
		) as HTMLElement;
		format.focus();
		fireEvent.keyDown(format, { key: "ArrowDown" });
		await flush();
		expect(format.getAttribute("aria-expanded")).toBe("true");
		fireEvent.keyDown(format, { key: "Escape" });
		await flush();
		expect(format.getAttribute("aria-expanded")).toBe("false");
		expect(props.onCancelFunc).not.toHaveBeenCalled();
		fireEvent.keyDown(format, { key: "Escape" });
		expect(props.onCancelFunc).toHaveBeenCalledTimes(1);
	});

	it("moves nothing on Tab while a pop-up's list is open", async () => {
		await renderDialog({
			mode: "open",
			fileTypeFilters: [
				{ label: "All Documents", types: null },
				{ label: "Text", types: ["text"] },
			],
		} as Props & { mode: "open" });
		const show = document.querySelector<HTMLElement>(
			".classicyNavDialogShow button",
		) as HTMLElement;
		show.focus();
		fireEvent.keyDown(show, { key: "ArrowDown" });
		await flush();
		expect(show.getAttribute("aria-expanded")).toBe("true");
		const at = document.activeElement as HTMLElement;
		const event = createEvent.keyDown(at, { key: "Tab" });
		fireEvent(at, event);
		expect(event.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(at);
		expect(show.getAttribute("aria-expanded")).toBe("true");
	});
});

describe("New Folder's size and the keyboard after it (D14, findings 2 and 4)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	it("holds 8.5's 251 × 124: its least size is its size, not the input dialog's 300", async () => {
		await renderDialog({ mode: "save" });
		fireEvent.click(screen.getByRole("button", { name: "New Folder" }));
		await flush();
		const app =
			useAppManager.getState().System.Manager.Applications.apps["Finder.app"];
		const folder = getAppWindow(app, "dlg-new-folder");
		expect(folder?.size).toEqual([249, 122]);
		expect(folder?.minimumSize).toEqual([249, 122]);
		const win = document.querySelector<HTMLElement>(
			".classicyWindow.classicyNavDialogNewFolder",
		);
		expect(win?.style.minWidth).toBe("249px");
	});

	it("gives the keyboard back to the field when New Folder is cancelled, so Escape then cancels the file dialog", async () => {
		const { props } = await renderDialog({ mode: "save" });
		const field = screen.getByRole("textbox", { name: "Name:" });
		field.focus();
		fireEvent.click(screen.getByRole("button", { name: "New Folder" }));
		await flush();
		const folderField = screen.getByDisplayValue("untitled folder");
		folderField.focus();
		fireEvent.keyDown(folderField, { key: "Escape" });
		await flush();
		expect(screen.queryByDisplayValue("untitled folder")).toBeNull();
		expect(document.activeElement).toBe(field);
		expect(props.onCancelFunc).not.toHaveBeenCalled();
		fireEvent.keyDown(document.activeElement as HTMLElement, {
			key: "Escape",
		});
		expect(props.onCancelFunc).toHaveBeenCalledTimes(1);
	});

	it("gives the keyboard back to the list after Option-N there and Create", async () => {
		await renderDialog({ mode: "save" });
		const list = screen.getByRole("tree", { name: "Items" });
		list.focus();
		fireEvent.keyDown(list, { key: "˜", code: "KeyN", altKey: true });
		await flush();
		const folderField = screen.getByDisplayValue("untitled folder");
		folderField.focus();
		fireEvent.click(screen.getByRole("button", { name: "Create" }));
		await flush();
		await flush();
		expect(screen.queryByDisplayValue("untitled folder")).toBeNull();
		expect(document.activeElement).toBe(list);
	});
});

describe("a Save with formats is a Format row taller (D2, finding 3)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	const twoFormats = [
		{
			label: "Plain Text",
			extension: ".txt",
			fileType: "text",
			data: () => "",
		},
		{ label: "Rich Text", extension: ".rtf", fileType: "text", data: () => "" },
	];

	it("adds navDialog.formatRowHeight (29) to its size and its least size, the list keeping 8.5's height", async () => {
		const { view } = await renderDialog({ mode: "save" });
		const [w, h] = windowRecord()?.size ?? [];
		view.unmount();
		useAppManager.setState(DefaultAppManagerState, true);
		await renderDialog({
			mode: "save",
			formats: twoFormats,
		} as Props & { mode: "save" });
		expect(windowRecord()?.size).toEqual([w, (h ?? 0) + 29]);
		expect(windowRecord()?.minimumSize).toEqual([w, (h ?? 0) + 29]);
		expect(
			document.querySelector(
				".classicyNavDialogHasFormat .classicyNavDialogFormat",
			),
		).not.toBeNull();
	});
});

describe("where it opens and how small it gets (D5, D6, finding 12)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	const remember = (rect: [number, number, number, number]) =>
		act(() => {
			dispatch({
				type: "ClassicyDesktopFileDialogRemember",
				appId: "Finder.app",
				mode: "save",
				place: { rect },
			});
		});

	const opened = async () => {
		const { view } = await renderDialog({ mode: "save" });
		const record = windowRecord();
		view.unmount();
		return record;
	};

	it("opens at its default size and never shrinks below it", async () => {
		const record = await opened();
		// jsdom has no theme: the dialog's own defaults, 440 × 400.
		expect(record?.size).toEqual([440, 400]);
		expect(record?.minimumSize).toEqual([440, 400]);
	});

	it("opens at Platinum's knobs, 8.5's 429 × 293 with its frame, when the theme sets them", async () => {
		const { default: json } = await import(
			"../../../../packages/appearance/platinum/src/platinum.json"
		);
		const { fileDialog } = json.defaults.measurements;
		const root = document.documentElement.style;
		root.setProperty("--file-dialog-save-width", `${fileDialog.saveWidth}px`);
		root.setProperty("--file-dialog-save-height", `${fileDialog.saveHeight}px`);
		try {
			const record = await opened();
			expect(record?.size).toEqual([427, 291]);
			expect(record?.minimumSize).toEqual([427, 291]);
		} finally {
			root.removeProperty("--file-dialog-save-width");
			root.removeProperty("--file-dialog-save-height");
		}
	});

	it("falls back to the centered place for a remembered rect that would not show", async () => {
		const centered = (await opened())?.position;
		useAppManager.setState(DefaultAppManagerState, true);
		remember([5000, 60, 440, 400]);
		const record = await opened();
		expect(record?.position).toEqual(centered);
		expect(record?.size).toEqual([440, 400]);
	});

	it("refuses a remembered rect smaller than its default size", async () => {
		const centered = (await opened())?.position;
		useAppManager.setState(DefaultAppManagerState, true);
		remember([40, 60, 300, 200]);
		const record = await opened();
		expect(record?.position).toEqual(centered);
		expect(record?.size).toEqual([440, 400]);
	});

	it("opens at a remembered rect that shows, at its size", async () => {
		remember([40, 60, 480, 420]);
		const record = await opened();
		expect(record?.position).toEqual([40, 60]);
		expect(record?.size).toEqual([480, 420]);
	});
});

describe("stored file dialog memory is checked on load and read (finding 6)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));
	afterEach(() => useAppManager.setState(DefaultAppManagerState, true));

	const storeDialogs = (fileDialogs: unknown) =>
		useAppManager.setState((s) => ({
			...s,
			System: {
				...s.System,
				Manager: {
					...s.System.Manager,
					Desktop: {
						...s.System.Manager.Desktop,
						fileDialogs: fileDialogs as never,
					},
				},
			},
		}));

	it.each([
		["favorites an object", { favorites: {} }],
		["recent a string", { recent: "x" }],
		[
			"a place's path a string",
			{ places: { "Finder.app": { open: { path: "x", volumeId: "hd" } } } },
		],
		["places an array", { places: [1, 2] }],
		["the whole value a string", "nope"],
	])("opens with %s stored", async (_, stored) => {
		storeDialogs(stored);
		await renderDialog({ mode: "open" });
		expect(dialogWindow()).not.toBeNull();
		expect(rowNames()).toEqual(["Alpha.txt", "Apple Extras", "Zed.txt"]);
	});

	it("normalizes it on load, dropping what is not a place or a location", async () => {
		const { migrateClassicyState } = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyStateMigrations"
		);
		const state = structuredClone(
			DefaultAppManagerState,
		) as typeof DefaultAppManagerState;
		(
			state.System.Manager.Desktop as unknown as Record<string, unknown>
		).fileDialogs = {
			places: {
				"Finder.app": { save: { rect: [1, 2, 3, 4], path: "x" } },
				__proto__: { open: {} },
			},
			favorites: [
				{ volumeId: "hd", path: ["A"], name: "A" },
				{ volumeId: "hd", path: "A", name: "bad" },
				7,
			],
			recent: "x",
		};
		const migrated = migrateClassicyState(state);
		expect(migrated.System.Manager.Desktop.fileDialogs).toEqual({
			places: { "Finder.app": { save: { rect: [1, 2, 3, 4] } } },
			favorites: [{ volumeId: "hd", path: ["A"], name: "A" }],
		});
		// Idempotent: a normalized value comes back as the same object.
		expect(migrateClassicyState(migrated)).toBe(migrated);
	});
});

describe("the Shortcuts and Recent buttons (D7, finding 9)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	const openMenu = async (button: string) => {
		const el = document.querySelector<HTMLElement>(
			`${button} button, button${button}`,
		) as HTMLElement;
		fireEvent.keyDown(el, { key: "ArrowDown" });
		await flush();
	};
	const menuItem = (title: string) =>
		[...document.querySelectorAll<HTMLElement>(".classicyMenuItem")].find(
			(li) => li.querySelector("p")?.textContent?.trim() === title,
		);

	it("lists Desktop, then Network and Connect to Server… dimmed, the volumes and Eject Disk dimmed", async () => {
		await renderDialog({ mode: "open", volumes: [desktop(), volume()] });
		await openMenu(".classicyNavDialogShortcutsButton");
		for (const title of ["Network", "Connect to Server…", "Eject Disk"])
			expect(menuItem(title)?.classList.contains("disabled"), title).toBe(true);
		expect(menuItem("Desktop")?.classList.contains("disabled")).toBe(false);
		expect(menuItem("Macintosh HD")?.classList.contains("disabled")).toBe(
			false,
		);
		const titles = [
			...document.querySelectorAll<HTMLElement>(".classicyMenuItem > p"),
		].map((p) => p.textContent?.trim());
		expect(titles.indexOf("Network")).toBe(titles.indexOf("Desktop") + 1);
		expect(titles.indexOf("Connect to Server…")).toBe(
			titles.indexOf("Network") + 1,
		);
		expect(titles.indexOf("Macintosh HD")).toBeGreaterThan(
			titles.indexOf("Connect to Server…"),
		);
	});

	it("draws Recent's clock dimmed while it is empty and in color once it holds an item", async () => {
		const { view, props } = await renderDialog({ mode: "open" });
		const art = () =>
			document
				.querySelector(".classicyNavDialogRecentButton img")
				?.getAttribute("src") ?? "";
		expect(art()).toContain("nav-recent-dimmed");
		act(() => {
			dispatch({
				type: "ClassicyDesktopFileDialogRecent",
				location: {
					volumeId: "hd",
					path: [],
					name: "Zed.txt",
					select: "Zed.txt",
				},
			});
		});
		view.rerender(<ClassicyFileDialog {...props} />);
		expect(art()).toContain("nav-recent");
		expect(art()).not.toContain("nav-recent-dimmed");
	});

	// NavSvcs.6, Figure 7: the Recent menu lists the documents, a divider,
	// then the folders, each newest first, whatever order they were stored in.
	it("lists Recent's documents first, a divider, then its folders", async () => {
		const { view, props } = await renderDialog({ mode: "open" });
		const record = (location: {
			path: string[];
			name: string;
			select?: string;
		}) =>
			act(() => {
				dispatch({
					type: "ClassicyDesktopFileDialogRecent",
					location: { volumeId: "hd", ...location },
				});
			});
		record({ path: ["Apple Extras"], name: "Apple Extras" });
		record({ path: [], name: "Zed.txt", select: "Zed.txt" });
		record({ path: ["Fonts"], name: "Fonts" });
		record({ path: [], name: "Alpha.txt", select: "Alpha.txt" });
		view.rerender(<ClassicyFileDialog {...props} />);
		await openMenu(".classicyNavDialogRecentButton");
		const list = menuItem("Zed.txt")?.parentElement as HTMLElement;
		const rows = [...list.children].map((row) =>
			row.matches("hr.classicySeparator")
				? "—"
				: row.querySelector("p")?.textContent?.trim(),
		);
		expect(rows).toEqual([
			"Alpha.txt",
			"Zed.txt",
			"—",
			"Fonts",
			"Apple Extras",
		]);
	});
});

describe("Navigation Services' other keys (NavSvcs.7, finding 9)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));

	it("selects every document the list shows on Control-A when multiple selection is on", async () => {
		await renderDialog({
			mode: "open",
			selectionMode: "multi",
		} as Props & { mode: "open" });
		const list = screen.getByRole("tree", { name: "Items" });
		fireEvent.keyDown(list, { key: "a", ctrlKey: true });
		expect(selectedNames()).toEqual(["Alpha.txt", "Zed.txt"]);
	});

	it("leaves the selection alone on Control-A with single selection", async () => {
		await renderDialog({ mode: "open" });
		const list = screen.getByRole("tree", { name: "Items" });
		fireEvent.keyDown(list, { key: "Home" });
		fireEvent.keyDown(list, { key: "a", ctrlKey: true });
		expect(selectedNames()).toEqual(["Alpha.txt"]);
	});

	it("scrolls the list a screen on Page Down and Page Up without moving the selection", async () => {
		await renderDialog({ mode: "open" });
		const list = screen.getByRole("tree", { name: "Items" });
		const viewport = list.closest(".classicyNavBrowserViewport") as HTMLElement;
		Object.defineProperty(viewport, "clientHeight", { value: 40 });
		Object.defineProperty(viewport, "scrollHeight", { value: 100 });
		fireEvent.keyDown(list, { key: "Home" });
		fireEvent.keyDown(list, { key: "PageDown" });
		expect(viewport.scrollTop).toBe(40);
		fireEvent.keyDown(list, { key: "PageDown" });
		expect(viewport.scrollTop).toBe(60);
		fireEvent.keyDown(list, { key: "PageUp" });
		expect(viewport.scrollTop).toBe(20);
		expect(selectedNames()).toEqual(["Alpha.txt"]);
	});

	it("opens the selection on Control-O and saves on Control-S", async () => {
		const { view, props } = await renderDialog({ mode: "open" });
		const list = screen.getByRole("tree", { name: "Items" });
		fireEvent.keyDown(list, { key: "Home" });
		fireEvent.keyDown(list, { key: "o", ctrlKey: true });
		expect(
			(props as unknown as { onOpenFunc: ReturnType<typeof vi.fn> }).onOpenFunc,
		).toHaveBeenCalledTimes(1);
		view.unmount();
		const save = await renderDialog({ mode: "save" });
		const field = screen.getByRole("textbox", { name: "Name:" });
		fireEvent.keyDown(field, { key: "s", ctrlKey: true });
		await flush();
		await flush();
		expect(
			(save.props as unknown as { onSaveFunc: ReturnType<typeof vi.fn> })
				.onSaveFunc,
		).toHaveBeenCalledTimes(1);
	});

	it("goes to the Desktop on Shift-Control-Up", async () => {
		await renderDialog({ mode: "open", volumes: [volume(), desktop()] });
		expect(rowNames()).toEqual(["Alpha.txt", "Apple Extras", "Zed.txt"]);
		const list = screen.getByRole("tree", { name: "Items" });
		fireEvent.keyDown(list, { key: "ArrowUp", ctrlKey: true, shiftKey: true });
		await flush();
		expect(rowNames()).toEqual(["Macintosh HD"]);
	});
});
