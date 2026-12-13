import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
	readClassicyArchitectureDocs,
	readClassicyReferenceDocs,
} from "@/__tests__/classicyDocsText";

// Rulings round 2, track clock, finding 2: under the default "offset" clock
// persistence a running clock is saved as `DateAndTime.clockOffsetMs`, with
// no `dateTime`, so the saved state (and every desktop state adapter's
// snapshot) changed shape. The adapter contract, the architecture docs'
// adapter paragraph and the release notes' upgrading notes must say so.

const read = (file: string) => readFileSync(file, "utf8");

/** The text from `start` up to the next line that begins with `end`. */
const section = (text: string, start: string, end: RegExp): string => {
	const from = text.indexOf(start);
	if (from === -1) throw new Error(`no "${start}"`);
	const rest = text.slice(from + start.length);
	const stop = rest.search(end);
	return stop === -1 ? rest : rest.slice(0, stop);
};

describe("the saved clock's two shapes are documented for adapters", () => {
	it("AGENT-REFERENCE's 'What counts as a change' names both fields, and the key leaves both out", () => {
		const bullet = section(
			readClassicyReferenceDocs(),
			"- **What counts as a change.**",
			/\n- \*\*/,
		);
		expect(bullet).toContain("`DateAndTime.clockOffsetMs`");
		expect(bullet).toContain("`DateAndTime.dateTime`");
		expect(bullet).toMatch(/without\s+`dateTime` and `clockOffsetMs`/);
		expect(bullet).not.toMatch(/leaves\s+`dateTime` out/);
	});

	it("docs/architecture's Desktop State Sync Adapters paragraph names clockOffsetMs in the key", () => {
		const paragraph = section(
			readClassicyArchitectureDocs(),
			"### Desktop State Sync Adapters",
			/\n### /,
		);
		expect(paragraph).toContain("`DateAndTime.clockOffsetMs`");
		expect(paragraph).toMatch(/leaves both out/);
		expect(paragraph).not.toMatch(/leaves\s+`DateAndTime\.dateTime`\s+out/);
	});

	it("the 4.0 release notes tell adapter and backend authors about the snapshot shape", () => {
		const notes = read("docs/RELEASE-NOTES-4.0.md");
		const adapters = section(
			notes,
			"**Desktop state adapters and backends.**",
			/\n\n/,
		);
		expect(adapters).toContain("clockOffsetMs");
		expect(adapters).toContain("registerClassicyStateAdapter");
		expect(adapters).toContain('"absolute"');
	});

	it("the snapshot's seq JSDoc and the change key's comment name both clock fields (final review 4, 10)", () => {
		const source = read(
			"src/SystemFolder/ControlPanels/AppManager/ClassicyStateSync.internal.ts",
		);
		const seq = section(source, "The version of the saved state", /\n\s*seq:/);
		expect(seq).toContain("`DateAndTime.clockOffsetMs`");
		expect(seq).not.toMatch(/changes only\s+(\*\s+)?`DateAndTime\.dateTime`/);
		const key = section(
			source,
			"What decides whether the saved state changed",
			/\ntype ChangeKey/,
		);
		expect(key).toContain("`DateAndTime.clockOffsetMs`");
		expect(key).toContain("`DateAndTime.dateTime`");
	});

	it("the Reset PRAM bullet promises a clockOffsetMs of about 0, never exactly 0 (final review round 2, 2)", () => {
		const bullet = section(
			readClassicyReferenceDocs(),
			"hands every such adapter a snapshot of a first session's state",
			/\n- /,
		).replace(/\s+/g, " ");
		expect(bullet).toContain("a `clockOffsetMs` of about 0");
		expect(bullet).toContain("must not compare it to 0 exactly");
		expect(bullet).not.toMatch(/`clockOffsetMs` of 0\)/);
	});
});
