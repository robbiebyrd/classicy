import path from "node:path";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import {
	type CompiledCssRule,
	compileScss,
	parseCssRules,
} from "@/__tests__/compiledCss";

// A split view's divider has no margin: its panes meet it edge to edge. A
// margin of the window padding above and below it left a band of the view's
// background on each side (Find File's Items Found window, its list over its
// path pane).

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

/** Every margin declaration a rule naming the divider sets. */
const dividerMargins = (rules: CompiledCssRule[]): string[] =>
	rules
		.filter((r) =>
			r.selectors.some((s) => s.includes("classicySplitViewDivider")),
		)
		.flatMap((r) =>
			r.body
				.split(";")
				.map((declaration) => declaration.trim().replace(/\s+/g, " "))
				.filter((declaration) => declaration.startsWith("margin")),
		);

describe("a split view's divider", () => {
	it("has no margin in the base sheet", () => {
		expect(
			dividerMargins(
				parseCssRules(
					compileScss(
						"src/SystemFolder/SystemResources/SplitView/ClassicySplitView.scss",
					),
				),
			),
		).toEqual([]);
	});

	for (const id of ["platinum", "system7"])
		it(`has none from ${id}'s sheet`, () => {
			expect(dividerMargins(packageRules(id))).toEqual([]);
		});

	it("has none from Windows 98's sheet but its reset to 0", () => {
		expect(
			dividerMargins(packageRules("windows98")).filter(
				(declaration) => declaration !== "margin: 0",
			),
		).toEqual([]);
	});
});
