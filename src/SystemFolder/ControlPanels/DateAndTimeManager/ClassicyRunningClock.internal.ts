import {
	classicyClockAnchorRealMs,
	isClassicyClockTick,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockTick.internal";

/**
 * Classicy's clock, running: the stored `DateAndTime.dateTime` plus the real
 * time elapsed since it was written, as the menu bar's clock runs it, frozen
 * where it stood while paused or held at a bound (`boundaryLocked`), and kept
 * within `[minDateTime, maxDateTime]`. The store notes each state it holds
 * (`note`), so a write's real time is known; `nowMs` then reads the running
 * clock to the millisecond, with or without the menu bar's clock mounted (a
 * host with file dialogs and no desktop). Store-free.
 *
 * A running clock's minute tick (`isClassicyClockTick`) is the clock read
 * from this same anchor, so it keeps the anchor: the clock's offset from the
 * host's (`offsetMs`) changes only when the time is set, paused or resumed,
 * never as it ticks (story 0237-k6w, the `"offset"` clock persistence).
 */
export type ClassicyRunningClockState = {
	dateTime: string;
	paused?: boolean;
	boundaryLocked?: boolean;
	minDateTime?: string | null;
	maxDateTime?: string | null;
};

export type ClassicyRunningClock = {
	/** The store holds `state` now. */
	note(state: ClassicyRunningClockState | undefined): void;
	/** The running clock, in epoch ms; undefined before a valid time is noted. */
	nowMs(): number | undefined;
	/**
	 * The running clock's lead over the host's (`Date.now()`), in ms, while
	 * it runs on the state last noted: `state` must be that state (the same
	 * `dateTime`, `paused` and `boundaryLocked`). Undefined while the clock
	 * is stopped (paused or held at a bound), before a valid time is noted,
	 * or for another state.
	 */
	offsetMs(state: ClassicyRunningClockState): number | undefined;
	/**
	 * True when `state` is the state last noted (the same `dateTime`,
	 * `paused` and `boundaryLocked`), so `nowMs` and `offsetMs` read it.
	 */
	holds(state: ClassicyRunningClockState): boolean;
};

export const createClassicyRunningClock = (
	// Read at each call, never captured: a test's or a host's `Date` may be
	// replaced after the store loads.
	realNow: () => number = () => Date.now(),
	isTick: (ms: number) => boolean = isClassicyClockTick,
	// The real time a new `dateTime` was read at, when known (the load's
	// read of a saved offset): the anchor's real time.
	anchorRealMs: (ms: number) => number | undefined = classicyClockAnchorRealMs,
): ClassicyRunningClock => {
	let seen: ClassicyRunningClockState | undefined;
	// The clock read `virtualMs` at the real time `realMs`.
	let virtualMs = Number.NaN;
	let realMs = 0;
	const isStopped = (state: ClassicyRunningClockState | undefined) =>
		state?.paused === true || state?.boundaryLocked === true;
	const stopped = () => isStopped(seen);
	const running = () =>
		stopped() ? virtualMs : virtualMs + (realNow() - realMs);
	const holds = (state: ClassicyRunningClockState) =>
		!!seen &&
		state.dateTime === seen.dateTime &&
		(state.paused === true) === (seen.paused === true) &&
		(state.boundaryLocked === true) === (seen.boundaryLocked === true);
	return {
		note(state) {
			if (!state) return;
			const changed = !seen || state.dateTime !== seen.dateTime;
			const flipped =
				!!seen &&
				((state.paused === true) !== (seen.paused === true) ||
					(state.boundaryLocked === true) !== (seen.boundaryLocked === true));
			// A tick of a clock that keeps running is the clock read from this
			// anchor: keep it.
			const tick =
				changed &&
				!!seen &&
				!flipped &&
				!isStopped(state) &&
				Number.isFinite(virtualMs) &&
				isTick(Date.parse(state.dateTime));
			if (changed && !tick) {
				virtualMs = Date.parse(state.dateTime);
				realMs = anchorRealMs(virtualMs) ?? realNow();
			} else if (flipped) {
				// Stopped: frozen where it stands; started: runs on from there.
				virtualMs = running();
				realMs = realNow();
			}
			seen = state;
		},
		nowMs() {
			if (!seen || !Number.isFinite(virtualMs)) return undefined;
			let ms = running();
			const max = seen.maxDateTime ? Date.parse(seen.maxDateTime) : Number.NaN;
			const min = seen.minDateTime ? Date.parse(seen.minDateTime) : Number.NaN;
			if (Number.isFinite(max) && ms > max) ms = max;
			if (Number.isFinite(min) && ms < min) ms = min;
			return ms;
		},
		offsetMs(state) {
			if (!holds(state) || stopped() || !Number.isFinite(virtualMs))
				return undefined;
			return virtualMs - realMs;
		},
		holds,
	};
};

/**
 * The store's running clock (`ClassicyAppManagerUtils.tsx` sets it when the
 * store is created), so a clock that mounts later reads the time from it.
 */
let storeRunningClock: ClassicyRunningClock | undefined;

/** The store sets its running clock here (tests: undefined to forget it). */
export const setClassicyStoreRunningClock = (
	clock: ClassicyRunningClock | undefined,
): void => {
	storeRunningClock = clock;
};

/**
 * The store's running clock read now, in epoch ms (UTC), when it holds
 * `state` (the same `dateTime`, `paused` and `boundaryLocked`); else
 * undefined (no store clock, or a store a test replaced). A clock anchoring
 * a `dateTime` anchors this reading at `Date.now()`: the running clock has
 * already counted every pause and resume since that `dateTime` was written,
 * which a reader mounting after them never saw (round 2, finding 1).
 */
export const readClassicyStoreRunningClock = (
	state: ClassicyRunningClockState,
): number | undefined =>
	storeRunningClock?.holds(state) ? storeRunningClock.nowMs() : undefined;
