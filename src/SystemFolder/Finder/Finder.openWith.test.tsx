// Opening a document no application opens, on a whole desktop (fix round 3
// of the feature-review integration, re-review 2, R2-2). Mac OS 8.1 (Infinite
// Mac): Find File's Open Item, or a double-click in a Finder window, on such a
// document put the Finder in front with Mac OS Easy Open's dialog: the
// caution icon, "Could not find the application program that created the
// document named “…” .", "To open the document, select an alternate program,
// with or without translation:", a list of applications, "Show only
// recommended choices" (checked, dimmed) and Cancel / Open, Open dimmed until
// a choice. A choice opened the document in it (Open, Return, a
// double-click); typing selected; Cancel or Escape opened nothing and left
// the Finder in front, and the Finder's ⌘F then brought Find File back with
// Items Found in front. With Easy Open's translation off, the Finder's own
// stop alert: "The document “…” could not be opened, because the
// application program that created it could not be found." Classicy drew a
// stub Finder window showing the document's path.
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
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	FIND_FILE_APP_ID,
	FIND_FILE_RESULTS_WINDOW_ID,
	FIND_FILE_WINDOW_ID,
} from "@/SystemFolder/FindFile/FindFileContext";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ensureClassicyDesktopFolder } from "@/SystemFolder/SystemResources/File/ClassicyFileMove";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

vi.mock("howler", () => ({
	Howl: class {
		play = vi.fn();
		stop = vi.fn();
		volume = vi.fn();
		unload = vi.fn();
		playing = vi.fn().mockReturnValue(false);
	},
}));

const SHARED = "Macintosh HD:Users:Shared";
const MYSTERY = "Macintosh HD:Documents:Mystery Prefs";

