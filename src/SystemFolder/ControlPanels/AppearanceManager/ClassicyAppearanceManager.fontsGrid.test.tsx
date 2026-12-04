import path from "node:path";
import * as sass from "sass";
import { describe, expect, it, vi } from "vitest";
import { render } from "@/__tests__/test-utils";
import "@/__tests__/withPlatinum";
import { getTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { useFontsTab } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Fonts";

// rulings-serif-r2 finding 2: a Fonts row without a size field (Apple Guide
// Font, Small UI Font, a package font without a size) drew its label wider
// and its pop-up further right, wider and shorter than the rows with one,
// each flex row sizing its own columns. The font rows are now one grid whose
// rows are subgrids of its three columns, with one row height. (Measured in
// Chromium and Firefox in the round's report; jsdom lays nothing out.)

const css = sass.compile(
	path.resolve(
		process.cwd(),
		"src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.scss",
	),
	{ style: "expanded" },
).css;

const rule = (selector: string): string => {
	const at = css.indexOf(`${selector} {`);
	if (at === -1) throw new Error(`no rule ${selector}`);
	return css.slice(at, css.indexOf("}", at));
};

const Host = () => {
	const typography = {
		...getTheme("default").typography,
		uiSmall: '"Geneva", sans-serif',
	};
	const tab = useFontsTab({
		typography,
		changeFont: vi.fn(),
		changeFontSize: vi.fn(),
		appleGuideBodySize: 12,
	});
	return <div>{tab.children}</div>;
};

describe("the Fonts tab's rows share one grid", () => {
	it("puts every font row, sized or not, in the grid, and the smoothing option after it", () => {
		const { container } = render(<Host />);
		const grid = container.querySelector(
			".classicyAppearanceManagerFontsGrid",
		) as HTMLElement;
		expect(grid).not.toBeNull();
		const rows = [...grid.children];
		expect(
			rows.every((row) =>
				row.classList.contains("classicyAppearanceManagerFontsRow"),
			),
		).toBe(true);
		const labels = rows.map((row) => row.textContent);
		for (const label of [
			"System Font",
			"Digital Font",
			"Small UI Font",
			"Apple Guide Font",
		])
			expect(labels.some((text) => text?.startsWith(label))).toBe(true);
		// Every row with a pop-up is in the grid.
		for (const menu of container.querySelectorAll("[role=combobox]"))
			expect(grid.contains(menu)).toBe(true);
		// "Smooth all fonts on screen" (Platinum offers it) follows the grid,
		// outside it, as Mac OS 8.5's Fonts tab puts it last.
		const smoothing = container.querySelector(
			".classicyAppearanceManagerFontsSmoothing",
		);
		expect(smoothing).not.toBeNull();
		expect(grid.contains(smoothing)).toBe(false);
		expect(grid.nextElementSibling).toBe(smoothing);
	});

	it("lays its rows on its three columns, one row height", () => {
		const grid = rule(".classicyAppearanceManagerFontsGrid");
		expect(grid).toContain("display: grid;");
		expect(grid).toContain(
			"grid-template-columns: minmax(min-content, 1fr) minmax(0, 2fr) auto;",
		);
		expect(grid).toContain("grid-auto-rows: 1fr;");
		const row = rule(
			".classicyAppearanceManagerFontsGrid > .classicyAppearanceManagerFontsRow",
		);
		expect(row).toContain("grid-column: 1/-1;");
		expect(row).toContain("grid-template-columns: subgrid;");
	});

	// Final review, finding 7: at a raised UI size (24) a wrapped label made
	// every row 90 px tall, every pop-up was stretched to 88 px, and the label
	// column, `minmax(0, 1fr)`, was narrower than "Monospaced", which ran 21
	// px under its pop-up. Each control keeps its own height, centered in the
	// row, and the label column is never narrower than its longest word.
	// (Measured in Chromium and Firefox at UI 12 and 24 in the track's
	// report.)
	it("keeps each control its own height in a taller row, and every label word clear of its pop-up", () => {
		const row = rule(
			".classicyAppearanceManagerFontsGrid > .classicyAppearanceManagerFontsRow",
		);
		expect(row).toContain("align-items: center;");
		expect(row).not.toMatch(/align-items: (stretch|normal)/);
		const grid = rule(".classicyAppearanceManagerFontsGrid");
		expect(grid).toMatch(/grid-template-columns: minmax\(min-content, 1fr\)/);
		expect(grid).not.toContain("minmax(0, 1fr) minmax(0, 2fr)");
	});

	it("lets a grid row's label fill its column, not the flex rows' half", () => {
		// The flex rows' label is half its row; in the grid that half would be
		// half the label column, so the grid's rows take the column's width.
		expect(rule(".classicyAppearanceManagerFontsLabel")).toContain(
			"width: 50%;",
		);
		expect(
			rule(
				".classicyAppearanceManagerFontsGrid > .classicyAppearanceManagerFontsRow > .classicyAppearanceManagerFontsLabel",
			),
		).toContain("width: auto;");
	});
});
