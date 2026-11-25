// The Easy Open dialog's keyboard and its Open button, on a whole desktop
// (the feature-review integration's finder fix round). Mac OS 8.1 (Infinite
// Mac): with nothing selected, Down Arrow selects the first application and
// Up Arrow nothing; Tab and Shift-Tab select the first application, and the
// keyboard never leaves the list for a button (findings 5, 9, 25, 32: Tab
// went to Cancel and then out of the dialog, past the dimmed Open, after
// which Return and Escape did nothing; Down selected the second application).
// Return answers once, even where no render falls between the dialog's key
// listener and the list's activation (findings 4 and 26: a scripted key
// opened the document twice). Open brings the chosen application forward
// with the document's window, even when it already shows the document
// (findings 6 and 22: the click bubbled on to the Finder, which came
// forward again).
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
	registerTestRenamePackage,
	TEST_RENAME_PACKAGE_ID,
} from "@/__tests__/testRenamePackage";
import { unregisterClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { openApp } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { registerApp } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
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

const MYSTERY = "Macintosh HD:Documents:Mystery Prefs";
const CLIP = "Macintosh HD:Documents:Mystery Clip";

// An application whose own OpenFile case counts the documents it is handed.
const tallyOpens: string[] = [];
registerApp({
	id: "Tally.app",
	description: "Counts the documents it is handed.",
	prefix: "ClassicyAppTally",
	handler: (ds, action) => {
		if (
			action.type === "ClassicyAppTallyOpenFile" &&
			typeof action.path === "string"
		) {
			tallyOpens.push(action.path);
			openApp(ds, "Tally.app", "Tally", "", { document: action.path });
		}
		return ds;
	},
	actions: {
		ClassicyAppTallyOpenFile: { description: "Count a document." },
	},
});

beforeEach(() => {
	localStorage.clear();
	tallyOpens.length = 0;
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
	const fs = new ClassicyFileSystem();
	fs.writeFile(MYSTERY, "prefs", { _type: T.File });
	fs.writeFile(CLIP, "", {
		_type: T.File,
		_url: "https://example.com/clip.mp4",
	});
});
afterEach(() => {
	cleanup();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const applications = () => useAppManager.getState().System.Manager.Applications;
const apps = () => applications().apps;

const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop controlStrip={false}>
				<ClassicyApp id="Tally.app" name="Tally" icon="" />
			</ClassicyDesktop>
		</ClassicyAppManagerProvider>,
	);

const dialog = () =>
	screen.queryByRole("dialog", {
		name: /Could not find the application program/,
	});
const choices = () =>
	Array.from(
		(dialog() as HTMLElement).querySelectorAll<HTMLElement>('[role="option"]'),
	);
const selectedLabels = () =>
	choices()
		.filter((o) => o.getAttribute("aria-selected") === "true")
		.map((o) => o.textContent);
const button = (name: string) =>
	within(dialog() as HTMLElement).getByRole("button", { name });
const key = (k: string, init: Record<string, unknown> = {}) =>
	act(() => {
		fireEvent.keyDown(document.activeElement as HTMLElement, {
			key: k,
			...init,
		});
	});
const focusInList = () =>
	(dialog()?.querySelector('[role="listbox"]') as HTMLElement | null)?.contains(
		document.activeElement,
	) ?? false;

/** The dialog asking about `path`, as Find File's Open Item asks. */
const ask = async (path = MYSTERY) => {
	act(() => {
		dispatch({
			type: "ClassicyAppFinderOpenFile",
			file: new ClassicyFileSystem().resolve(path),
			path,
		});
	});
	await waitFor(() => expect(dialog()).toBeTruthy());
	await waitFor(() => expect(focusInList()).toBe(true));
};

/** A mouse press, release and click on `el`, as a person clicks it. */
const press = (el: HTMLElement) =>
	act(() => {
		fireEvent.mouseDown(el);
		fireEvent.mouseUp(el);
		fireEvent.click(el, { detail: 1 });
	});

describe("the Easy Open dialog's keyboard", { timeout: 60_000 }, () => {
	it("selects the first application on Down Arrow with nothing selected", async () => {
		renderDesktop();
		await ask();
		expect(selectedLabels()).toEqual([]);
		key("ArrowDown");
		expect(selectedLabels()).toEqual(["HyperCard"]);
		expect((button("Open") as HTMLButtonElement).disabled).toBe(false);
		key("ArrowDown");
		expect(selectedLabels()).toEqual(["Movie Player"]);
	});

	it("selects nothing on Up Arrow with nothing selected", async () => {
		renderDesktop();
		await ask();
		key("ArrowUp");
		key("ArrowUp");
		expect(selectedLabels()).toEqual([]);
		expect((button("Open") as HTMLButtonElement).disabled).toBe(true);
		key("ArrowDown");
		expect(selectedLabels()).toEqual(["HyperCard"]);
	});

	it("selects the first application on Tab and Shift-Tab, the keyboard staying in the list", async () => {
		renderDesktop();
		await ask();
		key("Tab");
		expect(selectedLabels()).toEqual(["HyperCard"]);
		expect(focusInList()).toBe(true);
		key("t");
		expect(selectedLabels()).toEqual(["Tally"]);
		key("Tab");
		expect(selectedLabels()).toEqual(["HyperCard"]);
		expect(focusInList()).toBe(true);
		key("End");
		key("Tab", { shiftKey: true });
		expect(selectedLabels()).toEqual(["HyperCard"]);
		expect(focusInList()).toBe(true);
		for (let i = 0; i < 5; i++) key("Tab");
		expect(focusInList()).toBe(true);
	});

	it("cancels on Escape after Tab", async () => {
		renderDesktop();
		await ask();
		key("Tab");
		key("Tab");
		key("Escape");
		await waitFor(() => expect(dialog()).toBeNull());
		expect(applications().focusedAppId).toBe("Finder.app");
		expect(tallyOpens).toEqual([]);
	});

	it("opens the document once on Return in the list", async () => {
		renderDesktop();
		await ask();
		key("t");
		expect(selectedLabels()).toEqual(["Tally"]);
		const row = document.activeElement as HTMLElement;
		expect(row.getAttribute("role")).toBe("option");
		act(() => {
			fireEvent.keyDown(row, { key: "Enter" });
		});
		await waitFor(() => expect(dialog()).toBeNull());
		expect(tallyOpens).toEqual([MYSTERY]);
	});
});

describe("the Easy Open dialog's Open button", { timeout: 60_000 }, () => {
	/** The application `appId` already showing `path`, the Finder in front. */
	const showingThenFinder = async (path: string, label: string) => {
		await ask(path);
		const row = choices().find((o) => o.textContent === label) as HTMLElement;
		press(row);
		press(button("Open"));
		await waitFor(() => expect(dialog()).toBeNull());
		act(() => {
			dispatch({ type: "ClassicyAppActivate", app: { id: "Finder.app" } });
		});
		expect(applications().focusedAppId).toBe("Finder.app");
	};

	it.each([
		["SimpleText", "SimpleText.app", MYSTERY],
		["Movie Player", "MoviePlayer.app", CLIP],
	])("brings %s forward with the document's window when it already shows it", async (label, appId, path) => {
		renderDesktop();
		await showingThenFinder(path, label);
		await ask(path);
		const row = choices().find((o) => o.textContent === label) as HTMLElement;
		press(row);
		press(button("Open"));
		await waitFor(() => expect(dialog()).toBeNull());
		expect(applications().focusedAppId).toBe(appId);
		const focused = Object.values(apps()[appId].windows ?? {}).filter(
			(w) => w.focused,
		);
		expect(focused.length).toBe(1);
		expect(focused[0]?.id).toContain(path);
	});

	it("brings SimpleText forward after a quit", async () => {
		renderDesktop();
		await showingThenFinder(MYSTERY, "SimpleText");
		act(() => {
			dispatch({ type: "ClassicyAppClose", app: { id: "SimpleText.app" } });
		});
		await ask(MYSTERY);
		press(choices().find((o) => o.textContent === "SimpleText") as HTMLElement);
		press(button("Open"));
		await waitFor(() => expect(dialog()).toBeNull());
		await waitFor(() =>
			expect(applications().focusedAppId).toBe("SimpleText.app"),
		);
		await waitFor(() =>
			expect(
				getAppWindow(apps()["SimpleText.app"], `SimpleText.app_file_${MYSTERY}`)
					?.focused,
			).toBe(true),
		);
	});
});

// C12 (5): the dialog lists the applications mounted on this desktop, by
// the names the active package shows, and a new question starts with
// nothing selected (the dialog is keyed on its document).
describe("the Easy Open dialog's list", { timeout: 60_000 }, () => {
	it("leaves out an application with a saved record that is not mounted", async () => {
		act(() => {
			useAppManager.setState((state) => {
				const next = structuredClone(state);
				next.System.Manager.Applications.apps["Ghost.app"] = {
					id: "Ghost.app",
					name: "Ghost Writer",
					icon: "",
					windows: {},
					open: false,
					data: {},
					handlesFileTypes: [T.TextFile],
				};
				return next;
			}, true);
		});
		renderDesktop();
		await ask();
		const labels = choices().map((o) => o.textContent);
		expect(labels).not.toContain("Ghost Writer");
		expect(labels).toContain("Tally");
	});

	it("lists each application by the name the active package shows", async () => {
		registerTestRenamePackage();
		act(() => {
			dispatch({
				type: "ClassicyDesktopChangeAppearancePackage",
				packageId: TEST_RENAME_PACKAGE_ID,
			});
		});
		try {
			renderDesktop();
			await ask();
			const labels = choices().map((o) => o.textContent);
			expect(labels).toContain("Media Player");
			expect(labels).not.toContain("Movie Player");
		} finally {
			unregisterClassicyAppearancePackage(TEST_RENAME_PACKAGE_ID);
		}
	});

	it("starts a second document's question with nothing selected", async () => {
		renderDesktop();
		await ask(MYSTERY);
		key("t");
		expect(selectedLabels()).toEqual(["Tally"]);
		act(() => {
			dispatch({
				type: "ClassicyAppFinderOpenFile",
				file: new ClassicyFileSystem().resolve(CLIP),
				path: CLIP,
			});
		});
		await waitFor(() =>
			expect(dialog()?.textContent).toContain("“Mystery Clip” ."),
		);
		expect(selectedLabels()).toEqual([]);
		expect((button("Open") as HTMLButtonElement).disabled).toBe(true);
	});
});
