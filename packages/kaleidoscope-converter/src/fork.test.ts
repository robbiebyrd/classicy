import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MAX_FORK_BYTES, MAX_RESOURCES, plainFork } from "./fork.ts";
import { readScheme, SchemeReadError } from "./read.ts";

const bytes = new Uint8Array(
	readFileSync(
		new URL(
			"../test/fixtures/scriptoscope-reference/scheme.rsrc",
			import.meta.url,
		),
	),
);

/** A fork whose resources of one type all stand at the same data. */
function sharedFork(data: Uint8Array, count: number, dataAt = 256): Uint8Array {
	const map = dataAt + 4 + data.length;
	const mapLength = 38 + 12 * count;
	const fork = new Uint8Array(map + mapLength);
	const view = new DataView(fork.buffer);
	view.setUint32(0, dataAt);
	view.setUint32(4, map);
	view.setUint32(8, 4 + data.length);
	view.setUint32(12, mapLength);
	view.setUint32(dataAt, data.length);
	fork.set(data, dataAt + 4);
	view.setUint16(map + 24, 28);
	view.setUint16(map + 26, mapLength);
	fork.set(new TextEncoder().encode("cicn"), map + 30);
	view.setUint16(map + 34, count - 1);
	view.setUint16(map + 36, 10);
	for (let i = 0; i < count; i++) {
		view.setInt16(map + 38 + 12 * i, i - 14_336);
		view.setUint16(map + 40 + 12 * i, 0xffff);
	}
	return fork;
}

function codeOf(run: () => unknown): string {
	try {
		run();
	} catch (error) {
		expect(error).toBeInstanceOf(SchemeReadError);
		return (error as SchemeReadError).code;
	}
	return "no error";
}

describe("plainFork", () => {
	it("gives a plain fork back byte for byte", () => {
		expect(plainFork(bytes)).toEqual(bytes);
	});

	it("puts the data at 256 and clears the bytes before it", () => {
		const plain = sharedFork(new Uint8Array([1, 2, 3]), 2);
		expect(plainFork(sharedFork(new Uint8Array([1, 2, 3]), 2, 400))).toEqual(
			plain,
		);
		// Scriptoscope would take this fork for a BinHex file and read another.
		const marked = plain.slice();
		marked.set(new TextEncoder().encode("BinHex 4.0 ::"), 100);
		expect(plainFork(marked)).toEqual(plain);
	});

	it("counts data that several resources share once for each", () => {
		const data = new Uint8Array(1_048_572);
		const most = Math.floor(MAX_FORK_BYTES / 1_048_576);
		expect(codeOf(() => plainFork(sharedFork(data, most)))).toBe("no error");
		expect(codeOf(() => plainFork(sharedFork(data, most + 1)))).toBe(
			"too-large",
		);
	});

	it("refuses more resources than a scheme can use", () => {
		const none = new Uint8Array(0);
		expect(codeOf(() => plainFork(sharedFork(none, MAX_RESOURCES)))).toBe(
			"no error",
		);
		expect(codeOf(() => plainFork(sharedFork(none, MAX_RESOURCES + 1)))).toBe(
			"too-large",
		);
	});

	it("refuses a fork over the size cap", () => {
		expect(codeOf(() => plainFork(new Uint8Array(MAX_FORK_BYTES + 1)))).toBe(
			"too-large",
		);
	});

	it("refuses a map or a resource outside the file", () => {
		const good = sharedFork(new Uint8Array([1, 2, 3]), 2);
		const broken = (at: number, value: number) => {
			const fork = good.slice();
			new DataView(fork.buffer).setUint32(at, value);
			return codeOf(() => plainFork(fork));
		};
		expect(broken(0, 9_000)).toBe("not-a-scheme"); // the data
		expect(broken(4, 9_000)).toBe("not-a-scheme"); // the map
		expect(broken(12, 8)).toBe("not-a-scheme"); // the map's length
		expect(broken(256, 9_000)).toBe("not-a-scheme"); // a resource's length
		expect(broken(263 + 34, 0x00ff000a)).toBe("not-a-scheme"); // the count
	});
});

describe("readScheme on a crafted fork", () => {
	it("refuses shared data before it decodes a picture", async () => {
		await expect(
			readScheme(sharedFork(new Uint8Array(1_572_864), 400)),
		).rejects.toMatchObject({ code: "too-large" });
	});

	it("reads what it checked, not a fork hidden in the header", async () => {
		const marked = bytes.slice();
		marked.set(new TextEncoder().encode("BinHex 4.0 ::"), 100);
		const source = await readScheme(marked);
		expect(source.fork).toEqual(bytes);
		expect(source.element(-10239)?.key).toBe("push-button");
	});
});
