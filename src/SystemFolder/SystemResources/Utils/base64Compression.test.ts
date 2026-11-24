// @vitest-environment node

import { afterEach, describe, expect, it, vi } from "vitest";
import {
	compressToBase64,
	decompressFromBase64,
} from "@/SystemFolder/SystemResources/Utils/base64Compression";

describe("base64Compression", () => {
	it("round-trips non-trivial binary data", async () => {
		const original = new TextEncoder().encode(
			"The quick brown fox jumps over the lazy dog. ".repeat(20),
		);
		const encoded = await compressToBase64(original);
		const decoded = await decompressFromBase64(encoded);
		expect(decoded).toEqual(original);
	});

	it("round-trips empty data", async () => {
		const original = new Uint8Array(0);
		const encoded = await compressToBase64(original);
		const decoded = await decompressFromBase64(encoded);
		expect(decoded).toEqual(original);
	});

	it("produces a URL-safe string with no +, /, or = characters", async () => {
		// Enough entropy that a naive standard-base64 encoding would almost
		// certainly contain at least one of +, /, or = somewhere.
		const original = crypto.getRandomValues(new Uint8Array(256));
		const encoded = await compressToBase64(original);
		expect(encoded).not.toMatch(/[+/=]/);
	});

	it("accepts an ArrayBuffer as well as a Uint8Array", async () => {
		const bytes = new TextEncoder().encode("hello");
		const buffer = bytes.buffer.slice(
			bytes.byteOffset,
			bytes.byteOffset + bytes.byteLength,
		);
		const encoded = await compressToBase64(buffer);
		const decoded = await decompressFromBase64(encoded);
		expect(decoded).toEqual(bytes);
	});

	it("rejects invalid base64 input", async () => {
		await expect(
			decompressFromBase64("not valid base64!! ***"),
		).rejects.toThrow();
	});

	it("rejects valid base64 that is not valid gzip data", async () => {
		const notGzipped = btoa("just some plain text, not gzip-compressed")
			.replace(/\+/g, "-")
			.replace(/\//g, "_")
			.replace(/=+$/, "");
		await expect(decompressFromBase64(notGzipped)).rejects.toThrow();
	});

	// Firefox reports an error in a stream a Response consumes to the console,
	// caught or not ("Failed to read data from the ReadableStream: TypeError:
	// The input data is corrupted: incorrect header check"): fs.size tries
	// every text file's _data, and most words are valid base64.
	describe("never feeding a browser stream it would report", () => {
		afterEach(() => {
			vi.unstubAllGlobals();
		});

		const countDecompressionStreams = () => {
			const Real = globalThis.DecompressionStream;
			const made = { count: 0 };
			vi.stubGlobal(
				"DecompressionStream",
				class extends Real {
					constructor(format: CompressionFormat) {
						super(format);
						made.count += 1;
					}
				},
			);
			return made;
		};

		it("rejects valid base64 that is not gzip without making a DecompressionStream", async () => {
			const made = countDecompressionStreams();
			// "late" decodes to 95 ab 5e: valid base64, no gzip header.
			await expect(decompressFromBase64("late")).rejects.toThrow(TypeError);
			await expect(decompressFromBase64("test")).rejects.toThrow(TypeError);
			expect(made.count).toBe(0);
		});

		it("decompresses gzip through a stream reader, never a Response", async () => {
			const original = new TextEncoder().encode("A file the Finder sizes.");
			const encoded = await compressToBase64(original);
			const made = countDecompressionStreams();
			vi.stubGlobal(
				"Response",
				class {
					constructor() {
						throw new Error("a Response consumed the stream");
					}
				},
			);
			expect(await decompressFromBase64(encoded)).toEqual(original);
			expect(made.count).toBe(1);
		});

		it("still rejects a gzip header over a corrupt body", async () => {
			const corrupt = btoa(
				String.fromCharCode(0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 3, 0xff, 0xff),
			)
				.replace(/\+/g, "-")
				.replace(/\//g, "_")
				.replace(/=+$/, "");
			await expect(decompressFromBase64(corrupt)).rejects.toThrow();
		});
	});
});
