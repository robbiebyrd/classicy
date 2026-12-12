import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
	classicyEvidenceDuplicateRows,
	classicyEvidencePinFileProblem,
	classicyEvidencePinPath,
	classicyEvidenceSharedValuePins,
	classicyEvidenceSummaryProblems,
	classicyEvidenceThemeProblems,
	classicyEvidenceUnusedDefinition,
	readClassicyEvidenceRows,
	stripClassicyScssComments,
} from "./evidenceTable";

// The named columns sit away from the positions the reader falls back to
// (Element 0, Theme 1), so a reader that stops looking them up fails.
const TABLE = `| Value | Status | Theme | Pinned | Element | Source |
| --- | --- | --- | --- | --- | --- |
| 16 px | Measured | both | \`a:size=16\`<br>\`b:size=16\` | Bar | capture |
| 11 px | Measured | both | \`a:size=11\` | Box | capture |
| runs | Measured | both | \`scss:_X.scss:$corner: 1;\` | Corner | capture |
| gray | Measured | A | \`a:track=#777777\`<br>\`b:track=#000000\` | Track | capture |
| again | Measured | both | \`a:size=16\`<br>\`b:size=16\` | Bar | capture |
| black | Measured | Neither | \`a:ink=#000000\` | Ink | capture |
| 500 ms | Measured | both | \`layout:delay=500\`<br>\`src:timer.ts:500\` | Delay | capture |
| 4 px | Measured | A | \`*:gap=4\`<br>\`b:gap=4\` | Gap | capture |
`;

const THEMES = { A: ["a"], B: ["b"], both: ["a", "b"] };

describe("readClassicyEvidenceRows' checks", () => {
	const rows = readClassicyEvidenceRows(TABLE);
	const problems = (element: string) =>
		rows
			.filter((row) => row.element === element)
			.flatMap((row) => classicyEvidenceThemeProblems(row, THEMES));

	it("reads Element and Theme from the header", () => {
		expect(rows[0]).toMatchObject({
			element: "Bar",
			theme: "both",
			status: "Measured",
			pins: ["a:size=16", "b:size=16"],
		});
	});

	it("passes a both row that pins each theme", () => {
		expect(problems("Bar")).toEqual([]);
	});

	it("fails a both row that pins one theme only", () => {
		expect(problems("Box")).toEqual(["Box (both): pins nothing of b"]);
	});

	it("exempts a row pinned by stylesheet text alone", () => {
		expect(problems("Corner")).toEqual([]);
	});

	it("fails a themed row pinned by layout: and src: alone", () => {
		expect(problems("Delay")).toEqual([
			"Delay (both): pins nothing of a",
			"Delay (both): pins nothing of b",
		]);
	});

	it("checks a row's named pins beside a * pin", () => {
		expect(problems("Gap")).toEqual(['Gap (A): pins b, not a theme of "A"']);
	});

	it("fails a single-theme row that pins another theme", () => {
		expect(problems("Track")).toEqual([
			'Track (A): pins b, not a theme of "A"',
		]);
	});

	it("fails a Theme label it does not know", () => {
		expect(problems("Ink")).toEqual(['Ink (Neither): unknown Theme "Neither"']);
	});

	it("finds a repeated Element and Theme", () => {
		expect(classicyEvidenceDuplicateRows(rows)).toEqual([
			"Bar (both) is listed twice",
		]);
	});
});

describe("classicyEvidenceUnusedDefinition", () => {
	it("passes a Sass variable the stylesheet uses", () => {
		const sheet = "$corner: 1;\n$corner-big: 2;\na { b: $corner; }";
		expect(classicyEvidenceUnusedDefinition("$corner: 1;", sheet)).toBe(
			undefined,
		);
	});

	it("fails a Sass variable only a longer name uses", () => {
		const sheet = "$corner: 1;\na { b: $corner-big; }";
		expect(classicyEvidenceUnusedDefinition("$corner: 1;", sheet)).toBe(
			"$corner",
		);
	});

	it("fails a custom property that is only defined, however often", () => {
		const sheet = "a { --ink: red; }\nb { --ink: blue; }";
		expect(classicyEvidenceUnusedDefinition("--ink: red;", sheet)).toBe(
			"--ink",
		);
	});

	it("fails a name only a comment uses", () => {
		const sheet =
			"$corner: 1;\n// $corner\n/* var(--ink) $corner */\na { --ink: red; }";
		expect(classicyEvidenceUnusedDefinition("$corner: 1;", sheet)).toBe(
			"$corner",
		);
		expect(classicyEvidenceUnusedDefinition("--ink: red;", sheet)).toBe(
			"--ink",
		);
	});

	it("passes a custom property read through var()", () => {
		const sheet = "a { --ink: red; }\nb { color: var(--ink); }";
		expect(classicyEvidenceUnusedDefinition("--ink: red;", sheet)).toBe(
			undefined,
		);
	});

	it("ignores text that defines nothing", () => {
		expect(classicyEvidenceUnusedDefinition("color: red;", "")).toBe(undefined);
	});
});

