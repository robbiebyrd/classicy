import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
	readClassicyArchitectureDocs,
	readClassicyReferenceDocs,
} from "./classicyDocsText";

// The docs tests read the architecture text (CLAUDE.md, AGENTS.md and
// docs/architecture/) and the reference text (docs/AGENT-REFERENCE.md,
// docs/reference/ and docs/upgrading/) as sets, so a section moved between
// files is still found (plan 0021-wkg).

const tree = (files: Record<string, string>): string => {
	const root = mkdtempSync(path.join(tmpdir(), "classicy-docs-"));
	for (const [file, text] of Object.entries(files)) {
		mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
		writeFileSync(path.join(root, file), text);
	}
	return root;
};

describe("readClassicyArchitectureDocs", () => {
	it("reads CLAUDE.md, AGENTS.md and docs/architecture in order", () => {
		const root = tree({
			"CLAUDE.md": "claude",
			"AGENTS.md": "agents",
			"docs/architecture/b.md": "b",
			"docs/architecture/a.md": "a",
			"docs/architecture/notes.txt": "not markdown",
		});
		expect(readClassicyArchitectureDocs(root)).toBe("claude\nagents\na\nb");
	});

	it("treats a missing AGENTS.md and folder as empty", () => {
		expect(readClassicyArchitectureDocs(tree({ "CLAUDE.md": "c" }))).toBe("c");
	});
});

describe("readClassicyReferenceDocs", () => {
	it("reads the index, then docs/reference, then docs/upgrading", () => {
		const root = tree({
			"docs/AGENT-REFERENCE.md": "index",
			"docs/reference/08-theming.md": "8",
			"docs/reference/01-installation.md": "1",
			"docs/upgrading/scoped-packages.md": "up",
		});
		expect(readClassicyReferenceDocs(root)).toBe("index\n1\n8\nup");
	});

	it("reads the repository's own docs by default", () => {
		expect(readClassicyReferenceDocs()).toContain("## 8. Theming");
		expect(readClassicyArchitectureDocs()).toContain(
			"### Desktop State Sync Adapters",
		);
	});
});
