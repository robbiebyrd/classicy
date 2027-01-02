import { crc16 } from "./macBinary.ts";

const DIGITS =
	"!\"#$%&'()*+,-012345689@ABCDEFGHIJKLMNPQRSTUVXYZ[`abcdefhijklmpqr";
const MARKER = 0x90;

/** Bytes as BinHex's text, 64 characters to a line, with its first line. */
export function binHexText(stream: Uint8Array): Uint8Array {
	let digits = "";
	for (let at = 0; at < stream.length; at += 3) {
		const [a, b = 0, c = 0] = stream.subarray(at, at + 3);
		const bits = (a << 16) | (b << 8) | c;
		const count = Math.min(stream.length - at, 3) + 1;
		for (let i = 0; i < count; i++)
			digits += DIGITS[(bits >> (18 - 6 * i)) & 63];
	}
	const lines = `:${digits}:`.match(/.{1,64}/g) as string[];
	return new TextEncoder().encode(
		`(This file must be converted with BinHex 4.0)\r\r${lines.join("\r")}\r`,
	);
}

/** Bytes with their runs shortened: a byte, the marker, how many in all. */
export function shortenRuns(bytes: Uint8Array): Uint8Array {
	const out: number[] = [];
	for (let at = 0; at < bytes.length; ) {
		const byte = bytes[at];
		let end = at + 1;
		while (end < bytes.length && bytes[end] === byte && end - at < 255) end++;
		out.push(byte);
		if (byte === MARKER) out.push(0);
		if (end - at > 3) out.push(MARKER, end - at);
		else end = at + 1;
		at = end;
	}
	return Uint8Array.from(out);
}

export interface BinHexParts {
	/** One byte a character: "\x8e" is an "é" in Mac OS's Roman encoding. */
	name?: string;
	type?: string;
	dataFork?: Uint8Array;
	resourceFork?: Uint8Array;
	/** The lengths the header claims, when they are not the forks'. */
	claims?: [data: number, resource: number];
}

/** The bytes a BinHex 4.0 file holds, before their runs are shortened. */
export function binHexStream(parts: BinHexParts): Uint8Array {
	const { name = "Scheme", type = "Colr" } = parts;
	const { dataFork = new Uint8Array(), resourceFork = new Uint8Array() } =
		parts;
	const header = new Uint8Array(name.length + 20);
	const view = new DataView(header.buffer);
	header.set(
		Buffer.from(
			`${String.fromCharCode(name.length)}${name}\0${type}Acid`,
			"latin1",
		),
	);
	const [data, resource] = parts.claims ?? [
		dataFork.length,
		resourceFork.length,
	];
	view.setUint32(name.length + 12, data);
	view.setUint32(name.length + 16, resource);
	return Uint8Array.from(
		Buffer.concat(
			[header, dataFork, resourceFork].flatMap((part) => {
				const sum = crc16(part);
				return [part, new Uint8Array([sum >> 8, sum & 255])];
			}),
		),
	);
}

/** A BinHex 4.0 file, for the tests. */
export const binHex = (parts: BinHexParts): Uint8Array =>
	binHexText(shortenRuns(binHexStream(parts)));
