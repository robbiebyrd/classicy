// Story 0237-k6w, the owner's ruling of 2026-12-03: a developer option
// (`clockPersistence`) chooses how the desktop state saves the virtual
// clock. "offset" (the default) saves its lead over the host's clock, so the
// clock runs on while the page is closed and the minute tick changes nothing
// saved; "absolute" saves the moment it last showed, as every earlier build
// did. Each reload below boots a fresh module graph from the saved bytes, as
// a page load does.
import { act, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// Compiled once here, at collection, which no test timeout covers: each
// boot below evaluates these graphs again, and the first evaluation would
// otherwise compile them inside a test's 5 s (final review 2). The
// instances these imports make are left behind by the first
// `vi.resetModules()`.
import "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import "@/SystemFolder/ControlPanels/AppManager/ClassicyStateMigrations";
import "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistence.internal";
import "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockTick.internal";
import "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils";
import "@/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time/useClassicyClockTime.internal";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import type { ClassicyClockPersistence } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistence";

const STORE = "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
const TICK =
	"@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockTick.internal";
const MODE =
	"@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistence.internal";
const MIGRATIONS =
	"@/SystemFolder/ControlPanels/AppManager/ClassicyStateMigrations";
const PROVIDER =
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
const KEY = "classicyDesktopState";

const MINUTE = 60_000;
/** The host's clock when each test starts. */
const HOST_START = Date.parse("2026-12-03T15:00:00.000Z");
/** The time the user sets: an afternoon in 1997. */
const SET_TIME = Date.parse("1997-09-01T12:00:00.000Z");
const SET_ISO = new Date(SET_TIME).toISOString();

type DateAndTime = ClassicyStore["System"]["Manager"]["DateAndTime"];

/** A page load: a fresh module graph whose store hydrates from `saved`
 * (the bytes `localStorage` holds), saving under `mode`. */
const boot = async (saved: string | null, mode: ClassicyClockPersistence) => {
	vi.resetModules();
	localStorage.clear();
	if (saved !== null) localStorage.setItem(KEY, saved);
	const modes = await import(MODE);
	const token = Symbol("test provider");
	modes.publishClassicyClockPersistence(token, mode);
	const store = await import(STORE);
	store.stopAppManagerPersistence();
	const ticks = await import(TICK);
	const dt = (): DateAndTime =>
		store.useAppManager.getState().System.Manager.DateAndTime;
	return {
		store,
		modes,
		token,
		dt,
		/** The bytes the persistence subscriber writes now. */
		bytes: (): string =>
			JSON.stringify(
				store.sanitizeStateForPersistence(store.useAppManager.getState()),
			),
		/** The menu bar clock's minute tick, as the widget dispatches it. */
		tick: (date: Date) => {
			ticks.noteClassicyClockTick(date);
			store.dispatch({ type: "ClassicyManagerDateTimeSet", dateTime: date });
		},
		set: (ms: number) =>
			store.dispatch({
				type: "ClassicyManagerDateTimeSet",
				dateTime: new Date(ms),
			}),
	};
};

/** Time passes on the host's clock. */
const pass = (ms: number) => vi.setSystemTime(Date.now() + ms);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(HOST_START);
});

afterEach(() => {
	vi.useRealTimers();
	vi.resetModules();
	localStorage.clear();
});

describe("the option", () => {
	it('defaults to "offset", with no provider and with a provider that names none', async () => {
		const { CLASSICY_DEFAULT_CLOCK_PERSISTENCE } = await import(
			"@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockPersistence"
		);
		expect(CLASSICY_DEFAULT_CLOCK_PERSISTENCE).toBe("offset");
		vi.resetModules();
		const modes = await import(MODE);
		expect(modes.classicyClockPersistence()).toBe("offset");
		const { ClassicyAppManagerProvider } = await import(PROVIDER);
		const plain = render(
			<ClassicyAppManagerProvider>{null}</ClassicyAppManagerProvider>,
		);
		expect(modes.classicyClockPersistence()).toBe("offset");
		plain.unmount();
	});

	it("is the provider's while it is mounted, and the default again after", async () => {
		vi.resetModules();
		const modes = await import(MODE);
		const { ClassicyAppManagerProvider } = await import(PROVIDER);
		const view = render(
			<ClassicyAppManagerProvider clockPersistence="absolute">
				{null}
			</ClassicyAppManagerProvider>,
		);
		expect(modes.classicyClockPersistence()).toBe("absolute");
		view.rerender(
			<ClassicyAppManagerProvider clockPersistence="offset">
				{null}
			</ClassicyAppManagerProvider>,
		);
		expect(modes.classicyClockPersistence()).toBe("offset");
		view.rerender(
			<ClassicyAppManagerProvider clockPersistence="absolute">
				{null}
			</ClassicyAppManagerProvider>,
		);
		view.unmount();
		expect(modes.classicyClockPersistence()).toBe("offset");
	});

	it("is not saved", async () => {
		const page = await boot(null, "absolute");
		expect(page.bytes()).not.toContain("clockPersistence");
		page.modes.publishClassicyClockPersistence(page.token, "offset");
		expect(page.bytes()).not.toContain("clockPersistence");
	});
});

