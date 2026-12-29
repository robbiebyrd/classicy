import { createImage, crop, type Image, paste } from "../pixels.ts";
import type { Fill, FillMode } from "./frame.ts";

/**
 * Which step of a fill's picture shows at `at`, as CSS draws it. A stretched
 * picture is sampled at the centers of the page's pixels, which is where a
 * browser samples a pixelated image and Scriptoscope does not. A center on the
 * line between two steps shows the first of them, in Chromium and in Firefox.
 */
export const FILL_STEPS: Readonly<
	Record<FillMode, (at: number, period: number, length: number) => number>
> = {
	solid: () => 0,
	tile: (at, period) => at % period,
	"tile-end": (at, period, length) => period - 1 - ((length - 1 - at) % period),
	stretch: (at, period, length) =>
		Math.floor(((2 * at + 1) * period - 1) / (2 * length)),
};

/**
 * Draws a fill in memory as `fillLayer` has the page draw it: `length` pixels
 * along the axis and `thickness` across it. The picture keeps its own
 * thickness, cut at `thickness`, and the drawing is clear beyond it.
 */
export function drawFill(
	{ image, mode, period }: Fill,
	length: number,
	thickness: number,
	axis: "x" | "y",
): Image {
	const horizontal = axis === "x";
	const drawn = horizontal
		? createImage(length, thickness)
		: createImage(thickness, length);
	for (let at = 0; at < length; at++) {
		const step = FILL_STEPS[mode](at, period, length);
		if (horizontal)
			paste(
				drawn,
				crop(image, { x: step, y: 0, w: 1, h: image.height }),
				at,
				0,
			);
		else
			paste(drawn, crop(image, { x: 0, y: step, w: image.width, h: 1 }), 0, at);
	}
	return drawn;
}

/** Where a fill lies in its box, each a CSS length or percentage. */
export interface FillPlace {
	/** The `background-position` along the axis of a picture at its start. */
	start: string;
	/** The same for a picture that ends at the stretch's end. */
	end: string;
	/** The length of the stretch. Tiles run over the whole box all the same. */
	length: string;
	/** The `background-position` across the axis. */
	across: string;
}

/** The whole box, from its top left corner. */
const WHOLE_BOX: FillPlace = {
	start: "0",
	end: "100%",
	length: "100%",
	across: "0",
};

/** A fill as one layer of a `background`. `url` is its picture's `url()`. */
export function fillLayer(
	{ image, mode }: Fill,
	url: string,
	axis: "x" | "y",
	place: FillPlace = WHOLE_BOX,
): string {
	const inOrder = (along: string, across: string) =>
		axis === "x" ? `${along} ${across}` : `${across} ${along}`;
	const start = mode === "tile-end" ? place.end : place.start;
	const position = inOrder(start, place.across);
	if (mode === "tile" || mode === "tile-end")
		return `${url} ${position} repeat-${axis}`;
	const thickness = axis === "x" ? image.height : image.width;
	const size = inOrder(place.length, `${thickness}px`);
	return `${url} ${position} / ${size} no-repeat`;
}
