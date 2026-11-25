// A double-click on the menu bar's clock opens Date & Time; a click shows
// the date, or the time again (Mac OS 8.5: `85-menu-bar-clock-date.png`).
// The first click redraws the clock: with 8.5's Clock Options (no day of
// the week) the date has fewer parts than the time, so the node under the
// pointer is gone by the second click, and a browser sends no `dblclick`
// for two clicks on two nodes (finder round 3, found by the browser check).
// The second click, `detail` 2, opens it.
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktopMenuWidgetTime } from "@/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time/ClassicyDesktopMenuWidgetTime";

afterEach(() => {
	cleanup();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const dateAndTime = () =>
	useAppManager.getState().System.Manager.Applications.apps[
		"DateAndTimeManager.app"
	];

describe("the menu bar's clock", () => {
	it("shows the date on a click and opens Date & Time on a double-click's second click", () => {
		act(() => {
			const state = structuredClone(DefaultAppManagerState);
			Object.assign(state.System.Manager.DateAndTime, {
				dateTime: "2026-11-25T15:06:00.000Z",
				timeZoneOffset: "0",
				show: true,
			});
			useAppManager.setState(state, true);
		});
		const { container } = render(<ClassicyDesktopMenuWidgetTime />);
		const clock = () =>
			container.querySelector(".classicyDesktopMenuTime") as HTMLElement;
		const pressed = clock().querySelectorAll("span")[1] as HTMLElement;
		fireEvent.click(pressed, { detail: 1 });
		expect(clock().textContent?.trim()).toBe("11/25/26");
		expect(dateAndTime()?.open).not.toBe(true);
		// The span first clicked is gone: the second click lands on the clock.
		expect(pressed.isConnected).toBe(false);
		fireEvent.click(clock(), { detail: 2 });
		expect(dateAndTime()?.open).toBe(true);
		expect(clock().textContent?.replace(/\s+/g, " ").trim()).toBe("3:06 PM");
	});
});
