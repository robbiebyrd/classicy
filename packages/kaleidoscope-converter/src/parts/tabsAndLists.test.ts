import { readFileSync } from "node:fs";
import { composeTab } from "@khawkins98/scriptoscope";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { UNCHECKED_REASON } from "../check.ts";
import { KEEP_BOX } from "../emit/controlCss.ts";
import { ArtStore, type Rules, scopeOf } from "../emit/sheet.ts";
import { BODY_PATTERN_REASON } from "../models/face.ts";
import { type Converted, WINDOW_ROWS } from "../parts.ts";
import { crop, fromPixels, type Image } from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { withoutElements } from "../testing/sources.ts";
import { PARTS } from "./index.ts";
import { convertTabsAndLists, TAB_AND_LIST_ROWS } from "./tabsAndLists.ts";

const SCOPE = scopeOf("test");
const WRAPPER = ".classicyTabButtonWrapper";
const BUTTON = ".classicyTabButton";
const SMALL = ".classicyTabsSizeSmall";
const DISABLED = ":has(.classicyTabButton:disabled)";
const PANE = ".classicyTabsHolder";
const HEADER = ".classicyWindowHeader";
const COLUMN = "th.classicyTableColumnHeader";
const FINDER_LIST = ".classicyFileBrowserViewTableContainer";
const ICON_VIEW = ".classicyFileBrowserFill:not(.classicyFileBrowserFillList)";
const NO_ART = "the scheme has no art for it";

let source: SchemeSource;
let converted: Converted;
const convert = async (from: SchemeSource) =>
	convertTabsAndLists(from, SCOPE, new ArtStore());
beforeAll(async () => {
	source = await readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
	converted = await convert(source);
});
afterAll(() => source.dispose());

const reportOf = ({ reports }: Converted, part: string) =>
	reports.find((report) => report.part === part);
const modelOf = ({ models }: Converted, part: string) => {
	const model = models.find((each) => each.part === part);
	if (!model) throw new Error(`no model of ${part}`);
	return model;
};

/** Every rule of a sub-layer: its selectors without the scope, and its body. */
const rulesIn = (css: string) =>
	css
		.split("\n")
		.filter((line) => line !== "")
		.map((line) => {
			const [selectors, body] = line.split(" { ");
			return {
				selector: selectors.replaceAll(`${SCOPE} `, ""),
				declarations: body.replace(/ }$/, "").split(/; (?![^"(]*"\))/),
			};
		});

/** The declarations of the one rule with this selector. */
function declarationsOf(css: string, selector: string): string[] {
	const found = rulesIn(css).filter((each) => each.selector === selector);
	expect(found, selector).toHaveLength(1);
	return found[0].declarations;
}
const propertyOf = (declarations: string[], property: string) =>
	declarations
		.find((each) => each.startsWith(`${property}: `))
		?.slice(property.length + 2);
const schemeOf = (selector: string, property: string, from = converted) =>
	propertyOf(declarationsOf(from.rules.scheme, selector), property);
const resetOf = (selector: string, from = converted) =>
	declarationsOf(from.rules.reset, selector);

