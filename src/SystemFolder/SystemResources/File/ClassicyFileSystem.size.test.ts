// @vitest-environment node
// fs.size of a text file: its _data decompressed when it is gzip, else the
// text's UTF-8 bytes. Text is read without feeding a browser decompression
// stream that is bound to fail (Firefox logs that failure to the console,
// caught or not; fix round 1 of the feature-review integration, review I4).
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { compressToBase64 } from "@/SystemFolder/SystemResources/Utils/base64Compression";

afterEach(() => {
	vi.unstubAllGlobals();
});

let counter = 0;
const withText = (data: string) => {
	const fs = new ClassicyFileSystem(`test-fs-size-${++counter}`, {
		Disk: { _type: T.Drive },
	});
	fs.writeFile("Disk:note.txt", data, { _type: T.TextFile });
	return fs;
};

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

describe("the size of a text file", () => {
	it("is a plain word's length, read with no decompression stream", async () => {
		const made = countDecompressionStreams();
		// Valid base64 ("late" decodes to three bytes), but no gzip header.
		expect(await withText("late").size("Disk:note.txt")).toBe(4);
		expect(await withText("test").size("Disk:note.txt")).toBe(4);
		expect(made.count).toBe(0);
	});

	it("counts UTF-8 bytes", async () => {
		expect(await withText("😀").size("Disk:note.txt")).toBe(4);
		expect(await withText("héllo").size("Disk:note.txt")).toBe(6);
		expect(await withText("Late text.").size("Disk:note.txt")).toBe(10);
	});

	it("is the decompressed size of gzip data", async () => {
		const bytes = new TextEncoder().encode("x".repeat(500));
		const fs = withText(await compressToBase64(bytes));
		expect(await fs.size("Disk:note.txt")).toBe(500);
	});
});