describe('"offset"', () => {
	it("saves the clock's lead over the host's clock, not its time", async () => {
		const page = await boot(null, "offset");
		page.set(SET_TIME);
		const saved = JSON.parse(page.bytes()).System.Manager.DateAndTime;
		expect(saved.dateTime).toBeUndefined();
		expect(saved.clockOffsetMs).toBe(SET_TIME - HOST_START);
	});

	it("changes no persisted byte across minute ticks", async () => {
		const page = await boot(null, "offset");
		page.store.startAppManagerPersistence();
		page.set(SET_TIME);
		pass(1000);
		expect(page.store.flushAppManagerPersistence()).toBe(true);
		const before = localStorage.getItem(KEY);
		expect(before).not.toBeNull();
		let virtual = SET_TIME + 1000;
		for (let minute = 0; minute < 5; minute++) {
			pass(MINUTE);
			virtual += MINUTE;
			page.tick(new Date(virtual));
			expect(Date.parse(page.dt().dateTime)).toBe(virtual);
			page.store.flushAppManagerPersistence();
			expect(localStorage.getItem(KEY)).toBe(before);
		}
		page.store.stopAppManagerPersistence();
	});

	it("shows the time advanced by the minutes the page was closed", async () => {
		const first = await boot(null, "offset");
		first.set(SET_TIME);
		pass(3 * MINUTE);
		first.tick(new Date(SET_TIME + 3 * MINUTE));
		const saved = first.bytes();
		pass(7 * MINUTE);
		const second = await boot(saved, "offset");
		expect(second.dt().dateTime).toBe(
			new Date(SET_TIME + 10 * MINUTE).toISOString(),
		);
		// And it is saved the same way again: the offset holds.
		expect(JSON.parse(second.bytes()).System.Manager.DateAndTime).toMatchObject(
			{ clockOffsetMs: SET_TIME - HOST_START },
		);
	});

	it("keeps the offset to the millisecond across reloads, however long the load takes", async () => {
		const first = await boot(null, "offset");
		first.set(SET_TIME);
		let bytes = first.bytes();
		// Two reloads: the second starts from the first's save, so an error
		// a reload made would show, and grow (each boot is a whole module
		// graph's evaluation, the cost of this test).
		for (let reload = 0; reload < 2; reload++) {
			pass(MINUTE);
			// The host's clock moves on at every read while the page loads, so
			// the load's read of the offset and the store's first sight of the
			// result come at different real times.
			let real = Date.now();
			const now = vi.spyOn(Date, "now").mockImplementation(() => (real += 7));
			try {
				const page = await boot(bytes, "offset");
				bytes = page.bytes();
			} finally {
				now.mockRestore();
			}
			expect(JSON.parse(bytes).System.Manager.DateAndTime.clockOffsetMs).toBe(
				SET_TIME - HOST_START,
			);
		}
	});

	it.each([
		"the menu bar clock",
		"useClassicyDateTime",
	] as const)("%s shows the time now when it mounts after the load, not the time the load read", async (reader) => {
		const first = await boot(null, "offset");
		first.set(SET_TIME);
		const saved = first.bytes();
		pass(MINUTE);
		const second = await boot(saved, "offset");
		// The desktop mounts its clock 5 s after the load (a startup screen).
		vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
		vi.setSystemTime(HOST_START + MINUTE + 5_000);
		const tzHours = Number(second.dt().timeZoneOffset) || 0;
		const shown = async (): Promise<number> => {
			if (reader === "the menu bar clock") {
				const { useClassicyClockTime } = await import(
					"@/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time/useClassicyClockTime.internal"
				);
				const { result } = renderHook(() => useClassicyClockTime());
				act(() => {
					vi.advanceTimersByTime(1_000);
				});
				return result.current.getTime();
			}
			const { useClassicyDateTime } = await import(
				"@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils"
			);
			const { result } = renderHook(() => useClassicyDateTime({ tick: true }));
			act(() => {
				vi.advanceTimersByTime(1_000);
			});
			return result.current.localDate.getTime();
		};
		expect((await shown()) - tzHours * 3_600_000).toBe(
			SET_TIME + MINUTE + 6_000,
		);
	});

	it("saves a paused clock as the moment it paused at, and runs on from there after Resume", async () => {
		const first = await boot(null, "offset");
		first.set(SET_TIME);
		pass(90_000);
		first.store.dispatch({ type: "ClassicyManagerDateTimePause" });
		pass(5 * MINUTE);
		const savedPaused = first.bytes();
		const paused = JSON.parse(savedPaused).System.Manager.DateAndTime;
		expect(paused.clockOffsetMs).toBeUndefined();
		expect(paused.paused).toBe(true);
		// Not the store's last minute write: the moment it stopped at.
		expect(paused.dateTime).toBe(new Date(SET_TIME + 90_000).toISOString());
		pass(MINUTE);
		expect(first.bytes()).toBe(savedPaused);
		const second = await boot(savedPaused, "offset");
		expect(second.dt().dateTime).toBe(
			new Date(SET_TIME + 90_000).toISOString(),
		);
		expect(second.dt().paused).toBe(true);
		second.store.dispatch({ type: "ClassicyManagerDateTimeResume" });
		const resumed = second.bytes();
		pass(4 * MINUTE);
		const third = await boot(resumed, "offset");
		expect(third.dt().dateTime).toBe(
			new Date(SET_TIME + 90_000 + 4 * MINUTE).toISOString(),
		);
	});

	it("keeps the offset when the time zone changes", async () => {
		const page = await boot(null, "offset");
		page.set(SET_TIME);
		const before = JSON.parse(page.bytes()).System.Manager.DateAndTime;
		page.store.dispatch({
			type: "ClassicyManagerDateTimeTZSet",
			tzOffset: "9",
		});
		const after = JSON.parse(page.bytes()).System.Manager.DateAndTime;
		expect(after.timeZoneOffset).toBe("9");
		expect(after.clockOffsetMs).toBe(before.clockOffsetMs);
	});

	it("holds a clock that ran past its upper bound while the page was closed at the bound", async () => {
		const first = await boot(null, "offset");
		first.store.useAppManager.setState((s: ClassicyStore) => ({
			...s,
			System: {
				...s.System,
				Manager: {
					...s.System.Manager,
					DateAndTime: {
						...s.System.Manager.DateAndTime,
						maxDateTime: new Date(SET_TIME + 2 * MINUTE).toISOString(),
					},
				},
			},
		}));
		first.set(SET_TIME);
		const saved = first.bytes();
		pass(10 * MINUTE);
		const second = await boot(saved, "offset");
		expect(second.dt().dateTime).toBe(
			new Date(SET_TIME + 2 * MINUTE).toISOString(),
		);
		expect(second.dt().boundaryLocked).toBe(true);
		// Saved as the moment it is held at, as backends are told (final
		// review 7): a held clock has no lead to keep.
		const held = JSON.parse(second.bytes()).System.Manager.DateAndTime;
		expect(held.dateTime).toBe(new Date(SET_TIME + 2 * MINUTE).toISOString());
		expect(held.clockOffsetMs).toBeUndefined();
	});

	it("saves a clock held at its upper bound as its time, whether or not the running clock holds that state (final review 7)", async () => {
		const { classicyPersistedClock } = await import(MODE);
		const max = new Date(SET_TIME + 2 * MINUTE).toISOString();
		const held = {
			dateTime: max,
			paused: false,
			boundaryLocked: true,
			minDateTime: null,
			maxDateTime: max,
		};
		// No running clock (a state the store does not hold: a snapshot built
		// from another state), an hour after the bound was reached.
		expect(
			classicyPersistedClock(held, "offset", undefined, SET_TIME + 62 * MINUTE),
		).toEqual({ dateTime: max });
		// A running clock that holds another state reads none of it.
		const { createClassicyRunningClock } = await import(
			"@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyRunningClock.internal"
		);
		const clock = createClassicyRunningClock();
		clock.note({ ...held, boundaryLocked: false, dateTime: SET_ISO });
		expect(classicyPersistedClock(held, "offset", clock)).toEqual({
			dateTime: max,
		});
	});
});

