// Classicy's running clock: the stored time plus the real time since it was
// written, frozen while paused or held at a bound, kept within the bounds.
import { describe, expect, it, vi } from "vitest";
import {
	classicyClockAnchorRealMs,
	classicyClockTickRealMs,
	noteClassicyClockReading,
	noteClassicyClockTick,
	resetClassicyClockTickForTests,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyClockTick.internal";
import { createClassicyRunningClock } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyRunningClock.internal";

const T = Date.parse("2001-09-11T12:46:00.000Z");

const clockAt = (ticks: number[] = []) => {
	let real = 1_000_000;
	const clock = createClassicyRunningClock(
		() => real,
		(ms) => ticks.includes(ms),
	);
	return { clock, pass: (ms: number) => (real += ms) };
};

describe("the running clock", () => {
	it("has no time before one is noted, or for one that is not a date", () => {
		const { clock } = clockAt();
		expect(clock.nowMs()).toBeUndefined();
		clock.note(undefined);
		expect(clock.nowMs()).toBeUndefined();
		clock.note({ dateTime: "not a date" });
		expect(clock.nowMs()).toBeUndefined();
	});

	it("runs from each time written", () => {
		const { clock, pass } = clockAt();
		clock.note({ dateTime: new Date(T).toISOString() });
		pass(61_000);
		expect(clock.nowMs()).toBe(T + 61_000);
	});

	it("holds while held at a bound, and runs on from there when let go", () => {
		const { clock, pass } = clockAt();
		const dateTime = new Date(T).toISOString();
		clock.note({ dateTime });
		pass(5_000);
		clock.note({ dateTime, boundaryLocked: true });
		pass(60_000);
		expect(clock.nowMs()).toBe(T + 5_000);
		clock.note({ dateTime, boundaryLocked: false });
		pass(1_000);
		expect(clock.nowMs()).toBe(T + 6_000);
	});

	it("never reads before the earliest time the clock may show", () => {
		const { clock } = clockAt();
		clock.note({
			dateTime: new Date(T).toISOString(),
			minDateTime: new Date(T + 10_000).toISOString(),
		});
		expect(clock.nowMs()).toBe(T + 10_000);
	});

	it("keeps its anchor at a running clock's minute tick, so its offset never moves as it ticks (story 0237-k6w)", () => {
		// The tick is written late (the menu bar clock re-anchored 40 ms
		// behind): the running clock is not moved by it.
		const tickTime = T + 60_000 - 40;
		const { clock, pass } = clockAt([tickTime]);
		const first = { dateTime: new Date(T).toISOString() };
		clock.note(first);
		const offset = clock.offsetMs(first);
		expect(offset).toBe(T - 1_000_000);
		pass(60_000);
		const ticked = { dateTime: new Date(tickTime).toISOString() };
		clock.note(ticked);
		expect(clock.offsetMs(ticked)).toBe(offset);
		expect(clock.nowMs()).toBe(T + 60_000);
	});

	it("anchors anew at a set time, and at a tick that stops the clock", () => {
		const max = T + 30_000;
		const { clock, pass } = clockAt([max]);
		clock.note({ dateTime: new Date(T).toISOString() });
		pass(40_000);
		clock.note({
			dateTime: new Date(max).toISOString(),
			boundaryLocked: true,
		});
		expect(clock.nowMs()).toBe(max);
		const set = { dateTime: new Date(T + 1_000).toISOString() };
		clock.note(set);
		expect(clock.offsetMs(set)).toBe(T + 1_000 - 1_040_000);
	});

	it("has no offset while stopped, or for a state it does not hold", () => {
		const { clock } = clockAt();
		const dateTime = new Date(T).toISOString();
		clock.note({ dateTime, paused: true });
		expect(clock.offsetMs({ dateTime, paused: true })).toBeUndefined();
		expect(clock.offsetMs({ dateTime })).toBeUndefined();
		expect(clock.holds({ dateTime, paused: true })).toBe(true);
		expect(clock.holds({ dateTime })).toBe(false);
	});
});

describe("the load's reading", () => {
	it("anchors a loaded time at the real time the load read it, so the offset survives a reload exactly", () => {
		resetClassicyClockTickForTests();
		try {
			// The load read the saved offset at real time 1_000_000; the
			// clock first sees the result 50 ms later.
			noteClassicyClockReading(T, 1_000_000);
			const clock = createClassicyRunningClock(
				() => 1_000_050,
				() => false,
			);
			const loaded = { dateTime: new Date(T).toISOString() };
			clock.note(loaded);
			expect(clock.offsetMs(loaded)).toBe(T - 1_000_000);
			expect(clock.nowMs()).toBe(T + 50);
			// Another time is anchored when it is seen.
			const set = { dateTime: new Date(T + 5).toISOString() };
			clock.note(set);
			expect(clock.offsetMs(set)).toBe(T + 5 - 1_000_050);
		} finally {
			resetClassicyClockTickForTests();
		}
	});

	it("is the anchor for its time only, after the last tick's", () => {
		resetClassicyClockTickForTests();
		noteClassicyClockReading(T, 42);
		expect(classicyClockAnchorRealMs(T)).toBe(42);
		expect(classicyClockAnchorRealMs(T + 1)).toBeUndefined();
		resetClassicyClockTickForTests();
		expect(classicyClockAnchorRealMs(T)).toBeUndefined();
	});
});

describe("the minute tick's real time", () => {
	it("is the host's time when the tick was noted, for that tick's time only", () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		try {
			vi.setSystemTime(5_000_000);
			noteClassicyClockTick(new Date(T));
			vi.setSystemTime(5_000_040);
			// A clock seeing the tick 40 ms later anchors it at 5_000_000.
			expect(classicyClockTickRealMs(T)).toBe(5_000_000);
			expect(classicyClockTickRealMs(T + 1)).toBeUndefined();
			resetClassicyClockTickForTests();
			expect(classicyClockTickRealMs(T)).toBeUndefined();
		} finally {
			vi.useRealTimers();
		}
	});
});
