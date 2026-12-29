import { describe, expect, it } from "vitest";
import {
	ConversionError,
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