describe("Theme labels and pin kinds beyond System 7's", () => {
	const table = `| Windows name | Value | Status | Pinned | Scheme | Source | Element |
| --- | --- | --- | --- | --- | --- | --- |
| SM_CX | 4 px | Read | \`std:gap=4\` | all | INF | Gap |
| — | 500 ms | Read | \`layout:delay=500\`<br>\`src:timer.ts:55\`<br>\`file:assets/a.webp\`<br>\`std:gap=4\` | Standard | INF | Delay |
`;
	const rows = readClassicyEvidenceRows(table, "Scheme");

	it("reads the theme from a column the package names", () => {
		expect(rows.map((row) => [row.element, row.theme])).toEqual([
			["Gap", "all"],
			["Delay", "Standard"],
		]);
	});

	it("lets an every-theme row pin any theme", () => {
		expect(
			classicyEvidenceThemeProblems(rows[0], {
				all: "every",
				Standard: ["std"],
			}),
		).toEqual([]);
	});

	it("counts layout:, src: and file: pins as no theme's", () => {
		expect(
			classicyEvidenceThemeProblems(rows[1], {
				all: "every",
				Standard: ["std"],
			}),
		).toEqual([]);
	});
});

describe("* pins", () => {
	const table = `| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Gap | both | 4 px | Measured | \`*:gap=4\` | capture |
`;
	const [row] = readClassicyEvidenceRows(table);

	it("cover every theme a label names", () => {
		expect(row.pins).toEqual(["*:gap=4"]);
		expect(classicyEvidenceThemeProblems(row, THEMES)).toEqual([]);
	});
});

describe("cells", () => {
	const table = `| Element | Theme | Status | Pinned |
| --- | --- | --- | --- |
| Or | both | Measured | \`*:rule=a \\| b\`<br>\`scss:_X.scss:a \\|\\| b\` |
`;

	it("keeps an escaped pipe in its cell, in a code span too", () => {
		const [row] = readClassicyEvidenceRows(table);
		expect(row).toMatchObject({ element: "Or", status: "Measured" });
		expect(row.pins).toEqual(["*:rule=a | b", "scss:_X.scss:a || b"]);
	});
});

describe("every-theme rows", () => {
	const table = `| Element | Theme | Status | Pinned |
| --- | --- | --- | --- |
| Name | all | Read | \`a:name=A\`<br>\`b:name=B\` |
| Gap | all | Read | \`a:gap=4\` |
| Ring | all | Read | \`*:ring=1\`<br>\`a:size=1\` |
`;
	const rows = readClassicyEvidenceRows(table);
	const presets: Record<string, Record<string, unknown>> = {
		a: { name: "A", gap: 4, ring: 1, size: 1 },
		b: { name: "B", gap: 4, ring: 1, size: 2 },
		c: { name: "C", gap: 4, ring: 1, size: 2 },
	};
	const valuesAt = (dotted: string) =>
		Object.values(presets).map((preset) => preset[dotted]);
	const problems = (element: string) =>
		rows
			.filter((row) => row.element === element)
			.flatMap((row) =>
				classicyEvidenceSharedValuePins(row, { all: "every" }, valuesAt),
			);

	it("let named pins sample a value the presets do not share", () => {
		expect(problems("Name")).toEqual([]);
		expect(problems("Ring")).toEqual([]);
	});

	it("fail a named pin of a value every preset holds", () => {
		expect(problems("Gap")).toEqual([
			"Gap (all): every preset holds gap as a does; pin it as *:gap",
		]);
	});

	it("leave rows of other labels alone", () => {
		const [row] = readClassicyEvidenceRows(
			table.replace("| Gap | all |", "| Gap | A |"),
		).filter((r) => r.element === "Gap");
		expect(classicyEvidenceSharedValuePins(row, THEMES, valuesAt)).toEqual([]);
	});
});

