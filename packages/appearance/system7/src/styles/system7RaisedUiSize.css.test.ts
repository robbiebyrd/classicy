// System 7 at a raised UI size (chrome-round7 Part B, the owner's ruling of
// 2026-12-03): its text-bearing rows (the window title bar, the menu bar's
// titles, menu items, pop-ups, push buttons, edit fields, list rows, small
// tabs) grow with the text's line (_uiSize.scss), the date and time fields'
// digits follow the UI size past the browser's field size, and Easy Open's
// group title keeps its labels' small type, so nothing clips or overlaps;
// at the UI size 12 every one is the knob it was, pixel for pixel. The
// clipped runs of text sit in boxes that hold ChicagoFLF's ink and never
// pass their part (chrome-round9): a window title's box holds it at every
// size, 12 included (the owner's ruling of 2026-12-03, the one change at
// 12: the rows it cut are drawn, the bar and every window keeping their
// size), its line lowered under the title area's top once the accented
// capitals would pass it; a pop-up's value fills its frame's interior at a
// raised size, so neither its ink nor the pointer's target passes the frame
// (Standard File's lowered value included). The ink checks read each side
// of a shorthand (`sides`), and every number they compare comes from the
// compiled sheet and the theme's variables.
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

/**
 * A length (`calc()`, `max()`, `min()`, a lone `var()`, px, or em when the
 * box's font size `em` is given) in px.
 */
