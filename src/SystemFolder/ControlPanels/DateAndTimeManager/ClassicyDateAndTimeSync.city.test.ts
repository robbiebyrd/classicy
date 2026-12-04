// Date & Time's Sync (Set Time Now, and each automatic network sync) with a
// city chosen in Set Time Zone, on a syncTimeOnly host, and without a city
// after a manual daylight-saving shift (finder round 4: round 3's findings
// 4, 5, 8 and 10; mutant D5). Also the wall-time retry of
// `classicyCityInstantForWall` across a spring-forward (finding 13, D4).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type ActionMessage,
	type ClassicyStore,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { classicyDateTimeManagerEventHandler } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeEventHandler";
import {
	classicyCityInstantForWall,
	findClassicyTimeZoneCity,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyTimeZones";

let savedTz: string | undefined;
beforeEach(() => {
	savedTz = process.env.TZ;
});
afterEach(() => {
	vi.useRealTimers();
	if (savedTz === undefined) delete process.env.TZ;
	else process.env.TZ = savedTz;
});

const store = (
	fields: Partial<ClassicyStore["System"]["Manager"]["DateAndTime"]>,
): ClassicyStore => {
	const ds = structuredClone(DefaultAppManagerState);
	Object.assign(ds.System.Manager.DateAndTime, fields);
	return ds;
};
const run = (ds: ClassicyStore, action: ActionMessage) =>
	classicyDateTimeManagerEventHandler(ds, action);
const now = (iso: string) =>
	vi.useFakeTimers({ toFake: ["Date"], now: new Date(iso) });

describe("Sync with a city chosen", () => {
	it("keeps the city and its zone, sets the time to now and notes the sync", () => {
		process.env.TZ = "UTC";
		now("2026-11-25T03:00:00.400Z");
		const ds = store({
			dateTime: "2001-09-11T12:46:00.000Z",
			timeZoneOffset: "9",
			timeZoneCity: "Tokyo, Japan",
		});
		run(ds, { type: "ClassicyManagerDateTimeSync" });
		const dt = ds.System.Manager.DateAndTime;
		expect(dt.timeZoneCity).toBe("Tokyo, Japan");
		expect(dt.timeZoneOffset).toBe("9");
		expect(dt.dateTime).toBe("2026-11-25T03:00:00.000Z");
		expect(dt.networkTime?.lastSync).toBe("2026-11-25T03:00:00.400Z");
	});

	it("reads the city's daylight-saving time at the new time", () => {
		process.env.TZ = "UTC";
		now("2026-07-01T12:00:00.000Z");
		// Saved in January, at New York's standard time.
		const ds = store({
			dateTime: "2026-01-15T17:00:00.000Z",
			timeZoneOffset: "-5",
			timeZoneCity: "New York, U.S.",
		});
		run(ds, { type: "ClassicyManagerDateTimeSync" });
		const dt = ds.System.Manager.DateAndTime;
		expect(dt.timeZoneCity).toBe("New York, U.S.");
		expect(dt.timeZoneOffset).toBe("-4");
		expect(dt.daylightSavingInEffect).toBe(true);
	});

	it("on a syncTimeOnly host keeps the date shown, the city and its zone, and sets the time of day", () => {
		// The browser is in London: the city's zone, not the browser's, reads
		// the time of day.
		process.env.TZ = "Europe/London";
		// 12:00:30 PM in New York (EST) on January 15.
		now("2026-01-15T17:00:30.000Z");
		// 8:46 AM on 2001-09-11 in New York (EDT).
		const ds = store({
			dateTime: "2001-09-11T12:46:00.000Z",
			timeZoneOffset: "-4",
			timeZoneCity: "New York, U.S.",
			syncTimeOnly: true,
		});
		run(ds, { type: "ClassicyManagerDateTimeSync" });
		const dt = ds.System.Manager.DateAndTime;
		expect(dt.timeZoneCity).toBe("New York, U.S.");
		// 12:00:30 PM on 2001-09-11, EDT then.
		expect(dt.dateTime).toBe("2001-09-11T16:00:30.000Z");
		expect(dt.timeZoneOffset).toBe("-4");
		expect(dt.networkTime?.lastSync).toBe("2026-01-15T17:00:30.000Z");
	});

	it("on a syncTimeOnly host keeps a chosen city through repeated syncs", () => {
		process.env.TZ = "UTC";
		now("2026-11-25T10:15:00.000Z");
		const ds = store({
			dateTime: "2001-09-11T12:46:00.000Z",
			timeZoneOffset: "-4",
			timeZoneCity: "Montréal, Canada",
			syncTimeOnly: true,
		});
		run(ds, { type: "ClassicyManagerDateTimeSync" });
		run(ds, { type: "ClassicyManagerDateTimeSync" });
		const dt = ds.System.Manager.DateAndTime;
		expect(dt.timeZoneCity).toBe("Montréal, Canada");
		// 5:15 AM in Montréal (EST) is 5:15 AM on the date shown, EDT.
		expect(dt.dateTime).toBe("2001-09-11T09:15:00.000Z");
	});
});

describe("Sync with no city, after a manual daylight-saving shift", () => {
	it("leaves 'in effect' matching the browser's offset, so unchecking it gives that offset", () => {
		process.env.TZ = "UTC";
		now("2026-11-25T17:01:00.000Z");
		const ds = store({ timeZoneOffset: "0" });
		run(ds, {
			type: "ClassicyManagerDateTimeSetDaylightSaving",
			automatic: false,
		});
		run(ds, {
			type: "ClassicyManagerDateTimeSetDaylightSaving",
			inEffect: true,
		});
		expect(ds.System.Manager.DateAndTime.timeZoneOffset).toBe("1");
		run(ds, { type: "ClassicyManagerDateTimeSync" });
		expect(ds.System.Manager.DateAndTime.timeZoneOffset).toBe("0");
		expect(ds.System.Manager.DateAndTime.daylightSavingInEffect).toBe(false);
		run(ds, {
			type: "ClassicyManagerDateTimeSetDaylightSaving",
			inEffect: false,
		});
		expect(ds.System.Manager.DateAndTime.timeZoneOffset).toBe("0");
	});

	it("checks 'in effect' when the browser's zone is in daylight-saving time", () => {
		process.env.TZ = "America/New_York";
		now("2026-07-01T16:00:00.000Z");
		const ds = store({ timeZoneOffset: "0", autoDaylightSaving: false });
		run(ds, { type: "ClassicyManagerDateTimeSync" });
		expect(ds.System.Manager.DateAndTime.timeZoneOffset).toBe("-4");
		expect(ds.System.Manager.DateAndTime.daylightSavingInEffect).toBe(true);
		// Unchecked, New York's standard time.
		run(ds, {
			type: "ClassicyManagerDateTimeSetDaylightSaving",
			inEffect: false,
		});
		expect(ds.System.Manager.DateAndTime.timeZoneOffset).toBe("-5");
	});
});

describe("'Daylight-Saving Time is in effect' while automatic is on (D45)", () => {
	it("changes nothing: the box is dimmed, and no city's zone moves an hour", () => {
		const ds = store({ timeZoneOffset: "0", autoDaylightSaving: true });
		run(ds, {
			type: "ClassicyManagerDateTimeSetDaylightSaving",
			inEffect: true,
		});
		expect(ds.System.Manager.DateAndTime.timeZoneOffset).toBe("0");
		expect(ds.System.Manager.DateAndTime.daylightSavingInEffect).toBe(false);
	});
});

describe("a manual half-hour shift (D3b)", () => {
	it("moves Lord Howe Island's clock half an hour, its own shift", () => {
		process.env.TZ = "UTC";
		now("2026-07-01T00:00:00.000Z");
		const ds = store({ dateTime: "2026-07-01T00:00:00.000Z" });
		run(ds, {
			type: "ClassicyManagerDateTimeSetCity",
			city: "Lord Howe Island, Australia",
		});
		// July: Lord Howe's standard time, +10:30.
		expect(ds.System.Manager.DateAndTime.timeZoneOffset).toBe("10.5");
		run(ds, {
			type: "ClassicyManagerDateTimeSetDaylightSaving",
			automatic: false,
		});
		run(ds, {
			type: "ClassicyManagerDateTimeSetDaylightSaving",
			inEffect: true,
		});
		expect(ds.System.Manager.DateAndTime.timeZoneOffset).toBe("11");
	});
});

describe("Server Options' hours cap (D7b)", () => {
	it("refuses more than 999 hours", () => {
		const ds = store({});
		run(ds, {
			type: "ClassicyManagerDateTimeSetNetworkTime",
			everyHours: 999,
		});
		expect(ds.System.Manager.DateAndTime.networkTime?.everyHours).toBe(999);
		run(ds, {
			type: "ClassicyManagerDateTimeSetNetworkTime",
			everyHours: 1000,
		});
		expect(ds.System.Manager.DateAndTime.networkTime?.everyHours).toBe(999);
	});
});

describe("classicyCityInstantForWall across a spring-forward", () => {
	it("takes the offset in effect at the wall time, not at the wall time read as UTC", () => {
		const ny = findClassicyTimeZoneCity("New York, U.S.");
		if (!ny) throw new Error("New York is in the list");
		// 4:00 AM on March 8, 2026, two hours after New York springs forward.
		const wall = Date.UTC(2026, 2, 8, 4, 0, 0);
		expect(
			new Date(
				classicyCityInstantForWall(ny, wall, true, false) ?? 0,
			).toISOString(),
		).toBe("2026-03-08T08:00:00.000Z");
	});
});
