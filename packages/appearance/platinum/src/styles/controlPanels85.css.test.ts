// Chrome round 4: the rules that lay Platinum's controls and Date & Time at
// Mac OS 8.5's metrics, checked on the compiled sheet against the numbers
// 8.5's capture gives (`resources/screenshots/mac-os-8.5/date-time/
// 85-date-time.png`), so removing one of them fails here:
// - finding 1: the Menu Bar Clock's On and Off buttons start right of the
//   Help button, as 8.5's do (the On button's circle at x 197, the Help
//   button at 147-167);
// - finding 5: the push button's one-UI-size, single line (Firefox drew a
//   `normal` line 1.2 em tall), the medium pop-up's 20-row box, Date &
//   Time's content width and its boxes' gap;
// - finding 6: the medium pop-up's line is one UI size and its box grows
//   with it, as a push button's does, so a raised UI size never spills its
//   title;
// - the Help button at 8.5's 21 x 20, its rings and its pressed art.
import "../index";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import {
	getTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const LOAD = {
	loadPaths: [CORE_SRC, PLATINUM_SRC],
	importers: [new NodePackageImporter()],
	style: "expanded" as const,
};
const flat = (css: string) => css.replace(/\s+/g, " ");
const platinumCss = flat(
	compile(path.join(PLATINUM_SRC, "styles/platinum.scss"), LOAD).css,
);
const baseCss = flat(
	compile(
		path.join(
			CORE_SRC,
			"SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManager.scss",
		),
		LOAD,
	).css,
);
const radioBaseCss = flat(
	compile(
		path.join(
			CORE_SRC,
			"SystemFolder/SystemResources/RadioInput/ClassicyRadioInput.scss",
		),
		LOAD,
	).css,
);
const SCOPE = ".classicyDesktop[data-classicy-appearance=platinum]";

/** A selector list split at its top-level commas (not those inside `:is()`). */
const selectorsOf = (list: string): string[] => {
	const out: string[] = [];
	let depth = 0;
	let current = "";
	for (const c of list) {
		if (c === "(") depth++;
		if (c === ")") depth--;
		if (c === "," && depth === 0) {
			out.push(current.trim());
			current = "";
		} else current += c;
	}
	out.push(current.trim());
	return out;
};

/** A value's top-level space-separated parts (not those inside parentheses). */
const spaceParts = (value: string): string[] => {
	const out: string[] = [];
	let depth = 0;
	let current = "";
	for (const c of `${value} `) {
		if (c === "(") depth++;
		if (c === ")") depth--;
		if (/\s/.test(c) && depth === 0) {
			if (current) out.push(current);
			current = "";
		} else current += c;
	}
	return out;
};

/** The declarations of every rule whose selector list holds `selector`,
 * merged in order (the last one winning). */
const declarations = (
	css: string,
	selector: string,
): Record<string, string> => {
	const out: Record<string, string> = {};
	let found = false;
	for (const [, list, body] of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
		if (!selectorsOf(list).includes(selector)) continue;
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
const platinum = (selector: string) =>
	declarations(platinumCss, `${SCOPE} ${selector}`);

/** Every value `property` takes in the rules whose selector list holds
 * `selector`, in order: a fallback and the declaration that overrides it. */
const declarationValues = (
	css: string,
	selector: string,
	property: string,
): string[] => {
	const out: string[] = [];
	for (const [, list, body] of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
		if (!selectorsOf(list).includes(selector)) continue;
		for (const d of body.split(";").map((x) => x.trim()))
			if (d.slice(0, d.indexOf(":")).trim() === property)
				out.push(d.slice(d.indexOf(":") + 1).trim());
	}
	return out;
};

/** Platinum's default theme's variables in px, `--ui-font-size` set to `uiSize`. */
const varsAt = (uiSize = 12): Record<string, number> => {
	const theme = getTheme("default");
	const vars = getThemeVars({
		...theme,
		typography: { ...theme.typography, uiSize },
	}) as Record<string, string>;
	const out: Record<string, number> = {};
	for (const [name, value] of Object.entries(vars))
		if (/^-?\d+(\.\d+)?px$/.test(value)) out[name] = Number.parseFloat(value);
	return out;
};

/** A length (`calc()`, `max()`, `round()`, a lone `var()` or px) in px. */
const px = (value: string, vars: Record<string, number>): number => {
	const text = value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
		expect(vars[name], name).toBeTypeOf("number");
		return String(vars[name]);
	});
	const tokens =
		text.match(/max|min|round|calc|\d+(?:\.\d+)?|px|[-+*/(),]/g) ?? [];
	let i = 0;
	const args = (): number[] => {
		const out: number[] = [];
		i++; // (
		out.push(sum());
		while (tokens[i] === ",") {
			i++;
			out.push(sum());
		}
		i++; // )
		return out;
	};
	const atom = (): number => {
		const t = tokens[i];
		if (t === "max") {
			i++;
			return Math.max(...args());
		}
		if (t === "min") {
			i++;
			return Math.min(...args());
		}
		if (t === "round") {
			i++;
			const [v, step] = args();
			return Math.round(v / step) * step;
		}
		if (t === "calc") {
			i++;
			return args()[0];
		}
		if (t === "(") {
			i++;
			const v = sum();
			i++;
			return v;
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

const CAPTURE = path.resolve(
	PLATINUM_SRC,
	"../resources/screenshots/mac-os-8.5/date-time/85-date-time.png",
);
const capture = PNG.sync.read(readFileSync(CAPTURE));
const hex = (x: number, y: number) => {
	const i = (y * capture.width + x) * 4;
	return [0, 1, 2]
		.map((k) => capture.data[i + k].toString(16).padStart(2, "0"))
		.join("");
};
const columns = (y: number, color: string, from = 0, to = capture.width) => {
	const out: number[] = [];
	for (let x = from; x < to; x++) if (hex(x, y) === color) out.push(x);
	return out;
};
const rows = (x: number, color: string, from = 0, to = capture.height) => {
	const out: number[] = [];
	for (let y = from; y < to; y++) if (hex(x, y) === color) out.push(y);
	return out;
};

// 8.5's Date & Time window, from the capture: its black frame's columns on
// a row through the boxes, and its title bar's top row.
const WINDOW_LEFT = 131;
const WINDOW_RIGHT = 506;
const WINDOW_TOP = 38;
// The window's border, its frame ring and the contents' line: the contents
// start six pixels in (`--window-frame-inset-whole` and two borders).
const CONTENT_INSET = 6;

describe("8.5's Date & Time capture (the numbers these tests hold the sheet to)", () => {
	it("is the window the tests read", () => {
		expect(columns(200, "000000", 120, 520)).toEqual(
			expect.arrayContaining([WINDOW_LEFT, WINDOW_RIGHT]),
		);
		expect(hex(WINDOW_LEFT, WINDOW_TOP)).toBe("000000");
	});
});

describe("the push button's label line (finding 5)", () => {
	it("is one UI size, whole, on one line, so Firefox lays it as Chromium does", () => {
		const button = platinum(".classicyButton");
		expect(button["line-height"]).toBe("var(--ui-font-size)");
		expect(button["white-space"]).toBe("nowrap");
	});
});

describe("the push button's title, its capitals centered (the owner's ruling of 2026-12-28)", () => {
	// A push button whose title is text alone.
	const TITLE = ".classicyButton:not(:has(*))";
	// 8.5's Set Time Zone… button in the capture: its black frame.
	const BUTTON = { left: 360, right: 478, top: 220, bottom: 239 };
	const BLOCK_PADDING = "var(--classicy-button-padding-block, 0px)";

	it("8.5 draws a title's capitals in rows 5 to 13 of the button's 20: the odd row under them", () => {
		expect(hex(BUTTON.left + 10, BUTTON.top)).toBe("000000");
		expect(hex(BUTTON.left + 10, BUTTON.bottom)).toBe("000000");
		expect(BUTTON.bottom - BUTTON.top + 1).toBe(20);
		const ink: number[] = [];
		for (let y = BUTTON.top + 3; y <= BUTTON.bottom - 3; y++)
			if (columns(y, "000000", BUTTON.left + 4, BUTTON.right - 3).length > 0)
				ink.push(y - BUTTON.top);
		expect(ink).toEqual([5, 6, 7, 8, 9, 10, 11, 12, 13]);
		// Five rows above the capitals and six below: no whole row halves
		// the eleven, so the sheet's lift says where the odd one goes.
		expect(ink[0]).toBe(5);
		expect(20 - 1 - (ink.at(-1) ?? 0)).toBe(6);
	});

	it("cuts the line to the capitals, where the browser can and the title is text alone", () => {
		expect(platinum(TITLE)["text-box"]).toBe("trim-both cap alphabetic");
		expect(platinumCss).toContain(
			`@supports (text-box-trim: trim-both) { ${SCOPE} ${TITLE} {`,
		);
		// The uncut line stays for a browser without `text-box`.
		expect(platinum(".classicyButton")["text-box"]).toBeUndefined();
	});

	it.each([
		["Sm", 0.5, 20],
		["Md", 1, 20],
		["Lg", 1.5, 23],
		["Xl", 2, 26],
	])("keeps the height the whole line gave a %s button", (_suffix, mult, height) => {
		const vars = varsAt(12);
		// The line is one UI size (`1lh`, the push button's label line above).
		expect(platinum(".classicyButton")["line-height"]).toBe(
			"var(--ui-font-size)",
		);
		const padding = vars["--control-padding"] * mult;
		const least = platinum(TITLE)
			["min-height"].replaceAll("1lh", "var(--ui-font-size)")
			.replaceAll(BLOCK_PADDING, `${padding}px`);
		expect(platinum(TITLE)["min-height"]).toContain("1lh");
		expect(least).not.toContain("lh");
		// The uncut button: its line, the base's padding twice and its
		// border twice, the control's height at least.
		const uncut = Math.max(
			vars["--button-height"],
			vars["--ui-font-size"] + 2 * padding + 2 * vars["--window-border-size"],
		);
		expect(px(least, vars)).toBe(uncut);
		expect(uncut).toBe(height);
	});

	it("lifts the title a hundredth of its line: off the top padding, onto the bottom", () => {
		expect(platinum(TITLE)["padding-block"]).toBe(
			`calc(${BLOCK_PADDING} - 0.01lh) calc(${BLOCK_PADDING} + 0.01lh)`,
		);
		// At the UI size 12 the lift is 0.12 px: under the quarter pixel
		// that is half a device pixel at 2x, over a layout's 1/64 px.
		const lift = 0.01 * varsAt(12)["--ui-font-size"];
		expect(lift).toBeLessThan(0.25);
		expect(lift).toBeGreaterThan(1 / 64);
	});
});

describe("the medium pop-up menu (findings 5 and 6)", () => {
	const popUp = () =>
		platinum(".classicyPopUpMenu.classicyPopUpMenuSizeMedium");

	it("is a push button's 20 rows at the UI size 12, its border inside", () => {
		const p = popUp();
		expect(p["box-sizing"]).toBe("border-box");
		expect(px(p.height, varsAt(12))).toBe(20);
		expect(p["font-size"]).toBe("var(--ui-font-size)");
	});

	it("draws its title on one UI-size line and grows with it, as a push button does", () => {
		const p = popUp();
		expect(p["line-height"]).toBe("var(--ui-font-size)");
		for (const uiSize of [12, 14, 18, 24]) {
			const vars = varsAt(uiSize);
			const height = px(p.height, vars);
			// The line, the push button's padding (`--control-padding`, the
			// default spacing) and its border each side: never less.
			const line =
				uiSize +
				2 * vars["--control-padding"] +
				2 * vars["--window-border-size"];
			expect(height, `UI size ${uiSize}`).toBeGreaterThanOrEqual(line);
			expect(height, `UI size ${uiSize}`).toBe(
				Math.max(vars["--control-height"], line),
			);
		}
		expect(px(p.height, varsAt(18))).toBe(26);
	});
});

describe("Date & Time at 8.5's metrics (finding 5)", () => {
	const vars = varsAt(12);

	it("is 8.5's content width, the window's less its frame each side", () => {
		const content = platinum(".classicyDateAndTimeManagerContent");
		// At least 8.5's width, wider only when an unbreakable line is (a
		// raised UI size's time picker).
		expect(content["min-width"]).toBe("var(--control-panel-date-time-width)");
		expect(content.width).toBe("min-content");
		expect(vars["--control-panel-date-time-width"]).toBe(
			WINDOW_RIGHT - WINDOW_LEFT + 1 - 2 * CONTENT_INSET,
		);
	});

	it("leaves 8.5's rows between one box and the next", () => {
		// The boxes' #888888 top lines and white bottom lines down the
		// Current Date box's left side (x 152), then the next box's top.
		const tops = rows(152, "888888", WINDOW_TOP, 400);
		const whites = rows(152, "ffffff", WINDOW_TOP + 60, 400);
		// Current Date's bottom (white, 156) to Time Zone's top (171).
		const firstBottom = whites.find(
			(y) => y > tops[0] + 1 && tops.includes(y - 1),
		);
		const nextTop = tops.find((y) => y > (firstBottom ?? 0));
		expect([firstBottom, nextTop]).toEqual([156, 171]);
		const content = platinum(".classicyDateAndTimeManagerContent");
		const labeled = platinum(".classicyControlGroupFieldsetLabeled");
		// The column's gap, then the next labeled box's frame margin (half
		// its title's line, whole).
		expect(px(content.gap, vars) + px(labeled["margin-top"], vars)).toBe(
			(nextTop ?? 0) - (firstBottom ?? 0),
		);
	});
});

describe("the Menu Bar Clock's buttons clear the Help button (finding 1)", () => {
	const vars = varsAt(12);
	// Content-relative, from the content's padding box: the Help button's
	// box, absolutely placed in the content's lower left, and the On
	// button's circle, after the content's padding, the clock's own padding,
	// the indent and the radio group's padding.
	const help = () => {
		const rule = platinum(".classicyDateAndTimeManagerHelp");
		expect(rule.position).toBe("absolute");
		const button = platinum(".classicyBevelButton.classicyHelpButton");
		const left = px(rule.left, vars);
		return [left, left + px(button.width, vars)];
	};
	const onCircle = () => {
		const content = declarations(baseCss, ".classicyDateAndTimeManagerContent");
		const clock = declarations(baseCss, ".classicyDateAndTimeManagerClock");
		const indent = platinum(
			".classicyDateAndTimeManagerClock .classicyRadioInputGroup",
		);
		const group = declarations(radioBaseCss, ".classicyRadioInputGroup");
		const [, clockLeft] = clock.padding.split(" ");
		return (
			px(content.padding, vars) +
			px(clockLeft, vars) +
			px(indent["margin-left"], vars) +
			px(group.padding, vars)
		);
	};

	it("puts the On button's circle where 8.5 does, right of the Help button", () => {
		const [helpLeft, helpRight] = help();
		const circle = onCircle();
		expect(helpRight).toBeLessThanOrEqual(circle);
		// 8.5: the Help button x 147-167, the On button's circle from x 197.
		const origin = WINDOW_LEFT + CONTENT_INSET;
		expect([origin + helpLeft, origin + helpRight - 1]).toEqual([147, 167]);
		expect(origin + circle).toBe(197);
		expect(hex(197, 365)).toBe("000000");
		expect(columns(365, "000000", 190, 200)[0]).toBe(197);
		expect(vars["--control-panel-date-time-clock-indent"]).toBe(32);
	});
});

describe("the Help button, as 8.5 draws it", () => {
	const vars = varsAt(12);

	it("is 21 x 20, as 8.5's capture, its frame and face 8.5's", () => {
		const button = platinum(".classicyBevelButton.classicyHelpButton");
		expect([px(button.width, vars), px(button.height, vars)]).toEqual([21, 20]);
		// 8.5: rows 371-390, columns 147-167; the frame's colors.
		expect(columns(371, "666666", 140, 175)).toEqual(
			Array.from({ length: 20 }, (_, i) => 147 + i),
		);
		expect(hex(167, 371)).toBe("555555");
		expect(rows(167, "333333", 365, 395)).toEqual(
			Array.from({ length: 19 }, (_, i) => 372 + i),
		);
		expect(button.background).toContain("var(--color-system-03)");
		expect(button.border).toBe("0");
		expect(button["box-shadow"]).toBe("none");
	});

	it("draws its own pressed art over a #888888 face while held", () => {
		const pressed = platinum(".classicyBevelButton.classicyHelpButton.pressed");
		expect(pressed.background).toContain(
			"var(--classicy-art-help-button-pressed, none)",
		);
		expect(
			platinum(
				".classicyBevelButton.classicyHelpButton.pressed .classicyBevelButtonIcon",
			).visibility,
		).toBe("hidden");
	});
});

// Chrome round 4, finding 2: the control panels at their Mac OS 8.x
// captures' sizes, each the capture's window less Platinum's frame (six
// pixels each side; a document window's title bar and frame 28 rows).
describe("the control panels at their 8.x captures (finding 2)", () => {
	const vars = varsAt(12);
	const SCREENSHOTS = path.resolve(PLATINUM_SRC, "../resources/screenshots");
	const frame = (file: string, row: number, column: number) => {
		const png = PNG.sync.read(readFileSync(path.join(SCREENSHOTS, file)));
		const black = (x: number, y: number) => {
			const i = (y * png.width + x) * 4;
			return png.data[i] + png.data[i + 1] + png.data[i + 2] < 60;
		};
		const xs: number[] = [];
		for (let x = 0; x < png.width; x++) if (black(x, row)) xs.push(x);
		const ys: number[] = [];
		for (let y = 0; y < png.height; y++) if (black(column, y)) ys.push(y);
		return { xs, ys };
	};

	it("lays Mac OS Easy Open from 8.1's 388 x 154 window", () => {
		const { xs, ys } = frame(
			"easy-open/81-easy-open-control-panel.png",
			100,
			300,
		);
		expect(xs).toEqual(expect.arrayContaining([95, 482]));
		expect(ys).toEqual(expect.arrayContaining([39, 192]));
		const panel = platinum(".classicyEasyOpen");
		// 8.1's content is the least size; the panel takes its items'.
		expect(px(panel["min-width"], vars)).toBe(482 - 95 + 1 - 2 * CONTENT_INSET);
		expect(px(panel["min-height"], vars)).toBe(192 - 39 + 1 - 28);
		expect(panel.width).toBe("max-content");
		// One whole-pixel line for every label: the same in every browser.
		expect(
			platinum(".classicyEasyOpen .classicyEasyOpenLabel")["line-height"],
		).toBe("var(--chrome-text-small-font-size)");
	});

	it("lays Find File at 8.1's 472 wide", () => {
		const { xs, ys } = frame("find-file/80-find-file-window.png", 160, 400);
		expect(xs).toEqual(expect.arrayContaining([163, 634]));
		expect(ys).toEqual(expect.arrayContaining([107, 248]));
		const content = platinum(".classicyFindFile");
		expect(content["box-sizing"]).toBe("border-box");
		// At least 8.1's width, wider only for a raised UI size's
		// unbreakable line.
		expect(content.width).toBe("min-content");
		expect(px(content["min-width"], vars)).toBe(
			634 - 163 + 1 - 2 * CONTENT_INSET,
		);
		expect(
			px(
				platinum(
					".classicyFindFile .classicyFindFileLocation .classicyPopUpMenuWrapper",
				).width,
				vars,
			),
		).toBe(220);
	});

	it("lays the Control Strip panel at 8.5's 307 wide", () => {
		const { xs } = frame(
			"mac-os-8.5/platinum-85-control-strip-panel.png",
			200,
			320,
		);
		expect(xs).toEqual(expect.arrayContaining([166, 472]));
		const panel = platinum(".classicyControlStripManager");
		expect(panel.width).toBe("min-content");
		expect(px(panel["min-width"], vars)).toBe(
			472 - 166 + 1 - 2 * CONTENT_INSET,
		);
	});
});

// Chrome round 5, findings 1, 4 and 6: Mac OS Easy Open's items flow on a
// grid whose tracks are 8.1's distances at least and grow with their
// contents, so a raised UI size (the Fonts tab) pushes the items after a
// grown one along and the window, sized by its contents, takes them. The
// sheet's rules are laid here as a browser lays them (the grid's tracks,
// the boxes' paddings, margins and least sizes), with the labels' widths
// from Platinum's Geneva 10 strike (whole-pixel advances, the same in
// Chromium and Firefox) scaled to the label's size, so removing a rule or
// fixing a size again fails here.
describe("Mac OS Easy Open's layout follows the UI size (round 5)", () => {
	const SCREENSHOTS = path.resolve(PLATINUM_SRC, "../resources/screenshots");
	const capture81 = PNG.sync.read(
		readFileSync(
			path.join(SCREENSHOTS, "easy-open/81-easy-open-control-panel.png"),
		),
	);
	const hex81 = (x: number, y: number) => {
		const i = (y * capture81.width + x) * 4;
		return [0, 1, 2]
			.map((k) => capture81.data[i + k].toString(16).padStart(2, "0"))
			.join("");
	};
	// 8.1's content area's corner in the capture.
	const ORIGIN = [101, 61];
	// The labels' widths at 10 px, Platinum's Geneva 10 strike, as both
	// browsers lay them (measured on the example's production build).
	const LABELS_AT_10 = {
		alwaysAsk: 112, // Always show dialog box
		servers: 152, // Include applications on servers
		autoPick: 123, // Auto pick if only 1 choice
		translate: 132, // Translate 'TEXT' documents
	};
	const rule = (selector: string) => platinum(`.classicyEasyOpen ${selector}`);
	/** A grid's track list: each track's least size and whether it grows. */
	const tracks = (value: string, vars: Record<string, number>) => {
		const out: { min: number; grows: boolean }[] = [];
		let depth = 0;
		let current = "";
		for (const c of `${value} `) {
			if (c === "(") depth++;
			if (c === ")") depth--;
			if (c === " " && depth === 0) {
				if (current) {
					const minmax = /^minmax\((.*),\s*max-content\)$/.exec(current);
					if (minmax) out.push({ min: px(minmax[1], vars), grows: true });
					else if (current === "max-content") out.push({ min: 0, grows: true });
					else out.push({ min: px(current, vars), grows: false });
				}
				current = "";
			} else current += c;
		}
		return out;
	};
	const four = (value: string, vars: Record<string, number>) => {
		const v = spaceParts(value).map((p) => px(p, vars));
		return v.length === 4
			? v
			: v.length === 2
				? [v[0], v[1], v[0], v[1]]
				: [v[0], v[0], v[0], v[0]];
	};
	const grow = (track: { min: number; grows: boolean }, content: number) =>
		track.grows ? Math.max(track.min, content) : track.min;

	/**
	 * The structure `lay` assumes (chrome-round6 finding 1): the panel a grid
	 * whose items start at their cells' corners, the columns' wrapper no box
	 * of its own (so the group and the right column are the grid's items),
	 * the translation line across the first row, the group in the middle
	 * column and the right column in the last of the second row, the right
	 * column a flex column whose button starts at its left, and the version
	 * across the third row. Without any of these the items flow as blocks or
	 * stack, which the model would not see; so `lay` checks them first.
	 */
	const assertGridStructure = () => {
		expect(platinum(".classicyEasyOpen")).toMatchObject({
			display: "grid",
			"align-items": "start",
			"justify-items": "start",
		});
		expect(rule(".classicyEasyOpenColumns")).toMatchObject({
			display: "contents",
		});
		expect(rule(".classicyEasyOpenTranslation")).toMatchObject({
			"grid-column": "1/-1",
			"grid-row": "1",
		});
		expect(rule(".classicyEasyOpenChoices")).toMatchObject({
			"grid-column": "2",
			"grid-row": "2",
		});
		expect(rule(".classicyEasyOpenRight")).toMatchObject({
			"grid-column": "3",
			"grid-row": "2",
			display: "flex",
			"flex-direction": "column",
			"align-items": "flex-start",
		});
		expect(rule(".classicyEasyOpenRight .classicyButton")).toMatchObject({
			"align-self": "flex-start",
		});
		expect(rule(".classicyEasyOpenVersion")).toMatchObject({
			"grid-column": "1/-1",
			"grid-row": "3",
		});
		// Three column tracks and three row tracks, as the model reads them.
		const root = platinum(".classicyEasyOpen");
		expect(spaceParts(root["grid-template-columns"])).toHaveLength(3);
		expect(spaceParts(root["grid-template-rows"])).toHaveLength(3);
	};

	/** The panel laid at `uiSize`, content-relative. */
	const lay = (uiSize: number) => {
		assertGridStructure();
		const vars = varsAt(uiSize);
		const fs = vars["--chrome-text-small-font-size"];
		const text = (w: number) => (w * fs) / 10;
		const root = platinum(".classicyEasyOpen");
		const [topPad] = four(root.padding, vars);
		const columns = tracks(root["grid-template-columns"], vars);
		const rowTracks = tracks(root["grid-template-rows"], vars);
		const border = vars["--control-frame-width"];
		const box = vars["--window-control-size"];
		const boxMargin = vars["--window-border-size"];
		const label = rule(".classicyCheckboxHolder .classicyControlLabel");
		const labelGap = px(label["margin-left"], vars);
		const labelLine = px(label["line-height"], vars);
		const holder = rule(".classicyCheckboxHolder");
		const holderHeight = Math.max(
			px(holder["min-height"], vars),
			labelLine,
			box + 2 * boxMargin,
		);
		const row = (w: number) => boxMargin + box + boxMargin + labelGap + text(w);
		// The group.
		const g = rule(".classicyEasyOpenChoices");
		expect(g.width).toBe("max-content");
		const [gTop, gRight, gBottom, gLeft] = four(g.padding, vars);
		const [, gMarginRight] = four(g.margin, vars);
		const rows = [
			LABELS_AT_10.alwaysAsk,
			LABELS_AT_10.servers,
			LABELS_AT_10.autoPick,
		].map(row);
		const groupWidth = Math.max(
			px(g["min-width"], vars),
			2 * border + gLeft + Math.max(...rows) + gRight,
		);
		const groupHeight = Math.max(
			px(g["min-height"], vars),
			2 * border + gTop + 3 * holderHeight + gBottom,
		);
		// The right column.
		const r = rule(".classicyEasyOpenRight");
		const [rTop, rRight] = four(r.margin, vars);
		const b = rule(".classicyEasyOpenRight .classicyButton");
		const [bTop, , , bLeft] = four(b.margin, vars);
		// Platinum's push button: its one-UI-size line, 8.5's padding and its
		// border each side, at least the control height (20 at 12, 26 at 18;
		// the push button and medium pop-up tests above).
		const buttonHeight = Math.max(
			vars["--control-height"],
			uiSize + 2 * vars["--control-padding"] + 2 * vars["--window-border-size"],
		);
		const rightWidth = Math.max(
			row(LABELS_AT_10.translate),
			bLeft + px(b["min-width"], vars),
		);
		const rightHeight = rTop + holderHeight + bTop + buttonHeight;
		// The tracks.
		const col1 = grow(columns[0], 0);
		const col2 = grow(columns[1], groupWidth + gMarginRight);
		const col3 = grow(columns[2], rightWidth + rRight);
		const row1 = grow(rowTracks[0], 0);
		const row2 = grow(rowTracks[1], Math.max(groupHeight, rightHeight));
		const v = rule(".classicyEasyOpenVersion");
		const [vTop, , , vLeft] = four(v.margin, vars);
		const groupTop = topPad + row1;
		const versionTop = groupTop + row2 + vTop;
		const width = Math.max(px(root["min-width"], vars), col1 + col2 + col3);
		const height = Math.max(px(root["min-height"], vars), versionTop + fs);
		const legend = rule(
			".classicyEasyOpenChoices > .classicyControlGroupLegend",
		);
		const rightLeft = col1 + col2;
		return {
			vars,
			width,
			height,
			labelLine,
			translationTop: topPad,
			group: [col1, groupTop, groupWidth, groupHeight],
			groupRows: rows,
			groupInsets: [gLeft + boxMargin, gRight],
			checkboxes: [0, 1, 2].map((i) => [
				col1 + border + gLeft + boxMargin,
				groupTop + border + gTop + i * holderHeight + boxMargin,
			]),
			legendBottom: groupTop + border - vars["--window-border-size"] + fs / 2,
			legendLeft: legend.left,
			right: [rightLeft, groupTop + rTop, rightWidth, rightHeight - rTop],
			rightCheckbox: [rightLeft + boxMargin, groupTop + rTop + boxMargin],
			rightLabelRight: rightLeft + row(LABELS_AT_10.translate),
			button: [
				rightLeft + bLeft,
				groupTop + rTop + holderHeight + bTop,
				buttonHeight,
			],
			version: [vLeft, versionTop],
		};
	};

	it("lays its items on the grid the layout model assumes (round 6, finding 1)", () => {
		assertGridStructure();
	});

	it("puts every item at 8.1's place at the UI size 12, the right column 14 pixels right of it (the owner's ruling of 2026-12-03)", () => {
		const at = lay(12);
		// 8.1's capture: the group's frame from (117, 104) to (293, 169), the
		// check boxes' black frames from x 128 on rows 115, 132 and 149, the
		// right column's from (307, 115).
		expect(hex81(117, 104)).toBe("a5a5a5");
		expect(hex81(117, 169)).toBe("969696");
		expect(hex81(116, 104)).toBe("ffffff");
		for (const y of [115, 132, 149]) expect(hex81(128, y)).toBe("000000");
		expect(hex81(127, 115)).not.toBe("000000");
		expect(hex81(307, 115)).toBe("000000");
		const [ox, oy] = ORIGIN;
		expect(at.translationTop).toBe(5);
		expect(at.group.slice(0, 2)).toEqual([117 - ox, 104 - oy]);
		expect(at.group[3]).toBe(169 - 104 + 1);
		expect(at.checkboxes).toEqual(
			[115, 132, 149].map((y) => [128 - ox, y - oy]),
		);
		expect(at.rightCheckbox[1]).toBe(115 - oy);
		// The right column keeps 8.1's 12 pixels from the group's frame, so
		// the group's 14 extra pixels (191 against 8.1's 177, the Geneva 10
		// strike's longest label) move it 14 right of 8.1's 206: its check box
		// and Delete Preferences… at 220 (the owner's ruling of 2026-12-03:
		// Easy Open stays 402 wide in Geneva 10: Platinum's Geneva 9 strike is
		// 8.5's revision, and Easy Open is 8.1's alone).
		expect(at.rightCheckbox[0]).toBe(307 - ox + 14);
		expect(at.button[0]).toBe(307 - ox + 14);
		// Delete Preferences… at 8.1's 89, the version at 8.1's 17, 112.
		expect(at.button[1]).toBe(89);
		expect(at.version).toEqual([17, 112]);
		expect(at.height).toBe(126);
		// The group is wider than 8.1's 177 by what the Geneva 10 strike's
		// longest label is wider than 8.1's Geneva 9, and the panel with it,
		// as the production build draws them in Chromium and Firefox (the
		// group 191 wide, the content 390, the window 402 x 154).
		expect(at.group[2]).toBe(191);
		expect(at.width).toBe(390);
	});

	it("keeps the group's rows inside its frame, as far from its right as its boxes from its left (finding 4)", () => {
		for (const uiSize of [12, 14, 16, 18, 24]) {
			const at = lay(uiSize);
			const [left, , width] = at.group;
			const border = at.vars["--control-frame-width"];
			const [leftInset, rightInset] = at.groupInsets;
			expect(rightInset, `UI size ${uiSize}`).toBe(leftInset);
			for (const rowWidth of at.groupRows) {
				const rowRight =
					left +
					border +
					leftInset -
					at.vars["--window-border-size"] +
					rowWidth;
				expect(rowRight + rightInset, `UI size ${uiSize}`).toBeLessThanOrEqual(
					left + width - border,
				);
			}
			// At 12 the Geneva 10 strike's longest label widens 8.1's 177.
			if (uiSize === 12) expect(width).toBeGreaterThan(177);
		}
	});

	it("never lets a label or control run over another or out of the window at a raised UI size (findings 1 and 6)", () => {
		for (const uiSize of [12, 14, 16, 18, 24]) {
			const at = lay(uiSize);
			const [gl, gt, gw, gh] = at.group;
			const [rl, rt, rw, rh] = at.right;
			// The right column 12 pixels clear of the group's frame (8.1's 193
			// to 205), 11 from the content's right edge (8.1's 365 to 376).
			expect(rl - (gl + gw), `UI size ${uiSize}`).toBeCloseTo(12, 6);
			expect(at.width - (rl + rw), `UI size ${uiSize}`).toBeGreaterThanOrEqual(
				11,
			);
			expect(at.rightLabelRight, `UI size ${uiSize}`).toBeLessThanOrEqual(
				at.width,
			);
			// Delete Preferences… under the right column's check box row.
			expect(at.button[1], `UI size ${uiSize}`).toBeGreaterThanOrEqual(
				at.rightCheckbox[1] + 12,
			);
			expect(rt + rh, `UI size ${uiSize}`).toBeLessThanOrEqual(at.version[1]);
			// Each check box label's line holds its text.
			expect(at.labelLine, `UI size ${uiSize}`).toBeGreaterThanOrEqual(
				at.vars["--chrome-text-small-font-size"],
			);
			// The group's title clear of its first row.
			expect(at.legendBottom, `UI size ${uiSize}`).toBeLessThanOrEqual(
				at.checkboxes[0][1] - 1,
			);
			// The version under the group, inside the content.
			expect(at.version[1], `UI size ${uiSize}`).toBeGreaterThanOrEqual(
				gt + gh + 3,
			);
			expect(
				at.version[1] + at.vars["--chrome-text-small-font-size"],
			).toBeLessThanOrEqual(at.height);
			// The window takes the content: wider as the labels widen.
			if (uiSize > 12) expect(at.width).toBeGreaterThan(lay(12).width);
		}
	});

	it("lets Delete Preferences… widen with its title", () => {
		const b = rule(".classicyEasyOpenRight .classicyButton");
		expect(b.width).toBe("auto");
		expect(px(b["min-width"], varsAt(12))).toBe(159);
	});
});

// Chrome round 5, finding 7: the Help button's rings drawn from the
// compiled sheet's background layers (each `classicy-px-rect`, a one-color
// gradient at a place and size, the first layer on top, the face last),
// pixel for pixel against 8.5's captures, normal and held, outside the
// icon's box (its art is a picture of its own), so removing or recoloring a
// ring fails here.
describe("the Help button's rings, laid from the sheet's layers", () => {
	const theme = getThemeVars(getTheme("default")) as Record<string, string>;
	const vars = varsAt(12);
	const W = 21;
	const H = 20;
	/** A theme color or `color-mix(in srgb, var(--color-black), white N%)` as hex. */
	const color = (value: string): string => {
		const mix =
			/^color-mix\(in srgb, var\(--color-black\), white ([\d.]+)%\)$/.exec(
				value,
			);
		if (mix) {
			expect(theme["--color-black"]).toMatch(/^#0{6}$|^rgb\(0, 0, 0\)$/);
			const v = Math.round((255 * Number(mix[1])) / 100)
				.toString(16)
				.padStart(2, "0");
			return v + v + v;
		}
		const name = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
		expect(name, value).toBeTruthy();
		const raw = theme[name as string];
		const rgb = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(raw);
		if (rgb)
			return rgb
				.slice(1)
				.map((n) => Number(n).toString(16).padStart(2, "0"))
				.join("");
		expect(raw, name).toMatch(/^#[0-9a-f]{6}$/i);
		return raw.slice(1).toLowerCase();
	};
	/** A length, `%` of `reference`. */
	const length = (value: string, reference: number) =>
		px(
			value.replace(/([\d.]+)%/g, (_, n) =>
				String((Number(n) * reference) / 100),
			),
			vars,
		);
	const raster = (background: string) => {
		const layers = selectorsOf(background);
		const face = color(layers[layers.length - 1]);
		const grid = Array.from({ length: H }, () => Array<string>(W).fill(face));
		for (const layer of layers.slice(0, -1).reverse()) {
			const m = /^linear-gradient\((.*), \1\) (.*)\/(.*) no-repeat$/.exec(
				layer,
			);
			if (!m) continue; // the pressed icon's art
			const [x, y] = spaceParts(m[2]);
			const [w, h] = spaceParts(m[3]);
			const pw = length(w, W);
			const ph = length(h, H);
			const px0 = length(x, W - pw);
			const py0 = length(y, H - ph);
			const hexColor = color(m[1]);
			for (let r = py0; r < py0 + ph; r++)
				for (let c = px0; c < px0 + pw; c++) grid[r][c] = hexColor;
		}
		return grid;
	};
	const SCREENSHOTS = path.resolve(PLATINUM_SRC, "../resources/screenshots");
	const read = (file: string) => {
		const png = PNG.sync.read(readFileSync(path.join(SCREENSHOTS, file)));
		return (x: number, y: number) => {
			const i = (y * png.width + x) * 4;
			return [0, 1, 2]
				.map((k) => png.data[i + k].toString(16).padStart(2, "0"))
				.join("");
		};
	};
	// The icon's box: three pixels in (x 150-164, rows 374-387 in 8.5's).
	const inIcon = (c: number, r: number) =>
		c >= 3 && c <= 17 && r >= 3 && r <= 16;
	const compare = (
		grid: string[][],
		at: (x: number, y: number) => string,
		skip = (_c: number, _r: number) => false,
	) => {
		const differ: string[] = [];
		let compared = 0;
		for (let r = 0; r < H; r++)
			for (let c = 0; c < W; c++) {
				if (inIcon(c, r) || skip(c, r)) continue;
				compared++;
				const want = at(147 + c, 371 + r);
				if (grid[r][c] !== want) differ.push(`${c},${r} ${grid[r][c]}≠${want}`);
			}
		return { differ, compared };
	};

	it("draws 8.5's three rings around the face, normal", () => {
		const button = platinum(".classicyBevelButton.classicyHelpButton");
		const { differ, compared } = compare(
			raster(button.background),
			read("mac-os-8.5/date-time/85-date-time.png"),
		);
		expect(compared).toBeGreaterThan(150);
		expect(differ).toEqual([]);
	});

	it("draws 8.5's held rings and face, pressed", () => {
		const pressed = platinum(".classicyBevelButton.classicyHelpButton.pressed");
		const { differ, compared } = compare(
			raster(pressed.background),
			read("mac-os-8.5/date-time/85-help-button-pressed.png"),
			// The capture's pointer, at the button's bottom-right corner.
			(c, r) => c >= 18 && r >= 17,
		);
		expect(compared).toBeGreaterThan(150);
		expect(differ).toEqual([]);
	});
});

// Chrome round 5, finding 3: the rest of round 4's layout rules, each
// pinned so removing it fails here.
describe("round 4's panel rules, pinned (round 5, finding 3)", () => {
	it("lays the Appearance Manager's labels and tab lines on whole pixels that follow the UI size (findings 5 and 6)", () => {
		const label = platinum(
			".classicyAppearanceManagerContent .classicyControlLabel",
		);
		const tab = platinum(
			".classicyAppearanceManagerContent .classicyTabActiveContent",
		);
		for (const uiSize of [12, 13, 14, 16, 18, 20, 24, 36, 72]) {
			const vars = varsAt(uiSize);
			const line = px(label["line-height"], vars);
			const tabLine = px(tab["line-height"], vars);
			// Whole, so Chromium and Firefox lay the same rows.
			expect(Number.isInteger(line), `UI size ${uiSize}`).toBe(true);
			expect(Number.isInteger(tabLine), `UI size ${uiSize}`).toBe(true);
			// At least Charcoal's content area (ascent and descent, 1.25 em),
			// so a label's text never runs past its line (the measured
			// scrollHeight: 15 rows at 12, 20 at 16, 23 at 18, 30 at 24).
			expect(line, `UI size ${uiSize}`).toBeGreaterThanOrEqual(
				Math.ceil(uiSize * 1.25),
			);
			expect(tabLine, `UI size ${uiSize}`).toBe(line + 2);
		}
		// 16 and 18 rows at the UI size 12, as both browsers drew round 4's.
		expect(px(label["line-height"], varsAt(12))).toBe(16);
		expect(px(tab["line-height"], varsAt(12))).toBe(18);
	});

	it("centers a radio button's label on its circle, as 8.5 draws On", () => {
		// 8.5's On button: its circle on rows 360-371, its caps on 361-369.
		expect(rows(197, "000000", 355, 375)).toEqual(
			expect.arrayContaining([365, 366]),
		);
		const capsRows = [];
		for (let y = 355; y < 375; y++)
			if (columns(y, "000000", 214, 232).length) capsRows.push(y);
		expect([capsRows[0], capsRows[capsRows.length - 1]]).toEqual([361, 369]);
		// The circle's middle (365.5) and the caps' (365) a pixel apart at most.
		expect(Math.abs((360 + 371) / 2 - (361 + 369) / 2)).toBeLessThanOrEqual(1);
		// The sheet: the circle and the label each centered on the item's
		// line, the base's drop of the circle under a top-set label undone.
		for (const selector of [
			".classicyRadioInputGroup > div",
			".classicyRadioInputGroup > div > div",
		])
			expect(platinum(selector)["align-items"]).toBe("center");
		expect(platinum(".classicyRadioInputWrapper")["margin-top"]).toBe("0");
	});

	it("lays Date & Time's Menu Bar Clock rows and bottom margin from 8.5's capture", () => {
		const vars = varsAt(12);
		// Clock Options…: its frame's top on row 356 and bottom on 375 (x 418);
		// the content's face ends on row 399 (400 is the frame's).
		expect(hex(418, 356)).toBe("000000");
		expect(hex(418, 375)).toBe("000000");
		expect(hex(418, 376)).toBe("dddddd");
		expect(hex(418, 399)).toBe("dddddd");
		expect(hex(418, 400)).not.toBe("dddddd");
		const content = platinum(".classicyDateAndTimeManagerContent");
		// 25 rows from the button's bottom to the content's, less the two the
		// On / Off line reaches below the button.
		expect(px(content["padding-bottom"], vars)).toBe(400 - 375 - 2);
		// The clock's heading, line and button with no gaps of their own:
		// 15 rows from the heading's caps (341) to Clock Options… (356).
		expect(px(platinum(".classicyDateAndTimeManagerClock").gap, vars)).toBe(0);
		expect(hex(160, 341)).toBe("000000");
		expect(columns(340, "000000", 150, 260)).toEqual([]);
	});

	it("lays Find File's form at 8.1's 142-row window, its content 114 rows", () => {
		const vars = varsAt(12);
		const SHOT = path.resolve(
			PLATINUM_SRC,
			"../resources/screenshots/find-file/80-find-file-window.png",
		);
		const png = PNG.sync.read(readFileSync(SHOT));
		const black = (x: number, y: number) => {
			const i = (y * png.width + x) * 4;
			return png.data[i] + png.data[i + 1] + png.data[i + 2] < 60;
		};
		// 8.1's window frame on rows 107 and 248.
		expect(black(400, 107)).toBe(true);
		expect(black(400, 248)).toBe(true);
		const content = declarations(
			flat(
				compile(
					path.join(CORE_SRC, "SystemFolder/FindFile/FindFile.scss"),
					LOAD,
				).css,
			),
			".classicyFindFile",
		);
		const pad = px(content.padding, vars);
		const form = platinum(".classicyFindFile > .classicyFindFileForm");
		const formPad = spaceParts(form.padding).map((v) => px(v, vars));
		const [formTop, formBottom] = [formPad[0], formPad[2] ?? formPad[0]];
		expect(
			px(platinum(".classicyFindFile .classicyFindFileForm").gap, vars),
		).toBe(0);
		const popUp = px(
			platinum(".classicyPopUpMenu.classicyPopUpMenuSizeMedium").height,
			vars,
		);
		const group = platinum(
			".classicyFindFile .classicyFindFileForm > .classicyControlGroupFieldset",
		);
		const groupMarginTop = px(spaceParts(group.margin)[0], vars);
		const groupPad = spaceParts(group.padding).map((v) => px(v, vars));
		const groupHeight =
			2 * vars["--control-frame-width"] +
			groupPad[0] +
			popUp +
			(groupPad[2] ?? groupPad[0]);
		const buttons = platinum(".classicyFindFile .classicyFindFileButtons");
		expect(
			platinum(".classicyFindFile .classicyFindFileButtons .classicyButton")
				.margin,
		).toBe("0");
		const height =
			pad +
			formTop +
			popUp +
			groupMarginTop +
			groupHeight +
			px(buttons["margin-top"], vars) +
			vars["--control-height"] +
			formBottom +
			pad;
		// 8.1: the window 142 rows, its title bar and frame 28. With a search
		// source Find File adds Classicy's tab strip and panel, 472 x 172 (the
		// owner's ruling of 2026-12-03: it stays that size).
		expect(groupHeight).toBe(35);
		expect(height).toBe(248 - 107 + 1 - 28);
		// The raised panel: white along the top and left, the shadow gray
		// along the bottom and right.
		const panel = platinum(".classicyFindFile")["box-shadow"];
		expect(panel).toContain("var(--color-white)");
		expect(panel).toContain("var(--color-system-04)");
	});
});

// Chrome round 6, finding 2: at a raised UI size (the Fonts tab) nothing in
// the panels runs over anything else: Date & Time's group titles clear their
// first lines, list rows and menu rows hold their text's line, and the date
// and time fields draw their digits at the UI size. Each holds 8.5's size at
// the UI size 12.
describe("the panels at a raised UI size (round 6, finding 2)", () => {
	const SIZES = [12, 14, 16, 18, 24];
	const MENU_LISTS =
		":is(.classicyMenu, .classicySubMenu, .classicyContextMenu, .classicyContextSubMenu) .classicyMenuItem";

	it("starts Date & Time's boxes' first lines under their titles", () => {
		const legend = platinum(".classicyControlGroupLegend");
		expect(legend["line-height"]).toBe("var(--ui-font-size)");
		// The fallback for a browser without `round()` (Chrome 120-124), then
		// the rounded line (chrome-round7 finding 2: the fallback gave 7.3 at
		// 12): each holds, so either browser lays them.
		const padTops = declarationValues(
			platinumCss,
			`${SCOPE} .classicyDateAndTimeManagerContent > .classicyControlGroupFieldset`,
			"padding-top",
		);
		expect(padTops).toHaveLength(2);
		expect(padTops[0]).not.toContain("round(");
		expect(padTops[1]).toContain("round(");
		for (const [which, value] of [
			["fallback", padTops[0]],
			["rounded", padTops[1]],
		] as const)
			for (const uiSize of SIZES) {
				const vars = varsAt(uiSize);
				const padTop = px(value, vars);
				// The title's line, one UI size, centered on the frame's middle
				// row (`top: -border`, `translateY(-50%)` inside the 2-px frame).
				const legendBottom =
					vars["--control-frame-width"] -
					vars["--window-border-size"] +
					uiSize / 2;
				const firstLine = vars["--control-frame-width"] + padTop;
				expect(
					firstLine - legendBottom,
					`${which} at UI size ${uiSize}`,
				).toBeGreaterThanOrEqual(vars["--window-border-size"]);
				// 8.5's seven rows at the UI size 12.
				if (uiSize === 12) expect(padTop, which).toBe(7);
			}
	});

	it("gives Date & Time's server line a box that holds its ink (chrome-round7 finding 1)", () => {
		// The line clips (its name is cut short with an ellipsis), so its
		// line box must hold the glyphs: measured in Chromium and Firefox at
		// the UI sizes 12-24, the ink of "Time server: (" … ")" runs up to
		// 1.083 of the small size (13 rows at 12 px, 21 at 20 px), so the
		// line is at least 1.1 of it, whole, and 12 at 12, where `normal`
		// laid it.
		// The base sheet clips the inline axis alone, so no package cuts the
		// glyphs' tops; Platinum's line box holds them too.
		const server = declarations(baseCss, ".classicyDateAndTimeManagerServer");
		expect(server).not.toHaveProperty("overflow");
		expect(server["overflow-x"]).toBe("clip");
		expect(server["overflow-y"]).toBe("visible");
		expect(server["text-overflow"]).toBe("ellipsis");
		const lines = declarationValues(
			platinumCss,
			`${SCOPE} .classicyDateAndTimeManagerServer`,
			"line-height",
		);
		expect(lines).toEqual(["1.2", "round(1.2em, var(--window-border-size))"]);
		for (const uiSize of [12, 14, 16, 18, 20, 24, 36, 72]) {
			const vars = varsAt(uiSize);
			const small = vars["--ui-font-size-small"];
			const fallback = Number(lines[0]) * small;
			const rounded = px(
				lines[1].replace(/(\d+(?:\.\d+)?)em/, (_, n) =>
					String(Number(n) * small),
				),
				vars,
			);
			expect(Number.isInteger(rounded), `whole at ${uiSize}`).toBe(true);
			for (const line of [fallback, rounded])
				expect(line, `UI size ${uiSize}`).toBeGreaterThanOrEqual(
					Math.ceil(small * 1.1),
				);
			if (uiSize === 12) expect([fallback, rounded]).toEqual([12, 12]);
		}
	});

	it("gives list rows and menu rows their text's line", () => {
		const list = platinum(".classicyListBox")["--classicy-listbox-row-height"];
		const row = platinum(MENU_LISTS);
		const imageRow = platinum(`${MENU_LISTS}.classicyMenuItemHasImage`);
		for (const uiSize of SIZES) {
			const vars = varsAt(uiSize);
			const line = vars["--ui-font-line-height"];
			for (const [name, value] of [
				["list row", list],
				["menu row", row.height],
				["menu row's line", row["line-height"]],
				["image row", imageRow.height],
				["image row's line", imageRow["line-height"]],
			] as const)
				expect(px(value, vars), `${name} at ${uiSize}`).toBeGreaterThanOrEqual(
					line,
				);
		}
		// 8.1's 18-row list rows, 8.5's 16- and 18-row menu rows at 12.
		const at12 = varsAt(12);
		expect(px(list, at12)).toBe(18);
		expect(px(row.height, at12)).toBe(16);
		expect(px(imageRow.height, at12)).toBe(18);
	});

	it("draws the date and time fields' digits at the UI size", () => {
		expect(platinum(".classicyDatePicker input")["font-size"]).toBe(
			"var(--ui-font-size)",
		);
		expect(platinum(".classicyTimePicker input")["font-size"]).toBe(
			"var(--ui-font-size)",
		);
	});
});
