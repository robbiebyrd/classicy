// Find: All Files' live listing (finder round 7, finding 1): the first
// listing a moment after the first item, then at most a batch a listing,
// the rest on the next turns; the end and Stop list what is left.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ClassicyFindFileResult } from "@/SystemFolder/FindFile/ClassicyFindFileSearch";
import {
	CLASSICY_FIND_FILES_LISTING_DELAY_MS,
	createClassicyFindFilesLister,
} from "@/SystemFolder/FindFile/FindFilesListing.internal";

const item = (i: number) =>
	({ path: `Macintosh HD:${i}`, name: `${i}` }) as ClassicyFindFileResult;

describe("createClassicyFindFilesLister", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it("lists a moment after the first item, at most a batch a listing", () => {
		const lists: number[] = [];
		const lister = createClassicyFindFilesLister((l) => lists.push(l.length), {
			batch: 100,
		});
		for (let i = 0; i < 250; i++) lister.add(item(i));
		expect(lists).toEqual([]);
		vi.advanceTimersByTime(CLASSICY_FIND_FILES_LISTING_DELAY_MS);
		expect(lists).toEqual([100]);
		vi.advanceTimersToNextTimer();
		expect(lists).toEqual([100, 200]);
		vi.advanceTimersToNextTimer();
		expect(lists).toEqual([100, 200, 250]);
		// Caught up: the next item waits for the delay again.
		lister.add(item(250));
		vi.advanceTimersByTime(CLASSICY_FIND_FILES_LISTING_DELAY_MS - 1);
		expect(lists).toHaveLength(3);
		vi.advanceTimersByTime(1);
		expect(lists).toEqual([100, 200, 250, 251]);
	});

	it("hands each listing the first items found, in their order", () => {
		const lists: ClassicyFindFileResult[][] = [];
		const lister = createClassicyFindFilesLister((l) => lists.push(l), {
			batch: 2,
		});
		for (let i = 0; i < 3; i++) lister.add(item(i));
		vi.runAllTimers();
		expect(lists.map((l) => l.map((r) => r.name))).toEqual([
			["0", "1"],
			["0", "1", "2"],
		]);
	});

	it("lists a batch at once on a flush, the rest on the next turns, then runs its follow-up", () => {
		const lists: number[] = [];
		const then = vi.fn();
		const lister = createClassicyFindFilesLister((l) => lists.push(l.length), {
			batch: 100,
		});
		for (let i = 0; i < 150; i++) lister.add(item(i));
		lister.flush(then);
		// A batch at once, the rest on the next turn.
		expect(lists).toEqual([100]);
		expect(then).not.toHaveBeenCalled();
		vi.advanceTimersToNextTimer();
		expect(lists).toEqual([100, 150]);
		expect(then).toHaveBeenCalledTimes(1);
		// Nothing left: at once.
		const now = vi.fn();
		lister.flush(now);
		expect(now).toHaveBeenCalledTimes(1);
	});

	it("lists nothing once canceled", () => {
		const onList = vi.fn();
		const then = vi.fn();
		const lister = createClassicyFindFilesLister(onList);
		lister.add(item(0));
		lister.cancel();
		lister.add(item(1));
		lister.flush(then);
		vi.runAllTimers();
		expect(onList).not.toHaveBeenCalled();
		expect(then).not.toHaveBeenCalled();
	});
});
