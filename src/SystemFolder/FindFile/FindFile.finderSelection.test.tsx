// Find File's "in the Finder selection", on a whole desktop (Mac OS 8.1,
// observed on Infinite Mac): offered once the Finder has a folder or disk
// selected (dimmed with none, or with only files), it searches the
// selection as it is when Find is clicked; with nothing left selected, Find
// searches every disk and the pop-up reads "on all disks"; a launch never
// starts in it. The Finder publishes its windows' and the desktop's
// selections for it, never storing them.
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
	sanitizeStateForPersistence,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { resetClassicyFinderSelectionForTests } from "@/SystemFolder/Finder/ClassicyFinderSelection.internal";
import { FIND_FILE_APP_ID } from "@/SystemFolder/FindFile/FindFileContext";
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

const DOCUMENTS = "Macintosh HD:Documents";
const PROJECTS = `${DOCUMENTS}:Projects`;

const findFile = () =>
	useAppManager.getState().System.Manager.Applications.apps[FIND_FILE_APP_ID];
const storedLocation = () =>
	(findFile()?.data as { location?: string } | undefined)?.location;

beforeEach(() => {
	localStorage.clear();
	resetClassicyFinderSelectionForTests();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
	const fs = new ClassicyFileSystem();
	fs.writeFile(`${PROJECTS}:Plan.txt`, "plan", { _type: T.TextFile });
	fs.writeFile(`${DOCUMENTS}:Plan B.txt`, "b", { _type: T.TextFile });
	fs.writeFile("Macintosh HD:Plan C.txt", "c", { _type: T.TextFile });
});
afterEach(() => {
	cleanup();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const findWindow = () =>
	screen
		.queryAllByText("Find items")[0]
		?.closest<HTMLElement>(".classicyWindow");
const resultsWindow = () =>
	screen.queryByText("Items Found")?.closest<HTMLElement>(".classicyWindow");
const locationButton = () =>
	document.getElementById("classicy-find-file-location") as HTMLElement;

const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop controlStrip={false} />
		</ClassicyAppManagerProvider>,
	);

/** Documents open in an icon view, as a Finder window. */
const openDocuments = async () => {
	act(() => {
		dispatch({ type: "ClassicyAppFinderOpenFolder", path: DOCUMENTS });
		dispatch({
			type: "ClassicyAppFinderSetFolderView",
			path: DOCUMENTS,
			viewType: "icons",
		});
	});
	await waitFor(() => expect(icon(PROJECTS)).not.toBeNull());
};
const icon = (path: string) =>
	document.querySelector<HTMLElement>(
		`.classicyIcon[data-classicy-file-path="${path}"]`,
	);
const desktopIcon = (path: string) =>
	document.querySelector<HTMLElement>(
		`.classicyDesktopIcon[data-classicy-drop-folder="${path}"]`,
	);

const showFind = async () => {
	act(() => {
		dispatch({ type: "ClassicyAppFindFileShowFind" });
	});
	await waitFor(() => expect(findWindow()).toBeTruthy());
};
const locationOption = async (label: string) => {
	fireEvent.click(locationButton());
	const listbox = await screen.findByRole("listbox");
	return within(listbox)
		.getByText(label)
		.closest('[role="option"]') as HTMLElement;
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
		(row) => row.getAttribute("data-row-id"),
	);
};

describe("Find File in the Finder selection", { timeout: 60_000 }, () => {
	it("is dimmed while the Finder has no folder selected", async () => {
		renderDesktop();
		await openDocuments();
		await showFind();
		const choice = await locationOption("in the Finder selection");
		expect(choice.getAttribute("aria-disabled")).toBe("true");
		fireEvent.click(choice);
		expect(storedLocation()).not.toBe("selection");
	});

	it("searches the folder selected in a Finder window, and the selection as Find finds it", async () => {
		renderDesktop();
		await openDocuments();
		fireEvent.click(icon(PROJECTS) as HTMLElement);
		await showFind();
		const choice = await locationOption("in the Finder selection");
		expect(choice.hasAttribute("aria-disabled")).toBe(false);
		fireEvent.click(choice);
		expect(storedLocation()).toBe("selection");
		expect(locationButton().textContent).toContain("in the Finder selection");
		expect(await find("plan")).toEqual([`${PROJECTS}:Plan.txt`]);

		// The Macintosh HD disk selected on the desktop since: the next Find
		// searches it.
		fireEvent.click(desktopIcon("Macintosh HD") as HTMLElement);
		const found = await find("plan");
		expect(found).toEqual(
			expect.arrayContaining([
				"Macintosh HD:Plan C.txt",
				`${DOCUMENTS}:Plan B.txt`,
				`${PROJECTS}:Plan.txt`,
			]),
		);
	});

	it("leaves a selected file out, and is dimmed for files alone", async () => {
		renderDesktop();
		await openDocuments();
		fireEvent.click(icon(`${DOCUMENTS}:Plan B.txt`) as HTMLElement);
		await showFind();
		expect(
			(await locationOption("in the Finder selection")).getAttribute(
				"aria-disabled",
			),
		).toBe("true");
		fireEvent.keyDown(locationButton(), { key: "Escape" });
		fireEvent.click(icon(PROJECTS) as HTMLElement, { shiftKey: true });
		fireEvent.click(await locationOption("in the Finder selection"));
		expect(await find("plan")).toEqual([`${PROJECTS}:Plan.txt`]);
	});

	it("searches every disk, and says so, once nothing is selected", async () => {
		renderDesktop();
		await openDocuments();
		fireEvent.click(icon(PROJECTS) as HTMLElement);
		await showFind();
		fireEvent.click(await locationOption("in the Finder selection"));
		// Projects deselected in its window.
		fireEvent.click(icon(PROJECTS) as HTMLElement, { shiftKey: true });
		await waitFor(() =>
			expect(locationButton().textContent).toContain("on all disks"),
		);
		const found = await find("plan");
		expect(found).toContain("Macintosh HD:Plan C.txt");
		expect(storedLocation()).toBe("all");
	});

	it("starts a launch on all disks, a folder still selected", async () => {
		renderDesktop();
		await openDocuments();
		fireEvent.click(icon(PROJECTS) as HTMLElement);
		await showFind();
		fireEvent.click(await locationOption("in the Finder selection"));
		expect(storedLocation()).toBe("selection");
		act(() => {
			dispatch({
				type: "ClassicyAppClose",
				app: { id: FIND_FILE_APP_ID },
			});
		});
		await waitFor(() => expect(findWindow()).toBeFalsy());
		await showFind();
		expect(storedLocation()).toBe("all");
		expect(locationButton().textContent).toContain("on all disks");
	});

	it("never stores what the Finder has selected", async () => {
		renderDesktop();
		await openDocuments();
		fireEvent.click(icon(PROJECTS) as HTMLElement);
		await showFind();
		fireEvent.click(await locationOption("in the Finder selection"));
		const saved = JSON.stringify(
			sanitizeStateForPersistence(useAppManager.getState()),
		);
		expect(saved).not.toContain(PROJECTS);
		expect(JSON.stringify({ ...localStorage })).not.toContain(`"${PROJECTS}"`);
	});
});
