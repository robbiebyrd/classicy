import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { convertSource } from "./convert.ts";
import { readScheme, type SchemeSource } from "./read.ts";

vi.mock("./parts/index.ts", () => ({
	PARTS: [
		{
			rows: [{ part: "x", forms: {}, unused: {} }],
			convert: () => {
				throw new Error("boom");
			},
		},
	],
}));

let source: SchemeSource;
beforeAll(async () => {
	source = await readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
});
afterAll(() => source.dispose());

it("goes on when a part cannot be converted", async () => {
	const { report } = await convertSource(source);
	// This table names no element, so all of them are listed after the parts.
	const others = report.parts.splice(3);
	expect(others).not.toEqual([]);
	for (const { part, status } of others)
		expect([part.split("#")[0], status]).toEqual(["other-elements", "unused"]);
	expect(report.parts).toEqual([
		{
			part: "x",
			status: "not-converted",
			reason: "could not be converted: boom",
		},
		// The theme is not one of `PARTS`: it still has the scheme's colors.
		{ part: "theme.colors", status: "exact" },
		{ part: "desktop.pattern", status: "exact" },
	]);
});
