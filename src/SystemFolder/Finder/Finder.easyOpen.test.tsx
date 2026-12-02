// Mac OS Easy Open in full, on a whole desktop (finder round 3, finder 2 and
// finder 3). Mac OS 8.1 with Easy Open's defaults (Infinite Mac; the
// captures in packages/appearance/platinum/resources/screenshots/easy-open/):
// the application chosen for a kind of document opens the next one, and a
// copy, without a question (81-easy-open-remembered-reopen.png,
// -remembered-copy.png); the one application that opens a document opens it
// at once (-auto-pick.png); the Mac OS Easy Open control panel
// (-control-panel.png) has "Always show dialog box", which asks with the
// remembered application selected and Open enabled (-always-show-selected),
// and Delete Preferences…, whose caution alert (-delete-preferences.png)
// forgets the choices (-asks-after-delete.png); with no application to
// offer, Easy Open's own stop alert has a second paragraph
// (-no-application-alert.png); with translation off, the Finder's alert has
// one (-translation-off-alert.png).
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
	CLASSICY_DESKTOP_STATE_STORAGE_KEY,
	dispatch,
	persistAppManagerStateNow,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	EASY_OPEN_APP_ID,
	EASY_OPEN_APP_NAME,
} from "@/SystemFolder/ControlPanels/EasyOpen/ClassicyEasyOpenManifest";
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
const COPY = "Macintosh HD:Documents:Mystery Prefs copy";
const KIND = `${T.File}|Blpt`;

beforeEach(() => {
	localStorage.clear();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
	const fs = new ClassicyFileSystem();
	fs.writeFile(MYSTERY, "prefs", { _type: T.File, _creator: "Blpt" });
	fs.writeFile(COPY, "prefs", { _type: T.File, _creator: "Blpt" });
});
afterEach(() => {
	cleanup();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const applications = () => useAppManager.getState().System.Manager.Applications;
const apps = () => applications().apps;
const finderData = () =>
	(apps()["Finder.app"].data ?? {}) as Record<string, unknown>;

/** Every bundled application but those named stays off this desktop. */
const ALL_OFF = {
	disableSimpleText: true,
	disablePDFViewer: true,
	disableMoviePlayer: true,
	disablePictureViewer: true,
	disableHyperCard: true,
	disableWebViewer: true,
	disableCalculator: true,
};
const renderDesktop = (props: Record<string, boolean> = {}) =>
	render(
		<ClassicyAppManagerProvider {...props}>
			<ClassicyDesktop controlStrip={false} />
		</ClassicyAppManagerProvider>,
	);

const open = (path: string) =>
	act(() => {
		dispatch({
			type: "ClassicyAppFinderOpenFile",
			file: new ClassicyFileSystem().resolve(path),
			path,
		});
	});

const dialog = () =>
	screen.queryByRole("dialog", {
		name: /Could not find the application program/,
	});
const choice = (label: string) =>
	Array.from(
		(dialog() as HTMLElement).querySelectorAll<HTMLElement>('[role="option"]'),
	).find((o) => o.textContent === label) as HTMLElement;
const dialogButton = (name: string) =>
	within(dialog() as HTMLElement).getByRole("button", {
		name,
	}) as HTMLButtonElement;
const openedIn = (appId: string) =>
	(apps()[appId]?.data?.openFiles as string[] | undefined) ?? [];

/** Ask about MYSTERY and choose SimpleText. */
const chooseSimpleText = async () => {
	open(MYSTERY);
	await waitFor(() => expect(dialog()).toBeTruthy());
	fireEvent.click(choice("SimpleText"));
	fireEvent.click(dialogButton("Open"));
	await waitFor(() => expect(dialog()).toBeNull());
	expect(openedIn("SimpleText.app")).toEqual([MYSTERY]);
};

/** The Mac OS Easy Open control panel's window, opened. */
const openPanel = async () => {
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: EASY_OPEN_APP_ID, name: EASY_OPEN_APP_NAME, icon: "" },
		});
	});
	return await waitFor(() => {
		const win = document
			.querySelector(".classicyEasyOpen")
			?.closest<HTMLElement>(".classicyWindow");
		expect(win).toBeTruthy();
		return win as HTMLElement;
	});
};

