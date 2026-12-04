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

/** The declarations of the rule whose selector is exactly `selector`. */
const declarations = (selector: string): Record<string, string> => {
	const sheet = `\n${css}`;
	const at = sheet.indexOf(`\n${selector} {\n`);
	if (at === -1) throw new Error(`no rule ${selector}`);
	const body = sheet.slice(sheet.indexOf("{", at) + 1, sheet.indexOf("}", at));
	return Object.fromEntries(
		body
			.split(";")
			.map((line) => line.trim())
			.filter(Boolean)
			.map((line) => {
				const colon = line.indexOf(":");
				return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
			}),
	);
};

// Mac OS 8.5's Save: Find (`platinum-85-nav-save.png`): each pop-up's frame
// runs 20 rows, its black top row to its black bottom row (column x 250,
// y 138-157), so the box, border and all, is `navDialog.locationHeight`.
describe("ClassicyNavigationDialog.scss: the pop-ups", () => {
	it("draws every pop-up's frame 20 rows, its border inside the height", () => {
		expect(
			declarations(
				".classicyNavDialogWindow .classicyNavDialogBody :is(.classicyNavDialogLocation, .classicyNavDialogFormat, .classicyNavDialogShow) .classicyPopUpMenu",
			),
		).toEqual({
			"box-sizing": "border-box",
			height: "var(--nav-dialog-location-height)",
		});
	});
});

// Mac OS 8.5's New Folder dialog over Save: Find
// (`platinum-85-nav-new-folder.png`): 251 × 124, framed as the dialog (its
// 20-row bar), the field 220 × 22, the buttons Save's height.
describe("ClassicyNavigationDialog.scss: the New Folder dialog", () => {
	const NEW_FOLDER =
		".classicyWindow.classicyNavDialogNewFolder .classicyInputDialog";

	it("frames the New Folder window as the dialog, its bar 20 rows", () => {
		const framed =
			".classicyWindow.classicyWindow.classicyWindowModal:is(.classicyNavDialogWindow, .classicyNavDialogNewFolder)";
		expect(declarations(framed)).toMatchObject({
			display: "flex",
			"flex-direction": "column",
		});
		expect(declarations(`${framed} > .classicyWindowTitleBar`)).toMatchObject({
			height: "var(--nav-dialog-title-bar-height)",
			"box-sizing": "border-box",
		});
	});

	it("lets the window hold 251 across: the input dialog's own least width is lifted", () => {
		expect(declarations(NEW_FOLDER)).toMatchObject({
			"min-width": "0",
			"max-width": "none",
		});
	});

	it("draws the field 220 × 22 and the buttons Save's height", () => {
		expect(declarations(`${NEW_FOLDER} input`)).toEqual({
			width: "var(--nav-dialog-name-field-width)",
			height: "var(--nav-dialog-name-field-height)",
			"box-sizing": "border-box",
		});
		expect(
			declarations(`${NEW_FOLDER} .classicyInputDialogButtons .classicyButton`),
		).toMatchObject({ height: "var(--nav-dialog-button-height)" });
	});
});
