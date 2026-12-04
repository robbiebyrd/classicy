import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { runtimeImportGraph } from "./runtimeImportGraph";

// Fixtures live in a temporary folder, removed after the file's tests; the
// helper takes an entry relative to the repo root.
const dir = mkdtempSync(path.join(tmpdir(), "runtimeImportGraph-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const graphOf = (name: string, text: string): string[] => {
	const file = path.join(dir, name);
	writeFileSync(file, text);
	return runtimeImportGraph(path.relative(process.cwd(), file)).filter(
		(entry) => entry.startsWith("package:"),
	);
};

describe("runtimeImportGraph", () => {
	it.each([
		["a.ts"],
		["a.tsx"],
	])("leaves out a type-position typeof import() (%s)", (name) => {
		expect(
			graphOf(
				`typeof-${name}`,
				'export type P = typeof import("zz-type-position");\n',
			),
		).toEqual([]);
	});

	it.each([
		["a.ts"],
		["a.tsx"],
	])("leaves out import text inside a regex literal (%s)", (name) => {
		expect(
			graphOf(
				`regex-${name}`,
				'export const pattern = /^import "zz-in-regex";$/;\n',
			),
		).toEqual([]);
	});

	it.each([
		["at column 0", 'import "zz-in-jsx";'],
		["indented", '\timport "zz-in-jsx";'],
	])("leaves out import text inside JSX text, %s", (_, line) => {
		expect(
			graphOf(
				`jsx-${line.startsWith("\t") ? "indented" : "column0"}.tsx`,
				[
					'import "zz-before-jsx";',
					"export const A = () => (",
					"\t<pre>",
					line,
					"\t</pre>",
					");",
					"",
				].join("\n"),
			),
		).toEqual(["package:zz-before-jsx"]);
	});

	it("counts static imports, re-exports and import() calls, not type-only imports", () => {
		expect(
			graphOf(
				"mixed.ts",
				[
					'import "zz-side-effect";',
					'import { a } from "zz-named";',
					'import type { T } from "zz-type-only";',
					'import { type U } from "zz-type-names";',
					'export { b } from "zz-reexport";',
					'export type { V } from "zz-type-reexport";',
					'export const load = () => import("zz-dynamic");',
					'export type P = typeof import("zz-type-position");',
					'export const pattern = /^import "zz-in-regex";$/;',
					"export const c = [a];",
					"",
				].join("\n"),
			).sort(),
		).toEqual(
			[
				"package:zz-dynamic",
				"package:zz-named",
				"package:zz-reexport",
				"package:zz-side-effect",
			].sort(),
		);
	});

	it("counts a top-level import() statement", () => {
		expect(graphOf("call.ts", 'import("zz-call");\n')).toEqual([
			"package:zz-call",
		]);
	});
});
