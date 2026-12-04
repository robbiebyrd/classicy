import { readFileSync } from "node:fs";
import path from "node:path";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";

// Mac OS 8.5's movable alert box title bar (task A1; the Finder's Empty
// Trash alert, `resources/screenshots/mac-os-8.5/
// platinum-85-finder-empty-trash-alert-640x480.png`: the frame's row at 66,
// the bar on rows 67-86, the content's line at 87), against Platinum's
// compiled sheet and its knobs: 20 rows, the stripes on rows 3-14 of the
// bar, from 4 columns in to 4 short of its right edge, crisp.

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const css = compile(path.join(PLATINUM_SRC, "styles/platinum.scss"), {
	loadPaths: [CORE_SRC, PLATINUM_SRC],
	importers: [new NodePackageImporter()],
	style: "expanded",
}).css.replace(/\s+/g, " ");
const knobs = JSON.parse(
	readFileSync(path.join(PLATINUM_SRC, "platinum.json"), "utf8"),
).defaults.measurements;
const SCOPE = ".classicyDesktop[data-classicy-appearance=platinum]";
const BAR = `${SCOPE} .classicyWindow.classicyAlertMovableWindow > .classicyWindowTitleBar`;

const declarations = (selector: string): Record<string, string> => {
	const out: Record<string, string> = {};
	let found = false;
	for (const [, list, body] of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
		if (!list.split(/,(?![^(]*\))/).some((s) => s.trim() === selector))
			continue;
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

const VARS: Record<string, number> = {
	"--window-border-size": knobs.window.borderSize,
	"--window-title-bar-height": knobs.window.titleBarHeight,
	"--window-control-size": knobs.window.controlSize,
};

/** A sum or difference of variables (a `calc()`, or one `var()`), in px. */
const px = (value: string): number => {
	const text = value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
		expect(VARS[name], name).toBeTypeOf("number");
		return ` ${VARS[name]} `;
	});
	expect(text, "no multiplier").not.toMatch(/[*/]/);
	const tokens = text.replace(/calc|[()]/g, " ").match(/\d+|[-+]/g) ?? [];
	let total = 0;
	let sign = 1;
	for (const t of tokens) {
		if (t === "+") sign = 1;
		else if (t === "-") sign = -1;
		else {
			total += sign * Number(t);
			sign = 1;
		}
	}
	return total;
};

/** A shorthand's values, split at its top-level spaces. */
const values = (value: string): string[] => {
	const out: string[] = [];
	let depth = 0;
	let current = "";
	for (const c of value) {
		if (c === "(") depth++;
		if (c === ")") depth--;
		if (c === " " && depth === 0) {
			if (current) out.push(current);
			current = "";
		} else current += c;
	}
	if (current) out.push(current);
	return out;
};

/** A `padding` shorthand's four sides, in px. */
const sides = (value: string): [number, number, number, number] => {
	const [t, r = t, b = t, l = r] = values(value).map(px);
	return [t, r, b, l];
};

// `classicy-tint("--color-error", pct)`: #FF0000 that far toward white.
const tint = (pct: number) =>
	`color-mix(in srgb, var(--color-error), white ${pct}%)`;

