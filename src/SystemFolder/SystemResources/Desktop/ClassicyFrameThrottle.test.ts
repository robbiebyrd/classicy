import { afterEach, describe, expect, it, vi } from "vitest";
import { createClassicyFrameThrottle } from "@/SystemFolder/SystemResources/Desktop/ClassicyFrameThrottle.internal";

describe("createClassicyFrameThrottle", () => {
	let frames: (FrameRequestCallback | null)[] = [];
	const runFrame = () => {
		const due = frames;
		frames = [];
		for (const callback of due) callback?.(0);
	};
	const useFrames = () => {
		frames = [];
		vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
			frames.push(cb);
			return frames.length;
		});
		vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
			frames[id - 1] = null;
		});
	};
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("applies the first value at once and the latest of a frame at the frame", () => {
		useFrames();
		const apply = vi.fn();
		const throttle = createClassicyFrameThrottle<number>(apply);
		throttle.push(1);
		throttle.push(2);
		throttle.push(3);
		expect(apply.mock.calls).toEqual([[1]]);
		runFrame();
		expect(apply.mock.calls).toEqual([[1], [3]]);
		// The frame that applied 3 holds the next value for the one after.
		throttle.push(4);
		expect(apply).toHaveBeenCalledTimes(2);
		runFrame();
		expect(apply.mock.calls.at(-1)).toEqual([4]);
		// A quiet frame: the next value is applied at once.
		runFrame();
		throttle.push(5);
		expect(apply.mock.calls.at(-1)).toEqual([5]);
	});

	it("flushes a waiting value, or drops it on cancel", () => {
		useFrames();
		const apply = vi.fn();
		const throttle = createClassicyFrameThrottle<number>(apply);
		throttle.push(1);
		throttle.push(2);
		throttle.flush();
		expect(apply.mock.calls).toEqual([[1], [2]]);
		runFrame();
		expect(apply).toHaveBeenCalledTimes(2);
		throttle.push(3);
		throttle.push(4);
		throttle.cancel();
		runFrame();
		expect(apply.mock.calls).toEqual([[1], [2], [3]]);
	});

	it("applies every value without animation frames", () => {
		vi.stubGlobal("requestAnimationFrame", undefined);
		try {
			const apply = vi.fn();
			const throttle = createClassicyFrameThrottle<number>(apply);
			throttle.push(1);
			throttle.push(2);
			expect(apply.mock.calls).toEqual([[1], [2]]);
		} finally {
			vi.unstubAllGlobals();
		}
	});
});
