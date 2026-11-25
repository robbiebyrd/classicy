// Classicy's clock zone is hours east of UTC with its fractions (a Sync
// stores 5.5 in India, 5.75 in Nepal, -3.5 in Newfoundland), and the Date &
// Time control panel shows and sets the clock's own wall time: setting the
// time keeps the clock's date, whatever day UTC is on, and a fractional
// zone keeps its minutes (fix round 1 of the feature-review integration,
// review I3). What the panel stores is unchanged: `dateTime` (a UTC
// instant) and the zone string.
import {
	act,
	cleanup,
	fireEvent,
	render,
	renderHook,
} from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	classicyClockOffsetHours,
	useClassicyDateTime,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils";
import { ClassicyDateAndTimeManager } from "./ClassicyDateAndTimeManager";

const APP_ID = "DateAndTimeManager.app";

// The pickers read the browser's local fields: pin the browser to UTC, so
// the panel's own arithmetic is all that is under test.
let savedTz: string | undefined;
beforeAll(() => {
	savedTz = process.env.TZ;
	process.env.TZ = "UTC";
});
afterAll(() => {
	if (savedTz === undefined) delete process.env.TZ;
	else process.env.TZ = savedTz;
});

afterEach(() => {
	dispatch({ type: "ClassicyManagerDateTimeUnlock" });
	dispatch({ type: "ClassicyAppClose", app: { id: APP_ID } });
	cleanup();
});

const setClock = (dateTime: string, tzOffset: string) =>
	act(() => {
		dispatch({ type: "ClassicyManagerDateTimeTZSet", tzOffset });
		dispatch({
			type: "ClassicyManagerDateTimeSet",
			dateTime: new Date(dateTime),
		});
	});

const renderOpen = () => {
	dispatch({
		type: "ClassicyAppOpen",
		app: { id: APP_ID, name: "Date and Time Manager", icon: "" },
	});
	return render(<ClassicyDateAndTimeManager />);
};

const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const stored = () =>
	useAppManager.getState().System.Manager.DateAndTime.dateTime;

describe("Classicy's clock zone", () => {
	it("is read in hours east of UTC, fractions included", () => {
		expect(classicyClockOffsetHours("9")).toBe(9);
		expect(classicyClockOffsetHours("-5")).toBe(-5);
		expect(classicyClockOffsetHours("5.5")).toBe(5.5);
		expect(classicyClockOffsetHours("5.75")).toBe(5.75);
		expect(classicyClockOffsetHours("-3.5")).toBe(-3.5);
		expect(classicyClockOffsetHours(9.5)).toBe(9.5);
		expect(classicyClockOffsetHours("nonsense")).toBe(0);
		expect(classicyClockOffsetHours(undefined)).toBe(0);
	});
});

describe("useClassicyDateTime", () => {
	it("reads a fractional zone to the minute", () => {
		setClock("2026-11-24T12:00:00.000Z", "5.5");
		const { result } = renderHook(() => useClassicyDateTime());
		expect(result.current.tzOffset).toBe(5.5);
		expect(result.current.localHMS).toBe("17:30:00");
		expect(result.current.localDate.toISOString()).toBe(
			"2026-11-24T17:30:00.000Z",
		);
	});

	it("reads a zone west of UTC with its half hour", () => {
		setClock("2026-11-24T12:00:00.000Z", "-3.5");
		const { result } = renderHook(() => useClassicyDateTime());
		expect(result.current.localHMS).toBe("08:30:00");
	});
});

describe("the Date & Time control panel", () => {
	it("shows the clock's own wall time in a fractional zone", () => {
		setClock("2026-11-24T12:00:00.000Z", "5.5");
		renderOpen();
		expect(field("time_hour").value).toBe("5");
		expect(field("time_minutes").value).toBe("30");
		expect(
			(document.getElementById("time_ampm") as HTMLElement).textContent,
		).toContain("PM");
	});

	it("sets the time on the clock's date west of UTC", () => {
		// 8 PM on the 20th on the clock, 3 AM on the 21st in UTC: 9 PM stays
		// on the 20th (it used to land on the 21st).
		setClock("2026-11-21T03:00:00.000Z", "-7");
		renderOpen();
		expect(field("time_hour").value).toBe("8");
		expect(field("date_day").value).toBe("20");
		fireEvent.change(field("time_hour"), { target: { value: "9" } });
		expect(stored()).toBe("2026-11-21T04:00:00.000Z");
	});

	it("sets the time on the clock's date east of UTC", () => {
		// 8:30 AM on the 21st on the clock, 11:30 PM on the 20th in UTC:
		// 10:30 AM stays on the 21st (it used to land on the 20th).
		setClock("2026-11-20T23:30:00.000Z", "9");
		renderOpen();
		expect(field("time_hour").value).toBe("8");
		expect(field("date_day").value).toBe("21");
		fireEvent.change(field("time_hour"), { target: { value: "10" } });
		expect(stored()).toBe("2026-11-21T01:30:00.000Z");
	});

	it("sets the time to the minute in a fractional zone", () => {
		// 5:45 PM in Nepal (UTC+5:45); 5:50 PM is 12:05 UTC.
		setClock("2026-11-24T12:00:00.000Z", "5.75");
		renderOpen();
		expect(field("time_minutes").value).toBe("45");
		fireEvent.change(field("time_minutes"), { target: { value: "50" } });
		expect(stored()).toBe("2026-11-24T12:05:00.000Z");
	});

	it("sets the date without moving the clock's time in a fractional zone", () => {
		setClock("2026-11-24T12:00:00.000Z", "5.5");
		renderOpen();
		fireEvent.change(field("date_day"), { target: { value: "25" } });
		expect(stored()).toBe("2026-11-25T12:00:00.000Z");
	});

	it("sets the date on the clock's day west of UTC", () => {
		setClock("2026-11-21T03:00:00.000Z", "-7");
		renderOpen();
		fireEvent.change(field("date_day"), { target: { value: "25" } });
		expect(stored()).toBe("2026-11-26T03:00:00.000Z");
	});

	it("stores what it always stored: a UTC instant and the zone string", () => {
		setClock("2026-11-24T12:00:00.000Z", "5.5");
		renderOpen();
		fireEvent.change(field("time_minutes"), { target: { value: "40" } });
		const { dateTime, timeZoneOffset } =
			useAppManager.getState().System.Manager.DateAndTime;
		expect(dateTime).toBe("2026-11-24T12:10:00.000Z");
		expect(timeZoneOffset).toBe("5.5");
	});
});
