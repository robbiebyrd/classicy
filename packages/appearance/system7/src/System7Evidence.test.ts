import path from "node:path";
import { describeClassicyEvidence } from "@/__tests__/evidenceTable";
import system7 from "./system7.json";

// EVIDENCE.md (the package root) keeps one row per value System 7 draws, with
// the theme value or stylesheet text that holds it in its Pinned column. Every
// pin is checked against system7.json and the component stylesheets, so the
// table cannot drift from what ships: a value that moves fails here until its
// row moves with it (src/__tests__/evidenceTable.ts).

const srcDir = path.resolve(import.meta.dirname);

describeClassicyEvidence({
	evidencePath: path.join(srcDir, "../EVIDENCE.md"),
	packageJson: system7,
	stylesDirs: [
		path.join(srcDir, "styles/components"),
		path.join(srcDir, "styles"),
	],
	statuses: ["Measured", "Read", "Documented", "Adapted"],
	minRows: 40,
	themeColumn: {
		"System 7 Color": ["system7-color"],
		"System 7": ["system7"],
		both: ["system7-color", "system7"],
	},
});
