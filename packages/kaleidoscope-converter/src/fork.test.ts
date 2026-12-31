import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
	MAX_FORK_BYTES,
	MAX_FORK_COLORS,
	MAX_FORK_PIXELS,
	MAX_RESOURCES,
	plainFork,
} from "./fork.ts";
import { MAX_IMAGE_PIXELS } from "./pixels.ts";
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
function sharedFork(
	data: Uint8Array,
	count: number,
	dataAt = 256,
	type = "cicn",
): Uint8Array {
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
	fork.set(new TextEncoder().encode(type), map + 30);
	view.setUint16(map + 34, count - 1);
	view.setUint16(map + 36, 10);
	for (let i = 0; i < count; i++) {
		view.setInt16(map + 38 + 12 * i, i - 14_336);
		view.setUint16(map + 40 + 12 * i, 0xffff);
	}
	return fork;
}

/** A pixel map's row length and its bounds, 4 bytes into the map. */
function writeBounds(
	view: DataView,
	at: number,
	[top, left, bottom, right]: number[],
): void {
	view.setUint16(at + 4, 0x8002); // two bytes a row, whatever the width
	view.setInt16(at + 6, top);
	view.setInt16(at + 8, left);
	view.setInt16(at + 10, bottom);
	view.setInt16(at + 12, right);
}

/** A pattern (`ppat`) whose rows are too short for its width. */
function pattern(bounds: number[], kind = 1): Uint8Array {
	const data = new Uint8Array(78);
	const view = new DataView(data.buffer);
	view.setUint16(0, kind);
	view.setUint32(2, 28);
	view.setUint32(6, 78);
	writeBounds(view, 28, bounds);
	return data;
}

/** The start of a color icon (`cicn`). */
function icon(bounds: number[]): Uint8Array {
	const data = new Uint8Array(82);
	writeBounds(new DataView(data.buffer), 0, bounds);
	return data;
}

/** A color table that claims `count` colors and holds none. */
function colorTable(count: number): Uint8Array {
	const data = new Uint8Array(8);
	new DataView(data.buffer).setInt16(6, count - 1);
	return data;
}

/** A pattern with the color table of `colorTable`, at 78. */
function patternColors(count: number, depth = 8): Uint8Array {
	const data = new Uint8Array(86);
	data.set(pattern([0, 0, 1, 1]));
	const view = new DataView(data.buffer);
	view.setUint16(28 + 32, depth);
	view.setUint32(28 + 42, 78);
	data.set(colorTable(count), 78);
	return data;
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

	it.each([
		["ppat", pattern],
		["cicn", icon],
	] as const)("refuses a %s by the size it claims", (type, picture) => {
		const code = (bounds: number[], count = 1) =>
			codeOf(() => plainFork(sharedFork(picture(bounds), count, 256, type)));
		expect(code([0, 0, 2048, 2048])).toBe("no error");
		expect(code([0, 0, 2048, 2049])).toBe("too-large");
		expect(code([0, 0, 32_767, 32_767])).toBe("too-large");
		// Two negative sides make a positive size.
		expect(code([32_767, 32_767, -32_768, -32_768])).toBe("too-large");
		const most = MAX_FORK_PIXELS / MAX_IMAGE_PIXELS;
		expect(code([0, 0, 2048, 2048], most)).toBe("no error");
		expect(code([0, 0, 2048, 2048], most + 1)).toBe("too-large");
	});

	it("does not take another resource for a picture", () => {
		const large = [0, 0, 32_767, 32_767];
		// A plain pattern has no pixel map.
		for (const [data, type] of [
			[pattern(large, 0), "ppat"],
			[icon(large), "cinf"],
			[pattern(large).slice(0, 5), "ppat"],
		] as const)
			expect(codeOf(() => plainFork(sharedFork(data, 1, 256, type)))).toBe(
				"no error",
			);
	});

	it.each([
		["clut", colorTable],
		["actb", colorTable],
		["dctb", colorTable],
		["ppat", patternColors],
	] as const)("counts the colors a %s claims, not those it holds", (type, table) => {
		const code = (colors: number, count: number) =>
			codeOf(() => plainFork(sharedFork(table(colors), count, 256, type)));
		const most = MAX_FORK_COLORS / 16_384;
		expect(code(32_768, 1)).toBe("no error");
		expect(code(16_384, most)).toBe("no error");
		expect(code(16_384, most + 1)).toBe("too-large");
		// A negative count is no color, and takes none away.
		expect(code(-32_767, MAX_RESOURCES)).toBe("no error");
	});

	it("counts no colors that Scriptoscope does not read", () => {
		const code = (data: Uint8Array, type: string) =>
			codeOf(() => plainFork(sharedFork(data, 100, 256, type)));
		expect(code(colorTable(32_768), "TEXT")).toBe("no error");
		// A pattern of direct colors, and one whose table lies outside it.
		expect(code(patternColors(32_768, 32), "ppat")).toBe("no error");
		expect(code(patternColors(32_768).slice(0, 85), "ppat")).toBe("no error");
	});

	it("reads a pattern that ends before its table's place as Scriptoscope does", () => {
		// Its map lies outside it, so the table's place is a 0: the table is read
		// from the pattern's start, and claims the number at 6.
		const data = new Uint8Array(8);
		const view = new DataView(data.buffer);
		view.setInt16(0, 1);
		view.setUint32(2, 9_000);
		view.setInt16(6, 32_767);
		const code = (count: number) =>
			codeOf(() => plainFork(sharedFork(data, count, 256, "ppat")));
		const most = MAX_FORK_COLORS / 32_768;
		expect(code(most)).toBe("no error");
		expect(code(most + 1)).toBe("too-large");
	});

	it("reads a size that is cut off as Scriptoscope does", () => {
		// The width's low byte is missing, which its reader takes for a 0.
		const large = [0, 0, 32_767, 32_767];
		for (const [data, type] of [
			[icon(large).slice(0, 13), "cicn"],
			[pattern(large).slice(0, 41), "ppat"],
		] as const)
			expect(codeOf(() => plainFork(sharedFork(data, 1, 256, type)))).toBe(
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

	it("refuses color tables that claim more than they hold", async () => {
		// Each of the two ids is a header's, whose colors are all kept.
		const fork = sharedFork(colorTable(32_768), 100, 256, "clut");
		const view = new DataView(fork.buffer);
		for (let i = 0; i < 100; i++) view.setInt16(268 + 38 + 12 * i, -14_336);
		await expect(readScheme(fork)).rejects.toMatchObject({ code: "too-large" });
	});

	it("refuses a pattern whose rows are too short for its width", async () => {
		const fork = sharedFork(pattern([0, 0, 32_767, 32_767]), 1, 256, "ppat");
		await expect(readScheme(fork)).rejects.toMatchObject({ code: "too-large" });
	});

	it("reads what it checked, not a fork hidden in the header", async () => {
		const marked = bytes.slice();
		marked.set(new TextEncoder().encode("BinHex 4.0 ::"), 100);
		const source = await readScheme(marked);
		expect(source.fork).toEqual(bytes);
		expect(source.element(-10239)?.key).toBe("push-button");
	});
});
