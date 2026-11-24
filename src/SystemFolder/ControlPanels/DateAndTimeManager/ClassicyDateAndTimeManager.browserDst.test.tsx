// Date & Time shows the clock's own wall time even when the browser's zone
// keeps daylight-saving time and today is in the other season from the
// clock's date: the pickers take the clock's date and time fields as given,
// never today's browser offset (fix round 2 of the feature-review
// integration, re-review 1, N2; in UTC fields since fix round 3, R2-1). A host that pins a historical date (rt911's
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

// The clock's wall time inside the browser zone's own daylight-saving change
// (fix round 3, re-review 2, R2-1). A browser-local Date has no 2:30 on the
// spring-forward day, so a picker reading local fields showed 3:30 and a
// minutes edit moved the clock an hour; the pickers now take the clock's wall
// time as UTC fields (`utc`), a frame with no zone. "Now" is pinned in the
// other season from the clock's offset.
describe("Date & Time inside the browser zone's own daylight-saving change", () => {
	const time = () =>
		`${field("time_hour").value}:${field("time_minutes").value.padStart(2, "0")}`;

	for (const [label, zone, today, dateTime, tzOffset, shown, edited] of [
		[
			"Berlin's spring-forward hour (2:30 on 2026-03-29 at +1)",
			"Europe/Berlin",
			"2026-07-15T10:00:00.000Z",
			"2026-03-29T01:30:00.000Z",
			"1",
			"2:30",
			"2026-03-29T01:40:00.000Z",
		],
		[
			"New York's spring-forward hour (2:30 on 2026-03-08 at -5)",
			"America/New_York",
			"2026-07-15T16:00:00.000Z",
			"2026-03-08T07:30:00.000Z",
			"-5",
			"2:30",
			"2026-03-08T07:40:00.000Z",
		],
		[
			"Berlin's repeated autumn hour, first time (2:30 on 2026-10-25 at +2)",
			"Europe/Berlin",
			"2026-01-20T12:00:00.000Z",
			"2026-10-25T00:30:00.000Z",
			"2",
			"2:30",
			"2026-10-25T00:40:00.000Z",
		],
		[
			"Berlin's repeated autumn hour, second time (2:30 on 2026-10-25 at +1)",
			"Europe/Berlin",
			"2026-07-15T10:00:00.000Z",
			"2026-10-25T01:30:00.000Z",
			"1",
			"2:30",
			"2026-10-25T01:40:00.000Z",
		],
		[
			"New York's repeated autumn hour, first time (1:30 on 2026-11-01 at -4)",
			"America/New_York",
			"2026-01-15T17:00:00.000Z",
			"2026-11-01T05:30:00.000Z",
			"-4",
			"1:30",
			"2026-11-01T05:40:00.000Z",
		],
		[
			"New York's repeated autumn hour, second time (1:30 on 2026-11-01 at -5)",
			"America/New_York",
			"2026-07-15T16:00:00.000Z",
			"2026-11-01T06:30:00.000Z",
			"-5",
			"1:30",
			"2026-11-01T06:40:00.000Z",
		],
	] as const) {
		it(`reads and sets ${label}`, () => {
			setup(zone, today, dateTime, tzOffset);
			expect(time()).toBe(shown);
			expect(period()).toContain("am");
			fireEvent.change(field("time_minutes"), { target: { value: "40" } });
			expect(stored()).toBe(edited);
			expect(time()).toBe(shown.replace(":30", ":40"));
		});
	}

	it("sets an hour into Berlin's spring-forward gap", () => {
		// 1:30 on the clock at +1; the hour set to 2 is 2:30, 01:30 UTC.
		setup(
			"Europe/Berlin",
			"2026-07-15T10:00:00.000Z",
			"2026-03-29T00:30:00.000Z",
			"1",
		);
		expect(time()).toBe("1:30");
		fireEvent.change(field("time_hour"), { target: { value: "2" } });
		expect(stored()).toBe("2026-03-29T01:30:00.000Z");
		expect(time()).toBe("2:30");
	});

	it("steps the hour into New York's spring-forward gap", () => {
		// 1:30 on the clock at -5; one step up is 2:30, 07:30 UTC.
		setup(
			"America/New_York",
			"2026-07-15T16:00:00.000Z",
			"2026-03-08T06:30:00.000Z",
			"-5",
		);
		fireEvent.focus(field("time_hour"));
		fireEvent.keyDown(field("time_hour"), { key: "ArrowUp" });
		expect(stored()).toBe("2026-03-08T07:30:00.000Z");
		expect(time()).toBe("2:30");
	});

	it("clamps to a bound inside Berlin's spring-forward gap, shown as the clock reads it", () => {
		// The earliest the clock may read is 2:15 on 2026-03-29 at +1.
		setup(
			"Europe/Berlin",
			"2026-07-15T10:00:00.000Z",
			"2026-03-29T01:30:00.000Z",
			"1",
			{ minDateTime: "2026-03-29T01:15:00.000Z" },
		);
		fireEvent.change(field("time_minutes"), { target: { value: "10" } });
		expect(stored()).toBe("2026-03-29T01:15:00.000Z");
		expect(time()).toBe("2:15");
	});

	it("shows and sets the date on Berlin's spring-forward day", () => {
		// 2:30 on 2026-03-28 at +1; the day set to 29 keeps the clock's 2:30.
		setup(
			"Europe/Berlin",
			"2026-07-15T10:00:00.000Z",
			"2026-03-28T01:30:00.000Z",
			"1",
		);
		expect(field("date_day").value).toBe("28");
		fireEvent.change(field("date_day"), { target: { value: "29" } });
		expect(stored()).toBe("2026-03-29T01:30:00.000Z");
		expect(field("date_day").value).toBe("29");
	});

	it("shows the clock's date when the browser's date differs (New York, late evening on the clock's next day in UTC)", () => {
		// 11:30 PM on 2026-03-07 at -5 is 04:30 UTC on 03-08: the date shown
		// is the clock's 7th, and setting the day to 6 keeps 11:30 PM.
		setup(
			"America/New_York",
			"2026-07-15T16:00:00.000Z",
			"2026-03-08T04:30:00.000Z",
			"-5",
		);
		expect(field("date_day").value).toBe("7");
		expect(time()).toBe("11:30");
		expect(period()).toContain("pm");
		fireEvent.change(field("date_day"), { target: { value: "6" } });
		expect(stored()).toBe("2026-03-07T04:30:00.000Z");
	});
});
