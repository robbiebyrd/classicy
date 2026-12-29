import { notAScheme, SchemeReadError } from "./schemeReadError.ts";

/**
 * The most a resource fork may hold, 32 MiB, with data that several resources
 * share counted once for each: every one of them is decoded.
 */
export const MAX_FORK_BYTES = 33_554_432;

/** The most resources a fork may list. */
export const MAX_RESOURCES = 16_384;

/** Where a plain fork's data starts. */
const DATA_AT = 256;

const viewOf = (bytes: Uint8Array): DataView =>
	new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

const tooLarge = (message: string): SchemeReadError =>
	new SchemeReadError("too-large", message);

/** A part of the file, which must lie inside it. */
function section(bytes: Uint8Array, at: number, length: number): Uint8Array {
	if (at + length > bytes.length)
		throw new RangeError("A part of the file lies outside it.");
	return bytes.subarray(at, at + length);
}

/** Refuses a map whose resources come to more than the limits. */
function checkResources(data: DataView, map: DataView): void {
	const types = map.getUint16(24);
	const typeCount = (map.getUint16(types) + 1) & 0xffff;
	let resources = 0;
	let total = 0;
	for (let type = 0; type < typeCount; type++) {
		const typeAt = types + 2 + 8 * type;
		const count = (map.getUint16(typeAt + 4) + 1) & 0xffff;
		const list = types + map.getUint16(typeAt + 6);
		resources += count;
		if (resources > MAX_RESOURCES)
			throw tooLarge(
				`The file lists more than the limit of ${MAX_RESOURCES} resources.`,
			);
		for (let i = 0; i < count; i++) {
			// The low three bytes: the first is the resource's attributes.
			const dataAt = map.getUint32(list + 12 * i + 4) & 0xffffff;
			const length = data.getUint32(dataAt);
			if (dataAt + 4 + length > data.byteLength)
				throw new RangeError("A resource lies outside the data.");
			total += 4 + length;
			if (total > MAX_FORK_BYTES)
				throw tooLarge(
					`The file's resources come to more than the limit of ${MAX_FORK_BYTES} bytes.`,
				);
		}
	}
}

/**
 * A copy of a scheme's resource fork in its plain form: the data at 256, the
 * map right after it, and nothing else in the header.
 *
 * A scheme file is untrusted. Scriptoscope decodes every picture before it
 * returns, so the resources are counted here first; and it guesses from the
 * first bytes whether a file is a container, so without the plain form it
 * could read a fork other than the one counted.
 */
export function plainFork(bytes: Uint8Array): Uint8Array {
	if (bytes.length > MAX_FORK_BYTES)
		throw tooLarge(
			`The resource fork is over the limit of ${MAX_FORK_BYTES} bytes.`,
		);
	try {
		const header = viewOf(bytes);
		const data = section(bytes, header.getUint32(0), header.getUint32(8));
		const map = section(bytes, header.getUint32(4), header.getUint32(12));
		checkResources(viewOf(data), viewOf(map));

		const plain = new Uint8Array(DATA_AT + data.length + map.length);
		const view = viewOf(plain);
		view.setUint32(0, DATA_AT);
		view.setUint32(4, DATA_AT + data.length);
		view.setUint32(8, data.length);
		view.setUint32(12, map.length);
		plain.set(data, DATA_AT);
		plain.set(map, DATA_AT + data.length);
		return plain;
	} catch (error) {
		// A read outside a part, by a view or by `section`.
		throw error instanceof RangeError ? notAScheme(error) : error;
	}
}
