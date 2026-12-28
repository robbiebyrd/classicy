import { readFileSync } from "node:fs";
import path from "node:path";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";

// Mac OS 8.5's menu bar and menus, as the shell track's 8.5 audit measured
// them on Infinite Mac (the Finder at 640×480, smoothing off; captures in
// `resources/screenshots/mac-os-8.5/`), against Platinum's compiled sheet and
// its knobs: every column below is counted from a menu's left or right black
// border, a bar title's from the bar's left.
//
// - W12/W13: the Apple title's box at 9-36 and each title's box its pen 6
//   px in and the next title's pen 13 after its advance, abutting (File's
//   box 37-71, its pen at 43 and its ink at 44). `_MenuBar.scss` lays them,
//   the one placement of the bar's titles.
// - M1: a title's ink 22 px in (40 after a small icon at 19), the mark at 4,
//   the widest title's last ink 13 and a command key's 16-17 from the right
//   border; a menu as wide as its widest row.
// - M2/M3: dimmed text #777777; a dimmed bar title drawn open is white.
// - M4: the submenu triangle, 6 × 11, its apex 7 from the right border.
// - M5: the scroll indicators, 11 × 6, their base at +19..+29, on the rows
//   6-11 from the top or bottom border.

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const css = compile(path.join(PLATINUM_SRC, "styles/platinum.scss"), {
	loadPaths: [CORE_SRC, PLATINUM_SRC],
	importers: [new NodePackageImporter()],
	style: "expanded",
}).css.replace(/\s+/g, " ");
const platinum = JSON.parse(
	readFileSync(path.join(PLATINUM_SRC, "platinum.json"), "utf8"),
);
const knobs = platinum.defaults.measurements;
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

/**
 * The declarations of every rule whose selector list holds `selector`,
 * merged in order.
 */
