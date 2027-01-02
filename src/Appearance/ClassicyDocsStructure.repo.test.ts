import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// The documentation's shape (plan 0021-wkg): a short AGENTS.md over the
// topic files in docs/architecture/, CLAUDE.md importing it, the public
// reference split by § under docs/reference/ behind its index, the
// migration guides under docs/upgrading/, a guide per package, a common
// README template for the Appearance Packages, and no broken relative link
// or anchor in the docs people and agents read.

const read = (file: string) => readFileSync(file, "utf8");
const lineCount = (text: string) => text.replace(/\n$/, "").split("\n").length;

/** GitHub's heading anchor: lowercase, punctuation but `-` and `_` dropped, spaces to `-`. */
function classicyGitHubSlug(heading: string): string {
	return heading
		.trim()
		.toLowerCase()
		.replace(/[^\p{L}\p{N}\p{M} _-]/gu, "")
		.replace(/ /g, "-");
}

/** The lines outside fenced code blocks, with their 1-based numbers. */
const proseLines = (text: string): { text: string; line: number }[] => {
	const out: { text: string; line: number }[] = [];
	let fence: string | null = null;
	text.split("\n").forEach((raw, index) => {
		const marker = /^\s*(```+|~~~+)/.exec(raw)?.[1];
		if (marker) {
			if (fence === null) fence = marker[0];
			else if (marker[0] === fence) fence = null;
			return;
		}
		if (fence === null) out.push({ text: raw, line: index + 1 });
	});
	return out;
};

const withoutInlineCode = (line: string) => line.replace(/(`+)[^`]*?\1/g, "");

type ClassicyDocLink = { target: string; anchor?: string; line: number };

/** Inline links and images outside code, skipping `scheme:` targets. */
function markdownLinks(text: string): ClassicyDocLink[] {
	const links: ClassicyDocLink[] = [];
	for (const { text: raw, line } of proseLines(text)) {
		const prose = withoutInlineCode(raw);
		const inline =
			/!?\[(?:[^[\]]|\[[^\]]*\])*\]\(\s*(<[^>]*>|[^)\s]+)(?:\s+"[^"]*")?\s*\)/g;
		for (const match of prose.matchAll(inline)) {
			let href = match[1];
			if (href.startsWith("<")) href = href.slice(1, -1);
			if (/^[a-z][a-z0-9+.-]*:/i.test(href)) continue;
			const hash = href.indexOf("#");
			const target = (hash === -1 ? href : href.slice(0, hash)).replace(
				/\?.*$/,
				"",
			);
			const anchor = hash === -1 ? undefined : href.slice(hash + 1);
			links.push(
				anchor === undefined ? { target, line } : { target, anchor, line },
			);
		}
	}
	return links;
}

/** A text without its HTML tags, also those that appear once others are gone. */
function withoutTags(text: string): string {
	let rest = text;
	let before: string;
	do {
		before = rest;
		rest = rest.replace(/<[^>]+>/g, "");
	} while (rest !== before);
	return rest;
}

/** The anchors GitHub gives a file's headings, `-1`, `-2` on repeats, plus `<a id>`/`<a name>`. */
function headingSlugs(text: string): Set<string> {
	const slugs = new Set<string>();
	const seen = new Map<string, number>();
	for (const { text: line } of proseLines(text)) {
		for (const named of line.matchAll(/<a\s+(?:id|name)="([^"]+)"/g)) {
			slugs.add(named[1]);
		}
		const heading = /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
		if (!heading) continue;
		const rendered = withoutTags(
			heading[1].replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1"),
		);
		const base = classicyGitHubSlug(rendered);
		const count = seen.get(base) ?? 0;
		seen.set(base, count + 1);
		slugs.add(count === 0 ? base : `${base}-${count}`);
	}
	return slugs;
}

describe("the docs structure guard's helpers", () => {
	it("slugs headings as GitHub does", () => {
		expect(
			classicyGitHubSlug(
				"4.0.1 Vocabulary: state classes, part attributes, passthrough, layers",
			),
		).toBe("401-vocabulary-state-classes-part-attributes-passthrough-layers");
		expect(classicyGitHubSlug("Theme files (save / load)")).toBe(
			"theme-files-save--load",
		);
	});

	it("reads links outside code, splitting the anchor", () => {
		const text = [
			"[a](b.md#c) and ![i](img/x.png)",
			"`[not](code.md)` [web](https://example.com) [mail](mailto:x@y)",
			"```",
			"[fenced](fence.md)",
			"```",
			"[here](#top)",
		].join("\n");
		expect(markdownLinks(text)).toEqual([
			{ target: "b.md", anchor: "c", line: 1 },
			{ target: "img/x.png", line: 1 },
			{ target: "", anchor: "top", line: 6 },
		]);
	});

	it("numbers repeated headings and ignores fenced ones", () => {
		const slugs = headingSlugs(
			"## A\n\n## A\n\n```\n## B\n```\n# `Code` [link](x.md)",
		);
		expect([...slugs]).toEqual(["a", "a-1", "code-link"]);
	});
});

