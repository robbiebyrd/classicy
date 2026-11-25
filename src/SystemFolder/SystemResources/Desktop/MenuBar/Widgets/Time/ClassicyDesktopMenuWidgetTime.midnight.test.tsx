// The menu bar's 24-hour clock reads the clock's hour, 0 to 23: half past
// midnight is 00:30, never 12:30, which is half past noon (finding 20 and
// C15 of the feature-review integration's finder fix round). Mac OS 8.1's
// 24-hour clock counts its hours from 0. The 12-hour clock reads 12:30 AM.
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

const setClock = (
	dateTime: string,
	timeZoneOffset: string,
	militaryTime: boolean,
) =>
	act(() => {
		const state = structuredClone(DefaultAppManagerState);
		Object.assign(state.System.Manager.DateAndTime, {
			dateTime,
			timeZoneOffset,
			paused: false,
			show: true,
			militaryTime,
			displaySeconds: true,
			displayPeriod: true,
			displayDay: false,
			flashSeparators: false,
		});
		useAppManager.setState(state, true);
	});

const shown = (container: HTMLElement) =>
	container
		.querySelector(".classicyDesktopMenuTime")
		?.textContent?.replace(/\s+/g, " ")
		.trim();

describe("the menu bar's clock at half past midnight", () => {
	it.each([
		["24-hour, UTC", "00:30:01", "2026-11-24T00:30:00.000Z", "0", true],
		[
			"24-hour, noon for contrast",
			"12:30:01",
			"2026-11-24T12:30:00.000Z",
			"0",
			true,
		],
		["24-hour, -5", "00:30:01", "2026-11-24T05:30:00.000Z", "-5", true],
		["24-hour, +5:45", "00:30:01", "2026-11-23T18:45:00.000Z", "5.75", true],
		["12-hour, UTC", "12:30:01 AM", "2026-11-24T00:30:00.000Z", "0", false],
		["12-hour, noon", "12:30:01 PM", "2026-11-24T12:30:00.000Z", "0", false],
	])("%s reads %s", (_, expected, dateTime, zone, military) => {
		vi.useFakeTimers({ now: new Date("2026-11-24T18:00:00.000Z") });
		setClock(dateTime, zone, military);
		const { container } = render(<ClassicyDesktopMenuWidgetTime />);
		act(() => {
			vi.advanceTimersByTime(1_100);
		});
		expect(shown(container)).toBe(expected);
	});
});
