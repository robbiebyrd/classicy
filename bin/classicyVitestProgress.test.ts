import { describe, expect, it } from "vitest";
import type { TestModule, TestSpecification } from "vitest/node";
import {
	ClassicyVitestProgressReporter,
	formatClassicyElapsed,
} from "./classicyVitestProgress";

// A finished test file as the reporter reads it: its state, its path and its
// tests' states.
const testModule = (
	relativeModuleId: string,
	states: Array<"passed" | "failed" | "skipped">,
): TestModule =>
	({
		relativeModuleId,
		state: () => (states.includes("failed") ? "failed" : "passed"),
		children: {
			*allTests() {
				for (const state of states) yield { result: () => ({ state }) };
			},
		},
	}) as unknown as TestModule;

const specs = (n: number) =>
	Array.from({ length: n }) as unknown as TestSpecification[];

const run = (intervalMs = 15_000) => {
	const lines: string[] = [];
	let time = 0;
	// The reporter's timer, fired by hand: `tick` while one is running.
	const timer: { tick?: () => void; ms?: number } = {};
	const reporter = new ClassicyVitestProgressReporter({
		intervalMs,
		write: (line) => lines.push(line),
		now: () => time,
		every: (tick, ms) => {
			Object.assign(timer, { tick, ms });
			return () => {
				timer.tick = undefined;
			};
		},
	});
	return {
		lines,
		reporter,
		timer,
		at: (ms: number) => {
			time = ms;
		},
	};
};

describe("ClassicyVitestProgressReporter", () => {
	it("says how many files the run has", async () => {
		const { lines, reporter } = run();
		await reporter.onTestRunStart(specs(238));
		expect(lines).toEqual(["[progress] running 238 test files"]);
	});

	it("prints a progress line at most once an interval, and when the last file ends", async () => {
		const { lines, reporter, at } = run(15_000);
		await reporter.onTestRunStart(specs(4));
		at(5_000);
		reporter.onTestModuleEnd(testModule("a.test.ts", ["passed", "passed"]));
		at(16_000);
		reporter.onTestModuleEnd(testModule("b.test.ts", ["passed", "skipped"]));
		at(20_000);
		reporter.onTestModuleEnd(testModule("c.test.ts", ["passed"]));
		at(75_000);
		reporter.onTestModuleEnd(testModule("d.test.ts", ["passed"]));
		expect(lines.slice(1)).toEqual([
			"[progress] 2/4 files (50%) · tests 3 passed, 1 skipped · 16s",
			"[progress] 4/4 files (100%) · tests 5 passed, 1 skipped · 1m15s",
		]);
	});

	it("writes a line from its timer while no file finishes, never twice in an interval", async () => {
		const { lines, reporter, timer, at } = run(15_000);
		await reporter.onTestRunStart(specs(3));
		expect(timer.ms).toBe(15_000);
		at(5_000);
		reporter.onTestModuleEnd(testModule("a.test.ts", ["passed"]));
		// A long second file: the timer speaks for it.
		at(15_000);
		timer.tick?.();
		at(30_000);
		timer.tick?.();
		// A file finishing 5 s after the timer's line waits; so does a tick
		// that comes too soon after a file's line.
		at(35_000);
		reporter.onTestModuleEnd(testModule("b.test.ts", ["passed"]));
		at(44_000);
		timer.tick?.();
		expect(lines.slice(1)).toEqual([
			"[progress] 1/3 files (33%) · tests 1 passed · 15s",
			"[progress] 1/3 files (33%) · tests 1 passed · 30s",
		]);
	});

	it("stops its timer when the last file ends, and at the run's end", async () => {
		const { reporter, timer, at } = run(15_000);
		await reporter.onTestRunStart(specs(1));
		expect(timer.tick).toBeDefined();
		at(1_000);
		reporter.onTestModuleEnd(testModule("a.test.ts", ["passed"]));
		expect(timer.tick).toBeUndefined();
		await reporter.onTestRunStart(specs(2));
		expect(timer.tick).toBeDefined();
		reporter.onTestRunEnd();
		expect(timer.tick).toBeUndefined();
	});

	it("names a failing file at once and counts its failures", async () => {
		const { lines, reporter, at } = run(15_000);
		await reporter.onTestRunStart(specs(3));
		at(1_000);
		reporter.onTestModuleEnd(
			testModule("src/Broken.test.ts", ["passed", "failed"]),
		);
		expect(lines.slice(1)).toEqual(["[progress] FAILED src/Broken.test.ts"]);
		at(16_000);
		reporter.onTestModuleEnd(testModule("ok.test.ts", ["passed"]));
		expect(lines.at(-1)).toBe(
			"[progress] 2/3 files (66%) · tests 2 passed, 1 failed · 16s",
		);
	});

	it("starts its counts over for each run (watch mode reruns)", async () => {
		const { lines, reporter, at } = run(0);
		await reporter.onTestRunStart(specs(1));
		reporter.onTestModuleEnd(testModule("a.test.ts", ["passed"]));
		at(0);
		await reporter.onTestRunStart(specs(1));
		reporter.onTestModuleEnd(testModule("a.test.ts", ["passed"]));
		expect(lines.at(-1)).toBe(
			"[progress] 1/1 files (100%) · tests 1 passed · 0s",
		);
	});
});

describe("ClassicyVitestProgressReporter beside dot", () => {
	it("ends dot's open line before its own", async () => {
		const { lines, reporter, at } = run(0);
		await reporter.onTestRunStart(specs(2));
		reporter.onTestCaseResult({
			result: () => ({ state: "passed" }),
		} as never);
		at(1_000);
		reporter.onTestModuleEnd(testModule("a.test.ts", ["passed"]));
		at(2_000);
		reporter.onTestModuleEnd(testModule("b.test.ts", ["passed"]));
		expect(lines.slice(1)).toEqual([
			"\n[progress] 1/2 files (50%) · tests 1 passed · 1s",
			"[progress] 2/2 files (100%) · tests 2 passed · 2s",
		]);
	});

	it("counts only this shard's files under --shard", async () => {
		const { lines, reporter } = run();
		const shard = (files: TestSpecification[]) => files.slice(0, 3);
		reporter.onInit({
			config: {
				shard: { index: 1, count: 4 },
				sequence: {
					sequencer: class {
						shard = shard;
					},
				},
			},
		} as never);
		await reporter.onTestRunStart(specs(12));
		expect(lines).toEqual(["[progress] running 3 test files"]);
	});
});

describe("formatClassicyElapsed", () => {
	it("writes seconds, then minutes and seconds", () => {
		expect(formatClassicyElapsed(9_400)).toBe("9s");
		expect(formatClassicyElapsed(60_000)).toBe("1m0s");
		expect(formatClassicyElapsed(206_240)).toBe("3m26s");
	});
});
