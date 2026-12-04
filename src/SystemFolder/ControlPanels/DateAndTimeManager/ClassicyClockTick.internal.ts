/**
 * The menu bar clock's minute tick (`ClassicyDesktopMenuWidgetTime`) writes
 * the virtual time to the store once a minute; that write is not a change a
 * user made. The clock notes each tick's time here, just before it dispatches,
 * so the desktop state adapters (`ClassicyStateSync.internal.ts`) can tell a
 * tick from a clock edit (story 0229-ymq, review I1), and so the running
 * clocks keep the anchor the tick was read from (story 0237-k6w): a tick is
 * the clock read at the real time it was noted, so a clock anchoring on it
 * anchors at that real time, never at the later moment it sees the store
 * change, and loses nothing at each minute.
 *
 * The load notes a reading the same way: a clock saved as an offset
 * (`clockOffsetMs`, the `"offset"` clock persistence) is read back as the
 * host's time at the load plus it (`migrateClassicyState`), so the clocks
 * anchor that `dateTime` at the load's real time, never at the later moment
 * they first see it, and a save and reload keeps the offset to the
 * millisecond while the menu bar clock shows the time now. Store-free.
 */
let lastTick: { ms: number; realMs: number } | undefined;
let lastReading: { ms: number; realMs: number } | undefined;

/** Notes that the clock is about to write `date` as a tick. */
export const noteClassicyClockTick = (date: Date): void => {
	lastTick = { ms: date.getTime(), realMs: Date.now() };
};

/** True when `ms` is the time the clock's last tick wrote. */
export const isClassicyClockTick = (ms: number): boolean =>
	lastTick !== undefined && ms === lastTick.ms;

/**
 * The real time (`Date.now()`) at which the clock's last tick read `ms`, or
 * undefined when `ms` is not the last tick's time.
 */
export const classicyClockTickRealMs = (ms: number): number | undefined =>
	lastTick !== undefined && ms === lastTick.ms ? lastTick.realMs : undefined;

/**
 * Notes that the clock read `ms` at the real time `realMs` (the load's read
 * of a saved offset).
 */
export const noteClassicyClockReading = (ms: number, realMs: number): void => {
	lastReading = { ms, realMs };
};

/**
 * The real time `ms` was read at: the last tick's, else the last reading's
 * (the load's), or undefined when `ms` is neither. A clock anchoring a new
 * `dateTime` anchors it there, else at the time it sees it.
 */
export const classicyClockAnchorRealMs = (ms: number): number | undefined =>
	classicyClockTickRealMs(ms) ??
	(lastReading !== undefined && ms === lastReading.ms
		? lastReading.realMs
		: undefined);

/** Tests only: forget the last tick and the last reading. */
export const resetClassicyClockTickForTests = (): void => {
	lastTick = undefined;
	lastReading = undefined;
};
