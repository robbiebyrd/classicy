import { describe, expect, it } from "vitest";
import {
	ConversionError,
	defaultId,
	RESERVED_IDS,
	slugOf,
	validateId,
	validateName,
} from "./naming.ts";

const SHA256 = "1a2b3c4d".repeat(8);

/** The code of the `ConversionError` that `run` throws. */
function codeOf(run: () => void): string {
	try {
		run();
	} catch (error) {
		if (error instanceof ConversionError) return error.code;
		throw error;
	}
	return "nothing thrown";
}

describe("slugOf", () => {
	it("makes a slug of ASCII letters and digits", () => {
		expect(slugOf("Crayon OS!", SHA256)).toBe("crayon-os");
		expect(slugOf("1138", SHA256)).toBe("1138");
		expect(slugOf("  Thème Ünïcode  ", SHA256)).toBe("theme-unicode");
	});

	it("falls back to the file's hash for a name with no ASCII letter or digit", () => {
		for (const name of ["日本語", "***", ""])
			expect(slugOf(name, SHA256)).toBe("1a2b3c4d");
	});
});

describe("defaultId", () => {
	it("is the slug after a prefix", () => {
		expect(defaultId("crayon-os", SHA256)).toBe("kaleidoscope-crayon-os");
		const longest = "a".repeat(51);
		expect(defaultId(longest, SHA256)).toBe(`kaleidoscope-${longest}`);
	});

	it.each([
		[
			"the-extremely-long-name-of-a-kaleidoscope-scheme-by-someone",
			"kaleidoscope-the-extremely-long-name-of-a-kaleidoscope-1a2b3c4d",
		],
		["placeholder", "kaleidoscope-placeholder-1a2b3c4d"],
		["a".repeat(52), `kaleidoscope-${"a".repeat(42)}-1a2b3c4d`],
		[
			`${"a".repeat(42)}-${"b".repeat(9)}`,
			`kaleidoscope-${"a".repeat(42)}-1a2b3c4d`,
		],
		[
			`${"a".repeat(41)}-${"b".repeat(10)}`,
			`kaleidoscope-${"a".repeat(41)}-1a2b3c4d`,
		],
	])("cuts %s at a hyphen, and ends it in the file's hash", (slug, id) => {
		expect(defaultId(slug, SHA256)).toBe(id);
		expect(() => validateId(id)).not.toThrow();
	});
});

describe("validateId", () => {
	it("refuses an id a package cannot have", () => {
		for (const id of ["Bad Id", "-a", "", "a--b", "a\n"])
			expect(
				codeOf(() => validateId(id)),
				id,
			).toBe("invalid-id");
		expect(RESERVED_IDS).toEqual([
			"platinum",
			"system7",
			"windows98",
			"kaleidoscope-placeholder",
		]);
		for (const id of RESERVED_IDS)
			expect(
				codeOf(() => validateId(id)),
				id,
			).toBe("reserved-id");
		expect(() => validateId("1138")).not.toThrow();
		expect(() => validateId("kaleidoscope-crayon-os")).not.toThrow();
	});
});

it("refuses an id or a name the core's schema refuses", () => {
	expect(codeOf(() => validateId("a".repeat(65)))).toBe("invalid-id");
	expect(() => validateId("a".repeat(64))).not.toThrow();
	for (const name of ["", " \t ", "a".repeat(65)])
		expect(codeOf(() => validateName(name))).toBe("invalid-name");
	expect(() => validateName("a".repeat(64))).not.toThrow();
	// The schema trims a name before it counts.
	expect(() => validateName(` ${"a".repeat(64)} `)).not.toThrow();
});
