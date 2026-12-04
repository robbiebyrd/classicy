import path from "node:path";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import {
	type CompiledCssRule,
	compileScss,
	parseCssRules,
} from "@/__tests__/compiledCss";

// A placard's menu lights one row, the core's `hover` state (the row the
// pointer or the keyboard reached last), drawn by each package; the base
// sheet is structure only and keys nothing on CSS :hover or :focus, which
// lit a pointer row and a keyboard row at once in a gray no menu uses.

const ROOT = path.resolve(import.meta.dirname, "../../../..");
const packageRules = (id: string): CompiledCssRule[] =>
	parseCssRules(
		compile(
			path.join(ROOT, `packages/appearance/${id}/src/styles/${id}.scss`),
			{
				loadPaths: [
					path.join(ROOT, "src"),
					path.join(ROOT, `packages/appearance/${id}/src`),
				],
				importers: [new NodePackageImporter()],
				style: "expanded",
			},
		).css,
	);

// Compiled once, at load (a package sheet takes seconds).
const SHEETS: Record<string, CompiledCssRule[]> = Object.fromEntries(
	["platinum", "system7", "windows98"].map((id) => [id, packageRules(id)]),
);

/** The rules naming a placard menu item, each with its matching selectors. */
const itemRules = (rules: CompiledCssRule[]): CompiledCssRule[] =>
	rules
		.map((r) => ({
			...r,
			selectors: r.selectors.filter((s) =>
				s.includes("classicyPlacardMenuItem"),
			),
		}))
		.filter((r) => r.selectors.length > 0);

describe("a placard menu's highlight", () => {
	it("is not in the base sheet", () => {
		const rules = itemRules(
			parseCssRules(
				compileScss(
					"src/SystemFolder/SystemResources/Placard/ClassicyPlacard.scss",
				),
			),
		);
		expect(
			rules
				.flatMap((r) => r.selectors)
				.filter((s) => /:hover|:focus|\.hover/.test(s)),
		).toEqual([]);
	});

	for (const id of ["platinum", "system7", "windows98"]) {
		it(`is ${id}'s, from the tracked row alone, never CSS :hover or :focus`, () => {
			const rules = itemRules(SHEETS[id]);
			const selectors = rules.flatMap((r) => r.selectors);
			expect(selectors.some((s) => s.endsWith(".hover"))).toBe(true);
			expect(selectors.filter((s) => s.includes(":hover"))).toEqual([]);
			// :focus only takes the focus ring away; it draws no highlight.
			for (const rule of rules.filter((r) =>
				r.selectors.some((s) => s.includes(":focus")),
			))
				expect(rule.body.trim()).toBe("outline: none;");
		});
	}

	it("is Platinum's menu highlight, the accent with its bevel", () => {
		const body = itemRules(SHEETS.platinum)
			.filter((r) =>
				r.selectors.some((s) =>
					s.endsWith(".classicyPlacardMenuItem:not(:disabled).hover"),
				),
			)
			.map((r) => r.body)
			.join("\n");
		expect(body).toContain("background-color: var(--color-theme-05)");
		expect(body).toContain("color: var(--color-white)");
		expect(body).toContain(
			"inset 0 var(--window-border-size) 0 0 var(--color-theme-04)",
		);
	});
});
