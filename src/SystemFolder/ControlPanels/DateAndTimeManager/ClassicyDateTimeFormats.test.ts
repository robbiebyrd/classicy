// Date Formats and Time Formats as data (finder round 3, the 8.5 audit's
// D22): the U.S. region's defaults as Mac OS 8.5 ships them, the samples
// its dialogs show, each stored field checked, and the reducer's actions.
import { produce } from "immer";
import { describe, expect, it } from "vitest";
import {
	type ClassicyStore,
	classicyDesktopStateEventReducer,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	CLASSICY_DEFAULT_DATE_FORMAT,
	CLASSICY_DEFAULT_TIME_FORMAT,
	classicyDateFormatOf,
	classicyTimeFormatOf,
	formatClassicyLongDate,
	formatClassicyShortDate,
	formatClassicyTime,
} from "./ClassicyDateTimeFormats";

const SAMPLE = new Date(Date.UTC(1992, 0, 2));
const reduce = (ds: ClassicyStore, action: Record<string, unknown>) =>
	produce(ds, (draft) => {
		classicyDesktopStateEventReducer(draft, action as never);
	});
const dt = (ds: ClassicyStore) => ds.System.Manager.DateAndTime;

describe("the U.S. formats Mac OS 8.5 ships", () => {
	it("reads 8.5's samples", () => {
		const d = CLASSICY_DEFAULT_DATE_FORMAT;
		expect(formatClassicyLongDate(SAMPLE, d)).toBe("Thursday, January 2, 1992");
		expect(formatClassicyLongDate(SAMPLE, d, true)).toBe("Thu, Jan 2, 1992");
		expect(formatClassicyShortDate(SAMPLE, d)).toBe("1/2/92");
		const t = CLASSICY_DEFAULT_TIME_FORMAT;
		expect(
			formatClassicyTime(new Date(Date.UTC(1992, 0, 2, 0, 34)), {
				militaryTime: false,
				format: t,
			}),
		).toBe("12:34 AM");
		expect(
			formatClassicyTime(new Date(Date.UTC(1992, 0, 2, 16, 56)), {
				militaryTime: false,
				format: t,
			}),
		).toBe("4:56 PM");
		expect(
			formatClassicyTime(new Date(Date.UTC(1992, 0, 2, 0, 34)), {
				militaryTime: true,
				format: t,
			}),
		).toBe("0:34");
	});

	it("are the default state's", () => {
		expect(dt(DefaultAppManagerState).dateFormat).toEqual(
			CLASSICY_DEFAULT_DATE_FORMAT,
		);
		expect(dt(DefaultAppManagerState).timeFormat).toEqual(
			CLASSICY_DEFAULT_TIME_FORMAT,
		);
	});
});

describe("stored formats", () => {
	it("are completed from the defaults, each field checked", () => {
		expect(classicyDateFormatOf(undefined)).toEqual(
			CLASSICY_DEFAULT_DATE_FORMAT,
		);
		expect(
			classicyDateFormatOf({
				order: "zyx",
				separator: "",
				leadingZeroDay: "yes",
				longOrder: ["day", "day", "day", "day"],
				longSeparators: ["toolong"],
			}),
		).toEqual(CLASSICY_DEFAULT_DATE_FORMAT);
		expect(
			classicyTimeFormatOf({ noonMidnight: "1:00", separator: 7 }),
		).toEqual(CLASSICY_DEFAULT_TIME_FORMAT);
	});

	it("are set by Date Formats and Time Formats, a bad field kept as it was", () => {
		let ds = reduce(DefaultAppManagerState, {
			type: "ClassicyManagerDateTimeSetDateFormat",
			dateFormat: { order: "ymd", separator: "-", showCentury: true },
		});
		expect(
			formatClassicyShortDate(SAMPLE, classicyDateFormatOf(dt(ds).dateFormat)),
		).toBe("1992-1-2");
		ds = reduce(ds, {
			type: "ClassicyManagerDateTimeSetDateFormat",
			dateFormat: { separator: "" },
		});
		expect(dt(ds).dateFormat?.separator).toBe("-");
		ds = reduce(ds, {
			type: "ClassicyManagerDateTimeSetTimeFormat",
			timeFormat: { noonMidnight: "0:00", amString: "vorm." },
			militaryTime: true,
		});
		expect(dt(ds).timeFormat).toMatchObject({
			noonMidnight: "0:00",
			amString: "vorm.",
		});
		expect(dt(ds).militaryTime).toBe(true);
	});

	it("sets only Clock Options' four booleans, and the clock's On / Off", () => {
		let ds = reduce(DefaultAppManagerState, {
			type: "ClassicyManagerDateTimeSetClockOptions",
			displaySeconds: true,
			displayDay: "yes",
			show: false,
		});
		expect(dt(ds).displaySeconds).toBe(true);
		expect(dt(ds).displayDay).toBe(false);
		expect(dt(ds).show).toBe(true);
		ds = reduce(ds, { type: "ClassicyManagerDateTimeShowClock", show: false });
		expect(dt(ds).show).toBe(false);
		ds = reduce(ds, { type: "ClassicyManagerDateTimeShowClock", show: "on" });
		expect(dt(ds).show).toBe(false);
	});
});
