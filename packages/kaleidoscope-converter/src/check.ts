import { drawFrameState } from "./models/drawFrame.ts";
import type { FrameState } from "./models/frame.ts";
import { differingPixels, fromPixels, type Image } from "./pixels.ts";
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

/**
 * The widths of the titles a frame is checked with in a content `width` wide.
 * An odd one has a place of its own: "Untitled" in the small system font is 47
 * pixels wide. One as wide as the content is cut to the room the bar has.
 */
const checkTitles = (width: number) => [FRAME_SIZES.title, 47, width];
const CUT_REASON = "a title too long for its bar is cut elsewhere";

/** How a part's model compares with Scriptoscope's drawing of the part. */
export interface Check {
	status: "exact" | "approximate";
	/**
	 * The pixels that differ, over all the sizes. A frame counts at each size
	 * with the title that shows more of them.
	 */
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
	/** Those of the titles that are not cut. */
	let differingWhole = 0;
	for (const [width, height] of CHECK_SIZES) {
		const contentHeight = samples.collapsed ? 0 : height;
		const counts = checkTitles(width).map((titleWidthPx) => {
			const { image, insets, titleRect } = samples.compose(width, height, {
				titleWidthPx,
			});
			const content = {
				x: insets.left,
				y: insets.top,
				w: width,
				h: contentHeight,
			};
			const drawn = drawFrameState(state, width, contentHeight, titleWidthPx);
			return differingPixels(drawn, image, [content, titleRect]);
		});
		differing += Math.max(...counts);
		differingWhole += Math.max(...counts.slice(0, -1));
	}
	const sideReason = [state.top, state.bottom, state.left, state.right].find(
		(side) => side?.approximate !== undefined,
	)?.approximate;
	const reason =
		sideReason ??
		(differing > 0 && differingWhole === 0 ? CUT_REASON : undefined);
	return {
		status: differing === 0 && reason === undefined ? "exact" : "approximate",
		differingPixels: differing,
		checkedSizes: CHECK_SIZES.map(([width, height]) => `${width}x${height}`),
		...(reason === undefined ? {} : { reason }),
	};
}

/** Why a part is `unchecked`. */
export const UNCHECKED_REASON =
	"Scriptoscope has no drawing to check it against";

/**
 * Compares a control's model with Scriptoscope's drawing at each size. `null`
 * when `compose` has no drawing for one of them: the part is then `unchecked`.
 */
export function checkDrawn(
	draw: (width: number, height: number) => Image,
	compose: (width: number, height: number) => Image | null,
	sizes: readonly (readonly [number, number])[],
): Check | null {
	let differing = 0;
	for (const [width, height] of sizes) {
		const composed = compose(width, height);
		if (!composed) return null;
		differing += differingPixels(draw(width, height), composed);
	}
	return {
		status: differing === 0 ? "exact" : "approximate",
		differingPixels: differing,
		checkedSizes: sizes.map(([width, height]) => `${width}x${height}`),
	};
}

type Pixels = { width: number; height: number; data: ArrayLike<number> };

/**
 * What a compositor of Scriptoscope's draws, or `null` when it fails: some of
 * them need a browser, and a scheme's art can be of any shape.
 */
export async function tryCompose(
	run: () => Pixels | Promise<Pixels>,
): Promise<Image | null> {
	try {
		return fromPixels(await run());
	} catch {
		return null;
	}
}
