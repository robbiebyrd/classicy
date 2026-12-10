import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import system7 from "./system7.json";

// EVIDENCE.md (the package root) keeps one row per value System 7 draws, with
// the theme value or stylesheet text that holds it in its Pinned column. This
// test reads every pin and checks it against system7.json and the component
// stylesheets, so the table cannot drift from what ships: a value that moves
// fails here until its row moves with it. It also checks the Status counts in
// the summary table at the top.

const srcDir = path.resolve(import.meta.dirname);
const evidence = readFileSync(path.join(srcDir, "../EVIDENCE.md"), "utf8");
const componentsDir = path.join(srcDir, "styles/components");

const STATUSES = ["Measured", "Read", "Documented", "Adapted"] as const;

interface EvidenceRow {
	element: string;
	theme: string;
	status: string;
	pins: string[];
}

const cells = (line: string): string[] =>
	line
		.trim()
		.replace(/^\||\|$/g, "")
		.split("|")
		.map((cell) => cell.trim());

/** The value rows: every seven-column table row but headers and rules. */
const rows: EvidenceRow[] = evidence
	.split("\n")
	.filter((line) => line.startsWith("|"))
	.map(cells)
	.filter((c) => c.length === 7 && c[0] !== "Element" && !/^-+$/.test(c[0]))
	.map(([element, theme, , status, pinned]) => ({
		element,
		theme,
		status,
		pins: [...pinned.matchAll(/`([^`]+)`/g)].map((m) => m[1]),
	}));

const presets = new Map(
	system7.presets.map((preset) => [preset.id, preset as unknown]),
);

function lookup(themeId: string, dotted: string): unknown {
	let node = presets.get(themeId);
	if (node === undefined)
		throw new Error(`EVIDENCE.md names an unknown theme "${themeId}"`);
	for (const key of dotted.split(".")) {
		if (node === null || typeof node !== "object" || !Object.hasOwn(node, key))
			return undefined;
		node = (node as Record<string, unknown>)[key];
	}
	return node;
}

const hex = (value: unknown): unknown =>
	typeof value === "number"
		? `#${value.toString(16).padStart(6, "0").toUpperCase()}`
		: value;

describe("EVIDENCE.md", () => {
	it("has value rows, each with a known status and at least one pin", () => {
		expect(rows.length).toBeGreaterThan(30);
		for (const row of rows) {
			expect(STATUSES, `${row.element} (${row.theme})`).toContain(row.status);
			expect(
				row.pins.length,
				`${row.element} (${row.theme}) pins nothing`,
			).toBeGreaterThan(0);
		}
	});

	it("counts each status in its summary table", () => {
		for (const status of STATUSES) {
			const line = evidence
				.split("\n")
				.find((l) => l.startsWith(`| ${status} |`));
			expect(line, `summary row for ${status}`).toBeDefined();
			const stated = Number(cells(line as string)[2]);
			expect(stated, `${status} rows`).toBe(
				rows.filter((r) => r.status === status).length,
			);
		}
	});

	const pins = rows.flatMap((row) => row.pins.map((pin) => ({ row, pin })));

	it.each(pins)("$row.element ($row.theme): $pin", ({ pin }) => {
		const scss = /^scss:([\w.-]+\.scss):(.+)$/.exec(pin);
		if (scss) {
			const [, file, text] = scss;
			expect(readFileSync(path.join(componentsDir, file), "utf8")).toContain(
				text,
			);
			return;
		}
		const theme = /^([\w-]+):([\w.]+)=(.+)$/.exec(pin);
		expect(theme, `unreadable pin "${pin}"`).not.toBeNull();
		const [, themeId, dotted, expected] = theme as RegExpExecArray;
		const actual = lookup(themeId, dotted);
		expect(actual, `${themeId} has no ${dotted}`).toBeDefined();
		expect(String(expected.startsWith("#") ? hex(actual) : actual)).toBe(
			expected,
		);
	});
});
