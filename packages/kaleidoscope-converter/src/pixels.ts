import { PNG } from "pngjs";

/** A picture in memory: RGBA, 8 bits a channel, rows from the top. */
export interface Image {
	width: number;
	height: number;
	data: Uint8ClampedArray;
}

/** A box in whole pixels, from an image's top left corner. */
export interface Rect {
	x: number;
	y: number;
	w: number;
	h: number;
}

/**
 * The most pixels an image may have, 2048 by 2048. A scheme file is untrusted,
 * and this is checked before the memory is taken.
 */
export const MAX_IMAGE_PIXELS = 4_194_304;

/**
 * A transparent image. A side may be 0. Throws a `RangeError` for a side that
 * is negative or not an integer, and for more than `MAX_IMAGE_PIXELS` pixels.
 */
export function createImage(width: number, height: number): Image {
	for (const side of [width, height]) {
		if (!Number.isInteger(side) || side < 0)
			throw new RangeError(`an image cannot be ${width} by ${height} pixels`);
	}
	if (width * height > MAX_IMAGE_PIXELS)
		throw new RangeError(
			`an image of ${width} by ${height} pixels is over the cap of ${MAX_IMAGE_PIXELS} pixels`,
		);
	return { width, height, data: new Uint8ClampedArray(width * height * 4) };
}

/**
 * A copy of another library's RGBA pixels, under the same cap. Throws a
 * `RangeError` when the data is not four values for each pixel.
 */
export function fromPixels(source: {
	width: number;
	height: number;
	data: ArrayLike<number>;
}): Image {
	const image = createImage(source.width, source.height);
	if (source.data.length !== image.data.length)
		throw new RangeError(
			`an image of ${source.width} by ${source.height} pixels needs ${image.data.length} values, not ${source.data.length}`,
		);
	image.data.set(source.data);
	return image;
}

/** The part of `image` inside `rect`, clipped to the image. */
export function crop(image: Image, rect: Rect): Image {
	const left = Math.max(0, rect.x);
	const top = Math.max(0, rect.y);
	const right = Math.min(image.width, rect.x + rect.w);
	const bottom = Math.min(image.height, rect.y + rect.h);
	const part = createImage(
		Math.max(0, right - left),
		Math.max(0, bottom - top),
	);
	paste(part, image, -left, -top);
	return part;
}

/**
 * Copies `source` into `target` with its top left corner at `x`, `y`, clipped
 * to the target. Nothing is blended: a clear pixel replaces what was there.
 */
export function paste(
	target: Image,
	source: Image,
	x: number,
	y: number,
): void {
	const left = Math.max(0, x);
	const right = Math.min(target.width, x + source.width);
	if (right <= left) return;
	const bottom = Math.min(target.height, y + source.height);
	for (let row = Math.max(0, y); row < bottom; row++) {
		const from = (row - y) * source.width;
		target.data.set(
			source.data.subarray((from + left - x) * 4, (from + right - x) * 4),
			(row * target.width + left) * 4,
		);
	}
}

/**
 * How many pixels differ, outside the masks. Two clear pixels are equal
 * whatever their color. Images of two sizes differ in every pixel of the
 * larger one, whatever the masks.
 */
export function differingPixels(
	a: Image,
	b: Image,
	masks: Rect[] = [],
): number {
	if (a.width !== b.width || a.height !== b.height)
		return Math.max(a.width * a.height, b.width * b.height);
	const masked = (x: number, y: number) =>
		masks.some(
			(mask) =>
				x >= mask.x &&
				x < mask.x + mask.w &&
				y >= mask.y &&
				y < mask.y + mask.h,
		);
	let count = 0;
	for (let y = 0; y < a.height; y++) {
		for (let x = 0; x < a.width; x++) {
			const i = (y * a.width + x) * 4;
			const same =
				a.data[i + 3] === b.data[i + 3] &&
				(a.data[i + 3] === 0 ||
					(a.data[i] === b.data[i] &&
						a.data[i + 1] === b.data[i + 1] &&
						a.data[i + 2] === b.data[i + 2]));
			if (!same && !masked(x, y)) count++;
		}
	}
	return count;
}

/** Whether two images have one size and look the same. */
export function equalImages(a: Image, b: Image): boolean {
	return (
		a.width === b.width && a.height === b.height && differingPixels(a, b) === 0
	);
}

/** The image as a PNG file, 8-bit RGBA: the same bytes for the same pixels. */
export function encodePng(image: Image): Uint8Array {
	const { width, height, data } = image;
	const png = new PNG({ width, height });
	png.data = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
	return PNG.sync.write(png);
}

/** The image as a `data:image/png;base64,` URI. */
export function dataUri(image: Image): string {
	return `data:image/png;base64,${Buffer.from(encodePng(image)).toString("base64")}`;
}
