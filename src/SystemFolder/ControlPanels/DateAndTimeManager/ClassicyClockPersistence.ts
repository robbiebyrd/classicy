/**
 * How the desktop state saves Classicy's virtual clock (story 0237-k6w,
 * the owner's ruling of 2026-12-03). A developer's choice, made with
 * `ClassicyAppManagerProvider`'s (or `Classicy`'s) `clockPersistence` prop;
 * it is not a user setting and is never saved.
 *
 * - `"offset"` (the default): the clock is saved as its lead over the host's
 *   clock (`DateAndTime.clockOffsetMs`, in ms), so it keeps running while
 *   the page is closed: a reload N minutes later shows the time N minutes on.
 *   The minute tick changes nothing saved. A stopped clock (paused, or held
 *   at `maxDateTime`) is saved as the moment it stopped at.
 * - `"absolute"`: the clock is saved as the moment it last showed
 *   (`DateAndTime.dateTime`, written each minute), as every build before
 *   this option did, so a reload resumes from that moment. A project that
 *   runs the clock as a playback position (911realtime.org,
 *   github.com/keeping-history/rt911, replays September 11, 2001 in real
 *   time) sets this one, so a returning visitor picks the day up where they
 *   left it.
 */
export type ClassicyClockPersistence = "offset" | "absolute";

/** The clock persistence when no provider names one. */
export const CLASSICY_DEFAULT_CLOCK_PERSISTENCE: ClassicyClockPersistence =
	"offset";

/** True for the two `ClassicyClockPersistence` values. */
export const isClassicyClockPersistence = (
	value: unknown,
): value is ClassicyClockPersistence =>
	value === "offset" || value === "absolute";