const px = (
	value: string,
	vars: Record<string, number>,
	em?: number,
): number => {
	const text = value
		.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
			expect(vars[name], name).toBeTypeOf("number");
			return String(vars[name]);
		})
		.replace(/(\d+(?:\.\d+)?|\.\d+)em\b/g, (_, n: string) => {
			expect(em, `${value}: an em length with no font size`).toBeTypeOf(
				"number",
			);
			return `${Number(n) * (em as number)}px`;
		});
	expect(text, `${value}: a unit px cannot read`).not.toMatch(
		/\d(?:%|[a-z]+)(?<!px)\b/,
	);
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
	// its origin and "í" 0.027 past its advance. Drawn at 8-72 px (round 9,
	// "ÅÉÖØgjyp" on a line, Chromium) the ink passes a one-em line by 1-2
	// rows to 22 px, 3 at 24, 4 at 36, 8 at 72, as these give.
	const CHICAGO = {
		ascent: 0.988,
		descent: 0.2,
		inkAscent: 1,
		inkDescent: 0.204,
		inkSide: 0.032,
	};
	/** The baseline's place in a line `lineHeight` px tall, set at `size` px. */
	const baselineIn = (size: number, lineHeight: number) =>
		(lineHeight - (CHICAGO.ascent + CHICAGO.descent) * size) / 2 +
		CHICAGO.ascent * size;
	/**
	 * The ink's reach past a box whose line is `lineHeight` px, set in
	 * ChicagoFLF at `size` px: half the leading above the content area, the
	 * baseline the ascent below it. A rasterizer moves the baseline to a
	 * whole pixel, half a pixel at the most, so half a pixel more each way.
	 */
	const chicagoInkPast = (size: number, lineHeight: number) => {
		const baseline = baselineIn(size, lineHeight);
		return {
			above: CHICAGO.inkAscent * size - baseline + 0.5,
			below: baseline + CHICAGO.inkDescent * size - lineHeight + 0.5,
			side: CHICAGO.inkSide * size,
		};
	};

	/**
	 * The declarations of every rule for `${SCOPE} selector`, in order, as
	 * [property, value] pairs (`rule` keeps the last of each property only).
	 */
	const declarations = (selector: string): [string, string][] => {
		const want = `${SCOPE} ${selector}`;
		const out: [string, string][] = [];
		for (const [, header, body] of flat.matchAll(
			/\n([^\n{}@][^\n{}]*) \{\n([^}]*)\}/g,
		)) {
			if (!splitTopLevel(header, ",").includes(want)) continue;
			for (const d of body
				.split(";")
				.map((x) => x.trim())
				.filter(Boolean))
				out.push([
					d.slice(0, d.indexOf(":")).trim(),
					d.slice(d.indexOf(":") + 1).trim(),
				]);
		}
		expect(out.length, `no rule for ${selector}`).toBeGreaterThan(0);
		return out;
	};
	/** `text` split at `separator` outside parentheses, each part trimmed. */
	function splitTopLevel(text: string, separator: string): string[] {
		const parts: string[] = [];
		let depth = 0;
		let current = "";
		for (const c of text) {
			if (c === "(") depth++;
			if (c === ")") depth--;
			if (depth === 0 && (separator === " " ? /\s/.test(c) : c === separator)) {
				if (current.trim()) parts.push(current.trim());
				current = "";
			} else current += c;
		}
		if (current.trim()) parts.push(current.trim());
		return parts;
	}
	type Sides = { top: string; right: string; bottom: string; left: string };
	/**
	 * A box property's four sides (`padding` or `margin`), from its
	 * declarations in order: the shorthand of one to four values, the
	 * `-block` and `-inline` pairs (left to right, as the desktop is) and the
	 * sides' longhands, each later one winning; "0" where none is set.
	 */
	const sides = (selector: string, property: "padding" | "margin"): Sides => {
		const out: Sides = { top: "0", right: "0", bottom: "0", left: "0" };
		for (const [name, value] of declarations(selector)) {
			const v = splitTopLevel(value, " ");
			if (name === property) {
				expect(v.length, `${selector} ${name}: ${value}`).toBeLessThanOrEqual(
					4,
				);
				const [top, right = top, bottom = top, left = right] = v;
				Object.assign(out, { top, right, bottom, left });
			} else if (name === `${property}-block`) {
				const [start, end = start] = v;
				Object.assign(out, { top: start, bottom: end });
			} else if (name === `${property}-inline`) {
				const [start, end = start] = v;
				Object.assign(out, { left: start, right: end });
			} else if (name.startsWith(`${property}-`)) {
				const side = {
					top: "top",
					right: "right",
					bottom: "bottom",
					left: "left",
					"block-start": "top",
					"block-end": "bottom",
					"inline-start": "left",
					"inline-end": "right",
				}[name.slice(property.length + 1)] as keyof Sides | undefined;
				expect(side, `${selector} ${name}`).toBeTruthy();
				out[side as keyof Sides] = value;
			}
		}
		return out;
	};
	const SIDES = ["top", "right", "bottom", "left"] as const;
	/** Each side of `selector`'s `property` in px at `vars` and font size `em`. */
	const sidesPx = (
		selector: string,
		property: "padding" | "margin",
		vars: Record<string, number>,
		em: number,
	) => {
		const box = sides(selector, property);
		return Object.fromEntries(
			SIDES.map((side) => [side, px(box[side], vars, em) + 0]),
		) as Record<(typeof SIDES)[number], number>;
	};

	it("reads every side of a shorthand", () => {
		// The reader the ink checks rest on: a shorthand's sides, then the
		// longhands over it, in order.
		expect(splitTopLevel("calc(1px + 2px) 0 var(--x)", " ")).toEqual([
			"calc(1px + 2px)",
			"0",
			"var(--x)",
		]);
		const value = sides(".classicyPopUpMenuIndicator", "margin");
		expect(value).toEqual({
			top: "var(--pop-up-menu-arrow-top)",
			right: "var(--pop-up-menu-arrow-inset)",
			bottom: "var(--pop-up-menu-arrow-top)",
			left: "0",
		});
	});

	const TITLES = [
		".classicyWindow .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleText",
		".classicyWindowFrame > .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleText",
	];
	const EVERY_SIZE = [
		8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 36, 48, 72,
	];

	it("holds a window title's ink in its box and its bar at every UI size, 12 included", () => {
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
		const bar = rule(".classicyWindow .classicyWindowTitleBar").height;
		for (const area of TITLES) {
			const title = `${area} > p`;
			for (const uiSize of EVERY_SIZE) {
				const vars = varsAt(uiSize);
				const at = `${title} at ${uiSize}`;
				const padding = sidesPx(title, "padding", vars, uiSize);
				const margin = sidesPx(title, "margin", vars, uiSize);
				const ink = chicagoInkPast(uiSize, uiSize);
				// The box's clip, its padding edge, past the ink on each side.
				expect(padding.top, `${at}, above`).toBeGreaterThanOrEqual(ink.above);
				expect(padding.bottom, `${at}, below`).toBeGreaterThanOrEqual(
					ink.below,
				);
				expect(padding.left, `${at}, its start`).toBeGreaterThanOrEqual(
					ink.side,
				);
				expect(padding.right, `${at}, its end`).toBeGreaterThanOrEqual(
					ink.side,
				);
				// Given back side for side, so the title is laid out as before.
				for (const side of SIDES)
					expect(margin[side] + padding[side], `${at}, ${side}`).toBe(0);
				// The title area clips too: its top over the line holds the
				// accented capitals, its bottom (the bar's) the descenders.
				const top = sidesPx(area, "padding", vars, uiSize).top;
				expect(top, `${area} at ${uiSize}, above`).toBeGreaterThanOrEqual(
					ink.above,
				);
				expect(
					top + uiSize + ink.below,
					`${area} at ${uiSize}, below`,
				).toBeLessThanOrEqual(px(bar, vars));
			}
			// The line's place at the UI size 12 is the captured one.
			expect(sidesPx(area, "padding", AT12, 12).top).toBe(
				AT12["--title-bar-title-top"],
			);
		}
	});

	it("holds a pop-up's value's ink in a box inside its frame", () => {
		const value = ".classicyPopUpMenuValue";
		const button = ".classicyPopUpMenuButton";
		const height = rule(".classicyPopUpMenu").height;
		const valueLine = rule(value)["line-height"];
		for (const uiSize of EVERY_SIZE) {
			const vars = varsAt(uiSize);
			const at = `${value} at ${uiSize}`;
			const frame = vars["--window-border-size"];
			const box = px(height, vars);
			const line = px(valueLine, vars, uiSize);
			const padding = sidesPx(value, "padding", vars, uiSize);
			const margin = sidesPx(value, "margin", vars, uiSize);
			const inset = sidesPx(button, "padding", vars, uiSize);
			// Its border box, from the button's border edge: at the frame's
			// interior's top (the button's items start there), its line and
			// padding tall, its start the text inset in.
			const top = frame + inset.top + margin.top;
			const bottom = top + padding.top + line + padding.bottom;
			expect(top, `${at}, top`).toBeGreaterThanOrEqual(frame);
			expect(bottom, `${at}, bottom`).toBeLessThanOrEqual(box - frame);
			expect(
				frame + inset.left + margin.left,
				`${at}, start`,
			).toBeGreaterThanOrEqual(frame);
			// Its end passes its slot by no more than the triangle's margin
			// at the frame's side.
			expect(-margin.right, `${at}, end`).toBeLessThanOrEqual(
				vars["--pop-up-menu-arrow-inset"],
			);
			for (const side of ["left", "right"] as const)
				expect(margin[side] + padding[side], `${at}, ${side}`).toBe(0);
			if (uiSize <= 12) {
				// As captured: the items' line, no room.
				expect(line, at).toBe(vars["--menu-item-line-height"]);
				for (const side of SIDES) {
					expect(padding[side], `${at}, ${side}`).toBe(0);
					expect(margin[side], `${at}, ${side}`).toBe(0);
				}
				continue;
			}
			// A raised size: the whole interior, its baseline rounded to a
			// whole pixel (the box's top is one), the ink inside the box.
			expect(line, at).toBe(box - frame - frame);
			const baseline = Math.round(baselineIn(uiSize, line));
			expect(
				baseline - CHICAGO.inkAscent * uiSize,
				`${at}, above`,
			).toBeGreaterThanOrEqual(0);
			expect(
				baseline + CHICAGO.inkDescent * uiSize,
				`${at}, below`,
			).toBeLessThanOrEqual(line);
			const side = chicagoInkPast(uiSize, line).side;
			expect(padding.left, `${at}, its start`).toBeGreaterThanOrEqual(side);
			expect(padding.right, `${at}, its end`).toBeGreaterThanOrEqual(side);
		}
	});

	it("keeps Standard File's lowered value inside its frame at a raised UI size", () => {
		const height = rule(".classicyPopUpMenu").height;
		const valueLine = rule(".classicyPopUpMenuValue")["line-height"];
		for (const body of [
			".classicyFileOpenDialogBody:not(.classicyFileDialogSaveBody)",
			".classicyFileOpenDialogBody.classicyFileDialogSaveBody",
		]) {
			const value = rule(
				`${body} > .classicyPopUpMenuWrapper .classicyPopUpMenuValue`,
			);
			expect(value.position).toBe("relative");
			// A row lower at 12, as 7.5 draws it.
			expect(px(value.top, AT12)).toBe(
				AT12["--file-dialog-pop-up-content-drop"],
			);
			for (const uiSize of EVERY_SIZE.filter((size) => size > 12)) {
				const vars = varsAt(uiSize);
				const frame = vars["--window-border-size"];
				expect(
					frame + px(value.top, vars) + px(valueLine, vars, uiSize),
					`${body} at ${uiSize}`,
				).toBeLessThanOrEqual(px(height, vars) - frame);
			}
		}
	});
});
