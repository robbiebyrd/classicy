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
		expect(content.width).toBe("var(--control-panel-date-time-width)");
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

	it("lays Mac OS Easy Open at 8.1's 388 x 154", () => {
		const { xs, ys } = frame(
			"easy-open/81-easy-open-control-panel.png",
			100,
			300,
		);
		expect(xs).toEqual(expect.arrayContaining([95, 482]));
		expect(ys).toEqual(expect.arrayContaining([39, 192]));
		const panel = platinum(".classicyEasyOpen");
		expect(px(panel["min-width"], vars)).toBe(482 - 95 + 1 - 2 * CONTENT_INSET);
		expect(px(panel["min-height"], vars)).toBe(192 - 39 + 1 - 28);
		// The items at 8.1's rectangles.
		const group = platinum(".classicyEasyOpen .classicyEasyOpenChoices");
		expect(
			[group.left, group.top, group.width, group.height].map((v) =>
				px(v, vars),
			),
		).toEqual([16, 43, 177, 66]);
		const button = platinum(
			".classicyEasyOpen .classicyEasyOpenRight .classicyButton",
		);
		expect(px(button.width, vars)).toBe(159);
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
		expect(px(content.width, vars)).toBe(634 - 163 + 1 - 2 * CONTENT_INSET);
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
		expect(px(platinum(".classicyControlStripManager").width, vars)).toBe(
			472 - 166 + 1 - 2 * CONTENT_INSET,
		);
	});
});
