import type { Form } from "../parts.ts";
import { crop, type Image, paste } from "../pixels.ts";

/** Why a part drawn from the face of a form with a body pattern is `approximate`. */
export const BODY_PATTERN_REASON =
	"the body pattern is not drawn; the background color is used";

/**
 * An element's art as Kaleidoscope paints it, for `sliceFromRecord` to cut: the
 * corners whole, the edges between them as thick as the record's `side`, and
 * all the rest filled with the background color that the record points at. The
 * art's own middle is never drawn, and must not be: it holds the pixel that the
 * text's color is read from. An edge that is not tiled is the first step of the
 * art's, stretched.
 *
 * Art with no record, or whose background is clear, is given as it is. A body
 * pattern (`element.bodyPattern`) is not drawn: its background color is, and
 * the caller reports `BODY_PATTERN_REASON`.
 */
export function faceOf({ image, element }: Form): Image {
	const { slice, bgAnchor, colorSamples } = element;
	const color = colorSamples?.background?.displayRgb;
	if (!slice || !bgAnchor || !color) return image;
	const [x, y] = bgAnchor;
	if (!crop(image, { x, y, w: 1, h: 1 }).data[3]) return image;

	const { width, height } = image;
	const { corner, side, tile } = slice;
	const face = crop(image, { x: 0, y: 0, w: width, h: height });
	const isEnd = (at: number, length: number) =>
		at < corner || at >= length - corner;
	const depth = (at: number, length: number) => Math.min(at, length - 1 - at);
	for (let row = 0; row < height; row++)
		for (let column = 0; column < width; column++) {
			const [endColumn, endRow] = [isEnd(column, width), isEnd(row, height)];
			if (endColumn && endRow) continue;
			const isEdge =
				(endColumn && depth(column, width) < side) ||
				(endRow && depth(row, height) < side);
			if (!isEdge) face.data.set([...color, 255], (row * width + column) * 4);
			else if (!tile) {
				const from = endRow ? { x: corner, y: row } : { x: column, y: corner };
				paste(face, crop(image, { ...from, w: 1, h: 1 }), column, row);
			}
		}
	return face;
}
