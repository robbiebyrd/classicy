// Date & Time's time zone as Mac OS 8.5 sets it (finder round 3, the 8.5
// audit's D17 and D18; `resources/screenshots/mac-os-8.5/date-time/85-date-time.png`, `85-set-time-zone.png`):
// Set Time Zone… opens a movable modal "Set Time Zone" with "Select the
// closest city in your current time zone:" and the cities in two sortable
// columns, City and Country; the city chosen sets the clock's zone, and the
// panel reads "<City> is a city in the current time zone." (8.1 and 8.5;
// "The time zone has not been specified." with none). "Set Daylight-Saving
// Time Automatically" (on) follows the city's rules; off, "Daylight-Saving
// Time is in effect" (dimmed while automatic) moves the zone. The cities
// cover every fractional zone the old pop-up offered (re-review 1, N4).
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	sanitizeStateForPersistence,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDateAndTimeManager } from "./ClassicyDateAndTimeManager";
import {
	CLASSICY_TIME_ZONE_CITIES,
	classicyCityClockOffset,
	classicyCityInstantForWall,
	findClassicyTimeZoneCity,
} from "./ClassicyTimeZones";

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

const dt = () => useAppManager.getState().System.Manager.DateAndTime;
const setClock = (iso: string) =>
	act(() =>
		dispatch({ type: "ClassicyManagerDateTimeSet", dateTime: new Date(iso) }),
	);
const renderOpen = () => {
	dispatch({
		type: "ClassicyAppOpen",
		app: { id: APP_ID, name: "Date and Time Manager", icon: "" },
	});
	return render(<ClassicyDateAndTimeManager />);
};
const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const dialog = () => screen.getByRole("dialog", { name: "Set Time Zone" });
const openSetTimeZone = () => {
	fireEvent.click(screen.getByRole("button", { name: "Set Time Zone…" }));
	return dialog();
};
const row = (id: string) =>
	document.querySelector(`tr[data-row-id="${id}"]`) as HTMLElement;
const chooseCity = (id: string) => {
	openSetTimeZone();
	fireEvent.click(row(id));
	fireEvent.click(within(dialog()).getByRole("button", { name: "OK" }));
};
const box = (name: string) =>
	screen.getByRole("checkbox", { name }) as HTMLInputElement;

describe("Set Time Zone", () => {
	it("is a movable modal of the cities in City and Country columns, sorted by City", () => {
		renderOpen();
		expect(
			screen.getByText("The time zone has not been specified."),
		).toBeTruthy();
		const d = openSetTimeZone();
		expect(d.textContent).toContain(
			"Select the closest city in your current time zone:",
		);
		const headers = within(d)
			.getAllByRole("columnheader")
			.map((h) => h.textContent?.trim());
		expect(headers).toEqual(["City", "Country"]);
		// City carries the sort mark, as 8.5's does (D43): the list's own
		// order is already by city, so only the mark shows it.
		const city = within(d).getAllByRole("columnheader")[0];
		expect(city.getAttribute("aria-sort")).toBe("ascending");
		expect(city.querySelector(".classicyTableSortArrow")).toBeTruthy();
		const cities = Array.from(d.querySelectorAll("tr[data-row-id]")).map((r) =>
			r.getAttribute("data-row-id"),
		);
		expect(cities).toContain("Montréal, Canada");
		expect(cities).toContain("Regina, Canada");
		expect(cities).toContain("Tianjin, China");
		expect(cities).toEqual(
			[...cities].sort((a, b) =>
				(a ?? "").localeCompare(b ?? "", undefined, { sensitivity: "base" }),
			),
		);
		// The window is a movable modal titled as 8.5's.
		const win = d.closest(".classicyWindow") as HTMLElement;
		expect(win.textContent).toContain("Set Time Zone");
	});

	it("sets the city's zone and says so; Cancel changes nothing", () => {
		setClock("2026-01-15T12:00:00.000Z");
		renderOpen();
		openSetTimeZone();
		fireEvent.click(row("Montréal, Canada"));
		fireEvent.click(within(dialog()).getByRole("button", { name: "Cancel" }));
		expect(dt().timeZoneCity ?? null).toBeNull();
		chooseCity("Montréal, Canada");
		expect(dt().timeZoneCity).toBe("Montréal, Canada");
		expect(dt().timeZoneOffset).toBe("-5");
		expect(
			screen.getByText("Montréal is a city in the current time zone."),
		).toBeTruthy();
		// The current city is selected when the dialog opens again.
		openSetTimeZone();
		expect(row("Montréal, Canada").classList.contains("selected")).toBe(true);
	});

	it("chooses a city on a double-click", () => {
		setClock("2026-01-15T12:00:00.000Z");
		renderOpen();
		openSetTimeZone();
		fireEvent.doubleClick(row("Tokyo, Japan"));
		expect(dt().timeZoneCity).toBe("Tokyo, Japan");
		expect(dt().timeZoneOffset).toBe("9");
		expect(field("time_hour").value).toBe("9");
	});

	it.each([
		["Marquesas Islands, French Polynesia", "2026-07-15T12:00:00Z", "-9.5"],
		["St. John's, Canada", "2026-01-15T12:00:00Z", "-3.5"],
		["St. John's, Canada", "2026-07-15T12:00:00Z", "-2.5"],
		["Tehran, Iran", "2026-07-15T12:00:00Z", "3.5"],
		["Kabul, Afghanistan", "2026-01-15T12:00:00Z", "4.5"],
		["Mumbai, India", "2026-01-15T12:00:00Z", "5.5"],
		["Kathmandu, Nepal", "2026-01-15T12:00:00Z", "5.75"],
		["Rangoon, Myanmar", "2026-01-15T12:00:00Z", "6.5"],
		["Eucla, Australia", "2026-01-15T12:00:00Z", "8.75"],
		["Darwin, Australia", "2026-01-15T12:00:00Z", "9.5"],
		["Adelaide, Australia", "2026-07-15T12:00:00Z", "9.5"],
		["Adelaide, Australia", "2026-01-15T12:00:00Z", "10.5"],
		["Lord Howe Island, Australia", "2026-07-15T12:00:00Z", "10.5"],
		["Chatham Islands, New Zealand", "2026-07-15T12:00:00Z", "12.75"],
		["Chatham Islands, New Zealand", "2026-01-15T12:00:00Z", "13.75"],
	])("reads %s on %s as %s", (id, iso, offset) => {
		setClock(iso);
		act(() => dispatch({ type: "ClassicyManagerDateTimeSetCity", city: id }));
		expect(dt().timeZoneOffset).toBe(offset);
	});

	it("refuses a city it does not list", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		act(() =>
			dispatch({ type: "ClassicyManagerDateTimeSetCity", city: "Atlantis" }),
		);
		expect(dt().timeZoneCity ?? null).toBeNull();
		warn.mockRestore();
	});

	it("is forgotten for an offset set by number, and kept by the saved state", () => {
		setClock("2026-01-15T12:00:00.000Z");
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSetCity",
				city: "Tokyo, Japan",
			}),
		);
		const saved = sanitizeStateForPersistence(useAppManager.getState());
		expect(saved.System.Manager.DateAndTime.timeZoneCity).toBe("Tokyo, Japan");
		expect(saved.System.Manager.DateAndTime.autoDaylightSaving).toBe(true);
		act(() =>
			dispatch({ type: "ClassicyManagerDateTimeTZSet", tzOffset: "3" }),
		);
		expect(dt().timeZoneCity).toBeNull();
	});

	it("lists only zones the browser knows", () => {
		for (const city of CLASSICY_TIME_ZONE_CITIES) {
			expect(
				classicyCityClockOffset(city, Date.UTC(2026, 0, 15), true, false),
				city.city,
			).toBeDefined();
		}
	});
});