const ROOT = path.resolve(__dirname, "../..");
const at = (file: string) => path.join(ROOT, file);

/** Tracked and new (unignored) files, repo-relative (listed once per run). */
let repoFileList: string[] | undefined;
const repoFiles = (): string[] =>
	(repoFileList ??= execFileSync(
		"git",
		["ls-files", "--cached", "--others", "--exclude-standard"],
		{
			cwd: ROOT,
			encoding: "utf8",
			maxBuffer: 64 * 1024 * 1024,
		},
	)
		.split("\n")
		.filter((file) => file && existsSync(at(file))));

const ARCHITECTURE = "docs/architecture";
const REFERENCE_DIR = "docs/reference";
const UPGRADING_DIR = "docs/upgrading";
const filesIn = (dir: string) =>
	repoFiles()
		.filter((file) => path.posix.dirname(file) === dir && file.endsWith(".md"))
		.sort();

/** The repo-relative files `file` links to. */
const linkedFiles = (file: string): Set<string> =>
	new Set(
		markdownLinks(read(at(file)))
			.filter((link) => link.target !== "")
			.map((link) =>
				path.posix.normalize(
					path.posix.join(path.posix.dirname(file), decodeURI(link.target)),
				),
			),
	);

describe("the documentation structure (plan 0021-wkg)", () => {
	it("keeps AGENTS.md short: at most 300 lines and 24 KiB", () => {
		expect(existsSync(at("AGENTS.md"))).toBe(true);
		const text = read(at("AGENTS.md"));
		expect(lineCount(text)).toBeLessThanOrEqual(300);
		expect(Buffer.byteLength(text)).toBeLessThanOrEqual(24576);
	});

	it("reduces CLAUDE.md to an import of AGENTS.md", () => {
		const text = read(at("CLAUDE.md"));
		expect(lineCount(text)).toBeLessThanOrEqual(40);
		expect(
			text
				.split("\n")
				.find((line) => line.trim() !== "")
				?.trim(),
		).toBe("@AGENTS.md");
		expect(text).not.toContain("wiz-claude");
	});

	it("names every shipped doc in build.md's published-files paragraph", () => {
		const manifest = JSON.parse(read(at("package.json"))) as {
			files: string[];
		};
		const paragraph =
			read(at(`${ARCHITECTURE}/build.md`))
				.split("\n")
				.find((line) => line.startsWith("- **Published SCSS**")) ?? "";
		const shipped = manifest.files
			.filter((entry) => entry.startsWith("docs/"))
			.map((entry) => entry.replace(/^docs\//, ""));
		const unnamed = shipped.filter((entry) => !paragraph.includes(entry));
		expect(unnamed).toEqual([]);
	});

	it("drops the wiz-claude import everywhere it was copied", () => {
		const files = [
			"AGENTS.md",
			...repoFiles().filter((file) => file.startsWith(`${ARCHITECTURE}/`)),
		];
		for (const file of files)
			expect(read(at(file)), file).not.toContain("wiz-claude");
	});

	it("gives each package a short AGENTS.md", () => {
		for (const dir of [
			"packages/appearance/platinum",
			"packages/appearance/system7",
			"packages/appearance/windows98",
			"packages/create-classicy",
			"packages/kaleidoscope-converter",
		]) {
			const file = at(`${dir}/AGENTS.md`);
			expect(existsSync(file), file).toBe(true);
			expect(lineCount(read(file)), file).toBeLessThanOrEqual(80);
		}
	});

	it("links every architecture file from AGENTS.md and the architecture index", () => {
		const topics = filesIn(ARCHITECTURE).filter(
			(file) => !file.endsWith("/README.md"),
		);
		expect(topics.length).toBeGreaterThan(0);
		const fromAgents = linkedFiles("AGENTS.md");
		const fromIndex = linkedFiles(`${ARCHITECTURE}/README.md`);
		for (const topic of topics) {
			expect(fromAgents.has(topic), `AGENTS.md → ${topic}`).toBe(true);
			expect(fromIndex.has(topic), `architecture/README.md → ${topic}`).toBe(
				true,
			);
		}
	});

	it("links the reference files from their index and back, and the migration guides from UPGRADING.md", () => {
		const references = filesIn(REFERENCE_DIR);
		expect(references.length).toBeGreaterThan(0);
		const fromIndex = linkedFiles("docs/AGENT-REFERENCE.md");
		for (const file of references) {
			expect(fromIndex.has(file), `AGENT-REFERENCE.md → ${file}`).toBe(true);
			expect(
				linkedFiles(file).has("docs/AGENT-REFERENCE.md"),
				`${file} → index`,
			).toBe(true);
		}
		const guides = filesIn(UPGRADING_DIR);
		expect(guides.length).toBeGreaterThan(0);
		const fromUpgrading = linkedFiles("docs/UPGRADING.md");
		for (const file of guides) {
			expect(fromUpgrading.has(file), `UPGRADING.md → ${file}`).toBe(true);
		}
	});

	it("has no broken relative link or anchor in the docs people and agents read", () => {
		const files = repoFiles().filter(
			(file) =>
				file.endsWith(".md") &&
				([
					"README.md",
					"AGENTS.md",
					"CLAUDE.md",
					"CONTRIBUTING.md",
					"HISTORY.md",
				].includes(file) ||
					(file.startsWith("docs/") &&
						!/^docs\/(plans|stories|superpowers)\//.test(file)) ||
					(file.startsWith("packages/") &&
						!/(^|\/)(node_modules|dist)\//.test(file) &&
						!file.includes("resources/screenshots/")) ||
					file === "storybook/README.md" ||
					/^bin\/(.*\/)?README\.md$/.test(file) ||
					file === "src/README.md"),
		);
		const checked = new Set(files);
		const slugCache = new Map<string, Set<string>>();
		const slugsOf = (file: string) => {
			let slugs = slugCache.get(file);
			if (!slugs) {
				slugs = headingSlugs(read(at(file)));
				slugCache.set(file, slugs);
			}
			return slugs;
		};
		const problems: string[] = [];
		for (const file of files) {
			for (const link of markdownLinks(read(at(file)))) {
				const target =
					link.target === ""
						? file
						: link.target.startsWith("/")
							? link.target.slice(1)
							: path.posix.normalize(
									path.posix.join(
										path.posix.dirname(file),
										decodeURI(link.target),
									),
								);
				if (!existsSync(at(target))) {
					problems.push(`${file}:${link.line}: ${link.target} does not exist`);
					continue;
				}
				if (
					link.anchor &&
					target.endsWith(".md") &&
					checked.has(target) &&
					statSync(at(target)).isFile() &&
					!slugsOf(target).has(decodeURIComponent(link.anchor).toLowerCase())
				) {
					problems.push(
						`${file}:${link.line}: ${target}#${link.anchor} names no heading`,
					);
				}
			}
		}
		expect(problems).toEqual([]);
	});

	it("lays each Appearance Package README out on the template", () => {
		const template = [
			"What it ships",
			"Exports",
			"Strict CSP",
			"Beside other packages",
			"Design notes",
			"References and asset sources",
			"Developing",
			"License",
		];
		for (const id of ["platinum", "system7", "windows98"]) {
			const file = `packages/appearance/${id}/README.md`;
			const headings = proseLines(read(at(file)))
				.map(({ text }) => /^## (.+?)\s*$/.exec(text)?.[1])
				.filter(
					(heading): heading is string =>
						heading !== undefined && template.includes(heading),
				);
			const expected = template.filter(
				(heading) =>
					heading !== "Beside other packages" || headings.includes(heading),
			);
			expect(headings, file).toEqual(expected);
		}
	});
});

// A citation names a part of a numbered section: `§8, "Icon dimming"`.
// Which document's § it is follows from the words before it: a plan's
// (`plan 0020-w98 §5, "…"`, and a § after it in the same clause; not
// checked here), BUILDING-APPS' own numbered
// sections (cited there, or after "BUILDING-APPS"), else the public
// reference, whose parts the index lists by name.

type ClassicyDocCitation = {
	file: string;
	section: string;
	name: string;
	doc: "reference" | "building-apps";
};

/** A part's name as cited and as written: no code or emphasis marks, one kind of quote, no trailing stop. */
const partKey = (text: string) =>
	text
		.replace(/[`*]/g, "")
		.replace(/[‘’]/g, "'")
		.replace(/\s+/g, " ")
		.trim()
		.replace(/[.:]$/, "")
		.toLowerCase();

/** Every `§N, "Name"` citation outside the plans, stories and specs, comment markers joining wrapped lines. */
function classicyDocCitations(): ClassicyDocCitation[] {
	const out: ClassicyDocCitation[] = [];
	const files = repoFiles().filter(
		(file) =>
			!/^docs\/(plans|stories|superpowers)\//.test(file) &&
			/\.(md|ts|tsx|mjs|js|scss)$/.test(file),
	);
	for (const file of files) {
		const text = read(at(file)).replace(/\n\s*(?:\/\/+|\*|#+)?\s*/g, " ");
		for (const match of text.matchAll(/§(\d+(?:\.\d+)*),?\s+"([^"]{2,80})"/g)) {
			const before = text.slice(Math.max(0, match.index - 60), match.index);
			if (/\bplan \d{4}-[a-z0-9]{3}\b[^.;()]{0,50}$/i.test(before)) continue;
			const building =
				/BUILDING-APPS[^§]{0,30}$/.test(before) ||
				(file === "docs/BUILDING-APPS.md" &&
					!/AGENT-REFERENCE[^§]{0,30}$/.test(before));
			out.push({
				file,
				section: match[1],
				name: match[2],
				doc: building ? "building-apps" : "reference",
			});
		}
	}
	return out;
}

/** The parts a text names: its headings (less a leading number), bold leads, `Name:` paragraph leads and table rows' first cells. */
function namedParts(text: string): string[] {
	const parts: string[] = [];
	let blank = true;
	for (const { text: line } of proseLines(text)) {
		const heading = /^#{1,6}\s+(?:\d+(?:\.\d+)*\.?\s+)?(.*?)\s*$/.exec(line);
		if (heading) parts.push(partKey(heading[1]));
		const bold = /^(?:[-*]\s+)?\*\*([^*]+)\*\*/.exec(line);
		if (bold) parts.push(partKey(bold[1]));
		const lead = blank ? /^([A-Z][^:]{1,60}):\s/.exec(line) : null;
		if (lead) parts.push(partKey(lead[1]));
		const cell = /^\|\s*([^|]+?)\s*\|/.exec(line);
		if (cell) parts.push(partKey(cell[1]));
		blank = line.trim() === "";
	}
	return parts;
}

const namesPart = (parts: string[], name: string) => {
	const key = partKey(name);
	return parts.some(
		(part) =>
			part === key || part.startsWith(`${key} (`) || part.startsWith(`${key}:`),
	);
};

/** The index's section table: § to file. */
const referenceSections = (): { section: string; file: string }[] =>
	[
		...read(at("docs/AGENT-REFERENCE.md")).matchAll(
			/^\| ([\d.]+) \| .*?\]\((reference\/[^)#]+)\)/gm,
		),
	].map((m) => ({ section: m[1], file: `docs/${m[2]}` }));

/** The files that hold §N: its own and its parts' (§5's moved guides too). */
const filesOfSection = (section: string): string[] => {
	const files = referenceSections()
		.filter(
			(row) => row.section === section || row.section.startsWith(`${section}.`),
		)
		.map((row) => row.file);
	return section === "5" ? [...files, ...filesIn(UPGRADING_DIR)] : files;
};

/** BUILDING-APPS' section N: from its `## N.` heading to the next `## `. */
const buildingAppsSection = (section: string): string => {
	const text = read(at("docs/BUILDING-APPS.md"));
	const start = text.search(new RegExp(`^## ${section}\\. `, "m"));
	if (start === -1) return "";
	const next = text.slice(start + 3).search(/^## /m);
	return next === -1 ? text.slice(start) : text.slice(start, start + 3 + next);
};

/** The index's Named parts table: name and § to the file its link names. */
const indexedParts = (): Map<string, string> => {
	const text = read(at("docs/AGENT-REFERENCE.md"));
	const start = text.indexOf("\n## Named parts");
	const rows = new Map<string, string>();
	if (start === -1) return rows;
	const end = text.indexOf("\n## ", start + 1);
	const table = text.slice(start, end === -1 ? undefined : end);
	for (const m of table.matchAll(
		/^\| (.+?) \| §([\d.]+) \| \[[^\]]*\]\(([^)#]+)(?:#[^)]*)?\) \|$/gm,
	)) {
		rows.set(`${m[2]}|${partKey(m[1])}`, `docs/${m[3]}`);
	}
	return rows;
};

describe("citations of a section's named part", () => {
	it("reads citations, skipping a plan's", () => {
		const cites = classicyDocCitations();
		expect(cites.length).toBeGreaterThan(50);
		expect(
			cites.some((cite) => cite.name === "Shared plumbing"),
			"plan 0020-w98's §5 is the plan's",
		).toBe(false);
		expect(
			cites.find((cite) => cite.name === "Quitting" && cite.section === "9")
				?.doc,
		).toBe("building-apps");
	});

	it("names a part of the cited section, wherever it is cited", () => {
		const unresolved = classicyDocCitations()
			.filter((cite) =>
				cite.doc === "building-apps"
					? !namesPart(namedParts(buildingAppsSection(cite.section)), cite.name)
					: !filesOfSection(cite.section).some((file) =>
							namesPart(namedParts(read(at(file))), cite.name),
						),
			)
			.map(
				(cite) => `${cite.file}: §${cite.section} "${cite.name}" (${cite.doc})`,
			);
		expect([...new Set(unresolved)]).toEqual([]);
	});

	it("lists every cited reference part in the index, linked to the file that holds it", () => {
		const indexed = indexedParts();
		const problems: string[] = [];
		for (const cite of classicyDocCitations()) {
			if (cite.doc !== "reference") continue;
			const key = `${cite.section}|${partKey(cite.name)}`;
			const file =
				indexed.get(key) ??
				[...indexed].find(([row]) => row.startsWith(`${key} (`))?.[1];
			if (!file) {
				problems.push(`§${cite.section} "${cite.name}" is not listed`);
				continue;
			}
			if (!namesPart(namedParts(read(at(file))), cite.name))
				problems.push(`§${cite.section} "${cite.name}" links ${file}`);
		}
		expect([...new Set(problems)]).toEqual([]);
	});
});

// The guides people read (plan 0023-qj0): each section opens with prose,
// and a pointer to a numbered section is a link that says what is there.
// A file joins the list when it has been rewritten to that shape.

const READABLE_GUIDES: string[] = [
	"docs/BUILDING-APPS.md",
	"docs/HOSTING.md",
	"docs/APPEARANCE-PACKAGES.md",
	"README.md",
	"docs/UPGRADING.md",
	"packages/appearance/windows98/README.md",
	"packages/appearance/system7/README.md",
	"packages/appearance/system7/EVIDENCE.md",
	"packages/appearance/system7/resources/README.md",
	"docs/system7-reference-screenshots.md",
	"packages/appearance/platinum/README.md",
	"packages/create-classicy/README.md",
	"packages/kaleidoscope-converter/README.md",
	"packages/appearance/platinum/EVIDENCE.md",
	"packages/appearance/platinum/resources/README.md",
];

/** The headings whose next non-blank line is a code fence or a table row: a section that opens with no prose. */
function bareHeadings(text: string): string[] {
	const lines = text.split("\n");
	const prose = new Set(proseLines(text).map(({ line }) => line));
	const out: string[] = [];
	lines.forEach((raw, index) => {
		if (!prose.has(index + 1) || !/^#{1,6}\s/.test(raw)) return;
		const next = lines.slice(index + 1).find((line) => line.trim() !== "");
		if (next !== undefined && /^\s*(```|~~~|\|)/.test(next))
			out.push(raw.trim());
	});
	return out;
}

/** The lines holding a § outside code and outside a link's text (which may wrap): a pointer that is not a link. */
function unlinkedSectionSigns(text: string): string[] {
	const lines = text.split("\n");
	const prose = new Set(proseLines(text).map(({ line }) => line));
	const blank = (match: string) => match.replace(/[^\n]/g, "");
	const rest = lines
		.map((raw, index) => (prose.has(index + 1) ? raw : ""))
		.join("\n")
		.replace(/(`+)[^`]*?\1/g, blank)
		.replace(
			/!?\[(?:[^[\]]|\[[^\]]*\])*\]\(\s*(?:<[^>]*>|[^)\s]+)(?:\s+"[^"]*")?\s*\)/g,
			blank,
		)
		.split("\n");
	return rest.flatMap((line, index) =>
		line.includes("§") ? [`line ${index + 1}: ${lines[index].trim()}`] : [],
	);
}

describe("readable guides", () => {
	const fence = "```";

	it("reports a heading followed directly by a code fence or a table", () => {
		expect(
			bareHeadings(["## A", "", `${fence}ts`, "x", fence, ""].join("\n")),
		).toEqual(["## A"]);
		expect(bareHeadings(["## B", "", "| a |", "|---|", ""].join("\n"))).toEqual(
			["## B"],
		);
		expect(
			bareHeadings(
				["## C", "", "Prose.", "", `${fence}ts`, "x", fence, ""].join("\n"),
			),
		).toEqual([]);
		expect(
			bareHeadings(
				["Text", "", `${fence}md`, "## D", "", "| a |", fence, ""].join("\n"),
			),
		).toEqual([]);
	});

	it("reports a § outside a link", () => {
		expect(
			unlinkedSectionSigns("Intro.\nSee AGENT-REFERENCE §4.1 for more."),
		).toEqual(["line 2: See AGENT-REFERENCE §4.1 for more."]);
		expect(
			unlinkedSectionSigns(
				'See [AGENT-REFERENCE §8, "App display overrides"](reference/08-02-appearance-packages.md).',
			),
		).toEqual([]);
		expect(
			unlinkedSectionSigns(
				"See [the reference's §8 on display\noverrides](reference/08-02-appearance-packages.md).",
			),
		).toEqual([]);
		expect(unlinkedSectionSigns("The form is `§4.1`.")).toEqual([]);
		expect(
			unlinkedSectionSigns([`${fence}md`, "§4", fence].join("\n")),
		).toEqual([]);
	});

	it("keeps the readable guides readable", () => {
		const problems: string[] = [];
		for (const file of READABLE_GUIDES) {
			const text = read(at(file));
			for (const heading of bareHeadings(text))
				problems.push(`${file}: no prose under "${heading}"`);
			for (const line of unlinkedSectionSigns(text))
				problems.push(`${file}: § outside a link, ${line}`);
		}
		expect(problems).toEqual([]);
	});
});

// Storybook is read by the same people as the guides (plan 0023-qj0, phase
// 5): each Docs page opens with a description of the component, and each
// story says what it shows. Every tracked story file is checked, whatever
// its sidebar group.

type ClassicyStoryDocs = {
	title: string | null;
	component: string | null;
	stories: { name: string; doc: string | null }[];
};

/** A JSDoc comment's text on one line, its markers dropped. */
const jsdocText = (lines: string[]): string | null =>
	lines
		.map((line) =>
			line
				.trim()
				.replace(/^\/\*\*+/, "")
				.replace(/\*+\/$/, "")
				.replace(/^\*\s?/, "")
				.trim(),
		)
		.filter(Boolean)
		.join(" ") || null;

/** The string a `description: { <key>: … }` parameter holds, its `+`-joined pieces read as one. */
function descriptionParameter(
	text: string,
	key: "component" | "story",
): string | null {
	const found = new RegExp(`description:\\s*\\{\\s*${key}:`).exec(text);
	if (!found) return null;
	const piece = /^\s*(?:\+\s*)?(["'`])((?:\\.|(?!\1)[^\\])*)\1/;
	let rest = text.slice(found.index + found[0].length);
	let out = "";
	for (let match = piece.exec(rest); match; match = piece.exec(rest)) {
		out += match[2];
		rest = rest.slice(match[0].length);
	}
	return out || null;
}

/**
 * What a story file says about itself: its sidebar title, the description
 * its Docs page opens with, and each story's. A description is the JSDoc
 * comment directly above the meta or the story (blank lines apart), else
 * its `parameters.docs.description`. Every `export const` is a story.
 */
function storyDocs(text: string): ClassicyStoryDocs {
	const lines = text.split("\n");
	const found: { name: string; line: number; doc: string | null }[] = [];
	let open: string[] | null = null;
	let pending: string | null = null;
	let component: string | null = null;
	let metaLine = 0;
	lines.forEach((raw, index) => {
		const line = raw.trim();
		if (open) {
			open.push(line);
			if (line.includes("*/")) {
				pending = jsdocText(open);
				open = null;
			}
			return;
		}
		if (line.startsWith("/**")) {
			if (line.includes("*/")) pending = jsdocText([line]);
			else open = [line];
			return;
		}
		if (line === "") return;
		const name = /^export const (\w+)/.exec(raw)?.[1];
		if (name) found.push({ name, line: index, doc: pending });
		else if (/^(const meta\b|export default \{)/.test(raw)) {
			component = pending;
			metaLine = index;
		}
		pending = null;
	});
	const between = (from: number, to: number | undefined) =>
		lines.slice(from, to).join("\n");
	return {
		title:
			/\btitle:\s*"([^"]+)"/.exec(between(metaLine, undefined))?.[1] ?? null,
		component:
			component ??
			descriptionParameter(between(metaLine, found[0]?.line), "component"),
		stories: found.map(({ name, line, doc }, index) => ({
			name,
			doc:
				doc ??
				descriptionParameter(between(line, found[index + 1]?.line), "story"),
		})),
	};
}

/** What a story file lacks: a description of the component, one per story, and no em dash in either. */
function storyProblems(text: string): string[] {
	const docs = storyDocs(text);
	const out: string[] = [];
	if (!docs.component) out.push("no description of the component");
	else if (docs.component.includes("—"))
		out.push("an em dash in the component's description");
	for (const { name, doc } of docs.stories) {
		if (!doc) out.push(`${name}: no description`);
		else if (doc.includes("—"))
			out.push(`${name}: an em dash in its description`);
	}
	return out;
}

describe("story descriptions", () => {
	const story = (...lines: string[]) => lines.join("\n");

	it("reads the comment above the meta as the page's description", () => {
		const docs = storyDocs(
			story(
				"/**",
				" * A push button.",
				" * It starts an action.",
				" */",
				"const meta = {",
				'\ttitle: "Controls/Button",',
				"} satisfies Meta;",
				"export default meta;",
			),
		);
		expect(docs.title).toBe("Controls/Button");
		expect(docs.component).toBe("A push button. It starts an action.");
		expect(docs.stories).toEqual([]);
	});

	it("reads the sidebar title from the meta, past a title in the data above it", () => {
		const docs = storyDocs(
			story(
				'const topic = { title: "How do I make an alias?" };',
				"const meta = {",
				'\ttitle: "Extensions/AppleGuide",',
				"};",
			),
		);
		expect(docs.title).toBe("Extensions/AppleGuide");
	});

	it("reads a description parameter where there is no comment", () => {
		const docs = storyDocs(
			story(
				"const meta = {",
				'\ttitle: "System/Cursor",',
				"\tparameters: {",
				"\t\tdocs: {",
				"\t\t\tdescription: {",
				"\t\t\t\tcomponent:",
				'\t\t\t\t\t"Swaps the " +',
				'\t\t\t\t\t"pointer.",',
				"\t\t\t},",
				"\t\t},",
				"\t},",
				"};",
				"export default meta;",
				"export const Plain: Story = {",
				'\tparameters: { docs: { description: { story: "The arrow." } } },',
				"};",
			),
		);
		expect(docs.component).toBe("Swaps the pointer.");
		expect(docs.stories).toEqual([{ name: "Plain", doc: "The arrow." }]);
	});

	it("reads the comment above each story, and reports a story without one", () => {
		const docs = storyDocs(
			story(
				'const meta = { title: "Controls/Button" };',
				"export default meta;",
				"type Story = StoryObj<typeof meta>;",
				"",
				"/** The button as it first appears. */",
				"export const Default: Story = {};",
				"",
				"export const Disabled: Story = {",
				"\targs: { disabled: true },",
				"};",
				"",
				"/** A comment that describes a helper, not a story. */",
				"const helper = 1;",
				"export const Small: Story = {};",
				"export type Unused = typeof helper;",
			),
		);
		expect(docs.component).toBeNull();
		expect(docs.stories).toEqual([
			{ name: "Default", doc: "The button as it first appears." },
			{ name: "Disabled", doc: null },
			{ name: "Small", doc: null },
		]);
	});

	it("reports what a story file lacks", () => {
		expect(
			storyProblems(
				story(
					'const meta = { title: "Controls/Button" };',
					"/** Dimmed — it takes no click. */",
					"export const Disabled: Story = {};",
					"export const Small: Story = {};",
				),
			),
		).toEqual([
			"no description of the component",
			"Disabled: an em dash in its description",
			"Small: no description",
		]);
	});

	it("describes every component and story", () => {
		const problems: string[] = [];
		for (const file of repoFiles().filter((name) =>
			name.endsWith(".stories.tsx"),
		)) {
			for (const problem of storyProblems(read(at(file))))
				problems.push(`${file}: ${problem}`);
		}
		expect(problems).toEqual([]);
	});
});