describe("Platinum's movable alert title bar is Mac OS 8.5's (A1)", () => {
	it("is 20 rows deep, so with the line under it the content starts 21 below the window's top", () => {
		const bar = declarations(BAR);
		expect(bar["box-sizing"]).toBe("content-box");
		const [top, , bottom] = sides(bar.padding);
		expect(top + px(bar.height) + bottom).toBe(20);
	});

	it("starts its stripes three rows down and four columns in, ending four columns short, twelve rows deep", () => {
		const bar = declarations(BAR);
		const [top, right, , left] = sides(bar.padding);
		expect([top, left, right]).toEqual([3, 4, 4]);
		const band = declarations(
			`${BAR} .classicyWindowTitle .classicyWindowTitleCenter`,
		);
		expect(px(band.height)).toBe(12);
		expect(band.margin).toBe("0");
	});

	it("draws the stripes as crisp one-row gradients, never a scaled image", () => {
		const band = declarations(
			`${BAR} .classicyWindowTitle .classicyWindowTitleCenter`,
		)["background-image"];
		expect(band).not.toContain("--classicy-art-window-stripes");
		// Two-row tiles repeated down the band: a repeating gradient with a
		// color-mix() stop draws solid in Firefox.
		expect(band).not.toContain("repeating-linear-gradient");
		expect(band.match(/linear-gradient\(/g)).toHaveLength(2);
		const tile = declarations(
			`${BAR} .classicyWindowTitle .classicyWindowTitleCenter`,
		);
		expect(tile["background-repeat"]).toBe("repeat-y");
		const [across, down] = values(tile["background-size"]);
		expect(across).toBe("calc(100% - var(--window-border-size))");
		expect(px(down)).toBe(2); // #FF6666 rows (#FF0000 40% toward white), then white ones a column
		// left of them.
		expect(band).toContain(tint(40));
		expect(band).toContain("var(--color-white)");
	});

	it("draws the face #FFCCCC in a white and #FF9999 bevel", () => {
		const bar = declarations(BAR).background;
		expect(bar).toContain(tint(80));
		expect(bar).toContain(tint(60));
		expect(bar.match(/linear-gradient\(/g)).toHaveLength(4);
	});
});

/** A comma-separated list's top-level entries. */
const layers = (value: string): string[] => {
	const out: string[] = [];
	let depth = 0;
	let current = "";
	for (const c of value) {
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

describe("Platinum's movable alert title bar, pixel for pixel (review round 5, finding 8)", () => {
	const BAND = `${BAR} .classicyWindowTitle .classicyWindowTitleCenter`;

	it("draws each pair's #FF6666 row a column right of its white row", () => {
		const band = declarations(BAND);
		const [dark, white] = layers(band["background-image"]);
		expect(dark).toContain(tint(40));
		expect(white).toContain("var(--color-white)");
		const [darkAt, whiteAt] = layers(band["background-position"]).map((at) =>
			values(at).map(px),
		);
		expect(darkAt).toEqual([1, 0]);
		expect(whiteAt).toEqual([0, 0]);
	});

	it("draws white along the bevel's top and left and #FF9999 along its bottom and right, over the #FFCCCC face", () => {
		const bar = layers(declarations(BAR).background);
		expect(bar).toHaveLength(5);
		/** A layer's color, `x y`, and `width height`, in px or `100%`. */
		const layer = (value: string) => {
			const match = value.match(
				/^linear-gradient\((.+), \1\) (\S+) (\S+)\/(.+) no-repeat$/,
			);
			expect(match, value).not.toBeNull();
			const [, color, x, y, size] = match as RegExpMatchArray;
			const length = (v: string) =>
				v.includes("%") ? v.replace(/\s/g, "") : px(v);
			const [w, h] = values(size);
			return { color, at: [x, y].map(length), size: [w, h].map(length) };
		};
		const white = "var(--color-white)";
		// Top: from the corner across, one row, its last column the face's.
		expect(layer(bar[0])).toEqual({
			color: white,
			at: [0, 0],
			size: ["calc(100%-var(--window-border-size))", 1],
		});
		// Left: one column down from the corner, its last row the face's.
		expect(layer(bar[1])).toEqual({
			color: white,
			at: [0, 0],
			size: [1, "calc(100%-var(--window-border-size))"],
		});
		// Bottom: the last row, from a column in.
		expect(layer(bar[2])).toEqual({
			color: tint(60),
			at: [1, "100%"],
			size: ["calc(100%-var(--window-border-size))", 1],
		});
		// Right: the last column, from a row down.
		expect(layer(bar[3])).toEqual({
			color: tint(60),
			at: ["100%", 1],
			size: [1, "calc(100%-var(--window-border-size))"],
		});
		expect(bar[4]).toBe(tint(80));
	});
});

describe("Platinum's movable alert title bar keeps none of the dialog box's gray bevel (final review, finding 1)", () => {
	// An alert window is also a modal one (`classicyWindowModal`), whose bar
	// draws a white and #999999 inset shadow over its background and its
	// two far corners in the gray face (`_Window.scss`). Figures 3-4, 3-6
	// and 3-8 draw the alert bar's bottom row and right column #FF9999 and
	// its far corners #FFCCCC, so the alert's rule replaces both.
	const MODAL_BAR = `${SCOPE} .classicyWindowModal > .classicyWindowTitleBar`;

	it("is a case the dialog box's rule reaches, so the alert's must replace it", () => {
		expect(declarations(MODAL_BAR)["box-shadow"]).toContain("inset");
		for (const pseudo of ["::before", "::after"])
			expect(
				declarations(`${MODAL_BAR}${pseudo}`)["background-color"],
			).toBeDefined();
	});

	it("draws no inset shadow over its #FF9999 bevel", () => {
		expect(declarations(BAR)["box-shadow"]).toBe("none");
	});

	it("draws its two far corners in the #FFCCCC face", () => {
		for (const pseudo of ["::before", "::after"])
			expect(declarations(`${BAR}${pseudo}`)["background-color"]).toBe(
				tint(80),
			);
	});
});
