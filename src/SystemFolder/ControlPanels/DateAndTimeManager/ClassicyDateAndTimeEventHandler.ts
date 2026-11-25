import {
	hasDateTime,
	hasMilitaryTime,
	hasTzOffset,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates";
import type {
	ActionMessage,
	ClassicyNetworkTime,
	ClassicyStore,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	classicyDateFormatOf,
	classicyTimeFormatOf,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateTimeFormats";
import {
	classicyCityClockOffset,
	classicyCityInstantForWall,
	findClassicyTimeZoneCity,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyTimeZones";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";

/**
 * With a city chosen, the clock's zone is the city's at the clock's instant
 * (Mac OS 8.5): automatic daylight-saving time follows its rules (and
 * notes whether it is in effect), manual adds the shift while "in effect"
 * is checked. Run after every change of the time, the city or the
 * daylight-saving settings; a clock with no city keeps its zone.
 */
function refreshClockZone(ds: ClassicyStore): void {
	const dt = ds.System.Manager.DateAndTime;
	const city = findClassicyTimeZoneCity(dt.timeZoneCity);
	if (!city) return;
	const zone = classicyCityClockOffset(
		city,
		Date.parse(dt.dateTime),
		dt.autoDaylightSaving !== false,
		dt.daylightSavingInEffect === true,
	);
	if (!zone) return;
	dt.timeZoneOffset = String(zone.offset);
	dt.daylightSavingInEffect = zone.inEffect;
}

/**
 * Whether the browser's zone keeps daylight-saving time at `at`: its offset
 * then is east of the smaller of its January and July offsets that year.
 */
function classicyBrowserInDaylightSaving(at: Date): boolean {
	const year = at.getFullYear();
	const jan = -new Date(year, 0, 1).getTimezoneOffset();
	const jul = -new Date(year, 6, 1).getTimezoneOffset();
	return -at.getTimezoneOffset() > Math.min(jan, jul);
}

const NETWORK_UPDATES = ["automatic", "every", "manual"] as const;

/** For a state saved before the network time settings existed. */
const CLASSICY_DEFAULT_NETWORK_TIME_FALLBACK: ClassicyNetworkTime = {
	enabled: false,
	server: "time.apple.com",
	update: "automatic",
	everyHours: 24,
	lastSync: null,
};

/**
 * Clamp `date` into the configured [minDateTime, maxDateTime] window, store it
 * as a UTC ISO string, and update boundaryLocked.
 *
 * Shared by ClassicyManagerDateTimeSet and ClassicyManagerDateTimeSync so both
 * honor host-configured bounds identically.
 *
 * The bounds are compared as instants (`Date.parse`), never as text: a bound
 * written without milliseconds ("…T12:00:00Z") or with an offset
 * ("…T17:00:00+05:00") sorts apart from `toISOString()`'s form of the same
 * moment, so a text comparison never locked the clock there (finding 18,
 * C3). The clock stores the bound's instant in `toISOString()`'s form, as it
 * stores every time. A bound that is not a date bounds nothing.
 */
function applyDateTimeWithBounds(ds: ClassicyStore, date: Date): void {
	const { minDateTime, maxDateTime } = ds.System.Manager.DateAndTime;
	const ms = date.getTime();
	const maxMs = maxDateTime === null ? Number.NaN : Date.parse(maxDateTime);
	const minMs = minDateTime === null ? Number.NaN : Date.parse(minDateTime);

	if (ms >= maxMs) {
		ds.System.Manager.DateAndTime.dateTime = new Date(maxMs).toISOString();
		ds.System.Manager.DateAndTime.boundaryLocked = true;
	} else if (ms < minMs) {
		ds.System.Manager.DateAndTime.dateTime = new Date(minMs).toISOString();
		ds.System.Manager.DateAndTime.boundaryLocked = false;
	} else {
		ds.System.Manager.DateAndTime.dateTime = date.toISOString();
		ds.System.Manager.DateAndTime.boundaryLocked = false;
	}
}

export const classicyDateTimeManagerEventHandler = (
	ds: ClassicyStore,
	action: ActionMessage,
) => {
	switch (action.type) {
		case "ClassicyManagerDateTimeSet": {
			if (!hasDateTime(action)) {
				classicyLog(
					"error",
					"classicyDateTimeManagerEventHandler",
					"Expected a Date for dateTime",
					{ received: action.dateTime, receivedType: typeof action.dateTime },
				);
				break;
			}
			applyDateTimeWithBounds(ds, action.dateTime);
			refreshClockZone(ds);
			break;
		}
		case "ClassicyManagerDateTimeTZSet": {
			if (!hasTzOffset(action)) {
				classicyLog(
					"error",
					"classicyDateTimeManagerEventHandler",
					"Invalid tzOffset:",
					action.tzOffset,
				);
				break;
			}
			const offset = Number(action.tzOffset);
			if (!Number.isFinite(offset) || offset < -12 || offset > 14) {
				classicyLog(
					"error",
					"classicyDateTimeManagerEventHandler",
					"Invalid tzOffset:",
					action.tzOffset,
				);
				break;
			}
			ds.System.Manager.DateAndTime.timeZoneOffset = String(offset);
			// A zone given by its offset is no city's.
			ds.System.Manager.DateAndTime.timeZoneCity = null;
			break;
		}
		case "ClassicyManagerDateTimeSync": {
			const dt = ds.System.Manager.DateAndTime;
			const now = new Date();
			const nowMs = Math.floor(now.getTime() / 1000) * 1000;
			// With a city chosen, a Sync (Date & Time's Set Time Now) sets the
			// time only, as Mac OS 8.5's network time does: the city's zone
			// stays, its daylight-saving time read at the new time. On a
			// syncTimeOnly host the calendar date shown (read in the city's
			// zone) stays too, and only the time of day is set (round 3's
			// findings 5 and 8): the city is never forgotten.
			const city = findClassicyTimeZoneCity(dt.timeZoneCity);
			if (city) {
				let target = nowMs;
				if (dt.syncTimeOnly) {
					const automatic = dt.autoDaylightSaving !== false;
					const inEffect = dt.daylightSavingInEffect === true;
					const oldTz = Number(dt.timeZoneOffset) || 0;
					const shown = new Date(Date.parse(dt.dateTime) + oldTz * 3_600_000);
					const nowTz =
						classicyCityClockOffset(city, nowMs, automatic, inEffect)?.offset ??
						oldTz;
					const nowWall = new Date(nowMs + nowTz * 3_600_000);
					const wall = Date.UTC(
						shown.getUTCFullYear(),
						shown.getUTCMonth(),
						shown.getUTCDate(),
						nowWall.getUTCHours(),
						nowWall.getUTCMinutes(),
						nowWall.getUTCSeconds(),
					);
					target =
						classicyCityInstantForWall(city, wall, automatic, inEffect) ??
						wall - oldTz * 3_600_000;
				}
				applyDateTimeWithBounds(ds, new Date(target));
				refreshClockZone(ds);
				dt.networkTime = {
					...(dt.networkTime ?? CLASSICY_DEFAULT_NETWORK_TIME_FALLBACK),
					lastSync: now.toISOString(),
				};
				break;
			}
			// Sync always adopts the host machine's offset, so the synced hour
			// reads as real local time regardless of what was selected before.
			// Fractional zones (e.g. India, +5.5) are stored faithfully, and
			// the timezone pop-up lists each one a Sync stores.
			const newTz = -now.getTimezoneOffset() / 60;
			// Shift into the machine's local frame so UTC getters yield wall-clock
			// fields. The `- newTz` below converts the recomposed local time back to
			// UTC; on the full-sync path it cancels, on the time-only path it does not.
			const nowLocal = new Date(now.getTime() + newTz * 3600000);

			// In time-only mode the calendar date the user currently SEES is
			// preserved. That date is rendered in the OLD offset, so shift by it
			// — not by newTz — before reading the Y/M/D fields.
			const oldTz = Number(dt.timeZoneOffset) || 0;
			const dateSource = dt.syncTimeOnly
				? new Date(new Date(dt.dateTime).getTime() + oldTz * 3600000)
				: nowLocal;

			const localMs = Date.UTC(
				dateSource.getUTCFullYear(),
				dateSource.getUTCMonth(),
				dateSource.getUTCDate(),
				nowLocal.getUTCHours(),
				nowLocal.getUTCMinutes(),
				nowLocal.getUTCSeconds(),
				0,
			);

			dt.timeZoneOffset = String(newTz);
			applyDateTimeWithBounds(ds, new Date(localMs - newTz * 3600000));
			// The browser's zone is no city's chosen in Set Time Zone, and
			// "Daylight-Saving Time is in effect" now says whether the offset
			// adopted is the browser's daylight-saving time, so unchecking it
			// later shifts from the offset it describes (round 3's finding 4).
			dt.timeZoneCity = null;
			dt.daylightSavingInEffect = classicyBrowserInDaylightSaving(now);
			dt.networkTime = {
				...(dt.networkTime ?? CLASSICY_DEFAULT_NETWORK_TIME_FALLBACK),
				lastSync: now.toISOString(),
			};
			break;
		}
		case "ClassicyManagerDateTimeSetCity": {
			// Set Time Zone's OK: the city, and its zone at once.
			const city = findClassicyTimeZoneCity(
				typeof action.city === "string" ? action.city : undefined,
			);
			if (!city) {
				classicyLog(
					"warn",
					"classicyDateTimeManagerEventHandler",
					"Unknown time zone city:",
					action.city,
				);
				break;
			}
			ds.System.Manager.DateAndTime.timeZoneCity = `${city.city}, ${city.country}`;
			refreshClockZone(ds);
			break;
		}
		case "ClassicyManagerDateTimeSetDaylightSaving": {
			// The Time Zone box's two checkboxes. Turned off, automatic
			// daylight-saving time leaves "in effect" as it was read.
			const dt = ds.System.Manager.DateAndTime;
			if (typeof action.automatic === "boolean")
				dt.autoDaylightSaving = action.automatic;
			if (
				typeof action.inEffect === "boolean" &&
				dt.autoDaylightSaving === false
			) {
				const was = dt.daylightSavingInEffect === true;
				dt.daylightSavingInEffect = action.inEffect;
				// A clock with no city moves its own zone an hour.
				if (
					!findClassicyTimeZoneCity(dt.timeZoneCity) &&
					was !== action.inEffect
				) {
					const offset = Number.parseFloat(dt.timeZoneOffset);
					if (Number.isFinite(offset))
						dt.timeZoneOffset = String(offset + (action.inEffect ? 1 : -1));
				}
			}
			refreshClockZone(ds);
			break;
		}
		case "ClassicyManagerDateTimeSetNetworkTime": {
			// Use a Network Time Server and its Server Options.
			const dt = ds.System.Manager.DateAndTime;
			const next: ClassicyNetworkTime = {
				...(dt.networkTime ?? CLASSICY_DEFAULT_NETWORK_TIME_FALLBACK),
			};
			if (typeof action.enabled === "boolean") next.enabled = action.enabled;
			if (typeof action.server === "string" && action.server.length > 0)
				next.server = action.server;
			if (
				typeof action.update === "string" &&
				(NETWORK_UPDATES as readonly string[]).includes(action.update)
			)
				next.update = action.update as ClassicyNetworkTime["update"];
			if (
				typeof action.everyHours === "number" &&
				Number.isInteger(action.everyHours) &&
				action.everyHours >= 1 &&
				action.everyHours <= 999
			)
				next.everyHours = action.everyHours;
			dt.networkTime = next;
			break;
		}
		case "ClassicyManagerDateTimeSetDateFormat": {
			// Date Formats' OK: the fields given, each checked.
			const dt = ds.System.Manager.DateAndTime;
			if (typeof action.dateFormat !== "object" || action.dateFormat === null)
				break;
			const currentDate = classicyDateFormatOf(dt.dateFormat);
			dt.dateFormat = classicyDateFormatOf(
				{ ...currentDate, ...(action.dateFormat as Record<string, unknown>) },
				currentDate,
			);
			break;
		}
		case "ClassicyManagerDateTimeSetTimeFormat": {
			// Time Formats' OK: the fields given, each checked; the 24-hour
			// clock is `militaryTime`.
			const dt = ds.System.Manager.DateAndTime;
			if (typeof action.timeFormat === "object" && action.timeFormat !== null) {
				const currentTime = classicyTimeFormatOf(dt.timeFormat);
				dt.timeFormat = classicyTimeFormatOf(
					{ ...currentTime, ...(action.timeFormat as Record<string, unknown>) },
					currentTime,
				);
			}
			if (typeof action.militaryTime === "boolean")
				dt.militaryTime = action.militaryTime;
			break;
		}
		case "ClassicyManagerDateTimeSetClockOptions": {
			// Clock Options' OK: the menu bar's display format.
			const dt = ds.System.Manager.DateAndTime;
			for (const key of [
				"displaySeconds",
				"displayPeriod",
				"displayDay",
				"flashSeparators",
			] as const) {
				if (typeof action[key] === "boolean") dt[key] = action[key] as boolean;
			}
			break;
		}
		case "ClassicyManagerDateTimeShowClock": {
			// The panel's Menu Bar Clock On / Off.
			if (typeof action.show === "boolean")
				ds.System.Manager.DateAndTime.show = action.show;
			break;
		}
		case "ClassicyManagerDateTimeFormatSet": {
			if (!hasMilitaryTime(action)) {
				classicyLog(
					"error",
					"classicyDateTimeManagerEventHandler",
					"Expected a boolean for militaryTime",
					{
						received: action.militaryTime,
						receivedType: typeof action.militaryTime,
					},
				);
				break;
			}
			ds.System.Manager.DateAndTime.militaryTime = action.militaryTime;
			break;
		}
		case "ClassicyManagerDateTimePause": {
			ds.System.Manager.DateAndTime.paused = true;
			break;
		}
		case "ClassicyManagerDateTimeLock": {
			ds.System.Manager.DateAndTime.dateTimeLocked = true;
			break;
		}
		case "ClassicyManagerDateTimeUnlock": {
			ds.System.Manager.DateAndTime.dateTimeLocked = false;
			break;
		}
		case "ClassicyManagerDateTimeResume": {
			if (ds.System.Manager.DateAndTime.boundaryLocked) {
				break;
			}
			ds.System.Manager.DateAndTime.paused = false;
			break;
		}
	}
	return ds;
};
