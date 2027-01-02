/** The CRC of a MacBinary II header: CRC-16, polynomial 0x1021, from 0. */
export function crc16(bytes: Uint8Array): number {
	let crc = 0;
	for (const byte of bytes) {
		crc ^= byte << 8;
		for (let bit = 0; bit < 8; bit++)
			crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
	}
	return crc;
}

/**
 * A MacBinary II file with an empty data fork, for the tests. The name is at
 * most 63 ASCII characters; the type and the creator are four each.
 */
export function macBinary(
	name: string,
	type: string,
	creator: string,
	resourceFork: Uint8Array,
): Uint8Array {
	const file = new Uint8Array(128 + Math.ceil(resourceFork.length / 128) * 128);
	const view = new DataView(file.buffer);
	const ascii = new TextEncoder();
	file[1] = name.length;
	file.set(ascii.encode(name), 2);
	file.set(ascii.encode(type), 65);
	file.set(ascii.encode(creator), 69);
	view.setUint32(87, resourceFork.length);
	file[122] = 129;
	file[123] = 129;
	view.setUint16(124, crc16(file.subarray(0, 124)));
	file.set(resourceFork, 128);
	return file;
}
