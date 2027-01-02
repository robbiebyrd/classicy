import { readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import platinum from "../platinum.json";

// The zoom box of a window that zooms one way: one line across the box for a
// vertical zoom, one line down it for a horizontal one, where the full zoom
// box has two lines that meet. The references are Figure 2 of the Mac OS 8
// Human Interface Guidelines' 1996 draft ("Horizontal and vertical zoom
// boxes", resources/screenshots/higos8/) for a document window's box and
// Mac OS 8.1's About Help window (mac-os-8.1/), whose zoom box is a vertical
// one, for a utility window's.

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const SHOTS = path.resolve(import.meta.dirname, "../../resources/screenshots");

const flat = compile(path.join(PLATINUM_SRC, "styles", "platinum.scss"), {
	loadPaths: [CORE_SRC, PLATINUM_SRC],
	importers: [new NodePackageImporter()],
})
	.css.replace(/,\s*\n\s*/g, ", ")
	.replace(/\n\s+/g, "\n");
const P = ".classicyDesktop[data-classicy-appearance=platinum]";

/** The declarations of the sheet's one rule whose selector is `selector`. */
const rule = (selector: string): Record<string, string> => {
	const head = `\n${P} ${selector} {\n`;
	const at = flat.indexOf(head);
	if (at < 0) throw new Error(`no rule for ${selector}`);
	if (flat.indexOf(head, at + 1) >= 0)
		throw new Error(`two rules for ${selector}`);
	const body = flat.slice(at + head.length, flat.indexOf("}", at));
	const props: Record<string, string> = {};
	for (const line of body.split(";\n")) {
		const colon = line.indexOf(":");
		if (colon > 0)
			props[line.slice(0, colon).trim()] = line
				.slice(colon + 1)
				.trim()
				.replace(/;$/, "");
	}
	return props;
};

/** `value` split at `separator` outside parentheses. */
const split = (value: string, separator: string): string[] => {
	const out: string[] = [];
	let depth = 0;
	let start = 0;
	for (let i = 0; i < value.length; i++) {
		if (value[i] === "(") depth++;
		else if (value[i] === ")") depth--;
		else if (value[i] === separator && depth === 0) {
			out.push(value.slice(start, i).trim());
			start = i + 1;
		}
	}
	out.push(value.slice(start).trim());
	return out.filter((part) => part !== "");
};

/** The selectors in `css` that reach a zoom box and draw on it. */
const zoomGlyphRules = (css: string): string[] =>
	[...css.matchAll(/\n([^\n{}]+) \{\n([^{}]*)\}/g)]
		.filter(([, , body]) => /^background(-image)?:/m.test(body))
		.flatMap(([, list]) => split(list, ","))
		.filter((selector) =>
			/classicyWindowZoomBox|data-classicy-zoom-mode|data-classicy-control=["']?zoom/.test(
				selector,
			),
		);
/** Those of a utility window whose bar runs down its side. */
const sideBarZoomGlyphs = (css: string): string[] =>
	zoomGlyphRules(css).filter((selector) =>
		selector.includes(".classicyWindowUtilitySide"),
	);

interface Layer {
	image: string;
	x: string;
	y: string;
	w: string;
	h: string;
}
const INK = "var(--package-color-gray-ramp-step2, var(--color-system-07))";
const LINE = `linear-gradient(${INK}, ${INK})`;
/** A box's glyph layers: its background's layers but the last, its face. */
const glyphOf = (background: string): Layer[] =>
	split(background, ",")
		.slice(0, -1)
		.map((layer) => {
			const [place, size] = split(layer, "/");
			const [image, x, y] = split(place, " ");
			const [w, h, repeat] = split(size, " ");
			expect(repeat).toBe("no-repeat");
			return { image, x, y, w, h };
		});

const DOCUMENT = ".classicyWindow .classicyWindowTitleBar";
const UTILITY =
	".classicyWindow.classicyWindowUtility > .classicyWindowTitleBar";
const TITLED =
	".classicyWindow.classicyWindowUtility.classicyWindowUtilityTitled > .classicyWindowTitleBar";
const oneWay = (bar: string, mode: "vertical" | "horizontal") =>
	`${bar} [data-classicy-zoom-mode=${mode}] > .classicyWindowZoomBox`;

const INSET = "var(--window-control-box-glyph-inset)";
const UTILITY_INSET = "var(--window-utility-control-box-glyph-inset)";
const across = (inset: string): Layer => ({
	image: LINE,
	x: "0",
	y: `calc(100% - ${inset})`,
	w: "100%",
	h: "var(--window-border-size)",
});
const down = (inset: string): Layer => ({
	image: LINE,
	x: `calc(100% - ${inset})`,
	y: "0",
	w: "var(--window-border-size)",
	h: "100%",
});

// Platinum's metrics, and the two insets as `getThemeVars` derives them
// (ClassicyThemeDerivations.ts).
const { window: W } = platinum.defaults.measurements;
const B = W.borderSize;
const LENGTHS: Record<string, number> = {
	"var(--window-border-size)": B,
	[INSET]: W.controlSize / 2 - B,
	[UTILITY_INSET]: Math.max(0, W.utilityTitleBarHeight - B * 4) / 2,
};
const length = (value: string): number => {
	if (!(value in LENGTHS)) throw new Error(`unknown length ${value}`);
	return LENGTHS[value];
};
/**
 * How many pixels of a box `box` across lie before and after a line `line`
 * thick at `position`, of the form `calc(100% - <inset>)`: a percentage of a
 * background position is taken of the box less the image.
 */
const around = (position: string, line: string, box: number) => {
	const inset = /^calc\(100% - (var\(--[\w-]+\))\)$/.exec(position);
	if (!inset) throw new Error(`not from the far edge: ${position}`);
	const before = box - length(line) - length(inset[1]);
	return { before, after: box - before - length(line) };
};

/**
 * The lines of ink inside the control box whose frame (`size` square) starts
 * at `x, y` of a reference: the interior rows and columns drawn whole.
 */
const linesIn = (file: string, x: number, y: number, size: number) => {
	const png = PNG.sync.read(readFileSync(path.join(SHOTS, file)));
	const at = (px: number, py: number) =>
		png.data
			.subarray((py * png.width + px) * 4, (py * png.width + px) * 4 + 3)
			.toString("hex");
	const ink = at(x, y);
	const inside = Array.from({ length: size - 2 }, (_, i) => i);
	return {
		rows: inside.filter((r) =>
			inside.every((c) => at(x + 1 + c, y + 1 + r) === ink),
		),
		columns: inside.filter((c) =>
			inside.every((r) => at(x + 1 + c, y + 1 + r) === ink),
		),
	};
};
const FIGURE = "higos8/draft-1996-figure-2-zoom-boxes.png";

describe("the zoom box of a window that zooms one way", () => {
	it("draws a vertical zoom as one line across the box", () => {
		const box = rule(oneWay(DOCUMENT, "vertical"));
		expect(glyphOf(box.background)).toEqual([across(INSET)]);
	});

	it("draws a horizontal zoom as one line down the box", () => {
		const box = rule(oneWay(DOCUMENT, "horizontal"));
		expect(glyphOf(box.background)).toEqual([down(INSET)]);
	});

	it("puts the line 3 pixels in, with 5 after it, in a document window's box", () => {
		// The #222222 frame is the control size less the box's own line; the
		// interior is inside the frame.
		const interior = W.controlSize - B - 2 * B;
		expect(interior).toBe(9);
		expect(length(INSET)).toBe(5);
		const [row] = glyphOf(rule(oneWay(DOCUMENT, "vertical")).background);
		const [column] = glyphOf(rule(oneWay(DOCUMENT, "horizontal")).background);
		expect(around(row.y, row.h, interior)).toEqual({ before: 3, after: 5 });
		expect(around(column.x, column.w, interior)).toEqual({
			before: 3,
			after: 5,
		});
		// The figure's two boxes of each direction, plain and pressed.
		for (const x of [68, 95])
			expect(linesIn(FIGURE, x, 5, 11)).toEqual({ rows: [3], columns: [] });
		for (const x of [133, 160])
			expect(linesIn(FIGURE, x, 5, 11)).toEqual({ rows: [], columns: [3] });
	});

	it("puts it 2 pixels in, with 3 after it, in a utility window's box", () => {
		const interior = W.utilityTitleBarHeight - 2 * B - 2 * B;
		expect(interior).toBe(6);
		expect(length(UTILITY_INSET)).toBe(3);
		for (const bar of [UTILITY, TITLED]) {
			const rows = glyphOf(rule(oneWay(bar, "vertical")).background);
			const columns = glyphOf(rule(oneWay(bar, "horizontal")).background);
			expect(rows).toEqual([across(UTILITY_INSET)]);
			expect(columns).toEqual([down(UTILITY_INSET)]);
			expect(around(rows[0].y, rows[0].h, interior)).toEqual({
				before: 2,
				after: 3,
			});
			expect(around(columns[0].x, columns[0].w, interior)).toEqual({
				before: 2,
				after: 3,
			});
		}
		expect(
			linesIn(
				"mac-os-8.1/platinum-81-about-help-floating-window.png",
				443,
				178,
				8,
			),
		).toEqual({ rows: [2], columns: [] });
	});

	it("keeps the full glyph for a box with no direction", () => {
		for (const [bar, inset] of [
			[DOCUMENT, INSET],
			[UTILITY, UTILITY_INSET],
			[TITLED, UTILITY_INSET],
		]) {
			const reach = `calc(${inset} + var(--window-border-size))`;
			expect(glyphOf(rule(`${bar} .classicyWindowZoomBox`).background)).toEqual(
				[
					{
						image: LINE,
						x: "0",
						y: inset,
						w: reach,
						h: "var(--window-border-size)",
					},
					{
						image: LINE,
						x: inset,
						y: "0",
						w: "var(--window-border-size)",
						h: reach,
					},
				],
			);
		}
	});

	it("changes the face and not the glyph when pressed", () => {
		for (const [bar, face, pressed] of [
			[DOCUMENT, "window-dither", "window-control-box-pressed"],
			...[UTILITY, TITLED].map((windoid) => [
				windoid,
				"window-utility-control-box",
				"window-utility-control-box-pressed",
			]),
		])
			for (const mode of ["vertical", "horizontal"] as const) {
				const box = oneWay(bar, mode);
				const layers = split(rule(box).background, ",");
				expect(layers).toHaveLength(2);
				expect(layers[1]).toBe(
					`var(--classicy-art-${face}) 0 0 / 100% 100% no-repeat`,
				);
				// The images alone change, so each keeps its place and size.
				expect(rule(`${box}:active`)).toEqual({
					"background-image": `${LINE}, var(--classicy-art-${pressed})`,
				});
			}
	});

	it("does not turn the glyphs on a side bar", () => {
		// The sheet's own rules for the glyphs are among those read.
		expect(zoomGlyphRules(flat)).toContain(
			`${P} ${oneWay(UTILITY, "vertical")}`,
		);
		expect(sideBarZoomGlyphs(flat)).toEqual([]);
	});

	it("lets a side bar place its zoom box, and not draw its glyph", () => {
		const bar = ".classicyWindowUtilitySide > .classicyWindowTitleBar";
		const zoom = `${P} ${bar} [data-classicy-control=zoom]`;
		const box = `${P} ${oneWay(bar, "vertical")}`;
		// A margin between the boxes is the bar's layout.
		expect(sideBarZoomGlyphs(`\n${zoom} {\nmargin: 0 0 2px;\n}`)).toEqual([]);
		for (const property of ["background", "background-image"])
			expect(
				sideBarZoomGlyphs(`\n${box} {\nmargin: 0;\n${property}: ${LINE};\n}`),
			).toEqual([box]);
	});
});
