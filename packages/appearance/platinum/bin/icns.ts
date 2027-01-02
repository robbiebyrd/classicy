// Reads a Mac OS 8.5 icon family (an `icns` resource) and decodes its 32-pixel
// 32-bit image with its 8-bit mask, as Icon Services draws it. A dev tool, not
// shipped: bin/export-85-icons.mjs runs it.
//
// A family is the four bytes `icns` and a big-endian length of the whole, then
// its elements: a four-character type, a length that counts its own 8 bytes,
// and the data.

const SIZE = 32;
const PIXELS = SIZE * SIZE;
const HEAD = 8;

/** The four-character type and the length at `at`. */
const readHead = (data: Uint8Array, at: number) => ({
	type: String.fromCharCode(...data.subarray(at, at + 4)),
	length: new DataView(data.buffer, data.byteOffset + at + 4, 4).getUint32(0),
});

/**
 * An icon family's elements by their four-character type. Throws for data that
 * does not start with `icns`, or whose element runs past the end.
 */
export function readIcnsElements(data: Uint8Array): Map<string, Uint8Array> {
	const family = data.length < HEAD ? null : readHead(data, 0);
	if (family?.type !== "icns") throw new Error("not an icon family");
	if (family.length > data.length)
		throw new Error("the icon family runs past the end of its data");
	const elements = new Map<string, Uint8Array>();
	let at = HEAD;
	while (at < family.length) {
		if (at + HEAD > family.length)
			throw new Error(`the element at byte ${at} runs past the end`);
		const { type, length } = readHead(data, at);
		if (length < HEAD || at + length > family.length)
			throw new Error(`the element at byte ${at} runs past the end`);
		elements.set(type, data.subarray(at + HEAD, at + length));
		at += length;
	}
	return elements;
}

/**
 * Unpacks `il32`'s three channels, each packed on its own, into the red, green
 * and blue bytes of `pixels`. A control byte under 128 is followed by that many
 * plus one literal bytes, any other by one byte, repeated the control byte
 * minus 125 times.
 */
function unpackChannels(data: Uint8Array, pixels: Uint8Array): void {
	let at = 0;
	for (let channel = 0; channel < 3; channel++) {
		let pixel = 0;
		while (pixel < PIXELS) {
			const control = data[at++];
			const literal = control < 128;
			const count = literal ? control + 1 : control - 125;
			const end = at + (literal ? count : 1);
			// Past the data's end `control` is undefined, and `end` not a number.
			if (!(end <= data.length) || pixel + count > PIXELS)
				throw new Error("the packed image does not hold three whole channels");
			for (let i = 0; i < count; i++)
				pixels[(pixel + i) * 4 + channel] = data[literal ? at + i : at];
			at = end;
			pixel += count;
		}
	}
}

/**
 * The family's 32 by 32 image as RGBA: `il32`, with `l8mk` as its alpha. Null
 * when either element is missing.
 */
export function decodeIcnsImage(
	elements: Map<string, Uint8Array>,
): { width: number; height: number; pixels: Uint8Array } | null {
	const image = elements.get("il32");
	const mask = elements.get("l8mk");
	if (!image || !mask) return null;
	if (mask.length !== PIXELS)
		throw new Error(`the mask holds ${mask.length} bytes, not ${PIXELS}`);
	const pixels = new Uint8Array(PIXELS * 4);
	if (image.length === PIXELS * 4)
		// Not packed: four bytes a pixel, the first unused.
		for (let i = 0; i < PIXELS; i++)
			pixels.set(image.subarray(i * 4 + 1, i * 4 + 4), i * 4);
	else unpackChannels(image, pixels);
	for (let i = 0; i < PIXELS; i++) pixels[i * 4 + 3] = mask[i];
	return { width: SIZE, height: SIZE, pixels };
}