const declarations = (selector: string): Record<string, string> => {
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

// A theme variable's value under Platinum's default theme, in px.
const VARS: Record<string, number> = {
	"--window-border-size": knobs.window.borderSize,
	"--menu-frame-border-width": knobs.menuFrame.borderWidth,
	"--menu-mark-pixel": knobs.menu.markPixel,
	// The UI size's line at Platinum's default UI size 12: max(the static
	// text height, ceil(12 × 1.25)) = 16 (a row's floor at a raised one).
	"--ui-font-line-height": Math.max(knobs.control.staticTextHeight, 15),
};
for (const [family, prefix] of [
	["menu", "menu"],
	["menuBar", "menu-bar"],
] as const)
	for (const [key, value] of Object.entries(knobs[family]))
		VARS[`--${prefix}-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`] =
			value as number;

/** A shorthand's values, split at its top-level spaces (not inside `calc()`). */
const valuesOf = (shorthand: string): string[] => {
	const out: string[] = [];
	let depth = 0;
	let current = "";
	for (const c of shorthand) {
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

/** A `calc()`, `max()` (or a lone `var()`) in px, its variables put in. */
const px = (value: string): number => {
	const text = value
		.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
			expect(VARS[name], name).toBeTypeOf("number");
			return String(VARS[name]);
		})
		.replace(/calc/g, "")
		.replace(/px/g, "");
	const tokens = text.match(/max|\d+(?:\.\d+)?|[-+*/(),]/g) ?? [];
	let i = 0;
	const atom = (): number => {
		const t = tokens[i++];
		if (t === "max") {
			i++; // (
			const args = [sum()];
			while (tokens[i] === ",") {
				i++;
				args.push(sum());
			}
			i++; // )
			return Math.max(...args);
		}
		if (t === "(") {
			const v = sum();
			i++;
			return v;
		}
		if (t === "-") return -atom();
		return Number(t);
	};
	const product = (): number => {
		let v = atom();
		while (tokens[i] === "*" || tokens[i] === "/")
			v = tokens[i++] === "*" ? v * atom() : v / atom();
		return v;
	};
	const sum = (): number => {
		let v = product();
		while (tokens[i] === "+" || tokens[i] === "-")
			v = tokens[i++] === "+" ? v + product() : v - product();
		return v;
	};
	return sum();
};

// Where a row's box starts inside a pull-down's left black border: the
// border and the padding inside it. Charcoal's glyphs start a pixel after
// their pen (the knobs say so; measured in Chromium and Firefox).
const ROW = knobs.menuFrame.borderWidth + knobs.window.borderSize;
const BEARING = 1;
const LISTS =
	":is(.classicyMenu, .classicySubMenu, .classicyContextMenu, .classicyContextSubMenu)";

describe("Platinum's menu bar, as Mac OS 8.5 draws it (W12, W13)", () => {
	const TITLE = `${SCOPE} .classicyDesktopMenu > .classicyMenuItem:not(.classicyDesktopMenuApple)`;
	const APPLE = `${SCOPE} .classicyDesktopMenu > .classicyDesktopMenuApple`;

	it("starts the Apple title's box 9 px in, each title's box 6 px before its pen and 7 after its advance, abutting", () => {
		expect(
			px(declarations(`${SCOPE} .classicyDesktopMenu`)["padding-left"]),
		).toBe(9);
		const [top, end, bottom, start] = valuesOf(declarations(TITLE).padding);
		expect([top, bottom]).toEqual(["0", "0"]);
		const [before, after] = [px(start), px(end)];
		expect([before, after]).toEqual([6, 7]);
		const [appleStart, appleEnd] = (() => {
			const parts = valuesOf(declarations(APPLE).padding);
			return [px(parts[3]), px(parts[1])];
		})();
		// A small icon's cell, 16, in the box 9 to 36; the apple's 12
		// columns centered in it, 17 to 28.
		const cell = VARS["--menu-image-size"];
		expect(cell).toBe(16);
		expect(9 + appleStart + (cell - 12) / 2).toBe(17);
		const appleBoxEnd = 9 + appleStart + cell + appleEnd - 1;
		expect(appleBoxEnd).toBe(36);
		// The titles' boxes and pens from their Charcoal 12 advances (the
		// strike's: File 22, Edit 24, View 31, Special 46), as 8.5's bar
		// (`platinum-85-finder-menu-bar.png`: ink at 44, 79, 115, 160 and
		// 219; `-file-title-open.png` and `-edit-title-open-under-alert.png`:
		// File's box 37-71, Edit's 72-108).
		let left = appleBoxEnd + 1;
		const boxes: [number, number, number][] = [];
		for (const advance of [22, 24, 31, 46, 28]) {
			const right = left + before + advance + after - 1;
			boxes.push([left, left + before, right]);
			left = right + 1;
		}
		// Pens 43, 78, 115, 159 and 218: each ink a column after its pen, but
		// View's V, whose ink starts on its pen.
		expect(boxes.map(([, pen]) => pen)).toEqual([43, 78, 115, 159, 218]);
		expect(boxes[0]).toEqual([37, 43, 71]);
		expect(boxes[1]).toEqual([72, 78, 108]);
		// No title, the Help and Application menus' included, is laid by
		// `_Menu.scss` any more.
		expect(css).not.toContain("var(--menu-title-padding)");
	});

	it("draws the apple at its own size and any other image in a small icon's cell (finding 1)", () => {
		const img = declarations(`${APPLE} > p > img`);
		expect([px(img.width), px(img.height)]).toEqual([16, 16]);
		expect(img["object-fit"]).toBe("scale-down");
		expect(img["object-position"]).toBe("center top");
		expect(img["image-rendering"]).toBe("pixelated");
		// Its top on the bar's row 2, as the apple's.
		expect(img["align-self"]).toBe("flex-start");
		expect(img.margin).toBe("var(--control-frame-width) 0 0");
	});
});

describe("Platinum's menu rows, as Mac OS 8.5 draws them (M1)", () => {
	it("sizes a menu to its widest row, never wrapping a title", () => {
		const icon = declarations(
			`${SCOPE} ${LISTS} .classicyMenuItem.classicyMenuItemHasImage`,
		);
		expect([px(icon.height), px(icon["line-height"])]).toEqual([18, 18]);
		const list = declarations(`${SCOPE} ${LISTS}`);
		expect([list["min-width"], list.width]).toEqual(["0", "max-content"]);
		const row = declarations(`${SCOPE} ${LISTS} .classicyMenuItem`);
		expect([row["white-space"], row["flex-wrap"]]).toEqual([
			"nowrap",
			"nowrap",
		]);
	});

	it("puts the title's ink 22 px in, 40 after an icon at 19, the mark at 4", () => {
		const row = declarations(`${SCOPE} ${LISTS} .classicyMenuItem`);
		expect(ROW + px(row["padding-left"]) + BEARING).toBe(22);
		const imageRow = declarations(
			`${SCOPE} ${LISTS} .classicyMenuItem.classicyMenuItemHasImage`,
		);
		const icon = ROW + px(imageRow["padding-left"]);
		expect(icon).toBe(19);
		const img = declarations(`${SCOPE} ${LISTS} .classicyMenuItem img`);
		expect(px(img.width)).toBe(16);
		expect(icon + px(img.width) + px(img["margin-right"]) + BEARING).toBe(40);
		const mark = declarations(`${SCOPE} ${LISTS} .classicyMenuItemCheck`);
		expect(ROW + px(row["padding-left"]) + px(mark["margin-left"])).toBe(4);
		// It hangs in the margin: no room taken.
		expect(px(mark.width) + px(mark["margin-left"])).toBe(0);
	});

	it("leaves 13 px after the widest title's ink and 16 after a command key's", () => {
		const title = declarations(`${SCOPE} ${LISTS} .classicyMenuItem > p`);
		expect(ROW + px(title["padding-right"]) + BEARING).toBe(13);
		const key = declarations(
			`${SCOPE} ${LISTS} .classicyMenuItem .classicyMenuItemKeyboardShortcut`,
		);
		expect(ROW + px(key["padding-right"])).toBe(16);
	});

	it("draws pop-up lists' rows the same way", () => {
		const row = declarations(`${SCOPE} .classicyPopUpMenuListItem`);
		const start = 2 * knobs.window.borderSize;
		expect(start + px(row["padding-left"]) + BEARING).toBe(22);
		const check = declarations(`${SCOPE} .classicyPopUpMenuCheck`);
		expect(start + px(row["padding-left"]) + px(check["margin-left"])).toBe(4);
	});

	// The owner's ruling of 2026-12-28: a row is its line alone. Measured in
	// the example app, the current item's row was 25 px and the others 20;
	// each is now a pull-down's 16.
	it("gives a pop-up list's rows no room above or below their line, a menu row tall at least", () => {
		const row = declarations(`${SCOPE} .classicyPopUpMenuListItem`);
		expect(row["margin-block"]).toBe("0");
		expect(row["padding-block"]).toBe("0");
		expect(row["min-height"]).toBe(
			"max(var(--menu-row-height), var(--ui-font-line-height))",
		);
		expect(knobs.menu.rowHeight).toBe(16);
	});

	it("sets the check's gutter at the label's size, so the current item's row is no taller", () => {
		expect(declarations(`${SCOPE} .classicyPopUpMenuCheck`)["font-size"]).toBe(
			declarations(`${SCOPE} .classicyPopUpMenuListItemLabel`)["font-size"],
		);
	});

	it("gives a group's title an item's row: the labels' size, its line centered, no room above or below", () => {
		const title = declarations(`${SCOPE} .classicyPopUpMenuGroupHeader`);
		const row = declarations(`${SCOPE} .classicyPopUpMenuListItem`);
		expect(title["min-height"]).toBe(row["min-height"]);
		expect(title["padding-block"]).toBe("0");
		// The labels' size, not the desktop's, which the list (a portal
		// into the desktop) would hand it: at 16 px its line alone is
		// taller than a menu row.
		expect(title["font-size"]).toBe(
			declarations(`${SCOPE} .classicyPopUpMenuListItemLabel`)["font-size"],
		);
		// Centered in the row as an item's label is in its flex row (the
		// base sheet's `align-items: center`).
		expect(title.display).toBe("flex");
		expect(title["align-items"]).toBe("center");
	});
});

// Mac OS 8.1's Find File, its location pop-up open
// (`resources/screenshots/find-file/81-location-popup.png`): the menu's
// frame ends at x 301 and its shadow at 302, and the control's tab shows
// from 303 to its border at 322, held, its arrows white: two darker rows
// along the top, two lighter columns and rows along the right and bottom
// (#666666, #777777, #969696 and #A5A5A5 around a #878787 face in that
// capture, which brightens a held push button's five grays).
describe("the open pop-up menu and its tab (the owner's ruling of 2026-12-28)", () => {
	it("ends where the tab starts: the button's width less two control sizes and two border widths", () => {
		expect(declarations(`${SCOPE} .classicyPopUpMenuList`)["min-width"]).toBe(
			"calc(var(--classicy-pop-up-menu-button-width) - (var(--window-control-size) + var(--window-control-size) + var(--window-border-size) + var(--window-border-size)))",
		);
		// At the default metrics that is the tab (`--popup-arrow-width`, 21),
		// its divider, and the list's own border and padding on each side.
		const border = knobs.window.borderSize;
		expect(2 * knobs.window.controlSize + 2 * border).toBe(
			knobs.window.controlSize * 1.75 + border + 4 * border,
		);
	});

	it("draws the tab held while the menu is open: a held push button's face and bevel", () => {
		const open = declarations(`${SCOPE} .classicyPopUpMenuIndicator.open`);
		expect(open["background-color"]).toBe(
			"var(--package-color-gray-ramp-step6, var(--color-system-05))",
		);
		expect(open["box-shadow"]).toBe(
			declarations(`${SCOPE} .classicyButton:active`)["box-shadow"],
		);
		// The arrows are not on the face, which the filter would invert too.
		expect(open["background-image"]).toBe("none");
	});

	it("inverts the arrows alone, the same art at the same size and place", () => {
		const closed = declarations(`${SCOPE} .classicyPopUpMenuIndicator`);
		const arrows = declarations(
			`${SCOPE} .classicyPopUpMenuIndicator.open::before`,
		);
		for (const p of [
			"background-image",
			"background-repeat",
			"background-position",
			"background-size",
		])
			expect(arrows[p]).toBe(closed[p]);
		expect(arrows.filter).toBe("invert(1)");
		expect(arrows.inset).toBe("0");
	});
});

describe("dimmed menu text (M2, M3)", () => {
	it("is the gray ramp's #777777 for items, command keys and bar titles", () => {
		expect(declarations(`${SCOPE} .classicyMenuItem.disabled > p`).color).toBe(
			"var(--package-color-gray-ramp-step7, var(--color-system-05))",
		);
		expect(platinum.colorFamilies).toBeDefined();
	});

	it("is the same #777777 for a grouped pop-up's group titles", () => {
		expect(declarations(`${SCOPE} .classicyPopUpMenuGroupHeader`).color).toBe(
			"var(--package-color-gray-ramp-step7, var(--color-system-05))",
		);
	});

	it("is white on a dimmed bar title drawn open", () => {
		expect(
			declarations(
				`${SCOPE} .classicyDesktopMenu > .classicyMenuItem.disabled.open > p`,
			).color,
		).toBe("var(--color-white)");
	});
});

describe("the submenu triangle and the scroll indicators (M4, M5)", () => {
	// Rows of `(x y w h)` rectangles in the art, as `classicy-px-rect`
	// layers: each layer's offset and size.
	const art = (background: string) =>
		background.split("linear-gradient(").length - 1;

	it("draws the triangle six by eleven, its apex 7 px from the right border", () => {
		const tri = declarations(
			`${SCOPE} ${LISTS} .classicyMenuItemChildMenuIndicator::after`,
		);
		expect([px(tri.width), px(tri.height)]).toEqual([6, 11]);
		// The art's right edge is a pixel past the apex column.
		expect(ROW + px(tri.right) + 1 - 1).toBe(7);
		expect(art(tri.background)).toBe(11);
	});

	it("draws the indicators eleven by six at +19, on rows 6-11 from the border", () => {
		const arrow = declarations(
			`${SCOPE} .classicyPopUpMenuScrollArrow::before`,
		);
		expect([px(arrow.width), px(arrow.height)]).toEqual([11, 6]);
		const start = 2 * knobs.window.borderSize;
		expect(start + px(arrow.left)).toBe(19);
		expect(
			start +
				px(
					declarations(`${SCOPE} .classicyPopUpMenuScrollArrowUp::before`).top,
				),
		).toBe(6);
		expect(
			start +
				px(
					declarations(`${SCOPE} .classicyPopUpMenuScrollArrowDown::before`)
						.bottom,
				),
		).toBe(6);
		expect(
			art(
				declarations(`${SCOPE} .classicyPopUpMenuScrollArrowUp::before`)
					.background,
			),
		).toBe(6);
	});

	it("puts a pull-down's or submenu's indicators on the same rows, its list unpadded", () => {
		// The indicators' box starts at the list's content edge
		// (useClassicyMenuScrollArrows: its border and its padding), and a
		// pull-down's list has no vertical padding.
		const list = declarations(`${SCOPE} ${LISTS}`);
		expect([px(list["padding-top"]), px(list["padding-bottom"])]).toEqual([
			0, 0,
		]);
		const start = knobs.menuFrame.borderWidth + px(list["padding-top"]);
		expect(
			start +
				px(
					declarations(
						`${SCOPE} ${LISTS} ~ .classicyPopUpMenuScrollArrowUp::before`,
					).top,
				),
		).toBe(6);
		expect(
			start +
				px(
					declarations(
						`${SCOPE} ${LISTS} ~ .classicyPopUpMenuScrollArrowDown::before`,
					).bottom,
				),
		).toBe(6);
		// Across, its rows start inside the frame's border and the list's
		// left padding, so ▲'s base still spans +19..+29.
		expect(
			ROW +
				px(
					declarations(
						`${SCOPE} ${LISTS} ~ .classicyPopUpMenuScrollArrow::before`,
					).left,
				),
		).toBe(19);
	});
});

describe("the bar's rows and the highlight, as 8.1 and 8.5 draw them", () => {
	it("draws the bar a white row, the face, a #999999 row and a black line: 20 rows", () => {
		// The rows are `_MenuBar.scss`'s (the window-chrome track; its
		// windowChrome.css.test.ts lays them on 8.5's capture row by row):
		// background layers over the face and the black line as the border.
		const bar = declarations(`${SCOPE} .classicyDesktopMenu`);
		expect(bar["box-shadow"]).toBe("none");
		expect(bar["border-bottom"]).toContain("var(--color-black)");
		expect(bar.background).toContain("var(--color-white)");
		expect(bar.background).toContain("--package-color-gray-ramp-step9");
		expect(bar.background).not.toContain("--control-frame-width");
	});

	it("highlights #333399 under a #6666CC row, a bar title over a #000088 row", () => {
		// A bar title's highlight is its box (`_MenuBar.scss`): three layers.
		const title = declarations(
			`${SCOPE} .classicyDesktopMenu > .classicyMenuItem.open`,
		);
		expect(title.background).toContain("var(--color-theme-04)");
		expect(title.background).toContain("var(--color-theme-06)");
		expect(title.background.trim().endsWith("var(--color-theme-05)")).toBe(
			true,
		);
		expect(title["box-shadow"]).toBe("none");
		const item = declarations(
			`${SCOPE} ${LISTS} .classicyMenuItem:not(.disabled).hover`,
		);
		expect(item["background-color"]).toBe("var(--color-theme-05)");
		expect(item["box-shadow"]).toContain(
			"inset 0 var(--window-border-size) 0 0 var(--color-theme-04)",
		);
		// The frame's bevel columns beside the row, light and dark.
		expect(item["box-shadow"]).toContain(
			"calc(var(--window-border-size) * -1) 0 0 0 var(--color-theme-04)",
		);
		expect(item["box-shadow"]).toContain(
			"var(--window-border-size) 0 0 0 var(--color-theme-06)",
		);
		// The default theme's accent ramp holds 8.x's three shades.
		expect(platinum.defaults.color.theme.slice(3, 6)).toEqual([
			0x6666cc, 0x333399, 0x000088,
		]);
	});
});

describe("the rows' height and the dividers (8.1 and 8.5 alike)", () => {
	it("makes a row 16 px, 18 with an icon, and a divider a 6 px slot with its line 2 px in", () => {
		const row = declarations(`${SCOPE} ${LISTS} .classicyMenuItem`);
		expect([px(row.height), px(row["line-height"])]).toEqual([16, 16]);
		const list = declarations(`${SCOPE} ${LISTS}`);
		expect([list["padding-top"], list["padding-bottom"]]).toEqual(["0", "0"]);
		const divider = declarations(
			`${SCOPE} ${LISTS} > .classicySeparatorHorizontal`,
		);
		const line = 2; // the divider's own two rows, its line and its highlight
		expect(px(divider["margin-top"])).toBe(2);
		expect(
			px(divider["margin-top"]) +
				line +
				px(divider["margin-bottom"].replace("var(--control-frame-width)", "2")),
		).toBe(6);
	});
});