describe("classicyEvidenceSummaryProblems", () => {
	const rows = readClassicyEvidenceRows(`| Element | Theme | Status | Pinned |
| --- | --- | --- | --- |
| Bar | both | Measured | \`*:size=16\` |
| Box | both | Read | \`*:size=11\` |
`);
	const summary = (lines: string) =>
		`| Status | Meaning | Rows |\n| --- | --- | --- |\n${lines}`;

	it("passes one correct row per status", () => {
		expect(
			classicyEvidenceSummaryProblems(
				summary("| Measured | m | 1 |\n| Read | r | 1 |\n"),
				rows,
				["Measured", "Read"],
			),
		).toEqual([]);
	});

	it("fails a second row for a status, and its wrong count", () => {
		expect(
			classicyEvidenceSummaryProblems(
				summary(
					"| Measured | m | 1 |\n| Read | r | 1 |\n| Measured | m | 7 |\n",
				),
				rows,
				["Measured", "Read"],
			),
		).toEqual([
			"2 summary rows for Measured, not one",
			"the summary counts 7 Measured rows; the tables hold 1",
		]);
	});

	it("fails a missing row", () => {
		expect(
			classicyEvidenceSummaryProblems(summary("| Read | r | 1 |\n"), rows, [
				"Measured",
				"Read",
			]),
		).toEqual(["0 summary rows for Measured, not one"]);
	});
});

describe("classicyEvidencePinPath", () => {
	const root = mkdtempSync(path.join(tmpdir(), "classicy-evidence-"));
	mkdirSync(path.join(root, "src/assets"), { recursive: true });
	writeFileSync(path.join(root, "outside.ts"), "");

	it("resolves a path inside its directory", () => {
		expect(
			classicyEvidencePinPath(path.join(root, "src"), "assets/a.webp"),
		).toBe(path.join(root, "src/assets/a.webp"));
	});

	it("refuses a path .. takes out of its directory", () => {
		expect(
			classicyEvidencePinPath(path.join(root, "src"), "../outside.ts"),
		).toBeUndefined();
		expect(
			classicyEvidencePinPath(
				path.join(root, "src"),
				"assets/../../outside.ts",
			),
		).toBeUndefined();
		expect(
			classicyEvidencePinPath(path.join(root, "src"), ".."),
		).toBeUndefined();
	});

	it("refuses the directory itself and an absolute path", () => {
		expect(
			classicyEvidencePinPath(path.join(root, "src"), "."),
		).toBeUndefined();
		expect(
			classicyEvidencePinPath(path.join(root, "src"), "/etc/hostname"),
		).toBeUndefined();
	});

	it("keeps a name that only starts with two dots", () => {
		expect(classicyEvidencePinPath(path.join(root, "src"), "..a.ts")).toBe(
			path.join(root, "src/..a.ts"),
		);
	});
});

describe("stripClassicyScssComments", () => {
	it("drops block and line comments", () => {
		expect(
			stripClassicyScssComments("a { /* $x */ b: 1; } // $x\nc { d: 2; }"),
		).toBe("a {  b: 1; } \nc { d: 2; }");
	});

	it("keeps strings and an unquoted url()", () => {
		const sheet =
			'a { b: "//not /* a comment"; c: url(http://x/y.png); d: url( //z ); }';
		expect(stripClassicyScssComments(sheet)).toBe(sheet);
	});
});

describe("classicyEvidencePinFileProblem", () => {
	const root = mkdtempSync(path.join(tmpdir(), "classicy-evidence-"));
	const src = path.join(root, "src");
	mkdirSync(path.join(src, "assets"), { recursive: true });
	writeFileSync(path.join(src, "assets/a.webp"), "");
	writeFileSync(path.join(root, "outside.ts"), "");

	it("passes a file inside the directory", () => {
		expect(
			classicyEvidencePinFileProblem(src, "assets/a.webp"),
		).toBeUndefined();
	});

	it("fails a directory, a missing file and a file outside", () => {
		expect(classicyEvidencePinFileProblem(src, "assets")).toBe(
			`no file assets in ${src}`,
		);
		expect(classicyEvidencePinFileProblem(src, "assets/b.webp")).toBe(
			`no file assets/b.webp in ${src}`,
		);
		expect(classicyEvidencePinFileProblem(src, "../outside.ts")).toBe(
			`../outside.ts lies outside ${src}`,
		);
	});
});
