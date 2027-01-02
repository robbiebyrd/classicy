/** The CRC that StuffIt has: CRC-16, polynomial 0x8005 reflected, from 0. */
function crcArc(bytes: Uint8Array): number {
	let crc = 0;
	for (const byte of bytes) {
		crc ^= byte;
		for (let bit = 0; bit < 8; bit++)
			crc = crc & 1 ? (crc >> 1) ^ 0xa001 : crc >> 1;
	}
	return crc;
}

export interface StuffItEntry {
	/** One byte a character: "\x8e" is an "é" in Mac OS's Roman encoding. */
	name: string;
	resourceFork: Uint8Array;
	/** The compression method the entry claims: 0, stored, unless given. */
	method?: number;
}

/**
 * A StuffIt file (the format before StuffIt 5) of schemes that are stored and
 * not compressed, for the tests.
 */
export function stuffIt(entries: StuffItEntry[]): Uint8Array {
	const parts = entries.map(({ name, resourceFork, method = 0 }) => {
		const header = new Uint8Array(112);
		const view = new DataView(header.buffer);
		header[0] = method;
		header[2] = name.length;
		header.set(Buffer.from(name, "latin1"), 3);
		header.set(Buffer.from("ColrAcid"), 66);
		view.setUint32(84, resourceFork.length);
		view.setUint32(92, resourceFork.length);
		view.setUint16(100, crcArc(resourceFork));
		view.setUint16(110, crcArc(header.subarray(0, 110)));
		return Buffer.concat([header, resourceFork]);
	});
	const file = Buffer.concat([new Uint8Array(22), ...parts]);
	file.write("SIT!", 0);
	file.writeUInt16BE(entries.length, 4);
	file.writeUInt32BE(file.length, 6);
	file.write("rLau", 10);
	file[14] = 1;
	return Uint8Array.from(file);
}
