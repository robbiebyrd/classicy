import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { UNCHECKED_REASON } from "../check.ts";
import { ArtStore, scopeOf } from "../emit/sheet.ts";
import { crop } from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { convertButtons } from "./buttons.ts";

vi.mock("@khawkins98/scriptoscope", async (importOriginal) => ({
	...(await importOriginal<typeof import("@khawkins98/scriptoscope")>()),
	composeButton: () => {
		throw new Error("document is not defined");
	},
}));

let source: SchemeSource;
beforeAll(async () => {
	source = await readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
});
afterAll(() => source.dispose());

it("builds the button from its record when the compositor fails", async () => {
	const scope = scopeOf("test");
	const { rules, reports, models } = await convertButtons(
		source,
		scope,
		new ArtStore(),
	);
	expect(
		reports.map(({ part, status, reason }) => [part, status, reason]),
	).toEqual([
		["button.push", "unchecked", UNCHECKED_REASON],
		["button.default-ring", "unchecked", UNCHECKED_REASON],
		["bevel-button.small", "exact", undefined],
		["bevel-button.normal", "exact", undefined],
		["bevel-button.large", "unchecked", UNCHECKED_REASON],
	]);
	expect(rules.scheme).toContain(
		`${scope} button.classicyButton { background: url("data:image/png;base64,`,
	);
	// The button shows through the ring, whatever its art has in the middle.
	const [push, ring] = models;
	const face = push.draw("normal", 97, 27);
	const around = ring.draw("normal", 105, 35);
	if (!face || !around) throw new Error("no drawing");
	const inside = { x: 9, y: 9, w: 79, h: 9 };
	expect(crop(around, { ...inside, x: 13, y: 13 })).toEqual(crop(face, inside));
});
