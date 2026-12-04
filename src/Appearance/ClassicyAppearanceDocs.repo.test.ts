import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CLASSICY_CORE_MEASUREMENT_DEFAULTS } from "@/Appearance/ClassicyCoreTheme";
import { classicyChromeTextSmallFontSize } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeDerivations";
import platinum from "../../packages/appearance/platinum/src/platinum.json";

// The final whole-branch review's docs findings, pinned so a later edit
// cannot make the text drift from the code again:
// - finding 4: Mac OS 8's Apple Guide topic window is 8.1's content-sized
//   windoid; 700 × 322 is WinHelp's;
// - finding 5: the counts of Platinum's knob families, structural knobs and
//   knobs of its own, derived here from platinum.json and the core floor;
// - finding 11: 0234-exp's wording (the UI size 11 strike, Easy Open in
//   Geneva 10), checked against the code it describes;
// - and the docs of this round's code changes (finding 2's
//   `layout.window.alertPosition`, finding 6's `useFontsTab` props).

const read = (file: string) => readFileSync(file, "utf8");
/** Whitespace folded, so a re-wrapped paragraph still matches. */
const fold = (text: string) => text.replace(/\s+/g, " ");
/** A source file's comments as prose: each line's `//` or ` * ` dropped. */
const foldSource = (text: string) =>
	fold(text.replace(/^\s*(\/\/|\*)\s?/gm, ""));
const CLAUDE = fold(read("CLAUDE.md"));
const REFERENCE = fold(read("docs/AGENT-REFERENCE.md"));

const WORDS: Record<number, string> = {
	18: "eighteen",
	19: "nineteen",
	21: "twenty-one",
	40: "forty",
};

describe("Platinum's knob counts in CLAUDE.md and AGENT-REFERENCE §8 (finding 5)", () => {
	const CORE = ["window", "control", "button", "groupBox", "layout"];
	const measurements = platinum.defaults.measurements as Record<
		string,
		Record<string, unknown>
	>;
	const families = Object.keys(measurements).filter((f) => !CORE.includes(f));
	const keys = families.flatMap((f) =>
		Object.keys(measurements[f]).map((k) => `${f}.${k}`),
	);
	const floor = CLASSICY_CORE_MEASUREMENT_DEFAULTS as Record<
		string,
		Record<string, unknown>
	>;
	const structural = Object.keys(floor)
		.filter((f) => !CORE.includes(f))
		.flatMap((f) => Object.keys(floor[f]).map((k) => `${f}.${k}`));
	const own = keys.filter((key) => !structural.includes(key));
	const withKnobs = Object.keys(
		(platinum as { knobs?: Record<string, unknown> }).knobs ?? {},
	);
	const withoutKnobs = families.filter((f) => !withKnobs.includes(f));

	it("are what the data holds", () => {
		// Recorded so a change to the data shows here first, then in the docs.
		expect([
			families.length,
			keys.length,
			withoutKnobs.length,
			structural.length,
			own.length,
		]).toEqual([37, 243, 31, 203, 40]);
		expect(structural.every((key) => keys.includes(key))).toBe(true);
	});

	it("CLAUDE.md states them", () => {
		expect(CLAUDE).toContain(
			`holds ${families.length} knob families (${keys.length} keys) beside the core five`,
		);
		expect(CLAUDE).toContain(
			`the other ${withoutKnobs.length} families having none`,
		);
		expect(CLAUDE).toContain(
			`the core five and the ${structural.length} structural knobs`,
		);
		expect(CLAUDE).toContain(
			`only its ${WORDS[own.length]} other knobs are Platinum's alone`,
		);
		// Easy Open's floor widths are the `dialog` family's; no `easyOpen`
		// key is on the floor.
		expect(structural.some((key) => key.startsWith("easyOpen."))).toBe(false);
		expect(CLAUDE).toContain("Easy Open's two `dialog` widths");
		expect(CLAUDE).not.toMatch(
			/\b(34 knob families|222 keys|242 keys|202 structural)/,
		);
	});

	it("AGENT-REFERENCE §8 states them", () => {
		expect(REFERENCE).toContain(
			`Platinum adds ${families.length} families of its own (${keys.length} keys)`,
		);
		expect(REFERENCE).toContain(`The other ${withoutKnobs.length} families`);
		expect(REFERENCE).toContain(
			`${structural.length} of the ${keys.length} are structural`,
		);
		expect(REFERENCE).toContain(
			`The other ${WORDS[own.length]} are Platinum's alone`,
		);
		expect(REFERENCE).not.toMatch(/34 families of its own|other 23 families/);
	});

	it("names every one of Platinum's own knobs' families in both", () => {
		for (const family of new Set(own.map((key) => key.split(".")[0])))
			for (const [doc, text] of [
				["CLAUDE.md", CLAUDE],
				["AGENT-REFERENCE", REFERENCE],
			])
				expect(text, `${doc} names ${family}`).toContain(`\`${family}`);
	});
});

