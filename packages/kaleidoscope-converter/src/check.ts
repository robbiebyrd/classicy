import { drawFrameState } from "./models/drawFrame.ts";
import type { FrameState } from "./models/frame.ts";
import { differingPixels, type Image, type Rect } from "./pixels.ts";
import { contentSize, FRAME_SIZES, type FrameSamples } from "./sample.ts";
import { fromDrawing } from "./screenColors.ts";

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
 * The widths of the titles a frame is checked with at each size. An odd one has
 * a place of its own: "Untitled" in the small system font is 47 pixels wide.
 */
const CHECK_TITLES = [FRAME_SIZES.title, 47];
const CUT_REASON = "a title that fills its bar is cut elsewhere";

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
 * did not fit makes the frame approximate whatever the count. `draw` is for a
 * window that is not drawn as its frame alone, and `textRect` for a title's
 * text that such a drawing has at a place of its own.
 */
export function checkFrameState(
	state: FrameState,
	samples: FrameSamples,
	draw: (
		contentWidth: number,
		contentHeight: number,
		titleWidth: number,
	) => Image = (w, h, titleWidth) => drawFrameState(state, w, h, titleWidth),
	textRect?: Rect,
): Check {
	let differing = 0;
	/** Those of the titles that leave some of the bar free. */
	let differingShort = 0;
	for (const [width, height] of CHECK_SIZES) {
		const [w, h] = contentSize(samples, width, height);
		const countWith = (titleWidthPx: number) => {
			const { image, insets, titleRect } = samples.compose(w, h, {
				titleWidthPx,
			});
			const content = { x: insets.left, y: insets.top, w, h };
			const masks = [content, titleRect, ...(textRect ? [textRect] : [])];
			return differingPixels(draw(w, h, titleWidthPx), image, masks);
		};
		const short = Math.max(...CHECK_TITLES.map(countWith));
		// A title as wide as the content is cut to the room its bar has. One of
		// just that width can still be cut, by a scheme that centers it first.
		// One that is collapsed in its width shows no title to cut.
		const cut = () => {
			const { titleRect } = samples.compose(w, h, { titleWidthPx: width });
			return [width, titleRect.w].map(countWith);
		};
		differing += Math.max(short, ...(w > 0 ? cut() : []));
		differingShort += short;
	}
	const sideReason = [state.top, state.bottom, state.left, state.right].find(
		(side) => side?.approximate !== undefined,
	)?.approximate;
	const reason =
		sideReason ??
		(differing > 0 && differingShort === 0 ? CUT_REASON : undefined);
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
 * Why a part of these forms is `unchecked`. Kaleidoscope cut a picture that has
 * no slice record of its own by a default one, whose values are not known.
 */
export const uncheckedReason = (
	forms: readonly { element: { slice?: unknown } }[],
): string =>
	forms.every(({ element }) => element.slice)
		? UNCHECKED_REASON
		: `${UNCHECKED_REASON}; its art does not say how it is cut, so it is stretched whole`;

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
		return fromDrawing(await run());
	} catch {
		return null;
	}
}
