import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { ArchiveEntry } from "../vendor/stuffit-wasm/index.mjs";
import {
	chooseSchemeEntry,
	MAX_INPUT_BYTES,
	readScheme,
	SchemeReadError,
} from "./read.ts";
import { binHex } from "./testing/binHex.ts";
import { macBinary } from "./testing/macBinary.ts";
import { stuffIt } from "./testing/stuffIt.ts";

const bytes = new Uint8Array(
	readFileSync(
		new URL(
			"../test/fixtures/scriptoscope-reference/scheme.rsrc",
			import.meta.url,
		),
	),
);

const SHA256 =
	"7a56bf429f21f26dc63ce19c7bf1ac19787dcd317a2f1398e7b58b033fc89eb7";

/** What `run` throws or rejects with; fails when it does neither. */
async function errorOf(run: () => unknown): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}
	throw new Error("nothing was thrown");
}

/** The same, for an error that must be the read stage's own. */
async function readErrorOf(run: () => unknown): Promise<SchemeReadError> {
	const error = await errorOf(run);
	expect(error).toBeInstanceOf(SchemeReadError);
	return error as SchemeReadError;
}

/** A resource fork that holds one resource. */
function resourceFork(type: string, id: number, data: Uint8Array): Uint8Array {
	const map = 256 + 4 + data.length;
	const fork = new Uint8Array(map + 50);
	const view = new DataView(fork.buffer);
	view.setUint32(0, 256);
	view.setUint32(4, map);
	view.setUint32(8, 4 + data.length);
	view.setUint32(12, 50);
	view.setUint32(256, data.length);
	fork.set(data, 260);
	fork.copyWithin(map, 0, 16);
	view.setUint16(map + 24, 28); // the type list, from the map's start
	view.setUint16(map + 26, 50); // the name list, which is empty
	fork.set(new TextEncoder().encode(type), map + 30);
	view.setUint16(map + 36, 10); // the type's resources, from the type list
	view.setInt16(map + 38, id);
	view.setUint16(map + 40, 0xffff); // no name
	return fork;
}

/** A black color icon (`cicn`) of one bit a pixel. */
function colorIcon(width: number, height: number): Uint8Array {
	const rowBytes = Math.ceil(width / 16) * 2;
	const plane = rowBytes * height;
	const icon = new Uint8Array(82 + 3 * plane + 16);
	const view = new DataView(icon.buffer);
	// The pixel map, then the mask's and the bitmap's headers.
	for (const [at, flag] of [
		[4, 0x8000],
		[54, 0],
		[68, 0],
	]) {
		view.setUint16(at, rowBytes | flag);
		view.setUint16(at + 6, height);
		view.setUint16(at + 8, width);
	}
	view.setUint16(32, 1); // the pixel size
	view.setUint16(34, 1); // the component count
	view.setUint16(36, 1); // the component size
	icon.fill(255, 82, 82 + plane); // the mask
	view.setUint16(82 + 2 * plane + 6, 0); // a color table of one color, black
	return icon;
}

