import { useCallback, useEffect, useRef, useState } from "react";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";

import { classicyClockAnchorRealMs } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockTick.internal";
import { readClassicyStoreRunningClock } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyRunningClock.internal";

export { classicyDateTimeManagerEventHandler } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeEventHandler";

/**
 * Classicy's clock zone, in hours east of UTC, fractional zones included
 * (5.5 in India, 5.75 in Nepal, -3.5 in Newfoundland: what a Sync stores),
 * from the store's `DateAndTime.timeZoneOffset`. Every reader of the clock
 * goes through it (the menu bar's clock, Date & Time, `useClassicyDateTime`,
 * the Finder's and Find File's dates), so a time shown anywhere reads as
 * the clock does. 0 for a value that is not a number.
 */
export function classicyClockOffsetHours(timeZoneOffset: unknown): number {
	const hours = Number.parseFloat(String(timeZoneOffset));
	return Number.isFinite(hours) ? hours : 0;
}

/**
 * The day Classicy's clock reads (`YYYY-MM-DD`) at `dateTime` (the store's
 * UTC ISO string) in the zone `offsetHours` east of UTC: a value that only
 * changes at the clock's midnight, for a selector. "1970-01-01" for a
 * `dateTime` that is not a date.
 */
export function classicyClockDay(
	dateTime: string,
	offsetHours: number,
): string {
	const shifted = toLocalDate(dateTime, offsetHours);
	if (Number.isNaN(shifted.getTime())) return "1970-01-01";
	return shifted.toISOString().slice(0, 10);
}

/** Returns a new Date shifted by tzOffsetHours hours from the UTC ISO string. */
export function toLocalDate(isoString: string, tzOffsetHours: number): Date {
	return new Date(
		new Date(isoString).getTime() + tzOffsetHours * 60 * 60 * 1000,
	);
}

/** Returns "HH:MM:SS" for the given UTC ISO string adjusted by tzOffsetHours. */
export function toLocalHMS(isoString: string, tzOffsetHours: number): string {
	const d = toLocalDate(isoString, tzOffsetHours);
	const h = String(d.getUTCHours()).padStart(2, "0");
	const m = String(d.getUTCMinutes()).padStart(2, "0");
	const s = String(d.getUTCSeconds()).padStart(2, "0");
	return `${h}:${m}:${s}`;
}

/**
 * Computes the current virtual time from two wall-clock anchors.
 *
 * virtualAnchorMs: the virtual epoch-ms when the anchor was last set.
 * realAnchorMs: Date.now() at that exact same moment.
 *
 * Drift-free: however late the caller invokes this, the elapsed real time
 * is always reflected exactly, with no accumulation error.
 */
export function computeAnchoredTime(
	virtualAnchorMs: number,
	realAnchorMs: number,
): Date {
	return new Date(virtualAnchorMs + (Date.now() - realAnchorMs));
}

export interface ClassicyDateTimeValue {
	/** UTC ISO string from the store (updates on minute boundaries when tick is active). */
	dateTime: string;
	/** The clock's zone, hours east of UTC (`classicyClockOffsetHours`). */
	tzOffset: number;
	/**
	 * TZ-adjusted Date. When tick is true, advances every second; otherwise
	 * reflects the store value directly.
	 */
	localDate: Date;
	/** "HH:MM:SS" derived from localDate. */
	localHMS: string;
	/** Whether the clock is currently paused. */
	paused: boolean;
	/** Whether the clock is locked at a boundary (min or max). */
	boundaryLocked: boolean;
	setDateTime: (date: Date) => void;
	setTzOffset: (offset: string) => void;
	pause: () => void;
	resume: () => void;
}

/**
 * Read the virtual clock from the Classicy store.
 *
 * With `tick: true` the returned `localDate` and `localHMS` advance using
 * wall-clock anchoring — drift-free regardless of interval jitter or tab
 * backgrounding. The store is only updated on minute boundaries to avoid
 * excess writes.
 */
