import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { UNCHECKED_REASON } from "../check.ts";
import { ArtStore, scopeOf } from "../emit/sheet.ts";
import { crop } from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { withoutElements } from "../testing/sources.ts";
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
		["bevel-button.large", "exact", undefined],
	]);
	expect(rules.scheme).toContain(
		`${scope} button.classicyButton { background: url("data:image/png;base64,`,
	);
	expect(models).toHaveLength(5);
});

it("reports a borrowed form of a part it cannot check", async () => {
	const { reports } = await convertButtons(
		withoutElements(source, [-10238]),
		scopeOf("test"),
		new ArtStore(),
	);
	expect(reports.find(({ part }) => part === "button.push")).toEqual({
		part: "button.push",
		status: "approximate",
		reason: "no pressed art; the normal art is used",
	});
});

it("shows the button through a ring whose art has a middle", async () => {
	const filled: SchemeSource = {
		...source,
		element(id) {
			const found = source.element(id);
			if (id === -10231) found?.image.data.fill(255);
			return found;
		},
	};
	const { models } = await convertButtons(
		filled,
		scopeOf("test"),
		new ArtStore(),
	);
	const face = models[0].draw("normal", 97, 27);
	const around = models[1].draw("normal", 105, 35);
	if (!face || !around) throw new Error("no drawing");
	// The corners of the ring's record are 9 pixels, 5 of them in the button.
	const inside = { x: 5, y: 5, w: 87, h: 17 };
	expect(crop(around, { ...inside, x: 9, y: 9 })).toEqual(crop(face, inside));
	expect(crop(around, { x: 8, y: 8, w: 1, h: 1 }).data[0]).toBe(255);
});
