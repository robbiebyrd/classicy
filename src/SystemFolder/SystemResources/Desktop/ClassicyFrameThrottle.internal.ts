/**
 * Applies values at most once per display frame, the latest one winning: the
 * first value pushed after a quiet frame is applied at once (so a drag's
 * first move shows without waiting), and any pushed while that frame is
 * still pending wait for it, only the last of them applied. With no
 * `requestAnimationFrame` (a non-browser host) every value is applied as it
 * comes.
 */
export type ClassicyFrameThrottle<T> = {
	/** A new value: applied now, or at the next frame when one is pending. */
	push: (value: T) => void;
	/** Applies a value still waiting for its frame, now, and stops waiting. */
	flush: () => void;
	/** Drops a value still waiting for its frame and stops waiting. */
	cancel: () => void;
};

export function createClassicyFrameThrottle<T>(
	apply: (value: T) => void,
): ClassicyFrameThrottle<T> {
	const frames =
		typeof requestAnimationFrame === "function" &&
		typeof cancelAnimationFrame === "function";
	let frame: number | null = null;
	let pending: { value: T } | null = null;
	const tick = () => {
		frame = null;
		if (!pending) return;
		const { value } = pending;
		pending = null;
		// This frame applies a value: the next one waits for the frame after.
		frame = requestAnimationFrame(tick);
		apply(value);
	};
	const stop = () => {
		if (frame !== null) cancelAnimationFrame(frame);
		frame = null;
	};
	return {
		push(value) {
			if (!frames) {
				apply(value);
				return;
			}
			if (frame !== null) {
				pending = { value };
				return;
			}
			frame = requestAnimationFrame(tick);
			apply(value);
		},
		flush() {
			stop();
			if (!pending) return;
			const { value } = pending;
			pending = null;
			apply(value);
		},
		cancel() {
			stop();
			pending = null;
		},
	};
}