export function useClassicyDateTime(options?: {
	tick?: boolean;
}): ClassicyDateTimeValue {
	const tick = options?.tick ?? false;
	const dateAndTime = useAppManager((s) => s.System.Manager.DateAndTime);
	const dispatch = useAppManagerDispatch();

	const tzOffset = classicyClockOffsetHours(dateAndTime.timeZoneOffset);
	const paused = dateAndTime.paused;

	// The first paint, ticking, is the store's running clock when it holds
	// this state (the mount effect anchors there too), so a reader mounting
	// after a Pause and Resume or after the load shows the time now from its
	// first frame, never the stored `dateTime` for one (final review 5).
	const [mountAnchor] = useState(() => {
		const runningMs = tick
			? readClassicyStoreRunningClock({
					dateTime: dateAndTime.dateTime,
					paused: dateAndTime.paused,
					boundaryLocked: dateAndTime.boundaryLocked,
				})
			: undefined;
		return {
			virtualMs:
				runningMs === undefined
					? toLocalDate(dateAndTime.dateTime, tzOffset).getTime()
					: runningMs + tzOffset * 3_600_000,
			realMs: Date.now(),
		};
	});
	const [localDate, setLocalDate] = useState<Date>(
		() => new Date(mountAnchor.virtualMs),
	);

	// Wall-clock anchors: virtualAnchorMsRef holds the virtual epoch-ms when the
	// anchor was last set; realAnchorMsRef holds Date.now() at that moment.
	// computeAnchoredTime() produces drift-free virtual time from these two refs.
	const virtualAnchorMsRef = useRef<number>(mountAnchor.virtualMs);
	const realAnchorMsRef = useRef<number>(mountAnchor.realMs);

	const tzOffsetRef = useRef(tzOffset);
	tzOffsetRef.current = tzOffset;
	const tickRef = useRef(tick);
	tickRef.current = tick;
	const pausedRef = useRef(paused);
	pausedRef.current = paused;

	const boundaryLocked = dateAndTime.boundaryLocked;
	const minDateTime = dateAndTime.minDateTime ?? null;
	const maxDateTime = dateAndTime.maxDateTime ?? null;

	const boundaryLockedRef = useRef(boundaryLocked);
	boundaryLockedRef.current = boundaryLocked;
	const minDateTimeRef = useRef(minDateTime);
	minDateTimeRef.current = minDateTime;
	const maxDateTimeRef = useRef(maxDateTime);
	maxDateTimeRef.current = maxDateTime;

	// When the store's dateTime changes (user sets a new time, or minute dispatch
	// from the MenuBar widget), reset both anchors to the new virtual moment.
	useEffect(() => {
		// The store's running clock, read now: it has counted every pause and
		// resume since this `dateTime` was written, which a reader mounting
		// after them never saw. Without it (a store a test replaced), a tick
		// (or the load's read of a saved offset) is the clock read at the real
		// time it was noted: anchoring there, not at this later moment, loses
		// nothing at each minute or at the load.
		const runningMs = readClassicyStoreRunningClock({
			dateTime: dateAndTime.dateTime,
			paused: pausedRef.current,
			boundaryLocked: boundaryLockedRef.current,
		});
		const newVirtualMs =
			runningMs === undefined
				? toLocalDate(dateAndTime.dateTime, tzOffset).getTime()
				: runningMs + tzOffset * 3_600_000;
		virtualAnchorMsRef.current = newVirtualMs;
		realAnchorMsRef.current =
			runningMs === undefined
				? (classicyClockAnchorRealMs(Date.parse(dateAndTime.dateTime)) ??
					Date.now())
				: Date.now();
		// Without `tick` it reads the stored time, as it always did.
		setLocalDate(
			tickRef.current
				? new Date(newVirtualMs)
				: toLocalDate(dateAndTime.dateTime, tzOffset),
		);
	}, [dateAndTime.dateTime, tzOffset]);

	// Pause: snapshot both anchors at the current virtual moment so the formula
	// yields that frozen time on all subsequent ticks.
	// Resume: keep virtualAnchorMs at the frozen moment, reset realAnchorMs to
	// now so elapsed real time counts from the exact resume instant.
	// Only on a change: at mount the anchors are the store's running clock
	// (or the store's time, read where it was read: a tick, or the load's
	// read of a saved offset).
	const anchoredPausedRef = useRef(paused);
	useEffect(() => {
		if (anchoredPausedRef.current === paused) return;
		anchoredPausedRef.current = paused;
		if (paused) {
			const frozenMs =
				virtualAnchorMsRef.current + (Date.now() - realAnchorMsRef.current);
			virtualAnchorMsRef.current = frozenMs;
			realAnchorMsRef.current = Date.now();
		} else {
			realAnchorMsRef.current = Date.now();
		}
	}, [paused]);

	// Poll every 250ms and evaluate the anchor formula. Only updates React state
	// when the displayed second actually changes, so render frequency stays ≤1 Hz
	// even though the interval fires 4× per second.
	// Also checks min/max bounds on each tick and dispatches a correction if the
	// virtual clock crosses a boundary; skips advancing when boundaryLocked is true.
	useEffect(() => {
		if (!tick) return;
		const id = setInterval(() => {
			if (pausedRef.current || boundaryLockedRef.current) return;

			const virtualNow = computeAnchoredTime(
				virtualAnchorMsRef.current,
				realAnchorMsRef.current,
			);
			const virtualNowMs = virtualNow.getTime();
			const utcNowMs = virtualNowMs - tzOffsetRef.current * 3600000;

			const minMs =
				minDateTimeRef.current !== null
					? new Date(minDateTimeRef.current).getTime()
					: null;
			const maxMs =
				maxDateTimeRef.current !== null
					? new Date(maxDateTimeRef.current).getTime()
					: null;

			if (minMs !== null && utcNowMs < minMs) {
				dispatch({
					type: "ClassicyManagerDateTimeSet",
					dateTime: new Date(minMs),
				});
				return;
			}

			if (maxMs !== null && utcNowMs >= maxMs) {
				dispatch({
					type: "ClassicyManagerDateTimeSet",
					dateTime: new Date(maxMs),
				});
				return;
			}

			setLocalDate((prev) => {
				if (
					Math.floor(prev.getTime() / 1000) === Math.floor(virtualNowMs / 1000)
				) {
					return prev;
				}
				return virtualNow;
			});
		}, 250);
		return () => clearInterval(id);
	}, [tick, dispatch]);

	const setDateTime = useCallback(
		(date: Date) => {
			dispatch({ type: "ClassicyManagerDateTimeSet", dateTime: date });
		},
		[dispatch],
	);

	const setTzOffset = useCallback(
		(offset: string) => {
			dispatch({ type: "ClassicyManagerDateTimeTZSet", tzOffset: offset });
		},
		[dispatch],
	);

	const pause = useCallback(
		() => dispatch({ type: "ClassicyManagerDateTimePause" }),
		[dispatch],
	);

	const resume = useCallback(
		() => dispatch({ type: "ClassicyManagerDateTimeResume" }),
		[dispatch],
	);

	const localHMS = toLocalHMS(localDate.toISOString(), 0);

	return {
		dateTime: dateAndTime.dateTime,
		tzOffset,
		localDate,
		localHMS,
		paused,
		boundaryLocked,
		setDateTime,
		setTzOffset,
		pause,
		resume,
	};
}