describe('"absolute"', () => {
	it("saves the moment the clock last showed, and a reload resumes there", async () => {
		const first = await boot(null, "absolute");
		first.set(SET_TIME);
		const atSet = first.bytes();
		pass(MINUTE);
		first.tick(new Date(SET_TIME + MINUTE));
		// Today's behavior: each tick is a new saved moment.
		expect(first.bytes()).not.toBe(atSet);
		const saved = JSON.parse(first.bytes()).System.Manager.DateAndTime;
		expect(saved.clockOffsetMs).toBeUndefined();
		expect(saved.dateTime).toBe(new Date(SET_TIME + MINUTE).toISOString());
		pass(7 * MINUTE);
		const second = await boot(first.bytes(), "absolute");
		expect(second.dt().dateTime).toBe(
			new Date(SET_TIME + MINUTE).toISOString(),
		);
	});
});

describe("saves from before the option, and from the other mode", () => {
	// Every earlier build saved `dateTime` alone, written at each minute.
	const legacy = async () => {
		const page = await boot(null, "absolute");
		page.set(SET_TIME);
		return page.bytes();
	};

	it.each([
		"offset",
		"absolute",
	] as const)("an old save shows its saved moment on its first load (%s)", async (mode) => {
		const saved = await legacy();
		expect(saved).toContain('"dateTime"');
		expect(saved).not.toContain("clockOffsetMs");
		pass(30 * MINUTE);
		const page = await boot(saved, mode);
		expect(page.dt().dateTime).toBe(new Date(SET_TIME).toISOString());
		expect(page.dt()).not.toHaveProperty("clockOffsetMs");
	});

	it('then, under "offset", runs on across later reloads', async () => {
		const saved = await legacy();
		pass(30 * MINUTE);
		const second = await boot(saved, "offset");
		const resaved = second.bytes();
		pass(5 * MINUTE);
		const third = await boot(resaved, "offset");
		expect(third.dt().dateTime).toBe(
			new Date(SET_TIME + 5 * MINUTE).toISOString(),
		);
	});

	it('a save made under "offset" loads under "absolute" as the time it reaches now', async () => {
		const first = await boot(null, "offset");
		first.set(SET_TIME);
		const saved = first.bytes();
		pass(5 * MINUTE);
		const second = await boot(saved, "absolute");
		expect(second.dt().dateTime).toBe(
			new Date(SET_TIME + 5 * MINUTE).toISOString(),
		);
		expect(JSON.parse(second.bytes()).System.Manager.DateAndTime).toMatchObject(
			{ dateTime: new Date(SET_TIME + 5 * MINUTE).toISOString() },
		);
	});
});

