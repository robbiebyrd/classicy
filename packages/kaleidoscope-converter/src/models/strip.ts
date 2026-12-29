import {
	createImage,
	crop,
	differingPixels,
	type Image,
	paste,
} from "../pixels.ts";
import { drawFill, fillOf, layOver } from "./fills.ts";
import type { Fill } from "./frame.ts";

/** A bar of any length: two fixed ends, and a fill between them. */
export interface Strip {
	lead: Image;
	trail: Image;
	fill: Fill;
	axis: "x" | "y";
}

/** An image's place on a strip, from its start. */
const placeOn = (axis: "x" | "y", at: number): [x: number, y: number] =>
	axis === "x" ? [at, 0] : [0, at];

/**
 * Cuts a strip from its art. The ends are squares of the strip's thickness, or
 * shorter in an art that would leave nothing between them. The middle is tiled.
 */
export function stripFromArt(image: Image, axis: "x" | "y"): Strip {
	const { width, height } = image;
	const [length, thickness] = axis === "x" ? [width, height] : [height, width];
	const end = Math.max(0, Math.min(thickness, Math.floor((length - 1) / 2)));
	const cut = (from: number, to: number) =>
		crop(
			image,
			axis === "x"
				? { x: from, y: 0, w: to - from, h: height }
				: { x: 0, y: from, w: width, h: to - from },
		);
	return {
		lead: cut(0, end),
		trail: cut(length - end, length),
		fill: fillOf(cut(end, length - end), "tile", axis),
		axis,
	};
}

/** Draws a strip in memory, `length` pixels long. */
export function drawStrip(strip: Strip, length: number): Image {
	const { lead, trail, fill, axis } = strip;
	const along = (image: Image) => (axis === "x" ? image.width : image.height);
	const thickness = axis === "x" ? lead.height : lead.width;
	const drawn =
		axis === "x"
			? createImage(length, thickness)
			: createImage(thickness, length);
	const middle = Math.max(0, length - along(lead) - along(trail));
	const pasteAt = (image: Image, at: number) =>
		paste(drawn, image, ...placeOn(axis, at));
	pasteAt(drawFill(fill, middle, thickness, axis), along(lead));
	pasteAt(trail, length - along(trail));
	pasteAt(lead, 0);
	return drawn;
}

/**
 * Finds where `sprite` lies on `drawn` in Scriptoscope's `composed`: the place
 * along the axis that leaves the fewest different pixels, the first of several.
 */
export function placeSprite(
	drawn: Image,
	sprite: Image,
	composed: Image,
	axis: "x" | "y",
): { offset: number; differingPixels: number } {
	const room =
		axis === "x" ? drawn.width - sprite.width : drawn.height - sprite.height;
	const countAt = (offset: number) => {
		const placed = crop(drawn, { x: 0, y: 0, w: drawn.width, h: drawn.height });
		layOver(placed, sprite, ...placeOn(axis, offset));
		return differingPixels(placed, composed);
	};
	let best = { offset: 0, differingPixels: countAt(0) };
	for (let offset = 1; offset <= room; offset++) {
		const count = countAt(offset);
		if (count < best.differingPixels) best = { offset, differingPixels: count };
	}
	return best;
}
