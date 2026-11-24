import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@/__tests__/test-utils";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import {
	CLASSICY_ALERT_POSITION_DIVISOR,
	ClassicyWindow,
	resolvePosition,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

// Found by re-review 1 of the feature-review integration's shell items:
// Classicy centered its alerts in the middle of the screen, where Mac OS puts
// them at the alert position, "horizontally centered on the screen" with
// "one-fifth of the vertical desktop area (not including the menu bar) above
// it and the rest below" (HIGOS7 1995 p. 150). Mac OS 8.1 (Infinite Mac):
// Stickies' close alert, 374 × 129, at (133, 86) on a 640×480 screen and at
// (325, 143) on a 1024×768 one; its Standard File box, a fixed dialog, sits
// at the same fifth (y 71 and 129 for a 223-tall box).

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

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

describe("the alert position", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => viewport(saved[0], saved[1]));

	it("puts a window a fifth of the free height under the menu bar, centered across, as 8.1's alerts", () => {
		expect(CLASSICY_ALERT_POSITION_DIVISOR).toBe(5);
		viewport(640, 480);
		expect(resolvePosition(["center", "alert"], [374, 129], 20)).toEqual([
			133, 86,
		]);
		viewport(1024, 768);
		expect(resolvePosition(["center", "alert"], [374, 129], 20)).toEqual([
			325, 143,
		]);
		// Never above the bar, even for a window taller than the screen.
		viewport(640, 480);
		expect(resolvePosition(["center", "alert"], [100, 900], 20)[1]).toBe(20);
		// Window placement: no bar.
		expect(resolvePosition(["center", "alert"], [100, 100], 0)[1]).toBe(76);
	});
});

const App = ({ children }: { children: ReactNode }) => (
	<ClassicyApp id="Pos.app" name="Pos" icon="" addSystemMenu={false}>
		{children}
	</ClassicyApp>
);

const top = (appId: string, id: string) =>
	(document.getElementById(`${appId}_${id}`) as HTMLElement).style.top;

describe("alerts and fixed dialogs open at the alert position", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
		viewport(1024, 768);
		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: "Pos.app", name: "Pos", icon: "" },
			});
		});
	});

	// jsdom lays nothing out (no ResizeObserver): a window sized to its
	// content ([0, 0]) is placed as 0 × 0, so the alert position is the bar's
	// height (the theme's --menu-bar-height, 30) and a fifth of the 738 under
	// it, and the middle 384.
	const ALERT_TOP = `${30 + Math.floor((768 - 30) / 5)}px`;

	it("ClassicyAlert, fixed or movable, opens at the alert position, not in the middle", () => {
		render(
			<App>
				<ClassicyAlert id="fixed" appId="Pos.app" label="Stop." />
				<ClassicyAlert
					id="movable"
					appId="Pos.app"
					label="Careful."
					movable={true}
				/>
			</App>,
		);
		expect(top("Pos.app", "fixed")).toBe(ALERT_TOP);
		expect(top("Pos.app", "movable")).toBe(ALERT_TOP);
	});

	it("a fixed modal ClassicyWindow at a centered top opens at the alert position; a movable one stays centered", () => {
		render(
			<App>
				<ClassicyWindow
					id="fixedDialog"
					appId="Pos.app"
					modal={true}
					movable={false}
					initialSize={[0, 0]}
					initialPosition={["center", "center"]}
				>
					<p>fixed</p>
				</ClassicyWindow>
				<ClassicyWindow
					id="alertWindow"
					appId="Pos.app"
					modal={true}
					type="error"
					initialSize={[0, 0]}
					initialPosition={["center", "center"]}
				>
					<p>alert</p>
				</ClassicyWindow>
				<ClassicyWindow
					id="movableDialog"
					appId="Pos.app"
					modal={true}
					initialSize={[0, 0]}
					initialPosition={["center", "center"]}
				>
					<p>movable</p>
				</ClassicyWindow>
			</App>,
		);
		expect(top("Pos.app", "fixedDialog")).toBe(ALERT_TOP);
		expect(top("Pos.app", "alertWindow")).toBe(ALERT_TOP);
		expect(top("Pos.app", "movableDialog")).toBe("384px");
	});
});
