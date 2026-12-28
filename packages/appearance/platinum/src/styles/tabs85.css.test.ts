import { readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import platinum from "../platinum.json";

// Platinum's tab is Mac OS 8.5's, as 8.5's Appearance control panel draws
// its six (Infinite Mac's Power Macintosh 9500): Themes chosen in
// `platinum-85-appearance-themes.png`, Fonts in
// `platinum-85-appearance-fonts.png`. In both the tabs' top line is on row
// 100 and their pane's frame on row 121, and the tabs stand foot to foot
// from x 171 to 607. The compiled sheet's layers are laid out here in each
// tab's box and the outline they draw is compared with 8.5's: which pixels
// are outline, and each one's ink (black, #222222 or #333333).
//
// The outline alone is compared: 8.5's bevel inside it and its faces are not
// what Platinum draws there. Each tab's label is left out too, so a tab is
// compared over its top three rows and the eleven columns at each end, which
// hold the whole of both corners and both leaning sides.

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const CAPTURES = path.resolve(
	import.meta.dirname,
	"../../resources/screenshots/mac-os-8.5",
);

const css = compile(path.join(PLATINUM_SRC, "styles", "platinum.scss"), {
	loadPaths: [CORE_SRC, PLATINUM_SRC],
	importers: [new NodePackageImporter()],
}).css;
const flat = css.replace(/,\s*\n\s*/g, ", ").replace(/\n\s+/g, "\n");
const P = ".classicyDesktop[data-classicy-appearance=platinum]";
const TAB = `${P} .classicyTabButtonWrapper`;

/** The declarations of the rule whose selector list is `selector`. */
const rule = (selector: string): Record<string, string> => {
	const head = `\n${selector} {\n`;
	const at = flat.indexOf(head);
	if (at < 0) throw new Error(`no rule for ${selector}`);
	const body = flat.slice(at + head.length, flat.indexOf("\n}", at));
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

/** The inks a tab's state sets: its `--platinum-tab-*` properties. */
type Inks = Record<string, string>;
const stateInks = (props: Record<string, string>): Inks =>
	Object.fromEntries(
		Object.entries(props).filter(([name]) =>
			name.startsWith("--platinum-tab-"),
		),
	);
const UNCHOSEN = stateInks(rule(TAB));
const CHOSEN = { ...UNCHOSEN, ...stateInks(rule(`${TAB}.selected`)) };

/** An ink, as Platinum's defaults and the tab's state resolve it. */
const ink = (value: string, inks: Inks): string => {
	const name = /^var\((--[a-z0-9-]+)/.exec(value)?.[1] ?? "";
	if (name in inks) return ink(inks[name], inks);
	const system = /^--color-system-0(\d)$/.exec(name);
	if (system) return hex(colors.system[Number(system[1]) - 1]);
	if (name === "--color-black") return hex(colors.black);
	const step = /^--package-color-gray-ramp-step-?([0-9a-z])$/.exec(name);
	if (step) return hex(ramp[`step${step[1].toUpperCase()}`]);
	throw new Error(`unknown ink ${value}`);
};

/** A length in px, `100%` being `full`. */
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

type Grid = (string | undefined)[][];

/** A tab `width` x `height` as its `background` layers paint it (the last
 * one first): each pixel's ink, undefined where no layer paints. Every layer
 * is a `to right` gradient of hard stops, placed by lengths from the tab's
 * top left: the first stop's ink runs to its position, each later one from
 * there to its second position, the last to the layer's end. */
const drawTab = (
	background: string,
	width: number,
	height: number,
	inks: Inks,
): Grid => {
	const out: Grid = Array.from({ length: height }, () =>
		Array.from({ length: width }, () => undefined),
	);
	const open = "linear-gradient(";
	for (const layer of splitTop(background, ",").reverse()) {
		if (!layer.startsWith(open)) throw new Error(`not a gradient: ${layer}`);
		let depth = 0;
		let end = 0;
		for (let i = 0; i < layer.length; i++) {
			if (layer[i] === "(") depth++;
			else if (layer[i] === ")" && --depth === 0) {
				end = i + 1;
				break;
			}
		}
		const [direction, ...stops] = splitTop(
			layer.slice(open.length, end - 1),
			",",
		);
		const [position, size] = splitTop(layer.slice(end), "/");
		const [px, py] = splitTop(position, " ");
		const [sw, sh, repeat] = splitTop(size, " ");
		if (
			direction !== "to right" ||
			repeat !== "no-repeat" ||
			/%/.test(position)
		)
			throw new Error(`cannot place ${layer}`);
		const lw = length(sw, width);
		const lh = length(sh, height);
		const lx = length(px, 0);
		const ly = length(py, 0);
		let from = 0;
		stops.forEach((stop, i) => {
			const [color, ...at] = splitTop(stop, " ");
			const hard = i === 0 ? at.length === 1 : at[0] === "0";
			if (!hard) throw new Error(`not a hard stop: ${stop}`);
			const to = i > 0 && at.length === 1 ? lw : length(at[at.length - 1], lw);
			for (let y = ly; y < ly + lh; y++)
				for (let x = lx + from; x < lx + to; x++)
					if (y >= 0 && y < height && x >= 0 && x < width)
						out[y][x] = ink(color, inks);
			from = to;
		});
	}
	return out;
};

const capture = (name: string) => {
	const png = PNG.sync.read(readFileSync(path.join(CAPTURES, name)));
	return (x: number, y: number) => {
		const i = (y * png.width + x) * 4;
		return hex((png.data[i] << 16) | (png.data[i + 1] << 8) | png.data[i + 2]);
	};
};

/** The tabs' top line, the rows above their pane's frame, and 8.5's tab
 * height: those rows and three over the frame. */
const TOP = 100;
const ROWS = 21;
const HEIGHT = 24;
/** Each tab's first and last column. */
const TABS = [
	["Themes", 171, 242],
	["Appearance", 243, 343],
	["Fonts", 344, 400],
	["Desktop", 401, 474],
	["Sound", 475, 536],
	["Options", 537, 607],
] as const;
/** The columns compared at each end: the corner and the leaning side. */
const END = 11;

/** The outline's inks, each as one character of a map. */
const OUTLINE: Record<string, string> = {
	"#000000": "#",
	"#222222": "2",
	"#333333": "3",
};
/** A tab's outline as rows of text: `#`, `2` or `3` for an outline pixel,
 * `.` for any other, a space where the label keeps a pixel from being
 * compared. A chosen tab has one more row, where its sides cross the
 * pane's frame. */
const outlineMap = (
	at: (x: number, y: number) => string | undefined,
	width: number,
	chosen: boolean,
): string[] =>
	Array.from({ length: chosen ? ROWS + 1 : ROWS }, (_, y) =>
		Array.from({ length: width }, (_, x) =>
			y < 3 || x < END || x >= width - END
				? (OUTLINE[at(x, y) ?? ""] ?? ".")
				: " ",
		).join(""),
	);

const background = rule(TAB).background;

describe("Platinum's tab (Mac OS 8.5)", () => {
	it.each([
		["platinum-85-appearance-themes.png", "Themes"],
		["platinum-85-appearance-fonts.png", "Fonts"],
	])("draws 8.5's outline on every tab of %s, %s chosen", (file, chosenTab) => {
		const at = capture(file);
		for (const [name, first, last] of TABS) {
			const width = last - first + 1;
			const chosen = name === chosenTab;
			const ours = drawTab(
				background,
				width,
				HEIGHT,
				chosen ? CHOSEN : UNCHOSEN,
			);
			expect(
				outlineMap((x, y) => ours[y][x], width, chosen),
				`${name} in ${file}`,
			).toEqual(outlineMap((x, y) => at(first + x, TOP + y), width, chosen));
		}
	});

	// What the comparison above cannot see, the label's columns left out: the
	// layers paint one closed shape, an outline pixel at each end of every row
	// and no gap between them, so nothing shows through the tab and nothing is
	// painted outside its outline.
	it.each([
		["chosen", CHOSEN],
		["unchosen", UNCHOSEN],
	])("paints the %s tab from outline to outline, at any width", (_, inks) => {
		for (const width of [57, 72, 101, 240]) {
			const rows = drawTab(background, width, HEIGHT, inks);
			rows.forEach((row, y) => {
				const first = row.findIndex((c) => c !== undefined);
				const last = row.findLastIndex((c) => c !== undefined);
				const where = `row ${y} at ${width} wide`;
				expect(OUTLINE[row[first] ?? ""], where).toBeDefined();
				expect(OUTLINE[row[last] ?? ""], where).toBeDefined();
				expect(row.slice(first, last + 1), where).not.toContain(undefined);
				// The same ends whatever the width: a row starts as far in as
				// it stops short.
				expect(width - 1 - last, where).toBe(first);
			});
			// From the foot down the sides are straight, at the tab's edge.
			for (const row of rows.slice(ROWS - 1))
				expect(row.findIndex((c) => c !== undefined)).toBe(0);
		}
	});

	it("gives the tab its face between the outline's sides", () => {
		const face = (inks: Inks) => ink("var(--platinum-tab-face)", inks);
		for (const inks of [CHOSEN, UNCHOSEN]) {
			const rows = drawTab(background, 72, HEIGHT, inks);
			// Below the corner's top two rows, a row is its two outline pixels
			// and the face between them.
			rows.slice(2).forEach((row, i) => {
				const painted = row.filter((c) => c !== undefined);
				expect(painted.slice(1, -1), `row ${i + 2}`).toEqual(
					painted.slice(1, -1).map(() => face(inks)),
				);
			});
		}
		expect(face(CHOSEN)).not.toBe(face(UNCHOSEN));
	});
});
