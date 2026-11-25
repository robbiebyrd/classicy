import { compile } from "sass";
import { describe, expect, it } from "vitest";
import {
	compileScss,
	cssRuleLookup,
	PLATINUM_ROOT,
	PLATINUM_STYLES_DIR,
	parseCssRules,
	platinumSassOptions,
	scssRule,
} from "@/__tests__/compiledCss";
import platinumJson from "../../../../packages/appearance/platinum/src/platinum.json";

/**
 * Mac OS 8.5's list view under Platinum (finder round 4, the 8.5 audit's
 * F4, F6 and F8; captures 06-list.png, 09-zoomed.png, 15-resize-hover.png,
 * 10-kinddrag-mid.png): the name cell's triangle, icon and name at +8, +22
 * and +42; the columns' widths; the resize cursor over a header's edge; a
 * dragged column's dotted lines, inverting what lies under them; and Apple
 * Menu Options' 38 x 22 fields on a 45-px pitch (F3).
 */
const rule = cssRuleLookup(
	parseCssRules(
		compile(`${PLATINUM_STYLES_DIR}/platinum.scss`, platinumSassOptions()).css,
	),
	PLATINUM_ROOT,
);
const knobs = platinumJson.defaults.measurements as Record<
	string,
	Record<string, number>
>;

describe("Platinum's 8.5 list view", () => {
	it("holds 8.5's offsets and widths as optional knobs", () => {
		expect(knobs.fileBrowserList).toMatchObject({
			disclosureInset: 3,
			iconInset: 22,
			nameInset: 42,
			nameColumnWidth: 215,
			dateColumnWidth: 178,
			sizeColumnWidth: 66,
			kindColumnWidth: 170,
			dateColumnMinWidth: 83,
			dateFitPadding: 11,
		});
		expect(knobs.appleMenuOptions).toEqual({
			countFieldWidth: 38,
			rowPitch: 45,
		});
	});

	it("places the triangle, the icon and the name by them", () => {
		const gutter =
			"var(--file-browser-list-icon-inset, calc(var(--window-control-size) + var(--window-padding-size)))";
		expect(rule(".classicyFileBrowserViewTableDisclosure")).toMatchObject({
			"flex-basis": gutter,
			"justify-content": "flex-start",
			"padding-left": "var(--file-browser-list-disclosure-inset, 0)",
		});
		expect(rule(".classicyFileBrowserViewTableRowIcon")).toMatchObject({
			"margin-left": "0",
			"margin-right": "0",
		});
		const margin = rule(".classicyFileBrowserViewTableRowIconLabel")[
			"margin-left"
		].replace(/\s+/g, " ");
		expect(margin).toContain("var(--file-browser-list-name-inset,");
		expect(margin).toContain(
			`- ${gutter} - var(--classicy-file-browser-icon-size) - var(--file-browser-list-icon-spacing)`,
		);
	});

	it("draws a dragged column's sides as dotted lines that invert", () => {
		const side = rule(".classicyTableColumnDragOutline::before");
		expect(side["mix-blend-mode"]).toBe("difference");
		expect(side.width).toBe("var(--window-border-size)");
		expect(side["background-image"].replace(/\s+/g, " ")).toContain(
			"repeating-linear-gradient(to bottom, var(--color-white) 0 var(--window-border-size), transparent var(--window-border-size) var(--control-frame-width))",
		);
	});
});

describe("the base sheets", () => {
	it("shows the package's resize cursor over a header's edge", () => {
		const resizer = scssRule(
			compileScss("src/SystemFolder/SystemResources/Table/ClassicyTable.scss"),
			".resizer",
		);
		expect(resizer.cursor.replace(/\s+/g, " ")).toContain(
			"var(--classicy-cursor-resize-lr,",
		);
	});

	it("sets Apple Menu Options' fields by its knobs", () => {
		const css = compileScss(
			"src/SystemFolder/ControlPanels/AppleMenuOptions/ClassicyAppleMenuOptions.scss",
		);
		expect(
			scssRule(css, ".classicyAppleMenuOptions .classicyInput"),
		).toMatchObject({
			width: "var(--apple-menu-options-count-field-width, 4ch)",
			// 8.5's 22, the edit field's height, frame included.
			height: "var(--edit-field-height)",
		});
		expect(
			scssRule(
				css,
				".classicyAppleMenuOptions .classicyControlGroupFormContent",
			)["row-gap"],
		).toContain("var(--apple-menu-options-row-pitch,");
	});
});
