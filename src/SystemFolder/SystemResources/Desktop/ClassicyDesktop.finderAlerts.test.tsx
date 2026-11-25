import "@/__tests__/withPlatinum";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { SYSTEM_DIALOG_WINDOW_IDS } from "@/SystemFolder/SystemResources/Desktop/ClassicySpecialMenu";

// Re-review 2 of the shell items (R2-M2): the Mac OS 8.1 Finder does not
// open its own alerts at the alert position. Its alert (Empty Trash, "the
// name is already taken", "the startup disk cannot be removed": one box,
// 374 × 104) has its top at y 87 on a 640×480 screen, 123 on 832×624 and
// 159 on 1024×768 (Infinite Mac): (H - h - 28) / 4. Under Platinum (whose
// layout says `window.finderAlerts: "finderPosition"`) the alerts Classicy's
// Finder owns open there: Empty Trash, Reset PRAM, the refusal alerts
// (`Desktop.errorDialog`) and the saved-settings choice. System 7.5.3's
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
	// is the band's 30 and a fifth of the 738 under it (177).
	const FINDER_TOP = `${Math.floor((768 - 28) / 4)}px`;

	it.each([
		["emptyTrash", SYSTEM_DIALOG_WINDOW_IDS.emptyTrash],
		["resetPram", SYSTEM_DIALOG_WINDOW_IDS.resetPram],
		["syncChoice", SYSTEM_DIALOG_WINDOW_IDS.syncChoice],
	] as const)("%s", (dialog, id) => {
		act(() => {
			dispatch({ type: "ClassicyDesktopShowSystemDialog", dialog });
		});
		expect(FINDER_TOP).toBe("185px");
		expect(top(id)).toBe(FINDER_TOP);
	});

	it("a refusal alert (Desktop.errorDialog)", () => {
		act(() => {
			dispatch({
				type: "ClassicyDesktopShowErrorDialog",
				title: "The item could not be moved.",
				message: "It is locked.",
			});
		});
		expect(top("error_dialog")).toBe(FINDER_TOP);
	});
});
