// The menu bar's 24-hour clock reads the clock's hour, 0 to 23: half past
// midnight is 0:30, never 12:30, which is half past noon (finding 20 and
// C15 of the feature-review integration's finder fix round). Mac OS 8.1's
// 24-hour clock counts its hours from 0. The 12-hour clock reads 12:30 AM.
// The hour takes a leading zero only with Time Formats' "Use leading zero
// for hour", off for the U.S. as Mac OS 8.5 ships it (finder round 3, the
// audit's D22: `resources/screenshots/mac-os-8.5/date-time/85-time-formats.png`), and with noon and midnight
// at 0:00 the 12-hour clock reads 0:30 AM.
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
	timeFormat: Record<string, unknown> = {},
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
		Object.assign(
			state.System.Manager.DateAndTime.timeFormat ?? {},
			timeFormat,
		);
		useAppManager.setState(state, true);
	});

const shown = (container: HTMLElement) =>
	container
		.querySelector(".classicyDesktopMenuTime")
		?.textContent?.replace(/\s+/g, " ")
		.trim();

describe("the menu bar's clock at half past midnight", () => {
	it.each([
		["24-hour, UTC", "0:30:01", "2026-11-24T00:30:00.000Z", "0", true, {}],
		[
			"24-hour, noon for contrast",
			"12:30:01",
			"2026-11-24T12:30:00.000Z",
			"0",
			true,
			{},
		],
		["24-hour, -5", "0:30:01", "2026-11-24T05:30:00.000Z", "-5", true, {}],
		["24-hour, +5:45", "0:30:01", "2026-11-23T18:45:00.000Z", "5.75", true, {}],
		[
			"24-hour, leading zero for hour",
			"00:30:01",
			"2026-11-24T00:30:00.000Z",
			"0",
			true,
			{ leadingZeroHour: true },
		],
		["12-hour, UTC", "12:30:01 AM", "2026-11-24T00:30:00.000Z", "0", false, {}],
		[
			"12-hour, noon",
			"12:30:01 PM",
			"2026-11-24T12:30:00.000Z",
			"0",
			false,
			{},
		],
		[
			"12-hour, noon and midnight at 0:00",
			"0:30:01 AM",
			"2026-11-24T00:30:00.000Z",
			"0",
			false,
			{ noonMidnight: "0:00" },
		],
		[
			"12-hour, another separator and strings",
			"12.30.01 am",
			"2026-11-24T00:30:00.000Z",
			"0",
			false,
			{ separator: ".", amString: "am" },
		],
	])("%s reads %s", (_, expected, dateTime, zone, military, format) => {
		vi.useFakeTimers({ now: new Date("2026-11-24T18:00:00.000Z") });
		setClock(dateTime, zone, military, format);
		const { container } = render(<ClassicyDesktopMenuWidgetTime />);
		act(() => {
			vi.advanceTimersByTime(1_100);
		});
		expect(shown(container)).toBe(expected);
	});
});