beforeEach(() => {
	localStorage.clear();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
	new ClassicyFileSystem().writeFile(MYSTERY, "prefs", { _type: T.File });
});
afterEach(() => {
	cleanup();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const applications = () => useAppManager.getState().System.Manager.Applications;
const apps = () => applications().apps;

const renderDesktop = (props: Record<string, boolean> = {}) =>
	render(
		<ClassicyAppManagerProvider {...props}>
			<ClassicyDesktop controlStrip={false} />
		</ClassicyAppManagerProvider>,
	);

/** The item titled `title` in the menu bar's current app menu. */
const menuItem = (title: string): ClassicyMenuItem => {
	const walk = (
		items: ClassicyMenuItem[] = [],
	): ClassicyMenuItem | undefined => {
		for (const item of items) {
			if (item.title === title) return item;
			const found = walk(item.menuChildren);
			if (found) return found;
		}
		return undefined;
	};
	const item = walk(useAppManager.getState().System.Manager.Desktop.appMenu);
	if (!item) throw new Error(`No menu item ${title}`);
	return item;
};
const choose = (title: string) =>
	act(() => {
		menuItem(title).onClickFunc?.();
	});

const findWindow = () =>
	screen
		.queryAllByText("Find items")[0]
		?.closest<HTMLElement>(".classicyWindow");
const resultsWindow = () =>
	screen.queryByText("Items Found")?.closest<HTMLElement>(".classicyWindow");

/** Find File's Items Found holding `path` first, Find File in front. */
const found = async (words: string, path: string) => {
	act(() => {
		dispatch({ type: "ClassicyAppFindFileShowFind" });
	});
	await waitFor(() => expect(findWindow()).toBeTruthy());
	fireEvent.change(
		document.getElementById("classicy-find-file-row-0-value") as HTMLElement,
		{ target: { value: words } },
	);
	fireEvent.click(
		within(findWindow() as HTMLElement).getByRole("button", { name: "Find" }),
	);
	await waitFor(() => expect(resultsWindow()).toBeTruthy());
	await waitFor(() =>
		expect(
			within(resultsWindow() as HTMLElement).getAllByText(
				path.slice(path.lastIndexOf(":") + 1),
			).length,
		).toBeGreaterThan(0),
	);
};

const dialog = () =>
	screen.queryByRole("dialog", {
		name: /Could not find the application program/,
	});
const choices = () =>
	Array.from(
		(dialog() as HTMLElement).querySelectorAll<HTMLElement>('[role="option"]'),
	);
const choice = (label: string) =>
	choices().find((o) => o.textContent === label) as HTMLElement;
const button = (name: string) =>
	within(dialog() as HTMLElement).getByRole("button", { name });
const stubWindows = () =>
	Array.from(document.querySelectorAll(".classicyWindow")).filter((w) =>
		w.id.includes("_file_"),
	);

/** The question shown for `name`, with nothing opened. */
const expectAsked = (name: string) => {
	const box = dialog() as HTMLElement;
	expect(box).toBeTruthy();
	expect(box.textContent).toContain(
		`Could not find the application program that created the document named “${name}” .`,
	);
	expect(box.textContent).toContain(
		"To open the document, select an alternate program, with or without translation:",
	);
	const recommended = within(box).getByRole("checkbox", {
		name: "Show only recommended choices",
	}) as HTMLInputElement;
	expect(recommended.checked).toBe(true);
	expect(recommended.disabled).toBe(true);
	expect((button("Open") as HTMLButtonElement).disabled).toBe(true);
	expect(applications().focusedAppId).toBe("Finder.app");
	expect(stubWindows()).toEqual([]);
	// The question has the keyboard; Items Found no longer does.
	expect(box.contains(document.activeElement)).toBe(true);
};

const doubleClick = (el: Element) =>
	act(() => {
		fireEvent.mouseDown(el);
		fireEvent.mouseUp(el);
		fireEvent.click(el, { detail: 1 });
		fireEvent.doubleClick(el, { detail: 2 });
	});

describe("a document no application opens", { timeout: 60_000 }, () => {
	it("asks from Find File's Open Item, and Cancel opens nothing; ⌥F then brings Items Found back", async () => {
		renderDesktop();
		await found("shared", SHARED);
		choose("Open Item");
		await waitFor(() => expect(dialog()).toBeTruthy());
		expectAsked("Shared");
		// The applications that open documents, by name, never the Finder.
		const labels = choices().map((o) => o.textContent);
		expect(labels).toContain("SimpleText");
		expect(labels).not.toContain("Finder");
		expect(labels).toEqual(
			[...labels].sort((a, b) =>
				(a ?? "").localeCompare(b ?? "", undefined, { sensitivity: "base" }),
			),
		);

		fireEvent.click(button("Cancel"));
		await waitFor(() => expect(dialog()).toBeNull());
		expect(applications().focusedAppId).toBe("Finder.app");
		expect(stubWindows()).toEqual([]);
		expect(apps()["SimpleText.app"]?.data?.openFiles ?? []).toEqual([]);

		choose("Find…");
		expect(applications().focusedAppId).toBe(FIND_FILE_APP_ID);
		expect(
			getAppWindow(apps()[FIND_FILE_APP_ID], FIND_FILE_RESULTS_WINDOW_ID)
				?.focused,
		).toBe(true);
		expect(
			getAppWindow(apps()[FIND_FILE_APP_ID], FIND_FILE_WINDOW_ID)?.focused,
		).toBe(false);
	});

	it("opens it in the application chosen, with Open", async () => {
		renderDesktop();
		await found("mystery", MYSTERY);
		choose("Open Item");
		await waitFor(() => expect(dialog()).toBeTruthy());
		expectAsked("Mystery Prefs");
		fireEvent.click(choice("SimpleText"));
		expect((button("Open") as HTMLButtonElement).disabled).toBe(false);
		fireEvent.click(button("Open"));
		await waitFor(() => expect(dialog()).toBeNull());
		expect(apps()["SimpleText.app"]?.data?.openFiles).toEqual([MYSTERY]);
		expect(applications().focusedAppId).toBe("SimpleText.app");
		await waitFor(() =>
			expect(
				document.getElementById(`SimpleText.app_file_${MYSTERY}`) ??
					Array.from(document.querySelectorAll(".classicyWindow")).find(
						(w) =>
							w.querySelector(".classicyWindowTitleText")?.textContent ===
							"Mystery Prefs",
					),
			).toBeTruthy(),
		);
		const recent = useAppManager
			.getState()
			.System.Manager.Desktop.recentItems?.items.filter(
				(i) => i.kind === "document",
			)
			.map((i) => i.path);
		expect(recent).toContain(MYSTERY);
	});

	it("asks from a double-click in a Finder window, and opens on a double-click of an application", async () => {
		renderDesktop();
		act(() => {
			dispatch({
				type: "ClassicyAppFinderOpenFolder",
				path: "Macintosh HD:Documents",
				focus: true,
			});
			dispatch({
				type: "ClassicyAppFinderSetFolderView",
				path: "Macintosh HD:Documents",
				viewType: "list",
			});
		});
		const row = await waitFor(() => {
			const r = document.querySelector(`tr[data-row-id="${MYSTERY}"]`);
			expect(r).not.toBeNull();
			return r as HTMLElement;
		});
		doubleClick(row);
		await waitFor(() => expect(dialog()).toBeTruthy());
		expectAsked("Mystery Prefs");
		doubleClick(choice("SimpleText"));
		await waitFor(() => expect(dialog()).toBeNull());
		expect(apps()["SimpleText.app"]?.data?.openFiles).toEqual([MYSTERY]);
	});

	it("asks from a double-click on the desktop", async () => {
		const fs = new ClassicyFileSystem();
		const desktopFolder = ensureClassicyDesktopFolder(fs) as string;
		const onDesktop = `${desktopFolder}:Desk Prefs`;
		fs.writeFile(onDesktop, "prefs", { _type: T.File });
		renderDesktop();
		const icon = await waitFor(() => {
			const i = Array.from(
				document.querySelectorAll<HTMLElement>(".classicyDesktopIcon"),
			).find((el) => el.textContent?.includes("Desk Prefs"));
			expect(i).toBeTruthy();
			return i as HTMLElement;
		});
		doubleClick(icon);
		await waitFor(() => expect(dialog()).toBeTruthy());
		expectAsked("Desk Prefs");
	});

	it("takes the keyboard: Return opens nothing until a choice, typing selects, Return opens", async () => {
		renderDesktop();
		await found("mystery", MYSTERY);
		choose("Open Item");
		await waitFor(() => expect(dialog()).toBeTruthy());
		const focused = document.activeElement as HTMLElement;
		fireEvent.keyDown(focused, { key: "Enter" });
		expect(dialog()).toBeTruthy();
		expect(apps()["SimpleText.app"]?.data?.openFiles ?? []).toEqual([]);
		fireEvent.keyDown(document.activeElement as HTMLElement, { key: "s" });
		await waitFor(() =>
			expect(choice("SimpleText").getAttribute("aria-selected")).toBe("true"),
		);
		fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Enter" });
		await waitFor(() => expect(dialog()).toBeNull());
		expect(apps()["SimpleText.app"]?.data?.openFiles).toEqual([MYSTERY]);
	});

	it("cancels on Escape", async () => {
		renderDesktop();
		await found("mystery", MYSTERY);
		choose("Open Item");
		await waitFor(() => expect(dialog()).toBeTruthy());
		fireEvent.keyDown(document.activeElement as HTMLElement, {
			key: "Escape",
		});
		await waitFor(() => expect(dialog()).toBeNull());
		expect(applications().focusedAppId).toBe("Finder.app");
		expect(stubWindows()).toEqual([]);
	});

	// With translation on (Easy Open's default), it is Easy Open's own stop
	// alert, in its white box with both of 8.1's paragraphs (finder round 3,
	// finder 3), not the Finder's one-sentence alert (round 3's finding 12).
	it("says so in Easy Open's alert when no application can open it", async () => {
		renderDesktop({
			disableSimpleText: true,
			disablePDFViewer: true,
			disableMoviePlayer: true,
			disablePictureViewer: true,
			disableHyperCard: true,
			disableWebViewer: true,
			disableCalculator: true,
		});
		await found("mystery", MYSTERY);
		choose("Open Item");
		const alert = await screen.findByRole("alertdialog");
		expect(alert.textContent).toContain(
			"The document “Mystery Prefs” could not be opened, because the application program that created it could not be found.",
		);
		expect(alert.closest(".finderOpenWithAlertWindow")).toBeTruthy();
		expect(alert.textContent).toContain(
			"Could not find a translation extension with appropriate translators.",
		);
		expect(dialog()).toBeNull();
		fireEvent.click(within(alert).getByRole("button", { name: "OK" }));
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(applications().focusedAppId).toBe("Finder.app");
		expect(stubWindows()).toEqual([]);
		expect(
			(apps()["Finder.app"].data as Record<string, unknown>).openWith,
		).toBeUndefined();
	});

	it("still opens folders and the Trash in the Finder", async () => {
		renderDesktop();
		await found("documents", "Macintosh HD:Documents");
		choose("Open Item");
		await waitFor(() =>
			expect(
				getAppWindow(apps()["Finder.app"], "Macintosh HD:Documents")?.focused,
			).toBe(true),
		);
		expect(dialog()).toBeNull();
		// The Trash's own entry, a `_system` folder (finding 28, C7).
		const trash = new ClassicyFileSystem().resolve("Trash");
		expect(trash?._system).toBe(true);
		act(() => {
			dispatch({
				type: "ClassicyAppFinderOpenFile",
				file: trash,
				path: "Trash",
			});
		});
		await waitFor(() =>
			expect(getAppWindow(apps()["Finder.app"], "Trash")?.focused).toBe(true),
		);
		expect(
			useAppManager.getState().System.Manager.Desktop.errorDialog ?? null,
		).toBeNull();
		expect(dialog()).toBeNull();
		expect(stubWindows()).toEqual([]);
	});
});
