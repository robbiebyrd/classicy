import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// The repository's docs are read as two sets, so a section a test pins is
// found wherever it lives (plan 0021-wkg): the architecture text (CLAUDE.md,
// AGENTS.md, docs/architecture/) and the reference text
// (docs/AGENT-REFERENCE.md, docs/reference/, docs/upgrading/).

const REPO_ROOT = path.resolve(__dirname, "../..");

const readIfPresent = (file: string): string[] =>
	existsSync(file) ? [readFileSync(file, "utf8")] : [];

const readMarkdownIn = (dir: string): string[] =>
	existsSync(dir)
		? readdirSync(dir)
				.filter((name) => name.endsWith(".md"))
				.sort()
				.map((name) => readFileSync(path.join(dir, name), "utf8"))
		: [];

/** CLAUDE.md, AGENTS.md and docs/architecture/*.md, joined by newlines. */
export function readClassicyArchitectureDocs(root = REPO_ROOT): string {
	return [
		...readIfPresent(path.join(root, "CLAUDE.md")),
		...readIfPresent(path.join(root, "AGENTS.md")),
		...readMarkdownIn(path.join(root, "docs/architecture")),
	].join("\n");
}

/** docs/AGENT-REFERENCE.md, docs/reference/*.md and docs/upgrading/*.md. */
export function readClassicyReferenceDocs(root = REPO_ROOT): string {
	return [
		...readIfPresent(path.join(root, "docs/AGENT-REFERENCE.md")),
		...readMarkdownIn(path.join(root, "docs/reference")),
		...readMarkdownIn(path.join(root, "docs/upgrading")),
	].join("\n");
}
