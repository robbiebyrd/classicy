/**
 * Classicy's clock, running: the stored `DateAndTime.dateTime` plus the real
 * time elapsed since it was written, as the menu bar's clock runs it, frozen
 * where it stood while paused or held at a bound (`boundaryLocked`), and kept
 * within `[minDateTime, maxDateTime]`. The store notes each state it holds
 * (`note`), so a write's real time is known; `nowMs` then reads the running
 * clock to the millisecond, with or without the menu bar's clock mounted (a
 * host with file dialogs and no desktop). Store-free.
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
};

export const createClassicyRunningClock = (
	// Read at each call, never captured: a test's or a host's `Date` may be
	// replaced after the store loads.
	realNow: () => number = () => Date.now(),
): ClassicyRunningClock => {
	let seen: ClassicyRunningClockState | undefined;
	// The clock read `virtualMs` at the real time `realMs`.
	let virtualMs = Number.NaN;
	let realMs = 0;
	const stopped = () => seen?.paused === true || seen?.boundaryLocked === true;
	const running = () =>
		stopped() ? virtualMs : virtualMs + (realNow() - realMs);
	return {
		note(state) {
			if (!state) return;
			if (!seen || state.dateTime !== seen.dateTime) {
				virtualMs = Date.parse(state.dateTime);
				realMs = realNow();
			} else if (
				(state.paused === true) !== (seen.paused === true) ||
				(state.boundaryLocked === true) !== (seen.boundaryLocked === true)
			) {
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
	};
};
