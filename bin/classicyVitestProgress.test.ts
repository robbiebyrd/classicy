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
	const reporter = new ClassicyVitestProgressReporter({
		intervalMs,
		write: (line) => lines.push(line),
		now: () => time,
	});
	return {
		lines,
		reporter,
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