describe("the migration step", () => {
	const withClock = (fields: Record<string, unknown>): ClassicyStore =>
		({
			System: {
				Manager: {
					DateAndTime: {
						dateTime: "2000-01-01T00:00:00.000Z",
						minDateTime: null,
						maxDateTime: null,
						boundaryLocked: false,
						...fields,
					},
				},
			},
		}) as unknown as ClassicyStore;

	it("turns a saved offset into the time now plus it, and drops the offset", async () => {
		const { migrateClassicyState } = await import(MIGRATIONS);
		const out = migrateClassicyState(withClock({ clockOffsetMs: -3_600_000 }));
		expect(out.System.Manager.DateAndTime).not.toHaveProperty("clockOffsetMs");
		expect(out.System.Manager.DateAndTime.dateTime).toBe(
			new Date(HOST_START - 3_600_000).toISOString(),
		);
	});

	it("notes the real time it read the offset at, for the clocks to anchor on", async () => {
		const { migrateClassicyState } = await import(MIGRATIONS);
		const { classicyClockAnchorRealMs } = await import(TICK);
		const out = migrateClassicyState(withClock({ clockOffsetMs: 7_000 }));
		expect(
			classicyClockAnchorRealMs(
				Date.parse(out.System.Manager.DateAndTime.dateTime),
			),
		).toBe(HOST_START);
	});

	it("is idempotent", async () => {
		const { migrateClassicyState } = await import(MIGRATIONS);
		const once = migrateClassicyState(withClock({ clockOffsetMs: 12_345 }));
		pass(MINUTE);
		expect(migrateClassicyState(once)).toBe(once);
	});

	it("leaves a saved time alone", async () => {
		const { migrateClassicyState } = await import(MIGRATIONS);
		const state = withClock({});
		expect(migrateClassicyState(state)).toBe(state);
	});

	it("drops an offset that is not a finite number and keeps the time", async () => {
		const { migrateClassicyState } = await import(MIGRATIONS);
		const out = migrateClassicyState(withClock({ clockOffsetMs: "soon" }));
		expect(out.System.Manager.DateAndTime).not.toHaveProperty("clockOffsetMs");
		expect(out.System.Manager.DateAndTime.dateTime).toBe(
			"2000-01-01T00:00:00.000Z",
		);
	});

	it("keeps the time within the lower bound", async () => {
		const { migrateClassicyState } = await import(MIGRATIONS);
		const min = new Date(HOST_START + MINUTE).toISOString();
		const out = migrateClassicyState(
			withClock({ clockOffsetMs: 0, minDateTime: min }),
		);
		expect(out.System.Manager.DateAndTime.dateTime).toBe(min);
	});
});