describe("Apple Guide's topic window size (finding 4)", () => {
	it("AGENT-REFERENCE's help.topicWindow row: 8.1's content-sized windoid without the key, 700 × 322 WinHelp's", () => {
		const row = REFERENCE.slice(
			REFERENCE.indexOf("| `help.topicWindow` (optional) |"),
		).split(" |\n")[0];
		expect(row).not.toContain("fixed at 700 × 322");
		expect(row).toContain(
			"opens as Mac OS 8.1's windoid, sized by its content (About Help is 349 × 164 with its frame)",
		);
		expect(row).toContain("700 × 322 with its frame");
	});

	it("AppleGuideWindow's and the layout type's comments say the same", () => {
		for (const file of [
			"src/SystemFolder/Extensions/AppleGuide/AppleGuideWindow.tsx",
			"src/Appearance/ClassicyAppearancePackage.ts",
		]) {
			const text = foldSource(read(file));
			expect(text, file).not.toMatch(/fixed at 700 × 322/);
			expect(text, file).toMatch(/8\.1's windoid, sized by its content/);
		}
	});
});

describe("0234-exp's font wording (finding 11)", () => {
	it("§4.1 names the Geneva 9 strike at UI size 11 alone, as the derivation does", () => {
		expect(classicyChromeTextSmallFontSize(11)).toBe(9);
		expect(classicyChromeTextSmallFontSize(10)).toBe(8);
		expect(classicyChromeTextSmallFontSize(12)).toBe(10);
		expect(REFERENCE).toContain(
			'(UI size 11, the one size whose round(uiSize × 5/6) is 9; UI size 10 names `"Geneva 8"`, which no package registers)',
		);
		expect(REFERENCE).not.toContain("UI sizes 10 and 11");
	});

	it("CLAUDE.md and §4.1 keep Easy Open in Geneva 10, as its stylesheet draws it", () => {
		const sheet = foldSource(
			read("packages/appearance/platinum/src/styles/components/_EasyOpen.scss"),
		);
		expect(sheet).toContain("so they draw in its Geneva 10 strike");
		expect(CLAUDE).toContain(
			"its labels are in the Geneva 10 strike (8.1 sets them in its Geneva 9, but Platinum's Geneva 9 strike is 8.5's revision and Easy Open is 8.1's alone)",
		);
		expect(CLAUDE).toContain("Easy Open stays in Geneva 10");
		expect(CLAUDE).not.toMatch(
			/no Geneva 9 strike|8\.1's Geneva 9 having none/,
		);
		expect(REFERENCE).toContain(
			"labels draw in the Geneva 10 strike on whole-pixel lines (Platinum's Geneva 9 strike is 8.5's revision, and Easy Open is 8.1's alone)",
		);
	});
});

describe("this round's code changes are documented", () => {
	it("layout.window.alertPosition (finding 2)", () => {
		expect(REFERENCE).toContain(
			"| `window.alertPosition` (optional) | `macAlert`, `center` |",
		);
		expect(REFERENCE).toContain("window.finderAlerts?, window.alertPosition?");
		expect(CLAUDE).toContain("`window.alertPosition`");
	});

	it("useFontsTab's Apple Guide props (finding 6)", () => {
		expect(REFERENCE).toContain(
			"`useFontsTab({ typography, changeFont, changeFontSize, fontFamilies?, changeFamilyFont?, changeFamilyFontSize?, packageId?, appleGuideBody?, appleGuideBodySize? })`",
		);
		expect(REFERENCE).toContain('an "Apple Guide Font" row');
	});
});
