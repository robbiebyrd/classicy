import { drawFrameState } from "./models/drawFrame.ts";
import type { FrameState } from "./models/frame.ts";
import { differingPixels } from "./pixels.ts";
import { FRAME_SIZES, type FrameSamples } from "./sample.ts";

/**
 * The content sizes a frame is checked at. No model is fitted at any of them.
 */
export const CHECK_SIZES: readonly (readonly [number, number])[] = [
	[405, 300],
	[521, 375],
	[200, 120],
	[640, 333],
];

/** How a part's model compares with Scriptoscope's drawing of the part. */
export interface Check {
	status: "exact" | "approximate";
	/** The pixels that differ, over all the sizes. */
	differingPixels: number;
	/** Each size as `<width>x<height>`. */
	checkedSizes: string[];
	/** Why the part is approximate, where more than the count is known. */
	reason?: string;
}

/**
 * Compares a frame's model with Scriptoscope's drawing at each of
 * `CHECK_SIZES`, outside the content area and the title's text. A side that
 * did not fit makes the frame approximate whatever the count.
 */
export function checkFrameState(
	state: FrameState,
	samples: FrameSamples,
): Check {
	let differing = 0;
	for (const [width, height] of CHECK_SIZES) {
		const { image, insets, titleRect } = samples.compose(width, height);
		const contentHeight = samples.collapsed ? 0 : height;
		const content = {
			x: insets.left,
			y: insets.top,
			w: width,
			h: contentHeight,
		};
		const drawn = drawFrameState(
			state,
			width,
			contentHeight,
			FRAME_SIZES.title,
		);
		differing += differingPixels(drawn, image, [content, titleRect]);
	}
	const reason = [state.top, state.bottom, state.left, state.right].find(
		(side) => side?.approximate !== undefined,
	)?.approximate;
	return {
		status: differing === 0 && reason === undefined ? "exact" : "approximate",
		differingPixels: differing,
		checkedSizes: CHECK_SIZES.map(([width, height]) => `${width}x${height}`),
		...(reason === undefined ? {} : { reason }),
	};
}
