// A Vitest reporter that prints the run's progress as whole lines, for CI.
//
// CI runs Vitest with the `dot` reporter (vitest.config.ts), whose dots are
// one line with no newline until the run ends. GitHub Actions shows a log
// line only once its newline arrives, so a shard's log said nothing for its
// whole run (shard 1: 3.5 minutes), then printed every dot at once. This
// reporter writes, beside `dot`:
//
// - a line when the run starts (how many test files this shard runs);
// - a progress line every `intervalMs` (15 s): files done of the total,
//   the tests passed, failed and skipped so far, and the time since the
//   start. A file finishing writes it once the interval has passed, and a
//   timer writes it when no file has finished for an interval (a long file,
//   a lull), so the log is never silent longer than that;
// - a line at once for each test file that fails, naming it, so a failure
//   is in the log while the rest of the shard runs (`dot` and
//   `github-actions` still report its details at the end);
// - a last progress line when the final file finishes.
//
// It prints nothing else: `dot` keeps the summary and the failures' details.
//
// Two things it does for `dot`'s sake. Under `--shard` Vitest hands
// `onTestRunStart` every test file and cuts the shard later, in its pool, so
// the reporter cuts the list the same way, with the configured sequencer's
// `shard()`, to count only this shard's files. And `dot` leaves its line open
// (one character per test, no newline), so a progress line starts with a
// newline whenever a test has finished since the last line, rather than being
// glued to the end of the dots.

import type {
	Reporter,
	TestCase,
	TestModule,
	TestRunEndReason,
	TestSpecification,
	Vitest,
} from "vitest/node";

export type ClassicyVitestProgressOptions = {
	/** The least time between two progress lines, in ms. */
	intervalMs?: number;
	/** Where each line goes (a newline is added). */
	write?: (line: string) => void;
	/** The clock, in ms. */
	now?: () => number;
	/**
	 * Calls `tick` every `ms` until the returned function is called. By
	 * default a `setInterval` that never keeps the process alive.
	 */
	every?: (tick: () => void, ms: number) => () => void;
};

const everyInterval = (tick: () => void, ms: number): (() => void) => {
	const timer = setInterval(tick, ms);
	timer.unref?.();
	return () => clearInterval(timer);
};

/** `75s` as `1m15s`, `9s` as `9s`. */
export const formatClassicyElapsed = (ms: number): string => {
	const seconds = Math.floor(ms / 1000);
	const minutes = Math.floor(seconds / 60);
	return minutes > 0 ? `${minutes}m${seconds % 60}s` : `${seconds}s`;
};

export class ClassicyVitestProgressReporter implements Reporter {
	private readonly intervalMs: number;
	private readonly write: (line: string) => void;
	private readonly now: () => number;
	private readonly every: (tick: () => void, ms: number) => () => void;
	/** Stops the timer, while a run is going. */
	private stopTimer?: () => void;
	private total = 0;
	private done = 0;
	private passed = 0;
	private failed = 0;
	private skipped = 0;
	private startedAt = 0;
	private lastLineAt = 0;
	private vitest?: Vitest;
	/** A test finished since the last line: `dot`'s line is open. */
	private lineOpen = false;

	constructor({
		intervalMs = 15_000,
		write = (line) => process.stdout.write(`${line}\n`),
		now = Date.now,
		every = everyInterval,
	}: ClassicyVitestProgressOptions = {}) {
		this.intervalMs = intervalMs;
		this.write = write;
		this.now = now;
		this.every = every;
	}

	onInit(vitest: Vitest): void {
		this.vitest = vitest;
	}

	async onTestRunStart(
		specifications: ReadonlyArray<TestSpecification>,
	): Promise<void> {
		this.total = (await this.shardOf(specifications)).length;
		this.done = this.passed = this.failed = this.skipped = 0;
		this.lineOpen = false;
		this.startedAt = this.lastLineAt = this.now();
		this.write(`[progress] running ${this.total} test files`);
		this.stopTimer?.();
		this.stopTimer =
			this.intervalMs > 0 && this.total > 0
				? this.every(() => this.tick(), this.intervalMs)
				: undefined;
	}

	onTestRunEnd(
		_modules?: ReadonlyArray<TestModule>,
		_errors?: ReadonlyArray<unknown>,
		_reason?: TestRunEndReason,
	): void {
		this.stop();
	}

	onTestCaseResult(testCase: TestCase): void {
		if (testCase.result().state !== "pending") this.lineOpen = true;
	}

	onTestModuleEnd(testModule: TestModule): void {
		this.done++;
		for (const test of testModule.children.allTests()) {
			const state = test.result().state;
			if (state === "passed") this.passed++;
			else if (state === "failed") this.failed++;
			else if (state === "skipped") this.skipped++;
		}
		if (testModule.state() === "failed")
			this.line(`[progress] FAILED ${testModule.relativeModuleId}`);
		const at = this.now();
		if (this.done >= this.total || at - this.lastLineAt >= this.intervalMs) {
			this.lastLineAt = at;
			this.line(this.progressLine(at));
		}
		if (this.done >= this.total) this.stop();
	}

	/** The timer's: a line once an interval has passed with none. */
	private tick(): void {
		const at = this.now();
		if (at - this.lastLineAt < this.intervalMs) return;
		this.lastLineAt = at;
		this.line(this.progressLine(at));
	}

	private stop(): void {
		this.stopTimer?.();
		this.stopTimer = undefined;
	}

	/** The files this run runs: under `--shard`, this shard's alone. */
	private async shardOf(
		specifications: ReadonlyArray<TestSpecification>,
	): Promise<ReadonlyArray<TestSpecification>> {
		const config = this.vitest?.config;
		if (!this.vitest || !config?.shard) return specifications;
		const Sequencer = config.sequence.sequencer;
		return new Sequencer(this.vitest).shard([...specifications]);
	}

	private line(text: string): void {
		this.write(this.lineOpen ? `\n${text}` : text);
		this.lineOpen = false;
	}

	private progressLine(at: number): string {
		const percent =
			this.total > 0 ? Math.floor((this.done / this.total) * 100) : 100;
		const counts = [
			`${this.passed} passed`,
			...(this.failed > 0 ? [`${this.failed} failed`] : []),
			...(this.skipped > 0 ? [`${this.skipped} skipped`] : []),
		].join(", ");
		return `[progress] ${this.done}/${this.total} files (${percent}%) · tests ${counts} · ${formatClassicyElapsed(at - this.startedAt)}`;
	}
}
