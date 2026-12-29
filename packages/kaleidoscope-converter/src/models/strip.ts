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
	/** The length of an end's outer arrow, where each end holds a pair. */
	outer?: number;
}

/** A strip's arrows, each twin beside the arrow of the other direction. */
export interface Arrows {
	start: Image;
	endTwin?: Image;
	startTwin?: Image;
	end: Image;
}

/** How long an image is along a strip. */
export const lengthAlong = (
	{ width, height }: Image,
	axis: "x" | "y",
): number => (axis === "x" ? width : height);

/** An image's place on a strip, from its start. */
const placeOn = (axis: "x" | "y", at: number): [x: number, y: number] =>
	axis === "x" ? [at, 0] : [0, at];

/** The part of an image from one place along the axis to another. */
const cutAlong = (
	image: Image,
	axis: "x" | "y",
	from: number,
	to: number,
): Image =>
	crop(
		image,
		axis === "x"
			? { x: from, y: 0, w: to - from, h: image.height }
			: { x: 0, y: from, w: image.width, h: to - from },
	);

/**
 * Cuts a strip from its art. The ends are squares of the strip's thickness, or
 * shorter in an art that would leave nothing between them. The middle is tiled.
 *
 * With a count of two, each end is long enough for a pair of arrows. The outer
 * one is a pixel shorter than the strip is thick, the cell Kaleidoscope cuts
 * for an arrow, and the inner one has the rest of the end. In an art too short
 * for that the outer one is half of the end, so that both have a picture.
 */
export function stripFromArt(
	image: Image,
	axis: "x" | "y",
	arrowsPerEnd: 1 | 2 = 1,
): Strip {
	const length = lengthAlong(image, axis);
	const thickness = lengthAlong(image, axis === "x" ? "y" : "x");
	const end = Math.max(
		0,
		Math.min(arrowsPerEnd * thickness, Math.floor((length - 1) / 2)),
	);
	const cut = (from: number, to: number) => cutAlong(image, axis, from, to);
	return {
		lead: cut(0, end),
		trail: cut(length - end, length),
		fill: fillOf(cut(end, length - end), "tile", axis),
		axis,
		...(arrowsPerEnd === 2 && {
			outer: Math.min(thickness - 1, Math.floor(end / 2)),
		}),
	};
}

/** The pictures of a strip's arrows; no twins where an end holds one arrow. */
export function arrowsOf({ lead, trail, axis, outer }: Strip): Arrows {
	if (outer === undefined) return { start: lead, end: trail };
	const [leadLength, trailLength] = [lead, trail].map((end) =>
		lengthAlong(end, axis),
	);
	const inner = trailLength - outer;
	return {
		start: cutAlong(lead, axis, 0, outer),
		endTwin: cutAlong(lead, axis, outer, leadLength),
		startTwin: cutAlong(trail, axis, 0, inner),
		end: cutAlong(trail, axis, inner, trailLength),
	};
}

/** Two images, one after the other along the axis. */
function joined(first: Image, second: Image, axis: "x" | "y"): Image {
	const at = lengthAlong(first, axis);
	const length = at + lengthAlong(second, axis);
	const drawn =
		axis === "x"
			? createImage(length, first.height)
			: createImage(first.width, length);
	paste(drawn, first, 0, 0);
	paste(drawn, second, ...placeOn(axis, at));
	return drawn;
}

/** The strip with these arrows, which must all be as thick as it is. */
export function withArrows(strip: Strip, arrows: Arrows): Strip {
	const { start, endTwin, startTwin, end } = arrows;
	const { fill, axis } = strip;
	if (!endTwin || !startTwin) return { lead: start, trail: end, fill, axis };
	return {
		lead: joined(start, endTwin, axis),
		trail: joined(startTwin, end, axis),
		fill,
		axis,
		outer: lengthAlong(start, axis),
	};
}

/** Draws a strip in memory, `length` pixels long. */
export function drawStrip(strip: Strip, length: number): Image {
	const { lead, trail, fill, axis } = strip;
	const along = (image: Image) => lengthAlong(image, axis);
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