const layersOf = (background: string | undefined) =>
	background?.match(/url\("[^"]*"\)[^,]*/g) ?? [];
const pixelAt = (image: Image | null, x: number, y: number) => [
	...(image ? crop(image, { x, y, w: 1, h: 1 }).data : []),
];
const allRules = ({ reset, scheme }: Rules) => reset + scheme;

describe("the tabs, their pane and the header band", () => {
	it("reports the tabs, their pane and the header band as unchecked", () => {
		for (const part of [
			"tabs.large",
			"tabs.small",
			"tabs.pane",
			"window.header",
		])
			expect(reportOf(converted, part)).toEqual({
				part,
				status: "unchecked",
				reason: UNCHECKED_REASON,
			});
	});

	it("cuts a tab from the one size Scriptoscope draws", async () => {
		// Scriptoscope draws the small tab, and the large one only for a scheme
		// without it: the fixture's small art is 13 by 21, its large 15 by 23.
		const small = modelOf(converted, "tabs.small");
		for (const [state, selected, height] of [
			["rear", false, 21],
			["front", true, 22],
		] as const) {
			const composed = await composeTab(source.owned, { selected });
			if (!composed) throw new Error("no composition");
			expect([composed.width, composed.height]).toEqual([18, height]);
			expect(small.draw(state, 18, height)).toEqual(fromPixels(composed));
		}

		for (const [selector, corner, height] of [
			[WRAPPER, 7, "23px"],
			[`${WRAPPER}.selected`, 7, "24px"],
			[`${SMALL} ${WRAPPER}`, 6, "21px"],
			[`${SMALL} ${WRAPPER}.selected`, 6, "22px"],
		] as const) {
			expect(schemeOf(selector, "height")).toBe(height);
			const layers = layersOf(schemeOf(selector, "background"));
			expect(layers, selector).toHaveLength(3);
			const middle = `calc(100% - ${2 * corner}px) 100% no-repeat`;
			for (const place of [
				` 100% 0 / ${corner}px 100% no-repeat`,
				` 0 0 / ${corner}px 100% no-repeat`,
				` ${corner}px 0 / ${middle}`,
			])
				expect(layers.filter((layer) => layer.endsWith(place))).toHaveLength(1);
		}
		expect(resetOf(WRAPPER)).toEqual([
			"clip-path: none",
			"background-image: none",
		]);
	});

	it("maps the tab's states", () => {
		const { scheme } = converted.rules;
		for (const set of ["", `${SMALL} `]) {
			const [rear, front] = [`${set}${WRAPPER}`, `${set}${WRAPPER}.selected`];
			const backgrounds = [rear, front]
				.flatMap((tab) => [tab, `${tab}:active`, `${tab}${DISABLED}`])
				.map((selector) => schemeOf(selector, "background"));
			expect(new Set(backgrounds).size, set).toBe(6);
			const text = `${set}${BUTTON}`;
			expect(schemeOf(text, "color")).toBe("rgb(39 37 30)");
			expect(schemeOf(`${text}.selected`, "color")).toBe("rgb(39 37 30)");
			expect(schemeOf(`${text}:disabled`, "color")).toBe("rgb(118 110 96)");
		}
		// A rule with a pressed or a disabled form follows the one at rest.
		const order = rulesIn(scheme).map(({ selector }) => selector);
		expect(order.indexOf(`${WRAPPER}:active`)).toBeGreaterThan(
			order.indexOf(`${WRAPPER}.selected`),
		);
		expect(order.indexOf(`${SMALL} ${WRAPPER}`)).toBeGreaterThan(
			order.indexOf(`${WRAPPER}.selected${DISABLED}`),
		);
	});

	it("gives a scroll arrow's glyph the color of its tab's text", () => {
		for (const [side, edge] of [
			["Left", "end"],
			["Right", "start"],
		])
			expect(
				resetOf(`.classicyTabScrollButton${side} .classicyTabScrollGlyph`),
			).toEqual([`border-inline-${edge}-color: currentcolor`]);
	});

	it("gives a tab's button the tab's height", () => {
		expect(schemeOf(BUTTON, "height")).toBe("23px");
		expect(schemeOf(`${BUTTON}.selected`, "height")).toBe("24px");
		expect(schemeOf(`${SMALL} ${BUTTON}`, "height")).toBe("21px");
		expect(schemeOf(`${SMALL} ${BUTTON}.selected`, "height")).toBe("22px");
	});

	it("laps the strip over the pane by the front tab's extra rows", () => {
		const { scheme } = converted.rules;
		const ROW = ".classicyTabButtonsRow";
		const BOTTOM = ".classicyTabStripBottom";
		for (const [top, bottom] of [
			[ROW, `${BOTTOM} ${ROW}`],
			[`${SMALL} ${ROW}`, `${BOTTOM}${SMALL} ${ROW}`],
		]) {
			// A scroll arrow is a rear tab: it stands level with them.
			expect(declarationsOf(scheme, top)).toEqual([
				"margin-bottom: -1px",
				"align-items: flex-start",
			]);
			expect(declarationsOf(scheme, bottom)).toEqual([
				"margin-top: -1px",
				"margin-bottom: 0",
				"align-items: flex-end",
			]);
		}
		expect(declarationsOf(scheme, `${BOTTOM} .classicyButtonsHolder`)).toEqual([
			"align-items: flex-end",
		]);
	});

	it("does not pull the strip off its pane when the front tab is no taller", async () => {
		// The front art stands in for the missing rear, so both are as tall.
		const bare = await convert(withoutElements(source, [-9983]));
		expect(schemeOf(".classicyTabButtonsRow", "margin-bottom", bare)).toBe("0");
		expect(reportOf(bare, "tabs.large")).toEqual({
			part: "tabs.large",
			status: "approximate",
			reason: "no rear art; the front art is used",
		});
	});

	it("draws one set of tabs for both sizes when the scheme has one", async () => {
		const large = [-9983, -9982, -9984, -9980, -9979, -9981];
		const small = [-9975, -9974, -9976, -9972, -9971, -9973];
		for (const [missing, lacking, used, height] of [
			[small, "small", "large", "23px"],
			[large, "large", "small", "21px"],
		] as const) {
			const bare = await convert(withoutElements(source, [...missing]));
			expect(schemeOf(WRAPPER, "height", bare)).toBe(height);
			expect(bare.rules.scheme).not.toContain(`${SMALL} ${WRAPPER}`);
			expect(reportOf(bare, `tabs.${lacking}`)).toEqual({
				part: `tabs.${lacking}`,
				status: "approximate",
				reason: `no ${lacking} art; the ${used} art is used`,
			});
			expect(reportOf(bare, `tabs.${used}`)?.status).toBe("unchecked");
		}
		const none = await convert(withoutElements(source, [...large, ...small]));
		for (const part of ["tabs.large", "tabs.small"])
			expect(reportOf(none, part)).toEqual({
				part,
				status: "not-converted",
				reason: NO_ART,
			});
		expect(allRules(none.rules)).not.toContain("classicyTabButton");
	});

	it("draws the pane and the header band from their records", () => {
		const DIM = ".classicyWindowContentsDimmed";
		expect(resetOf(PANE)).toEqual(KEEP_BOX);
		expect(resetOf(".classicyTabActiveContent")).toEqual([
			"background-color: transparent",
		]);
		const panes = [
			PANE,
			`${SMALL} ${PANE}`,
			`${DIM} ${PANE}`,
			`${DIM} ${SMALL} ${PANE}`,
		];
		// The four corners, the four edges and the center.
		for (const selector of panes)
			expect(layersOf(schemeOf(selector, "background"))).toHaveLength(9);
		expect(schemeOf(panes[2], "background")).not.toBe(
			schemeOf(panes[0], "background"),
		);

		expect(resetOf(HEADER)).toEqual(KEEP_BOX);
		expect(resetOf(`${HEADER}::before, ${HEADER}::after`)).toEqual([
			"content: none",
		]);
		for (const [selector, color] of [
			[HEADER, "rgb(39 37 30)"],
			[".classicyWindowHeaderDimmed", "rgb(118 110 96)"],
		]) {
			expect(layersOf(schemeOf(selector, "background"))).toHaveLength(9);
			expect(schemeOf(selector, "color")).toBe(color);
		}
	});

	it("leaves the text's sample pixel out of the pane and the band", () => {
		// It lies at the middle of the art, whose face hides it.
		const face = [244, 240, 230, 255];
		expect(pixelAt(source.element(-9977)?.image ?? null, 6, 6)).toEqual([
			39, 37, 30, 255,
		]);
		for (const [part, state] of [
			["tabs.pane", "large"],
			["tabs.pane", "smallDisabled"],
			["window.header", "normal"],
		]) {
			const drawn = modelOf(converted, part).draw(state, 90, 30);
			for (const x of [20, 45, 46, 70])
				expect(pixelAt(drawn, x, 15)).toEqual(face);
		}
	});

	it("gives a group box's title on the pane the pane's color", () => {
		const legend = `${PANE} .classicyControlGroupLegend`;
		for (const selector of [
			legend,
			`${SMALL} ${legend}`,
			`.classicyWindowContentsDimmed ${legend}`,
		])
			expect(declarationsOf(converted.rules.scheme, selector)).toEqual([
				"background-color: rgb(244 240 230)",
			]);
	});

	it("clears the band's shadow where the scheme has no band", async () => {
		// The shadow's outer line would lie over the scheme's window frame.
		const bare = await convert(withoutElements(source, [-9567, -9568]));
		expect(reportOf(bare, "window.header")).toEqual({
			part: "window.header",
			status: "not-converted",
			reason: NO_ART,
		});
		expect(resetOf(HEADER, bare)).toEqual(["box-shadow: none"]);
		expect(bare.rules.scheme).not.toContain(HEADER);
	});

	it("says so when a body's pattern is not drawn", async () => {
		const patterned = [-9983, -9975, -9977, -9567];
		const result = await convert({
			...source,
			element: (id) => {
				const found = source.element(id);
				return found && patterned.includes(id)
					? {
							...found,
							element: { ...found.element, bodyPattern: "utility-pattern" },
						}
					: found;
			},
		});
		for (const part of [
			"tabs.large",
			"tabs.small",
			"tabs.pane",
			"window.header",
		])
			expect(reportOf(result, part), part).toEqual({
				part,
				status: "approximate",
				reason: BODY_PATTERN_REASON,
			});
	});

	it("borrows the nearest art for a missing pane, band or tab", async () => {
		const bare = await convert(
			withoutElements(source, [-9978, -9568, -9982, -9974]),
		);
		for (const [part, reason] of [
			["tabs.large", "no rearPressed art; the rear art is used"],
			["tabs.small", "no rearPressed art; the rear art is used"],
			["tabs.pane", "no largeDisabled art; the large art is used"],
			["window.header", "no dimmed art; the normal art is used"],
		])
			expect(reportOf(bare, part)).toEqual({
				part,
				status: "approximate",
				reason,
			});
		expect(schemeOf(`${WRAPPER}:active`, "background", bare)).toBe(
			schemeOf(WRAPPER, "background", bare),
		);
	});

	it("keeps the pictures inside a tab, a pane and a band smooth", () => {
		for (const parent of [WRAPPER, PANE, HEADER, COLUMN])
			expect(schemeOf(`${parent} > *`, "image-rendering")).toBe("auto");
	});
});

describe("the lists", () => {
	it("converts the list header exactly", async () => {
		expect(reportOf(converted, "list.header")).toEqual({
			part: "list.header",
			status: "exact",
			differingPixels: 0,
			checkedSizes: ["131x21"],
		});
		expect(resetOf(COLUMN)).toEqual(KEEP_BOX);
		expect(resetOf(".classicyTableHeaderGroup")).toEqual(["background: none"]);
		expect(layersOf(schemeOf(COLUMN, "background")).length).toBeGreaterThan(0);
		expect(schemeOf(COLUMN, "color")).toBe("rgb(39 37 30)");
		// The sorted column's header has no art of its own.
		expect(allRules(converted.rules)).not.toMatch(/ColumnHeader\S*\.selected/);

		const bare = await convert(withoutElements(source, [-9567]));
		expect(reportOf(bare, "list.header")).toEqual({
			part: "list.header",
			status: "not-converted",
			reason: NO_ART,
		});
		expect(allRules(bare.rules)).not.toContain("classicyTableColumnHeader");
	});

	it("writes the list's colors", () => {
		expect(reportOf(converted, "list.colors")).toEqual({
			part: "list.colors",
			status: "exact",
		});
		const { scheme } = converted.rules;
		const face = "background-color: rgb(244 240 230)";
		const text = "color: rgb(39 37 30)";
		for (const [selector, declarations] of [
			[".classicyTableContainer", [face]],
			["tr.classicyTableRow:not(.selected)", [face, text]],
			[".classicyScrollArea.classicyListBox:not(.disabled)", [face]],
			[
				".classicyListBox:not(.disabled) .classicyListBoxOption:not(.selected, .disabled)",
				[text],
			],
			[`${FINDER_LIST} td.classicyTableCellSorted`, [face]],
			[
				`${FINDER_LIST}.classicyTableContainer`,
				[
					"background-image: linear-gradient(rgb(244 240 230), rgb(244 240 230))",
				],
			],
			[
				"tr.classicyTableRow",
				[
					"border-top-color: rgb(207 199 184)",
					"border-bottom-color: rgb(207 199 184)",
				],
			],
			[ICON_VIEW, [face]],
			// The fill is as wide as the window: a view that scrolls goes past it.
			[
				`.classicyScrollAreaViewport:has(> .classicyWindowContentsInner > ${ICON_VIEW})`,
				[face],
			],
		] as const)
			expect(declarationsOf(scheme, selector), selector).toEqual(declarations);
	});

	it("keeps the list's color under a selected name", () => {
		// These two lists highlight the name alone: the core gives a selected
		// row their face, which is now the scheme's.
		expect(
			declarationsOf(
				converted.rules.scheme,
				`${FINDER_LIST} tr.classicyTableRow.selected, .classicyFindFileResults .classicyFindFileResultsList tr.classicyTableRow.selected`,
			),
		).toEqual(["background-color: rgb(244 240 230)", "color: rgb(39 37 30)"]);
	});

	it("tells the list's colors apart", async () => {
		// Four of the fixture's elements stand in for the four colors.
		const ids: Record<number, number> = {
			[-9550]: -9982,
			[-9549]: -9980,
			[-9548]: -9983,
			[-9551]: -9552,
		};
		const { rules, models } = await convert({
			...source,
			element: (id) => {
				const as = ids[id] === undefined ? null : source.element(ids[id]);
				const own = source.element(id);
				if (!as || !own) return own;
				const { background } = as.element.colorSamples ?? {};
				const { colorSamples } = own.element;
				if (!colorSamples || !background) return own;
				return {
					...own,
					element: {
						...own.element,
						colorSamples: {
							...colorSamples,
							background:
								id === -9549
									? { ...background, displayRgb: [1, 2, 3] }
									: background,
						},
					},
				};
			},
		});
		const { scheme } = rules;
		expect(declarationsOf(scheme, ".classicyTableContainer")).toEqual([
			"background-color: rgb(207 199 184)",
		]);
		expect(
			declarationsOf(scheme, `${FINDER_LIST} td.classicyTableCellSorted`),
		).toEqual(["background-color: rgb(1 2 3)"]);
		expect(declarationsOf(scheme, "tr.classicyTableRow")).toContain(
			"border-top-color: rgb(244 240 230)",
		);
		expect(declarationsOf(scheme, ICON_VIEW)).toEqual([
			"background-color: rgb(255 253 245)",
		]);
		const model = models.find(({ part }) => part === "list.colors");
		expect(
			["background", "listBox", "sort", "divider", "iconView"].map((state) =>
				pixelAt(model?.draw(state, 3, 2) ?? null, 2, 1),
			),
		).toEqual([
			[207, 199, 184, 255],
			[207, 199, 184, 255],
			[1, 2, 3, 255],
			[244, 240, 230, 255],
			[255, 253, 245, 255],
		]);
	});

	it("draws the sorted column as the list where the scheme has no color for it", async () => {
		const bare = await convert(withoutElements(source, [-9549, -9548]));
		expect(reportOf(bare, "list.colors")).toEqual({
			part: "list.colors",
			status: "approximate",
			reason: "no sort color; the background color is used",
		});
		expect(
			declarationsOf(
				bare.rules.scheme,
				`${FINDER_LIST} td.classicyTableCellSorted`,
			),
		).toEqual(["background-color: rgb(244 240 230)"]);
		// Platinum's lines stay.
		expect(bare.rules.scheme).not.toContain("border-top-color");

		const lines = await convert(withoutElements(source, [-9548]));
		expect(reportOf(lines, "list.colors")).toEqual({
			part: "list.colors",
			status: "approximate",
			reason: "no divider color; Platinum's is kept",
		});
	});
});

describe("the desktop's text and the dialogs", () => {
	it("writes the desktop text's colors", () => {
		expect(reportOf(converted, "desktop.text")).toEqual({
			part: "desktop.text",
			status: "exact",
		});
		expect(
			declarationsOf(
				converted.rules.scheme,
				".classicyDesktopIcon:not(.selected) p",
			),
		).toEqual(["color: rgb(39 37 30)", "background: rgb(255 253 245)"]);
	});

	it("reports a color the scheme lacks as not converted", async () => {
		const reason = "the scheme has no color for it";
		expect(reportOf(converted, "dialog.colors")).toEqual({
			part: "dialog.colors",
			status: "not-converted",
			reason,
		});
		expect(allRules(converted.rules)).not.toContain("Modal");
		const bare = await convert(
			withoutElements(source, [-9550, -9549, -9548, -9551, -9552]),
		);
		for (const part of ["list.colors", "desktop.text"])
			expect(reportOf(bare, part)).toEqual({
				part,
				status: "not-converted",
				reason,
			});
		expect(bare.rules.scheme).not.toMatch(/TableRow|ListBox|DesktopIcon/);
	});

	it("writes the dialog's color under each modal kind", async () => {
		// The fixture has neither id: the list's divider stands in for both.
		const { reports, rules } = await convert({
			...source,
			element: (id) =>
				source.element(id === -9776 || id === -9775 ? -9548 : id),
		});
		expect(reports.slice(-2)).toEqual([
			{ part: "dialog.colors", status: "exact" },
			{ part: "dialog.colors#inactive", status: "unused" },
		]);
		const modals = [
			"window.movable-modal",
			"window.dialog",
			"window.alert",
			"window.movable-alert",
		].map(
			(name) =>
				`${WINDOW_ROWS.find(({ part }) => part === name)?.kind?.selector}:not(.finderOpenWithWindow, .finderOpenWithAlertWindow) .classicyWindowContentsModal`,
		);
		const face =
			"background-color: var(--classicy-window-contents-bg, rgb(207 199 184))";
		expect(declarationsOf(rules.scheme, modals.join(", "))).toEqual([face]);
		// A title on a tab pane has the pane's color, in a dialog too.
		expect(
			declarationsOf(
				rules.scheme,
				modals
					.map(
						(modal) =>
							`${modal} .classicyControlGroupLegend:not(.classicyTabsHolder *)`,
					)
					.join(", "),
			),
		).toEqual([face]);
	});
});

it("reports the rows and models them in the table's order", () => {
	const parts = [
		"tabs.large",
		"tabs.small",
		"tabs.pane",
		"window.header",
		"list.header",
		"list.colors",
		"desktop.text",
		"dialog.colors",
	];
	expect(TAB_AND_LIST_ROWS.map(({ part }) => part)).toEqual(parts);
	expect(converted.reports.map(({ part }) => part)).toEqual(parts);
	expect(converted.models.map(({ part, states }) => [part, ...states])).toEqual(
		[
			[
				"tabs.large",
				...["rear", "rearPressed", "rearDisabled"],
				...["front", "frontPressed", "frontDisabled"],
			],
			[
				"tabs.small",
				...["rear", "rearPressed", "rearDisabled"],
				...["front", "frontPressed", "frontDisabled"],
			],
			["tabs.pane", "large", "small", "largeDisabled", "smallDisabled"],
			["window.header", "normal", "dimmed"],
			["list.header", "normal"],
			["list.colors", "background", "listBox", "sort", "divider", "iconView"],
			["desktop.text", "text"],
		],
	);
	expect(PARTS).toContainEqual({
		rows: TAB_AND_LIST_ROWS,
		convert: convertTabsAndLists,
	});
});
