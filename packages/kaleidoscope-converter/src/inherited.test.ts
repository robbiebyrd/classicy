import { fileURLToPath } from "node:url";
import * as sass from "sass";
import { describe, expect, it } from "vitest";
import { INHERITED_PLACEHOLDER, loadInheritedCss } from "./inherited.ts";

const inherited = loadInheritedCss();

const platinum = sass.compile(
	fileURLToPath(
		new URL(
			"../../appearance/platinum/src/styles/platinum.scss",
			import.meta.url,
		),
	),
	{ style: "expanded", importers: [new sass.NodePackageImporter()] },
).css;

/** Without each line's leading white space: the sub-layer indents one deeper. */
const flushLeft = (css: string) => css.replace(/^[ \t]+/gm, "");

/** The text inside the outermost block that `opening` starts. */
const bodyOf = (css: string, opening: string) => {
	expect(css.startsWith(opening)).toBe(true);
	return css.slice(opening.length, css.lastIndexOf("}")).trim();
};

describe("the inherited layer", () => {
	it("compiles to one classicy.package block holding one inherited layer", () => {
		expect(inherited.match(/@layer[^{;]*[{;]/g)).toEqual([
			"@layer classicy.package {",
			"@layer inherited {",
		]);
		expect(
			inherited.startsWith("@layer classicy.package {\n  @layer inherited {\n"),
		).toBe(true);
		// Nothing stands beside the block, nor beside the layer inside it.
		const lines = inherited.trimEnd().split("\n");
		expect(lines.filter((line) => /^\S/.test(line))).toEqual([
			"@layer classicy.package {",
			"}",
		]);
		expect(lines.filter((line) => /^ {2}\S/.test(line))).toEqual([
			"  @layer inherited {",
			"  }",
		]);
	});

	// Pins the include list of inherited.scss and its order: a partial added to
	// platinum.scss has to be added there too.
	it("is Platinum's compiled sheet, without the screen savers, under the placeholder", () => {
		const whole = bodyOf(flushLeft(platinum), "@layer classicy.package {");
		const savers = whole.indexOf("\n.classicySaver");
		expect(savers).toBeGreaterThan(0);
		const expected = whole
			.slice(0, savers)
			.replaceAll(
				"[data-classicy-appearance=platinum]",
				`[data-classicy-appearance=${INHERITED_PLACEHOLDER}]`,
			);
		const layer = bodyOf(
			bodyOf(flushLeft(inherited), "@layer classicy.package {"),
			"@layer inherited {",
		);
		// Not `toBe` on the two texts: a diff of a megabyte takes minutes.
		const actualLines = layer.split("\n");
		const expectedLines = expected.split("\n");
		const differs = expectedLines.findIndex(
			(line, index) => line !== actualLines[index],
		);
		expect(actualLines[differs]).toBe(expectedLines[differs]);
		expect(actualLines.length).toBe(expectedLines.length);
		expect(layer === expected).toBe(true);
	});

	it("names the placeholder only in the scope selector", () => {
		expect(INHERITED_PLACEHOLDER).toBe("kaleidoscope-placeholder");
		const scoped = inherited.split(
			`[data-classicy-appearance=${INHERITED_PLACEHOLDER}]`,
		).length;
		expect(scoped).toBeGreaterThan(1);
		expect(inherited.split(INHERITED_PLACEHOLDER).length).toBe(scoped);
	});

	it("needs nothing beside itself", () => {
		expect(inherited.match(/url\((?!["']?data:)[^)]{0,80}/g)).toBeNull();
		expect(inherited).not.toMatch(/@font-face/);
		expect(inherited).not.toMatch(/@import/);
		expect(inherited).not.toMatch(/!important/);
		expect(inherited.match(/[^\p{ASCII}]/gu)).toBeNull();
	});
});
