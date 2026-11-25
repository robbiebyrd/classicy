/**
 * Date & Time's Date Formats and Time Formats (Mac OS 8.5, the audit's D22:
 * `resources/screenshots/mac-os-8.5/date-time/85-date-formats.png`, `85-time-formats.png`; the same controls as
 * 8.1's), with the U.S. region's settings as both ship them: the short date
 * Month/Day/Year, "/", no leading zeros, no century ("11/25/26"); the long
 * date "Thursday, January 2, 1992"; the 12-hour clock with noon and
 * midnight at 12:00, no leading zero for the hour, "AM", "PM" and ":". The
 * 24-hour clock is `DateAndTime.militaryTime`. The pickers, the menu bar's
 * clock (and its date) and the dialogs' samples read them. Store-free.
 */

/** The short date's field order (the Short Date pop-up). */
export type ClassicyShortDateOrder =
	| "mdy"
	| "dmy"
	| "ymd"
	| "myd"
	| "dym"
	| "ydm";

/** A long date's part (the Long Date pop-ups). */
export type ClassicyLongDatePart = "weekday" | "month" | "day" | "year";

export interface ClassicyDateFormat {
	/** Short Date: the order of month, day and year. */
	order: ClassicyShortDateOrder;
	/** Short Date: the separator between them ("/"). */
	separator: string;
	/** Short Date: Leading zero for day. */
	leadingZeroDay: boolean;
	/** Short Date: Leading zero for month. */
	leadingZeroMonth: boolean;
	/** Short Date: Show century. */
	showCentury: boolean;
	/** Long Date: the text before it (Prefix). */
	longPrefix: string;
	/** Long Date: its four parts, in order. */
	longOrder: ClassicyLongDatePart[];
	/** Long Date: the text after each part. */
	longSeparators: string[];
	/** Long Date: Leading zero for day. */
	longLeadingZeroDay: boolean;
}

export interface ClassicyTimeFormat {
	/** Noon & midnight: "12:00" (12, 1 … 11) or "0:00" (0 … 11), 12-hour only. */
	noonMidnight: "12:00" | "0:00";
	/** Use leading zero for hour. */
	leadingZeroHour: boolean;
	/** Format: Before noon. */
	amString: string;
	/** Format: After noon. */
	pmString: string;
	/** Format: Separator. */
	separator: string;
}

/** The U.S. region's date formats, as Mac OS 8.5 ships them. */
export const CLASSICY_DEFAULT_DATE_FORMAT: Readonly<ClassicyDateFormat> =
	Object.freeze({
		order: "mdy",
		separator: "/",
		leadingZeroDay: false,
		leadingZeroMonth: false,
		showCentury: false,
		longPrefix: "",
		longOrder: ["weekday", "month", "day", "year"],
		longSeparators: [", ", " ", ", ", ""],
		longLeadingZeroDay: false,
	}) as Readonly<ClassicyDateFormat>;

/** The U.S. region's time formats, as Mac OS 8.5 ships them. */
export const CLASSICY_DEFAULT_TIME_FORMAT: Readonly<ClassicyTimeFormat> =
	Object.freeze({
		noonMidnight: "12:00",
		leadingZeroHour: false,
		amString: "AM",
		pmString: "PM",
		separator: ":",
	});

const ORDERS: readonly ClassicyShortDateOrder[] = [
	"mdy",
	"dmy",
	"ymd",
	"myd",
	"dym",
	"ydm",
];
const PARTS: readonly ClassicyLongDatePart[] = [
	"weekday",
	"month",
	"day",
	"year",
];

/** A short separator: 1 to 4 characters (8.5's fields hold a few). */
const isSeparator = (v: unknown, allowEmpty = false): v is string =>
	typeof v === "string" && v.length <= 4 && (allowEmpty || v.length > 0);

/**
 * `stored` completed from `fallback` (the defaults), each field checked: a
 * field that is not a valid value takes the fallback's.
 */
export function classicyDateFormatOf(
	stored: unknown,
	fallback: Readonly<ClassicyDateFormat> = CLASSICY_DEFAULT_DATE_FORMAT,
): ClassicyDateFormat {
	const s = (stored ?? {}) as Partial<
		Record<keyof ClassicyDateFormat, unknown>
	>;
	const d = fallback;
	const order = ORDERS.includes(s.order as ClassicyShortDateOrder)
		? (s.order as ClassicyShortDateOrder)
		: d.order;
	const longOrder =
		Array.isArray(s.longOrder) &&
		s.longOrder.length === 4 &&
		PARTS.every((p) => (s.longOrder as unknown[]).includes(p))
			? (s.longOrder as ClassicyLongDatePart[])
			: [...d.longOrder];
	const longSeparators =
		Array.isArray(s.longSeparators) &&
		s.longSeparators.length === 4 &&
		s.longSeparators.every((v) => isSeparator(v, true))
			? (s.longSeparators as string[])
			: [...d.longSeparators];
	const bool = (v: unknown, fallback: boolean) =>
		typeof v === "boolean" ? v : fallback;
	return {
		order,
		separator: isSeparator(s.separator) ? s.separator : d.separator,
		leadingZeroDay: bool(s.leadingZeroDay, d.leadingZeroDay),
		leadingZeroMonth: bool(s.leadingZeroMonth, d.leadingZeroMonth),
		showCentury: bool(s.showCentury, d.showCentury),
		longPrefix:
			typeof s.longPrefix === "string" && s.longPrefix.length <= 8
				? s.longPrefix
				: d.longPrefix,
		longOrder,
		longSeparators,
		longLeadingZeroDay: bool(s.longLeadingZeroDay, d.longLeadingZeroDay),
	};
}

