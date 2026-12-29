import { fillOf } from "../../src/models/fills.ts";
import type { Fill, FillMode } from "../../src/models/frame.ts";
import { createImage } from "../../src/pixels.ts";

/** A fill of the page `show=fills`, at one length. */
export interface CheckFill {
	/** The value of its element's `data-check`. */
	name: string;
	fill: Fill;
	axis: "x" | "y";
	length: number;
}

/** The thickness of every fill of the page. */
export const FILL_THICKNESS = 3;

const LENGTHS = [7, 40, 41];
const PERIOD = 4;

/** A picture of four steps, no two alike, or of one color along the axis. */
function pictureOf(mode: FillMode, axis: "x" | "y"): Fill {
	const [width, height] =
		axis === "x" ? [PERIOD, FILL_THICKNESS] : [FILL_THICKNESS, PERIOD];
	const image = createImage(width, height);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const [along, across] = axis === "x" ? [x, y] : [y, x];
			const step = mode === "solid" ? 0 : along;
			image.data.set(
				[40 + 60 * step, 30 + 80 * across, 200 - 50 * step, 255],
				(y * width + x) * 4,
			);
		}
	return fillOf(image, mode, axis);
}

/**
 * Every fill mode at the lengths of `fills.test.ts`: `fill|<mode>|<length>`
 * along a row, and with `|y` after it down a column. The page draws them with
 * `fillLayer`, and the check with `drawFill`.
 */
export const CHECK_FILLS: readonly CheckFill[] = (
	["solid", "tile", "tile-end", "stretch"] as const
).flatMap((mode) =>
	(["x", "y"] as const).flatMap((axis) =>
		LENGTHS.map((length) => ({
			name: `fill|${mode}|${length}${axis === "y" ? "|y" : ""}`,
			fill: pictureOf(mode, axis),
			axis,
			length,
		})),
	),
);