describe("readScheme", () => {
	it("reads a raw resource fork", async () => {
		const source = await readScheme(bytes, { fileName: "scheme.rsrc" });
		expect(source.name).toBe("scheme");
		expect(source.sha256).toBe(SHA256);
		expect(Object.keys(source.loaded.manifest.windowTypes)).toContain(
			"document-window",
		);
		expect(source.fork).toEqual(bytes);
	});

	it.each([
		["/home/me/My Scheme.rsrc", "My Scheme"],
		["C:\\Schemes\\My Scheme.rsrc", "My Scheme"],
		["My Scheme", "My Scheme"],
		["", "scheme"],
		[undefined, "scheme"],
	])("names a raw resource fork from the file name %j", async (fileName, name) => {
		expect((await readScheme(bytes, { fileName })).name).toBe(name);
	});

	it("finds an element by Kaleidoscope's resource id", async () => {
		const source = await readScheme(bytes);
		const found = source.element(-10239);
		expect(found?.key).toBe("push-button");
		expect(found?.element.sourceCicnId).toBe(-10239);
		expect([found?.image.width, found?.image.height]).toEqual([20, 20]);
		expect(source.element(-1)).toBeNull();
	});

	it("gives an asset by its path, as a copy", async () => {
		const source = await readScheme(bytes);
		const path = "cicns/cicn-n14335-active-document-window.png";
		const image = source.asset(path);
		expect([image?.width, image?.height]).toEqual([171, 51]);
		const before = image?.data.slice();
		image?.data.fill(0);
		expect(source.asset(path)?.data).toEqual(before);
		expect(source.asset("cicns/none.png")).toBeNull();
	});

	it("reads a scheme inside a MacBinary file", async () => {
		const file = macBinary("Reference Scheme", "Colr", "Acid", bytes);
		const source = await readScheme(file, { fileName: "download.bin" });
		expect(source.name).toBe("Reference Scheme");
		expect(source.fork).toEqual(bytes);
		// The file's hash, not the fork's.
		expect(source.sha256).toBe(createHash("sha256").update(file).digest("hex"));
		expect(source.sha256).not.toBe(SHA256);
	});

	it("reads a scheme in a BinHex file, whose data fork is empty", async () => {
		const file = binHex({ name: "Caf\x8e 2.0", resourceFork: bytes });
		const source = await readScheme(file, { fileName: "download.hqx" });
		expect(source.name).toBe("Café 2.0");
		expect(source.fork).toEqual(bytes);
		expect(source.sha256).toBe(createHash("sha256").update(file).digest("hex"));
	});

	it("takes the scheme's own fork of a BinHex file that has both", async () => {
		const file = binHex({
			dataFork: stuffIt([{ name: "Another", resourceFork: bytes }]),
			resourceFork: bytes,
		});
		expect((await readScheme(file)).name).toBe("Scheme");
	});

	it("reads a scheme in an archive, and in one inside a BinHex file", async () => {
		const archive = stuffIt([{ name: "Archived", resourceFork: bytes }]);
		// A self-extracting archive has a resource fork beside it.
		const app = resourceFork("CODE", 1, new Uint8Array(8));
		for (const file of [
			archive,
			binHex({ type: "SIT!", dataFork: archive }),
			binHex({ type: "APPL", dataFork: archive, resourceFork: app }),
		]) {
			const source = await readScheme(file);
			expect(source.name).toBe("Archived");
			expect(source.fork).toEqual(bytes);
		}
	});

	it("refuses a BinHex file that holds no scheme", async () => {
		for (const file of [
			binHex({ type: "TEXT", dataFork: new Uint8Array(100).fill(65) }),
			binHex({}),
		])
			expect((await readErrorOf(() => readScheme(file))).code).toBe(
				"not-a-scheme",
			);
	});

	it("disposes the owned theme", async () => {
		const source = await readScheme(bytes);
		const dispose = vi.spyOn(source.owned, "dispose");
		source.dispose();
		expect(dispose).toHaveBeenCalledTimes(1);
	});

	it("refuses bytes that are no scheme", async () => {
		for (const bad of [
			new Uint8Array(4096).fill(7),
			bytes.slice(0, 1000),
			new Uint8Array(0),
		]) {
			const error = await readErrorOf(() => readScheme(bad));
			expect(error.code).toBe("not-a-scheme");
			expect(error.cause).toBeInstanceOf(Error);
		}
	});

	it("says why an archive cannot be read", async () => {
		const entry = { name: "Scheme", resourceFork: bytes };
		const archive = stuffIt([entry]);
		const damaged = archive.slice();
		damaged[1000] ^= 1;
		for (const [file, reason] of [
			[damaged, "SIT fork CRC mismatch"],
			[archive.slice(0, 100_000), "SIT: fork data out of range"],
			[
				stuffIt([{ ...entry, method: 5 }]),
				"Unsupported SIT compression method: 5",
			],
		] as const)
			for (const each of [file, binHex({ type: "SIT!", dataFork: file })]) {
				const error = await readErrorOf(() => readScheme(each));
				expect(error.code).toBe("unreadable-archive");
				expect(error.message).toBe(`The archive cannot be read: ${reason}.`);
				expect(error.cause).toBeInstanceOf(Error);
			}
	});

	it("says that a file unpacks to more than the decoder's limit", async () => {
		// No archive, but the decoder adds a few bytes to what it passes through.
		const error = await readErrorOf(() =>
			readScheme(new Uint8Array(MAX_INPUT_BYTES)),
		);
		expect(error.code).toBe("too-large");
		expect(error.message).toBe(
			`The file holds more than the limit of ${MAX_INPUT_BYTES} bytes.`,
		);
	});

	it("chooses by number between names the decoder cannot tell apart", async () => {
		const archive = stuffIt([
			{ name: "Caf\x8e", resourceFork: resourceFork("STR ", 1, bytes) },
			{ name: "Caf\x8f", resourceFork: bytes },
		]);
		const error = await readErrorOf(() =>
			readScheme(archive, { entry: "Caf\uFFFD" }),
		);
		expect(error.code).toBe("several-schemes");
		expect(error.entries).toEqual(["Caf\uFFFD", "Caf\uFFFD"]);
		const source = await readScheme(archive, { entry: "2" });
		expect(source.fork).toEqual(bytes);
	});

	it("refuses a resource fork that holds no part of a scheme", async () => {
		const fork = resourceFork("STR ", 128, new Uint8Array([2, 65, 66]));
		const error = await readErrorOf(() => readScheme(fork));
		expect(error.code).toBe("not-a-scheme");
	});

	it("gives a scheme without windows an empty list of window types", async () => {
		const source = await readScheme(
			resourceFork("cicn", -10239, colorIcon(20, 10)),
		);
		expect(source.loaded.manifest.windowTypes).toEqual({});
		const image = source.element(-10239)?.image;
		expect([image?.width, image?.height]).toEqual([20, 10]);
	});

	it("refuses a file over the size cap before decoding it", async () => {
		const error = await readErrorOf(() =>
			readScheme(new Uint8Array(MAX_INPUT_BYTES + 1)),
		);
		expect(error.code).toBe("too-large");
	});

	it("refuses a picture over the pixel cap", async () => {
		const error = await readErrorOf(() =>
			readScheme(resourceFork("cicn", -10239, colorIcon(2049, 2048))),
		);
		expect(error.code).toBe("too-large");
	});
});

