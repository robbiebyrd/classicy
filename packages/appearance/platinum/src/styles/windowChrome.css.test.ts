import { readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import platinum from "../platinum.json";

// Platinum's window chrome against Mac OS 8.5, pixel for pixel. The
// references are Mac OS 8.5's own windows as Infinite Mac draws them
// (resources/screenshots/mac-os-8.5/: the Finder's document windows,
// Navigation Services' titled movable modal dialog boxes, the Finder's
// title-less movable alert, Script Editor's fixed modal dialog box, Apple
// Video Player's Guide window, the Application Switcher), HIGOS8's figures
// (higos8/: Figure 3-2, a movable modal dialog box, Figure 3-3, a modal
// dialog box, Figure 5-4, a utility window) and, where a test pins how Mac
// OS 8.1 drew a part otherwise, 8.1's own windows (mac-os-8.1/). Each part
// of the compiled stylesheet is laid out here on a reference's own box, at
// Platinum's own metrics, and compared with the reference's pixels, color
// for color.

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
	"--window-scrollbar-size": W.scrollbarSize,
	"--window-title-bar-height": W.titleBarHeight,
	"--window-utility-title-bar-height": W.utilityTitleBarHeight,
	"--control-frame-width": W.borderSize * 2,
	"--control-bevel-sm": W.borderSize * 2,
	"--control-bevel-md": W.borderSize * 3,
	"--control-bevel-lg": W.borderSize * 4,
	"--window-frame-inset-whole": Math.floor(W.paddingSize / 1.25),
	"--utility-title-bar-texture-width": DOTS.textureWidth,
	"--utility-title-bar-texture-height": DOTS.textureHeight,
	// The derivations the chrome reads (ClassicyThemeDerivations.ts).
	"--window-title-bar-rows": Math.max(
		W.titleBarHeight + W.borderSize,
		W.controlSize + W.borderSize * 8,
	),
	"--window-control-box-glyph-inset": W.controlSize / 2 - W.borderSize,
	"--window-utility-control-box-glyph-inset":
		Math.max(0, W.utilityTitleBarHeight - W.borderSize * 4) / 2,
	"--window-utility-dot-cell": W.borderSize * 3,
	"--control-row-height": W.controlSize * 1.5,
	"--icon-small-size": 16,
};
/** `LENGTHS` at another control size (the derivations that follow it too). */
const lengthsAt = (controlSize: number): Record<string, number> => ({
	...LENGTHS,
	"--window-control-size": controlSize,
	"--window-title-bar-rows": Math.max(
		W.titleBarHeight + W.borderSize,
		controlSize + W.borderSize * 8,
	),
	"--window-control-box-glyph-inset": controlSize / 2 - W.borderSize,
});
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
		color.theme.map((value, i) => [`--color-theme-0${i + 1}`, hex(value)]),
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

/**
 * A length in pixels: a number of `var()`s and `calc()`s of them, and
 * percentages of `whole` when given.
 */
