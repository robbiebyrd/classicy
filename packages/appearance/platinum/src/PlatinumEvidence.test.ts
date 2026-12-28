import path from "node:path";
import { describeClassicyEvidence } from "@/__tests__/evidenceTable";
import platinum from "./platinum.json";

// EVIDENCE.md (the package root) keeps one row per value Platinum draws, with
// the theme value or stylesheet text that holds it in its Pinned column. Every
// pin is checked against platinum.json and the stylesheets, so the table
// cannot drift from what ships: a value that moves fails here until its row
// moves with it (src/__tests__/evidenceTable.ts). The knob families live in
// `defaults` alone and are filled into every preset when the package
// registers (index.ts), so a path a preset lacks is read from `defaults`.

const srcDir = path.resolve(import.meta.dirname);

describeClassicyEvidence({
	evidencePath: path.join(srcDir, "../EVIDENCE.md"),
	packageJson: platinum,
	stylesDirs: [
		path.join(srcDir, "styles/components"),
		path.join(srcDir, "styles"),
	],
	srcDir,
	fallbackToDefaults: true,
	statuses: ["Measured", "Read", "Documented", "Adapted"],
	minRows: 50,
	themeColumn: { all: "every", Default: ["default"] },
});
