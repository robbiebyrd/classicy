import { readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import platinum from "../platinum.json";

// Platinum's pop-up window against Mac OS 8.5, pixel for pixel. The compiled
// stylesheet's rules are laid out on the captures' own boxes at Platinum's own
// metrics and compared with the captures' pixels, as windowChrome.css.test.ts
// compares the other windows; the helpers below are that file's, less what a
// pop-up window does not use. The captures are the Finder's Macintosh HD
// window (resources/screenshots/mac-os-8.5/platinum-85-popup-*.png), and the
// places read in them are the capture index's (resources/README.md).

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const SHOTS = path.resolve(
	import.meta.dirname,
	"../../resources/screenshots/mac-os-8.5",
);
const OPEN = "platinum-85-popup-window-open.png";
const CLOSED = "platinum-85-popup-window-closed.png";
const LIFT = "platinum-85-popup-drag-tab-lift.png";

const flat = compile(path.join(PLATINUM_SRC, "styles", "platinum.scss"), {
	loadPaths: [CORE_SRC, PLATINUM_SRC],
	importers: [new NodePackageImporter()],
})
	.css.replace(/,\s*\n\s*/g, ", ")
	.replace(/\n\s+/g, "\n");
const P = ".classicyDesktop[data-classicy-appearance=platinum]";
const POPUP = ".classicyWindow.classicyWindowPopup";
const HANDLES = ".classicyWindow.classicyWindow.classicyWindowPopup";
const TITLE = `${POPUP} > .classicyWindowTitleBar > .classicyWindowTitle`;

/**
 * The declarations of every rule whose selector list is `selector` (its
 * later parts given with the package's prefix), merged in source order.
 */
const rule = (selector: string): Record<string, string> => {
	const props: Record<string, string> = {};
	const head = `\n${P} ${selector} {\n`;
	let at = flat.indexOf(head);
	if (at < 0) throw new Error(`no rule for ${selector}`);
	for (; at >= 0; at = flat.indexOf(head, at + 1)) {
		const body = flat.slice(at + head.length, flat.indexOf("}", at));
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
/** Where the first rule of `selector` starts in the sheet. */
const placeOf = (selector: string): number => {
	const at = flat.indexOf(`\n${P} ${selector} {\n`);
	if (at < 0) throw new Error(`no rule for ${selector}`);
	return at;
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

const { window: W, dragOutline } = platinum.defaults.measurements;
const LENGTHS: Record<string, number> = {
	"--window-border-size": W.borderSize,
	"--window-control-size": W.controlSize,
	"--control-frame-width": W.borderSize * 2,
	"--control-bevel-md": W.borderSize * 3,
	"--control-bevel-lg": W.borderSize * 4,
	"--window-title-bar-rows": Math.max(
		W.titleBarHeight + W.borderSize,
		W.controlSize + W.borderSize * 8,
	),
	"--control-row-height": W.controlSize * 1.5,
	"--icon-small-size": 16,
	"--drag-outline-width": dragOutline.width,
};
const hex = (value: number) =>
	value.toString(16).padStart(6, "0").toUpperCase();
const { color } = platinum.defaults;
const COLORS: Record<string, string> = {
	"--color-black": hex(color.black),
	"--color-white": hex(color.white),
	"--color-window-frame": hex(color.window.frame),
	"--color-window-border": hex(color.window.border),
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

/** `value` with each `var()` given its length, a fallback left unread. */
const resolved = (value: string, lengths: Record<string, number>): string => {
	const start = value.indexOf("var(");
	if (start < 0) return value;
	let end = start + 4;
	for (let depth = 1; depth > 0; end++) {
		if (value[end] === "(") depth++;
		else if (value[end] === ")") depth--;
	}
	const [name] = split(value.slice(start + 4, end - 1), ",");
	if (!(name in lengths)) throw new Error(`unknown length ${name}`);
	return (
		value.slice(0, start) +
		String(lengths[name]) +
		resolved(value.slice(end), lengths)
	);
};

/** A length in pixels: `var()`s, `calc()`s and percentages of `whole`. */
const px = (value: string, whole?: number, lengths = LENGTHS): number => {
	const expression = resolved(value, lengths)
		.replace(/([\d.]+)%/g, (_, share: string) => {
			if (whole === undefined) throw new Error(`a percentage: ${value}`);
			return String((Number(share) / 100) * whole);
		})
		.replace(/calc/g, "")
		.replace(/px/g, "");
	const tokens = expression.match(/\d+(?:\.\d+)?|[+\-*/()]/g) ?? [];
	if (!/^[\d\s+\-*/().]+$/.test(expression))
		throw new Error(`not a length: ${value}`);
	let at = 0;
	const factor = (): number => {
		const token = tokens[at++];
		if (token === "(") {
			const inner = sum();
			at++;
			return inner;
		}
		if (token === "-") return -factor();
		return Number(token);
	};
	const product = (): number => {
		let result = factor();
		while (tokens[at] === "*" || tokens[at] === "/")
			result = tokens[at++] === "*" ? result * factor() : result / factor();
		return result;
	};
	const sum = (): number => {
		let result = product();
		while (tokens[at] === "+" || tokens[at] === "-")
			result = tokens[at++] === "+" ? result + product() : result - product();
		return result;
	};
	const result = sum();
	if (at !== tokens.length || Number.isNaN(result))
		throw new Error(`not arithmetic: ${value}`);
	return result;
};

/** The four sides of a `padding` or `margin` shorthand: top, right, bottom, left. */
const sides = (value: string): [number, number, number, number] => {
	const [top, right = top, bottom = top, left = right] = split(value, " ").map(
		(part) => px(part),
	);
	return [top, right, bottom, left];
};

/** A color token as the browser paints it, RRGGBB; `transparent` is null. */
const paint = (value: string): string | null => {
	if (value === "transparent") return null;
	const token = /^var\((--[\w-]+)(?:,.*)?\)$/.exec(value);
	if (!token || !(token[1] in COLORS))
		throw new Error(`unknown color ${value}`);
	return COLORS[token[1]];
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
	ink: string | null,
) => {
	if (ink === null) return;
	for (let y = Math.max(0, y0); y < Math.min(c.length, y1); y++)
		for (let x = Math.max(0, x0); x < Math.min(c[0].length, x1); x++)
			c[y][x] = ink;
};

/** Paints a `box-shadow` (no blur) of the box, the first layer on top. */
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
		const ink = paint(parts[parts.length - 1]);
		const [dx, dy, blur = 0, spread = 0] = parts
			.slice(0, -1)
			.map((part) => px(part));
		if (blur !== 0) throw new Error(`a blurred shadow: ${layer}`);
		if (inset) {
			for (let py = y; py < y + h; py++)
				for (let qx = x; qx < x + w; qx++)
					if (
						qx < x + dx + spread ||
						qx >= x + w + dx - spread ||
						py < y + dy + spread ||
						py >= y + h + dy - spread
					)
						fill(c, qx, py, qx + 1, py + 1, ink);
		} else {
			for (let py = y + dy - spread; py < y + h + dy + spread; py++)
				for (let qx = x + dx - spread; qx < x + w + dx + spread; qx++)
					if (!(qx >= x && qx < x + w && py >= y && py < y + h))
						fill(c, qx, py, qx + 1, py + 1, ink);
		}
	}
};

/**
 * Paints a `background`'s layers, first on top, into the box: rectangles of
 * one color (`classicy-px-rect`) and hard-stop gradients along a row, none
 * repeated.
 */
const paintBackground = (
	c: Canvas,
	value: string,
	x: number,
	y: number,
	w: number,
	h: number,
) => {
	for (const layer of split(value, ",").reverse()) {
		const [before, after] = split(layer, "/");
		const head = split(before, " ");
		const [sizeX, sizeY, repeat] = split(after, " ");
		expect(repeat).toBe("no-repeat");
		const [tw, th] = [px(sizeX, w), px(sizeY, h)];
		const originX = x + px(head[head.length - 2], w - tw);
		const originY = y + px(head[head.length - 1], h - th);
		const inside = /^linear-gradient\((.+)\)$/.exec(
			head.slice(0, -2).join(" "),
		);
		if (!inside) throw new Error(`unknown image ${layer}`);
		const stops = split(inside[1], ",");
		const row = /^to (left|right)$/.exec(stops[0]);
		const inkAt = (tx: number): string | null => {
			if (!row) {
				expect(stops[1]).toBe(stops[0]);
				return paint(stops[0]);
			}
			// Hard stops only: `ink from to`, each pixel inside one of them.
			const center = (row[1] === "right" ? tx : tw - 1 - tx) + 0.5;
			for (const stop of stops.slice(1)) {
				const [ink, from, to] = split(stop, " ");
				if (px(from) <= center && center < px(to)) return paint(ink);
			}
			throw new Error(`no stop at ${tx} in ${layer}`);
		};
		for (let tx = 0; tx < tw; tx++) {
			const px0 = originX + tx;
			if (px0 < x || px0 >= x + w) continue;
			for (let ty = 0; ty < th; ty++) {
				const py = originY + ty;
				if (py < y || py >= y + h) continue;
				fill(c, px0, py, px0 + 1, py + 1, inkAt(tx));
			}
		}
	}
};

/** A capture's pixels, RRGGBB. */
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
const crop = (file: string, x: number, y: number, w: number, h: number) => {
	const at = image(file);
	return Array.from({ length: h }, (_, py) =>
		Array.from({ length: w }, (_, qx) => at(x + qx, y + py)),
	);
};

// The desktop the captures show around the window.
const DESKTOP = "9999CC";
/** A model's rows, the desktop where it paints nothing. */
const shown = (model: Canvas, x: number, y: number, w: number, h: number) =>
	model
		.slice(y, y + h)
		.map((row) => row.slice(x, x + w).map((ink) => ink ?? DESKTOP));

// The open window: its border box and its tab's, whose last row but one is
// the last above the window's top line (the index's row of OPEN).
const BOX = { left: 169, top: 255, right: 580, bottom: 479 };
const TAB = { left: 309, top: 236, width: 124, height: 19 };
const WIDTH = BOX.right - BOX.left + 1;
const HEIGHT = BOX.bottom - TAB.top + 1;

/** The open window as the sheet draws it, counted from its tab's top row. */
const openWindow = ({ header = true } = {}): Canvas => {
	const c = canvas(WIDTH + 1, HEIGHT);
	const [padTop, padRight, padBottom, padLeft] = sides(rule(POPUP).padding);
	const bar = rule(`${POPUP} > .classicyWindowTitleBar`);
	const [marginTop, marginRight, , marginLeft] = sides(bar.margin);
	const inner = WIDTH - padLeft - padRight;
	const barLeft = padLeft + marginLeft;
	const barTop = padTop + marginTop;
	const barWidth = inner - marginLeft - marginRight;
	const barHeight = px(bar.height);
	const under = barTop + barHeight;
	// The contents, and the header strip over them.
	const content = HEIGHT - padTop - padBottom;
	const frame = paint("var(--color-window-border)");
	const contents = rule(`${POPUP} > .classicyWindowContents`);
	const strip = rule(`${POPUP} > .classicyWindowHeader`);
	const look = rule(".classicyWindowHeader");
	const stripHeight = header
		? px(look.height) +
			px(look["padding-top"]) +
			px(look["padding-bottom"]) +
			2 * W.borderSize
		: 0;
	const top = under + stripHeight;
	const height =
		content -
		px(
			rule(POPUP)[
				header
					? "--window-contents-header-chrome-height"
					: "--window-contents-chrome-height"
			],
		) +
		(header ? 1 : 2) * W.borderSize;
	paintShadows(c, contents["box-shadow"], padLeft, top, inner, height);
	fill(c, padLeft, top, padLeft + inner, top + height, frame);
	fill(
		c,
		padLeft + 1,
		header ? top : top + 1,
		padLeft + inner - 1,
		top + height - 1,
		"FFFFFF",
	);
	// The bar lies over the contents, the strip over both.
	expect(bar["z-index"]).toBe("1");
	paintBackground(c, bar.background, barLeft, barTop, barWidth, barHeight);
	if (header) {
		const shadows = split(strip["box-shadow"], ",");
		const inset = shadows.filter((layer) => layer.startsWith("inset "));
		const outer = shadows.filter((layer) => !layer.startsWith("inset "));
		paintShadows(c, outer.join(", "), padLeft, under, inner, stripHeight);
		fill(c, padLeft, under, padLeft + inner, under + stripHeight, frame);
		const [x, y, w, h] = [padLeft + 1, under + 1, inner - 2, stripHeight - 2];
		fill(c, x, y, x + w, y + h, paint(look["background-color"]));
		paintShadows(c, inset.join(", "), x, y, w, h);
		const corner = rule(
			`.classicyWindowHeader::before, ${P} .classicyWindowHeader::after`,
		);
		fill(c, x, y + h - 1, x + 1, y + h, paint(corner["background-color"]));
		fill(
			c,
			x + w - 1,
			y,
			x + w,
			y + 1,
			paint(
				rule(`${POPUP} > .classicyWindowHeader::before`)["background-color"],
			),
		);
	}
	// The tab, its foot on the frame's top line.
	const tab = rule(TITLE);
	const [tabLeft, tabWidth, tabHeight] = [
		TAB.left - BOX.left,
		TAB.width,
		px(tab.height),
	];
	paintShadows(c, tab["box-shadow"], tabLeft, barTop, tabWidth, tabHeight);
	paintBackground(c, tab.background, tabLeft, barTop, tabWidth, tabHeight);
	const foot = rule(`${TITLE}::after`);
	const [footTop, footRight, , footLeft] = split(foot.inset, " ");
	expect(footTop).toBe("100%");
	paintBackground(
		c,
		foot.background,
		tabLeft + px(footLeft),
		barTop + tabHeight,
		tabWidth - px(footLeft) - px(footRight),
		px(foot.height),
	);
	return c;
};

/** `rows` with the icon's and the title's box left out of the comparison. */
const withoutLabel = (rows: string[][], x: number, y: number) =>
	rows.map((row, py) =>
		row.map((ink, qx) =>
			qx + x >= 7 && qx + x < 112 && py + y >= 3 && py + y < 19 ? "" : ink,
		),
	);

describe("Platinum's pop-up window (Mac OS 8.5's Finder)", () => {
	it("keeps the document frame off a pop-up window", () => {
		// The rule with the document window's corners, bar and rows leaves the
		// class out.
		const DOC =
			".classicyWindow:not(.classicyWindowModal):not(.classicyWindowUtility)";
		expect(rule(`${DOC}:not(.classicyWindowPopup)`)["padding-top"]).toBe("0");
		expect(flat).not.toContain(`${P} ${DOC} `);
		expect(flat).not.toContain(`${P} ${DOC}:not(.classicyWindowPopup) {\n}`);
		// The bands and their stripes are drawn on every window: a later rule,
		// and one more specific, takes them off the tab.
		const bands = [
			".classicyWindowTitleCenter",
			".classicyWindowTitleLeft",
			".classicyWindowTitleRight",
		];
		const under = (root: string) =>
			bands.map((band) => `${root} ${band}`).join(`, ${P} `);
		const stripes = under(
			":where(.classicyWindow).active .classicyWindowTitleBar .classicyWindowTitle",
		);
		expect(rule(stripes).background).toContain("window-stripes");
		expect(rule(under(TITLE)).background).toBe("none");
		expect(placeOf(under(TITLE))).toBeGreaterThan(placeOf(stripes));
	});

	it("draws no window around the strip beside the tab", () => {
		const root = rule(POPUP);
		expect(root.border).toBe("none");
		expect(root.background).toBe("none");
		expect(root["box-shadow"]).toBe("none");
		expect(rule(`${POPUP}::before, ${P} ${POPUP}::after`).content).toBe("none");
		// platinum-85-popup-window-open.png: the strip's rows show the desktop.
		const model = openWindow();
		const beside = TAB.left - BOX.left;
		expect(shown(model, 0, 0, beside, TAB.height)).toEqual(
			crop(OPEN, BOX.left, TAB.top, beside, TAB.height),
		);
		expect(shown(model, 0, 0, beside, TAB.height).flat()).toEqual(
			Array.from({ length: beside * TAB.height }, () => DESKTOP),
		);
	});

	it("draws the tab from the capture", () => {
		// platinum-85-popup-window-open.png, x 309-433, y 236-255.
		expect(px(rule(TITLE).height)).toBe(TAB.height);
		const model = openWindow();
		const tab = shown(model, TAB.left - BOX.left, 0, TAB.width + 1, 20);
		expect(withoutLabel(tab, 0, 0)).toEqual(
			withoutLabel(crop(OPEN, TAB.left, TAB.top, TAB.width + 1, 20), 0, 0),
		);
		// The values read there: the line, the bevel, the fill and the shadow.
		const row = tab[10];
		expect([row[0], row[1], row[2], row[122], row[123], row[124]]).toEqual([
			"000000",
			"FFFFFF",
			"CCCCCC",
			"999999",
			"000000",
			"444444",
		]);
		expect([tab[0][1], tab[0][2], tab[1][1], tab[1][2]]).toEqual([
			DESKTOP,
			"000000",
			"000000",
			"FFFFFF",
		]);
		// The icon's box: 16 pixels, 7 in and 3 down (x 316-331, y 239-254);
		// thirteen pixels from the title's last ink (x 419) to the tab's edge.
		const [padTop, padRight, , padLeft] = sides(rule(TITLE).padding);
		expect(padRight).toBe(TAB.left + TAB.width - 1 - 419);
		expect([padTop, padLeft]).toEqual([239 - TAB.top, 316 - TAB.left]);
		const icon = rule(`${TITLE} > .classicyWindowIcon`);
		expect(icon.margin).toBe("0");
		// Nothing else moves them: the title bar's snap is the tab's alone, and
		// the two bands beside the title take no width.
		expect(icon.left).toBe("0");
		expect(rule(`${TITLE} > .classicyWindowTitleText`).left).toBe("0");
		const bands = rule(
			[
				`${TITLE} .classicyWindowTitleCenter`,
				`${TITLE} .classicyWindowTitleLeft`,
				`${TITLE} .classicyWindowTitleRight`,
			].join(`, ${P} `),
		);
		expect([bands.flex, bands.width, bands.margin]).toEqual(["none", "0", "0"]);
	});

	it("draws the frame from the capture", () => {
		// platinum-85-popup-window-open.png: the top, from the outside in, and
		// both sides.
		const model = openWindow();
		const top = TAB.height;
		expect(Array.from({ length: 6 }, (_, y) => model[top + y][20])).toEqual([
			"000000",
			"FFFFFF",
			"CCCCCC",
			"CCCCCC",
			"AAAAAA",
			"000000",
		]);
		expect(model[60].slice(0, 4)).toEqual([
			"000000",
			"FFFFFF",
			"AAAAAA",
			"000000",
		]);
		expect(model[60].slice(-5)).toEqual([
			"000000",
			"EEEEEE",
			"999999",
			"000000",
			"444444",
		]);
		// Every pixel of the frame and the header strip on each side of the
		// tab, but for the corner handles and the strip's text.
		const rows = 281 - BOX.top + 1;
		const part = (x: number, w: number) => {
			const [ours, theirs] = [
				shown(model, x, top, w, rows),
				crop(OPEN, BOX.left + x, BOX.top, w, rows),
			].map((pixels) =>
				pixels.map((row, py) =>
					row.map((ink, qx) =>
						py >= 8 && py < 20 && qx + x >= 6 && qx + x < WIDTH - 6 ? "" : ink,
					),
				),
			);
			expect(ours, `x ${BOX.left + x}`).toEqual(theirs);
		};
		part(0, TAB.left - BOX.left);
		part(TAB.left - BOX.left + TAB.width + 1, 148);
		// Both sides down to the screen's last row, where the scroll bar's black
		// line runs the window's whole width: there is no frame under it.
		for (const [x, w] of [
			[0, 4],
			[WIDTH - 4, 5],
		])
			expect(shown(model, x, 46, w, HEIGHT - 46)).toEqual(
				crop(OPEN, BOX.left + x, TAB.top + 46, w, HEIGHT - 46),
			);
		expect(rule(POPUP)["--window-contents-chrome-height"]).toBeDefined();
		// A window with no header strip has the same frame around its contents.
		const plain = openWindow({ header: false });
		expect(shown(plain, 0, top, 4, HEIGHT - top)).toEqual(
			shown(model, 0, top, 4, HEIGHT - top),
		);
		expect(shown(plain, WIDTH - 4, top, 5, HEIGHT - top)).toEqual(
			shown(model, WIDTH - 4, top, 5, HEIGHT - top),
		);
	});

	it("takes presses on the drawn frame and not beside the tab", () => {
		// The core lets presses through the root and the bar, on which the frame
		// is drawn: an open window has a clear layer of its own over the window's
		// box from the frame's top line (row 255 of
		// platinum-85-popup-window-open.png) to its foot, under all it holds.
		const frame = `${HANDLES}:not(.collapsed)::before`;
		const layer = rule(frame);
		expect(layer["pointer-events"]).toBe("auto");
		expect(layer.content).toBe('""');
		expect(layer.position).toBe("absolute");
		expect(sides(layer.inset)).toEqual([BOX.top - TAB.top, 0, 0, 0]);
		// The corner pixel it is in any other window has a size and a color.
		expect([layer.width, layer.height]).toEqual(["auto", "auto"]);
		expect(layer.background).toBe("none");
		expect(layer["z-index"]).toBe("-1");
		// As specific as the inactive window's rule, which takes the
		// pseudo-element away, and after it.
		const inactive = ".classicyWindow.classicyWindow.classicyWindow.inactive";
		expect(rule(`${inactive}::before, ${P} ${inactive}::after`).content).toBe(
			"none",
		);
		expect(placeOf(frame)).toBeGreaterThan(
			placeOf(`${inactive}::before, ${P} ${inactive}::after`),
		);
		// No other rule of the kind takes presses back: a closed window has no
		// such layer.
		const takesPresses = flat
			.split("}")
			.filter((text) => text.includes("pointer-events: auto"))
			.map((text) => text.slice(0, text.lastIndexOf("{")).trim())
			.filter((selector) => selector.includes("classicyWindowPopup"));
		expect(takesPresses).toEqual([`${P} ${frame}`]);
	});

	it("draws a handle in each top corner", () => {
		// platinum-85-popup-window-open.png: x 175-186 and 563-574, y 263-274.
		const box = rule(
			`${HANDLES} > .classicyWindowResizer[data-classicy-corner=top-left], ${P} ${HANDLES} > .classicyWindowResizer[data-classicy-corner=top-right]`,
		);
		expect([px(box.width), px(box.height)]).toEqual([12, 12]);
		expect(px(box.top)).toBe(263 - TAB.top);
		for (const [corner, side, left] of [
			["top-left", "left", 175],
			["top-right", "right", 563],
		] as const) {
			const handle = rule(
				`${HANDLES} > .classicyWindowResizer[data-classicy-corner=${corner}]`,
			);
			// Counted from the window's edge.
			expect(px(handle[side]), corner).toBe(
				side === "left" ? left - BOX.left : BOX.right - (left + 11),
			);
			const model = canvas(12, 12);
			// The strip's face under it.
			fill(model, 0, 0, 12, 12, "DDDDDD");
			paintBackground(
				model,
				handle.background.replaceAll(
					"var(--window-popup-handle-row)",
					handle["--window-popup-handle-row"],
				),
				0,
				0,
				12,
				12,
			);
			expect(model, corner).toEqual(crop(OPEN, left, 263, 12, 12));
		}
		// The grow box's two edges are not drawn.
		expect(
			rule(
				`${HANDLES} > .classicyWindowResizer[data-classicy-corner=top-left]::before, ${P} ${HANDLES} > .classicyWindowResizer[data-classicy-corner=top-right]::before`,
			).content,
		).toBe("none");
	});

	it("starts the bar of a window without a header below its handle", () => {
		const selector = `${POPUP} > .classicyWindowContents:not(.classicyWindowContentsWithHeader) > .classicyScrollAreaBody:first-child > .classicyScrollBarVertical`;
		const bar = rule(selector);
		const gap = bar["--window-popup-handle-gap"];
		const padding = px(
			bar["padding-top"].replaceAll("var(--window-popup-handle-gap)", gap),
		);
		// The bar's box starts under the frame's rows and the line of the
		// contents' own; the handle is twelve rows, two under that line.
		const barTop =
			LENGTHS["--window-title-bar-rows"] + LENGTHS["--control-bevel-lg"] + 1;
		const handle = rule(
			`${HANDLES} > .classicyWindowResizer[data-classicy-corner=top-left], ${P} ${HANDLES} > .classicyWindowResizer[data-classicy-corner=top-right]`,
		);
		const handleTop = px(handle.top);
		const handleBottom = handleTop + px(handle.height);
		expect(barTop + padding).toBeGreaterThanOrEqual(handleBottom);
		// As far under it as it is from the line above it.
		expect(barTop + padding - handleBottom).toBe(handleTop - barTop);
		expect(padding).toBe(16);
		// Drawn as the bar's face, with the line at its left.
		const model = canvas(17, padding);
		paintBackground(model, bar.background, 0, 0, 17, padding);
		for (const row of model)
			expect(row).toEqual(["000000", ...Array(16).fill("DDDDDD")]);
		// An arrow that comes first has its line on top.
		expect(rule(`${selector} > .classicyScrollBarArrowStart`)).toEqual({
			"border-top": "var(--window-border-size) solid var(--color-black)",
		});
	});

	it("cuts the handle at the line of a small bar where there is no header", () => {
		const cut = rule(
			`${POPUP} > .classicyWindowContents:not(.classicyWindowContentsWithHeader) ~ .classicyWindowResizer[data-classicy-corner=top-right]`,
		)["clip-path"];
		expect(cut).toMatch(/^inset\(0 0 0 .*\)$/);
		const cutBeside = (bar: number) =>
			px(cut.slice("inset(0 0 0 ".length, -1), undefined, {
				...LENGTHS,
				"--window-scrollbar-size": bar,
			});
		// The handle is 12 wide and ends two pixels in from the bar's right
		// side; the bar is 11 wide, the first its line.
		expect(cutBeside(11)).toBe(4);
		// It fits a normal bar.
		expect(cutBeside(17)).toBeLessThanOrEqual(0);
	});

	it("draws the live feedback's line on the tab and the body", () => {
		const LIVE = ".classicyWindow.classicyWindow.classicyWindow";
		// Not a window pulled off the edge, which is a document window.
		const states = [
			'dragging:not([style*="bottom: auto"])',
			"classicyWindowResizing",
		];
		const both = (after: string) =>
			states
				.map((state) => `${LIVE}.classicyWindowPopup.${state}${after}`)
				.join(`, ${P} `);
		const line = "var(--control-padding-tight) dotted var(--color-black)";
		// After the rule for every window, and as specific.
		const every = `${LIVE}.classicyWindow.dragging, ${P} ${LIVE}.classicyWindow.classicyWindowResizing`;
		expect(rule(every).border).toBe(line);
		expect(placeOf(both(""))).toBeGreaterThan(placeOf(every));
		expect(rule(both(""))).toEqual({ border: "none" });

		// The body, from the frame's top line to the foot of an open window.
		const body = rule(both(":not(.collapsed)::after"));
		expect(body.border).toBe(line);
		expect(body["border-bottom"]).toBe("none");
		expect(body.position).toBe("absolute");
		expect(sides(body.inset)).toEqual([BOX.top - TAB.top, 0, 0, 0]);
		expect([body.width, body.height]).toEqual(["auto", "auto"]);
		const title = " > .classicyWindowTitleBar > .classicyWindowTitle";
		const tab = rule(both(`${title}::before`));
		expect([tab.border, tab.position, tab.inset, tab.content]).toEqual([
			line,
			"absolute",
			"0",
			'""',
		]);
		expect(rule(both(`:not(.collapsed)${title}::before`))).toEqual({
			"border-bottom": "none",
		});
		expect(rule(both(`${title}::after`)).content).toBe("none");
		// The core hides every element a dragged window holds.
		const shown = states.flatMap((state) =>
			[" > .classicyWindowTitleBar", title].map(
				(part) => `${LIVE}.classicyWindowPopup.${state}${part}`,
			),
		);
		expect(rule(shown.join(`, ${P} `))).toEqual({
			background: "none",
			"box-shadow": "none",
			opacity: "1",
		});
	});

	it("draws a closed pop-up window as its tab", () => {
		// platinum-85-popup-window-closed.png: x 309-433, y 461-479.
		const [padTop, , padBottom] = sides(rule(POPUP).padding);
		const height = padTop + px(rule(`${POPUP}.collapsed`).height) + padBottom;
		expect(height).toBe(479 - 461 + 1);
		const model = openWindow();
		const tab = shown(model, TAB.left - BOX.left, 0, TAB.width + 1, height);
		expect(withoutLabel(tab, 0, 0)).toEqual(
			withoutLabel(crop(CLOSED, 309, 461, TAB.width + 1, height), 0, 0),
		);
		// The root clips what is under those rows: only an open one lets its
		// frame's shadow out.
		expect(rule(POPUP).overflow).toBeUndefined();
		expect(rule(`${POPUP}:not(.collapsed)`).overflow).toBe("visible");
		// It is not the active window there, and its title is still black.
		const INACTIVE =
			".classicyWindow.classicyWindow.classicyWindowPopup.inactive";
		expect(image(CLOSED)(336, 466)).toBe("000000");
		expect(
			paint(
				rule(`${INACTIVE} > .classicyWindowTitleBar .classicyWindowTitleText`)
					.color,
			),
		).toBe("000000");
		// Four classes, as the window's own inactive rule has, and after it.
		const inactive = rule(INACTIVE);
		expect(inactive.background).toBe("none");
		expect(inactive["box-shadow"]).toBe("none");
		expect(placeOf(INACTIVE)).toBeGreaterThan(
			placeOf(".classicyWindow.classicyWindow.classicyWindow.inactive"),
		);
		expect(rule(`${INACTIVE} > .classicyWindowContents`)["box-shadow"]).toBe(
			rule(`${POPUP} > .classicyWindowContents`)["box-shadow"],
		);
		expect(rule(`${INACTIVE} > .classicyWindowHeader`)["box-shadow"]).toBe(
			rule(`${POPUP} > .classicyWindowHeader`)["box-shadow"],
		);
		// Each other thing the inactive window's rules change, put back: the
		// icon undimmed with its volume mark, the black lines, and the header
		// strip's face, text and corners.
		const bar = `${INACTIVE} > .classicyWindowTitleBar`;
		expect(rule(`${bar} .classicyWindowIcon img`).filter).toBe("none");
		expect(rule(`${bar} .classicyWindowIconVolume`).visibility).toBe("visible");
		const contents = rule(`${INACTIVE} > .classicyWindowContents`);
		expect(paint(contents["border-color"])).toBe("000000");
		const strip = `${INACTIVE} > .classicyWindowHeader`;
		const header = rule(strip);
		expect(paint(header["border-color"])).toBe("000000");
		expect(paint(header["background-color"])).toBe("DDDDDD");
		expect(header.color).toBe("inherit");
		expect(rule(`${strip}::before, ${P} ${strip}::after`).content).toBe('""');
	});

	it("places the tab where the capture has it", () => {
		// Centered on the window less 4 pixels, down to a whole pixel: 140 from
		// the left of the 412-wide window of platinum-85-popup-window-open.png,
		// 134 from the left of the 395-wide Applications window, whose tab is
		// 118 wide (measured in the same run). The bar centers it, and the
		// title bar's own snap (`--classicy-title-snap`) takes a half up.
		const bar = rule(`${POPUP} > .classicyWindowTitleBar`);
		expect(bar["justify-content"]).toBe("center");
		expect(rule(TITLE).left).toBe("var(--classicy-title-snap, 0)");
		const [, padRight, , padLeft] = sides(rule(POPUP).padding);
		const [, marginRight, , marginLeft] = sides(bar.margin);
		const tabLeft = (width: number, tab: number) => {
			const start = padLeft + marginLeft;
			const barWidth = width - padLeft - padRight - marginLeft - marginRight;
			return Math.round(
				start + (barWidth - tab - px(rule(TITLE)["margin-right"])) / 2,
			);
		};
		expect(tabLeft(WIDTH, TAB.width)).toBe(TAB.left - BOX.left);
		expect(tabLeft(WIDTH, TAB.width)).toBe(140);
		expect(tabLeft(395, 118)).toBe(134);
	});

	it("draws the outline of a dragged pop-up window", () => {
		// platinum-85-popup-drag-tab-lift.png: the tab's outline from row 341,
		// x 310 on, the body's from row 360, x 170 on.
		const lines = (
			selector: string,
			x: number,
			y: number,
			w: number,
			h: number,
			lengths = LENGTHS,
			more: Record<string, string> = {},
		) => {
			const props = { ...rule(selector), ...more };
			expect(props["mask-composite"]).toBe("exclude");
			const pen = px(props.padding, undefined, lengths);
			const bottom = props["padding-bottom"] ?? props.padding;
			const lit = new Set<string>();
			// Each layer of the mask turns its pixels over.
			for (const layer of split(props.mask, ",")) {
				const [before, after] = split(layer, "/");
				const [gradient, ...at] = split(before, " ");
				expect(gradient).toBe(
					"linear-gradient(var(--color-black), var(--color-black))",
				);
				let [left, top, width, height] = [0, 0, w, h];
				if (at[0] === "content-box") {
					left = pen;
					top = pen;
					width = w - 2 * pen;
					height = h - pen - px(bottom, undefined, lengths);
				} else if (after) {
					const size = split(after, " ");
					expect(size[2]).toBe("no-repeat");
					left = px(at[0], undefined, lengths);
					top = px(at[1], undefined, lengths);
					width = px(size[0], undefined, lengths);
					height = px(size[1], undefined, lengths);
				} else expect(at).toEqual([]);
				for (let py = top; py < top + height; py++)
					for (let qx = left; qx < left + width; qx++) {
						const key = `${x + qx},${y + py}`;
						if (!lit.delete(key)) lit.add(key);
					}
			}
			return lit;
		};
		const TAB_PART = "[data-classicy-part=drag-outline-tab]";
		const BODY_PART = "[data-classicy-part=drag-outline]";
		expect(rule(TAB_PART).background).toBe(rule(BODY_PART).background);
		expect(rule(TAB_PART)["mix-blend-mode"]).toBe("difference");
		const tab = lines(TAB_PART, 310, 341, 124, 19);
		const body = lines(
			BODY_PART,
			170,
			360,
			412,
			120,
			{
				...LENGTHS,
				"--classicy-drag-outline-tab-left": 310 - 170,
				"--classicy-drag-outline-tab-width": 124,
			},
			// A body with a tab stands on the desktop's edge and has no foot.
			rule(`${BODY_PART}[style*="--classicy-drag-outline-tab-width"]`),
		);
		// The checker is the desktop's: a pixel in two, in XOR over the plain
		// desktop. From the tab's fourth row (its corners are cut in 8.5) to
		// the body's top line, from the body's left edge to the tab's middle,
		// and the body's last rows as far as the window's own closed tab.
		const at = image(LIFT);
		const places = [
			...Array.from({ length: 20 }, (_, i) => [344 + i, 372]),
			...Array.from({ length: 20 }, (_, i) => [460 + i, 309]),
		];
		for (const [y, right] of places)
			for (let x = 166; x < right; x++) {
				const key = `${x},${y}`;
				const drawn = (tab.has(key) || body.has(key)) && (x + y) % 2 === 1;
				expect(at(x, y), key).toBe(drawn ? "666633" : DESKTOP);
			}
		// The dotted line runs along three of the tab's sides and not its foot.
		expect(tab.has("320,341")).toBe(true);
		expect(tab.has("433,350")).toBe(true);
		expect(tab.has("320,359")).toBe(false);
		// With no tab (a document window's outline) the top line is whole.
		const lone = rule(BODY_PART).mask;
		expect(split(lone, ",")[0]).toContain(
			"var(--classicy-drag-outline-tab-width, ",
		);
	});
});
