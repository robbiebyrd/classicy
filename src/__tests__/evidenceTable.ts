import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Checks an Appearance Package's EVIDENCE.md against what the package ships.
// The file keeps one row per value the package draws, in Markdown tables
// whose header names a `Status` and a `Pinned` column (a value table; any
// other table, such as a list of differences from another project, is left
// alone). Each Pinned cell holds one or more checks in backticks:
//
// - `<theme>:<dotted.path>=<value>`: the value at that path of the package
//   JSON's preset with that id (`defaults` names the JSON's `defaults`). A
//   value starting with `#` compares the stored integer as #RRGGBB.
// - `scss:<file>:<text>`: the text appears in that stylesheet, found in the
//   first of `stylesDirs` that holds it.
//
// It also checks that every row has a known status and at least one pin, and
// that the summary table (a row `| <Status> | <meaning> | <count> |` per
// status) counts the rows of each status. Used by each package's
// `*Evidence.test.ts`.

export interface ClassicyEvidenceOptions {
	/** The EVIDENCE.md to check. */
	evidencePath: string;
	/** The package's JSON (`defaults` and `presets`). */
	packageJson: { defaults: unknown; presets: readonly { id: string }[] };
	/** Directories `scss:` pins are looked up in, in order. */
	stylesDirs: readonly string[];
	/** The statuses a row may carry, each counted in the summary table. */
	statuses: readonly string[];
	/** Fewest value rows the file may hold (a guard against a parse that finds none). */
	minRows: number;
}

interface EvidenceRow {
	label: string;
	status: string;
	pins: string[];
}

const cells = (line: string): string[] =>
	line
		.trim()
		.replace(/^\||\|$/g, "")
		.split("|")
		.map((cell) => cell.trim());

const isRule = (row: string[]): boolean => row.every((c) => /^:?-+:?$/.test(c));

/** The value rows of every table whose header has Status and Pinned columns. */
export function readClassicyEvidenceRows(markdown: string): EvidenceRow[] {
	const rows: EvidenceRow[] = [];
	let header: string[] | null = null;
	for (const line of markdown.split("\n")) {
		if (!line.startsWith("|")) {
			header = null;
			continue;
		}
		const row = cells(line);
		if (header === null) {
			header = row;
			continue;
		}
		if (isRule(row)) continue;
		const status = header.indexOf("Status");
		const pinned = header.indexOf("Pinned");
		if (status < 0 || pinned < 0) continue;
		rows.push({
			label: `${row[0]} (${row[1]})`,
			status: row[status],
			pins: [...(row[pinned] ?? "").matchAll(/`([^`]+)`/g)].map((m) => m[1]),
		});
	}
	return rows;
}

const hex = (value: unknown): unknown =>
	typeof value === "number"
		? `#${value.toString(16).padStart(6, "0").toUpperCase()}`
		: value;

export function describeClassicyEvidence(
	options: ClassicyEvidenceOptions,
): void {
	const markdown = readFileSync(options.evidencePath, "utf8");
	const rows = readClassicyEvidenceRows(markdown);
	const themes = new Map<string, unknown>(
		options.packageJson.presets.map((preset) => [preset.id, preset]),
	);
	themes.set("defaults", options.packageJson.defaults);

	const lookup = (themeId: string, dotted: string): unknown => {
		let node = themes.get(themeId);
		if (node === undefined)
			throw new Error(`EVIDENCE.md names an unknown theme "${themeId}"`);
		for (const key of dotted.split(".")) {
			if (
				node === null ||
				typeof node !== "object" ||
				!Object.hasOwn(node, key)
			)
				return undefined;
			node = (node as Record<string, unknown>)[key];
		}
		return node;
	};

	describe(path.basename(options.evidencePath), () => {
		it("has value rows, each with a known status and at least one pin", () => {
			expect(rows.length).toBeGreaterThanOrEqual(options.minRows);
			for (const row of rows) {
				expect(options.statuses, row.label).toContain(row.status);
				expect(row.pins.length, `${row.label} pins nothing`).toBeGreaterThan(0);
			}
		});

		it("counts each status in its summary table", () => {
			for (const status of options.statuses) {
				const line = markdown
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

		it.each(pins)("$row.label: $pin", ({ pin }) => {
			const scss = /^scss:([\w./-]+\.scss):(.+)$/.exec(pin);
			if (scss) {
				const [, file, text] = scss;
				const found = options.stylesDirs
					.map((dir) => path.join(dir, file))
					.find((candidate) => existsSync(candidate));
				expect(found, `no stylesheet ${file}`).toBeDefined();
				expect(readFileSync(found as string, "utf8")).toContain(text);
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
}