describe("Lock and Unlock work as they did, in both modes", () => {
	it.each(["offset", "absolute"] as const)("%s", async (mode) => {
		const first = await boot(null, mode);
		expect(first.dt().dateTimeLocked).toBe(false);
		first.store.dispatch({ type: "ClassicyManagerDateTimeLock" });
		expect(first.dt().dateTimeLocked).toBe(true);
		// Not a write guard: a host's Set still applies while locked.
		first.set(SET_TIME);
		expect(first.dt().dateTime).toBe(new Date(SET_TIME).toISOString());
		const saved = first.bytes();
		expect(JSON.parse(saved).System.Manager.DateAndTime.dateTimeLocked).toBe(
			true,
		);
		pass(2 * MINUTE);
		const second = await boot(saved, mode);
		expect(second.dt().dateTimeLocked).toBe(true);
		expect(second.dt().dateTime).toBe(
			new Date(
				mode === "offset" ? SET_TIME + 2 * MINUTE : SET_TIME,
			).toISOString(),
		);
		second.store.dispatch({ type: "ClassicyManagerDateTimeUnlock" });
		expect(second.dt().dateTimeLocked).toBe(false);
		expect(
			JSON.parse(second.bytes()).System.Manager.DateAndTime.dateTimeLocked,
		).toBe(false);
	});
});

// Round 2, finding 1: Pause and Resume write no `dateTime`, so a clock
// mounted after them (the Date & Time panel opening, a remounted menu bar
// clock, a host with no desktop and so no tick) anchored the stored time at
// the tick's (or the load's) real time and showed the clock ahead by the
// whole pause. Both readers now read the store's running clock, which
// counted the pause.
describe("a clock mounted after a Pause and Resume", () => {
	/** The reader's local time as the UTC instant it shows. */
	const mountReader = async (
		reader: "the menu bar clock" | "useClassicyDateTime",
		timeZoneOffset: string,
	): Promise<() => number> => {
		const { classicyClockOffsetHours } = await import(
			"@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils"
		);
		const shiftMs = classicyClockOffsetHours(timeZoneOffset) * 3_600_000;
		if (reader === "the menu bar clock") {
			const { useClassicyClockTime } = await import(
				"@/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time/useClassicyClockTime.internal"
			);
			const { result } = renderHook(() => useClassicyClockTime());
			return () => result.current.getTime() - shiftMs;
		}
		const { useClassicyDateTime } = await import(
			"@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils"
		);
		const { result } = renderHook(() => useClassicyDateTime({ tick: true }));
		return () => result.current.localDate.getTime() - shiftMs;
	};

	/** Runs the clock 10 s, pauses it an hour, resumes it, runs 1 s. */
	const pauseAnHour = (page: Awaited<ReturnType<typeof boot>>) => {
		pass(10_000);
		page.store.dispatch({ type: "ClassicyManagerDateTimePause" });
		pass(60 * MINUTE);
		page.store.dispatch({ type: "ClassicyManagerDateTimeResume" });
		pass(1_000);
	};

	describe.each(["offset", "absolute"] as const)("%s", (mode) => {
		it.each([
			"the menu bar clock",
			"useClassicyDateTime",
		] as const)("%s, after the minute tick, shows the running clock, not the pause's length ahead", async (reader) => {
			const page = await boot(null, mode);
			page.set(SET_TIME);
			pass(MINUTE);
			page.tick(new Date(SET_TIME + MINUTE));
			pauseAnHour(page);
			vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
			const shown = await mountReader(reader, page.dt().timeZoneOffset);
			act(() => {
				vi.advanceTimersByTime(1_000);
			});
			// The tick, the 10 s before the pause, 1 s after it, 1 s mounted.
			const truth = SET_TIME + MINUTE + 12_000;
			expect(shown()).toBe(truth);
		});

		it.each([
			"the menu bar clock",
			"useClassicyDateTime",
		] as const)("%s, after the load's reading with no tick (a host with no desktop), shows the running clock", async (reader) => {
			const first = await boot(null, mode);
			first.set(SET_TIME);
			const saved = first.bytes();
			pass(MINUTE);
			const page = await boot(saved, mode);
			// "offset" ran on while the page was closed; "absolute" did not.
			const loaded = mode === "offset" ? SET_TIME + MINUTE : SET_TIME;
			expect(Date.parse(page.dt().dateTime)).toBe(loaded);
			pauseAnHour(page);
			vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
			const shown = await mountReader(reader, page.dt().timeZoneOffset);
			act(() => {
				vi.advanceTimersByTime(1_000);
			});
			expect(shown()).toBe(loaded + 12_000);
		});
	});

	it.each([
		"the menu bar clock",
		"useClassicyDateTime",
	] as const)("%s, mounted while paused, stands where the clock paused and runs on from there", async (reader) => {
		const page = await boot(null, "offset");
		page.set(SET_TIME);
		pass(MINUTE);
		page.tick(new Date(SET_TIME + MINUTE));
		pass(10_000);
		page.store.dispatch({ type: "ClassicyManagerDateTimePause" });
		pass(60 * MINUTE);
		vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
		const shown = await mountReader(reader, page.dt().timeZoneOffset);
		act(() => {
			vi.advanceTimersByTime(5_000);
		});
		expect(shown()).toBe(SET_TIME + MINUTE + 10_000);
		act(() => {
			page.store.dispatch({ type: "ClassicyManagerDateTimeResume" });
		});
		act(() => {
			vi.advanceTimersByTime(2_000);
		});
		expect(shown()).toBe(SET_TIME + MINUTE + 12_000);
	});
});

