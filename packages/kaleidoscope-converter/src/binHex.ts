import { MAX_FORK_BYTES } from "./fork.ts";
import { SchemeReadError } from "./schemeReadError.ts";

/** The file inside a BinHex file. */
export interface BinHexFile {
	name: string;
	/** The file's type and creator, four characters as one big-endian number. */
	type: number;
	creator: number;
	dataFork: Uint8Array;
	resourceFork: Uint8Array;
}

/** The start of the line that every BinHex 4.0 file has before its data. */
const FIRST_LINE = "(This file must be converted with BinHex";

/** How far into a file that line is looked for: a mail's headers go before. */
const FIRST_LINE_WITHIN = 65_536;

/** The characters of the data, each for six bits. */
const DIGITS =
	"!\"#$%&'()*+,-012345689@ABCDEFGHIJKLMNPQRSTUVXYZ[`abcdefhijklmpqr";
const BLANK = 64;
const END = 65;
const UNKNOWN = 66;

/** What each byte of the text is: a digit's value, or one of the above. */
const MEANING = new Uint8Array(256).fill(UNKNOWN);
for (let i = 0; i < DIGITS.length; i++) MEANING[DIGITS.charCodeAt(i)] = i;
for (const blank of "\t\n\r ") MEANING[blank.charCodeAt(0)] = BLANK;
MEANING[":".charCodeAt(0)] = END;

/** After a byte: how many times the byte stands, or 0 for this byte itself. */
const RUN = 0x90;

const unreadable = (reason: string): SchemeReadError =>
	new SchemeReadError(
		"unreadable-archive",
		`The BinHex file cannot be read: ${reason}.`,
	);

/** CRC-16, polynomial 0x1021, from 0. */
function crc16(bytes: Uint8Array): number {
	let crc = 0;
	for (const byte of bytes) {
		crc ^= byte << 8;
		for (let bit = 0; bit < 8; bit++)
			crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
	}
	return crc;
}

/** The bytes that the text stands for, one at a time, with their runs. */
class Stream {
	readonly #text: Uint8Array;
	#at: number;
	#bits = 0;
	#bitCount = 0;
	#last = -1;
	/** How many more times the last byte stands. */
	#more = 0;

	constructor(text: Uint8Array, at: number) {
		this.#text = text;
		this.#at = at;
	}

	#digit(): number {
		while (this.#at < this.#text.length) {
			const meaning = MEANING[this.#text[this.#at++]];
			if (meaning < BLANK) return meaning;
			if (meaning === END) break;
			if (meaning === UNKNOWN)
				throw unreadable("it holds a character that BinHex does not use");
		}
		throw unreadable("it ends too early");
	}

	#packed(): number {
		while (this.#bitCount < 8) {
			this.#bits = ((this.#bits << 6) | this.#digit()) & 0x3fff;
			this.#bitCount += 6;
		}
		this.#bitCount -= 8;
		return (this.#bits >> this.#bitCount) & 0xff;
	}

	#byte(): number {
		// A loop: a run of one adds nothing, and any number of them can follow.
		while (this.#more === 0) {
			const byte = this.#packed();
			if (byte !== RUN) {
				this.#last = byte;
				return byte;
			}
			const count = this.#packed();
			if (count === 0) {
				this.#last = RUN;
				return RUN;
			}
			if (this.#last < 0) throw unreadable("it starts with a run of no byte");
			this.#more = count - 1;
		}
		this.#more--;
		return this.#last;
	}

	/** The next `length` bytes, a length the caller has checked. */
	take(length: number): Uint8Array {
		const bytes = new Uint8Array(length);
		for (let i = 0; i < length; i++) bytes[i] = this.#byte();
		return bytes;
	}

	/** Reads the checksum that follows `bytes`. */
	check(bytes: Uint8Array, name: string): void {
		const [high, low] = this.take(2);
		if (((high << 8) | low) !== crc16(bytes))
			throw unreadable(`its ${name} does not match its checksum`);
	}
}

/**
 * Where a BinHex file's data starts: after the first colon that only blanks
 * separate from a line's start, or from the ")" of BinHex's own first line.
 * `null` for bytes that are no BinHex.
 */
function dataStart(bytes: Uint8Array): number | null {
	const head = Buffer.from(bytes.subarray(0, FIRST_LINE_WITHIN)).toString(
		"latin1",
	);
	const line = head.indexOf(FIRST_LINE);
	// A zero byte is in no text: such a file only has the line inside it.
	if (line < 0 || head.lastIndexOf("\0", line) >= 0) return null;
	let inFirstLine = true;
	let canStart = false;
	for (let at = line + FIRST_LINE.length; at < bytes.length; at++) {
		const byte = bytes[at];
		if (canStart && MEANING[byte] === END) return at + 1;
		if (byte === 0x0a || byte === 0x0d) {
			inFirstLine = false;
			canStart = true;
		} else if (MEANING[byte] !== BLANK) canStart = inFirstLine && byte === 0x29;
	}
	throw unreadable("it holds no data");
}

/**
 * The file inside a BinHex 4.0 file, or `null` for bytes that are no BinHex.
 * Throws a `SchemeReadError` for one that is damaged or too large.
 *
 * The vendored decoder reads BinHex too, but it fails on a file whose data fork
 * is empty, as a scheme's is.
 */
export function decodeBinHex(bytes: Uint8Array): BinHexFile | null {
	const start = dataStart(bytes);
	if (start === null) return null;
	const stream = new Stream(bytes, start);

	// The name's length and the name; a zero, the type, the creator, the flags
	// and the length of each fork.
	const nameLength = stream.take(1);
	if (nameLength[0] < 1 || nameLength[0] > 63)
		throw unreadable("its header is damaged");
	const name = stream.take(nameLength[0]);
	const rest = stream.take(19);
	stream.check(Buffer.concat([nameLength, name, rest]), "header");
	const header = new DataView(rest.buffer);
	const dataLength = header.getUint32(11);
	const resourceLength = header.getUint32(15);
	if (dataLength + resourceLength > MAX_FORK_BYTES)
		throw new SchemeReadError(
			"too-large",
			`The BinHex file holds more than the limit of ${MAX_FORK_BYTES} bytes.`,
		);

	const dataFork = stream.take(dataLength);
	stream.check(dataFork, "data fork");
	const resourceFork = stream.take(resourceLength);
	stream.check(resourceFork, "resource fork");
	return {
		name: new TextDecoder("macintosh").decode(name),
		type: header.getUint32(1),
		creator: header.getUint32(5),
		dataFork,
		resourceFork,
	};
}