const px = (value: string, lengths = LENGTHS, whole?: number): number => {
	const expression = value
		.replace(/([\d.]+)%/g, (_, share: string) => {
			if (whole === undefined) throw new Error(`a percentage: ${value}`);
			return String((Number(share) / 100) * whole);
		})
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
	for (const [, d, ink] of svg.matchAll(
		/<path d="([^"]+)" fill="(#[0-9a-f]{3})"\/>/g,
	))
		for (const [, x, y, w, h] of d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)H\d+z/g))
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
	"--classicy-art-window-dither": "control-box.svg",
	"--classicy-art-window-control-box-pressed": "control-box-pressed.svg",
	"--classicy-art-window-utility-control-box": "control-box-utility.svg",
	"--classicy-art-window-utility-control-box-pressed":
		"control-box-utility-pressed.svg",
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
	lengths = LENGTHS,
) => {
	fill(c, x, y, x + w, y + h, groundColor);
	for (const layer of [...layers].reverse()) {
		const [sizeX, sizeY] = split(layer.size, " ");
		const [tw, th] = [px(sizeX, lengths, w), px(sizeY, lengths, h)];
		const [posX, posY] = split(layer.position, " ");
		// A percentage places the tile's own point at the box's (CSS
		// background-position).
		const place = (pos: string, box: number, tile: number) =>
			pos.endsWith("%")
				? (Number.parseFloat(pos) / 100) * (box - tile)
				: px(pos, lengths);
		const originX =
			posX === "right" ? w - tw : posX === "left" ? 0 : place(posX, w, tw);
		const originY = posY === "top" ? 0 : place(posY, h, th);
		const repeatX = layer.repeat === "repeat";
		const repeatY = layer.repeat === "repeat" || layer.repeat === "repeat-y";
		// The color of the tile's cell `tx, ty`.
		let cell: (tx: number, ty: number) => string | null;
		const art = /^var\((--classicy-art-[\w-]+)\)$/.exec(layer.image);
		const line = /^linear-gradient\(to (bottom|right), (.+)\)$/.exec(
			layer.image,
		);
		// A rectangle of one color (`classicy-px-rect`).
		const solid = /^linear-gradient\((.+)\)$/.exec(layer.image);
		const solidInks = solid && !line ? split(solid[1], ",") : null;
		if (solidInks && solidInks.length === 2 && solidInks[0] === solidInks[1]) {
			const ink = paint(solidInks[0]);
			cell = () => ink;
		} else if (art) {
			const tile = artTile(ART[art[1]]);
			// The stripes are laid at their own size (at a border width of 1);
			// other art is scaled to its layer's size, a cell at a time (a
			// control box's face over the box, the dot over its cell).
			if (art[1].startsWith("--classicy-art-window-stripes"))
				expect([tw, th]).toEqual(tile.size);
			cell = (tx, ty) =>
				tile.at[Math.floor((ty * tile.size[1]) / th)][
					Math.floor((tx * tile.size[0]) / tw)
				];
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
						: px(at, lengths),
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
// Mac OS 8.5 on Infinite Mac's Power Macintosh 9500, true color: the
// Finder's Macintosh HD window and its narrower Applications window,
// Navigation Services' Save and Open boxes (Sherlock's), the Finder's
// title-less movable alert (putting away the startup disk), Stickies' fixed
// alert (its top left under the open Edit menu) and Apple Video Player's
// Guide window.
const FINDER_WINDOW = "mac-os-8.5/platinum-85-finder-document-window.png";
const NARROW_WINDOW = "mac-os-8.5/platinum-85-finder-long-title.png";
const NAV_SAVE = "mac-os-8.5/platinum-85-nav-save.png";
const NAV_OPEN = "mac-os-8.5/platinum-85-nav-open.png";
const FINDER_ALERT = "mac-os-8.5/platinum-85-finder-putaway-alert-640x480.png";
const FIXED_ALERT = "mac-os-8.5/platinum-85-edit-title-open-under-alert.png";
const GUIDE_WINDOW = "mac-os-8.5/platinum-85-guide-floating-window.png";
// Mac OS 8.1's About Help (Infinite Mac's Quadra, its grays lifted:
// `real81`), kept for the one test that pins where 8.5 draws it otherwise.
const ABOUT_HELP_81 = "mac-os-8.1/platinum-81-about-help-floating-window.png";
const FIGURE_3_2 = "higos8/figure-3-2-movable-modal-dialog.png";
const FIGURE_3_3 = "higos8/figure-3-3-modal-dialog.png";
const FIGURE_5_4 = "higos8/figure-5-4-utility-window.png";
const BOXES = {
	finderWindow: [7, 25, 422, 270],
	narrowWindow: [7, 25, 182, 334],
	navSave: [105, 103, 533, 395],
	navOpen: [105, 106, 533, 392],
	finderAlert: [133, 66, 506, 190],
	fixedAlert: [136, 86, 501, 214],
	guideWindow: [89, 94, 549, 394],
	aboutHelp81: [116, 175, 464, 338],
	figure32: [0, 0, 300, 199],
	figure33: [0, 0, 362, 115],
	figure54: [2, 2, 350, 165],
} as const;

describe("Platinum's window drop shadow (Mac OS 8.5)", () => {
	// One border width of black along the right and the bottom, from two
	// widths in: the pixel beside the top right corner and the one under
	// the bottom left corner stay clear.
	const cases: [string, string, readonly number[], string][] = [
		["a document window", FINDER_WINDOW, BOXES.finderWindow, ".classicyWindow"],
		[
			"a title-less movable box",
			FINDER_ALERT,
			BOXES.finderAlert,
			".classicyWindow",
		],
		["a titled dialog box", NAV_SAVE, BOXES.navSave, ".classicyWindow"],
		["a fixed alert box", FIXED_ALERT, BOXES.fixedAlert, ".classicyWindow"],
		[
			"a floating window",
			GUIDE_WINDOW,
			BOXES.guideWindow,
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

describe("Platinum's document window (HIGOS8 Figure 5-6, Mac OS 8.5's Finder windows)", () => {
	const DOC =
		".classicyWindow:not(.classicyWindowModal):not(.classicyWindowUtility):not(.classicyWindowPopup)";
	const doc = lazy(() => rule(DOC));
	const docBar = lazy(() => rule(`${DOC} > .classicyWindowTitleBar`));
	const docCollapsed = lazy(() => rule(`${DOC}.collapsed`));
	const FIGURE_5_6 = "higos8/figure-5-6-window-normal.png";
	const FIGURE_5_6_COLLAPSED = "higos8/figure-5-6-window-collapsed.png";
	// Mac OS 8.5 on Infinite Mac's Power Macintosh 9500, true color; 8.1 on
	// the same machine where a test pins how 8.1 drew a part otherwise.
	const FINDER_81 = "mac-os-8.1/platinum-81-finder-document-window-9500.png";
	const FINDER_81_BOX = [7, 25, 358, 169] as const;
	const FINDER_85 = FINDER_WINDOW;
	const FINDER_85_BOX = BOXES.finderWindow;

	/** A control box's wrapper and box, as the sheet draws them, at `x, y`. */
	const paintBox = (
		model: Canvas,
		kind: "Close" | "Zoom" | "Collapse",
		x: number,
		y: number,
		lengths = LENGTHS,
		pressed = false,
	) => {
		const titleBar = `.classicyWindow .classicyWindowTitleBar`;
		const wrapper = rule(`${titleBar} .classicyWindowControlBox`);
		const size = px(wrapper.width, lengths);
		paintShadows(model, wrapper["box-shadow"], x, y, size, size);
		const [padTop, , , padLeft] = split(wrapper.padding, " ").map((part) =>
			px(part, lengths),
		);
		const boxes = rule(
			[
				".classicyWindowCloseBox",
				".classicyWindowZoomBox",
				".classicyWindowCollapseBox",
			]
				.map((name, i) => `${i ? `${P} ` : ""}${titleBar} ${name}`)
				.join(", "),
		);
		const side = px(boxes.width, lengths);
		const box = rule(`${titleBar} .classicyWindow${kind}Box`);
		expect(box["box-sizing"]).toBe("border-box");
		const [bx, by] = [x + padLeft, y + padTop];
		const [, , ink] = split(box.border, " ");
		fill(model, bx, by, bx + side, by + side, paint(ink));
		const layers = backgroundLayers(box.background);
		if (pressed) {
			const images = split(
				rule(`${titleBar} .classicyWindow${kind}Box:active`)[
					"background-image"
				],
				",",
			);
			layers.forEach((layer, i) => {
				layer.image = images[i];
			});
		}
		paintBackground(
			model,
			layers,
			null,
			bx + B,
			by + B,
			side - 2 * B,
			side - 2 * B,
			lengths,
		);
	};

	/**
	 * A document window `w` by `h` (its border box) as the sheet draws its
	 * frame, the title bar's stripes (across the band's width), its control
	 * boxes (`boxes`), a header strip (`header`) and, unless it is collapsed,
	 * the contents' black line and groove, laid where the compiled heights
	 * put them; with the room its drop shadow takes.
	 */
	const documentWindow = (
		w: number,
		h: number,
		collapsed: boolean,
		{ header = false, boxes = false, lengths = LENGTHS } = {},
	): Canvas => {
		const model = canvas(w + 2 * B, h + 2 * B);
		fill(model, 0, 0, w, h, "000000");
		fill(model, B, B, w - B, h - B, paint("var(--color-window-frame)"));
		const layers = split(rule(".classicyWindow")["box-shadow"], ",");
		const inset = layers.filter((layer) => layer.startsWith("inset "));
		const outer = layers.filter((layer) => !layer.startsWith("inset "));
		paintShadows(model, inset.join(", "), B, B, w - 2 * B, h - 2 * B);
		paintShadows(model, outer.join(", "), 0, 0, w, h);
		// The far corners' squares.
		const corners = rule(`${DOC}::before, ${P} ${DOC}::after`);
		const cornerInk = paint(corners["background-color"]);
		fill(model, w - 2 * B, B, w - B, 2 * B, cornerInk);
		fill(model, B, h - 2 * B, 2 * B, h - B, cornerInk);
		const padTop = px(doc()["padding-top"], lengths);
		const barTop = B + padTop;
		const barRows = px(docBar().height, lengths);
		const stripesTop = barTop + px(docBar()["padding-top"], lengths);
		const tile = artTile("title-bar-center.svg");
		// The content box's left edge: the border and the frame ring.
		const ring = B + lengths["--window-frame-inset-whole"];
		const cs = lengths["--window-control-size"];
		// The band: the content box's width, or between the boxes, its white
		// rows from its first column to one short of its last, its dark rows
		// a column later.
		let [bandStart, bandEnd] = [ring, w - ring];
		const gap = px(
			ruleOf(base, ".classicyWindow .classicyWindowTitleBar")["column-gap"],
			lengths,
		);
		const closeX =
			ring +
			px(
				rule(
					".classicyWindow .classicyWindowTitleBar [data-classicy-control=close]",
				)["margin-left"],
				lengths,
			);
		const zoomX = w - ring - cs - gap - cs;
		if (boxes) {
			bandStart =
				closeX +
				cs +
				gap +
				px(
					rule(
						".classicyWindow .classicyWindowTitleBar .classicyWindowControlBox + .classicyWindowTitle",
					)["margin-left"],
					lengths,
				);
			bandEnd = zoomX - gap;
		}
		for (let i = 0; i < cs; i++) {
			const ink = tile.at[i % tile.size[1]][0];
			const dark = ink !== "FFFFFF";
			fill(
				model,
				bandStart + (dark ? B : 0),
				stripesTop + i,
				bandEnd - (dark ? 0 : B),
				stripesTop + i + 1,
				ink,
			);
		}
		if (boxes) {
			// Close at the bar's start, a border width into the frame ring;
			// collapse at its end, zoom a gap before it.
			paintBox(model, "Close", closeX, stripesTop, lengths);
			paintBox(model, "Collapse", w - ring - cs, stripesTop, lengths);
			paintBox(model, "Zoom", zoomX, stripesTop, lengths);
		}
		if (!collapsed) {
			// The content box under the bar, and the contents' share of it.
			const padBottom = lengths["--window-frame-inset-whole"];
			const contentBox = h - 2 * B - padTop - padBottom;
			const chrome = px(
				doc()[
					header
						? "--window-contents-header-chrome-height"
						: "--window-contents-chrome-height"
				],
				lengths,
			);
			const contentsHeight = contentBox - chrome;
			let top = barTop + barRows;
			const cw = w - 2 * ring;
			const cx = ring;
			if (header) {
				const strip = rule(".classicyWindowHeader");
				const hh =
					px(strip.height, lengths) +
					px(strip["padding-top"], lengths) +
					px(strip["padding-bottom"], lengths) +
					2 * B;
				fill(model, cx, top, cx + cw, top + hh, "000000");
				fill(
					model,
					cx + B,
					top + B,
					cx + cw - B,
					top + hh - B,
					paint(strip["background-color"]),
				);
				paintShadows(
					model,
					split(strip["box-shadow"], ",")
						.filter((layer) => layer.startsWith("inset "))
						.join(", "),
					cx + B,
					top + B,
					cw - 2 * B,
					hh - 2 * B,
				);
				paintShadows(
					model,
					split(strip["box-shadow"], ",")
						.filter((layer) => !layer.startsWith("inset "))
						.join(", "),
					cx,
					top,
					cw,
					hh,
				);
				const ink = paint(
					rule(
						".classicyWindowHeader::before, " +
							`${P} .classicyWindowHeader::after`,
					)["background-color"],
				);
				fill(model, cx + cw - 2 * B, top + B, cx + cw - B, top + 2 * B, ink);
				fill(model, cx + B, top + hh - 2 * B, cx + 2 * B, top + hh - B, ink);
				top += hh;
				const withHeader = rule(
					".classicyWindow .classicyWindowContents.classicyWindowContentsWithHeader",
				);
				expect(withHeader["border-top"]).toBe("none");
				const ch = contentsHeight + B;
				fill(model, cx, top, cx + cw, top + ch, "000000");
				fill(model, cx + B, top, cx + cw - B, top + ch - B, "FFFFFF");
				paintShadows(model, withHeader["box-shadow"], cx, top, cw, ch);
			} else {
				const ch = contentsHeight + 2 * B;
				fill(model, cx, top, cx + cw, top + ch, "000000");
				fill(model, cx + B, top + B, cx + cw - B, top + ch - B, "FFFFFF");
				paintShadows(
					model,
					rule(".classicyWindow .classicyWindowContents")["box-shadow"],
					cx,
					top,
					cw,
					ch,
				);
			}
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
		// border-box, is `--window-title-bar-rows` (8.5's twenty) with its
		// parts three down.
		expect(px(doc()["padding-top"])).toBe(0);
		expect(docBar()["box-sizing"]).toBe("border-box");
		expect(docBar().height).toBe("var(--window-title-bar-rows)");
		expect(px(docBar().height)).toBe(20);
		expect(px(docBar()["padding-top"])).toBe(3);
		const model = documentWindow(60, 50, false).map((row) => row[30]);
		expect(model.slice(0, 22)).toEqual(EXPECTED);
		// 8.5's Finder window, through its left band, and Figure 5-6's.
		const [left, top] = BOXES.finderWindow;
		const finder = image(FINDER_WINDOW);
		expect(
			Array.from({ length: 22 }, (_, y) => finder(left + 60, top + y)),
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

	// The four rows of the ring under the contents' black line, then the
	// border: the groove's white, two of face, the bevel's #999999.
	const BOTTOM = ["000000", "FFFFFF", "CCCCCC", "CCCCCC", "999999", "000000"];

	it("rings the contents' bottom with 8.5's four rows, as along the sides", () => {
		// The contents fill what the bar leaves, their two lines included.
		expect(doc()["--window-contents-chrome-height"].replace(/\s+/g, " ")).toBe(
			"calc( var(--window-title-bar-rows) + var(--window-border-size) + var(--window-border-size) )",
		);
		for (const h of [50, 160, 307]) {
			const model = documentWindow(60, h, false).map((row) => row[30]);
			expect(model.slice(h - 6, h), `h ${h}`).toEqual(BOTTOM);
		}
		// Figure 5-6's window, which has no header.
		const figure = image(FIGURE_5_6);
		const [fw, fh] = [208, 158];
		expect(figure(30, fh - 1)).toBe("000000");
		const model = documentWindow(fw, fh, false).map((row) => row[30]);
		expect(Array.from({ length: 6 }, (_, i) => figure(30, fh - 6 + i))).toEqual(
			model.slice(fh - 6, fh),
		);
	});

	it("draws the header strip inside the contents' frame and groove, as 8.5's Finder window", () => {
		// Rows from the border: the groove's #999999 (20), the contents'
		// black line (21), the strip's white bevel (22), eighteen of #DDDDDD,
		// its #AAAAAA bevel (41) and the black line under it (42).
		const [left, top, right, bottom] = FINDER_85_BOX;
		const [w, h] = [right - left + 1, bottom - top + 1];
		const model = documentWindow(w, h, false, { header: true });
		const at85 = image(FINDER_85);
		const narrow = image(NARROW_WINDOW);
		const column = (x: number) =>
			Array.from({ length: 23 }, (_, y) => model[20 + y][x]);
		expect(column(60)).toEqual([
			"999999",
			"000000",
			"FFFFFF",
			...Array.from({ length: 18 }, () => "DDDDDD"),
			"AAAAAA",
			"000000",
		]);
		for (const x of [60, 160])
			expect(
				Array.from({ length: 23 }, (_, y) => at85(left + x, top + 20 + y)),
				`8.5 x ${x}`,
			).toEqual(column(x));
		// 8.5's Applications window, narrower, through the same rows.
		const [ln, tn, rn, bn] = BOXES.narrowWindow;
		const modelNarrow = documentWindow(rn - ln + 1, bn - tn + 1, false, {
			header: true,
		});
		expect(
			Array.from({ length: 23 }, (_, y) => narrow(ln + 60, tn + 20 + y)),
		).toEqual(Array.from({ length: 23 }, (_, y) => modelNarrow[20 + y][60]));
		// The strip's sides, with the frame ring beside them, on a row of its
		// face: the left `000 FFF CCC CCC 999 000 FFF DDD`, the right
		// `DDD AAA 000 FFF CCC CCC 999 000`.
		const row = 30;
		const leftSide = Array.from({ length: 8 }, (_, x) => model[row][x]);
		const rightSide = Array.from(
			{ length: 8 },
			(_, x) => model[row][w - 8 + x],
		);
		expect(leftSide).toEqual(
			"000000 FFFFFF CCCCCC CCCCCC 999999 000000 FFFFFF DDDDDD".split(" "),
		);
		expect(rightSide).toEqual(
			"DDDDDD AAAAAA 000000 FFFFFF CCCCCC CCCCCC 999999 000000".split(" "),
		);
		for (let x = 0; x < 8; x++) {
			expect(at85(left + x, top + row)).toBe(leftSide[x]);
			expect(at85(left + w - 8 + x, top + row)).toBe(rightSide[x]);
		}
		// 8.5's bevel corners are the face, its top right one too (8.1's top
		// right is white).
		expect(model[22][w - 7]).toBe("DDDDDD");
		expect(at85(left + w - 7, top + 22)).toBe("DDDDDD");
		expect(model[41][6]).toBe("DDDDDD");
		expect(at85(left + 6, top + 41)).toBe("DDDDDD");
		// Under the strip the contents' bottom ring is the same four rows.
		expect(Array.from({ length: 6 }, (_, i) => model[h - 6 + i][60])).toEqual(
			BOTTOM,
		);
		for (let i = 0; i < 6; i++)
			expect(at85(left + 60, top + h - 6 + i)).toBe(BOTTOM[i]);
		// A list view's strip has no line of its own under it: the contents
		// below it take the row.
		const list = rule(".classicyWindowHeader.classicyWindowHeaderList");
		expect(list["border-bottom"]).toBe("none");
		expect(
			rule(
				".classicyWindowHeader.classicyWindowHeaderList + .classicyWindowContents.classicyWindowContentsWithHeader",
			).height,
		).toBe(
			"calc(100% - var(--window-contents-header-chrome-height) + var(--window-border-size))",
		);
	});

	it("draws the frame's and the groove's far corners as 8.5 does", () => {
		// The bevel's top right and bottom left corners and the groove's top
		// right and bottom left ones are the face (8.1 drew the groove's
		// bottom left one white), the groove's light side white along the
		// right and the bottom.
		const [left, top, right, bottom] = FINDER_85_BOX;
		const [w, h] = [right - left + 1, bottom - top + 1];
		const model = documentWindow(w, h, false, { header: true });
		const at85 = image(FINDER_85);
		const at81 = image(FINDER_81);
		const [l81, t81, r81, b81] = FINDER_81_BOX;
		const [w81, h81] = [r81 - l81 + 1, b81 - t81 + 1];
		const model81 = documentWindow(w81, h81, false, { header: true });
		const narrow = image(NARROW_WINDOW);
		const [ln, tn, rn, bn] = BOXES.narrowWindow;
		const [wn, hn] = [rn - ln + 1, bn - tn + 1];
		const modelNarrow = documentWindow(wn, hn, false, { header: true });
		for (const [x, y, label] of [
			[w - 2, 1, "bevel top right"],
			[1, h - 2, "bevel bottom left"],
			[w - 5, 20, "groove top right"],
			[4, h - 5, "groove bottom left"],
		] as const)
			expect(model[y][x], label).toBe(at85(left + x, top + y));
		expect(model[1][w - 2]).toBe("CCCCCC");
		expect(model[h - 5][4]).toBe("CCCCCC");
		expect(model81[h81 - 5][4]).toBe("CCCCCC");
		expect(at81(l81 + 4, t81 + h81 - 5)).toBe("FFFFFF");
		// The right groove column and the bottom groove row, end to end but
		// for the grow box, which runs out over the ring at the bottom right
		// (the window's scroll bars' corner, not modeled here).
		const grow = LENGTHS["--window-frame-inset-whole"] + 20;
		for (let y = 21; y < h - grow; y++)
			expect(model[y][w - 5], `right ${y}`).toBe(at85(left + w - 5, top + y));
		for (let x = 5; x < w - grow; x++)
			expect(model[h - 5][x], `bottom ${x}`).toBe(at85(left + x, top + h - 5));
		for (let y = 21; y < hn - grow; y++)
			expect(modelNarrow[y][wn - 5], `narrow right ${y}`).toBe(
				narrow(ln + wn - 5, tn + y),
			);
	});

	it("draws the control boxes as 8.5 does, pixel for pixel", () => {
		// Each a #888888 line along its top and left, an eleven-pixel #222222
		// frame, the stepped face inside it, a white line along its right and
		// bottom: the close box's line on column 4, the zoom box from R-32 to
		// R-20, the collapse box from R-16 to R-4, rows 4 to 16; the bands
		// five pixels after the close box's white line and before the zoom
		// box's line.
		for (const [file, box] of [
			[NARROW_WINDOW, BOXES.narrowWindow],
			[FINDER_85, FINDER_85_BOX],
		] as const) {
			const [left, top, right, bottom] = box;
			const [w, h] = [right - left + 1, bottom - top + 1];
			const model = documentWindow(w, h, false, { header: true, boxes: true });
			const at = image(file);
			const ranges: [number, number][] = [
				[4, 26],
				[w - 41, w - 3],
			];
			for (const [x0, x1] of ranges)
				for (let y = 4; y <= 16; y++)
					for (let x = x0; x < x1; x++)
						expect(model[y][x], `${file} ${x},${y}`).toBe(
							at(left + x, top + y),
						);
		}
		// The art's own pixels: the face 9 x 9, pressed as Figure 5-7's
		// pressed zoom box.
		const face = artTile("control-box.svg");
		expect(face.size).toEqual([9, 9]);
		expect(face.at[0]).toEqual(["FFFFFF", ...Array(8).fill("CCCCCC")]);
		expect(face.at[8]).toEqual(["CCCCCC", ...Array(8).fill("888888")]);
		const figure = image("higos8/figure-5-7-zoom-box.png");
		// Figure 5-7 is printed at twice the size in its own palette.
		const FIGURE: Record<string, string> = {
			"181818": "222222",
			"393939": "444444",
			"4A4A4A": "555555",
			"5A5A5A": "666666",
			"6B6B6B": "777777",
			"7B7B7B": "888888",
			"949494": "999999",
			A5A5A5: "AAAAAA",
			B5B5B5: "BBBBBB",
			C6C6C6: "CCCCCC",
			DEDEDE: "DDDDDD",
			EFEFEF: "EEEEEE",
			FFFFFF: "FFFFFF",
		};
		const pressedModel = canvas(13, 13);
		fill(pressedModel, 0, 0, 13, 13, "CCCCCC");
		paintBox(pressedModel, "Zoom", 0, 0, LENGTHS, true);
		const normalModel = canvas(13, 13);
		fill(normalModel, 0, 0, 13, 13, "CCCCCC");
		paintBox(normalModel, "Zoom", 0, 0);
		for (let y = 0; y < 13; y++)
			for (let x = 0; x < 13; x++) {
				expect(normalModel[y][x], `normal ${x},${y}`).toBe(
					FIGURE[figure(9 + 2 * x, 9 + 2 * y)],
				);
				expect(pressedModel[y][x], `pressed ${x},${y}`).toBe(
					FIGURE[figure(45 + 8 + 2 * x, 9 + 2 * y)],
				);
			}
	});

	it("keeps the boxes whole and their four rows of face at a larger control size", () => {
		// At a control size of 16 the bar is 24 rows (three above the boxes,
		// the boxes' sixteen, four of face, the groove's), so a box draws its
		// bottom frame row and its white line above the groove.
		const lengths = lengthsAt(16);
		expect(lengths["--window-title-bar-rows"]).toBe(24);
		const w = 120;
		const model = documentWindow(w, 80, false, { boxes: true, lengths });
		const column = Array.from({ length: 26 }, (_, y) => model[y][10]);
		// Through the close box: its line (row 4), its frame (5 and 19), the
		// white line (20), face to the groove (24) and the contents' line.
		expect(column[4]).toBe("888888");
		expect(column[5]).toBe("222222");
		expect(column[19]).toBe("222222");
		expect(column[20]).toBe("FFFFFF");
		expect(column.slice(21, 24)).toEqual(["CCCCCC", "CCCCCC", "CCCCCC"]);
		expect(column[24]).toBe("999999");
		expect(column[25]).toBe("000000");
		// The band's sixteen rows, then four of face.
		const band = Array.from({ length: 26 }, (_, y) => model[y][60]);
		expect(band.slice(4, 20)).toEqual(
			Array.from({ length: 16 }, (_, i) => (i % 2 ? "777777" : "FFFFFF")),
		);
		expect(band.slice(20, 24)).toEqual(Array(4).fill("CCCCCC"));
	});

	it("lays a window frame's title bar on the same rows, and draws a window's bevel, ring and groove", () => {
		// ClassicyWindowFrame draws a document window's chrome around its
		// body: the bar's twenty rows from the border, the bevel with its
		// face-colored far corners, and the body inside the ring and groove.
		const frameBar = rule(".classicyWindowFrame > .classicyWindowTitleBar");
		expect(frameBar["box-sizing"]).toBe("border-box");
		expect(px(frameBar.height)).toBe(20);
		expect(px(frameBar["padding-top"])).toBe(3);
		expect(frameBar["border-bottom"]).toBe("none");
		const frame = rule(".classicyWindowFrame");
		expect(frame["box-shadow"]).toBe(rule(".classicyWindow")["box-shadow"]);
		const body = rule(".classicyWindowFrame > .classicyWindowFrameBody");
		expect(body.margin).toBe(
			"0 var(--window-frame-inset-whole) var(--window-frame-inset-whole)",
		);
		expect(body.border).toBe(
			"var(--window-border-size) solid var(--color-window-border)",
		);
		expect(body["box-shadow"]).toBe(
			rule(".classicyWindow .classicyWindowContents")["box-shadow"],
		);
		const corners = rule(
			`.classicyWindowFrame::before, ${P} .classicyWindowFrame::after`,
		);
		expect(paint(corners["background-color"])).toBe("CCCCCC");
	});
});

describe("Platinum's modal dialog box (Mac OS 8.5, HIGOS8 Figures 3-2 and 3-3)", () => {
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
		// Inside the Finder alert's rings (under its twenty-row bar and the
		// line below it), and inside Figure 3-2's.
		const [left, top] = BOXES.finderAlert;
		expect(image(FINDER_ALERT)(left + 3, top + 24)).toBe(face());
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
		// In 8.5: twenty rows between the border and the line above the
		// contents, the stripes' twelve from the fourth.
		for (const [file, box] of [
			[NAV_SAVE, BOXES.navSave],
			[NAV_OPEN, BOXES.navOpen],
		] as const) {
			const at = image(file);
			const [left, top] = box;
			const column = Array.from({ length: 23 }, (_, y) =>
				at(left + 8, top + y),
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
			"calc(100% - var(--window-title-bar-rows) - var(--window-border-size) - var(--control-frame-width) - var(--control-frame-width))",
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

	it("draws the same frame as 8.5's Navigation Services dialog boxes", () => {
		for (const [file, box] of [
			[NAV_SAVE, BOXES.navSave],
			[NAV_OPEN, BOXES.navOpen],
		] as const) {
			const at = image(file);
			const [left, top, right, bottom] = box;
			const [w, h] = [right - left + 1, bottom - top + 1];
			const model = frame(w, h);
			const shown = (x: number, y: number) => at(left + x, top + y);
			for (let x = 0; x < w; x++)
				for (const y of [0, B, barHeight(), B + barHeight()])
					expect(model[y][x], `${file} ${x},${y}`).toBe(shown(x, y));
			// The contents' two rings, all four colors 8.5's.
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

describe("Platinum's title-bar stripes (Mac OS 8.5)", () => {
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
			"the Open box, left of the title",
			NAV_OPEN,
			[BOXES.navOpen[0] + 5, BOXES.navOpen[1] + 4],
			[284],
		],
		[
			"the Save box, left of the title",
			NAV_SAVE,
			[BOXES.navSave[0] + 5, BOXES.navSave[1] + 4],
			[285],
		],
		[
			"the Save box, right of the title",
			NAV_SAVE,
			[353, BOXES.navSave[1] + 4],
			[BOXES.navSave[2] - 5],
		],
		[
			"the Finder's window, after the close box",
			FINDER_WINDOW,
			[23 + 5, BOXES.finderWindow[1] + 4],
			[158],
		],
		[
			"the Finder's window, before the zoom box",
			FINDER_WINDOW,
			[270, BOXES.finderWindow[1] + 4],
			[390 - 5],
		],
	];
	it.each(cases)("draws %s's band pixel for pixel", (_, file, [left, top], [
		last,
	]) => {
		const at = image(file);
		const w = last - left + 1;
		// With the face's pixels beside it: nothing is drawn past its ends.
		const model = band(w, 12);
		const shown = crop(at, left - 2, top, w + 4, 12);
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
		// The frame ring is whole pixels under Platinum (8.5's four), and a
		// modal's title bar keeps it at its sides.
		expect(rule(".classicyWindow")["--window-frame-inset"]).toBe(
			"var(--window-frame-inset-whole)",
		);
		expect(LENGTHS["--window-frame-inset-whole"]).toBe(4);
		// 8.5's dialog boxes: the first white pixel at the border + 5, the
		// last dark one at the far border - 5.
		for (const [file, box] of [
			[NAV_SAVE, BOXES.navSave],
			[FIGURE_3_2, BOXES.figure32],
		] as const) {
			const at = image(file);
			const [left, top, right] = box;
			const inset = B + LENGTHS["--window-frame-inset-whole"];
			expect(at(left + inset, top + 4)).toBe("FFFFFF");
			expect(at(left + inset - 1, top + 4)).toBe("CCCCCC");
			expect(at(right - inset, top + 5)).toBe("777777");
			expect(at(right - inset + 1, top + 5)).toBe("CCCCCC");
		}
		// Between the bar's parts the gap is four (the base's), plus the pixel
		// of the white line a control box draws past its wrapper (8.5: five
		// pixels from the close box's white line to the first white pixel).
		expect(
			rule(
				".classicyWindow .classicyWindowTitleBar .classicyWindowControlBox + .classicyWindowTitle",
			)["margin-left"],
		).toBe("var(--window-border-size)");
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

describe("Platinum's floating window (Mac OS 8.5's Guide window; HIGOS8 Figure 5-4, Mac OS 8.1's About Help)", () => {
	const GUIDE = "mac-os-8.5/platinum-85-guide-floating-window.png";
	const GUIDE_BOX = [89, 94, 549, 394] as const;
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

	// 8.5's references show no floating window with a grow box.
	it("keeps its grow box to the corner of its scroll bars, off their arrows", () => {
		const grow = {
			...ruleOf(base, ".classicyWindow .classicyWindowResizer"),
			...rule(`${WINDOID} > .classicyWindowResizer`),
		};
		// From the window's border to the bars: the bevel, the groove, a line.
		const toBars =
			px(frame().padding) +
			px(contents().margin) +
			px(split(contents().border, " ")[0]);
		expect(toBars).toBe(3 * B);
		for (const [side, length] of [
			["right", "width"],
			["bottom", "height"],
		])
			expect(px(grow[side]) + px(grow[length])).toBe(toBars + W.scrollbarSize);
	});

	it("fits a header strip, or a status bar, and its contents in the frame", () => {
		const height = 300;
		const lengths = { ...LENGTHS, "--control-row-height": 18 };
		const length = (value: string) => px(value, lengths, height);
		const strip = rule(".classicyWindowHeader");
		// The strip's rows without its line at the bottom.
		const rows =
			length(strip.height) +
			length(strip["padding-top"]) +
			length(strip["padding-bottom"]) +
			B;
		for (const [window, barHeight] of [
			[WINDOID, W.utilityTitleBarHeight],
			[
				`${WINDOID}.classicyWindowUtilityTitled`,
				W.utilityTitleBarHeight + 2 * B,
			],
		] as const) {
			// Under a strip: the groove, the strip, the contents with one line, and
			// the groove. The strip's bottom line is the contents' top one.
			expect(rule(`${window} > .classicyWindowHeader`).margin).toBe(
				"var(--window-border-size) var(--window-border-size) 0",
			);
			const under = rule(
				`${window} > .classicyWindowHeader + .classicyWindowContents`,
			);
			expect(under["margin-top"]).toBe("0");
			expect(under["border-top"]).toBe("none");
			expect(barHeight + B + rows + B + length(under.height) + B + B).toBe(
				height,
			);
			// A list's strip has no line of its own: the contents take the row.
			const list = rule(
				`${window} > .classicyWindowHeaderList + .classicyWindowContents`,
			);
			expect(length(list.height)).toBe(length(under.height) + B);
			// Over a status bar the contents have both their lines. The bar's top
			// margin takes back their own bottom one.
			const over = rule(
				`${window} > .classicyWindowContents.classicyWindowContentsWithHeader`,
			);
			expect(barHeight + B + B + length(over.height) + B + rows + B + B).toBe(
				height,
			);
			expect(
				rule(`${window} > .classicyWindowHeader.classicyWindowHeaderStatus`)
					.margin,
			).toBe(
				"calc(var(--window-border-size) * -1) var(--window-border-size) var(--window-border-size)",
			);
		}
	});

	/**
	 * The top of a `w`-wide floating window, as the sheet draws it, down to
	 * the contents' border: a close box at the left and `rightBoxes` boxes at
	 * the right (zoom, then collapse; one is the collapse box). The boxes'
	 * insides (inside their frames) are left unpainted unless `faces`.
	 */
	const top = (
		w: number,
		rightBoxes: 1 | 2,
		{ faces = false, lengths = LENGTHS } = {},
	): Canvas => {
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
		// The bevel's far corners, the face.
		for (const pseudo of ["::before", "::after"]) {
			const corner = rule(`${WINDOID}${pseudo}`);
			const cx = "right" in corner ? w - inner - B : inner;
			const cy = "top" in corner ? inner : model.length;
			if (cy < model.length)
				fill(model, cx, cy, cx + B, cy + B, paint(corner["background-color"]));
		}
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
		const drawBox = (x: number, kind: "Close" | "Zoom" | "Collapse") => {
			const y = by + px(split(box().margin, " ")[0]);
			paintShadows(model, box()["box-shadow"], x, y, side, side);
			const own = rule(
				`${WINDOID} > .classicyWindowTitleBar .classicyWindow${kind}Box`,
			);
			expect(own.border).toBe(
				"var(--window-border-size) solid var(--package-color-gray-ramp-step2, var(--color-system-07))",
			);
			fill(model, x + B, y + B, x + B + boxSide, y + B + boxSide, "222222");
			const inner = boxSide - 2 * B;
			if (faces)
				paintBackground(
					model,
					backgroundLayers(own.background),
					null,
					x + 2 * B,
					y + 2 * B,
					inner,
					inner,
					lengths,
				);
			else
				for (let py = y + 2 * B; py < y + boxSide; py++)
					for (let qx = x + 2 * B; qx < x + boxSide; qx++) model[py][qx] = null;
		};
		drawBox(bx, "Close");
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
		drawBox(end, "Collapse");
		if (rightBoxes === 2) {
			end -= zoomGap + side;
			drawBox(end, "Zoom");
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
			lengths,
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

	it("draws 8.5's Guide window's frame, boxes and dots, pixel for pixel", () => {
		// Apple Video Player's Apple Guide window, a close box and a collapse
		// box: twelve rows inside the border, the bevel's, ten of the bar,
		// the groove's; then the contents' border.
		const [left, topRow, right] = GUIDE_BOX;
		const model = top(right - left + 1, 1, { faces: true });
		expect(model.length).toBe(1 + 1 + 10 + 1 + 1);
		compare(model, image(GUIDE), left, topRow, (shown) => shown, "Guide");
	});

	it("differs from 8.1's About Help and Figure 5-4 only where 8.5 does", () => {
		// 8.5 draws the dots' shade #777777 (8.1 #555555), the bevel's top
		// right corner the face (8.1 white) and the groove's light side white
		// (8.1 #EEEEEE); everything else is the same. The boxes' faces are
		// left out: 8.1's About Help zoom box is a vertical one.
		const allowed = (
			ours: string | null,
			theirs: string,
			x: number,
			y: number,
			w: number,
		) =>
			(ours === "777777" && theirs === "555555") ||
			(x === w - 2 && y === 1 && ours === "CCCCCC" && theirs === "FFFFFF") ||
			(ours === "FFFFFF" && theirs === "EEEEEE");
		for (const [file, box, map] of [
			[ABOUT_HELP_81, BOXES.aboutHelp81, real81],
			[FIGURE_5_4, BOXES.figure54, (shown: string) => shown],
		] as const) {
			const [left, topRow, right] = box;
			const w = right - left + 1;
			const model = top(w, 2);
			const at = image(file);
			let differ = 0;
			for (let y = 0; y < model.length; y++)
				for (let x = 0; x < w; x++) {
					const ours = model[y][x];
					if (ours === null) continue;
					const theirs = map(at(left + x, topRow + y));
					if (ours === theirs) continue;
					expect(allowed(ours, theirs, x, y, w), `${file} ${x},${y}`).toBe(
						true,
					);
					differ++;
				}
			expect(differ, file).toBeGreaterThan(0);
		}
	});

	it("draws the dots' shade #777777, whole dots only, three by three", () => {
		const layers = split(dots()["background-image"], ",");
		// The white pixel is the registered art; the shade is the theme's,
		// a column a pixel into each cell; the cell is three border widths
		// (`--window-utility-dot-cell`), not the theme's texture knobs.
		expect(layers[1]).toBe("var(--classicy-art-window-utility-texture)");
		expect(shadeOf(layers[3])).toBe("777777");
		expect(dots()["background-size"]).not.toMatch(/texture/);
		// Tiles and whole-pixel lines only: a gradient's angle (a conic or
		// radial gradient) blends its edge pixels in Firefox at 2x.
		expect(dots()["background-image"]).not.toMatch(/conic-|radial-/);
		const paintBand = (w: number, h: number, lengths = LENGTHS) => {
			const model = canvas(w, h);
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
				h,
				lengths,
			);
			return model;
		};
		// A band of any width ends on a whole dot: no white pixel in its last
		// column.
		for (const [w, whole] of [
			[9, 3],
			[10, 3],
			[11, 4],
		]) {
			const model = paintBand(w, 8);
			const white = model[0].filter((ink) => ink === "FFFFFF").length;
			const shade = model[1].filter((ink) => ink === "777777").length;
			expect([w, white, shade]).toEqual([w, whole, whole]);
		}
		// A theme file saved by 3.5 carries `utilityTitleBar.textureWidth: 4`
		// (3.5's default): the dots do not read it, so they stay 8.1's.
		const from35 = {
			...LENGTHS,
			"--utility-title-bar-texture-width": 4,
		};
		expect(paintBand(12, 6, from35)).toEqual(paintBand(12, 6));
		for (const line of paintBand(12, 6, from35))
			for (const ink of line)
				expect([null, "FFFFFF", "CCCCCC", "777777"]).toContain(ink);
	});

	it("doubles the dots with the border: two by two white, the shade beside it", () => {
		// At a border width of 2 the cell is 6: each dot a 2 x 2 white square
		// and a 2 x 2 shade down and to the right of it, touching it.
		const lengths = {
			...LENGTHS,
			"--window-border-size": 2,
			"--window-utility-dot-cell": 6,
		};
		const layers = split(dots()["background-image"], ",");
		const model = canvas(12, 12);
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
			12,
			12,
			lengths,
		);
		const F = "CCCCCC";
		const L = "FFFFFF";
		const D = "777777";
		expect(model.slice(0, 6).map((row) => row.slice(0, 6))).toEqual([
			[L, L, F, F, F, F],
			[L, L, F, F, F, F],
			[null, null, D, D, null, null],
			[null, null, D, D, null, null],
			[F, F, F, F, F, F],
			[F, F, F, F, F, F],
		]);
	});

	it("draws the frame's and the groove's far corners as 8.5 does", () => {
		const at = image(GUIDE);
		const [left, topRow, right, bottom] = GUIDE_BOX;
		// The bevel's bottom left and top right corners are the face, the
		// groove's bottom left corner the face and its light side white.
		expect(at(left + 1, bottom - 1)).toBe("CCCCCC");
		expect(at(right - 1, topRow + 1)).toBe("CCCCCC");
		expect(at(left + 2, bottom - 2)).toBe("CCCCCC");
		expect(at(left + 3, bottom - 2)).toBe("FFFFFF");
		expect(at(right - 2, bottom - 3)).toBe("FFFFFF");
		const after = rule(`${WINDOID}::after`);
		expect([after.bottom, after.left]).toEqual(["0", "0"]);
		expect(paint(after["background-color"])).toBe("CCCCCC");
		const before = rule(`${WINDOID}::before`);
		expect([before.top, before.right]).toEqual(["0", "0"]);
		expect(paint(before["background-color"])).toBe("CCCCCC");
		const model = canvas(12, 12);
		paintShadows(model, contents()["box-shadow"], 3, 3, 6, 6);
		expect(model[9][2]).toBeNull();
		expect(model[9][3]).toBe("FFFFFF");
		expect(model[8][2]).toBe("999999");
		expect(model[2][9]).toBeNull();
		expect(model[2][8]).toBe("999999");
		expect(model[3][9]).toBe("FFFFFF");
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

describe("Platinum's dialog items and title-bar parts (the review's untested parts)", () => {
	it("backs a group box's title in a dialog box with the dialog's #DDDDDD", () => {
		// A title on a window's face is backed by #CCCCCC; in a modal dialog
		// box by the dialog's face, as Date & Time's Clock Options box draws it.
		expect(paint(rule(".classicyControlGroupLegend")["background-color"])).toBe(
			"CCCCCC",
		);
		const inDialog = rule(
			".classicyWindowContentsModal .classicyControlGroupLegend",
		)["background-color"].replace(
			/^var\(--classicy-window-contents-bg, (.*)\)$/,
			"$1",
		);
		expect(paint(inDialog)).toBe("DDDDDD");
		const at = image("mac-os-8.5/date-time/85-clock-options.png");
		// The Clock Options box's face (inside its rings, x 73 on) is the
		// legend's, and so is the ground of its "Menu Bar Display Format".
		expect(at(73, 80)).toBe("DDDDDD");
		expect(at(89, 87)).toBe("DDDDDD");
	});

	it("draws a dimmed push button as Mac OS 8.5 does", () => {
		// The #DDDDDD face with no bevel, the frame #888888 and the title
		// #777777: Date & Time's dimmed Server Options button, at x 359-477,
		// y 286-305 (HIGOS8 p.23, Figure 2-3 prints the title #888888 too).
		const dimmed = rule(".classicyButton:disabled");
		expect(dimmed["box-shadow"]).toBe("none");
		const at = image("mac-os-8.5/date-time/85-date-time.png");
		expect(paint(dimmed["background-color"])).toBe(at(400, 290));
		expect(paint(dimmed["border-color"])).toBe(at(359, 295));
		expect(paint(dimmed.color)).toBe(at(421, 300));
		expect([at(400, 290), at(359, 295), at(421, 300)]).toEqual([
			"DDDDDD",
			"888888",
			"777777",
		]);
	});

	it("draws a push button's bevel as 8.5's buttons do", () => {
		// Inside the black border: the face, then white, along the top and
		// left; #AAAAAA, then #777777 beside the border, along the bottom and
		// right (the Finder alert's OK button, Standard File's buttons).
		const model = canvas(20, 20);
		fill(model, 0, 0, 20, 20, "000000");
		fill(model, B, B, 20 - B, 20 - B, "DDDDDD");
		paintShadows(model, rule(".classicyButton")["box-shadow"], B, B, 18, 18);
		const column = Array.from({ length: 20 }, (_, y) => model[y][10]);
		expect(column.slice(0, 3)).toEqual(["000000", "DDDDDD", "FFFFFF"]);
		expect(column.slice(-3)).toEqual(["AAAAAA", "777777", "000000"]);
		const [left, top] = [433, 158];
		const ok = image(FINDER_ALERT);
		// The OK button's border at y 158, the default ring around it.
		expect([0, 1, 2].map((dy) => ok(left + 10, top + dy))).toEqual([
			"000000",
			"DDDDDD",
			"FFFFFF",
		]);
		expect([0, 1, 2].map((dy) => ok(left + 10, top + 17 + dy))).toEqual([
			"AAAAAA",
			"777777",
			"000000",
		]);
	});

	it("places the proxy icon as 8.5's Finder windows do", () => {
		// The left band's dark row, then four pixels clear, the sixteen-pixel
		// icon on bar rows 3 to 18, three clear, the title's box.
		const bands =
			".classicyWindow .classicyWindowTitleBar .classicyWindowTitle";
		const icon = rule(`${bands} .classicyWindowIcon`);
		expect(icon.width).toBe("var(--icon-small-size)");
		expect(icon.height).toBe("var(--icon-small-size)");
		const [mt, , , ml] = split(icon.margin, " ").map((part) => px(part));
		const gapBefore =
			px(rule(`${bands} .classicyWindowTitleLeft`)["margin-right"]) + ml;
		const gapAfter = px(split(icon.padding, " ")[1]);
		expect([gapBefore, 16, gapAfter]).toEqual([4, 16, 3]);
		// Bar rows: the parts start on row 4 (the bar's padding), the icon a
		// row above.
		expect(3 + mt + 1).toBe(3);
		// In the 8.5 capture (border at x 7, y 25): the band's dark row ends
		// at x 158, the icon's columns are 163-178, rows 28-43.
		const at = image("mac-os-8.5/platinum-85-finder-document-window.png");
		expect(at(158, 30)).toBe("777777");
		expect([159, 160, 161, 162].map((x) => at(x, 30))).toEqual(
			Array(4).fill("CCCCCC"),
		);
		expect(158 + gapBefore + 1).toBe(163);
		expect(163 + 16 + gapAfter).toBe(182);
		// Inactive: a folder's drawn half way to white, a disk's not drawn.
		const inactive = `.classicyWindow.classicyWindow.classicyWindow.inactive > .classicyWindowTitleBar`;
		expect(rule(`${inactive} .classicyWindowIcon img`).filter).toBe(
			"invert(1) brightness(0.5) invert(1)",
		);
		expect(rule(`${inactive} .classicyWindowIconVolume`).visibility).toBe(
			"hidden",
		);
	});

	it("draws the Application Switcher palette's frame corners and shadow as 8.5 does", () => {
		// The bevel's top right and bottom left corners the face, the one-pixel
		// shadow from two pixels in (int-g finding 6), as the floating window.
		const PALETTE =
			".classicyWindow.classicyWindowUtility.classicyApplicationSwitcherPalette";
		const palette = rule(PALETTE);
		const layers = split(palette["box-shadow"], ",");
		const outer = layers.filter((layer) => !layer.startsWith("inset "));
		const model = canvas(24, 24);
		paintShadows(model, outer.join(", "), 0, 0, 20, 20);
		expect(model[1][20]).toBeNull();
		expect(model[2][20]).toBe("000000");
		expect(model[20][1]).toBeNull();
		expect(model[20][2]).toBe("000000");
		for (const pseudo of ["::before", "::after"])
			expect(paint(rule(`${PALETTE}${pseudo}`)["background-color"])).toBe(
				"CCCCCC",
			);
		const at = image("mac-os-8.5/platinum-85-switcher-horizontal.png");
		expect(at(414, 160)).toBe("CCCCCC");
		expect(at(319, 205)).toBe("CCCCCC");
	});
});

// The 8.5 audit's A8 (the re-review's finding 2): dialog and alert text in
// the one-pixel strikes, on whole-pixel lines, Mac OS 8.5's Put Away alert's.
describe("Platinum's dialog and alert text (Mac OS 8.5, A8)", () => {
	const text = {
		...LENGTHS,
		"--chrome-text-font-size": 12,
		"--chrome-text-small-font-size": 10,
	};

	it("draws a modal's contents in the chrome face and size, a layer of its own", () => {
		const contents = rule(".classicyWindow .classicyWindowContentsModal");
		expect(contents["--ui-font"]).toBe("var(--ui-font-chrome)");
		expect(contents["--ui-font-size"]).toBe("var(--chrome-text-font-size)");
		expect(contents["font-family"]).toBe(
			"var(--ui-font-chrome, var(--ui-font)), sans-serif",
		);
		expect(contents["font-size"]).toBe("var(--chrome-text-font-size)");
		expect(contents["-webkit-font-smoothing"]).toBe(
			"var(--ui-font-chrome-smoothing, antialiased)",
		);
		// In an opaque layer Chromium drew the strike with LCD fringes.
		expect(contents["will-change"]).toBe("transform");
	});

	it("lays a field's text and a dialog's prompt on whole lines in every browser (finding 11)", () => {
		// The browsers' own field size (13.33 px) scaled the strike and laid
		// the field a pixel apart; the base prompt's 1.2 em was 14.4 px.
		expect(rule(".classicyInput")["font-size"]).toBe("var(--ui-font-size)");
		expect(
			rule(".classicyWindow .classicyInputDialogPrompt")["line-height"],
		).toBe("normal");
	});

	it("lays an alert's message on 16-row lines and its informative text in Geneva 10 on 13", () => {
		const label = rule(".classicyWindow .classicyAlert .classicyAlertLabel");
		expect(px(label["line-height"], text)).toBe(16);
		const message = rule(
			".classicyWindow .classicyAlert .classicyAlertMessage",
		);
		expect(message["font-family"]).toBe(
			"var(--ui-font-chrome-small, var(--ui-font)), sans-serif",
		);
		expect(message["font-size"]).toBe("var(--chrome-text-small-font-size)");
		expect(px(message["line-height"], text)).toBe(13);
		expect(message["-webkit-font-smoothing"]).toBe(
			"var(--ui-font-chrome-small-smoothing, antialiased)",
		);
		// 8.5's Put Away alert: its message's two lines 16 rows apart.
		const alert = rule(".classicyWindow .classicyAlert");
		expect(alert["font-size"]).toBe("var(--chrome-text-font-size)");
	});
});

describe("Platinum's window titles in Charcoal 12 (Mac OS 8.1 and 8.5)", () => {
	// Measured in Chromium: in the window's opaque layer the strike's
	// whole-pixel squares were drawn with subpixel (LCD) fringes, #3F0C00,
	// #000C3F and their tints beside the black; in a layer of its own (a
	// transparent one) the title is the ink and the face alone, as Firefox
	// draws it.
	const titleRules = lazy(() =>
		[...flat.matchAll(/\n([^\n{]*\.classicyWindowTitleText) \{\n([^}]*)\}/g)]
			.map(([, selector, body]) => ({ selector, body }))
			.filter(({ body }) => body.includes("--ui-font-chrome")),
	);

	it("draws each title in the chrome face, a layer of its own", () => {
		expect(titleRules().length).toBeGreaterThan(0);
		for (const { selector, body } of titleRules()) {
			expect(body, selector).toMatch(/will-change: transform/);
			// A floating window's title (the Application Switcher's palette)
			// is the small chrome face, Geneva 10 bold (re-review finding 6);
			// every other title Charcoal 12.
			const small = /--ui-font-chrome-small/.test(body) ? "-small" : "";
			expect(body, selector).toMatch(
				new RegExp(`font-size: var\\(--chrome-text${small}-font-size\\)`),
			);
			expect(body, selector).toMatch(
				new RegExp(
					`-webkit-font-smoothing: var\\(--ui-font-chrome${small}-smoothing, antialiased\\)`,
				),
			);
		}
		expect(
			titleRules().filter(({ body }) => /--ui-font-chrome-small/.test(body))
				.length,
		).toBeGreaterThan(0);
	});
});

// Re-review findings 5 and 9: the inactive document window, as Mac OS 8.5
// draws its Finder window behind the front one (true color, the
// Applications window's border box from x 7, y 25) and 8.1 (the same window
// on the 9500, true color): the compiled inactive rules laid on each.
describe("Platinum's inactive document window (Mac OS 8.1's and 8.5's Finder windows behind the front one)", () => {
	const INACTIVE_85 = "mac-os-8.5/platinum-85-finder-inactive-window.png";
	const INACTIVE_81 = "mac-os-8.1/platinum-81-finder-inactive-window-9500.png";
	const [LEFT, TOP, RIGHT] = [7, 25, 405];
	const I = ".classicyWindow.classicyWindow.classicyWindow.inactive";
	const win = lazy(() => rule(I));
	const header = lazy(() => rule(`${I} > .classicyWindowHeader`));
	const DOC =
		".classicyWindow:not(.classicyWindowModal):not(.classicyWindowUtility):not(.classicyWindowPopup)";
	const barRows = () =>
		px(rule(`${DOC} > .classicyWindowTitleBar`).height, LENGTHS);
	const headerRows = () => {
		const strip = rule(".classicyWindowHeader");
		return (
			px(strip.height) +
			px(strip["padding-top"]) +
			px(strip["padding-bottom"]) +
			2 * B
		);
	};

	/**
	 * The column through the bar and the header strip, from the border: the
	 * #555555 border, the bar's flat face (no bevel, no stripes: those are
	 * the active window's alone), then the strip between its lines.
	 */
	const column = (headerFace: string) => [
		paint(win()["border-color"]),
		...Array.from({ length: barRows() }, () =>
			paint(win()["background-color"]),
		),
		paint(header()["border-color"]),
		...Array.from({ length: headerRows() - 2 * B }, () => headerFace),
		paint(header()["border-color"]),
		"FFFFFF",
	];

	it("draws the border, the flat bar and the header strip as 8.5 does, row for row", () => {
		expect(win()["border-color"]).toBe(
			"var(--package-color-gray-ramp-step5, var(--color-system-06))",
		);
		const expected = column(paint(header()["background-color"]) as string);
		expect(expected[0]).toBe("555555");
		expect(expected[1]).toBe("DDDDDD");
		expect(expected[barRows() + 2]).toBe("EEEEEE");
		const at85 = image(INACTIVE_85);
		for (const x of [60, 100, 350])
			expect(
				Array.from({ length: expected.length }, (_, y) => at85(x, TOP + y)),
				`x ${x}`,
			).toEqual(expected);
		// No bevel, stripes or corner squares: the bar's shadow is gone and
		// the stripes are drawn only for the active window.
		expect(rule(`${I} > .classicyWindowTitleBar`)["box-shadow"]).toBe("none");
		expect(win()["box-shadow"]).not.toContain("inset");
		// Every rule that lays the stripes' art is an active window's, an
		// alert's (always active) or the store-free window frame's.
		const stripeSelectors = [...flat.matchAll(/\n([^{}\n]+) \{\n([^}]*)\}/g)]
			.filter(([, , body]) => body.includes("--classicy-art-window-stripes"))
			.flatMap(([, selector]) => split(selector, ","));
		expect(stripeSelectors.length).toBeGreaterThan(0);
		for (const selector of stripeSelectors)
			expect(selector).toMatch(
				/:where\(\.classicyWindow\)\.active|classicyAlertMovableWindow|\.classicyWindowFrame /,
			);
	});

	it("differs from 8.1 only in the header strip's face (8.1's #DDDDDD)", () => {
		const at81 = image(INACTIVE_81);
		const expected81 = column("DDDDDD");
		expect(
			Array.from({ length: expected81.length }, (_, y) => at81(60, TOP + y)),
		).toEqual(expected81);
	});

	it("rings the sides with the flat face between the #555555 border and the contents' line", () => {
		// Left: border, the four rows of the ring, the contents' line.
		const contents = rule(`${I} > .classicyWindowContents`);
		const ring = LENGTHS["--window-frame-inset-whole"];
		const left = [
			paint(win()["border-color"]),
			...Array.from({ length: ring }, () => paint(win()["background-color"])),
			paint(contents["border-color"]),
		];
		expect(contents["box-shadow"]).toBe("none");
		// The Applications window at y 200, and the Macintosh HD window
		// behind the Applications window of NARROW_WINDOW at y 400.
		for (const [file, y] of [
			[INACTIVE_85, 200],
			[NARROW_WINDOW, 400],
		] as const) {
			const at = image(file);
			expect(
				Array.from({ length: left.length }, (_, x) => at(LEFT + x, y)),
				file,
			).toEqual(left);
		}
	});

	it("draws the drop shadow #555555 from two pixels in", () => {
		const w = RIGHT - LEFT + 1;
		const model = canvas(w + 3 * B, 300);
		paintShadows(model, win()["box-shadow"], 0, 0, w, 200);
		const at85 = image(INACTIVE_85);
		// The column right of the border: clear on its first two rows, the
		// shadow below; and the shadow's own pixels against 8.5's.
		expect(model[0][w]).toBeNull();
		expect(model[2 * B][w]).toBe("555555");
		expect(model[175][w]).toBe("555555");
		expect(at85(RIGHT + 1, TOP + 175)).toBe(model[175][w]);
		expect(at85(RIGHT + 1, TOP)).not.toBe("555555");
	});

	it("draws the title #777777 (8.5's; 8.1's #6E6E6E)", () => {
		const title = rule(
			`${I} > .classicyWindowTitleBar .classicyWindowTitleText`,
		);
		expect(paint(title.color)).toBe("777777");
		const inks = (file: string) => {
			const at = image(file);
			const seen = new Set<string>();
			for (let y = TOP + 3; y < TOP + 19; y++)
				for (let x = 150; x < 280; x++) seen.add(at(x, y));
			return seen;
		};
		expect(inks(INACTIVE_85)).toContain("777777");
		expect(inks(INACTIVE_85)).not.toContain("000000");
		expect(inks(INACTIVE_81)).toContain("6E6E6E");
	});

	it("draws the scroll bars as an empty #EEEEEE track between unbroken #555555 lines, with no thumb", () => {
		const track = rule(
			".classicyScrollBarVertical.inactive .classicyScrollBarArrow, " +
				`${P} .classicyScrollBarVertical.inactive .classicyScrollBarArrowStart, ` +
				`${P} .classicyScrollBarVertical.inactive .classicyScrollBarArrowEnd, ` +
				`${P} .classicyScrollBarVertical.inactive .classicyScrollBarTrack`,
		);
		const parts = rule(
			".classicyScrollBar.inactive .classicyScrollBarArrow, " +
				`${P} .classicyScrollBar.inactive .classicyScrollBarArrowStart, ` +
				`${P} .classicyScrollBar.inactive .classicyScrollBarArrowEnd, ` +
				`${P} .classicyScrollBar.inactive .classicyScrollBarTrack`,
		);
		// The borders keep their widths but draw nothing: two colors meeting
		// on a border's corner were split and blended (#A1A1A1).
		expect(parts["border-color"]).toBe("transparent");
		expect(track["background-clip"]).toBe("border-box");
		expect(track["background-origin"]).toBe("border-box");
		expect(
			rule(".classicyScrollBar.inactive .classicyScrollBarThumb").visibility,
		).toBe("hidden");
		// 8.5's bar, x 385 to 400 at row 200, and an arrow's corner rows: the
		// same column pattern on every row, no blended pixel.
		const [x0, width] = [385, 16];
		const layers = backgroundLayers(
			track.background.replace(/, var\(--color-system-01\)$/, ""),
		);
		const ground = paint("var(--color-system-01)");
		const at85 = image(INACTIVE_85);
		for (const height of [1, 15]) {
			const model = canvas(width, height);
			paintBackground(model, layers, ground, 0, 0, width, height);
			for (let y = 0; y < height; y++)
				expect(model[y], `row ${y} of ${height}`).toEqual([
					"555555",
					...Array.from({ length: width - 2 }, () => "EEEEEE"),
					"555555",
				]);
		}
		const model = canvas(width, 1);
		paintBackground(model, layers, ground, 0, 0, width, 1);
		for (const y of [100, 140, 200, 300])
			expect(
				Array.from({ length: width }, (_, x) => at85(x0 + x, y)),
				`8.5 row ${y}`,
			).toEqual(model[0]);
	});

	it("draws the horizontal bar the same way across, its lines along its top and bottom (finding 3)", () => {
		const track = rule(
			".classicyScrollBarHorizontal.inactive .classicyScrollBarArrow, " +
				`${P} .classicyScrollBarHorizontal.inactive .classicyScrollBarArrowStart, ` +
				`${P} .classicyScrollBarHorizontal.inactive .classicyScrollBarArrowEnd, ` +
				`${P} .classicyScrollBarHorizontal.inactive .classicyScrollBarTrack`,
		);
		expect(track["background-clip"]).toBe("border-box");
		expect(track["background-origin"]).toBe("border-box");
		// 8.5's horizontal bar, rows 314 to 329, the same column at every x;
		// laid as columns (a vertical bar's lines), it is not.
		const [y0, height] = [314, 16];
		const layers = backgroundLayers(
			track.background.replace(/, var\(--color-system-01\)$/, ""),
		);
		const ground = paint("var(--color-system-01)");
		const at85 = image(INACTIVE_85);
		for (const width of [1, 15, 120]) {
			const model = canvas(width, height);
			paintBackground(model, layers, ground, 0, 0, width, height);
			const column = Array.from({ length: height }, (_, y) => model[y][0]);
			expect(column, `width ${width}`).toEqual([
				"555555",
				...Array.from({ length: height - 2 }, () => "EEEEEE"),
				"555555",
			]);
			for (let x = 0; x < width; x++)
				expect(Array.from({ length: height }, (_, y) => model[y][x])).toEqual(
					column,
				);
			for (const x of [20, 70, 120])
				expect(
					Array.from({ length: height }, (_, y) => at85(x, y0 + y)),
					`8.5 column ${x}`,
				).toEqual(column);
		}
	});

	it("drops the frame's corner squares and draws the header's text #777777 (finding 3)", () => {
		expect(rule(`${I}::before, ${P} ${I}::after`).content).toBe("none");
		const header = rule(`${I} > .classicyWindowHeader`);
		expect(paint(header.color)).toBe("777777");
		expect(paint(header["background-color"])).toBe("EEEEEE");
		// 8.5's inactive header holds #777777 text and no black.
		const at85 = image(INACTIVE_85);
		const inks = new Set<string>();
		for (let y = TOP + 22; y < TOP + 41; y++)
			for (let x = LEFT + 10; x < RIGHT - 10; x++) inks.add(at85(x, y));
		expect(inks).toContain("777777");
		expect(inks).not.toContain("000000");
		// The proxy icon shifts with the title (the base title bar's snap,
		// set on the title area).
		const icon = ruleOf(
			base,
			".classicyWindow .classicyWindowTitleBar .classicyWindowIcon",
		);
		expect(icon.position).toBe("relative");
		expect(icon.left).toBe("var(--classicy-title-snap, 0)");
	});

	it("fades the placard bar, a rule of the package's own (the base draws no inactive look)", () => {
		expect(rule(".classicyWindowPlacardBarDimmed").opacity).toBe("0.6");
		expect(() => ruleOf(base, ".classicyWindowPlacardBarDimmed")).toThrow(
			/no rule/,
		);
	});

	it("grays the grip's edges and a framed window's frame, rules of the package's own (finding 6)", () => {
		const grip = rule(".classicyWindow .classicyWindowResizerDimmed::before");
		expect(grip["border-top"]).toBe(
			"var(--window-border-size) solid var(--color-system-05)",
		);
		expect(grip["border-left"]).toBe(
			"var(--window-border-size) solid var(--color-system-05)",
		);
		expect(grip["box-shadow"]).toBe("none");
		// A grip in another corner (a package's layout, the Storybook mirrored
		// package's) grays its moved edges too.
		for (const [edge, side] of [
			["left", "right"],
			["top", "bottom"],
		])
			expect(
				ruleOf(
					flat,
					`${P}[data-classicy-grow-box*=${edge}] .classicyWindow .classicyWindowResizerDimmed::before`,
				)[`border-${side}-color`],
			).toBe("var(--color-system-05)");
		expect(rule(".classicyWindowContentsFramedDimmed")["border-color"]).toBe(
			"var(--color-system-05)",
		);
		for (const selector of [
			".classicyWindowContentsFramedDimmed",
			".classicyWindow .classicyWindowResizerDimmed::before",
		])
			expect(() => ruleOf(base, selector), selector).toThrow(/no rule/);
	});

	it("leaves the arrow under the grow box's line what is pressed there", () => {
		// The line lies on the last column of the right arrow, whose own it is.
		expect(
			ruleOf(base, ".classicyWindow .classicyWindowResizer::before").left,
		).toBe("calc(var(--window-border-size) * -1)");
		expect(rule(".classicyWindow .classicyWindowResizer::before")).toEqual({
			"pointer-events": "none",
		});
	});

	it("draws the grow box flat, the bars' #555555 lines along its top and left", () => {
		const grow = rule(`${I} > .classicyWindowResizer`);
		expect(paint(grow["background-color"])).toBe("DDDDDD");
		expect(grow["background-image"]).toBe("none");
		expect(
			paint(rule(`${I} > .classicyWindowResizer::before`)["border-color"]),
		).toBe("555555");
		// 8.5: the box below the vertical bar, x 386 to 400, y 315 to 329.
		const at85 = image(INACTIVE_85);
		expect(at85(392, 314)).toBe("555555");
		expect(at85(385, 320)).toBe("555555");
		for (const [x, y] of [
			[386, 315],
			[392, 320],
			[400, 329],
		])
			expect(at85(x, y)).toBe("DDDDDD");
	});
});

// Re-review findings 1 and 14, and the screen menu bar as Mac OS 8.1 and 8.5
// draw it: twenty rows, row 0 white, the face, row 18 #999999, row 19
// black, a white left column and a #999999 right one, the screen's rounded
// corners over its ends, an open title highlighted over rows 0 to 18 and
// its pull-down hanging from the bar's black row.
describe("Platinum's screen menu bar (Mac OS 8.1 and 8.5)", () => {
	const BAR = ".classicyDesktopMenu";
	const TITLE = `${BAR} > .classicyMenuItem:not(.classicyDesktopMenuApple), ${P} ${BAR} > .classicyMenuItemBalloonAnchor > .classicyMenuItem:not(.classicyDesktopMenuApple)`;
	const KNOBS = platinum.defaults.measurements.menuBar as Record<
		string,
		number
	>;
	const lengths = {
		...LENGTHS,
		"--menu-bar-height": W.controlSize + KNOBS.bandBorders * W.borderSize,
		"--menu-bar-title-gap": KNOBS.titleGap,
		"--menu-bar-title-inset": KNOBS.titleInset,
	};
	const bar = lazy(() => rule(BAR));
	const titleRule = (suffix: string) =>
		rule(
			split(TITLE, ",")
				.map((selector) => `${selector.trim()}${suffix}`)
				.join(", ")
				.replace(
					/^\.classicyDesktop\[data-classicy-appearance=platinum\] /,
					"",
				),
		);

	/** A background shorthand painted on a box, its positions and sizes `%` of it. */
	const paintLayers = (
		c: Canvas,
		value: string,
		w: number,
		h: number,
		x0 = 0,
	) => {
		const layers = split(value, ",");
		const ground = paint(layers[layers.length - 1]);
		fill(c, x0, 0, x0 + w, h, ground);
		for (const layer of layers.slice(0, -1).reverse()) {
			const m = /^linear-gradient\((.+?), \1\) (.+) no-repeat$/.exec(layer);
			if (!m) throw new Error(`not a pixel layer: ${layer}`);
			const [place, size] = split(m[2], "/");
			const [lw, lh] = split(size, " ").map((part, i) =>
				px(part, lengths, i ? h : w),
			);
			const [px0, py0] = split(place, " ").map((part, i) => {
				const box = i ? h - lh : w - lw;
				return px(part.replace(/100%/g, String(box)), lengths);
			});
			fill(c, x0 + px0, py0, x0 + px0 + lw, py0 + lh, paint(m[1]));
		}
	};

	it("is twenty rows: the band the control size and eight border widths, its last row black", () => {
		expect(lengths["--menu-bar-height"]).toBe(20);
		expect(bar().height).toBe("var(--menu-bar-height)");
		expect(bar()["box-sizing"]).toBe("border-box");
		expect(bar()["border-bottom"]).toBe(
			"var(--window-border-size) solid var(--color-black)",
		);
	});

	it("draws 8.5's rows, columns and rounded corners, pixel for pixel", () => {
		const [w, h] = [640, 20];
		const model = canvas(w, h);
		// The background in the padding box; the border's black row under it.
		paintLayers(model, bar().background, w, h - B);
		fill(model, 0, h - B, w, h, "000000");
		const at85 = image("mac-os-8.5/platinum-85-finder-document-window.png");
		const at81 = image(
			"mac-os-8.1/platinum-81-finder-document-window-9500.png",
		);
		// Where 8.5's bar holds no title, clock or application menu.
		for (const [from, to] of [
			[0, 16],
			[250, 430],
			[628, 640],
		])
			for (let y = 0; y < h; y++)
				for (let x = from; x < to; x++)
					expect(model[y][x], `${x}, ${y}`).toBe(at85(x, y));
		// A column of the face: white, the face, #999999, black.
		expect(Array.from({ length: h }, (_, y) => model[y][300])).toEqual([
			"FFFFFF",
			...Array.from({ length: 17 }, () => "DDDDDD"),
			"999999",
			"000000",
		]);
		// 8.1's corners are 8.5's, but for the right one's two #222222
		// pixels, black on 8.1.
		for (let y = 0; y < 9; y++)
			for (let x = 0; x < 10; x++) expect(at81(x, y)).toBe(model[y][x]);
		expect(model[0][635]).toBe("222222");
		expect(at81(635, 0)).toBe("000000");
	});

	it("hangs a pull-down from the bar's last row, its frame's top border the bar's black line", () => {
		// A title fills the bar's padding box (its p a full-height box), so
		// the wrapper, the p's next flex line, starts on the bar's last row.
		const p = titleRule(" > p");
		expect(p["align-self"]).toBe("stretch");
		expect(p["box-sizing"]).toBe("border-box");
		expect(p.height).toBe("100%");
		expect(p.margin).toBe("0");
		const top = lengths["--menu-bar-height"] - B;
		expect(top).toBe(19);
		const at85 = image("mac-os-8.5/platinum-85-edit-menu.png");
		// 8.5's open Edit menu: row 19 black across the pull-down's top,
		// its white bevel on row 20.
		expect(at85(120, 19)).toBe("000000");
		expect(at85(120, 20)).toBe("FFFFFF");
		// The caps three rows down a line an em tall: rows 5 to 13.
		expect(p["padding-top"]).toBe("var(--control-bevel-md)");
		expect(p["line-height"]).toBe("var(--chrome-text-font-size)");
	});

	it("highlights an open title's box over the bar's face rows, as 8.5's File and Edit", () => {
		const open = rule(
			`${BAR} > .classicyMenuItem.open, ${P} ${BAR} > .classicyMenuItemBalloonAnchor > .classicyMenuItem.open`,
		);
		expect(open["box-shadow"]).toBe("none");
		// No highlight drawn outside the title's box (8.1's ::before, nine
		// pixels either side, collided with the Application menu's grip:
		// the re-review's finding 9), and so no layer to stack it under.
		expect(() => titleRule(".open::before")).toThrow(/no rule/);
		expect(titleRule("")).not.toHaveProperty("isolation");
		const title = titleRule("");
		expect(title.padding).toBe(
			"0 calc(var(--menu-bar-title-gap) - var(--menu-bar-title-inset)) 0 var(--menu-bar-title-inset)",
		);
		// File's pen at 43 and its advance 22: the box 37-71 (8.5).
		const [pen, advance] = [43, 22];
		const left = pen - lengths["--menu-bar-title-inset"];
		const right =
			pen +
			advance +
			lengths["--menu-bar-title-gap"] -
			lengths["--menu-bar-title-inset"];
		expect([left, right - 1]).toEqual([37, 71]);
		const rows = 19;
		const model = canvas(640, rows);
		paintLayers(model, open.background, right - left, rows, left);
		const at85 = image("mac-os-8.5/platinum-85-file-title-open.png");
		for (const x of [left, left + 3, pen, right - 1])
			expect(
				Array.from({ length: rows }, (_, y) => at85(x, y)),
				`x ${x}`,
			).toEqual(Array.from({ length: rows }, (_, y) => model[y][x]));
		// The face either side: no highlight past the box.
		expect(at85(left - 1, 2)).not.toBe("333399");
		expect(at85(right, 2)).not.toBe("333399");
		const edit = image(
			"mac-os-8.5/platinum-85-edit-title-open-under-alert.png",
		);
		expect([edit(71, 2), edit(72, 2), edit(108, 2), edit(109, 2)]).toEqual([
			"DDDDDD",
			"333399",
			"333399",
			"DDDDDD",
		]);
		// The pull-down's left border under the box's left column (8.5: x 37
		// on row 20), and, flipped, its right border under the box's right
		// column: the pull-down hangs from the title's content box, so it is
		// moved by the pen's inset left, or the trailing room right.
		expect(at85(left, 20)).toBe("000000");
		expect(
			titleRule(" > .classicyMenuWrapper > .classicySubMenu")["margin-left"],
		).toBe("calc(var(--menu-bar-title-inset) * -1)");
		const flipped = titleRule(
			" > .classicyMenuWrapper > .classicySubMenu.classicySubMenuFlipLeft",
		);
		expect(flipped["margin-left"]).toBe("0");
		expect(flipped["margin-right"]).toBe(
			"calc((var(--menu-bar-title-gap) - var(--menu-bar-title-inset)) * -1)",
		);
	});

	it("highlights the open Application menu's title as every title, its text white (finding 9)", () => {
		// 8.5 (`platinum-85-appmenu-order.png`): the open title's box
		// highlighted, three rows, white text. The title is a bar title, so
		// the bar's `.open` box highlight is its own; nothing of the
		// Application menu's paints a background or a ::before over it.
		const switcherRules = [
			...flat.matchAll(
				/\n([^\n{}]*classicyDesktopMenuAppSwitcher[^\n{}]*) \{\n([^}]*)\}/g,
			),
		];
		expect(switcherRules.length).toBeGreaterThan(0);
		for (const [, selector, body] of switcherRules) {
			if (/Grip/.test(selector)) continue;
			expect(selector, selector).not.toMatch(/::?before/);
			expect(body, selector).not.toMatch(/(^|\n)background(-color)?:/);
		}
		const open = rule(
			`${BAR} > .classicyMenuItem.open, ${P} ${BAR} > .classicyMenuItemBalloonAnchor > .classicyMenuItem.open`,
		);
		expect(open.background).toContain("var(--color-theme-05)");
		// The base sheet's open title draws its text white; the package's
		// dimmed-but-open title too.
		const baseMenu = compiled(
			path.join(
				CORE_SRC,
				"SystemFolder/SystemResources/Menu/ClassicyMenu.scss",
			),
		);
		expect(ruleOf(baseMenu, ":where(.classicyMenuItem).open").color).toBe(
			"var(--color-white)",
		);
		const at85 = image("mac-os-8.5/platinum-85-appmenu-order.png");
		expect([at85(625, 0), at85(625, 5), at85(625, 18)]).toEqual([
			"6666CC",
			"333399",
			"000088",
		]);
	});

	it("lays the apple on columns 17 to 28 of the box 9 to 36, square-cornered bar (finding 3)", () => {
		const APPLE = `${BAR} > .classicyDesktopMenuApple, ${P} ${BAR} > .classicyMenuItemBalloonAnchor > .classicyDesktopMenuApple`;
		const apple = rule(APPLE);
		expect(apple.padding).toBe(
			"0 var(--menu-bar-apple-title-end) 0 var(--menu-bar-apple-title-start)",
		);
		const barLeft = px(rule(BAR)["padding-left"], {
			...lengths,
			"--menu-first-title-left":
				platinum.defaults.measurements.menu.firstTitleLeft,
		});
		const cell = platinum.defaults.measurements.menu.imageSize;
		const [start, end] = [KNOBS.appleTitleStart, KNOBS.appleTitleEnd];
		// The apple, 12 wide, centered in a small icon's cell.
		expect(barLeft + start + (cell - 12) / 2).toBe(17);
		expect(barLeft + start + (cell - 12) / 2 + 12 - 1).toBe(28);
		expect(barLeft + start + cell + end - 1).toBe(36);
		const at85 = image("mac-os-8.5/platinum-85-apple-menu.png");
		expect([at85(8, 1), at85(9, 1), at85(36, 1), at85(37, 1)]).toEqual([
			"DDDDDD",
			"333399",
			"333399",
			"DDDDDD",
		]);
		const img = rule(
			`${BAR} > .classicyDesktopMenuApple > p > img, ${P} ${BAR} > .classicyMenuItemBalloonAnchor > .classicyDesktopMenuApple > p > img`,
		);
		expect([img.width, img.height]).toEqual([
			"var(--menu-image-size)",
			"var(--menu-image-size)",
		]);
		expect(img["object-fit"]).toBe("scale-down");
		expect(rule(BAR)["border-radius"]).toBe("0");
	});
});

// Re-review finding 14 (M03, M04): every Platinum title bar takes
// `--window-title-bar-rows`, the modal's and a collapsed window's included,
// so a larger control size (the movable modal's scenario) grows them all.
describe("Platinum's title bars at any control size", () => {
	it("sizes the document bar, the modal bar and a collapsed window by the rows derivation", () => {
		const DOC =
			".classicyWindow:not(.classicyWindowModal):not(.classicyWindowUtility):not(.classicyWindowPopup)";
		expect(rule(`${DOC} > .classicyWindowTitleBar`).height).toBe(
			"var(--window-title-bar-rows)",
		);
		expect(rule(`${DOC}.collapsed`).height).toBe(
			"var(--window-title-bar-rows)",
		);
		expect(rule(".classicyWindow .classicyWindowTitleBarModal").height).toBe(
			"var(--window-title-bar-rows)",
		);
		expect(
			rule(".classicyWindow .classicyWindowContentsModal").height,
		).toContain("var(--window-title-bar-rows)");
		// At Control Size 16 the rows are 24, so the 16-pixel boxes keep their
		// four rows of face and the groove under them.
		const at16 = lengthsAt(16);
		expect(at16["--window-title-bar-rows"]).toBe(24);
		expect(
			px(rule(".classicyWindow .classicyWindowTitleBarModal").height, at16),
		).toBe(24);
	});
});

// Re-review finding 14: parts of the earlier fix that no test pinned.
describe("Platinum's chrome: the parts the re-review found unpinned", () => {
	const SIDE =
		".classicyWindow.classicyWindowUtility.classicyWindowUtilitySide.classicyWindowUtilitySide";
	const SIDE_BAR = `${SIDE} > .classicyWindowTitleBar`;

	it("shifts every window onto the device grid by the hook's margins (base sheet, M20)", () => {
		const snap = ruleOf(base, ".classicyWindow.classicyWindow");
		expect(snap["margin-left"]).toBe("var(--classicy-window-snap-x, 0)");
		expect(snap["margin-top"]).toBe("var(--classicy-window-snap-y, 0)");
	});

	it("rings a push button for the keyboard's focus only (M21)", () => {
		const button = readFileSync(
			path.join(
				CORE_SRC,
				"SystemFolder/SystemResources/Button/ClassicyButton.scss",
			),
			"utf8",
		);
		expect(button).toMatch(/&:focus-visible \{\n\s+outline:/);
		expect(button).not.toMatch(/&:focus \{/);
	});

	it("draws menus in the chrome face, each bar title in a layer of its own (M28, M29)", () => {
		const menus = rule(".classicyMenuWrapper");
		expect(menus["font-family"]).toBe(
			"var(--ui-font-chrome, var(--ui-font)), sans-serif",
		);
		expect(menus["font-size"]).toBe("var(--chrome-text-font-size)");
		expect(menus["-webkit-font-smoothing"]).toBe(
			"var(--ui-font-chrome-smoothing, antialiased)",
		);
		expect(
			rule(".classicyMenuWrapper .classicyMenuItem > p")["will-change"],
		).toBe("transform");
	});

	it("condenses a long title a pixel an advance, and centers a title on the bar (M35, M36)", () => {
		const title =
			".classicyWindow .classicyWindowTitleBar .classicyWindowTitle";
		expect(
			rule(`${title} .classicyWindowTitleCondensed > p`)["letter-spacing"],
		).toBe("calc(var(--window-border-size) * -1)");
		expect(rule(`${title} .classicyWindowTitleLeft`)["flex-basis"]).toMatch(
			/^calc\(\s*var\(--classicy-title-bar-lead, 0\) \*/,
		);
		expect(rule(`${title} .classicyWindowTitleRight`)["flex-basis"]).toMatch(
			/^calc\(\s*var\(--classicy-title-bar-trail, 0\) \*/,
		);
	});

	it("draws the proxy icon and the apple a pixel a pixel at any scale (finding 7)", () => {
		expect(
			rule(
				".classicyWindow .classicyWindowTitleBar .classicyWindowTitle .classicyWindowIcon",
			)["image-rendering"],
		).toBe("pixelated");
		expect(
			rule(
				".classicyDesktopMenu > .classicyDesktopMenuApple > p > img, " +
					`${P} .classicyDesktopMenu > .classicyMenuItemBalloonAnchor > .classicyDesktopMenuApple > p > img`,
			)["image-rendering"],
		).toBe("pixelated");
	});

	it("draws the horizontal palette's bar ten columns wide, its collapse glyph turned down it (M33, M34)", () => {
		const bar = rule(SIDE_BAR);
		expect(px(bar.width)).toBe(W.utilityTitleBarHeight);
		expect(px(bar["min-width"])).toBe(10);
		const glyph = rule(`${SIDE_BAR} .classicyWindowCollapseBox`).background;
		// Down the box: two one-pixel columns the box's height.
		expect(glyph).toContain(
			"calc(var(--window-utility-control-box-glyph-inset) - var(--control-frame-width)) 0/var(--window-border-size) 100% no-repeat",
		);
		expect(glyph).toContain(
			"var(--window-utility-control-box-glyph-inset) 0/var(--window-border-size) 100% no-repeat",
		);
	});

	it("keeps the contents' four lines where the bar and a header are beside them", () => {
		const SIDE = SIDE_BAR.slice(0, SIDE_BAR.indexOf(" > "));
		const own = rule(
			".classicyWindow.classicyWindowUtility > .classicyWindowContents",
		);
		const beside = rule(
			`${SIDE} > .classicyWindowHeader + .classicyWindowContents`,
		);
		expect(beside).toEqual({ ...own, height: "auto" });
		// Only there: the Application Switcher's contents have no lines of their
		// own, and a rule for every side-titled window gave it a second frame.
		expect(rule(`${SIDE} > .classicyWindowContents`)).toEqual({
			height: "auto",
		});
		expect(rule(`${SIDE} > .classicyWindowHeader`)).toEqual({ margin: "0" });
	});

	it("draws any side-titled utility window as the palette's", () => {
		// Every rule that sizes a side bar, by the class alone.
		const selectors = [...flat.matchAll(/\n([^\n{}]+) \{\n([^}]*)\}/g)]
			.filter(
				([, selector, body]) =>
					selector.endsWith(" > .classicyWindowTitleBar") &&
					selector.includes(".classicyWindowUtilitySide") &&
					/(^|\n)min-width: /.test(body),
			)
			.map(([, selector]) => selector);
		expect(selectors).toEqual([`${P} ${SIDE_BAR}`]);
		expect(selectors[0]).not.toContain("classicyApplicationSwitcher");
	});

	// The windoid sets its contents' height, margin and border for a bar on
	// top; the palette alone undid them.
	it("lets a side-titled window's contents stand beside its bar", () => {
		expect(rule(`${SIDE} > .classicyWindowContents`).height).toBe("auto");
	});

	it("leaves a collapsed side-titled window's contents no width", () => {
		const contents = rule(`${SIDE}.collapsed > .classicyWindowContents`);
		expect(contents.margin).toBe("0");
		expect(contents.border).toBe("0");
	});
});
