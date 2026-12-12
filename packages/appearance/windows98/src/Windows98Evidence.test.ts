import path from "node:path";
import { describeClassicyEvidence } from "@/__tests__/evidenceTable";
import windows98 from "./windows98.json";

// EVIDENCE.md (the package root) keeps one row per value Windows 98 draws,
// with Windows' name for it and the theme value, layout value, stylesheet or
// source text, or shipped file that holds it in its Pinned column. Every pin
// is checked against windows98.json, the stylesheets and src/, so the table
// cannot drift from what ships: a value that moves fails here until its row
// moves with it (src/__tests__/evidenceTable.ts).

const srcDir = path.resolve(import.meta.dirname);

describeClassicyEvidence({
	evidencePath: path.join(srcDir, "../EVIDENCE.md"),
	packageJson: windows98,
	stylesDirs: [
		path.join(srcDir, "styles/components"),
		path.join(srcDir, "styles"),
	],
	srcDir,
	statuses: ["Measured", "Read", "Documented", "Implementation", "Adapted"],
	minRows: 60,
	themeHeader: "Scheme",
	themeColumn: {
		all: "every",
		"Windows Standard": ["windows98"],
		Brick: ["windows98Brick"],
		"High Contrast #1": ["windows98HighContrast1"],
		"High Contrast Black (extra large)": [
			"windows98HighContrastBlackExtraLarge",
		],
		"Rose (large)": ["windows98RoseLarge"],
		"Windows Standard, Brick": ["windows98", "windows98Brick"],
		"Windows Standard, Windows 95": ["windows98", "windows95"],
	},
});
