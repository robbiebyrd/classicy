import { useEffect, useRef, useState } from "react";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	classicyClockAnchorRealMs,
	noteClassicyClockTick,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockTick.internal";
import {
	classicyClockOffsetHours,
	computeAnchoredTime,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils";
import { readClassicyStoreRunningClock } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyRunningClock.internal";

/**
 * The tick both of Classicy's clocks run (plan 0020-w98 §2, "The clock"):
 * the menu bar's (`ClassicyDesktopMenuWidgetTime`) and the taskbar's
 * (`ClassicyTaskbarClock.internal.tsx`). Internal: not exported from the
 * package.
 */

/**
 * How often the clock's value changes: every second (the menu bar's clock,
 * which may show seconds), or only when the minute does (the taskbar's,
 * which never does).
 */
export type ClassicyClockResolution = "second" | "minute";

/** The store's UTC instant shifted by its offset (`classicyClockOffsetHours`), in ms. */
const virtualMsOf = (dateTime: string, timeZoneOffset: string): number =>
	new Date(dateTime).getTime() +
	classicyClockOffsetHours(timeZoneOffset) * 60 * 60 * 1000;

/**
 * The virtual clock's present moment, as a `Date` whose UTC fields read the
 * local time (the store's `DateAndTime.dateTime` shifted by its
 * `timeZoneOffset`), so a reader formats it with `getUTCHours()` and the
 * rest whatever the browser's own zone.
 *
 * - **Anchored.** It runs on two wall-clock anchors (the virtual moment
 *   when the store last set the time, and `Date.now()` then), polled every
 *   250 ms, so it never drifts however late the interval fires
 *   (`computeAnchoredTime`).
 * - **The store's time.** A new `dateTime` or `timeZoneOffset` resets both
 *   anchors and shows the new time at once, even while paused.
 * - **Paused** (`DateAndTime.paused`), it stands at the moment it paused,
 *   and goes on from there when it resumes.
 * - **The minute.** When the minute turns it writes the store
 *   (`ClassicyManagerDateTimeSet`, the UTC instant), once a minute and never
 *   more often, so everything reading `dateTime` follows the clock (a
 *   tick, `noteClassicyClockTick`, not an edit: state adapters send
 *   nothing for it). Every
 *   mounted clock does, so the store keeps time while any clock is mounted,
 *   hidden ones included (a clock hidden by `DateAndTime.show` keeps its
 *   hook running).
 * - **The bound.** It stops at `DateAndTime.maxDateTime`, as the store
 *   and useClassicyDateTime hold it there (`boundaryLocked`): reaching it,
 *   it stores the bound (a tick too), never a second past it; a set time
 *   below it lets it run.
 * - **Its value** changes each second at the `"second"` resolution (the
 *   default), only on a new minute (and on a store change) at `"minute"`.
 */
export function useClassicyClockTime({
	resolution = "second",
}: {
	resolution?: ClassicyClockResolution;
} = {}): Date {
	const dateTime = useAppManager((s) => s.System.Manager.DateAndTime.dateTime);
	const timeZoneOffset = useAppManager(
		(s) => s.System.Manager.DateAndTime.timeZoneOffset,
	);
	const paused = useAppManager((s) => s.System.Manager.DateAndTime.paused);
	const boundaryLocked = useAppManager(
		(s) => s.System.Manager.DateAndTime.boundaryLocked,
	);
	const maxDateTime = useAppManager(
		(s) => s.System.Manager.DateAndTime.maxDateTime ?? null,
	);
	const dispatch = useAppManagerDispatch();

	// The first paint is the store's running clock when it holds this state
	// (the mount effect anchors there too), so a clock mounting after a
	// Pause and Resume or after the load shows the time now from its first
	// frame, never the stored `dateTime` for one (final review 5).
	const [mountAnchor] = useState(() => {
		const runningMs = readClassicyStoreRunningClock({
			dateTime,
			paused,
			boundaryLocked,
		});
		return {
			virtualMs:
				runningMs === undefined
					? virtualMsOf(dateTime, timeZoneOffset)
					: runningMs +
						classicyClockOffsetHours(timeZoneOffset) * 60 * 60 * 1000,
			realMs: Date.now(),
		};
	});
	const [localDate, setLocalDate] = useState(
		() => new Date(mountAnchor.virtualMs),
	);

	// Wall-clock anchors: virtualAnchorMsRef holds the local (tz-shifted)
	// epoch-ms when the anchor was last set; realAnchorMsRef holds Date.now()
	// at that moment.
	const virtualAnchorMsRef = useRef(mountAnchor.virtualMs);
	const realAnchorMsRef = useRef(mountAnchor.realMs);

	const timeZoneOffsetRef = useRef(timeZoneOffset);
	const prevMinutesRef = useRef(localDate.getUTCMinutes());
	const prevSecondsRef = useRef(localDate.getUTCSeconds());
	const pausedRef = useRef(paused);
	const boundaryLockedRef = useRef(boundaryLocked);
	const maxDateTimeRef = useRef(maxDateTime);
	const resolutionRef = useRef(resolution);
	resolutionRef.current = resolution;
	// The state rendered, for the store's running clock (`holds`): read at
	// render, so a change of `dateTime` and `boundaryLocked` in one write
	// (reaching the bound) reads both.
	const clockStateRef = useRef({ dateTime, paused, boundaryLocked });
	clockStateRef.current = { dateTime, paused, boundaryLocked };

	// When the store changes (a new time or zone), reset both anchors and the
	// second and minute refs, so the next tick updates from the new baseline,
	// and show the new time at once: this must not wait for the tick, which
	// does nothing while paused.
	useEffect(() => {
		// The store's running clock, read now: it has counted every pause and
		// resume since this `dateTime` was written, which a clock mounting
		// after them never saw. Without it (a store a test replaced), a tick
		// (or the load's read of a saved offset) is the clock read at the real
		// time it was noted: anchoring there, not at this later moment, loses
		// nothing at each minute or at the load.
		const runningMs = readClassicyStoreRunningClock(clockStateRef.current);
		const newVirtualMs =
			runningMs === undefined
				? virtualMsOf(dateTime, timeZoneOffset)
				: runningMs + classicyClockOffsetHours(timeZoneOffset) * 60 * 60 * 1000;
		virtualAnchorMsRef.current = newVirtualMs;
		realAnchorMsRef.current =
			runningMs === undefined
				? (classicyClockAnchorRealMs(Date.parse(dateTime)) ?? Date.now())
				: Date.now();
		const d = new Date(newVirtualMs);
		prevSecondsRef.current = d.getUTCSeconds();
		prevMinutesRef.current = d.getUTCMinutes();
		setLocalDate(d);
	}, [dateTime, timeZoneOffset]);

	useEffect(() => {
		timeZoneOffsetRef.current = timeZoneOffset;
	}, [timeZoneOffset]);

	useEffect(() => {
		pausedRef.current = paused;
	}, [paused]);

	useEffect(() => {
		boundaryLockedRef.current = boundaryLocked;
		maxDateTimeRef.current = maxDateTime;
	}, [boundaryLocked, maxDateTime]);

	// Pause: snapshot both anchors at the current virtual moment, so the
	// formula yields that frozen time on later ticks. Resume: reset only
	// realAnchorMs, so the clock goes on from the paused instant.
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

	// Poll every 250 ms; evaluate the anchor formula and move on only when the
	// second changes. Writes the store on minute boundaries.
	useEffect(() => {
		const intervalId = setInterval(() => {
			if (pausedRef.current || boundaryLockedRef.current) return;
			const local = computeAnchoredTime(
				virtualAnchorMsRef.current,
				realAnchorMsRef.current,
			);
			// Reaching the bound: store it (the reducer locks the clock there,
			// and the store's change shows it), never a second past it.
			const maxMs =
				maxDateTimeRef.current === null
					? Number.NaN
					: Date.parse(maxDateTimeRef.current);
			if (
				local.getTime() -
					classicyClockOffsetHours(timeZoneOffsetRef.current) * 3_600_000 >=
				maxMs
			) {
				// The clock running into it: a tick, as the minute's write is.
				noteClassicyClockTick(new Date(maxMs));
				dispatch({
					type: "ClassicyManagerDateTimeSet",
					dateTime: new Date(maxMs),
				});
				return;
			}

			const newSeconds = local.getUTCSeconds();
			if (newSeconds === prevSecondsRef.current) return;
			prevSecondsRef.current = newSeconds;

			const date = new Date(
				local.getTime() -
					classicyClockOffsetHours(timeZoneOffsetRef.current) * 60 * 60 * 1000,
			);
			const newMinutes = local.getUTCMinutes();
			const minuteTurned = newMinutes !== prevMinutesRef.current;

			if (resolutionRef.current === "second" || minuteTurned)
				setLocalDate(local);

			if (minuteTurned) {
				prevMinutesRef.current = newMinutes;
				// A tick, not an edit: state adapters send nothing for it.
				noteClassicyClockTick(date);
				dispatch({ type: "ClassicyManagerDateTimeSet", dateTime: date });
			}
		}, 250);

		return () => clearInterval(intervalId);
	}, [dispatch]);

	return localDate;
}
