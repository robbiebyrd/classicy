import type {
	FinderIconSize,
	FinderSortKey,
} from "@/SystemFolder/Finder/FinderContext";

/**
 * Icon size as a multiple of the desktop's `--desktop-icon-size` (the
 * callers read it from the desktop, falling back to the active theme's
 * `desktop.iconSize`), so a chunkier theme stays chunky. The Icons pane offers two steps, the list view
 * three; `medium` maps to the same scale as `large` for the icons view because
 * that pane has no middle radio and a stored `medium` must still resolve.
 */
const ICON_VIEW_SCALES: Record<FinderIconSize, number> = {
	small: 0.5,
	medium: 1,
	large: 1,
};

/** 0.375 x 48 = 18, the list view's long-standing hardcoded icon size. */
const LIST_VIEW_SCALES: Record<FinderIconSize, number> = {
	small: 0.25,
	medium: 0.375,
	large: 0.667,
};

export const iconViewIconSize = (
	themeBase: number,
	step: FinderIconSize,
): number => Math.round(themeBase * ICON_VIEW_SCALES[step]);

/**
 * The theme variable holding an Appearance Package's own size, in px, for
 * each list-view step: the optional measurement family `fileBrowserList`
 * (`smallIconSize`, `mediumIconSize`, `largeIconSize`). The core's themes
 * set none, so every step is scaled from the desktop icon size.
 */
export const LIST_VIEW_ICON_SIZE_VARS: Record<FinderIconSize, string> = {
	small: "--file-browser-list-small-icon-size",
	medium: "--file-browser-list-medium-icon-size",
	large: "--file-browser-list-large-icon-size",
};

/**
 * The list view's icon size for `step`: `packageSize` (the step's
 * `LIST_VIEW_ICON_SIZE_VARS` value) when the active look gives one above 0,
 * else `themeBase` scaled.
 */
export const listViewIconSize = (
	themeBase: number,
	step: FinderIconSize,
	packageSize?: number,
): number =>
	packageSize !== undefined && Number.isFinite(packageSize) && packageSize > 0
		? packageSize
		: Math.round(themeBase * LIST_VIEW_SCALES[step]);

/**
 * The subset of file-system metadata the six Mac OS 8 sort keys need, named
 * without the `_` prefix so callers must map deliberately rather than passing
 * a raw entry and silently sorting by a field that does not exist.
 */
export type FinderSortableEntry = {
	name: string;
	modifiedOn?: Date;
	createdOn?: Date;
	size?: number;
	kind?: string;
	label?: string;
};

const byName = (a: FinderSortableEntry, b: FinderSortableEntry): number =>
	a.name.localeCompare(b.name, undefined, { sensitivity: "base" });

/**
 * Comparators for "Keep arranged by". Entries missing the sort field always
 * sort last, and every comparator breaks ties by name so the layout is
 * deterministic — icon positions are derived from this order, and an unstable
 * sort would make icons jump between renders.
 */
export const finderEntryComparator =
	(key: FinderSortKey) =>
	(a: FinderSortableEntry, b: FinderSortableEntry): number => {
		if (key === "name") return byName(a, b);

		const value = (entry: FinderSortableEntry): number | string | undefined => {
			switch (key) {
				case "modified":
					return entry.modifiedOn?.getTime();
				case "created":
					return entry.createdOn?.getTime();
				case "size":
					return entry.size;
				case "kind":
					return entry.kind;
				case "label":
					return entry.label;
			}
		};

		const av = value(a);
		const bv = value(b);
		if (av === undefined && bv === undefined) return byName(a, b);
		if (av === undefined) return 1;
		if (bv === undefined) return -1;
		if (typeof av === "string" && typeof bv === "string") {
			const cmp = av.localeCompare(bv, undefined, { sensitivity: "base" });
			return cmp !== 0 ? cmp : byName(a, b);
		}
		const cmp = Number(av) - Number(bv);
		return cmp !== 0 ? cmp : byName(a, b);
	};

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

/** The calendar fields a date is shown by: the browser's zone, or UTC. */
type DateFields = {
	year: (d: Date) => number;
	month: (d: Date) => number;
	date: (d: Date) => number;
	day: (d: Date) => number;
	hours: (d: Date) => number;
	minutes: (d: Date) => number;
	/** Noon on `d`'s day, in this frame. */
	noon: (d: Date) => number;
};

const LOCAL_FIELDS: DateFields = {
	year: (d) => d.getFullYear(),
	month: (d) => d.getMonth(),
	date: (d) => d.getDate(),
	day: (d) => d.getDay(),
	hours: (d) => d.getHours(),
	minutes: (d) => d.getMinutes(),
	noon: (d) =>
		new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime(),
};

const UTC_FIELDS: DateFields = {
	year: (d) => d.getUTCFullYear(),
	month: (d) => d.getUTCMonth(),
	date: (d) => d.getUTCDate(),
	day: (d) => d.getUTCDay(),
	hours: (d) => d.getUTCHours(),
	minutes: (d) => d.getUTCMinutes(),
	noon: (d) =>
		Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12),
};

const timeOfDay = (d: Date, f: DateFields): string => {
	const hours = f.hours(d);
	const suffix = hours >= 12 ? "PM" : "AM";
	const twelve = hours % 12 === 0 ? 12 : hours % 12;
	return `${twelve}:${String(f.minutes(d)).padStart(2, "0")} ${suffix}`;
};

const absoluteDate = (d: Date, f: DateFields): string =>
	`${DAY_NAMES[f.day(d)]}, ${MONTH_NAMES[f.month(d)]} ${f.date(d)}, ${f.year(d)}`;

const isSameDay = (a: Date, b: Date, f: DateFields): boolean =>
	f.year(a) === f.year(b) &&
	f.month(a) === f.month(b) &&
	f.date(a) === f.date(b);

