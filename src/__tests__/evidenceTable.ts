import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { describe, expect, it } from "vitest";

// Checks an Appearance Package's EVIDENCE.md against what the package ships.
// The file keeps one row per value the package draws, in Markdown tables
// whose header names a `Status` and a `Pinned` column (a value table; any
// other table, such as a list of differences from another project, is left
// alone). Each Pinned cell holds one or more checks in backticks:
//
// - `<theme>:<dotted.path>=<value>`: the value at that path of the package
//   JSON's preset with that id (`defaults` names the JSON's `defaults`; with
//   `fallbackToDefaults`, a path a preset lacks is read from `defaults`, as a
//   package that fills its presets from its defaults at registration draws
//   it). A value starting with `#` compares the stored integer as #RRGGBB.
//   The theme `*` is every preset: the value must hold in each.
// - `layout:<dotted.path>=<value>`: the value in the package JSON's `layout`.
// - `src:<file>:<text>`: the text appears in that file under `srcDir`.
// - `file:<file>`: that file exists under `srcDir` (an asset the package
//   ships).
// - `scss:<file>:<text>`: the text appears in that stylesheet, found in the
//   first of `stylesDirs` that holds it, outside its comments. When the text
//   defines a Sass variable (`$name:`) or a custom property (`--name:`), that
//   name must also be used in the same stylesheet, beyond its definitions and
//   its comments.
//
// A `src:`, `file:` or `scss:` pin names a file (not a directory) inside its
// directory: a path that `..` takes out of it fails. Cells split as GitHub
// splits them: on every pipe but an escaped one (`\|`), which stands for a
// pipe in the cell, code spans included.
//
// It also checks that every row has a known status and at least one pin, that
// no two rows share an Element and a Theme, that each row's theme pins cover
// the themes its Theme cell names (`themeColumn`), that an every-theme row
// pins a value all presets share as `*`, and that the summary table (one row
// `| <Status> | <meaning> | <count> |` per status) counts the rows of each
// status. Used by each package's `*Evidence.test.ts`.

export interface ClassicyEvidenceOptions {
	/** The EVIDENCE.md to check. */
	evidencePath: string;
	/** The package's JSON (`defaults` and `presets`). */
	packageJson: {
		defaults: unknown;
		presets: readonly { id: string }[];
		layout?: unknown;
	};
	/** The package's `src/`, for `src:` and `file:` pins. */
	srcDir?: string;
	/** Read a path a preset lacks from `defaults` (see above). */
	fallbackToDefaults?: boolean;
	/** The header of the column naming a row's theme (default `Theme`). */
	themeHeader?: string;
	/** Directories `scss:` pins are looked up in, in order. */
	stylesDirs: readonly string[];
	/** The statuses a row may carry, each counted in the summary table. */
	statuses: readonly string[];
	/** Fewest value rows the file may hold (a guard against a parse that finds none). */
	minRows: number;
	/**
	 * Each label the Theme column may hold, with the theme ids a row so
	 * labeled stands for: its theme pins must name only those ids, and at
	 * least one for each (a row pinned by stylesheet text alone is exempt from
	 * the second rule; `layout:`, `src:` and `file:` pins are not). A `*` pin
	 * counts for every theme. `"every"` stands for every preset: the row may
	 * pin any theme, a value that holds in all of them as `*` (a named pin of
	 * a value every preset holds fails), a scheme's own as its id, a sample of
	 * a value the schemes do not share. A row whose Theme cell is not a key
	 * fails.
	 */
	themeColumn: Readonly<Record<string, readonly string[] | "every">>;
}

export interface ClassicyEvidenceRow {
	element: string;
	theme: string;
	label: string;
	status: string;
	pins: string[];
}

/**
 * A table line's cells, split as GitHub Flavored Markdown splits them: on
 * every pipe but an escaped one (`\|`), which stays in its cell as a pipe,
 * inside a code span too. An unescaped pipe in a code span ends the cell, as
 * GitHub draws it.
 */
const cells = (line: string): string[] => {
	const body = line.trim();
	const out: string[] = [];
	let cell = "";
	for (let i = 0; i < body.length; i++) {
		if (body[i] === "\\" && body[i + 1] === "|") {
			cell += "|";
			i++;
		} else if (body[i] === "|") {
			out.push(cell);
			cell = "";
		} else cell += body[i];
	}
	out.push(cell);
	if (body.startsWith("|")) out.shift();
	if (/(^|[^\\])\|$/.test(body)) out.pop();
	return out.map((c) => c.trim());
};

