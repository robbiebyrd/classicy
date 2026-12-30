import { describe, expect, it } from "vitest";
import { decodeBinHex } from "./binHex.ts";
import { MAX_FORK_BYTES } from "./fork.ts";
import { SchemeReadError } from "./schemeReadError.ts";
import {
	type BinHexParts,
	binHex,
	binHexStream,
	binHexText,
	shortenRuns,
} from "./testing/binHex.ts";

const ascii = (text: string) => new TextEncoder().encode(text);
const latin1 = (text: string) => Uint8Array.from(Buffer.from(text, "latin1"));

/** Written by another encoder, Python 3.10's `binhex` module. */
const FROM_PYTHON = `(This file must be converted with BinHex 4.0)

:#%0KCSiJ-Li\`!%0[E(*"BfPN!*!)!6J5M\`!!3C!!N!"#HT$rHT!YN!#3!*!!N!#
3!'9ZC-5':
`;
const PYTHON_FORK = latin1(
	`A\x90\x90B${"z".repeat(300)}${"\x90".repeat(5)}end`,
);

function errorOf(file: Uint8Array): SchemeReadError {
	try {
		decodeBinHex(file);
	} catch (error) {
		if (error instanceof SchemeReadError) return error;
		throw error;
	}
	throw new Error("nothing was thrown");
}

describe("decodeBinHex", () => {
	it("reads another encoder's file: an empty data fork, runs, a Mac name", () => {
		const file = {
			name: "Café 2.0",
			type: 0x436f6c72,
			creator: 0x41636964,
			dataFork: new Uint8Array(),
			resourceFork: PYTHON_FORK,
		};
		expect(decodeBinHex(ascii(FROM_PYTHON))).toEqual(file);
		const mailed = `From: a: b\n:not this:\n\n${FROM_PYTHON}\nbye: all\n`;
		for (const text of [
			mailed,
			mailed.replaceAll("\n", "\r"),
			mailed.replaceAll("\n", "\r\n"),
		])
			expect(decodeBinHex(ascii(text))).toEqual(file);
	});

	it("reads a file whose data is indented, or starts on the first line", () => {
		const file = decodeBinHex(ascii(FROM_PYTHON));
		const note = "\nNote (see below) : this is no data:\n";
		for (const text of [
			FROM_PYTHON.replaceAll("\n", "\n "),
			FROM_PYTHON.replaceAll("\n", "\r\n \t "),
			FROM_PYTHON.replace("\n\n:", " :"),
			FROM_PYTHON.replace("\n\n:", "\t:"),
			FROM_PYTHON.replace("\n\n:", `${note}  :`),
		])
			expect(decodeBinHex(ascii(text)), text).toEqual(file);
	});

	it("reads both forks", () => {
		const dataFork = latin1("data\x90\x90\x90\x90\x90");
		const resourceFork = new Uint8Array(100_000).fill(7, 0, 50_000);
		expect(decodeBinHex(binHex({ dataFork, resourceFork }))).toMatchObject({
			name: "Scheme",
			dataFork,
			resourceFork,
		});
	});

	it("gives null for a file that is not BinHex", () => {
		for (const file of [
			new Uint8Array(),
			ascii("a text"),
			// The line is not at a text's start, but inside a binary file.
			latin1(`\0\0\x01\0${FROM_PYTHON}`),
			ascii(`${" ".repeat(70_000)}${FROM_PYTHON}`),
		])
			expect(decodeBinHex(file)).toBeNull();
	});

	it("refuses a file that ends too early, wherever it is cut", () => {
		const whole = FROM_PYTHON.lastIndexOf(":");
		const start = FROM_PYTHON.indexOf(":");
		for (let end = start + 1; end < whole - 1; end++) {
			const { code, message } = errorOf(ascii(FROM_PYTHON.slice(0, end)));
			expect({ end, code, message }).toEqual({
				end,
				code: "unreadable-archive",
				message: "The BinHex file cannot be read: it ends too early.",
			});
		}
		expect(errorOf(ascii(FROM_PYTHON.slice(0, start))).message).toBe(
			"The BinHex file cannot be read: it holds no data.",
		);
	});

	const parts: BinHexParts = {
		dataFork: ascii("data"),
		resourceFork: ascii("resource"),
	};
	it.each([
		["header", 3],
		["data fork", 30],
		["resource fork", 36],
	])("refuses a %s that does not match its checksum", (name, at) => {
		const stream = binHexStream(parts);
		stream[at] ^= 1;
		const { code, message } = errorOf(binHexText(stream));
		expect(code).toBe("unreadable-archive");
		expect(message).toBe(
			`The BinHex file cannot be read: its ${name} does not match its checksum.`,
		);
	});

	it.each([
		[
			"a character BinHex does not have",
			ascii(FROM_PYTHON.replace("KCS", "K~S")),
		],
		["a name of no length", binHex({ name: "" })],
		["a name over 63 bytes", binHex({ name: "a".repeat(64) })],
		["a run of nothing", binHexText(new Uint8Array([0x90, 5, 1, 2]))],
	])("refuses %s", (_, file) => {
		expect(errorOf(file).code).toBe("unreadable-archive");
	});

	it.each<[number, number]>([
		[0xffffffff, 0],
		[0, MAX_FORK_BYTES + 1],
		[0x80000000, 0x80000000],
		[MAX_FORK_BYTES / 2, MAX_FORK_BYTES / 2 + 1],
	])("refuses forks of %i and %i bytes by the header alone", (...claims) => {
		expect(errorOf(binHex({ claims })).code).toBe("too-large");
	});

	it("refuses a fork as large as the limit that is not there", () => {
		expect(errorOf(binHex({ claims: [0, MAX_FORK_BYTES] })).message).toBe(
			"The BinHex file cannot be read: it ends too early.",
		);
	});

	it("reads a long row of runs of one", () => {
		const stream = binHexStream({ resourceFork: ascii("end") });
		const runs = new Uint8Array(400_000).map((_, i) => (i % 2 ? 1 : 0x90));
		const file = binHexText(
			Uint8Array.from([stream[0], ...runs, ...stream.subarray(1)]),
		);
		expect(decodeBinHex(file)?.resourceFork).toEqual(ascii("end"));
	});

	it("reads or refuses a damaged file, and does nothing else", () => {
		const stream = shortenRuns(
			binHexStream({ resourceFork: PYTHON_FORK, dataFork: ascii("data") }),
		);
		let seed = 1;
		const random = (below: number) => {
			seed = (seed * 48_271) % 2_147_483_647;
			return seed % below;
		};
		let refused = 0;
		for (let run = 0; run < 3000; run++) {
			const damaged = stream.slice();
			for (let i = random(4); i >= 0; i--)
				damaged[random(damaged.length)] = random(256);
			try {
				decodeBinHex(binHexText(damaged));
			} catch (error) {
				expect(error).toBeInstanceOf(SchemeReadError);
				refused++;
			}
		}
		expect(refused).toBeGreaterThan(2900);
	});
});
