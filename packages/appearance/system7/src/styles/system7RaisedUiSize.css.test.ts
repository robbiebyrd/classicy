// System 7 at a raised UI size (chrome-round7 Part B, the owner's ruling of
// 2026-12-03): its text-bearing rows (the window title bar, the menu bar's
// titles, menu items, pop-ups, push buttons, edit fields, list rows, small
// tabs) grow with the text's line (_uiSize.scss), the date and time fields'
// digits follow the UI size past the browser's field size, and Easy Open's
// group title keeps its labels' small type, and the window title and the
// pop-up value keep room past their boxes for ChicagoFLF's ink
// (chrome-round8), so nothing clips or overlaps; at the UI size 12 every
// one is the knob it was, pixel for pixel, a title's one-em box cutting its
// descenders' last rows and its accented capitals' tops as it always has
// (the owner's ruling on the default is pending).
import "../index";
import { readFileSync } from "node:fs";
import path from "node:path";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import { flattenCss } from "@/__tests__/compiledCss";
import { getClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackageRegistry";
import {
	type ClassicyTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";

const css = compile(path.join(import.meta.dirname, "system7.scss"), {
	importers: [new NodePackageImporter()],
	style: "expanded",
}).css;
const flat = flattenCss(css);
const SCOPE = ".classicyDesktop[data-classicy-appearance=system7]";
/**
 * The declarations of the rules whose selector list holds `${SCOPE}
 * selector`, merged in order: the list split at its top-level commas, so a
 * selector holding `:is(a, b)` is matched whole.
 */
const rule = (selector: string): Record<string, string> => {
	const want = `${SCOPE} ${selector}`;
	const out: Record<string, string> = {};
	let found = false;
	for (const [, header, body] of flat.matchAll(
		/\n([^\n{}@][^\n{}]*) \{\n([^}]*)\}/g,
	)) {
		const parts: string[] = [];
		let depth = 0;
		let current = "";
		for (const c of header) {
			if (c === "(") depth++;
			if (c === ")") depth--;
			if (c === "," && depth === 0) {
				parts.push(current.trim());
				current = "";
			} else current += c;
		}
		parts.push(current.trim());
		if (!parts.includes(want)) continue;
		found = true;
		for (const d of body
			.split(";")
			.map((x) => x.trim())
			.filter(Boolean))
			out[d.slice(0, d.indexOf(":")).trim()] = d
				.slice(d.indexOf(":") + 1)
				.trim();
	}
	expect(found, `no rule for ${selector}`).toBe(true);
	return out;
};

/** System 7's default theme's variables in px at the UI size `uiSize`. */
const varsAt = (uiSize = 12): Record<string, number> => {
	const theme = getClassicyAppearancePackage("system7")
		?.defaults as ClassicyTheme;
	expect(theme).toBeTruthy();
	const vars = getThemeVars({
		...theme,
		typography: { ...theme.typography, uiSize },
	}) as Record<string, string>;
	const out: Record<string, number> = {};
	for (const [name, value] of Object.entries(vars))
		if (/^-?\d+(\.\d+)?px$/.test(value)) out[name] = Number.parseFloat(value);
	return out;
};

/** A length (`calc()`, `max()`, `min()`, a lone `var()` or px) in px. */
const px = (value: string, vars: Record<string, number>): number => {
	const text = value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
		expect(vars[name], name).toBeTypeOf("number");
		return String(vars[name]);
	});
	const tokens = text.match(/max|min|calc|\d+(?:\.\d+)?|px|[-+*/(),]/g) ?? [];
	let i = 0;
	const args = (): number[] => {
		const out: number[] = [];
		i++;
		out.push(sum());
		while (tokens[i] === ",") {
			i++;
			out.push(sum());
		}
		i++;
		return out;
	};
	const atom = (): number => {
		const t = tokens[i];
		if (t === "max" || t === "min" || t === "calc") {
			i++;
			const a = args();
			return t === "max" ? Math.max(...a) : t === "min" ? Math.min(...a) : a[0];
		}
		if (t === "(") {
			i++;
			const v = sum();
			i++;
			return v;
		}
		if (t === "-") {
			i++;
			return -atom();
		}
		i++;
		const n = Number(t);
		if (tokens[i] === "px") i++;
		return n;
	};
	const product = (): number => {
		let v = atom();
		while (tokens[i] === "*" || tokens[i] === "/") {
			const op = tokens[i++];
			const r = atom();
			v = op === "*" ? v * r : v / r;
		}
		return v;
	};
	function sum(): number {
		let v = product();
		while (tokens[i] === "+" || tokens[i] === "-") {
			const op = tokens[i++];
			const r = product();
			v = op === "+" ? v + r : v - r;
		}
		return v;
	}
	return sum();
};

