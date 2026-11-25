import { readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import platinum from "../platinum.json";

// Platinum's window chrome against Mac OS 8.1, pixel for pixel. The
// references are Mac OS 8.1's own windows as Infinite Mac draws them
// (resources/screenshots/mac-os-8.1/: the Finder's document window,
// SimpleText's title-less and Script Editor's titled movable modal dialog
// boxes, the About Help floating window, the Finder's fixed alert), HIGOS8's
// figures (higos8/: Figure 3-2, a movable modal dialog box, Figure 3-3, a
// modal dialog box, Figure 5-4, a utility window) and Mac OS 8.5's
// Application Switcher (mac-os-8.5/). Each part of the compiled stylesheet
// is laid out here on a reference's own box, at Platinum's own metrics, and
// compared with the reference's pixels, color for color.

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const SHOTS = path.resolve(import.meta.dirname, "../../resources/screenshots");

const compiled = (file: string) =>
	compile(file, {
		loadPaths: [CORE_SRC, PLATINUM_SRC],
		importers: [new NodePackageImporter()],
	})
		.css.replace(/,\s*\n\s*/g, ", ")
		.replace(/\n\s+/g, "\n");
const flat = compiled(path.join(PLATINUM_SRC, "styles", "platinum.scss"));
const base = compiled(
	path.join(
		CORE_SRC,
		"SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	),
);
const P = ".classicyDesktop[data-classicy-appearance=platinum]";

/**
 * The declarations of every rule of `sheet` whose selector list is
 * `selector`, merged in source order (a later rule's declaration wins).
 */
const ruleOf = (sheet: string, selector: string): Record<string, string> => {
	const props: Record<string, string> = {};
	const head = `\n${selector} {\n`;
	let at = sheet.indexOf(head);
	if (at < 0) throw new Error(`no rule for ${selector}`);
	for (; at >= 0; at = sheet.indexOf(head, at + 1)) {
		const body = sheet.slice(at + head.length, sheet.indexOf("}", at));
		for (const line of body.split(";\n")) {
			const colon = line.indexOf(":");
			if (colon > 0)
				props[line.slice(0, colon).trim()] = line
					.slice(colon + 1)
					.trim()
					.replace(/;$/, "");
		}
	}
	return props;
};
const rule = (selector: string) => ruleOf(flat, `${P} ${selector}`);
/** `read`'s value, read when first used (so a missing rule fails its own test). */
const lazy = <T>(read: () => T): (() => T) => {
	let value: { is: T } | undefined;
	return () => {
		value ??= { is: read() };
		return value.is;
	};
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

// Platinum's own metrics and colors (its defaults; the 21 presets share
// them), and the derivations the chrome reads, as `getThemeVars` makes them.
const { window: W, utilityTitleBar: DOTS } = platinum.defaults.measurements;
const LENGTHS: Record<string, number> = {
	"--window-border-size": W.borderSize,
	"--window-control-size": W.controlSize,
	"--window-title-bar-height": W.titleBarHeight,
	"--window-utility-title-bar-height": W.utilityTitleBarHeight,
	"--control-frame-width": W.borderSize * 2,
	"--control-bevel-sm": W.borderSize * 2,
	"--control-bevel-md": W.borderSize * 3,
	"--control-bevel-lg": W.borderSize * 4,
	"--window-frame-inset-whole": Math.floor(W.paddingSize / 1.25),
	"--utility-title-bar-texture-width": DOTS.textureWidth,
	"--utility-title-bar-texture-height": DOTS.textureHeight,
};
const hex = (value: number) =>
	value.toString(16).padStart(6, "0").toUpperCase();
const { color } = platinum.defaults;
const COLORS: Record<string, string> = {
	"--color-black": hex(color.black),
	"--color-white": hex(color.white),
	"--color-error": hex(color.error),
	"--color-window-frame": hex(color.window.frame),
	"--color-window-border": hex(color.window.border),
	"--color-window-border-outset": hex(color.window.borderOutset),
	...Object.fromEntries(
		color.system.map((value, i) => [`--color-system-0${i + 1}`, hex(value)]),
	),
	...Object.fromEntries(
		Object.entries(color.families.grayRamp).map(([step, value]) => [
			`--package-color-gray-ramp-${step.replace(/([A-Z])/, "-$1").toLowerCase()}`,
			hex(value),
		]),
	),
};

/** The value of an arithmetic expression of numbers, `+ - * /` and parentheses. */
const arithmetic = (expression: string): number => {
	const tokens = expression.match(/\d+(?:\.\d+)?|[+\-*/()]/g) ?? [];
	let at = 0;
	const factor = (): number => {
		const token = tokens[at++];
		if (token === "(") {
			const value = sum();
			at++;
			return value;
		}
		if (token === "-") return -factor();
		return Number(token);
	};
	const product = (): number => {
		let value = factor();
		while (tokens[at] === "*" || tokens[at] === "/")
			value = tokens[at++] === "*" ? value * factor() : value / factor();
		return value;
	};
	const sum = (): number => {
		let value = product();
		while (tokens[at] === "+" || tokens[at] === "-")
			value = tokens[at++] === "+" ? value + product() : value - product();
		return value;
	};
	const value = sum();
	if (at !== tokens.length || Number.isNaN(value))
		throw new Error(`not arithmetic: ${expression}`);
	return value;
};

/** A length in pixels: a number of `var()`s and `calc()`s of them. */
const px = (value: string, lengths = LENGTHS): number => {
	const expression = value
		.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
			if (!(name in lengths)) throw new Error(`unknown length ${name}`);
			return String(lengths[name]);
		})
		.replace(/calc/g, "")
		.replace(/px/g, "");
	if (!/^[\d\s+\-*/().]+$/.test(expression))
		throw new Error(`not a length: ${value}`);
	return arithmetic(expression);
};

/**
 * A color as the browser paints it, RRGGBB: a token (with its fallback
 * skipped: Platinum emits every one), `transparent`, or a token mixed
 * toward white or black (`color-mix(in srgb, …)`, rounded to 8 bits).
 */
const paint = (value: string): string | null => {
	if (value === "transparent") return null;
	const token = /^var\((--[\w-]+)(?:,.*)?\)$/.exec(value);
	if (token) {
		if (!(token[1] in COLORS)) throw new Error(`unknown color ${token[1]}`);
		return COLORS[token[1]];
	}
	const mix =
		/^color-mix\(in srgb, var\((--[\w-]+)\), (white|black) ([\d.]+)%\)$/.exec(
			value,
		);
	if (!mix) throw new Error(`unknown color ${value}`);
	const toward = mix[2] === "white" ? 255 : 0;
	const share = Number(mix[3]) / 100;
	return [0, 2, 4]
		.map((i) =>
			Math.round(
				Number.parseInt(COLORS[mix[1]].slice(i, i + 2), 16) * (1 - share) +
					toward * share,
			)
				.toString(16)
				.padStart(2, "0"),
		)
		.join("")
		.toUpperCase();
};

/** A box of pixels, `null` where nothing is painted. */
type Canvas = (string | null)[][];
const canvas = (width: number, height: number): Canvas =>
	Array.from({ length: height }, () =>
		Array.from({ length: width }, () => null),
	);
const fill = (
	c: Canvas,
	x0: number,
	y0: number,
	x1: number,
	y1: number,
	value: string | null,
) => {
	if (value === null) return;
	for (let y = Math.max(0, y0); y < Math.min(c.length, y1); y++)
		for (let x = Math.max(0, x0); x < Math.min(c[0].length, x1); x++)
			c[y][x] = value;
};

/**
 * Paints `shadows` (a `box-shadow` value, no blur) of the box at `x, y`,
 * `w` by `h`, on `c`: its inset layers inside the box, its outer layers
 * outside it, the first layer on top.
 */
const paintShadows = (
	c: Canvas,
	shadows: string,
	x: number,
	y: number,
	w: number,
	h: number,
) => {
	for (const layer of split(shadows, ",").reverse()) {
		const inset = layer.startsWith("inset ");
		const parts = split(layer.replace(/^inset /, ""), " ");
		const colorAt = parts.length - 1;
		const [dx, dy, blur = 0, spread = 0] = parts
			.slice(0, colorAt)
			.map((part) => px(part));
		if (blur !== 0) throw new Error(`a blurred shadow: ${layer}`);
		const ink = paint(parts[colorAt]);
		if (inset) {
			// Everything inside the box but the box moved by the offset and
			// shrunk by the spread.
			const hole = [
				x + dx + spread,
				y + dy + spread,
				x + w + dx - spread,
				y + h + dy - spread,
			];
			for (let py = y; py < y + h; py++)
				for (let qx = x; qx < x + w; qx++)
					if (!(qx >= hole[0] && qx < hole[2] && py >= hole[1] && py < hole[3]))
						fill(c, qx, py, qx + 1, py + 1, ink);
		} else {
			for (let py = y + dy - spread; py < y + h + dy + spread; py++)
				for (let qx = x + dx - spread; qx < x + w + dx + spread; qx++)
					if (!(qx >= x && qx < x + w && py >= y && py < y + h))
						fill(c, qx, py, qx + 1, py + 1, ink);
		}
	}
};

/** A registered art file's pixels: its viewBox's size and each cell's color. */
const artTile = (file: string): { size: number[]; at: Canvas } => {
	const svg = readFileSync(path.join(PLATINUM_SRC, "assets/art", file), "utf8");
	const box = /viewBox="0 0 (\d+) (\d+)"/.exec(svg);
	if (!box) throw new Error(`${file} has no whole-pixel viewBox`);
	const size = [Number(box[1]), Number(box[2])];
	const at = canvas(size[0], size[1]);
	for (const [, x, y, w, h, ink] of svg.matchAll(
		/<path d="M(\d+) (\d+)h(\d+)v(\d+)H\d+z" fill="(#[0-9a-f]{3})"\/>/g,
	))
		fill(
			at,
			Number(x),
			Number(y),
			Number(x) + Number(w),
			Number(y) + Number(h),
			[...ink.slice(1)]
				.map((digit) => digit + digit)
				.join("")
				.toUpperCase(),
		);
	return { size, at };
};
const ART: Record<string, string> = {
	"--classicy-art-window-stripes": "title-bar-center.svg",
	"--classicy-art-window-stripes-red": "title-bar-center-red.svg",
	"--classicy-art-window-utility-texture": "title-bar-utility.svg",
};

/**
 * Paints a `background` shorthand's image layers (first on top) and
 * `groundColor` under them into the box at `x, y`, `w` by `h`. The images
 * are the ones the chrome uses: an art tile, and a hard-stop gradient down
 * or across the tile.
 */
const paintBackground = (
	c: Canvas,
	layers: { image: string; position: string; size: string; repeat: string }[],
	groundColor: string | null,
	x: number,
	y: number,
	w: number,
	h: number,
) => {
	fill(c, x, y, x + w, y + h, groundColor);
	for (const layer of [...layers].reverse()) {
		const [tw, th] = split(layer.size, " ").map((part) => px(part));
		const [posX, posY] = split(layer.position, " ");
		const originX = posX === "right" ? w - tw : posX === "left" ? 0 : px(posX);
		const originY = posY === "top" ? 0 : px(posY);
		const repeatX = layer.repeat === "repeat";
		const repeatY = layer.repeat === "repeat" || layer.repeat === "repeat-y";
		// The color of the tile's cell `tx, ty`.
		let cell: (tx: number, ty: number) => string | null;
		const art = /^var\((--classicy-art-[\w-]+)\)$/.exec(layer.image);
		const line = /^linear-gradient\(to (bottom|right), (.+)\)$/.exec(
			layer.image,
		);
		if (art) {
			const tile = artTile(ART[art[1]]);
			expect([tw, th]).toEqual(tile.size);
			cell = (tx, ty) => tile.at[ty][tx];
		} else if (line) {
			// Hard stops only: each pixel's center lies between two stops of
			// one color (a blend between two colors is an error).
			const length = line[1] === "bottom" ? th : tw;
			const stops = split(line[2], ",").map((stop) => {
				const parts = split(stop, " ");
				const at = parts[parts.length - 1];
				return {
					ink: paint(parts.slice(0, -1).join(" ")),
					at: at.endsWith("%")
						? (Number.parseFloat(at) / 100) * length
						: px(at),
				};
			});
			const inkAt = (t: number): string | null => {
				const center = t + 0.5;
				let i = -1;
				for (let k = 0; k < stops.length; k++) if (stops[k].at <= center) i = k;
				if (i < 0) return stops[0].ink;
				if (i === stops.length - 1) return stops[i].ink;
				if (stops[i].ink !== stops[i + 1].ink)
					throw new Error(`a blend at ${t} in ${layer.image}`);
				return stops[i].ink;
			};
			cell = (tx, ty) => inkAt(line[1] === "bottom" ? ty : tx);
		} else throw new Error(`unknown image ${layer.image}`);
		for (let py = 0; py < h; py++)
			for (let qx = 0; qx < w; qx++) {
				const tx = qx - originX;
				const ty = py - originY;
				if (!repeatX && (tx < 0 || tx >= tw)) continue;
				if (!repeatY && (ty < 0 || ty >= th)) continue;
				const ink = cell(((tx % tw) + tw) % tw, ((ty % th) + th) % th);
				if (ink !== null) c[y + py][x + qx] = ink;
			}
	}
};

/** A `background` shorthand's layers: `image position / size repeat`. */
const backgroundLayers = (value: string) =>
	split(value, ",").map((layer) => {
		const [before, after] = split(layer, "/");
		const head = split(before, " ");
		const tail = split(after, " ");
		return {
			image: head.slice(0, -2).join(" "),
			position: head.slice(-2).join(" "),
			size: tail.slice(0, 2).join(" "),
			repeat: tail[2],
		};
	});

/** The color of a `linear-gradient(to right, transparent a, ink a, ink b, transparent b)` line. */
const shadeOf = (layer: string): string | null => {
	const inside = /^linear-gradient\((.+)\)$/.exec(layer)?.[1] ?? "";
	const stop = split(split(inside, ",")[2] ?? "", " ");
	return paint(stop.slice(0, -1).join(" "));
};

/** A reference image's pixels, RRGGBB. */
const image = (file: string) => {
	const png = PNG.sync.read(readFileSync(path.join(SHOTS, file)));
	return (x: number, y: number): string => {
		const i = (y * png.width + x) * 4;
		return [0, 1, 2]
			.map((k) => png.data[i + k].toString(16).padStart(2, "0"))
			.join("")
			.toUpperCase();
	};
};

// Infinite Mac's Mac OS 8.1 shows the screen's grays through its display's
// curve (resources/README.md): the color a captured pixel stands for.
const SHOWN_81: Record<string, string> = {
	"000000": "000000",
	"3F3F3F": "222222",
	"777777": "555555",
	"969696": "777777",
	A5A5A5: "888888",
	B3B3B3: "999999",
	C0C0C0: "AAAAAA",
	CDCDCD: "BBBBBB",
	DADADA: "CCCCCC",
	E7E7E7: "DDDDDD",
	F3F3F3: "EEEEEE",
	FFFFFF: "FFFFFF",
};
const real81 = (shown: string): string => SHOWN_81[shown] ?? `?${shown}`;

/** The reference's pixels of the box at `x, y`, `w` by `h`, as rows. */
const crop = (
	at: (x: number, y: number) => string,
	x: number,
	y: number,
	w: number,
	h: number,
	map: (shown: string) => string = (shown) => shown,
): string[][] =>
	Array.from({ length: h }, (_, py) =>
		Array.from({ length: w }, (_, qx) => map(at(x + qx, y + py))),
	);

const B = W.borderSize;

// ── The references' boxes (border box: left, top, right, bottom) ──────────
const FINDER_WINDOW = "mac-os-8.1/platinum-81-finder-document-window.png";
const SAVE_CHANGES = "mac-os-8.1/platinum-81-simpletext-save-changes.png";
const SYNTAX_ERROR = "mac-os-8.1/platinum-81-script-editor-syntax-error.png";
const ABOUT_HELP = "mac-os-8.1/platinum-81-about-help-floating-window.png";
const FINDER_ALERT = "mac-os-8.1/platinum-81-finder-startup-disk-alert.png";
const FIGURE_3_2 = "higos8/figure-3-2-movable-modal-dialog.png";
const FIGURE_3_3 = "higos8/figure-3-3-modal-dialog.png";
const FIGURE_5_4 = "higos8/figure-5-4-utility-window.png";
const BOXES = {
	finderWindow: [7, 25, 358, 169],
	saveChanges: [136, 81, 501, 230],
	syntaxError: [186, 87, 451, 225],
	aboutHelp: [116, 175, 464, 338],
	finderAlert: [133, 87, 506, 190],
	figure32: [0, 0, 300, 199],
	figure33: [0, 0, 362, 115],
	figure54: [2, 2, 350, 165],
} as const;

describe("Platinum's window drop shadow (Mac OS 8.1)", () => {
	// One border width of black along the right and the bottom, from two
	// widths in: the pixel beside the top right corner and the one under
	// the bottom left corner stay clear.
	const cases: [string, string, readonly number[], string][] = [
		["a document window", FINDER_WINDOW, BOXES.finderWindow, ".classicyWindow"],
		["a dialog box", SAVE_CHANGES, BOXES.saveChanges, ".classicyWindow"],
		["a titled dialog box", SYNTAX_ERROR, BOXES.syntaxError, ".classicyWindow"],
		["an alert box", FINDER_ALERT, BOXES.finderAlert, ".classicyWindow"],
		[
			"a floating window",
			ABOUT_HELP,
			BOXES.aboutHelp,
			".classicyWindow.classicyWindowUtility",
		],
		// ClassicyWindowFrame, a window's frame on its own (a pre-boot
		// screen's), whose base shadow is a square two-pixel offset.
		[
			"a window frame",
			FINDER_WINDOW,
			BOXES.finderWindow,
			".classicyWindowFrame",
		],
	];
	it.each(cases)("falls where %s's does", (_, file, box, selector) => {
		const at = image(file);
		const [left, top, right, bottom] = box;
		const [w, h] = [right - left + 1, bottom - top + 1];
		const model = canvas(w + 4, h + 4);
		paintShadows(model, rule(selector)["box-shadow"], 0, 0, w, h);
		const shadowed = (x: number, y: number) => model[y][x] === "000000";
		// The column right of the border and the row under it, corner to
		// corner.
		for (let y = 0; y < h + 1; y++)
			expect(at(left + w, top + y) === "000000", `${file} +${w},+${y}`).toBe(
				shadowed(w, y),
			);
		for (let x = 0; x < w + 1; x++)
			expect(at(left + x, top + h) === "000000", `${file} +${x},+${h}`).toBe(
				shadowed(x, h),
			);
		// Two widths in, exactly.
		expect(shadowed(w, B)).toBe(false);
		expect(shadowed(w, 2 * B)).toBe(true);
		expect(shadowed(B, h)).toBe(false);
		expect(shadowed(2 * B, h)).toBe(true);
	});

	it("keeps the one-pixel line of the raised parts that are no window", () => {
		// A table's column titles, the split view's divider, a placard's menu
		// and the startup panel draw their line from one width in, as before.
		for (const selector of [
			".classicyTableColumnHeader",
			".classicySplitViewDivider",
			".classicyPlacardMenu",
			".classicyStartupScreenPanel",
		]) {
			const model = canvas(12, 12);
			paintShadows(model, rule(selector)["box-shadow"], 0, 0, 10, 10);
			expect(model[B][10], selector).toBe("000000");
			expect(model[10][B], selector).toBe("000000");
		}
	});
});

describe("Platinum's document window (HIGOS8 Figure 5-6, Mac OS 8.1's Finder window)", () => {
	const DOC =
		".classicyWindow:not(.classicyWindowModal):not(.classicyWindowUtility)";
	const doc = lazy(() => rule(DOC));
	const docBar = lazy(() => rule(`${DOC} > .classicyWindowTitleBar`));
	const docCollapsed = lazy(() => rule(`${DOC}.collapsed`));
	const FIGURE_5_6 = "higos8/figure-5-6-window-normal.png";
	const FIGURE_5_6_COLLAPSED = "higos8/figure-5-6-window-collapsed.png";

	/**
	 * A document window `w` by `h` (its border box) as the sheet draws its
	 * frame, the title bar's stripes (across the band's width) and, unless
	 * it is collapsed, the contents' black line and groove; with the room
	 * its drop shadow takes.
	 */
	const documentWindow = (w: number, h: number, collapsed: boolean): Canvas => {
		const model = canvas(w + 2 * B, h + 2 * B);
		fill(model, 0, 0, w, h, "000000");
		fill(model, B, B, w - B, h - B, paint("var(--color-window-frame)"));
		const layers = split(rule(".classicyWindow")["box-shadow"], ",");
		const inset = layers.filter((layer) => layer.startsWith("inset "));
		const outer = layers.filter((layer) => !layer.startsWith("inset "));
		paintShadows(model, inset.join(", "), B, B, w - 2 * B, h - 2 * B);
		paintShadows(model, outer.join(", "), 0, 0, w, h);
		const barTop = B + px(doc()["padding-top"]);
		const stripesTop = barTop + px(docBar()["padding-top"]);
		const tile = artTile("title-bar-center.svg");
		const ring = B + LENGTHS["--window-frame-inset-whole"];
		for (let i = 0; i < W.controlSize; i++)
			fill(
				model,
				ring,
				stripesTop + i,
				w - ring,
				stripesTop + i + 1,
				tile.at[i % tile.size[1]][0],
			);
		if (!collapsed) {
			const top = barTop + px(docBar().height);
			const [cw, ch] = [w - 2 * ring + 2 * B, h - B - ring - top];
			fill(model, ring - B, top, ring - B + cw, top + ch, "000000");
			fill(model, ring, top + B, ring - 2 * B + cw, top + ch - B, "FFFFFF");
			paintShadows(
				model,
				rule(".classicyWindow .classicyWindowContents")["box-shadow"],
				ring - B,
				top,
				cw,
				ch,
			);
		}
		return model;
	};

	// The column through the left band, from the border down: the border,
	// the bevel's white row, two of face, the twelve stripe rows, four of
	// face, the groove's #999999 row and the contents' black line.
	const EXPECTED = [
		"000000",
		"FFFFFF",
		"CCCCCC",
		"CCCCCC",
		...Array.from({ length: 12 }, (_, i) => (i % 2 ? "777777" : "FFFFFF")),
		"CCCCCC",
		"CCCCCC",
		"CCCCCC",
		"CCCCCC",
		"999999",
		"000000",
	];

	it("fills the twenty rows from the border with the title bar, the stripes on rows 4 to 15", () => {
		// The frame ring runs along the sides and the bottom only; the bar,
		// border-box, is the base's twenty rows with its parts three down.
		expect(px(doc()["padding-top"])).toBe(0);
		expect(docBar()["box-sizing"]).toBe("border-box");
		expect(px(docBar().height)).toBe(20);
		expect(px(docBar()["padding-top"])).toBe(3);
		const model = documentWindow(60, 50, false).map((row) => row[30]);
		expect(model.slice(0, 22)).toEqual(EXPECTED);
		// 8.1's Finder window, through its left band, and Figure 5-6's.
		const [left, top] = BOXES.finderWindow;
		const finder = image(FINDER_WINDOW);
		expect(
			Array.from({ length: 22 }, (_, y) => real81(finder(left + 60, top + y))),
		).toEqual(model.slice(0, 22));
		const figure = image(FIGURE_5_6);
		expect(Array.from({ length: 22 }, (_, y) => figure(30, y))).toEqual(
			model.slice(0, 22),
		);
	});

	it("collapses to the bar between the border's two lines, as Figure 5-6's collapsed window", () => {
		// Twenty rows inside the border, the last the bevel's #999999, and no
		// ring under them.
		expect(px(docCollapsed().height)).toBe(20);
		expect(px(docCollapsed()["padding-bottom"])).toBe(0);
		const h =
			B +
			px(doc()["padding-top"]) +
			px(docCollapsed().height) +
			px(docCollapsed()["padding-bottom"]) +
			B;
		expect(h).toBe(22);
		const model = documentWindow(60, h, true).map((row) => row[30]);
		// The window's rows and the drop shadow's under them.
		expect(model.slice(0, h + B)).toEqual([...EXPECTED, "000000"]);
		const figure = image(FIGURE_5_6_COLLAPSED);
		expect(Array.from({ length: h + B }, (_, y) => figure(30, y))).toEqual(
			model.slice(0, h + B),
		);
	});

	it("lays a window frame's title bar on the same rows", () => {
		// ClassicyWindowFrame has no frame ring above its bar either: the bar
		// is the twenty rows and the line under it, its parts three rows down.
		const frameBar = rule(".classicyWindowFrame > .classicyWindowTitleBar");
		expect(frameBar["box-sizing"]).toBe("border-box");
		expect(px(frameBar.height)).toBe(20 + B);
		expect(px(frameBar["padding-top"])).toBe(3);
	});
});

describe("Platinum's modal dialog box (Mac OS 8.1, HIGOS8 Figures 3-2 and 3-3)", () => {
	const contents = lazy(() =>
		rule(".classicyWindow .classicyWindowContentsModal"),
	);
	const face = lazy(() =>
		paint(
			(contents()["background-color"] ?? "none").replace(
				/^var\(--classicy-window-contents-bg, (.*)\)$/,
				"$1",
			),
		),
	);

	it("draws the face #DDDDDD, as the Finder's alert and Figure 3-2 do", () => {
		expect(face()).toBe("DDDDDD");
		// Inside the Finder alert's rings, and inside Figure 3-2's.
		const [left, top] = BOXES.finderAlert;
		expect(real81(image(FINDER_ALERT)(left + 3, top + 3))).toBe(face());
		expect(image(FIGURE_3_2)(3, 30)).toBe(face());
	});

	// The title bar's own box: the base gives a modal bar no padding above
	// or below but the border under it, and Platinum's is twenty rows with
	// its parts three rows down.
	const bar = lazy(() => rule(".classicyWindow .classicyWindowTitleBarModal"));
	const baseBar = lazy(() =>
		ruleOf(base, ".classicyWindow .classicyWindowTitleBarModal"),
	);
	const barHeight = lazy(() => px(bar().height));

	it("gives the title bar twenty rows, the stripes on rows 4 to 15", () => {
		expect(baseBar().padding).toBe(
			"0 var(--window-frame-inset) var(--window-border-size)",
		);
		expect(bar()["box-sizing"]).toBe("border-box");
		expect(barHeight()).toBe(20);
		expect(px(bar()["padding-top"])).toBe(3);
		// In 8.1: twenty rows between the border and the line above the
		// contents, the stripes' twelve from the fourth.
		for (const [file, box] of [
			[SAVE_CHANGES, BOXES.saveChanges],
			[SYNTAX_ERROR, BOXES.syntaxError],
		] as const) {
			const at = image(file);
			const [left, top] = box;
			const column = Array.from({ length: 23 }, (_, y) =>
				real81(at(left + 8, top + y)),
			);
			expect(column[0]).toBe("000000");
			expect(column.indexOf("000000", 1), file).toBe(B + barHeight());
			expect(column.slice(B + 3, B + 3 + 12), file).toEqual(
				Array.from({ length: 12 }, (_, i) => (i % 2 ? "777777" : "FFFFFF")),
			);
		}
		// The contents take the rest of the window, on whole pixels: the bar,
		// the line under it and the two rings above and below.
		expect(contents().height).toBe(
			"calc(100% - var(--window-title-bar-height) - var(--window-border-size) - var(--window-border-size) - var(--control-frame-width) - var(--control-frame-width))",
		);
		expect(px(contents().padding)).toBe(2);
		expect(contents()["border-top"]).toBe(
			"var(--window-border-size) solid var(--color-black)",
		);
	});

	/** The frame of a `w` by `h` movable modal dialog box, as the sheet draws it. */
	const frame = (w: number, h: number): Canvas => {
		const barRows = barHeight();
		const model = canvas(w, h);
		fill(model, 0, 0, w, h, "000000");
		// The title bar inside the border, then the line, then the contents.
		const title = rule(".classicyWindowModal > .classicyWindowTitleBar");
		const [bx, by, bw] = [B, B, w - 2 * B];
		fill(
			model,
			bx,
			by,
			bx + bw,
			by + barRows,
			paint(title["background-color"]),
		);
		paintShadows(model, title["box-shadow"], bx, by, bw, barRows);
		const corner = (selector: string, x: number, y: number, bh: number) => {
			for (const pseudo of ["::before", "::after"]) {
				const both = rule(`${selector}::before, ${P} ${selector}::after`);
				const one = rule(`${selector}${pseudo}`);
				const size = px(both.width);
				expect(px(both.height)).toBe(size);
				const cx =
					"right" in one ? x + bw - px(one.right) - size : x + px(one.left);
				const cy =
					"top" in one ? y + px(one.top) : y + bh - px(one.bottom) - size;
				fill(
					model,
					cx,
					cy,
					cx + size,
					cy + size,
					paint(both["background-color"]),
				);
			}
		};
		corner(".classicyWindowModal > .classicyWindowTitleBar", bx, by, barRows);
		const cy = by + barRows + px("var(--window-border-size)");
		const ch = h - B - cy;
		fill(model, bx, cy, bx + bw, cy + ch, face());
		const rings = rule(".classicyWindowModal > .classicyWindowContentsModal");
		paintShadows(model, rings["box-shadow"], bx, cy, bw, ch);
		corner(".classicyWindowModal > .classicyWindowContentsModal", bx, cy, ch);
		return model;
	};

	/** The pixels of the two-pixel ring inside the box at `x, y`. */
	const ring = (x: number, y: number, w: number, h: number): number[][] => {
		const out: number[][] = [];
		for (let py = y; py < y + h; py++)
			for (let qx = x; qx < x + w; qx++)
				if (qx < x + 2 || qx >= x + w - 2 || py < y + 2 || py >= y + h - 2)
					out.push([qx, py]);
		return out;
	};

	it("bevels the title bar and rings the contents as Figure 3-2 does, color for color", () => {
		const at = image(FIGURE_3_2);
		const [, , right, bottom] = BOXES.figure32;
		const [w, h] = [right + 1, bottom + 1];
		const model = frame(w, h);
		// The bar's edge ring (one pixel) and the line under it.
		for (let x = 0; x < w; x++)
			for (const y of [0, B, barHeight(), B + barHeight()])
				expect(model[y][x], `${x},${y}`).toBe(at(x, y));
		for (let y = 0; y < h; y++)
			for (const x of [0, B, w - 1 - B, w - 1])
				expect(model[y][x], `${x},${y}`).toBe(at(x, y));
		// The contents' two rings.
		const top = B + barHeight() + B;
		for (const [x, y] of ring(B, top, w - 2 * B, h - B - top))
			expect(model[y][x], `${x},${y}`).toBe(at(x, y));
	});

	it("draws the same frame as 8.1's Script Editor and SimpleText dialog boxes", () => {
		for (const [file, box] of [
			[SAVE_CHANGES, BOXES.saveChanges],
			[SYNTAX_ERROR, BOXES.syntaxError],
		] as const) {
			const at = image(file);
			const [left, top, right, bottom] = box;
			const [w, h] = [right - left + 1, bottom - top + 1];
			const model = frame(w, h);
			const shown = (x: number, y: number) => real81(at(left + x, top + y));
			// The pointer lies over the Script Editor box's title bar.
			const pointer = (x: number) =>
				file === SYNTAX_ERROR && x > 140 && x < 153;
			for (let x = 0; x < w; x++)
				for (const y of [0, B, barHeight(), B + barHeight()])
					if (!pointer(x))
						expect(model[y][x], `${file} ${x},${y}`).toBe(shown(x, y));
			// These two applications draw a white face (they are not
			// Appearance-savvy), so the inner ring's white side shows only
			// against the outer one; the rings' other three colors are 8.1's.
			const topRow = B + barHeight() + B;
			for (const [x, y] of ring(B, topRow, w - 2 * B, h - B - topRow))
				expect(model[y][x], `${file} ${x},${y}`).toBe(shown(x, y));
		}
	});

	it("rings a fixed dialog box's contents as Figure 3-3 does", () => {
		// Figure 3-3 is printed in the lifted palette (#DDDDDD as #E3E4E4):
		// the roles' places are its own, their colors the screen's.
		const LIFTED: Record<string, string> = {
			"000000": "000000",
			C7C7C7: "BBBBBB",
			FFFFFF: "FFFFFF",
			A9A9A9: "999999",
			"686868": "555555",
			E3E4E4: "DDDDDD",
		};
		const at = image(FIGURE_3_3);
		const [, , right, bottom] = BOXES.figure33;
		const [w, h] = [right + 1, bottom + 1];
		const model = canvas(w, h);
		fill(model, 0, 0, w, h, "000000");
		fill(model, B, B, w - B, h - B, face());
		const fixed = ".classicyWindowModalFixed > .classicyWindowContentsModal";
		paintShadows(model, rule(fixed)["box-shadow"], B, B, w - 2 * B, h - 2 * B);
		const both = rule(`${fixed}::before, ${P} ${fixed}::after`);
		// The far corners' squares are the movable box's, one border in.
		const inset = px(
			rule(".classicyWindowModal > .classicyWindowContentsModal::before").top,
		);
		fill(
			model,
			w - B - inset - 1,
			B + inset,
			w - B - inset,
			B + inset + 1,
			paint(both["background-color"]),
		);
		fill(
			model,
			B + inset,
			h - B - inset - 1,
			B + inset + 1,
			h - B - inset,
			paint(both["background-color"]),
		);
		for (const [x, y] of ring(0, 0, w, h))
			expect(model[y][x], `${x},${y}`).toBe(LIFTED[at(x, y)]);
		for (const [x, y] of ring(2, 2, w - 4, h - 4))
			expect(model[y][x], `${x},${y}`).toBe(LIFTED[at(x, y)]);
	});
});

describe("Platinum's title-bar stripes (Mac OS 8.1)", () => {
	const BANDS = [
		".classicyWindowTitleCenter",
		".classicyWindowTitleLeft",
		".classicyWindowTitleRight",
	];
	const bandsOf = (ancestor: string) =>
		BANDS.map(
			(band, i) =>
				`${i ? `${P} ` : ""}${ancestor} .classicyWindowTitleBar .classicyWindowTitle ${band}`,
		).join(", ");
	const stripes = lazy(() => rule(bandsOf(":where(.classicyWindow).active")));

	/** A band `w` wide and `h` tall, as the sheet draws it over `faceColor`. */
	const band = (w: number, h: number, faceColor = "CCCCCC"): Canvas => {
		const model = canvas(w, h);
		fill(model, 0, 0, w, h, faceColor);
		paintBackground(
			model,
			backgroundLayers(stripes().background),
			null,
			0,
			0,
			w,
			h,
		);
		return model;
	};

	it("draws the art's own colors: white over #777777", () => {
		const tile = artTile("title-bar-center.svg");
		expect(tile.size).toEqual([2, 2]);
		expect(tile.at).toEqual([
			["FFFFFF", "FFFFFF"],
			["777777", "777777"],
		]);
		// The red art is the white row alone, over the theme's dark red.
		expect(artTile("title-bar-center-red.svg").at).toEqual([
			["FFFFFF", "FFFFFF"],
			[null, null],
		]);
	});

	it("lays the art as a tile a pixel a row, never stretched over the band", () => {
		const layers = backgroundLayers(stripes().background);
		expect(layers.map((layer) => layer.image)).toEqual([
			"linear-gradient(to bottom, transparent 50%, var(--color-window-frame) 50%)",
			"linear-gradient(to bottom, var(--color-window-frame) 50%, transparent 50%)",
			"var(--classicy-art-window-stripes)",
		]);
		// Two border widths square: a row is a pixel whatever the band's size.
		expect(layers[2].size).toBe(
			"calc(var(--window-border-size) + var(--window-border-size)) calc(var(--window-border-size) + var(--window-border-size))",
		);
		expect(layers[2].repeat).toBe("repeat");
		expect(stripes()).not.toHaveProperty("background-size");
		// Every band is a control box tall, the title-less one too (the base's
		// is `--window-title-stripe-height`, fifteen rows for the art's twelve).
		const bands = rule(
			BANDS.map(
				(name, i) =>
					`${i ? `${P} ` : ""}.classicyWindow .classicyWindowTitleBar .classicyWindowTitle ${name}`,
			).join(", "),
		);
		expect(bands.height).toBe("var(--window-control-size)");
		expect(bands.margin).toBe("0");
		// Whole rows at any control size: sixteen rows at 16, thirteen at 13.
		for (const size of [12, 13, 16, 24])
			expect(band(40, size).map((row) => row[20])).toEqual(
				Array.from({ length: size }, (_, i) => (i % 2 ? "777777" : "FFFFFF")),
			);
	});

	// Each band on its own box in the reference: its first column the first
	// white pixel, its last the last dark one.
	const cases: [string, string, number[], number[]][] = [
		// [what, file, [left, top, width], …]
		[
			"SimpleText's title-less dialog box",
			SAVE_CHANGES,
			[BOXES.saveChanges[0] + 5, BOXES.saveChanges[1] + 4],
			[BOXES.saveChanges[2] - 5],
		],
		[
			"Script Editor's dialog box, left of the title",
			SYNTAX_ERROR,
			[BOXES.syntaxError[0] + 5, BOXES.syntaxError[1] + 4],
			[276],
		],
		[
			"Script Editor's dialog box, right of the title",
			SYNTAX_ERROR,
			[361, BOXES.syntaxError[1] + 4],
			[BOXES.syntaxError[2] - 5],
		],
		[
			"the Finder's window, after the close box",
			FINDER_WINDOW,
			[23 + 5, BOXES.finderWindow[1] + 4],
			[136],
		],
		[
			"the Finder's window, before the zoom box",
			FINDER_WINDOW,
			[228, BOXES.finderWindow[1] + 4],
			[326 - 5],
		],
	];
	it.each(cases)("draws %s's band pixel for pixel", (_, file, [left, top], [
		last,
	]) => {
		const at = image(file);
		const w = last - left + 1;
		// With the face's pixels beside it: nothing is drawn past its ends.
		const model = band(w, 12);
		const shown = crop(at, left - 2, top, w + 4, 12, real81);
		for (let y = 0; y < 12; y++) {
			expect(shown[y].slice(0, 2), `row ${y}`).toEqual(["CCCCCC", "CCCCCC"]);
			expect(shown[y].slice(-2), `row ${y}`).toEqual(["CCCCCC", "CCCCCC"]);
			expect(model[y], `row ${y}`).toEqual(shown[y].slice(2, -2));
		}
		// A white row ends one pixel left of the dark row under it.
		expect(model[0][0]).toBe("FFFFFF");
		expect(model[0][w - 1]).toBe("CCCCCC");
		expect(model[1][0]).toBe("CCCCCC");
		expect(model[1][w - 1]).toBe("777777");
	});

	it("starts a band five pixels inside the border, or after the box before it", () => {
		// The frame ring is whole pixels under Platinum (8.1's four), and a
		// modal's title bar keeps it at its sides.
		expect(rule(".classicyWindow")["--window-frame-inset"]).toBe(
			"var(--window-frame-inset-whole)",
		);
		expect(LENGTHS["--window-frame-inset-whole"]).toBe(4);
		// 8.1's dialog boxes: the first white pixel at the border + 5, the
		// last dark one at the far border - 5.
		for (const [file, box] of [
			[SAVE_CHANGES, BOXES.saveChanges],
			[FIGURE_3_2, BOXES.figure32],
		] as const) {
			const at = image(file);
			const map = file === FIGURE_3_2 ? (c: string) => c : real81;
			const [left, top, right] = box;
			const inset = B + LENGTHS["--window-frame-inset-whole"];
			expect(map(at(left + inset, top + 4))).toBe("FFFFFF");
			expect(map(at(left + inset - 1, top + 4))).toBe("CCCCCC");
			expect(map(at(right - inset, top + 5))).toBe("777777");
			expect(map(at(right - inset + 1, top + 5))).toBe("CCCCCC");
		}
		// Between the bar's parts the gap is four (the base's), plus the two
		// pixels a control box draws past its wrapper (8.1: five pixels from
		// the close box's white line to the first white pixel).
		expect(
			rule(
				".classicyWindow .classicyWindowTitleBar .classicyWindowControlBox + .classicyWindowTitle",
			)["margin-left"],
		).toBe("var(--control-bevel-sm)");
		// Beside a title: three pixels before its box, two after it.
		const titled =
			".classicyWindow .classicyWindowTitleBar .classicyWindowTitle";
		expect(px(rule(`${titled} .classicyWindowTitleLeft`)["margin-right"])).toBe(
			3,
		);
		expect(px(rule(`${titled} .classicyWindowTitleRight`)["margin-left"])).toBe(
			2,
		);
	});
});

describe("Platinum's floating window (HIGOS8 Figure 5-4, Mac OS 8.1's About Help)", () => {
	const WINDOID = ".classicyWindow.classicyWindowUtility";
	const frame = lazy(() => rule(WINDOID));
	const bar = lazy(() => rule(`${WINDOID} > .classicyWindowTitleBar`));
	const box = lazy(() =>
		rule(`${WINDOID} > .classicyWindowTitleBar .classicyWindowControlBox`),
	);
	const dots = lazy(() =>
		rule(
			[
				".classicyWindowTitleLeft",
				".classicyWindowTitleRight",
				".classicyWindowTitleCenter",
			]
				.map(
					(name, i) =>
						`${i ? `${P} ` : ""}${WINDOID} > .classicyWindowTitleBar .classicyWindowTitle ${name}`,
				)
				.join(", "),
		),
	);
	const title = lazy(() =>
		rule(`${WINDOID} > .classicyWindowTitleBar .classicyWindowTitle`),
	);
	const contents = lazy(() => rule(`${WINDOID} > .classicyWindowContents`));

	/**
	 * The top of a `w`-wide floating window, as the sheet draws it, down to
	 * the contents' border: a close box at the left and `rightBoxes` boxes at
	 * the right (zoom, then collapse). The boxes' insides (inside their
	 * frames) are left unpainted.
	 */
	const top = (w: number, rightBoxes: 1 | 2): Canvas => {
		const barHeight = px(bar().height);
		const model = canvas(w, B + px(frame().padding) + barHeight + 2 * B);
		fill(model, 0, 0, w, model.length, "000000");
		const inner = B;
		fill(
			model,
			inner,
			inner,
			w - inner,
			model.length,
			paint(frame()["background-color"]),
		);
		paintShadows(
			model,
			split(frame()["box-shadow"], ",")
				.filter((layer) => layer.startsWith("inset "))
				.join(", "),
			inner,
			inner,
			w - 2 * inner,
			model.length,
		);
		const [bx, by] = [inner + px(frame().padding), inner + px(frame().padding)];
		const bw = w - 2 * bx;
		// The contents' border under the bar, inside its groove.
		const margin = px(contents().margin);
		const cy = by + barHeight + margin;
		paintShadows(
			model,
			contents()["box-shadow"],
			bx + margin,
			cy,
			bw - 2 * margin,
			40,
		);
		fill(model, bx + margin, cy, bx + bw - margin, cy + B, "000000");
		// The boxes: a wrapper with its two lines around the box itself.
		const side = px(box().width);
		expect(px(box().height)).toBe(side);
		const boxSide = Math.max(0, W.utilityTitleBarHeight - B * 4) + 2 * B;
		const drawBox = (x: number) => {
			const y = by + px(split(box().margin, " ")[0]);
			paintShadows(model, box()["box-shadow"], x, y, side, side);
			fill(model, x + B, y + B, x + B + boxSide, y + B + boxSide, "222222");
			for (let py = y + 2 * B; py < y + boxSide; py++)
				for (let qx = x + 2 * B; qx < x + boxSide; qx++) model[py][qx] = null;
		};
		drawBox(bx);
		const zoomGap = px(
			rule(`${WINDOID} > .classicyWindowTitleBar [data-classicy-control=zoom]`)[
				"margin-right"
			],
		);
		const collapseGap = px(
			rule(
				`${WINDOID} > .classicyWindowTitleBar [data-classicy-control=collapse]`,
			)["margin-right"],
		);
		let end = bx + bw - collapseGap - side;
		drawBox(end);
		if (rightBoxes === 2) {
			end -= zoomGap + side;
			drawBox(end);
		}
		// The dots between: the title area's margins, the band centered.
		const [, marginRight, , marginLeft] = split(title().margin, " ").map(
			(part) => px(part),
		);
		const bandHeight = px(dots().height);
		const bandX = bx + side + marginLeft;
		paintBackground(
			model,
			split(dots()["background-image"], ",").map((imageValue, i) => ({
				image: imageValue,
				position: split(dots()["background-position"], ",")[i],
				size: split(dots()["background-size"], ",")[i],
				repeat: split(dots()["background-repeat"], ",")[i],
			})),
			null,
			bandX,
			by + (barHeight - bandHeight) / 2,
			end - marginRight - bandX,
			bandHeight,
		);
		return model;
	};

	const compare = (
		model: Canvas,
		at: (x: number, y: number) => string,
		left: number,
		topRow: number,
		map: (shown: string) => string,
		label: string,
	) => {
		for (let y = 0; y < model.length; y++)
			for (let x = 0; x < model[0].length; x++)
				if (model[y][x] !== null)
					expect(model[y][x], `${label} ${x},${y}`).toBe(
						map(at(left + x, topRow + y)),
					);
	};

	it("draws 8.1's About Help window's frame, boxes and dots, pixel for pixel", () => {
		const [left, topRow, right] = BOXES.aboutHelp;
		const model = top(right - left + 1, 2);
		// Twelve rows inside the border: the bevel's, ten of the bar, the
		// groove's; then the contents' border.
		expect(model.length).toBe(1 + 1 + 10 + 1 + 1);
		compare(model, image(ABOUT_HELP), left, topRow, real81, "About Help");
	});

	it("draws Figure 5-4's, pixel for pixel", () => {
		const [left, topRow, right] = BOXES.figure54;
		compare(
			top(right - left + 1, 2),
			image(FIGURE_5_4),
			left,
			topRow,
			(shown) => shown,
			"Figure 5-4",
		);
	});

	it("draws the dots' shade #555555, whole dots only, three by three", () => {
		expect(DOTS).toEqual({ textureWidth: 3, textureHeight: 3 });
		const layers = split(dots()["background-image"], ",");
		// The white pixel is the registered art; the shade is the theme's,
		// a column a pixel into each cell.
		expect(layers[1]).toBe("var(--classicy-art-window-utility-texture)");
		expect(shadeOf(layers[3])).toBe("555555");
		// Tiles and whole-pixel lines only: a gradient's angle (a conic or
		// radial gradient) blends its edge pixels in Firefox at 2x.
		expect(dots()["background-image"]).not.toMatch(/conic-|radial-/);
		// A band of any width ends on a whole dot: no white pixel in its last
		// column.
		for (const [w, whole] of [
			[9, 3],
			[10, 3],
			[11, 4],
		]) {
			const model = canvas(w, 8);
			paintBackground(
				model,
				layers.map((imageValue, i) => ({
					image: imageValue,
					position: split(dots()["background-position"], ",")[i],
					size: split(dots()["background-size"], ",")[i],
					repeat: split(dots()["background-repeat"], ",")[i],
				})),
				null,
				0,
				0,
				w,
				8,
			);
			const white = model[0].filter((ink) => ink === "FFFFFF").length;
			const shade = model[1].filter((ink) => ink === "555555").length;
			expect([w, white, shade]).toEqual([w, whole, whole]);
		}
	});

	it("draws the frame's and the groove's far corners as 8.1 does", () => {
		const at = image(ABOUT_HELP);
		const [left, topRow, right, bottom] = BOXES.aboutHelp;
		// The bevel's bottom left corner is the face, and the groove's
		// bottom left corner its light side (#EEEEEE); the bevel's top right
		// corner is white, the end of its top row.
		expect(real81(at(left + 1, bottom - 1))).toBe("CCCCCC");
		expect(real81(at(left + 2, bottom - 2))).toBe("EEEEEE");
		expect(real81(at(right - 1, topRow + 1))).toBe("FFFFFF");
		expect(
			image(FIGURE_5_4)(BOXES.figure54[2] - 1, BOXES.figure54[1] + 1),
		).toBe("FFFFFF");
		const corner = rule(`${WINDOID}::after`);
		expect([corner.bottom, corner.left]).toEqual(["0", "0"]);
		expect(paint(corner["background-color"])).toBe("CCCCCC");
		expect(() => rule(`${WINDOID}::before`)).toThrow();
		const model = canvas(12, 12);
		paintShadows(model, contents()["box-shadow"], 3, 3, 6, 6);
		expect(model[9][2]).toBe("EEEEEE");
		expect(model[8][2]).toBe("999999");
		expect(model[2][9]).toBeNull();
		expect(model[2][8]).toBe("999999");
		expect(model[3][9]).toBe("EEEEEE");
	});

	it("draws the Application Switcher's palette with the same bar, as Mac OS 8.5 draws it", () => {
		// 8.5's bar is a row taller above and below the boxes, its dots'
		// shade #777777 and its bevel's top right corner the face; the frame,
		// the boxes and the dots' grid are the floating window's.
		const PALETTE = `${WINDOID}.classicyApplicationSwitcherPalette`;
		const paletteBar = rule(`${PALETTE} > .classicyWindowTitleBar`);
		expect(px(paletteBar.height)).toBe(12);
		expect(
			px(
				split(
					rule(`${PALETTE} > .classicyWindowTitleBar .classicyWindowControlBox`)
						.margin,
					" ",
				)[0],
			),
		).toBe(1);
		const paletteDots = rule(
			[
				".classicyWindowTitleLeft",
				".classicyWindowTitleRight",
				".classicyWindowTitleCenter",
			]
				.map(
					(name, i) =>
						`${i ? `${P} ` : ""}${PALETTE} > .classicyWindowTitleBar .classicyWindowTitle ${name}`,
				)
				.join(", "),
		);
		expect(shadeOf(split(paletteDots["background-image"], ",")[3])).toBe(
			"777777",
		);
		// 8.5 draws the frame bevel's top right corner the face, as its
		// bottom left one, in every arrangement of the palette (8.1's is
		// white): the 8.5 captures' border boxes' top right corners, and the
		// palette's square there.
		for (const [file, right, topRow] of [
			["platinum-85-switcher-palette.png", 612, 119],
			["platinum-85-switcher-no-names.png", 359, 147],
			["platinum-85-switcher-horizontal.png", 415, 159],
		] as const) {
			const at85 = image(`mac-os-8.5/${file}`);
			expect(at85(right, topRow), file).toBe("000000");
			expect(at85(right - 2, topRow + 1), file).toBe("FFFFFF");
			expect(at85(right - 1, topRow + 1), file).toBe("CCCCCC");
		}
		const topRight = rule(`${PALETTE}::before`);
		expect([topRight.top, topRight.right]).toEqual(["0", "0"]);
		expect([px(topRight.width), px(topRight.height)]).toEqual([B, B]);
		expect(paint(topRight["background-color"])).toBe("CCCCCC");
		// Every other declaration of the bar is the shared one's.
		for (const part of [
			"",
			" > .classicyWindowTitleBar [data-classicy-control=zoom]",
			" > .classicyWindowTitleBar [data-classicy-control=collapse]",
			" > .classicyWindowTitleBar .classicyWindowTitle",
		])
			expect(rule(`${PALETTE}${part}`), part).toMatchObject(
				Object.fromEntries(
					Object.entries(rule(`${WINDOID}${part}`)).filter(
						([name]) => name !== "height" && name !== "min-height",
					),
				),
			);
		// The 8.5 capture with large icons: the bar between its boxes, three
		// whole dots and no fourth white pixel.
		const at = image("mac-os-8.5/platinum-85-switcher-large-icons.png");
		const [left, topRow] = [328, 147];
		const row = (y: number) =>
			Array.from({ length: 13 }, (_, x) => at(left + 12 + x, topRow + y));
		expect(row(4)).toEqual(
			"CC CC FF CC CC FF CC CC FF CC CC CC CC"
				.split(" ")
				.map((c) => c.repeat(3)),
		);
		expect(row(5)).toEqual(
			"CC CC CC 77 CC CC 77 CC CC 77 CC CC CC"
				.split(" ")
				.map((c) => c.repeat(3)),
		);
		const model = canvas(13, 8);
		paintBackground(
			model,
			split(paletteDots["background-image"], ",").map((imageValue, i) => ({
				image: imageValue,
				position: split(paletteDots["background-position"], ",")[i],
				size: split(paletteDots["background-size"], ",")[i],
				repeat: split(paletteDots["background-repeat"], ",")[i],
			})),
			null,
			2,
			0,
			9,
			8,
		);
		for (const line of model)
			for (let x = 0; x < line.length; x++) line[x] ??= "CCCCCC";
		expect(model[0]).toEqual(row(4));
		expect(model[1]).toEqual(row(5));
	});
});