describe("a reader of the store's running clock, in a zone east of UTC (final review 3, 5, 6)", () => {
	/** India's zone, 5½ hours east of UTC. */
	const ZONE = "5.5";
	const SHIFT = 5.5 * 3_600_000;

	/** A page whose clock was set to SET_TIME in ZONE a minute ago and has
	 * run on since with no tick: the store still holds SET_TIME, and its
	 * running clock reads SET_TIME + MINUTE. */
	const runOnAMinute = async () => {
		const page = await boot(null, "offset");
		page.set(SET_TIME);
		page.store.dispatch({
			type: "ClassicyManagerDateTimeTZSet",
			tzOffset: ZONE,
		});
		pass(MINUTE);
		expect(Date.parse(page.dt().dateTime)).toBe(SET_TIME);
		vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
		return page;
	};

	/** Mounts `reader`, recording the local time of every render. */
	const mountRecording = async (
		reader: "the menu bar clock" | "useClassicyDateTime",
	) => {
		const renders: number[] = [];
		if (reader === "the menu bar clock") {
			const { useClassicyClockTime } = await import(
				"@/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time/useClassicyClockTime.internal"
			);
			renderHook(() => {
				renders.push(useClassicyClockTime().getTime());
			});
		} else {
			const { useClassicyDateTime } = await import(
				"@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils"
			);
			renderHook(() => {
				renders.push(useClassicyDateTime({ tick: true }).localDate.getTime());
			});
		}
		return renders;
	};

	it.each([
		"the menu bar clock",
		"useClassicyDateTime",
	] as const)("%s shows the running clock shifted by the zone", async (reader) => {
		await runOnAMinute();
		const renders = await mountRecording(reader);
		act(() => {
			vi.advanceTimersByTime(1_000);
		});
		expect(renders.at(-1)).toBe(SET_TIME + MINUTE + 1_000 + SHIFT);
	});

	it.each([
		"the menu bar clock",
		"useClassicyDateTime",
	] as const)("%s paints the running clock from its first render, never the stored time", async (reader) => {
		await runOnAMinute();
		const renders = await mountRecording(reader);
		expect(renders.length).toBeGreaterThan(0);
		for (const shown of renders) expect(shown).toBe(SET_TIME + MINUTE + SHIFT);
	});

	it("useClassicyDateTime without tick still shows the stored time", async () => {
		await runOnAMinute();
		const { useClassicyDateTime } = await import(
			"@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils"
		);
		const renders: number[] = [];
		renderHook(() => {
			renders.push(useClassicyDateTime().localDate.getTime());
		});
		for (const shown of renders) expect(shown).toBe(SET_TIME + SHIFT);
	});
});