describe("Mac OS Easy Open's memory", { timeout: 60_000 }, () => {
	it("opens the next document of the kind, and a copy, in the application chosen without asking", async () => {
		renderDesktop();
		await chooseSimpleText();
		expect(finderData().openWithChoices).toEqual({ [KIND]: "SimpleText.app" });
		act(() => {
			dispatch({ type: "ClassicyAppActivate", app: { id: "Finder.app" } });
		});
		open(COPY);
		await waitFor(() => expect(openedIn("SimpleText.app")).toContain(COPY));
		expect(dialog()).toBeNull();
		expect(applications().focusedAppId).toBe("SimpleText.app");
	});

	it("keeps the choice across a reload of the saved state", async () => {
		renderDesktop();
		await chooseSimpleText();
		act(() => persistAppManagerStateNow());
		const saved = JSON.parse(
			localStorage.getItem(CLASSICY_DESKTOP_STATE_STORAGE_KEY) ?? "{}",
		);
		expect(
			saved.System.Manager.Applications.apps["Finder.app"].data.openWithChoices,
		).toEqual({ [KIND]: "SimpleText.app" });
		expect(
			saved.System.Manager.Applications.apps["Finder.app"].data,
		).not.toHaveProperty("openWith");
	});

	it("opens a document at once in the one application that can", async () => {
		renderDesktop({ ...ALL_OFF, disableSimpleText: false });
		open(MYSTERY);
		await waitFor(() => expect(openedIn("SimpleText.app")).toEqual([MYSTERY]));
		expect(dialog()).toBeNull();
		expect(finderData().openWithChoices).toBeUndefined();
	});
});

