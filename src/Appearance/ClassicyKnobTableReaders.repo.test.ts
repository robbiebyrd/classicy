import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readClassicyReferenceDocs } from "@/__tests__/classicyDocsText";

// Review of round 3 (shell), finding 21: a knob that stopped being read went
// unflagged (the guide's `--pager-*` overrides, its line pitch and its
// content size could all be removed with every test passing), and finding
// 22: two rows of the knob table named a file that reads neither knob. Every
// row of AGENT-REFERENCE §8's knob-families table names the files that read
// its variable ("Read by"); each named file must read it.

const TABLE_HEAD =
	"| Theme JSON (`measurements.…`) | Variable | Platinum | Options tab (label, range) | Structural | Read by |";

type Row = { variable: string; readers: string[] };

const rows = (): Row[] => {
	const lines = readClassicyReferenceDocs().split("\n");
	const start = lines.indexOf(TABLE_HEAD);
	if (start === -1) throw new Error("no knob-families table");
	const out: Row[] = [];
	for (const line of lines.slice(start + 2)) {
		if (!line.startsWith("| `")) break;
		const cells = line.split("|").map((cell) => cell.trim());
		const variable = cells[2].replaceAll("`", "");
		// The cell's file names, notes in parentheses aside.
		const readers = cells[6].match(/[\w.-]+\.(?:scss|tsx|ts)\b/g) ?? [];
		out.push({ variable, readers });
	}
	return out;
};

// Every source file under src/ and the packages, by its name (tracked, or
// new and not ignored).
const filesByName = (() => {
	const map = new Map<string, string[]>();
	const args = ["ls-files", "--cached", "--others", "--exclude-standard"];
	const listed = execFileSync("git", [...args, "src", "packages"], {
		encoding: "utf8",
		maxBuffer: 64 * 1024 * 1024,
	});
	for (const file of listed.split("\n").filter(Boolean)) {
		const name = path.basename(file);
		map.set(name, [...(map.get(name) ?? []), file]);
	}
	return map;
})();

describe("AGENT-REFERENCE §8's knob table names each knob's readers", () => {
	const table = rows();

	it("is read in full", () => {
		expect(table.length).toBeGreaterThan(100);
		for (const row of table)
			expect(row.readers.length, row.variable).toBeGreaterThan(0);
	});

	it("every reader it names reads the knob's variable", () => {
		const wrong: string[] = [];
		for (const { variable, readers } of table) {
			for (const reader of readers) {
				const files = filesByName.get(reader) ?? [];
				const reads = files.some((file) =>
					readFileSync(file, "utf8").includes(variable),
				);
				if (!reads) wrong.push(`${variable}: ${reader}`);
			}
		}
		expect(wrong).toEqual([]);
	});

	it("names the guide's readers: its sheet, its panels and its placement", () => {
		const readers = (variable: string) =>
			table.find((row) => row.variable === variable)?.readers;
		expect(readers("--apple-guide-content-width")).toEqual(["AppleGuide.scss"]);
		// The page's line budget (the window is as tall as each page, Mac OS
		// 8.5; the shell track's 8.5 difference M8).
		expect(readers("--apple-guide-panel-lines")).toEqual([
			"AppleGuidePanels.tsx",
		]);
		expect(readers("--apple-guide-window-left")).toEqual([
			"AppleGuideWindowPlacement.internal.ts",
		]);
	});
});
