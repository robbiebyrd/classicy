// Find File's "in the Finder selection" follows the place the user acted in
// last, on a whole desktop (fix round 1 of the feature-review integration).
// Mac OS 8.1's Finder had one selection, wherever it was made last, so the
// place acted in last is always the one searched; Classicy keeps one per
// window and one on the desktop, so a place becoming active again (a window
// focused, the desktop clicked, its icon already selected) makes its
// selection the Finder's again. A selection that goes away (its window
// closed, its item trashed) leaves the one before it.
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
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	getClassicyFinderSelection,
	resetClassicyFinderSelectionForTests,
	setClassicyFinderWindowSelection,
} from "@/SystemFolder/Finder/ClassicyFinderSelection.internal";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

vi.mock("howler", () => ({
	Howl: class {
		play = vi.fn();
		stop = vi.fn();
		volume = vi.fn();
		unload = vi.fn();
		playing = vi.fn().mockReturnValue(false);
	},
}));

const HD = "Macintosh HD";
const DOCUMENTS = `${HD}:Documents`;
const PROJECTS = `${DOCUMENTS}:Projects`;
const OTHER = `${HD}:Other`;
const INSIDE = `${OTHER}:Inside`;

beforeEach(() => {
	localStorage.clear();
	resetClassicyFinderSelectionForTests();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
	const fs = new ClassicyFileSystem();
	fs.writeFile(`${PROJECTS}:Plan.txt`, "plan", { _type: T.TextFile });
	fs.writeFile(`${INSIDE}:Plan D.txt`, "d", { _type: T.TextFile });
	fs.writeFile(`${HD}:Plan C.txt`, "c", { _type: T.TextFile });
});
afterEach(() => {
	cleanup();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop controlStrip={false} />
		</ClassicyAppManagerProvider>,
	);

const finderWindow = (title: string) =>
	Array.from(document.querySelectorAll<HTMLElement>(".classicyWindow")).find(
		(win) =>
			win.querySelector(".classicyWindowTitleText")?.textContent === title,
	);
const titleBar = (title: string) =>
	finderWindow(title)?.querySelector(".classicyWindowTitleBar") as HTMLElement;
const icon = (path: string) =>
	document.querySelector<HTMLElement>(
		`.classicyIcon[data-classicy-file-path="${path}"]`,
	);
const row = (path: string) =>
	document.querySelector<HTMLElement>(`tr[data-row-id="${path}"]`);
const desktopIcon = (path: string) =>
	document.querySelector<HTMLElement>(
		`.classicyDesktopIcon[data-classicy-drop-folder="${path}"]`,
	);

/** A folder's Finder window, open in `view`, its first item drawn. */
const openFolder = async (
	path: string,
	view: "icons" | "list",
	item: string,
) => {
	act(() => {
		dispatch({ type: "ClassicyAppFinderOpenFolder", path });
		dispatch({
			type: "ClassicyAppFinderSetFolderView",
			path,
			viewType: view,
		});
	});
	await waitFor(() =>
		expect(view === "icons" ? icon(item) : row(item)).not.toBeNull(),
	);
};

const findWindow = () =>
	screen
		.queryAllByText("Find items")[0]
		?.closest<HTMLElement>(".classicyWindow");
const resultsWindow = () =>
	screen.queryByText("Items Found")?.closest<HTMLElement>(".classicyWindow");
const locationButton = () =>
	document.getElementById("classicy-find-file-location") as HTMLElement;

const showFind = async () => {
	act(() => {
		dispatch({ type: "ClassicyAppFindFileShowFind" });
	});
	await waitFor(() => expect(findWindow()).toBeTruthy());
};
const chooseFinderSelection = async () => {
	fireEvent.click(locationButton());
	const listbox = await screen.findByRole("listbox");
	const choice = within(listbox)
		.getByText("in the Finder selection")
		.closest('[role="option"]') as HTMLElement;
	expect(choice.hasAttribute("aria-disabled")).toBe(false);
	fireEvent.click(choice);
	expect(locationButton().textContent).toContain("in the Finder selection");
};
const find = async (words: string) => {
	fireEvent.change(
		document.getElementById("classicy-find-file-row-0-value") as HTMLElement,
		{ target: { value: words } },
	);
	fireEvent.click(
		within(findWindow() as HTMLElement).getByRole("button", { name: "Find" }),
	);
	await waitFor(() => {
		const win = resultsWindow();
		expect(win).toBeTruthy();
		expect(win?.textContent).toMatch(/Found \d+ Items?/);
	});
	return Array.from(
		resultsWindow()?.querySelectorAll("tbody tr[data-row-id]") ?? [],
		(found) => found.getAttribute("data-row-id"),
	);
};

describe("the Finder selection follows the place acted in last", {
	timeout: 60_000,
}, () => {
	it("is a window's again once that window is made active before Find", async () => {
		renderDesktop();
		await openFolder(DOCUMENTS, "icons", PROJECTS);
		fireEvent.click(icon(PROJECTS) as HTMLElement);
		await openFolder(OTHER, "icons", INSIDE);
		fireEvent.click(icon(INSIDE) as HTMLElement);
		expect(getClassicyFinderSelection()).toEqual([INSIDE]);
		// Documents brought forward by its title bar: Projects is highlighted
		// in the active window, Inside in the one behind.
		fireEvent.click(titleBar("Documents"));
		await waitFor(() =>
			expect(finderWindow("Documents")?.classList.contains("active")).toBe(
				true,
			),
		);
		expect(getClassicyFinderSelection()).toEqual([PROJECTS]);
		await showFind();
		await chooseFinderSelection();
		expect(await find("plan")).toEqual([`${PROJECTS}:Plan.txt`]);
	});

	it("is the desktop's again when its icon, already selected, is clicked", async () => {
		renderDesktop();
		fireEvent.click(desktopIcon(HD) as HTMLElement);
		expect(getClassicyFinderSelection()).toEqual([HD]);
		await openFolder(DOCUMENTS, "list", PROJECTS);
		act(() => {
			fireEvent.mouseDown(row(PROJECTS) as HTMLElement);
			fireEvent.click(row(PROJECTS) as HTMLElement);
		});
		expect(getClassicyFinderSelection()).toEqual([PROJECTS]);
		// The disk's icon is still the desktop's selection: clicked again.
		fireEvent.click(desktopIcon(HD) as HTMLElement);
		expect(getClassicyFinderSelection()).toEqual([HD]);
		await showFind();
		await chooseFinderSelection();
		expect(await find("plan")).toEqual(
			expect.arrayContaining([
				`${HD}:Plan C.txt`,
				`${INSIDE}:Plan D.txt`,
				`${PROJECTS}:Plan.txt`,
			]),
		);
	});

	it("is the desktop's again when its selected icon is clicked while the desktop is active", async () => {
		renderDesktop();
		fireEvent.click(desktopIcon(HD) as HTMLElement);
		expect(getClassicyFinderSelection()).toEqual([HD]);
		// A window's selection published since, with the desktop still the
		// active place (no window was focused).
		act(() => setClassicyFinderWindowSelection(OTHER, [INSIDE]));
		expect(getClassicyFinderSelection()).toEqual([INSIDE]);
		// A later click: each click stamps a new time.
		await new Promise((resolve) => setTimeout(resolve, 5));
		fireEvent.click(desktopIcon(HD) as HTMLElement);
		expect(getClassicyFinderSelection()).toEqual([HD]);
	});

	// Re-review 1, N1: the Finder in front with no window focused is also a
	// passing state (Find File's Open Item of a folder whose window is not
	// open yet, before it mounts); only a click on the desktop is an act
	// there. 8.1 kept its selection when a folder's window opened (g2).
	it("stays with a window's selection when Find File opens a folder not open yet", async () => {
		renderDesktop();
		fireEvent.click(desktopIcon(HD) as HTMLElement);
		await openFolder(DOCUMENTS, "icons", PROJECTS);
		fireEvent.click(icon(PROJECTS) as HTMLElement);
		expect(getClassicyFinderSelection()).toEqual([PROJECTS]);
		await showFind();
		// Open Item on a folder whose window is not open (Find File's ⌥O).
		act(() => {
			dispatch({
				type: "ClassicyAppFinderOpenFolder",
				path: OTHER,
				focus: true,
			});
		});
		await waitFor(() =>
			expect(finderWindow("Other")?.classList.contains("active")).toBe(true),
		);
		expect(getClassicyFinderSelection()).toEqual([PROJECTS]);
		act(() => {
			dispatch({ type: "ClassicyAppFindFileShowFind" });
		});
		await waitFor(() => expect(findWindow()).toBeTruthy());
		await chooseFinderSelection();
		expect(await find("plan")).toEqual([`${PROJECTS}:Plan.txt`]);
	});

	it("passes back to the desktop's disk when the window holding it closes", async () => {
		renderDesktop();
		fireEvent.click(desktopIcon(HD) as HTMLElement);
		await openFolder(DOCUMENTS, "icons", PROJECTS);
		fireEvent.click(icon(PROJECTS) as HTMLElement);
		expect(getClassicyFinderSelection()).toEqual([PROJECTS]);
		fireEvent.click(
			within(finderWindow("Documents") as HTMLElement).getByRole("button", {
				name: "Close",
			}),
		);
		await waitFor(() => expect(icon(PROJECTS)).toBeNull());
		expect(getClassicyFinderSelection()).toEqual([HD]);
		await showFind();
		await chooseFinderSelection();
		expect(await find("plan")).toContain(`${HD}:Plan C.txt`);
	});

	it("passes back to the desktop's disk when the folder selected in a list view goes to the Trash", async () => {
		renderDesktop();
		fireEvent.click(desktopIcon(HD) as HTMLElement);
		await openFolder(DOCUMENTS, "list", PROJECTS);
		act(() => {
			fireEvent.mouseDown(row(PROJECTS) as HTMLElement);
			fireEvent.click(row(PROJECTS) as HTMLElement);
		});
		expect(getClassicyFinderSelection()).toEqual([PROJECTS]);
		// Delete in the list: the Finder moves the selection to the Trash.
		fireEvent.keyDown(row(PROJECTS) as HTMLElement, { key: "Backspace" });
		await waitFor(() => expect(row(PROJECTS)).toBeNull());
		expect(getClassicyFinderSelection()).toEqual([HD]);
		await showFind();
		await chooseFinderSelection();
		expect(await find("plan")).toEqual(
			expect.arrayContaining([`${HD}:Plan C.txt`, `${INSIDE}:Plan D.txt`]),
		);
	});
});
