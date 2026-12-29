import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The files taken from Scriptoscope are kept byte for byte: a changed one
// would no longer be what its notice says it is.

const COMMIT = "7154905b7d2f9f0f87ed58ccec81a371139d591e";

/** Each copied file, by its path in the package, and its SHA-256. */
const COPIED: [path: string, sha256: string][] = [
	[
		"vendor/stuffit-wasm/index.mjs",
		"2191f98e6811dda68fab94129660e23e2c441ef334c0a58664ddf80a73fbea91",
	],
	[
		"vendor/stuffit-wasm/index.d.ts",
		"0488f86166da6a6d16bc4798d2dd65735c5ccef23dcf347094d36b47d30f7ede",
	],
	[
		"vendor/stuffit-wasm/index.d.mts",
		"0488f86166da6a6d16bc4798d2dd65735c5ccef23dcf347094d36b47d30f7ede",
	],
	[
		"vendor/stuffit-wasm/dist/munbox.mjs",
		"3d73c750cd12ca559cf556933687caf1b97e481a759f71086dbb98d82cd64d28",
	],
	[
		"vendor/stuffit-wasm/dist/munbox.wasm",
		"e4bada7d71b4f4503da6283bb12c359011b099eaf55aaaa9293e6affa8ad2502",
	],
	[
		"vendor/stuffit-wasm/LICENSE",
		"c5022b4c2d16e1b99b3fd8f302ae323c1e78e6a74e848f5988469295cf83dda5",
	],
	[
		"vendor/stuffit-wasm/LICENSE.munbox",
		"13616bd9134ba59387a03782a6a44e76bf409d1ab23cdb49d658f4f2e22d8eab",
	],
	[
		"test/fixtures/scriptoscope-reference/scheme.rsrc",
		"7a56bf429f21f26dc63ce19c7bf1ac19787dcd317a2f1398e7b58b033fc89eb7",
	],
];

const read = (path: string): Buffer =>
	readFileSync(new URL(`../${path}`, import.meta.url));

describe("third-party files", () => {
	it.each(
		COPIED,
	)("is %s as Scriptoscope has it at the pinned commit", (path, sha256) => {
		expect(createHash("sha256").update(read(path)).digest("hex")).toBe(sha256);
	});

	it("names both licenses and the source", () => {
		const notices = read("THIRD_PARTY_NOTICES").toString("utf8");
		for (const text of [
			"stuffit-wasm",
			"Ken Hawkins",
			"munbox",
			"dafo123",
			COMMIT,
		]) {
			expect(notices).toContain(text);
		}
		for (const path of [
			"vendor/stuffit-wasm/SOURCE.md",
			"test/fixtures/scriptoscope-reference/NOTICE.md",
		]) {
			expect(read(path).toString("utf8")).toContain(COMMIT);
		}
	});
});
