import {
	CLASSICY_DEFAULT_CLOCK_PERSISTENCE,
	type ClassicyClockPersistence,
	isClassicyClockPersistence,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistence";
import type {
	ClassicyRunningClock,
	ClassicyRunningClockState,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyRunningClock.internal";

/**
 * The clock persistence in effect: the mounted `ClassicyAppManagerProvider`'s
 * `clockPersistence`, else `"offset"`. Store-free, for
 * `sanitizeStateForPersistence`, which reads no context.
 *
 * Each provider publishes its choice under a token of its own when it
 * commits (before any child acts) and withdraws it when it unmounts, as the
 * file system's storage key is published: with two providers on one page
 * (Storybook, tests) the one that published first and is still mounted
 * wins, and with none mounted the default is in effect. A value that is not
 * one of the two is the default.
 */
const published = new Map<symbol, ClassicyClockPersistence | undefined>();

/** Publish (or update) one provider's choice; `token` identifies it. */
export const publishClassicyClockPersistence = (
	token: symbol,
	mode: ClassicyClockPersistence | undefined,
): void => {
	published.set(token, isClassicyClockPersistence(mode) ? mode : undefined);
};

/** Withdraw a provider's choice (it unmounted). */
export const withdrawClassicyClockPersistence = (token: symbol): void => {
	published.delete(token);
};

/** The clock persistence in effect. */
export const classicyClockPersistence = (): ClassicyClockPersistence => {
	for (const mode of published.values())
		return mode ?? CLASSICY_DEFAULT_CLOCK_PERSISTENCE;
	return CLASSICY_DEFAULT_CLOCK_PERSISTENCE;
};

/** The clock's fields as saved: one of the two, never both. */
export type ClassicyPersistedClock =
	| { dateTime: string; clockOffsetMs?: undefined }
	| { dateTime?: undefined; clockOffsetMs: number };

/**
 * The clock of `dt` as `mode` saves it (`sanitizeStateForPersistence`).
 * `"absolute"` saves `dateTime` as the store holds it. `"offset"` saves a
 * running clock's lead over the host's (`clock.offsetMs`, which a tick never
 * changes; for a state `clock` does not hold, `dateTime` less the host's
 * time now) and a stopped clock's moment (`clock.nowMs`, the moment it
 * paused at, which the store's `dateTime`, last written at a minute, may
 * trail). A save holds one of the two, so it reads the same whatever the
 * mode that loads it.
 */
export const classicyPersistedClock = (
	dt: ClassicyRunningClockState,
	mode: ClassicyClockPersistence,
	clock?: ClassicyRunningClock,
	now: number = Date.now(),
): ClassicyPersistedClock => {
	if (mode !== "offset") return { dateTime: dt.dateTime };
	const holds = clock?.holds(dt) === true;
	if (dt.paused === true || dt.boundaryLocked === true) {
		const ms = holds ? clock?.nowMs() : undefined;
		return {
			dateTime:
				ms !== undefined && Number.isFinite(ms)
					? new Date(ms).toISOString()
					: dt.dateTime,
		};
	}
	const offset = holds ? clock?.offsetMs(dt) : Date.parse(dt.dateTime) - now;
	if (offset === undefined || !Number.isFinite(offset))
		return { dateTime: dt.dateTime };
	return { clockOffsetMs: Math.round(offset) };
};
