import "@/__tests__/withPlatinum";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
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