const RAISED = [14, 16, 18, 20, 24, 36, 72];
const AT12 = varsAt(12);
const b = AT12["--window-border-size"];

/**
 * Each row's length at the UI size 12 (the knob as captured) and, at every
 * raised size, at least the text's line and the rows the knob keeps beside
 * it at 12.
 */
const holdsTheLine = (
	name: string,
	value: string,
	knob: number,
	reach: (vars: Record<string, number>) => number,
) => {
	expect(px(value, AT12), `${name} at 12`).toBe(knob);
	for (const uiSize of RAISED) {
		const vars = varsAt(uiSize);
		expect(px(value, vars), `${name} at ${uiSize}`).toBeGreaterThanOrEqual(
			reach(vars),
		);
	}
};
const line = (vars: Record<string, number>) => vars["--ui-font-line-height"];

describe("System 7's rows at a raised UI size (chrome-round7 Part B)", () => {
	it("reads the text's line at the UI size 12 as System 7's 16-row line", () => {
		expect(AT12["--ui-font-line-height"]).toBe(16);
		expect(AT12["--control-static-text-height"]).toBe(16);
	});

	it("grows the window title bar with the title's line, 19 rows at 12", () => {
		holdsTheLine(
			"title bar",
			`calc(${rule(".classicyWindow .classicyWindowTitleBar").height} + var(--window-border-size) + var(--window-border-size))`,
			19,
			(v) => line(v) + 3 * v["--window-border-size"],
		);
		// Every rule that reads the bar's knob reads it grown, so a window's
		// contents, a collapsed window, the frame and a dialog's bar all
		// follow it.
		const readers = [
			...css.matchAll(/[^;{}]*--window-title-bar-height[^;{}]*/g),
		]
			.map(([d]) => d.trim())
			.filter((d) => !d.startsWith("--"));
		expect(readers.length).toBeGreaterThan(5);
		for (const d of readers)
			expect(d, d).toMatch(
				/var\(--window-title-bar-height\) \+ calc\(var\(--ui-font-line-height\) - var\(--control-static-text-height\)\)/,
			);
		// The stripes stay centered on the bar, as its boxes are.
		expect(
			rule(".classicyWindow.active .classicyWindowTitleBar::before").mask,
		).toContain("left center");
	});

	it("grows the menu bar's title line with the bar", () => {
		const title = rule(
			":is(.classicyDesktopMenu > .classicyMenuItem, .classicyDesktopMenu > .classicyMenuItemBalloonAnchor > .classicyMenuItem)",
		);
		holdsTheLine("menu bar title line", title["line-height"], 16, line);
		for (const uiSize of RAISED) {
			const vars = varsAt(uiSize);
			// The highlight's top row and the line inside the bar's band.
			expect(
				vars["--menu-bar-highlight-top"] + px(title["line-height"], vars),
				`menu bar at ${uiSize}`,
			).toBeLessThanOrEqual(
				vars["--menu-bar-height"] - vars["--window-border-size"],
			);
		}
	});

	it("grows menu items, image items and pop-up items with their line", () => {
		const menus =
			":is(.classicyMenu, .classicySubMenu, .classicyContextMenu, .classicyContextSubMenu) .classicyMenuItem";
		const item = rule(menus);
		holdsTheLine("menu item", item.height, 16, line);
		holdsTheLine(
			"menu item line",
			item["line-height"],
			14,
			(v) => line(v) - 2 * b,
		);
		holdsTheLine(
			"image item",
			rule(`${menus}.classicyMenuItemHasImage`).height,
			18,
			(v) => line(v) + 2 * b,
		);
		holdsTheLine(
			"pop-up item",
			rule(".classicyPopUpMenuListItem").height,
			16,
			line,
		);
		holdsTheLine(
			"pop-up list line",
			rule(".classicyPopUpMenuList")["line-height"],
			14,
			(v) => line(v) - 2 * b,
		);
	});

	it("grows the pop-up box and keeps its triangle centered", () => {
		const popUp = rule(".classicyPopUpMenu");
		holdsTheLine("pop-up", popUp.height, 18, (v) => line(v) + 2 * b);
		holdsTheLine(
			"pop-up line",
			popUp["line-height"],
			14,
			(v) => line(v) - 2 * b,
		);
		const arrow = rule(".classicyPopUpMenuIndicator");
		expect(arrow["align-self"]).toBe("center");
		const [top, , bottom] = arrow.margin.split(" ");
		expect(top).toBe("var(--pop-up-menu-arrow-top)");
		expect(bottom).toBe(top);
	});

	it("grows push buttons with their label's line", () => {
		const button = rule(".classicyButton");
		holdsTheLine("button", button["min-height"], 20, (v) => line(v) + 4 * b);
		holdsTheLine("button line", button["line-height"], 16, line);
	});

	it("grows edit fields and list rows with their text's line", () => {
		holdsTheLine(
			"edit field",
			rule(".classicyInput").height,
			22,
			(v) => line(v) + 6 * b,
		);
		holdsTheLine(
			"list row",
			rule(".classicyListBox")["--classicy-listbox-row-height"],
			16,
			line,
		);
	});

	it("grows small tabs with their label, drawn at the UI size", () => {
		expect(rule(".classicyTabsSizeSmall .classicyTabButton")["font-size"]).toBe(
			"var(--ui-font-size)",
		);
		const height = rule(
			".classicyTabsSizeSmall :is(.classicyTabButtonWrapper, .classicyTabButton)",
		).height;
		expect(px(height, AT12)).toBe(AT12["--tab-height"]);
		for (const uiSize of RAISED) {
			const vars = varsAt(uiSize);
			// As much taller as the label is, at least.
			expect(
				px(height, vars) - px(height, AT12),
				`small tab at ${uiSize}`,
			).toBeGreaterThanOrEqual(uiSize - 12);
		}
	});

	it("draws the date and time fields' digits at the UI size past the browser's field size", () => {
		const fields = rule(".classicyTimePicker input")["font-size"];
		expect(rule(".classicyDatePicker input")["font-size"]).toBe(fields);
		// The browser's 13.333 px, the size System 7's fields drew at 12.
		expect(px(fields, AT12)).toBeCloseTo(40 / 3, 10);
		for (const uiSize of RAISED)
			expect(px(fields, varsAt(uiSize)), `at ${uiSize}`).toBeGreaterThanOrEqual(
				uiSize,
			);
	});

	it("sets Easy Open's group title in its labels' small type", () => {
		expect(
			rule(
				".classicyEasyOpen .classicyEasyOpenChoices > .classicyControlGroupLegend",
			)["font-size"],
		).toBe("var(--ui-font-size-small)");
		// The caption size the title had, at 12; the small size at every size.
		expect(AT12["--ui-font-size-small"]).toBe(AT12["--ui-font-size-caption"]);
		for (const uiSize of RAISED)
			expect(varsAt(uiSize)["--ui-font-size-small"]).toBe(9);
	});

	// ChicagoFLF's ink (chrome-round8), in em: the font's ascent and descent
	// (hhea and OS/2 typo, 988 and -200 of 1000, USE_TYPO_METRICS set, read
	// from ChicagoFLF-normal-normal.woff2) and its glyphs' extremes, from a
	// canvas's measureText at 1000 px over U+0020-U+007E and U+00A0-U+00FF in
	// Chromium: "g" 0.204 under the baseline, "Å" 1 over it, "Ø" 0.032 before
	// its origin and "í" 0.027 past its advance.
	const CHICAGO = {
		ascent: 0.988,
		descent: 0.2,
		inkAscent: 1,
		inkDescent: 0.204,
		inkSide: 0.032,
	};
	/**
	 * The ink's reach past a box whose line is `lineHeight` px, set in
	 * ChicagoFLF at `size` px: half the leading above the content area, the
	 * baseline the ascent below it. A rasterizer moves the baseline to a
	 * whole pixel, half a pixel at the most, so half a pixel more each way.
	 */
	const chicagoInkPast = (size: number, lineHeight: number) => {
		const top = (lineHeight - (CHICAGO.ascent + CHICAGO.descent) * size) / 2;
		const baseline = top + CHICAGO.ascent * size;
		return {
			above: CHICAGO.inkAscent * size - baseline + 0.5,
			below: baseline + CHICAGO.inkDescent * size - lineHeight + 0.5,
			side: CHICAGO.inkSide * size,
		};
	};
	/**
	 * A box `selector`, set in ChicagoFLF at the UI size on a line of
	 * `lineHeight(vars)`, whose clip (its padding box) holds the ink at every
	 * raised size, given back by an equal negative margin so the box lays out
	 * as before, and is the box it was at 12 (no padding, no margin).
	 */
	const holdsItsInk = (
		selector: string,
		lineHeight: (vars: Record<string, number>) => number,
	) => {
		const box = rule(selector);
		expect(px(box.padding, AT12), `${selector} padding at 12`).toBe(0);
		expect(px(box.margin, AT12) + 0, `${selector} margin at 12`).toBe(0);
		for (const uiSize of [13, 14, 15, 16, 17, 18, 20, 22, 24, 36, 72]) {
			const vars = varsAt(uiSize);
			const padding = px(box.padding, vars);
			expect(px(box.margin, vars) + padding, `${selector} at ${uiSize}`).toBe(
				0,
			);
			const ink = chicagoInkPast(uiSize, lineHeight(vars));
			const at = `${selector} at ${uiSize}`;
			expect(padding, `${at}, below`).toBeGreaterThanOrEqual(ink.below);
			expect(padding, `${at}, at its ends`).toBeGreaterThanOrEqual(ink.side);
			expect(padding, `${at}, above`).toBeGreaterThanOrEqual(ink.above);
		}
	};

	it("holds a window title's ink in its box at a raised UI size, and cuts it as before at 12", () => {
		// The title's line is one em (the base sheet's `line-height: 1`).
		expect(
			readFileSync(
				path.join(
					import.meta.dirname,
					"../../../../../src/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar.scss",
				),
				"utf8",
			),
		).toMatch(/\.classicyWindowTitleText \{[^}]*\n\s*line-height: 1;/);
		for (const title of [
			".classicyWindow .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleText > p",
			".classicyWindowFrame > .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleText > p",
		])
			holdsItsInk(title, (v) => v["--ui-font-size"]);
		// The descenders' last rows past the one-em box at 12 (the owner's
		// ruling on the default size is pending; it draws as it always has).
		expect(chicagoInkPast(12, 12).below).toBeGreaterThan(0);
	});

	it("holds a pop-up's value's ink in its line at a raised UI size", () => {
		const line = rule(".classicyPopUpMenu")["line-height"];
		holdsItsInk(".classicyPopUpMenuValue", (v) => px(line, v));
	});
});
