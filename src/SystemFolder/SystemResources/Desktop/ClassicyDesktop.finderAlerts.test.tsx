import "@/__tests__/withPlatinum";
import { act, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { SYSTEM_DIALOG_WINDOW_IDS } from "@/SystemFolder/SystemResources/Desktop/ClassicySpecialMenu";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";

// Re-review 2 of the shell items (R2-M2): the Mac OS 8.1 Finder does not
// open its own alerts at the alert position. Its alert (Empty Trash, "the
// name is already taken", "the startup disk cannot be removed": one box,
// 374 × 104) has its top at y 87 on a 640×480 screen, 123 on 832×624 and
// 159 on 1024×768 (Infinite Mac): (H - h - 28) / 4. Under Platinum (whose
// layout says `window.finderAlerts: "finderPosition"`) the alerts Classicy's
// Finder owns open there: Empty Trash, Reset PRAM, its refusal and alias
// alerts (`Desktop.errorDialog` with `finder: true`) and the saved-settings
// choice. System 7.5.3's
// Finder alert sits at the alert position, and so do they under a package
// that says nothing (`ClassicyWindow.alertPosition.test.tsx`).

const viewport = (width: number, height: number) => {
	Object.defineProperty(window, "innerWidth", {
		configurable: true,
		value: width,
	});
	Object.defineProperty(window, "innerHeight", {
		configurable: true,
		value: height,
	});
};

const top = (id: string) =>
	(document.getElementById(`Finder.app_${id}`) as HTMLElement | null)?.style
		.top;

describe("the Finder's own alerts open at the Finder's place", () => {
	const saved = [window.innerWidth, window.innerHeight];
	beforeEach(() => {
		viewport(1024, 768);
		render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop controlStrip={false} />
			</ClassicyAppManagerProvider>,
		);
	});
	afterEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
		viewport(saved[0], saved[1]);
	});

	// jsdom lays nothing out, so each alert is placed as 0 × 0 and no bar is
	// measured: a quarter of the 768 less 28 (185), where the alert position
	// is the band's 20 (Platinum's 20-row bar, the window-chrome track) and a
	// fifth of the 748 under it (169).
	const FINDER_TOP = `${Math.floor((768 - 28) / 4)}px`;

	// Mac OS 8.5's Finder (Platinum's `finderAlerts: "finderMovable"`): each
	// is a movable alert box, a red title bar holding no title.
	const isMovableAlertBox = (id: string) => {
		const win = document.getElementById(`Finder.app_${id}`) as HTMLElement;
		return (
			win.classList.contains("classicyAlertMovableWindow") &&
			!win.classList.contains("classicyWindowModalFixed") &&
			(win.querySelector(".classicyWindowTitleBar")?.textContent ?? "") === ""
		);
	};

	it.each([
		["emptyTrash", SYSTEM_DIALOG_WINDOW_IDS.emptyTrash],
		["resetPram", SYSTEM_DIALOG_WINDOW_IDS.resetPram],
		["syncChoice", SYSTEM_DIALOG_WINDOW_IDS.syncChoice],
	] as const)("%s", async (dialog, id) => {
		// Something in the Trash: an empty one has no Empty Trash alert.
		new ClassicyFileSystem().writeFile("Trash:Old Plan.txt", "x");
		act(() => {
			dispatch({ type: "ClassicyDesktopShowSystemDialog", dialog });
		});
		expect(FINDER_TOP).toBe("185px");
		await waitFor(() => expect(top(id)).toBe(FINDER_TOP));
		expect(isMovableAlertBox(id)).toBe(true);
	});

	it("a refusal alert of the Finder's (Desktop.errorDialog, finder: true)", () => {
		act(() => {
			dispatch({
				type: "ClassicyDesktopShowErrorDialog",
				title: "The item could not be moved.",
				message: "It is locked.",
				finder: true,
			});
		});
		expect(top("error_dialog")).toBe(FINDER_TOP);
		// Its title is the message's heading, never the title bar's.
		expect(isMovableAlertBox("error_dialog")).toBe(true);
		expect(
			document.querySelector("#Finder\\.app_error_dialog .classicyAlertLabel")
				?.textContent,
		).toBe("The item could not be moved.");
	});

	// Review of round 3, findings 7 and 15: every Desktop.errorDialog opened
	// at the Finder's place, SimpleText's, HyperCard's, the Appearance
	// import's and a host's included, where Mac OS 8.1 opens an
	// application's alert at the alert position (Stickies' measured).
	const ALERT_TOP = `${20 + Math.floor((768 - 20) / 5)}px`;

	it.each([
		["a host's", { title: "My Host App", message: "Something went wrong." }],
		[
			"SimpleText's",
			{ message: "This document is locked and cannot be saved." },
		],
		[
			"one claiming the Finder with anything but true",
			{ message: "Nope.", finder: "yes" },
		],
	])("an application's alert (%s) opens at the alert position", (_, payload) => {
		act(() => {
			dispatch({ type: "ClassicyDesktopShowErrorDialog", ...payload });
		});
		expect(ALERT_TOP).toBe("169px");
		expect(top("error_dialog")).toBe(ALERT_TOP);
		// An application's alert stays fixed (8.5's Stickies' alert is).
		expect(
			document
				.getElementById("Finder.app_error_dialog")
				?.classList.contains("classicyWindowModalFixed"),
		).toBe(true);
	});

	it("HyperCard's alert opens at the alert position, a Finder refusal at the Finder's place", () => {
		act(() => {
			dispatch({
				type: "ClassicyAppHyperCardOpenFileFailed",
				path: "Macintosh HD:Stack",
			});
		});
		expect(useAppManager.getState().System.Manager.Desktop.errorDialog).toEqual(
			{
				title: "HyperCard",
				message: "The stack could not be opened.",
			},
		);
		expect(top("error_dialog")).toBe(ALERT_TOP);
		act(() => {
			dispatch({ type: "ClassicyDesktopCloseErrorDialog" });
		});
		act(() => {
			// A desktop shortcut to an address that cannot be opened: the
			// Finder's.
			dispatch({ type: "ClassicyDesktopOpenUrl", url: "javascript:alert(1)" });
		});
		expect(
			useAppManager.getState().System.Manager.Desktop.errorDialog?.finder,
		).toBe(true);
		expect(top("error_dialog")).toBe(FINDER_TOP);
	});
});
