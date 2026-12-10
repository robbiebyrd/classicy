import { describe, expect, it } from "vitest";
import {
	classicyEvidenceDuplicateRows,
	classicyEvidenceThemeProblems,
	classicyEvidenceUnusedDefinition,
	readClassicyEvidenceRows,
} from "./evidenceTable";

const TABLE = `| Element | Theme | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- |
| Bar | both | 16 px | Measured | \`a:size=16\`<br>\`b:size=16\` | capture |
| Box | both | 11 px | Measured | \`a:size=11\` | capture |
| Corner | both | runs | Measured | \`scss:_X.scss:$corner: 1;\` | capture |
| Track | A | gray | Measured | \`a:track=#777777\`<br>\`b:track=#000000\` | capture |
| Bar | both | again | Measured | \`a:size=16\`<br>\`b:size=16\` | capture |
| Ink | Neither | black | Measured | \`a:ink=#000000\` | capture |
`;

const THEMES = { A: ["a"], B: ["b"], both: ["a", "b"] };

describe("readClassicyEvidenceRows' checks", () => {
	const rows = readClassicyEvidenceRows(TABLE);
	const problems = (element: string) =>
		rows
			.filter((row) => row.element === element)
			.flatMap((row) => classicyEvidenceThemeProblems(row, THEMES));

	it("reads Element and Theme from the header", () => {
		expect(rows[0]).toMatchObject({ element: "Bar", theme: "both" });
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
	const table = `| Element | Scheme | Windows name | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Gap | all | SM_CX | 4 px | Read | \`std:gap=4\` | INF |
| Delay | Standard | — | 500 ms | Read | \`layout:delay=500\`<br>\`src:timer.ts:55\`<br>\`file:assets/a.webp\`<br>\`std:gap=4\` | INF |
`;
	const rows = readClassicyEvidenceRows(table, "Scheme");

	it("reads the theme from a column the package names", () => {
		expect(rows.map((row) => row.theme)).toEqual(["all", "Standard"]);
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