/**
 * `stored` completed from `fallback` (the defaults), each field checked: a
 * field that is not a valid value takes the fallback's.
 */
export function classicyTimeFormatOf(
	stored: unknown,
	fallback: Readonly<ClassicyTimeFormat> = CLASSICY_DEFAULT_TIME_FORMAT,
): ClassicyTimeFormat {
	const s = (stored ?? {}) as Partial<
		Record<keyof ClassicyTimeFormat, unknown>
	>;
	const d = fallback;
	const label = (v: unknown, fallback: string) =>
		typeof v === "string" && v.length <= 8 ? v : fallback;
	return {
		noonMidnight:
			s.noonMidnight === "0:00" || s.noonMidnight === "12:00"
				? s.noonMidnight
				: d.noonMidnight,
		leadingZeroHour:
			typeof s.leadingZeroHour === "boolean"
				? s.leadingZeroHour
				: d.leadingZeroHour,
		amString: label(s.amString, d.amString),
		pmString: label(s.pmString, d.pmString),
		separator: isSeparator(s.separator) ? s.separator : d.separator,
	};
}

/**
 * The hour cycle a clock shows: 24-hour (0 … 23), else 12-hour with noon
 * and midnight at 12:00 (12, 1 … 11) or at 0:00 (0 … 11).
 */
export type ClassicyHourCycle = "h23" | "h12" | "h11";

export const classicyHourCycle = (
	militaryTime: boolean,
	format: ClassicyTimeFormat,
): ClassicyHourCycle =>
	militaryTime ? "h23" : format.noonMidnight === "0:00" ? "h11" : "h12";

/** The hour as the cycle shows it, from the clock's 0 … 23. */
export const classicyCycleHour = (hour24: number, cycle: ClassicyHourCycle) =>
	cycle === "h23" ? hour24 : cycle === "h11" ? hour24 % 12 : hour24 % 12 || 12;

const pad = (n: number, on: boolean) =>
	on ? String(n).padStart(2, "0") : String(n);

/** Two digits of a year, or all four with the century. */
export const classicyYearText = (year: number, showCentury: boolean) =>
	showCentury
		? String(year)
		: String(((year % 100) + 100) % 100).padStart(2, "0");

/** The short date ("11/25/26") of a date's UTC fields. */
export function formatClassicyShortDate(
	d: Date,
	format: ClassicyDateFormat,
): string {
	const fields: Record<string, string> = {
		m: pad(d.getUTCMonth() + 1, format.leadingZeroMonth),
		d: pad(d.getUTCDate(), format.leadingZeroDay),
		y: classicyYearText(d.getUTCFullYear(), format.showCentury),
	};
	return format.order
		.split("")
		.map((k) => fields[k])
		.join(format.separator);
}

const WEEKDAYS = [
	"Sunday",
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
];
const MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

/**
 * The long date of a date's UTC fields ("Thursday, January 2, 1992"), or its
 * abbreviated form ("Thu, Jan 2, 1992"), as Date Formats' Samples show them.
 */
export function formatClassicyLongDate(
	d: Date,
	format: ClassicyDateFormat,
	abbreviated = false,
): string {
	const part = (p: ClassicyLongDatePart) => {
		switch (p) {
			case "weekday": {
				const w = WEEKDAYS[d.getUTCDay()];
				return abbreviated ? w.slice(0, 3) : w;
			}
			case "month": {
				const m = MONTHS[d.getUTCMonth()];
				return abbreviated ? m.slice(0, 3) : m;
			}
			case "day":
				return pad(d.getUTCDate(), format.longLeadingZeroDay);
			default:
				return String(d.getUTCFullYear());
		}
	};
	return (
		format.longPrefix +
		format.longOrder
			.map((p, i) => part(p) + (format.longSeparators[i] ?? ""))
			.join("")
	);
}

/**
 * A time of a date's UTC fields as the menu bar's clock and Time Formats'
 * Samples show it ("4:56 PM", "16:56"), with or without seconds and the
 * before/after-noon string.
 */
export function formatClassicyTime(
	d: Date,
	options: {
		militaryTime: boolean;
		format: ClassicyTimeFormat;
		seconds?: boolean;
		period?: boolean;
	},
): string {
	const { militaryTime, format } = options;
	const cycle = classicyHourCycle(militaryTime, format);
	const hour = classicyCycleHour(d.getUTCHours(), cycle);
	let text = `${pad(hour, format.leadingZeroHour)}${format.separator}${pad(d.getUTCMinutes(), true)}`;
	if (options.seconds)
		text += `${format.separator}${pad(d.getUTCSeconds(), true)}`;
	if (!militaryTime && options.period !== false) {
		const p = d.getUTCHours() < 12 ? format.amString : format.pmString;
		if (p) text += ` ${p}`;
	}
	return text;
}
