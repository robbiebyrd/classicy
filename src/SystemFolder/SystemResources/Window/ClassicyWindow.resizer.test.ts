import path from "node:path";
import * as sass from "sass";
import { describe, expect, it } from "vitest";
import { cssDeclarations, parseCssRules } from "@/__tests__/compiledCss";
import {
	getTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import platinumJson from "../../../../packages/appearance/platinum/src/platinum.json";

/**
 * Everything on the window's bottom line — the horizontal scroll bar, the grow
 * box at one end, the placard at the other — has to agree on where that line
 * is. Derived from --window-padding-size rather than from the variables the
 * scroll bars actually use, they drifted: a 17.5x17 grip against a 16x16
 * gutter, sitting ~2px low and ~2px right of the corner it was meant to fill.
 *
 * The grow box is also open on its bottom and right. It reaches past the
 * contents box's border and out over the frame ring, so neither draws a line
 * boxing it in — in Platinum the scroll bar's black frame stops where the grip
 * begins instead of wrapping under it.
 *
 * jsdom does no layout, so this asserts those invariants on the compiled
 * stylesheet instead: resolve the declarations against the default theme's
 * measurements and check the numbers a browser would compute.
 */

// vitest's root is the repo root (vitest.config.ts sets none), and jsdom leaves
// import.meta.url as a non-file URL, so resolve from the project root.
const css = sass.compile(
	path.resolve(
		process.cwd(),
		"src/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	),
	{ style: "expanded" },
).css;

const rule = (selector: string): Record<string, string> => {
	// Declaration blocks in `expanded` output are one property per line. Match
	// the selector at the start of a line so `.classicyWindow {` can't be found
	// inside `.classicyWindowUtility {`.
	const match = css.match(
		new RegExp(
			`^${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{\\n([^}]*)\\n\\}`,
			"m",
		),
	);
	if (!match) throw new Error(`rule not found: ${selector}`);
	const declarations: Record<string, string> = {};
	for (const line of match[1].split("\n")) {
		const colon = line.indexOf(":");
		if (colon === -1) continue;
		declarations[line.slice(0, colon).trim()] = line
			.slice(colon + 1)
			.trim()
			.replace(/;$/, "");
	}
	return declarations;
};

const resizer = rule(".classicyWindow .classicyWindowResizer");
const window_ = rule(".classicyWindow");

// The default theme's window measurements, and every variable getThemeVars
// emits onto the desktop root (the inputs and the derivations the stylesheet
// reads, such as --window-frame-inset).
const defaultTheme = platinumJson.presets.find(
	(theme) => theme.id === "default",
);
if (!defaultTheme) throw new Error("platinum.json has no `default` preset");
const measurements = defaultTheme.measurements.window;
const vars = getThemeVars(getTheme("default")) as Record<string, string>;

/** Resolve var()/calc() the way a browser would, down to a number of pixels. */
const px = (value: string): number => {
	let expression = value.trim();
	for (let i = 0; i < 10 && expression.includes("var("); i++) {
		expression = expression.replace(
			/var\(\s*(--[\w-]+)\s*\)/g,
			(_, name: string) => {
				const resolved = vars[name];
				if (resolved === undefined) throw new Error(`undefined var: ${name}`);
				return `(${resolved})`;
			},
		);
	}
	expression = expression.replace(/calc\(/g, "(").replace(/px/g, "");
	if (!/^[\d\s.+\-*/()]+$/.test(expression)) {
		throw new Error(`not a resolvable length: ${value} -> ${expression}`);
	}
	return evaluate(expression);
};

/** Minimal +-*_/ and parentheses evaluator, so no eval/Function is needed. */
const evaluate = (input: string): number => {
	const tokens = input.match(/\d+\.?\d*|[+\-*/()]/g) ?? [];
	let at = 0;
	const expr = (): number => {
		let value = term();
		while (tokens[at] === "+" || tokens[at] === "-") {
			value = tokens[at++] === "+" ? value + term() : value - term();
		}
		return value;
	};
	const term = (): number => {
		let value = factor();
		while (tokens[at] === "*" || tokens[at] === "/") {
			value = tokens[at++] === "*" ? value * factor() : value / factor();
		}
		return value;
	};
	const factor = (): number => {
		if (tokens[at] === "(") {
			at++;
			const value = expr();
			at++; // ")"
			return value;
		}
		if (tokens[at] === "-") {
			at++;
			return -factor();
		}
		return Number(tokens[at++]);
	};
	return expr();
};

describe("window resizer / scroll bar alignment", () => {
	const gutter = measurements.scrollbarSize;
	// How far the contents box's *inner* edge sits from the window's padding
	// box: the gray frame ring, plus the contents box's own border.
	const innerCornerInset =
		px(window_.padding) + px(`var(--window-border-size)`);

	const grip = rule(".classicyWindow .classicyWindowResizer::before");
	const border = px("var(--window-border-size)");

	it("anchors its top-left corner on the gutter corner", () => {
		// This is the alignment that matters: wherever the box ends up reaching to
		// on the outside, the corner it shares with the two scroll bars has to sit
		// exactly one gutter in from the contents box's inner edge.
		expect(px(resizer.right) + px(resizer.width)).toBe(
			innerCornerInset + gutter,
		);
		expect(px(resizer.bottom) + px(resizer.height)).toBe(
			innerCornerInset + gutter,
		);
		expect(resizer["box-sizing"]).toBe("border-box");
	});

	it("reaches past the contents frame to the window's bevel", () => {
		// The grip is not enclosed on its bottom and right: it covers the contents
		// box's border and the frame ring so neither draws a line along those two
		// sides, stopping one border short of the window's own inset bevel.
		expect(px(resizer.right)).toBeLessThan(innerCornerInset);
		expect(px(resizer.right)).toBe(border);
		expect(px(resizer.bottom)).toBe(border);
	});

	it("draws no edge of its own on the sides that open into the frame", () => {
		// Any border or outer shadow here would box the grip in on the bottom and
		// right, which is exactly what it exists to prevent.
		expect(resizer.border).toBe("none");
		expect(resizer["box-shadow"]).toBe("none");
		expect(resizer.margin).toBeUndefined();
	});

	it("puts its two drawn edges on the scroll bars' own lines", () => {
		// Both scroll bars are always drawn now (contents overflow: scroll), so the
		// grip is exactly one gutter square flush to the resizer's top-left — its
		// top and left edges land on the same pixels as the scroll bars' own
		// borders. The right gutter renders one border wider than the bottom one,
		// so the left edge is nudged out by that border while the top is flush.
		// (Verified against the live layout: both edges land dead on the tracks.)
		expect(px(grip.width)).toBe(gutter);
		expect(px(grip.height)).toBe(gutter);
		expect(px(grip.top)).toBe(0);
		expect(px(grip.left)).toBe(-border);
		expect(grip["box-sizing"]).toBe("border-box");
	});

	it("continues the scroll bar track's line rather than restating a shade", () => {
		// ::-webkit-scrollbar-track and ::-webkit-scrollbar-corner both draw this
		// line in --color-black; anything else changes shade at the junction.
		expect(grip["border-top"]).toContain("var(--color-black)");
		expect(grip["border-left"]).toContain("var(--color-black)");
		// ...and only those two: a bottom or right edge would re-enclose the grip.
		expect(grip["border-bottom"]).toBeUndefined();
		expect(grip["border-right"]).toBeUndefined();
	});

	it("draws no highlight bevel that would seam against the scroll bars", () => {
		// A white inset highlight here reads as a 1px white seam between the grow
		// box's gray and the scroll bars' black borders; the grip's gray must meet
		// those borders directly. The dimmed variant's flat edges are each
		// package's (Platinum's sheet: windowChrome.css.test.ts).
		expect(grip["box-shadow"]).toBeUndefined();
		expect(() =>
			rule(".classicyWindow .classicyWindowResizerDimmed::before"),
		).toThrow();
	});

	it("pins the placard bar to the same line at the other end", () => {
		// The placard shares the scroll bar gutter with the resizer, and had the
		// same drift: derived from --window-padding-size it sat 1.2px high and
		// 1.2px right of the gutter, with a margin-bottom papering over it.
		const placardBar = rule(".classicyWindowPlacardBar");
		expect(px(placardBar.height)).toBe(gutter);
		expect(px(placardBar.left)).toBe(innerCornerInset);
		expect(px(placardBar.bottom)).toBe(innerCornerInset);
		expect(placardBar["margin-bottom"]).toBeUndefined();
	});

	it("shrinks a placard control to the gutter it sits in", () => {
		// .classicyPlacard is an 18px --control-row-height control standalone;
		// both it and its inline-block holder have to take the bar's height, or
		// it stands proud of the line.
		for (const selector of [
			".classicyWindowPlacardBar .classicyPlacardHolder",
			".classicyWindowPlacardBar .classicyPlacard",
		]) {
			expect(rule(selector).height).toBe("100%");
		}
		expect(
			rule(".classicyWindowPlacardBar .classicyPlacard")["min-height"],
		).toBe("0");
		// The holder must not stay inline-block: an inline-flex control inside it
		// would sit on a line box and drop a further pixel onto the baseline.
		expect(
			rule(".classicyWindowPlacardBar .classicyPlacardHolder").display,
		).toBe("flex");
	});

	it("tracks a windoid's narrower gutter without a size override", () => {
		// .classicyWindowUtility narrows --window-scrollbar-size; because the
		// resizer is sized from that variable, it must follow automatically.
		expect(css).not.toMatch(
			/\.classicyWindowUtility \.classicyWindowResizer \{[^}]*(width|height)/,
		);
		const utility = rule(
			".classicyWindowUtility:where(:not(.classicyWindowFullScrollBars))",
		);
		expect(utility["--window-scrollbar-size"]).toBeDefined();
		expect(px(utility["--window-scrollbar-size"])).toBeLessThan(gutter);
	});

	it("leaves a utility window that keeps normal bars out of the narrowing", () => {
		// classicyWindowFullScrollBars: a windoid whose app asked for normal
		// bars (`scrollBarSize="normal"`), under a package with small ones.
		const narrowing = parseCssRules(css)
			.filter((r) => /(^|\n)--window-scrollbar-size:/.test(r.body))
			.flatMap((r) => r.selectors)
			.filter((selector) => selector.includes(".classicyWindowUtility"));
		expect(narrowing).toEqual([
			".classicyWindowUtility:where(:not(.classicyWindowFullScrollBars))",
		]);
	});

	// Part E 2.2 (ruling E6): the grow box asks for the package's resize cursor
	// in CSS, instead of ClassicyWindow setting the page's cursor on hover.
	// Outside a desktop the variable is undefined, so it falls back (as the
	// split view's dividers do) to an image that never loads, then a keyword.
	it("asks for the package's horizontal resize cursor", () => {
		expect(resizer.cursor).toBe(
			'var(--classicy-cursor-resize-lr, url("data:,")) var(--classicy-cursor-resize-lr-hotspot, 8 8), nwse-resize',
		);
	});

	// Part F moves the grow box to the package's corner (data-classicy-grow-box
	// on the desktop root). The registered art is a symmetric left-right arrow,
	// so it serves every corner; only the keyword fallback must turn to the
	// other diagonal where the grip sits bottom-left or top-right.
	it.each([
		["bottom-left", "nesw-resize"],
		["top-right", "nesw-resize"],
	])("falls back to the %s corner's own diagonal (%s)", (corner, keyword) => {
		const rules = parseCssRules(css);
		const selector = `:where([data-classicy-grow-box=${corner}]) .classicyWindow .classicyWindowResizer`;
		expect(cssDeclarations(rules, selector)).toEqual({
			cursor: `var(--classicy-cursor-resize-lr, url("data:,")) var(--classicy-cursor-resize-lr-hotspot, 8 8), ${keyword}`,
		});
		// Same specificity as the base rule, and after it, so it wins there; and
		// before the resizing rule, so a resize still shows the grabbing hand.
		const at = (s: string) => rules.findIndex((r) => r.selectors.includes(s));
		expect(at(selector)).toBeGreaterThan(
			at(".classicyWindow .classicyWindowResizer"),
		);
		expect(at(selector)).toBeLessThan(
			at(".classicyWindowResizing .classicyWindowResizer"),
		);
	});

	// An active resize keeps the grabbing hand over the grow box.
	it("keeps the grabbing cursor while resizing", () => {
		// (The declaration carries a trailing comment, hence the prefix match.)
		expect(
			rule(".classicyWindowResizing .classicyWindowResizer").cursor,
		).toMatch(/^grabbing\b/);
		expect(
			css.indexOf(".classicyWindowResizing .classicyWindowResizer {"),
		).toBeGreaterThan(css.indexOf(".classicyWindow .classicyWindowResizer {"));
	});
});
