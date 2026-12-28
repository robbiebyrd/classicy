import { readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import platinum from "../platinum.json";

// Platinum's tab control is Mac OS 8.5's, as 8.5's Appearance control panel
// draws its six tabs and their pane (Infinite Mac's Power Macintosh 9500):
// Themes chosen in `platinum-85-appearance-themes.png`, Fonts in
// `platinum-85-appearance-fonts.png`. In both the tabs' top line is on row
// 100 and the pane's frame on row 121, the tabs stand foot to foot from x
// 171 to 607, and the pane's frame is the box x 166-631, y 121-400.
//
// The compiled sheet's background layers are laid out here as the control
// lays them out (the pane's frame and bevel, then each tab's box over it,
// lapping the pane by three rows) and every pixel they paint is compared
// with 8.5's: the outline, the bevel inside it, the faces, the pane's frame
// under the unchosen tabs and the chosen tab's join with the pane. Only
// each tab's label is left out.
//
// The small tab has no window in 8.5; its outline is compared with HIGOS8
// Figure 2-31's (`screenshots/higos8/figure-2-31-tab-control-small.png`).

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const SCREENSHOTS = path.resolve(
	import.meta.dirname,
	"../../resources/screenshots",
);

const flatten = (css: string) =>
	css.replace(/,\s*\n\s*/g, ", ").replace(/\n\s+/g, "\n");
const flat = flatten(
	compile(path.join(PLATINUM_SRC, "styles", "platinum.scss"), {
		loadPaths: [CORE_SRC, PLATINUM_SRC],
		importers: [new NodePackageImporter()],
	}).css,
);
const baseFlat = flatten(
	compile(
		path.join(CORE_SRC, "SystemFolder/SystemResources/Tabs/ClassicyTabs.scss"),
	).css,
);
const P = ".classicyDesktop[data-classicy-appearance=platinum]";
const TAB = `${P} .classicyTabButtonWrapper`;

/** The declarations of the rule in `sheet` whose selector list is `selector`. */
const ruleIn = (sheet: string, selector: string): Record<string, string> => {
	const head = `\n${selector} {\n`;
	const at = `\n${sheet}`.indexOf(head);
	if (at < 0) throw new Error(`no rule for ${selector}`);
	const text = `\n${sheet}`;
	const body = text.slice(at + head.length, text.indexOf("\n}", at));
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
const rule = (selector: string) => ruleIn(flat, selector);

/** `text` split on `separator` outside parentheses. */
const splitTop = (text: string, separator: string): string[] => {
	const parts: string[] = [];
	let depth = 0;
	let start = 0;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (c === "(") depth++;
		else if (c === ")") depth--;
		else if (c === separator && depth === 0) {
			parts.push(text.slice(start, i).trim());
			start = i + 1;
		}
	}
	parts.push(text.slice(start).trim());
	return parts.filter((part) => part !== "");
};

const hex = (n: number) => `#${n.toString(16).padStart(6, "0").toUpperCase()}`;
const colors = platinum.defaults.color;
const ramp = colors.families.grayRamp as Record<string, number>;

/** The control's own inks: its `--platinum-tab-*` properties. */
type Inks = Record<string, string>;
const tabInks = (props: Record<string, string>): Inks =>
	Object.fromEntries(
		Object.entries(props).filter(([name]) =>
			name.startsWith("--platinum-tab-"),
		),
	);
/** The inks the control shares, an unchosen tab's and the chosen tab's. */
const SHARED = tabInks(rule(`${P} .classicyTabContainer`));
const UNCHOSEN = { ...SHARED, ...tabInks(rule(TAB)) };
const CHOSEN = { ...UNCHOSEN, ...tabInks(rule(`${TAB}.selected`)) };

/** An ink, as Platinum's defaults and the tab's state resolve it. */
const ink = (value: string, inks: Inks): string => {
	const name = /^var\((--[a-z0-9-]+)/.exec(value)?.[1] ?? "";
	if (name in inks) return ink(inks[name], inks);
	const system = /^--color-system-0(\d)$/.exec(name);
	if (system) return hex(colors.system[Number(system[1]) - 1]);
	if (name === "--color-black") return hex(colors.black);
	if (name === "--color-white") return hex(colors.white);
	const step = /^--package-color-gray-ramp-step-?([0-9a-z])$/.exec(name);
	if (step) return hex(ramp[`step${step[1].toUpperCase()}`]);
	throw new Error(`unknown ink ${value}`);
};

/** A length in px: `100%` is `full`. */
const length = (value: string, full: number): number => {
	const expression = value
		.replaceAll(
			"var(--window-border-size)",
			`${platinum.defaults.measurements.window.borderSize}`,
		)
		.replaceAll("100%", `${full}`)
		.replaceAll("calc", "")
		.replaceAll("px", "");
	if (!/^[\d\s.+\-*/()]+$/.test(expression))
		throw new Error(`cannot read ${value}`);
	return Function(`return (${expression});`)() as number;
};

/** A picture: each pixel's ink, by `x,y`; a pixel nothing painted has none. */
type Scene = Map<string, string>;
type Box = { x: number; y: number; w: number; h: number };

/** Paint a `background` into `box`, the last layer first. A layer is `none`,
 * a bare ink (the background color), or a gradient placed by lengths
 * (`100%`, as a position, the box's far edge less the layer's size): one ink
 * all over, or a `to right` run of hard stops, the first stop's ink to its
 * position, each later one from there to its second position, the last to
 * the layer's end. */
const paint = (scene: Scene, background: string, box: Box, inks: Inks) => {
	const open = "linear-gradient(";
	const resolved = background.replace(
		/var\((--platinum-tab-seam)\)/g,
		(_, name: string) => inks[name],
	);
	for (const layer of splitTop(resolved, ",").reverse()) {
		if (layer === "none") continue;
		if (!layer.startsWith(open)) {
			const color = ink(layer, inks);
			for (let y = 0; y < box.h; y++)
				for (let x = 0; x < box.w; x++)
					scene.set(`${box.x + x},${box.y + y}`, color);
			continue;
		}
		let depth = 0;
		let end = 0;
		for (let i = 0; i < layer.length; i++) {
			if (layer[i] === "(") depth++;
			else if (layer[i] === ")" && --depth === 0) {
				end = i + 1;
				break;
			}
		}
		const args = splitTop(layer.slice(open.length, end - 1), ",");
		const [position, size] = splitTop(layer.slice(end), "/");
		const [px, py] = splitTop(position, " ");
		const [sw, sh, repeat] = splitTop(size, " ");
		if (repeat !== "no-repeat") throw new Error(`cannot place ${layer}`);
		const lw = length(sw, box.w);
		const lh = length(sh, box.h);
		const lx = length(px, box.w - lw);
		const ly = length(py, box.h - lh);
		/** The layer's runs: an ink from one column to another. */
		const runs: [string, number, number][] = [];
		if (args[0] === "to right") {
			let from = 0;
			args.slice(1).forEach((stop, i) => {
				const [color, ...at] = splitTop(stop, " ");
				const hard = i === 0 ? at.length === 1 : at[0] === "0";
				if (!hard) throw new Error(`not a hard stop: ${stop}`);
				const to =
					i > 0 && at.length === 1 ? lw : length(at[at.length - 1], lw);
				runs.push([ink(color, inks), from, to]);
				from = to;
			});
		} else {
			if (args.length !== 2 || args[0] !== args[1])
				throw new Error(`not one ink: ${layer}`);
			runs.push([ink(args[0], inks), 0, lw]);
		}
		for (const [color, from, to] of runs)
			for (let y = ly; y < ly + lh; y++)
				for (let x = lx + from; x < lx + to; x++)
					if (y >= 0 && y < box.h && x >= 0 && x < box.w)
						scene.set(`${box.x + x},${box.y + y}`, color);
	}
};

/** A tab alone, as rows of inks. */
const drawTab = (
	background: string,
	width: number,
	height: number,
	inks: Inks,
) => {
	const scene: Scene = new Map();
	paint(scene, background, { x: 0, y: 0, w: width, h: height }, inks);
	return Array.from({ length: height }, (_, y) =>
		Array.from({ length: width }, (_, x) => scene.get(`${x},${y}`)),
	);
};

const picture = (file: string) => {
	const png = PNG.sync.read(readFileSync(path.join(SCREENSHOTS, file)));
	return (x: number, y: number) => {
		const i = (y * png.width + x) * 4;
		return hex((png.data[i] << 16) | (png.data[i + 1] << 8) | png.data[i + 2]);
	};
};

/** 8.5's tabs: their top line's row, the rows above the pane's frame, the
 * rows a tab laps the pane by, and the height those make. */
const TOP = 100;
const ROWS = 21;
const OVERLAP = 3;
const HEIGHT = ROWS + OVERLAP;
/** Each tab's first and last column. */
const TABS = [
	["Themes", 171, 242],
	["Appearance", 243, 343],
	["Fonts", 344, 400],
	["Desktop", 401, 474],
	["Sound", 475, 536],
	["Options", 537, 607],
] as const;
/** The pane's frame: its first and last column and row. */
const PANE = { left: 166, right: 631, top: 121, bottom: 400 };
/** A label lies this far in from each foot, and within these rows. */
const LABEL_INSET = 12;
const LABEL_ROWS = [5, 18] as const;
/** 8.5's window face, around the tabs. */
const BODY = "#DDDDDD";

const standard = rule(TAB).background;
const pane = rule(`${P} .classicyTabsHolder`).background;
const calc = (n: number) => `calc(var(--window-border-size) * ${n})`;

/** The control as Platinum paints it over 8.5's boxes, `chosenTab` chosen:
 * the pane's black frame (the base sheet's border), its bevel and face
 * inside it, and the tabs over them. */
const control = (chosenTab: string): Scene => {
	const scene: Scene = new Map();
	for (let x = PANE.left; x <= PANE.right; x++)
		for (let y = PANE.top; y <= PANE.bottom; y++)
			scene.set(`${x},${y}`, hex(colors.black));
	paint(
		scene,
		pane,
		{
			x: PANE.left + 1,
			y: PANE.top + 1,
			w: PANE.right - PANE.left - 1,
			h: PANE.bottom - PANE.top - 1,
		},
		SHARED,
	);
	for (const [name, first, last] of TABS)
		paint(
			scene,
			standard,
			{ x: first, y: TOP, w: last - first + 1, h: HEIGHT },
			name === chosenTab ? CHOSEN : UNCHOSEN,
		);
	return scene;
};

describe("Platinum's tab control (Mac OS 8.5)", () => {
	it("lays the tabs out as 8.5 does: foot to foot, five pixels in, three rows over the pane", () => {
		// The boxes the scenes below are painted in are 8.5's; these are the
		// rules that put Platinum's tabs in the same places.
		expect(
			ruleIn(baseFlat, ".classicyTabsHolder").border,
			"the pane's frame is the base sheet's",
		).toBe("var(--window-border-size) solid var(--color-black)");
		const row = rule(`${P} .classicyTabButtonsRow`);
		expect(row["margin-bottom"]).toBe(calc(-OVERLAP));
		expect(row["margin-left"]).toBe(calc(TABS[0][1] - PANE.left));
		expect(rule(`${P} .classicyButtonsHolder`).gap).toBe("0");
		TABS.slice(1).forEach(([name, first], i) => {
			expect(first, name).toBe(TABS[i][2] + 1);
		});
		// A label twelve pixels in from each foot: Themes' 48 pixels of text
		// in its 72.
		const label = rule(`${P} .classicyTabButton:not(.classicyTabScrollButton)`);
		expect(label["padding-inline"]).toBe(calc(LABEL_INSET));
		expect(label["min-width"]).toBe("0");
		// The page paints nothing over the pane's bevel.
		expect(rule(`${P} .classicyTabActiveContent`)["background-color"]).toBe(
			"transparent",
		);
	});

	it.each([
		["platinum-85-appearance-themes.png", "Themes"],
		["platinum-85-appearance-fonts.png", "Fonts"],
	])("draws every pixel of 8.5's tabs in %s, %s chosen", (file, chosenTab) => {
		const at = picture(`mac-os-8.5/${file}`);
		const ours = control(chosenTab);
		for (const [name, first, last] of TABS) {
			const rows: string[] = [];
			const theirs: string[] = [];
			for (let y = 0; y < HEIGHT; y++) {
				const mine: string[] = [];
				const real: string[] = [];
				for (let x = first; x <= last; x++) {
					const label =
						x >= first + LABEL_INSET &&
						x <= last - LABEL_INSET &&
						y >= LABEL_ROWS[0] &&
						y <= LABEL_ROWS[1];
					// Outside the tab's outline Platinum paints nothing: 8.5
					// shows its window's face there.
					mine.push(label ? "label" : (ours.get(`${x},${TOP + y}`) ?? BODY));
					real.push(label ? "label" : at(x, TOP + y));
				}
				rows.push(mine.join(" "));
				theirs.push(real.join(" "));
			}
			expect(rows, `${name} in ${file}`).toEqual(theirs);
		}
	});

	it.each([
		["platinum-85-appearance-themes.png", "Themes"],
		["platinum-85-appearance-fonts.png", "Fonts"],
	])("draws 8.5's pane in %s: its frame, both bevels and their corners", (file, chosenTab) => {
		const at = picture(`mac-os-8.5/${file}`);
		const ours = control(chosenTab);
		// The frame and the two rows or columns inside it, all the way round;
		// the top's run under the tabs.
		const edge = (x: number, y: number) =>
			x - PANE.left < 3 ||
			PANE.right - x < 3 ||
			y - PANE.top < 3 ||
			PANE.bottom - y < 3;
		const mine: string[] = [];
		const real: string[] = [];
		for (let y = PANE.top; y <= PANE.bottom; y++)
			for (let x = PANE.left; x <= PANE.right; x++)
				if (edge(x, y)) {
					mine.push(`${x},${y} ${ours.get(`${x},${y}`)}`);
					real.push(`${x},${y} ${at(x, y)}`);
				}
		expect(mine).toEqual(real);
		// And the face inside them, where 8.5's page has nothing.
		expect(ours.get(`${PANE.left + 4},${PANE.top + 4}`)).toBe(
			at(PANE.left + 4, PANE.top + 4),
		);
	});

	// What the comparisons above cannot see, the label's columns left out: a
	// tab is one closed shape at any width, the same at both ends.
	it.each([
		["chosen", CHOSEN],
		["unchosen", UNCHOSEN],
	])("paints the %s tab from outline to outline, at any width", (state, inks) => {
		const outline = new Set(
			["--platinum-tab-ink", "--platinum-tab-soft", "--platinum-tab-step"].map(
				(name) => ink(`var(${name})`, inks),
			),
		);
		for (const width of [57, 72, 101, 240]) {
			const rows = drawTab(standard, width, HEIGHT, inks);
			rows.slice(0, ROWS).forEach((row, y) => {
				const first = row.findIndex((c) => c !== undefined);
				const last = row.findLastIndex((c) => c !== undefined);
				const where = `row ${y} at ${width} wide`;
				expect(outline.has(row[first] ?? ""), where).toBe(true);
				expect(outline.has(row[last] ?? ""), where).toBe(true);
				expect(row.slice(first, last + 1), where).not.toContain(undefined);
				expect(width - 1 - last, where).toBe(first);
			});
			// Over the pane the chosen tab runs on (its sides across the
			// frame's row, then its face two columns in and one); an
			// unchosen tab paints nothing, so the pane's frame shows.
			const lap = rows
				.slice(ROWS)
				.map((row) => [
					row.findIndex((c) => c !== undefined),
					row.findLastIndex((c) => c !== undefined),
				]);
			expect(lap, `${width} wide`).toEqual(
				state === "chosen"
					? [
							[0, width - 1],
							[2, width - 3],
							[1, width - 2],
						]
					: [
							[-1, -1],
							[-1, -1],
							[-1, -1],
						],
			);
		}
	});

	it("draws the small tab's outline as HIGOS8 Figure 2-31 does", () => {
		// The figure: three tabs, the first chosen, their top line on row 1
		// and the pane's frame on row 17, 16 rows under it (Appearance.h's
		// kThemeSmallTabHeight). Its outline is black, #212121 and #313131
		// (a 16-bit screen's #222222 and #333333).
		const at = picture("higos8/figure-2-31-tab-control-small.png");
		const figureOutline = new Set(["#000000", "#212121", "#313131"]);
		const SMALL_ROWS = 16;
		const small = rule(`${P} .classicyTabsSizeSmall .classicyTabButtonWrapper`);
		expect(
			rule(
				`${P} .classicyTabsSizeSmall .classicyTabButtonWrapper, ${P} .classicyTabsSizeSmall .classicyTabButton`,
			).height,
		).toContain(`max(${calc(SMALL_ROWS + OVERLAP)},`);
		const END = 11;
		for (const [first, last, inks] of [
			[5, 86, CHOSEN],
			[87, 183, UNCHOSEN],
			[184, 257, UNCHOSEN],
		] as const) {
			const width = last - first + 1;
			const outline = new Set(
				[
					"--platinum-tab-ink",
					"--platinum-tab-soft",
					"--platinum-tab-step",
				].map((name) => ink(`var(${name})`, inks)),
			);
			const rows = drawTab(small.background, width, SMALL_ROWS + OVERLAP, inks);
			// The top three rows whole, and the eleven columns at each end,
			// which hold both corners and both leaning sides (the label lies
			// between them).
			const map = (isOutline: (x: number, y: number) => boolean) =>
				Array.from({ length: SMALL_ROWS }, (_, y) =>
					Array.from({ length: width }, (_, x) =>
						y < 3 || x < END || x >= width - END
							? isOutline(x, y)
								? "#"
								: "."
							: " ",
					).join(""),
				);
			expect(
				map((x, y) => outline.has(rows[y][x] ?? "")),
				`the tab from column ${first}`,
			).toEqual(map((x, y) => figureOutline.has(at(first + x, 1 + y))));
		}
	});

	it("sets the tabs on 8.5's faces: the Appearance panel's around them, the pane's behind a group box's title", () => {
		// The gray the captures show wherever the control paints nothing.
		expect(
			ink(
				rule(`${P} .classicyAppearanceManagerContent`)["background-color"],
				{},
			),
		).toBe(BODY);
		const layers = splitTop(pane, ",");
		expect(
			ink(
				rule(`${P} .classicyTabsHolder .classicyControlGroupLegend`)[
					"background-color"
				],
				SHARED,
			),
		).toBe(ink(layers[layers.length - 1].trim(), SHARED));
	});

	it("keeps a tab's button inside the tab, so the strip never scrolls downward", () => {
		// The button as a flex item, not an inline box on the wrapper's text
		// baseline, which stood below the tab at a large desktop type size.
		expect(rule(TAB).display).toBe("flex");
	});

	it("keeps a tab as tall as its art and a scroll arrow as wide as two corners, at any border width", () => {
		// The art's rows are the border's pixels, so its box is measured in
		// them too; at Platinum's border these are the base sheet's sizes.
		const both = (scope: string) =>
			`${P} ${scope}.classicyTabButtonWrapper, ${P} ${scope}.classicyTabButton`;
		// (Sass writes the base's inner `calc()` as the bare sum, which a math
		// function takes as it stands.)
		expect(rule(both("")).height).toBe(
			`max(${calc(HEIGHT)}, var(--control-square-size), var(--ui-font-size) + var(--control-padding) + var(--window-padding-size))`,
		);
		expect(rule(both(".classicyTabsSizeLarge ")).height).toBe(
			`max(${calc(36)}, var(--tab-height-large))`,
		);
		// Ten columns of corner at each end and four pixels of top line (14
		// columns on Classicy's large tab).
		expect(rule(`${P} .classicyTabScrollButton`)["min-width"]).toBe(
			`max(${calc(24)}, var(--tab-scroll-button-min-width))`,
		);
		expect(
			rule(`${P} .classicyTabsSizeSmall .classicyTabScrollButton`)["min-width"],
		).toBe(`max(${calc(24)}, var(--control-square-size))`);
		expect(
			rule(`${P} .classicyTabsSizeLarge .classicyTabScrollButton`)["min-width"],
		).toBe(`max(${calc(32)}, var(--tab-min-width))`);
	});

	it("hangs a strip below the pane upside down, its labels upright", () => {
		const bottom = `${P} .classicyTabStripBottom`;
		expect(rule(`${bottom} .classicyTabButtonsRow`)["margin-top"]).toBe(
			calc(-OVERLAP),
		);
		expect(rule(`${bottom} .classicyTabButtonWrapper`).transform).toBe(
			"scaleY(-1)",
		);
		expect(rule(`${bottom} .classicyTabButton`).transform).toBe("scaleY(-1)");
	});
});