const formatDate = (
	value: Date | undefined,
	now: Date,
	relative: boolean,
	f: DateFields,
): string => {
	if (!value) return "—";
	if (!relative) return `${absoluteDate(value, f)}, ${timeOfDay(value, f)}`;
	if (isSameDay(value, now, f)) return `Today, ${timeOfDay(value, f)}`;
	// The day before now's: a day of milliseconds before noon on now's day
	// lands on it, month and year boundaries and a daylight-saving change
	// included.
	const yesterday = new Date(f.noon(now) - 86_400_000);
	if (isSameDay(value, yesterday, f))
		return `Yesterday, ${timeOfDay(value, f)}`;
	return absoluteDate(value, f);
};

/**
 * Formats a list-view date column by the browser's zone. Both `value` and
 * `now` must already be in the SAME frame. The Finder and every file
 * browser show Classicy's clock instead: `formatFinderClockDate`.
 *
 * Formatting is hand-rolled rather than Intl-based so the output is identical
 * in every locale the tests and the app might run under.
 */
export const formatFinderDate = (
	value: Date | undefined,
	now: Date,
	relative: boolean,
): string => formatDate(value, now, relative, LOCAL_FIELDS);

/**
 * `date`, an instant, in Classicy's clock: a Date whose UTC fields read the
 * wall time `offsetHours` east of UTC (`classicyClockOffsetHours`), the
 * frame `toLocalDate` gives the clock's own time in. Never the browser's
 * zone.
 */
export const classicyClockDate = (date: Date, offsetHours: number): Date =>
	new Date(date.getTime() + offsetHours * 3_600_000);

/**
 * Formats a date shown in Classicy's clock, as the Finder's list view, every
 * file browser and Find File's Items Found show them: `value` and `now` both
 * in the clock's frame (`classicyClockDate`, `toLocalDate`), read by their
 * UTC fields, so the browser's own zone never shows. "Today" and
 * "Yesterday" (`relative`) are the clock's days.
 */
export const formatFinderClockDate = (
	value: Date | undefined,
	now: Date,
	relative: boolean,
): string => formatDate(value, now, relative, UTC_FIELDS);

const LONG_DAY_NAMES = [
	"Sunday",
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
];
const LONG_MONTH_NAMES = [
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
 * A list view's date forms, longest first, as the Mac OS 8.5 Finder picks
 * them by the Date Modified column's width (the 8.5 audit's F7): "long"
 * ("Wednesday, March 15, 2023, 11:21 PM"), "abbreviated" ("Wed, Mar 15,
 * 2023, 11:21 PM", the 178-px default column's), "numericTime" ("3/15/23,
 * 11:21 PM") and "numeric" ("3/15/23").
 */
export const FINDER_DATE_FORMS = [
	"long",
	"abbreviated",
	"numericTime",
	"numeric",
] as const;
export type FinderDateForm = (typeof FINDER_DATE_FORMS)[number];

/**
 * A date shown in Classicy's clock (`value` and `now` in the clock's frame,
 * as `formatFinderClockDate` takes them) in one of 8.5's list-view forms,
 * each with the time of day but the numeric date. "Today" and "Yesterday"
 * (`relative`) keep their one form, "Today, 11:21 PM": their narrow forms
 * were not observed.
 */
export const formatFinderClockDateForm = (
	value: Date | undefined,
	now: Date,
	relative: boolean,
	form: FinderDateForm,
): string => {
	const f = UTC_FIELDS;
	if (!value) return "—";
	if (relative) {
		if (isSameDay(value, now, f)) return `Today, ${timeOfDay(value, f)}`;
		const yesterday = new Date(f.noon(now) - 86_400_000);
		if (isSameDay(value, yesterday, f))
			return `Yesterday, ${timeOfDay(value, f)}`;
	}
	const numeric = `${f.month(value) + 1}/${f.date(value)}/${String(
		f.year(value) % 100,
	).padStart(2, "0")}`;
	switch (form) {
		case "long":
			return `${LONG_DAY_NAMES[f.day(value)]}, ${LONG_MONTH_NAMES[f.month(value)]} ${f.date(value)}, ${f.year(value)}, ${timeOfDay(value, f)}`;
		case "abbreviated":
			return `${absoluteDate(value, f)}, ${timeOfDay(value, f)}`;
		case "numericTime":
			return `${numeric}, ${timeOfDay(value, f)}`;
		case "numeric":
			return numeric;
	}
};

/**
 * The longest of 8.5's date forms that fits a column `width` px wide: the
 * first whose text, `measure`d in px, leaves `padding` px of the column
 * (8.5 needs about 23 px more than the text: the abbreviated text, 155 px,
 * first shows at 177; the numeric text with its time, 102, at 125-127),
 * else the numeric date.
 */
export const pickFinderDateForm = (
	texts: Readonly<Record<FinderDateForm, string>>,
	width: number,
	padding: number,
	measure: (text: string) => number,
): FinderDateForm =>
	FINDER_DATE_FORMS.find((form) => measure(texts[form]) + padding <= width) ??
	"numeric";

/**
 * Coerces a file-system date field into a Date. `ClassicyFileSystem` persists
 * its tree through JSON.stringify/JSON.parse, so a field seeded as a Date
 * comes back as an ISO string — calling Date methods on it would throw.
 * Everything reading `_modifiedOn` / `_createdOn` goes through here.
 */
export const asFinderDate = (value: unknown): Date | undefined => {
	if (value instanceof Date) {
		return Number.isNaN(value.getTime()) ? undefined : value;
	}
	if (typeof value === "string" || typeof value === "number") {
		const parsed = new Date(value);
		return Number.isNaN(parsed.getTime()) ? undefined : parsed;
	}
	return undefined;
};
