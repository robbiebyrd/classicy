// Find: All Files' live listing (finder round 7, finding 1): the items a
// running search finds are listed as they come, the first a moment after
// the first is found, then a few times a second, each listing adding at
// most a batch of items, so no listing draws more new rows than one batch
// costs (at 30,000 items, a first listing of the 17,000 Chromium had found
// in its first 250 ms froze the page for 0.75 s). A listing that leaves
// items unlisted lists the next batch on the next turn of the event loop,
// and the search's end and Stop list what is left the same way, the first
// batch at once.
import type { ClassicyFindFileResult } from "@/SystemFolder/FindFile/ClassicyFindFileSearch";

/** How long after an item is found the list shows it, at the latest. */
export const CLASSICY_FIND_FILES_LISTING_DELAY_MS = 250;

/** The most items one listing adds. */
export const CLASSICY_FIND_FILES_LISTING_BATCH = 2000;

export type ClassicyFindFilesLister = {
	/** Every item found, listed or not, in the order found. */
	readonly found: readonly ClassicyFindFileResult[];
	/** An item found: listed within the delay. */
	add(result: ClassicyFindFileResult): void;
	/**
	 * Lists what is left: a batch at once, the rest a batch a turn, then
	 * runs `then` (at once when nothing is left).
	 */
	flush(then?: () => void): void;
	/** Lists nothing more. */
	cancel(): void;
};

/**
 * A lister that hands `onList` the items listed so far, each time the
 * first `n` items found, `n` growing by at most `batch` a listing.
 */
export const createClassicyFindFilesLister = (
	onList: (listed: ClassicyFindFileResult[]) => void,
	{
		delayMs = CLASSICY_FIND_FILES_LISTING_DELAY_MS,
		batch = CLASSICY_FIND_FILES_LISTING_BATCH,
	}: { delayMs?: number; batch?: number } = {},
): ClassicyFindFilesLister => {
	const found: ClassicyFindFileResult[] = [];
	let listed = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let cancelled = false;
	let then: (() => void) | undefined;
	let flushing = false;

	const schedule = (delay: number) => {
		if (timer === undefined) timer = setTimeout(list, delay);
	};
	const caughtUp = () => {
		const run = then;
		then = undefined;
		run?.();
	};
	function list() {
		timer = undefined;
		if (cancelled) return;
		listed = Math.min(found.length, listed + batch);
		onList(found.slice(0, listed));
		if (listed < found.length) schedule(0);
		else if (flushing) caughtUp();
	}

	return {
		found,
		add(result) {
			if (cancelled) return;
			found.push(result);
			schedule(flushing ? 0 : delayMs);
		},
		flush(next) {
			if (cancelled) return;
			flushing = true;
			then = next;
			if (listed >= found.length && timer === undefined) {
				caughtUp();
				return;
			}
			if (timer !== undefined) clearTimeout(timer);
			timer = undefined;
			list();
		},
		cancel() {
			cancelled = true;
			then = undefined;
			if (timer !== undefined) clearTimeout(timer);
			timer = undefined;
		},
	};
};
