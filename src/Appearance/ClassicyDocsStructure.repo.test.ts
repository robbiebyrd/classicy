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
		const rendered = heading[1]
			.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
			.replace(/<[^>]+>/g, "");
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

/** Tracked and new (unignored) files, repo-relative. */
const repoFiles = (): string[] =>
	execFileSync(
		"git",
		["ls-files", "--cached", "--others", "--exclude-standard"],
		{
			cwd: ROOT,
			encoding: "utf8",
			maxBuffer: 64 * 1024 * 1024,
		},
	)
		.split("\n")
		.filter((file) => file && existsSync(at(file)));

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
