// Classicy's running clock: the stored time plus the real time since it was
// written, frozen while paused or held at a bound, kept within the bounds.
import { describe, expect, it } from "vitest";
import { createClassicyRunningClock } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyRunningClock.internal";

const T = Date.parse("2001-09-11T12:46:00.000Z");

const clockAt = () => {
	let real = 1_000_000;
	const clock = createClassicyRunningClock(() => real);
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
});
