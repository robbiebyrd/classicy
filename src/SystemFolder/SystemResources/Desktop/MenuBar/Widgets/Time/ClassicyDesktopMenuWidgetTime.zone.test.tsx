// The menu bar's clock reads Classicy's zone with its fractions (India
// UTC+5:30, Nepal UTC+5:45, Newfoundland UTC-3:30, Adelaide UTC+9:30), not
// in whole hours, which read 30 or 45 minutes off real time there; its
// minute tick still stores the true instant (fix round 1 of the
// feature-review integration, review I3).
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktopMenuWidgetTime } from "@/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time/ClassicyDesktopMenuWidgetTime";

afterEach(() => {
	cleanup();
	vi.useRealTimers();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const setClock = (dateTime: string, timeZoneOffset: string) =>
	act(() => {
		const state = structuredClone(DefaultAppManagerState);
		Object.assign(state.System.Manager.DateAndTime, {
			dateTime,
			timeZoneOffset,
			paused: false,
			show: true,
			militaryTime: true,
			displaySeconds: false,
			displayDay: false,
			flashSeparators: false,
		});
		useAppManager.setState(state, true);
	});

const shown = (container: HTMLElement) =>
	container.querySelector(".classicyDesktopMenuTime")?.textContent?.trim();

describe("the menu bar's clock", () => {
	it.each([
		["5.5", "17:30"],
		["5.75", "17:45"],
		["-3.5", "08:30"],
		["9.5", "21:30"],
		["9", "21:00"],
	])("reads UTC 12:00 at %s as %s", (zone, time) => {
		setClock("2026-11-24T12:00:00.000Z", zone);
		const { container } = render(<ClassicyDesktopMenuWidgetTime />);
		expect(shown(container)).toBe(time);
	});

	it("stores the true instant at its minute tick in a fractional zone", () => {
		vi.useFakeTimers({ now: new Date("2026-11-24T12:00:30.000Z") });
		setClock("2026-11-24T12:00:30.000Z", "5.5");
		const { container } = render(<ClassicyDesktopMenuWidgetTime />);
		expect(shown(container)).toBe("17:30");
		act(() => {
			vi.advanceTimersByTime(31_000);
		});
		expect(shown(container)).toBe("17:31");
		const stored = new Date(
			useAppManager.getState().System.Manager.DateAndTime.dateTime,
		).getTime();
		expect(stored).toBeGreaterThanOrEqual(Date.parse("2026-11-24T12:01:00Z"));
		expect(stored).toBeLessThan(Date.parse("2026-11-24T12:01:01Z"));
	});
});
