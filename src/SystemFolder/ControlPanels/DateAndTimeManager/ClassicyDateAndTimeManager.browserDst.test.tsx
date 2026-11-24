// Date & Time shows the clock's own wall time even when the browser's zone
// keeps daylight-saving time and today is in the other season from the
// clock's date: the pickers' values are built from the clock's date and time
// fields, not from today's browser offset (fix round 2 of the feature-review
// integration, re-review 1, N2). A host that pins a historical date (rt911's
// 2001-09-11 at UTC-4, read in a New York browser in winter) saw the picker an
// hour off, and a minutes-only edit moved the clock an hour.
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDateAndTimeManager } from "./ClassicyDateAndTimeManager";

const APP_ID = "DateAndTimeManager.app";

let savedTz: string | undefined;
beforeEach(() => {
	savedTz = process.env.TZ;
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
	if (savedTz === undefined) delete process.env.TZ;
	else process.env.TZ = savedTz;
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

/** The browser in `zone`, today at `today`; Classicy's clock at `dateTime`. */
const setup = (
	zone: string,
	today: string,
	dateTime: string,
	tzOffset: string,
	bounds: { minDateTime?: string; maxDateTime?: string } = {},
) => {
	process.env.TZ = zone;
	// Only Date is faked: "now" pinned, React's timers left alone.
	vi.useFakeTimers({ toFake: ["Date"], now: new Date(today) });
	act(() => {
		const state = structuredClone(DefaultAppManagerState);
		Object.assign(state.System.Manager.DateAndTime, {
			dateTime,
			timeZoneOffset: tzOffset,
			minDateTime: bounds.minDateTime ?? null,
			maxDateTime: bounds.maxDateTime ?? null,
			boundaryLocked: false,
			dateTimeLocked: false,
		});
		useAppManager.setState(state, true);
	});
	dispatch({
		type: "ClassicyAppOpen",
		app: { id: APP_ID, name: "Date and Time Manager", icon: "" },
	});
	return render(<ClassicyDateAndTimeManager />);
};

const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const period = () =>
	(document.getElementById("time_ampm") as HTMLElement).textContent?.trim();
const stored = () =>
	useAppManager.getState().System.Manager.DateAndTime.dateTime;

describe("Date & Time in a browser zone that keeps daylight-saving time", () => {
	it("shows a summer clock date's hour from a winter day (New York)", () => {
		// 8:46 AM on 2001-09-11 at UTC-4 (EDT), today in EST.
		setup(
			"America/New_York",
			"2026-01-15T17:00:00.000Z",
			"2001-09-11T12:46:00.000Z",
			"-4",
		);
		expect(field("time_hour").value).toBe("8");
		expect(field("time_minutes").value).toBe("46");
		expect(period()).toContain("am");
		expect(field("date_month").value).toBe("9");
		expect(field("date_day").value).toBe("11");
		expect(field("date_year").value).toBe("2001");
	});

	it("keeps the hour when only the minutes change (New York, summer date, winter day)", () => {
		setup(
			"America/New_York",
			"2026-01-15T17:00:00.000Z",
			"2001-09-11T12:46:00.000Z",
			"-4",
		);
		fireEvent.change(field("time_minutes"), { target: { value: "50" } });
		expect(stored()).toBe("2001-09-11T12:50:00.000Z");
	});

	it("shows a winter clock date's hour from a summer day (New York)", () => {
		setup(
			"America/New_York",
			"2026-07-15T16:00:00.000Z",
			"2026-01-15T13:46:00.000Z",
			"-5",
		);
		expect(field("time_hour").value).toBe("8");
		fireEvent.change(field("time_minutes"), { target: { value: "50" } });
		expect(stored()).toBe("2026-01-15T13:50:00.000Z");
	});

	it("keeps a half-hour zone's clock across the southern seasons (Adelaide)", () => {
		// Adelaide is UTC+10:30 in January (summer) and UTC+9:30 in July: the
		// clock at UTC+9:30 on a July date, read on a January day.
		setup(
			"Australia/Adelaide",
			"2026-01-15T02:00:00.000Z",
			"2026-07-15T03:16:00.000Z",
			"9.5",
		);
		expect(field("time_hour").value).toBe("12");
		expect(field("time_minutes").value).toBe("46");
		expect(period()).toContain("pm");
		fireEvent.change(field("time_minutes"), { target: { value: "50" } });
		expect(stored()).toBe("2026-07-15T03:20:00.000Z");
	});

	it("clamps to a bound shown in the clock's own frame (New York)", () => {
		// The earliest the clock may read is 8:00 AM on 2001-09-11 (12:00 UTC).
		setup(
			"America/New_York",
			"2026-01-15T17:00:00.000Z",
			"2001-09-11T12:46:00.000Z",
			"-4",
			{ minDateTime: "2001-09-11T12:00:00.000Z" },
		);
		fireEvent.change(field("time_hour"), { target: { value: "7" } });
		expect(stored()).toBe("2001-09-11T12:00:00.000Z");
		expect(field("time_hour").value).toBe("8");
		expect(field("time_minutes").value).toBe("0");
	});
});
