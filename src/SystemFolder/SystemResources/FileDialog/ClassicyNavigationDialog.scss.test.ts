import path from "node:path";
import * as sass from "sass";
import { describe, expect, it } from "vitest";

// The Navigation Services dialog's name row (the shell track's Mac OS 8.5
// round, D1-D14): in the example's production build the format's extension
// after the Name field (".txt") was drawn under the New button, because the
// input holder's base width of 100% took the whole row, the extension's
// width included, and pushed the extension past the field.

const css = sass.compile(
	path.resolve(
		process.cwd(),
		"src/SystemFolder/SystemResources/FileDialog/ClassicyNavigationDialog.scss",
	),
	{ style: "expanded" },
).css;

const ROW =
	".classicyNavDialogWindow .classicyNavDialogBody .classicyNavDialogNameRow";

const rule = (selector: string): string => {
	const at = css.indexOf(`${selector} {`);
	if (at === -1) throw new Error(`no rule ${selector}`);
	return css.slice(at, css.indexOf("}", at));
};

describe("ClassicyNavigationDialog.scss: the Name row", () => {
	it("sizes the input holder to its label and field, not the row", () => {
		expect(rule(`${ROW} .classicyInputHolder`)).toContain("width: auto;");
	});

	it("ends the row a gap short of New, the extension cut short there", () => {
		expect(rule(ROW)).toContain(
			"right: calc(var(--nav-dialog-button-right-inset) + var(--nav-dialog-button-width) + var(--control-padding));",
		);
		const extension = rule(`${ROW} .classicyFileDialogExtension`);
		expect(extension).toContain("min-width: 0;");
		expect(extension).toContain("overflow: hidden;");
		expect(extension).toContain("text-overflow: ellipsis;");
	});
});