describe("daylight-saving time", () => {
	it("follows the city's rules while automatic, the in-effect box dimmed and read from them", () => {
		setClock("2026-03-08T06:30:00.000Z");
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSetCity",
				city: "New York, U.S.",
			}),
		);
		renderOpen();
		expect(box("Set Daylight-Saving Time Automatically").checked).toBe(true);
		expect(box("Daylight-Saving Time is in effect").disabled).toBe(true);
		expect(box("Daylight-Saving Time is in effect").checked).toBe(false);
		expect(dt().timeZoneOffset).toBe("-5");
		// 1:30 AM; the clock running across New York's spring-forward.
		expect(field("time_hour").value).toBe("1");
		setClock("2026-03-08T07:30:00.000Z");
		expect(dt().timeZoneOffset).toBe("-4");
		expect(dt().daylightSavingInEffect).toBe(true);
		expect(box("Daylight-Saving Time is in effect").checked).toBe(true);
		expect(field("time_hour").value).toBe("3");
	});

	it("is set by hand once automatic is off, moving the zone an hour", () => {
		setClock("2026-01-15T12:00:00.000Z");
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSetCity",
				city: "Munich, Germany",
			}),
		);
		renderOpen();
		expect(dt().timeZoneOffset).toBe("1");
		fireEvent.click(box("Set Daylight-Saving Time Automatically"));
		expect(dt().autoDaylightSaving).toBe(false);
		expect(box("Daylight-Saving Time is in effect").disabled).toBe(false);
		fireEvent.click(box("Daylight-Saving Time is in effect"));
		expect(dt().daylightSavingInEffect).toBe(true);
		expect(dt().timeZoneOffset).toBe("2");
		expect(field("time_hour").value).toBe("2");
		// Back on automatic: January is standard time again.
		fireEvent.click(box("Set Daylight-Saving Time Automatically"));
		expect(dt().timeZoneOffset).toBe("1");
		expect(dt().daylightSavingInEffect).toBe(false);
	});

	it("moves a clock with no city an hour when set by hand", () => {
		act(() => {
			dispatch({ type: "ClassicyManagerDateTimeTZSet", tzOffset: "-5" });
			dispatch({
				type: "ClassicyManagerDateTimeSetDaylightSaving",
				automatic: false,
			});
			dispatch({
				type: "ClassicyManagerDateTimeSetDaylightSaving",
				inEffect: true,
			});
		});
		expect(dt().timeZoneOffset).toBe("-4");
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSetDaylightSaving",
				inEffect: false,
			}),
		);
		expect(dt().timeZoneOffset).toBe("-5");
	});

	it("keeps the time typed when a date is set across the change", () => {
		// 10:00 AM on January 15 in New York; the date set to July 15 keeps
		// 10:00 AM (now daylight-saving time), as Mac OS keeps local time.
		setClock("2026-01-15T15:00:00.000Z");
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSetCity",
				city: "New York, U.S.",
			}),
		);
		renderOpen();
		expect(field("time_hour").value).toBe("10");
		act(() => field("date_month").focus());
		fireEvent.change(field("date_month"), { target: { value: "7" } });
		expect(dt().dateTime).toBe("2026-07-15T14:00:00.000Z");
		expect(dt().timeZoneOffset).toBe("-4");
		const city = findClassicyTimeZoneCity("New York, U.S.");
		expect(
			city &&
				classicyCityInstantForWall(
					city,
					Date.UTC(2026, 6, 15, 10),
					true,
					false,
				),
		).toBe(Date.UTC(2026, 6, 15, 14));
	});
});
