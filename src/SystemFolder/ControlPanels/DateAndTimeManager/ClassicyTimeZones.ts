/**
 * Date & Time's time zones as Mac OS 8.5 chooses them (finder round 3, the
 * 8.5 audit's D17 and D18): a city in the current time zone, chosen in the
 * Set Time Zone dialog, whose zone's rules set daylight-saving time when
 * "Set Daylight-Saving Time Automatically" is on (TN1142: "automatic
 * daylight savings time support have been added"), and the manual
 * "Daylight-Saving Time is in effect" when it is off.
 *
 * Store-free, so the reducer reads it. A city's rules are its IANA zone's,
 * read through the browser's `Intl` (today's rules, not 1998's).
 */

/** One city of the Set Time Zone dialog's list. */
export interface ClassicyTimeZoneCity {
	/** The city, as the dialog's City column shows it. */
	city: string;
	/** Its country, the Country column. */
	country: string;
	/** The IANA zone whose rules it follows. */
	zone: string;
}

/**
 * The cities offered. Mac OS 8.5's own list was not captured whole: its
 * Set Time Zone capture shows Montréal (Canada), Moscow (Russia), Mumbai
 * (India), Munich (Germany), Muscat (Oman) and Nairobi (Kenya); Mac OS
 * 8.1's held Tehran, Kabul, New Delhi, Rangoon and Adelaide; TN1142 adds
 * Regina and Tianjin. The rest are a city for each zone Classicy's clock
 * offered before (its offsets by UTC, fractional zones included), so a
 * saved zone still has a city. Sorted by city, as 8.5 sorts its list.
 */
export const CLASSICY_TIME_ZONE_CITIES: readonly ClassicyTimeZoneCity[] = [
	{ city: "Adelaide", country: "Australia", zone: "Australia/Adelaide" },
	{ city: "Amsterdam", country: "Netherlands", zone: "Europe/Amsterdam" },
	{ city: "Anchorage", country: "U.S.", zone: "America/Anchorage" },
	{ city: "Apia", country: "Samoa", zone: "Pacific/Apia" },
	{ city: "Athens", country: "Greece", zone: "Europe/Athens" },
	{ city: "Auckland", country: "New Zealand", zone: "Pacific/Auckland" },
	{ city: "Bangkok", country: "Thailand", zone: "Asia/Bangkok" },
	{ city: "Brisbane", country: "Australia", zone: "Australia/Brisbane" },
	{ city: "Canberra", country: "Australia", zone: "Australia/Sydney" },
	{ city: "Chatham Islands", country: "New Zealand", zone: "Pacific/Chatham" },
	{ city: "Chicago", country: "U.S.", zone: "America/Chicago" },
	{ city: "Chongqing", country: "China", zone: "Asia/Shanghai" },
	{ city: "Darwin", country: "Australia", zone: "Australia/Darwin" },
	{ city: "Denver", country: "U.S.", zone: "America/Denver" },
	{ city: "Dhaka", country: "Bangladesh", zone: "Asia/Dhaka" },
	{ city: "Eucla", country: "Australia", zone: "Australia/Eucla" },
	{ city: "Fernando de Noronha", country: "Brazil", zone: "America/Noronha" },
	{ city: "Halifax", country: "Canada", zone: "America/Halifax" },
	{ city: "Honolulu", country: "U.S.", zone: "Pacific/Honolulu" },
	{ city: "Kabul", country: "Afghanistan", zone: "Asia/Kabul" },
	{ city: "Kathmandu", country: "Nepal", zone: "Asia/Kathmandu" },
	{ city: "London", country: "United Kingdom", zone: "Europe/London" },
	{
		city: "Lord Howe Island",
		country: "Australia",
		zone: "Australia/Lord_Howe",
	},
	{ city: "Los Angeles", country: "U.S.", zone: "America/Los_Angeles" },
	{
		city: "Marquesas Islands",
		country: "French Polynesia",
		zone: "Pacific/Marquesas",
	},
	{ city: "Midway Island", country: "U.S.", zone: "Pacific/Midway" },
	{ city: "Monrovia", country: "Liberia", zone: "Africa/Monrovia" },
	{ city: "Montréal", country: "Canada", zone: "America/Toronto" },
	{ city: "Moscow", country: "Russia", zone: "Europe/Moscow" },
	{ city: "Mumbai", country: "India", zone: "Asia/Kolkata" },
	{ city: "Munich", country: "Germany", zone: "Europe/Berlin" },
	{ city: "Muscat", country: "Oman", zone: "Asia/Muscat" },
	{ city: "Nairobi", country: "Kenya", zone: "Africa/Nairobi" },
	{ city: "New Delhi", country: "India", zone: "Asia/Kolkata" },
	{ city: "New York", country: "U.S.", zone: "America/New_York" },
	{ city: "Praia", country: "Cape Verde", zone: "Atlantic/Cape_Verde" },
	{ city: "Rangoon", country: "Myanmar", zone: "Asia/Yangon" },
	{ city: "Regina", country: "Canada", zone: "America/Regina" },
	{ city: "Samara", country: "Russia", zone: "Europe/Samara" },
	{ city: "St. John's", country: "Canada", zone: "America/St_Johns" },
	{ city: "Suva", country: "Fiji", zone: "Pacific/Fiji" },
	{ city: "Tashkent", country: "Uzbekistan", zone: "Asia/Tashkent" },
	{ city: "Tehran", country: "Iran", zone: "Asia/Tehran" },
	{ city: "Tianjin", country: "China", zone: "Asia/Shanghai" },
	{ city: "Tokyo", country: "Japan", zone: "Asia/Tokyo" },
];

