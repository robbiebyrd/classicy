import path from "node:path";
import classNames from "classnames";
import * as sass from "sass";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { scrollClassicyIntoViewWithin } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollIntoView.internal";

/**
 * #271: Finder list windows drew two sets of scroll bars — the window's own
 * (always drawn since #262) and the generic table container's, which filled
 * the window absolutely and scrolled itself. The Finder variant must leave the
 * window contents box as the only scroller.
 *
 * jsdom does no layout, so (like ClassicyWindow.resizer.test.ts) this asserts
 * the invariants on the compiled stylesheet.
 */

// vitest's root is the repo root, and jsdom leaves import.meta.url as a
// non-file URL, so resolve from the project root.
const css = sass.compile(
	path.resolve(
		process.cwd(),
		"src/SystemFolder/SystemResources/File/ClassicyFileBrowserViewTable.scss",
	),
	{ style: "expanded" },
).css;

const rule = (selector: string): Record<string, string> => {
	// `expanded` output puts one declaration per line; anchor the selector at a
	// line start so a longer selector sharing its prefix can't match.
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

describe("Finder list view container styles (#271)", () => {
	const container = rule(
		".classicyFileBrowserViewTableContainer.classicyTableContainer",
	);

	it("does not scroll itself, so the window is the only scroller", () => {
		expect(container.overflow).toBe("visible");
	});

	it("is not absolutely positioned over the window contents", () => {
		expect(container.position).not.toBe("absolute");
	});

	it("grows with its rows rather than being pinned to the window height", () => {
		expect(container.height).not.toBe("100%");
		expect(container["min-height"]).toBe("100%");
	});

	it("drops the scroller-edge focus ring", () => {
		expect(
			rule(
				".classicyFileBrowserViewTableContainer.classicyTableContainer:focus",
			).outline,
		).toBe("0");
	});

	it("keeps keyboard-scrolled rows clear of the sticky header", () => {
		expect(
			rule(
				".classicyFileBrowserViewTableHeaderInList .classicyFileBrowserViewTableRow",
			)["scroll-margin-top"],
		).toBeDefined();
	});

	// Round 3, round 2's finding 1: with the column titles above the list
	// (System 7's "aboveList") the scroller has no header to keep clear of,
	// so a row carries no margin and Up Arrow onto a row the list shows whole
	// scrolls nothing.
	it("gives a row no scroll margin unless the header is in the list", () => {
		expect(css).not.toMatch(/^\.classicyFileBrowserViewTableRow \{/m);
		expect(css.match(/scroll-margin-top/g)).toHaveLength(1);
	});
});

// Story 0197-s0z, fix round 3: a selected item's icon darkens by a filter
// unless it draws the active package's own selected image (System 7's),
// which ClassicyIconImage marks `classicyIconSelectedImage`. The filter is
// Mac OS 8.5's, every channel halved (finder round 4, the 8.5 audit's F5).
describe("the Finder list view's selected icon", () => {
	it("darkens only an icon that draws no selected image", () => {
		expect(
			rule(
				":where(.classicyFileBrowserViewTableRow).selected .classicyFileBrowserViewTableRowIcon:not(.classicyIconSelectedImage)",
			),
		).toEqual({ filter: "brightness(50%)" });
		expect(css).not.toMatch(
			/\.selected \.classicyFileBrowserViewTableRowIcon \{/,
		);
	});
});

// The row pitch: a theme's optional `fileBrowserList.rowPadding` is the
// space above and below a row's icon and label (Platinum: 1, HIGOS8
// Fig. 2-24's 18 px rows around 16 px icons); without it the icon spacing
// stays all round, as before.
describe("the Finder list view's row pitch", () => {
	const SPACING = "var(--file-browser-list-icon-spacing)";
	const BLOCK = `var(--file-browser-list-row-padding, ${SPACING})`;

	it("pads a row's icon and label above and below by the theme's row padding, else the icon spacing", () => {
		expect(rule(".classicyFileBrowserViewTableRowIcon").margin).toBe(
			`${BLOCK} ${SPACING}`,
		);
		expect(rule(".classicyFileBrowserViewTableRowIconLabel").padding).toBe(
			`${BLOCK} ${SPACING}`,
		);
	});
});

// Round 3, round 2's finding 1: the scroll margin keeps a row clear of the
// sticky column header drawn in the list's own scroller (Platinum's
// "inList"). System 7 draws the titles above the list ("aboveList"), outside
// the scroller, where the same margin scrolled a row the list already showed
// whole: End, then Up Arrow twice in a short list, scrolled the list from 34
// to 30 and then 12 with each row wholly in view. The compiled sheet is
// applied with its theme variables resolved as a browser would (12 + 6 + 6,
// which jsdom cannot compute), and each row is revealed as the list's cursor
// reveals it (`scrollClassicyIntoViewWithin`).
describe("the Finder list rows' scroll margin, by where the column titles are", () => {
	const ROW = 18;
	let sheet: HTMLStyleElement;
	beforeAll(() => {
		sheet = document.createElement("style");
		sheet.textContent = css.replace(
			/calc\(var\(--ui-font-size\) \+ var\(--window-padding-size\) \+ var\(--window-padding-size\)\)/g,
			"24px",
		);
		document.head.append(sheet);
	});
	afterAll(() => sheet.remove());

	// A list scroller 56 px high at y 106 holding 6 rows of 18 px (Macintosh
	// HD's list shrunk, as the review's), each laid out below the scroller's
	// top and moved by its scroll.
	const list = (titles: "inList" | "aboveList") => {
		const scroller = document.createElement("div");
		scroller.style.overflowX = "auto";
		scroller.style.overflowY = "auto";
		Object.defineProperty(scroller, "clientHeight", { value: 56 });
		Object.defineProperty(scroller, "clientWidth", { value: 300 });
		scroller.getBoundingClientRect = () =>
			({
				left: 0,
				top: 106,
				right: 300,
				bottom: 162,
				width: 300,
				height: 56,
			}) as DOMRect;
		const container = document.createElement("div");
		container.className = classNames(
			"classicyFileBrowserViewTableContainer",
			titles === "inList" && "classicyFileBrowserViewTableHeaderInList",
		);
		scroller.append(container);
		document.body.append(scroller);
		const rows = Array.from({ length: 6 }, (_, i) => {
			const row = document.createElement("div");
			row.className = "classicyFileBrowserViewTableRow";
			row.getBoundingClientRect = () => {
				const top = 106 + i * ROW - scroller.scrollTop;
				return {
					left: 0,
					top,
					right: 300,
					bottom: top + ROW,
					width: 300,
					height: ROW,
				} as DOMRect;
			};
			container.append(row);
			return row;
		});
		return { scroller, rows };
	};

	it("above the list: Up Arrow onto a row the list shows whole scrolls nothing", () => {
		const { scroller, rows } = list("aboveList");
		expect(getComputedStyle(rows[0]).scrollMarginTop).not.toBe("24px");
		scrollClassicyIntoViewWithin(rows[5]);
		const end = scroller.scrollTop;
		expect(end).toBe(6 * ROW - 56);
		// Rows 4 and 3 show whole (their tops at 126 and 108): no scroll.
		scrollClassicyIntoViewWithin(rows[4]);
		expect(scroller.scrollTop).toBe(end);
		scrollClassicyIntoViewWithin(rows[3]);
		expect(scroller.scrollTop).toBe(end);
		scroller.remove();
	});

	it("in the list: a row comes to rest below the sticky header", () => {
		const { scroller, rows } = list("inList");
		expect(getComputedStyle(rows[0]).scrollMarginTop).toBe("24px");
		scrollClassicyIntoViewWithin(rows[5]);
		scrollClassicyIntoViewWithin(rows[3]);
		// Row 3's top, less its 24 px margin, at the list's top.
		expect(scroller.scrollTop).toBe(3 * ROW - 24);
		scroller.remove();
	});
});