describe("chooseSchemeEntry", () => {
	const COLR = 0x436f6c72;
	const fork = (name: string, type = 0, forkType: 0 | 1 = 1): ArchiveEntry => ({
		name,
		type,
		creator: 0,
		forkType,
		bytes: new Uint8Array([1]),
	});
	const one = fork("Schemes/Scheme One", COLR);
	const two = fork("Schemes/Scheme Two", COLR);

	it("gives null for bytes that were no archive", () => {
		expect(chooseSchemeEntry([fork("", 0, 0)])).toBeNull();
	});

	it("takes the one scheme, whatever is beside it", () => {
		expect(
			chooseSchemeEntry([fork("Read Me"), one, fork("Scheme One", COLR, 0)]),
		).toBe(one);
	});

	it("refuses several schemes and names them", async () => {
		const error = await readErrorOf(() => chooseSchemeEntry([one, two]));
		expect(error.code).toBe("several-schemes");
		expect(error.entries).toEqual(["Schemes/Scheme One", "Schemes/Scheme Two"]);
	});

	it.each([
		"Scheme Two",
		"Schemes/Scheme Two",
	])("takes the entry named %s", (name) => {
		expect(chooseSchemeEntry([one, two], name)).toBe(two);
	});

	it("refuses a name that two entries end in, and takes the whole name", async () => {
		const other = fork("Old/Scheme Two", COLR);
		const error = await readErrorOf(() =>
			chooseSchemeEntry([one, two, other], "Scheme Two"),
		);
		expect(error.code).toBe("several-schemes");
		expect(error.entries).toEqual(["Schemes/Scheme Two", "Old/Scheme Two"]);
		// Their numbers in the whole list, which `--entry` takes.
		expect(error.numbers).toEqual([2, 3]);
		expect(chooseSchemeEntry([one, two, other], "Old/Scheme Two")).toBe(other);
	});

	it("takes an entry by its number among the schemes, after the names", () => {
		const list = [fork("Read Me"), one, two, fork("Old/1", COLR)];
		expect(chooseSchemeEntry(list, "2")).toBe(two);
		expect(chooseSchemeEntry(list, "3")).toBe(list[3]);
		expect(chooseSchemeEntry(list, "1")).toBe(list[3]);
	});

	it.each([
		"0",
		"3",
		"-1",
		"1.0",
		" 1",
		"",
	])("refuses the number %j", async (entry) => {
		const error = await readErrorOf(() => chooseSchemeEntry([one, two], entry));
		expect(error.code).toBe("no-such-entry");
		expect(error.numbers).toEqual([1, 2]);
	});

	it("refuses a name no entry has", async () => {
		const error = await readErrorOf(() =>
			chooseSchemeEntry([one, two], "Nope"),
		);
		expect(error.code).toBe("no-such-entry");
		expect(error.entries).toEqual(["Schemes/Scheme One", "Schemes/Scheme Two"]);
	});

	it("leaves a folder's icon out when no entry has the scheme type", () => {
		const untyped = fork("Folder/Scheme");
		expect(chooseSchemeEntry([fork("Folder/Icon\r"), untyped])).toBe(untyped);
	});

	it("refuses an archive of data forks alone", async () => {
		const error = await readErrorOf(() =>
			chooseSchemeEntry([fork("Read Me", 0, 0), fork("Scheme", COLR, 0)]),
		);
		expect(error.code).toBe("not-a-scheme");
		expect(error.entries).toEqual([]);
	});
});