const isRule = (row: string[]): boolean => row.every((c) => /^:?-+:?$/.test(c));

const column = (header: string[], name: string, fallback: number): number => {
	const index = header.indexOf(name);
	return index < 0 ? fallback : index;
};

/** The value rows of every table whose header has Status and Pinned columns. */
export function readClassicyEvidenceRows(
	markdown: string,
	themeHeader = "Theme",
): ClassicyEvidenceRow[] {
	const rows: ClassicyEvidenceRow[] = [];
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
		const element = row[column(header, "Element", 0)] ?? "";
		const theme = row[column(header, themeHeader, 1)] ?? "";
		rows.push({
			element,
			theme,
			label: `${element} (${theme})`,
			status: row[status],
			pins: [...(row[pinned] ?? "").matchAll(/`([^`]+)`/g)].map((m) => m[1]),
		});
	}
	return rows;
}

const SCSS_PIN = /^scss:([\w./-]+\.scss):(.+)$/;
const SRC_PIN = /^src:([\w./-]+):(.+)$/;
const FILE_PIN = /^file:([\w./-]+)$/;
const LAYOUT_PIN = /^layout:([\w.]+)=(.+)$/;
const THEME_PIN = /^([\w-]+|\*):([\w.]+)=(.+)$/;
const NOT_THEME = /^(scss|src|file|layout):/;

/** The theme id a pin checks, or undefined for a pin of another kind. */
const pinThemeId = (pin: string): string | undefined =>
	NOT_THEME.test(pin) ? undefined : THEME_PIN.exec(pin)?.[1];

/** What is wrong with a row's theme pins for its Theme cell, one line each. */
export function classicyEvidenceThemeProblems(
	row: ClassicyEvidenceRow,
	themeColumn: ClassicyEvidenceOptions["themeColumn"],
): string[] {
	if (!Object.hasOwn(themeColumn, row.theme))
		return [`${row.label}: unknown Theme "${row.theme}"`];
	const ids = themeColumn[row.theme];
	if (ids === "every") return [];
	const pinned = row.pins
		.map(pinThemeId)
		.filter((id): id is string => id !== undefined);
	const problems = pinned
		.filter((id) => id !== "*" && !ids.includes(id))
		.map((id) => `${row.label}: pins ${id}, not a theme of "${row.theme}"`);
	const stylesheetAlone =
		row.pins.length > 0 && row.pins.every((pin) => pin.startsWith("scss:"));
	if (!pinned.includes("*") && !stylesheetAlone)
		for (const id of ids)
			if (!pinned.includes(id))
				problems.push(`${row.label}: pins nothing of ${id}`);
	return problems;
}

/**
 * The named theme pins of an every-theme row whose value every preset holds,
 * one line each. Such a value is pinned as `*`, so a preset that departs from
 * it later fails; a named pin in an every-theme row is a sample of a value
 * the presets do not share. `valuesAt` gives each preset's value at a dotted
 * path.
 */
export function classicyEvidenceSharedValuePins(
	row: ClassicyEvidenceRow,
	themeColumn: ClassicyEvidenceOptions["themeColumn"],
	valuesAt: (dotted: string) => readonly unknown[],
): string[] {
	if (!Object.hasOwn(themeColumn, row.theme)) return [];
	if (themeColumn[row.theme] !== "every") return [];
	const problems: string[] = [];
	for (const pin of row.pins) {
		const id = pinThemeId(pin);
		if (id === undefined || id === "*") continue;
		const dotted = (THEME_PIN.exec(pin) as RegExpExecArray)[2];
		const values = valuesAt(dotted);
		if (
			values.length > 1 &&
			values.every((value) => isDeepStrictEqual(value, values[0]))
		)
			problems.push(
				`${row.label}: every preset holds ${dotted} as ${id} does; pin it as *:${dotted}`,
			);
	}
	return problems;
}

/** Rows that repeat an earlier row's Element and Theme, one line each. */
export function classicyEvidenceDuplicateRows(
	rows: readonly ClassicyEvidenceRow[],
): string[] {
	const seen = new Set<string>();
	const problems: string[] = [];
	for (const row of rows) {
		const key = `${row.element}\u0000${row.theme}`;
		if (seen.has(key)) problems.push(`${row.label} is listed twice`);
		seen.add(key);
	}
	return problems;
}

const escapeRegExp = (text: string): string =>
	text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const UNQUOTED_URL = /^url\(\s*[^\s"')]/i;

/**
 * A stylesheet without its comments (`/* … *\/` and Sass's `// …` to the end
 * of the line), leaving strings and an unquoted `url(…)`, whose `//` is no
 * comment, as they are.
 */
export function stripClassicyScssComments(stylesheet: string): string {
	let out = "";
	let i = 0;
	while (i < stylesheet.length) {
		const ch = stylesheet[i];
		if (ch === '"' || ch === "'") {
			let j = i + 1;
			while (j < stylesheet.length && stylesheet[j] !== ch) {
				if (stylesheet[j] === "\\") j++;
				else if (stylesheet[j] === "\n") break;
				j++;
			}
			out += stylesheet.slice(i, j + 1);
			i = j + 1;
		} else if (stylesheet.startsWith("/*", i)) {
			const end = stylesheet.indexOf("*/", i + 2);
			i = end < 0 ? stylesheet.length : end + 2;
		} else if (stylesheet.startsWith("//", i)) {
			const end = stylesheet.indexOf("\n", i);
			i = end < 0 ? stylesheet.length : end;
		} else if (UNQUOTED_URL.test(stylesheet.slice(i, i + 64))) {
			const end = stylesheet.indexOf(")", i);
			const stop = end < 0 ? stylesheet.length : end + 1;
			out += stylesheet.slice(i, stop);
			i = stop;
		} else {
			out += ch;
			i++;
		}
	}
	return out;
}

/**
 * The Sass variable or custom property a stylesheet pin's text defines, when
 * the stylesheet never uses it beyond its definitions; undefined otherwise.
 */
export function classicyEvidenceUnusedDefinition(
	text: string,
	stylesheet: string,
): string | undefined {
	const name = /^\s*(\$[\w-]+|--[\w-]+)\s*:/.exec(text)?.[1];
	if (name === undefined) return undefined;
	const code = stripClassicyScssComments(stylesheet);
	const token = `(?<![\\w-])${escapeRegExp(name)}(?![\\w-])`;
	const count = (pattern: string): number =>
		[...code.matchAll(new RegExp(pattern, "g"))].length;
	return count(token) > count(`${token}\\s*:`) ? undefined : name;
}

/**
 * The file a `src:`, `file:` or `scss:` pin names under its directory, or
 * undefined when the path leaves the directory (`..`, an absolute path).
 */
export function classicyEvidencePinPath(
	root: string,
	file: string,
): string | undefined {
	const base = path.resolve(root);
	const resolved = path.resolve(base, file);
	const relative = path.relative(base, resolved);
	return relative === "" ||
		relative === ".." ||
		relative.startsWith(`..${path.sep}`) ||
		path.isAbsolute(relative)
		? undefined
		: resolved;
}

/**
 * What is wrong with the file a `src:`, `file:` or `scss:` pin names under
 * its directory: it leaves the directory, or is no file (missing, or a
 * directory); undefined when it is a file inside it.
 */
export function classicyEvidencePinFileProblem(
	root: string,
	file: string,
): string | undefined {
	const resolved = classicyEvidencePinPath(root, file);
	if (resolved === undefined) return `${file} lies outside ${root}`;
	try {
		if (statSync(resolved).isFile()) return undefined;
	} catch {}
	return `no file ${file} in ${root}`;
}

/**
 * What is wrong with the summary table, one line each: each status must have
 * exactly one row `| <Status> | <meaning> | <count> |`, its count the number
 * of value rows of that status.
 */
export function classicyEvidenceSummaryProblems(
	markdown: string,
	rows: readonly ClassicyEvidenceRow[],
	statuses: readonly string[],
): string[] {
	const problems: string[] = [];
	const tableRows = markdown
		.split("\n")
		.filter((line) => line.startsWith("|"))
		.map(cells);
	for (const status of statuses) {
		const summary = tableRows.filter((row) => row[0] === status);
		const counted = rows.filter((row) => row.status === status).length;
		if (summary.length !== 1)
			problems.push(`${summary.length} summary rows for ${status}, not one`);
		for (const row of summary)
			if (row[2] !== String(counted))
				problems.push(
					`the summary counts ${row[2]} ${status} rows; the tables hold ${counted}`,
				);
	}
	return problems;
}

const hex = (value: unknown): unknown =>
	typeof value === "number"
		? `#${value.toString(16).padStart(6, "0").toUpperCase()}`
		: value;

export function describeClassicyEvidence(
	options: ClassicyEvidenceOptions,
): void {
	const markdown = readFileSync(options.evidencePath, "utf8");
	const rows = readClassicyEvidenceRows(markdown, options.themeHeader);
	const themes = new Map<string, unknown>(
		options.packageJson.presets.map((preset) => [preset.id, preset]),
	);
	themes.set("defaults", options.packageJson.defaults);

	const walk = (root: unknown, dotted: string): unknown => {
		let node = root;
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
	const lookup = (themeId: string, dotted: string): unknown => {
		const theme = themes.get(themeId);
		if (theme === undefined)
			throw new Error(`EVIDENCE.md names an unknown theme "${themeId}"`);
		const value = walk(theme, dotted);
		return value === undefined && options.fallbackToDefaults
			? walk(options.packageJson.defaults, dotted)
			: value;
	};
	const presetValues = (dotted: string): unknown[] =>
		options.packageJson.presets.map((preset) => lookup(preset.id, dotted));
	const shown = (actual: unknown, expected: string): string =>
		String(expected.startsWith("#") ? hex(actual) : actual);
	const fromSrc = (file: string): string => {
		expect(options.srcDir, `${file}: no srcDir for this package`).toBeDefined();
		const root = options.srcDir as string;
		expect(classicyEvidencePinFileProblem(root, file)).toBeUndefined();
		return classicyEvidencePinPath(root, file) as string;
	};

	describe(path.basename(options.evidencePath), () => {
		it("has value rows, each with a known status and at least one pin", () => {
			expect(rows.length).toBeGreaterThanOrEqual(options.minRows);
			for (const row of rows) {
				expect(options.statuses, row.label).toContain(row.status);
				expect(row.pins.length, `${row.label} pins nothing`).toBeGreaterThan(0);
			}
		});

		it("lists each Element and Theme once", () => {
			expect(classicyEvidenceDuplicateRows(rows)).toEqual([]);
		});

		it("pins each theme its Theme column names, and only those", () => {
			expect(
				rows.flatMap((row) =>
					classicyEvidenceThemeProblems(row, options.themeColumn),
				),
			).toEqual([]);
		});

		it("pins a value every preset shares as *", () => {
			expect(
				rows.flatMap((row) =>
					classicyEvidenceSharedValuePins(
						row,
						options.themeColumn,
						presetValues,
					),
				),
			).toEqual([]);
		});

		it("counts each status in its summary table, once", () => {
			expect(
				classicyEvidenceSummaryProblems(markdown, rows, options.statuses),
			).toEqual([]);
		});

		const pins = rows.flatMap((row) => row.pins.map((pin) => ({ row, pin })));

		it.each(pins)("$row.label: $pin", ({ pin }) => {
			const file = FILE_PIN.exec(pin);
			if (file) {
				fromSrc(file[1]);
				return;
			}
			const src = SRC_PIN.exec(pin);
			if (src) {
				expect(readFileSync(fromSrc(src[1]), "utf8")).toContain(src[2]);
				return;
			}
			const layout = LAYOUT_PIN.exec(pin);
			if (layout) {
				const actual = walk(options.packageJson.layout, layout[1]);
				expect(actual, `layout has no ${layout[1]}`).toBeDefined();
				expect(shown(actual, layout[2])).toBe(layout[2]);
				return;
			}
			const scss = SCSS_PIN.exec(pin);
			if (scss) {
				const [, file, text] = scss;
				const dir = options.stylesDirs.find(
					(candidate) =>
						classicyEvidencePinFileProblem(candidate, file) === undefined,
				);
				expect(
					dir,
					`no stylesheet ${file} inside any of stylesDirs`,
				).toBeDefined();
				const stylesheet = readFileSync(
					classicyEvidencePinPath(dir as string, file) as string,
					"utf8",
				);
				expect(
					stripClassicyScssComments(stylesheet),
					`${file} holds it outside its comments`,
				).toContain(stripClassicyScssComments(text));
				expect(
					classicyEvidenceUnusedDefinition(text, stylesheet),
					`${file} defines but never uses it`,
				).toBeUndefined();
				return;
			}
			const theme = THEME_PIN.exec(pin);
			expect(theme, `unreadable pin "${pin}"`).not.toBeNull();
			const [, themeId, dotted, expected] = theme as RegExpExecArray;
			const ids =
				themeId === "*"
					? options.packageJson.presets.map((preset) => preset.id)
					: [themeId];
			for (const id of ids) {
				const actual = lookup(id, dotted);
				expect(actual, `${id} has no ${dotted}`).toBeDefined();
				expect(shown(actual, expected), `${id}: ${dotted}`).toBe(expected);
			}
		});
	});
}