describe("the Mac OS Easy Open control panel", { timeout: 60_000 }, () => {
	it("is a control panel with 8.1's options, the two that do not apply dimmed", async () => {
		renderDesktop();
		const win = await openPanel();
		expect(win.textContent).toContain("Automatic document translation:");
		const radio = (name: string) =>
			within(win).getByRole("radio", { name }) as HTMLInputElement;
		expect(radio("On").checked).toBe(true);
		expect(radio("Off").checked).toBe(false);
		const box = (name: string) =>
			within(win).getByRole("checkbox", { name }) as HTMLInputElement;
		expect(box("Always show dialog box").checked).toBe(false);
		expect(box("Auto pick if only 1 choice").checked).toBe(true);
		expect(box("Include applications on servers").checked).toBe(true);
		expect(box("Include applications on servers").disabled).toBe(true);
		expect(box("Translate 'TEXT' documents").disabled).toBe(true);
		expect(win.textContent).toContain("Translation Choices Dialog box");
		expect(win.textContent).toContain("1.1.3");
		expect(
			within(win).getByRole("button", { name: "Delete Preferences…" }),
		).toBeTruthy();
	});

	it("with 'Always show dialog box', asks with the remembered application selected and Open enabled", async () => {
		renderDesktop();
		await chooseSimpleText();
		const win = await openPanel();
		fireEvent.click(
			within(win).getByRole("checkbox", { name: "Always show dialog box" }),
		);
		expect(finderData().openWithAlwaysAsk).toBe(true);
		open(COPY);
		await waitFor(() => expect(dialog()).toBeTruthy());
		expect(choice("SimpleText").getAttribute("aria-selected")).toBe("true");
		expect(dialogButton("Open").disabled).toBe(false);
		// The keyboard rests on it.
		await waitFor(() =>
			expect(document.activeElement).toBe(choice("SimpleText")),
		);
		fireEvent.click(dialogButton("Open"));
		await waitFor(() => expect(dialog()).toBeNull());
		expect(openedIn("SimpleText.app")).toContain(COPY);
	});

	it("forgets the choices on Delete Preferences… (Cancel the default), so the document asks again", async () => {
		renderDesktop();
		await chooseSimpleText();
		const win = await openPanel();
		fireEvent.click(
			within(win).getByRole("button", { name: "Delete Preferences…" }),
		);
		const alert = await screen.findByRole("alertdialog", {
			name: /The system keeps a record of all preferences you’ve indicated\. Are you sure you want to delete these and select new preferences for your translations\?/,
		});
		const cancel = within(alert).getByRole("button", { name: "Cancel" });
		expect(cancel.classList.contains("default")).toBe(true);
		// Cancel keeps them.
		fireEvent.click(cancel);
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(finderData().openWithChoices).toEqual({ [KIND]: "SimpleText.app" });
		fireEvent.click(
			within(win).getByRole("button", { name: "Delete Preferences…" }),
		);
		const again = await screen.findByRole("alertdialog");
		fireEvent.click(within(again).getByRole("button", { name: "Delete" }));
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(finderData().openWithChoices).toBeUndefined();
		open(COPY);
		await waitFor(() => expect(dialog()).toBeTruthy());
		expect(
			(dialog() as HTMLElement).querySelector('[aria-selected="true"]'),
		).toBeNull();
		expect(dialogButton("Open").disabled).toBe(true);
	});

	it("with translation Off, the Finder says so in its own alert, one sentence, and opens nothing", async () => {
		renderDesktop();
		await chooseSimpleText();
		const win = await openPanel();
		fireEvent.click(within(win).getByRole("radio", { name: "Off" }));
		expect(finderData().openWithTranslation).toBe(false);
		open(COPY);
		const alert = await screen.findByRole("alertdialog");
		expect(alert.textContent).toContain(
			"The document “Mystery Prefs copy” could not be opened, because the application program that created it could not be found.",
		);
		expect(alert.textContent).not.toContain("translation extension");
		expect(alert.closest(".finderOpenWithAlertWindow")).toBeNull();
		expect(openedIn("SimpleText.app")).not.toContain(COPY);
		fireEvent.click(within(alert).getByRole("button", { name: "OK" }));
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(applications().focusedAppId).toBe("Finder.app");
	});
});

describe("Easy Open's stop alert", { timeout: 60_000 }, () => {
	it("says no application can open it in both of 8.1's paragraphs, in Easy Open's box", async () => {
		renderDesktop(ALL_OFF);
		open(MYSTERY);
		const alert = await screen.findByRole("alertdialog", {
			name: "The document “Mystery Prefs” could not be opened, because the application program that created it could not be found.",
		});
		expect(alert).toHaveAccessibleDescription(
			"Could not find a translation extension with appropriate translators.",
		);
		// Both paragraphs alike, in the dialog's own text block.
		const paragraphs = alert.querySelectorAll(".finderOpenWithText p");
		expect(paragraphs).toHaveLength(2);
		const win = alert.closest(".classicyWindow") as HTMLElement;
		expect(win.classList.contains("finderOpenWithAlertWindow")).toBe(true);
		expect(alert.querySelector('img[alt="Stop"]')).toBeTruthy();
		const ok = within(alert).getByRole("button", { name: "OK" });
		expect(ok.classList.contains("default")).toBe(true);
		await waitFor(() => expect(document.activeElement).toBe(ok));
		// Return is OK (on the button itself the browser clicks it; from the
		// alert, its key listener does).
		fireEvent.keyDown(alert, { key: "Enter" });
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(applications().focusedAppId).toBe("Finder.app");
		expect(finderData().openWith).toBeUndefined();
		expect(
			getAppWindow(apps()["Finder.app"], `Finder.app_file_${MYSTERY}`),
		).toBeUndefined();
	});
});