/** A city's id, as `DateAndTime.timeZoneCity` stores it: "City, Country". */
export const classicyTimeZoneCityId = (c: ClassicyTimeZoneCity): string =>
	`${c.city}, ${c.country}`;

/** The city stored under `id`, if it is one of the list's. */
export const findClassicyTimeZoneCity = (
	id: string | null | undefined,
): ClassicyTimeZoneCity | undefined =>
	typeof id === "string"
		? CLASSICY_TIME_ZONE_CITIES.find((c) => classicyTimeZoneCityId(c) === id)
		: undefined;

const formatters = new Map<string, Intl.DateTimeFormat | null>();

/** The zone's wall-clock fields formatter, or null for a zone Intl lacks. */
const zoneFormatter = (zone: string): Intl.DateTimeFormat | null => {
	if (!formatters.has(zone)) {
		try {
			formatters.set(
				zone,
				new Intl.DateTimeFormat("en-US", {
					timeZone: zone,
					hourCycle: "h23",
					year: "numeric",
					month: "numeric",
					day: "numeric",
					hour: "numeric",
					minute: "numeric",
					second: "numeric",
				}),
			);
		} catch {
			formatters.set(zone, null);
		}
	}
	return formatters.get(zone) ?? null;
};

/**
 * The zone's offset east of UTC, in hours (fractional zones keep their
 * minutes), at the instant `ms`; undefined for a zone the browser does not
 * know.
 */
export function classicyZoneOffsetHours(
	zone: string,
	ms: number,
): number | undefined {
	const dtf = zoneFormatter(zone);
	if (!dtf || !Number.isFinite(ms)) return undefined;
	const at = Math.floor(ms / 1000) * 1000;
	const parts: Record<string, number> = {};
	for (const p of dtf.formatToParts(new Date(at))) {
		if (p.type !== "literal") parts[p.type] = Number(p.value);
	}
	const wall = Date.UTC(
		parts.year,
		parts.month - 1,
		parts.day,
		parts.hour % 24,
		parts.minute,
		parts.second,
	);
	return Math.round((wall - at) / 60_000) / 60;
}

/**
 * The zone's standard offset and its daylight-saving shift in the year of
 * `ms`: the smaller and the difference of its January and July offsets
 * (a zone without daylight-saving time shifts by 0).
 */
export function classicyZoneStandard(
	zone: string,
	ms: number,
): { standard: number; shift: number } | undefined {
	const year = new Date(ms).getUTCFullYear();
	const jan = classicyZoneOffsetHours(zone, Date.UTC(year, 0, 1));
	const jul = classicyZoneOffsetHours(zone, Date.UTC(year, 6, 1));
	if (jan === undefined || jul === undefined) return undefined;
	return { standard: Math.min(jan, jul), shift: Math.abs(jul - jan) };
}

/**
 * The clock's zone, in hours east of UTC, for `city` at the instant `ms`:
 * with automatic daylight-saving time, the city's zone's own offset then,
 * and whether that is daylight-saving time; without, its standard offset,
 * plus its shift (an hour for a zone with none) when `inEffect`.
 */
export function classicyCityClockOffset(
	city: ClassicyTimeZoneCity,
	ms: number,
	automatic: boolean,
	inEffect: boolean,
): { offset: number; inEffect: boolean } | undefined {
	const std = classicyZoneStandard(city.zone, ms);
	if (!std) return undefined;
	if (automatic) {
		const now = classicyZoneOffsetHours(city.zone, ms);
		if (now === undefined) return undefined;
		return { offset: now, inEffect: now > std.standard };
	}
	return {
		offset: std.standard + (inEffect ? std.shift || 1 : 0),
		inEffect,
	};
}

/**
 * The instant at which a clock in `city` reads the wall time `wallMs` (its
 * fields in a Date's UTC fields): with automatic daylight-saving time, the
 * offset in effect at that wall time, so a date set across the change keeps
 * the time typed (Mac OS keeps local time and moves the zone's delta). A
 * wall time the change skips or repeats takes the offset in effect just
 * before it.
 */
export function classicyCityInstantForWall(
	city: ClassicyTimeZoneCity,
	wallMs: number,
	automatic: boolean,
	inEffect: boolean,
): number | undefined {
	const first = classicyCityClockOffset(city, wallMs, automatic, inEffect);
	if (!first) return undefined;
	let instant = wallMs - first.offset * 3_600_000;
	const second = classicyCityClockOffset(city, instant, automatic, inEffect);
	if (second && second.offset !== first.offset) {
		const retry = wallMs - second.offset * 3_600_000;
		const third = classicyCityClockOffset(city, retry, automatic, inEffect);
		if (third && third.offset === second.offset) instant = retry;
	}
	return instant;
}
