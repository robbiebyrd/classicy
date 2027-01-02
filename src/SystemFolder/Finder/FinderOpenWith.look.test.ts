import { compile } from "sass";
import { describe, expect, it } from "vitest";
import {
	compileScss,
	cssRuleLookup,
	PLATINUM_ROOT,
	PLATINUM_STYLES_DIR,
	parseCssRules,
	platinumSassOptions,
	scssRule,
} from "@/__tests__/compiledCss";
import {
	CLASSICY_CORE_DEFAULT_THEME,
	CLASSICY_CORE_MEASUREMENT_DEFAULTS,
} from "@/Appearance/ClassicyCoreTheme";
import { getThemeVars } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import platinumJson from "../../../packages/appearance/platinum/src/platinum.json";

/**
 * The Easy Open dialog's look, and the highlight, list bar, type size and
 * dimmed default ring it shares (the feature-review integration's finder fix
 * round, findings 10 to 14). Mac OS 8.1 on Infinite Mac
 * (packages/appearance/platinum/resources/screenshots/easy-open/): the box is
 * 437 px wide with its frame, white, framed in black with a light bevel at
 * the top and left, a two-pixel dark one at the right and bottom and a
 * one-pixel shadow; its paragraphs are in the system font its controls use;
 * a selected row is the Highlight Color, as selected text is; the dimmed Open
 * keeps its default ring in grays.
 */
const platinum = parseCssRules(
	compile(`${PLATINUM_STYLES_DIR}/platinum.scss`, platinumSassOptions()).css,
);
const rule = cssRuleLookup(platinum, PLATINUM_ROOT);
const system7 = cssRuleLookup(
	parseCssRules(
		compile(
			"packages/appearance/system7/src/styles/system7.scss",
			platinumSassOptions(),
		).css,
	),
	".classicyDesktop[data-classicy-appearance=system7]",
);

describe("Easy Open's box under Platinum (finding 13, C9 (1))", () => {
	it("is 437 px wide with its frame, a knob on the core floor", () => {
		expect(
			rule(".classicyWindow.finderOpenWithWindow .finderOpenWith"),
		).toMatchObject({
			"box-sizing": "border-box",
			width: "calc(var(--dialog-open-with-width) - var(--control-frame-width))",
		});
		expect(CLASSICY_CORE_MEASUREMENT_DEFAULTS.dialog.openWithWidth).toBe(437);
		expect(platinumJson.defaults.measurements.dialog.openWithWidth).toBe(437);
		expect(
			(getThemeVars(CLASSICY_CORE_DEFAULT_THEME) as Record<string, string>)[
				"--dialog-open-with-width"
			],
		).toBe("437px");
	});

	// finder-fix2 findings 3 and 10: 8.1's List Manager rows are 18 px with
	// the frame outside them (Easy Open's and Standard File's lists), so
	// Easy Open's six rows are 110 px and the box 278 px (437 x 278), not 4
	// px taller on 19-px rows. The box itself is measured in the browsers.
	it("draws its list's six rows on 8.1's 18-px pitch, 110 px in their frame", () => {
		// The control row, or the text's line at a raised UI size
		// (chrome-round6 finding 2): 18 at the UI size 12.
		expect(rule(".classicyListBox")).toMatchObject({
			"--classicy-listbox-row-height":
				"max(var(--control-row-height), var(--ui-font-line-height))",
		});
		expect(
			rule(".classicyListBox")["--classicy-listbox-rows-height"].replace(
				/\s+/g,
				" ",
			),
		).toBe(
			"calc( var(--classicy-listbox-visible-rows, 8) * var(--classicy-listbox-row-height) + var(--window-border-size) + var(--window-border-size) )",
		);
		expect(rule(".classicyListBox").border).toBe(
			"var(--window-border-size) solid var(--color-black)",
		);
		expect(
			scssRule(
				compileScss("src/SystemFolder/Finder/FinderOpenWith.scss"),
				".finderOpenWithList",
			),
		).toMatchObject({ "min-height": "var(--classicy-listbox-rows-height)" });
		const vars = getThemeVars(CLASSICY_CORE_DEFAULT_THEME) as Record<
			string,
			string
		>;
		const px = (name: string) => Number.parseFloat(vars[name]);
		expect(px("--control-row-height")).toBe(18);
		expect(px("--ui-font-line-height")).toBeLessThanOrEqual(18);
		expect(px("--window-border-size")).toBe(1);
		expect(
			6 * px("--control-row-height") + 2 * px("--window-border-size"),
		).toBe(110);
	});

	// Finder round 3, round 2's finding 4: the base sheet's hook is the
	// list's height, so a package's frame outside the rows (Platinum's) makes
	// the box taller and every visible row shows whole. The old base rule,
	// `visible rows x row height`, made Platinum's six-row lists 108 px in
	// border-box, the sixth row cut by its 2-px frame.
	it("sizes a list by the rows-height hook, so Platinum's six rows show whole", () => {
		const base = scssRule(
			compileScss(
				"src/SystemFolder/SystemResources/ListBox/ClassicyListBox.scss",
			),
			".classicyListBox",
		);
		expect(base["box-sizing"]).toBe("border-box");
		expect(base["max-height"]).toBe("var(--classicy-listbox-rows-height)");
		// Platinum's hook for visibleRows 6, on the core floor's values: the
		// rows and the frame, 6 x 18 + 1 + 1.
		const vars = getThemeVars(CLASSICY_CORE_DEFAULT_THEME) as Record<
			string,
			string
		>;
		const hook = rule(".classicyListBox")
			["--classicy-listbox-rows-height"].replace(
				/var\(--classicy-listbox-visible-rows, 8\)/g,
				"6",
			)
			.replace(
				/var\(--classicy-listbox-row-height\)/g,
				// max(the control row, the text's line), on the floor's values.
				String(
					Math.max(
						Number.parseFloat(vars["--control-row-height"]),
						Number.parseFloat(vars["--ui-font-line-height"]),
					),
				),
			)
			.replace(/var\((--[a-z-]+)\)/g, (_m, name: string) =>
				String(Number.parseFloat(vars[name])),
			)
			.replace(/calc\(|[()\s]/g, "");
		// A sum of products: "6*18+1+1".
		const total = hook
			.split("+")
			.map((term) =>
				term.split("*").reduce((product, f) => product * Number(f), 1),
			)
			.reduce((sum, term) => sum + term, 0);
		expect(total).toBe(110);
		expect(
			6 * Number.parseFloat(vars["--control-row-height"]) +
				2 * Number.parseFloat(vars["--window-border-size"]),
		).toBe(110);
	});

	// Finder round 3, round 2's finding 1: a row's label is one line no
	// taller than the row. The UI font's normal line (19 px at 14 px) ran
	// half a pixel past each 18-px row, so in Chromium a list whose rows fit
	// scrolled a pixel and drew a thumb instead of its `fits` bar.
	// bin/check-list-geometry.ts measures it in the browser.
	it("sets a row's label on a line the row's height", () => {
		expect(rule(".classicyListBoxOptionLabel")).toMatchObject({
			"line-height": "var(--classicy-listbox-row-height)",
		});
	});

	// The box's 437 x 278 is measured in the browser by
	// bin/check-list-geometry.ts (Storybook's Easy Open story under
	// Platinum), which fails off 278 +/- 1; these are the declarations its
	// rhythm rests on.
	it("keeps 8.1's vertical rhythm (the box's 278 px is measured by bin/check-list-geometry.ts)", () => {
		expect(
			rule(".classicyWindow.finderOpenWithWindow .finderOpenWithText p"),
		).toMatchObject({ "line-height": "var(--ui-font-line-height)" });
		expect(
			rule(".classicyWindow.finderOpenWithWindow .finderOpenWithText"),
		).toMatchObject({ gap: "var(--layout-dialog-edge)" });
		expect(
			rule(".classicyWindow.finderOpenWithWindow .finderOpenWithTop"),
		).toMatchObject({ "margin-bottom": "var(--control-frame-width)" });
		expect(
			rule(
				".classicyWindow.finderOpenWithWindow .finderOpenWithButtons .classicyButton",
			),
		).toMatchObject({ "margin-top": "0", "margin-bottom": "0" });
	});

	// Easy Open's stop alert (finder round 3, finder 3; round 3's finding 13,
	// mutants E18 and E19, which only the browser check caught): the same
	// white box and shadow, 380 px wide with its frame
	// (81-easy-open-no-application-alert.png).
	it("draws Easy Open's stop alert as the same white box, 380 px wide", () => {
		const win = rule(".classicyWindow.finderOpenWithAlertWindow");
		expect(win["background-color"]).toBe("var(--color-white)");
		expect(win["box-shadow"]).toBe("none");
		expect(win.overflow).toBe("visible");
		expect(
			rule(
				".classicyWindow.finderOpenWithAlertWindow > .classicyWindowContentsModal",
			)["background-color"],
		).toBe("var(--color-white)");
		expect(
			rule(".classicyWindow.finderOpenWithAlertWindow::after")[
				"background-color"
			],
		).toBe("var(--color-black)");
		expect(
			rule(
				".classicyWindow.finderOpenWithAlertWindow .finderOpenWith.finderOpenWithAlert",
			),
		).toMatchObject({
			width:
				"calc(var(--dialog-open-with-alert-width) - var(--control-frame-width))",
		});
		expect(CLASSICY_CORE_MEASUREMENT_DEFAULTS.dialog.openWithAlertWidth).toBe(
			380,
		);
		expect(platinumJson.defaults.measurements.dialog.openWithAlertWidth).toBe(
			380,
		);
	});

	it("is white inside 8.1's frame, with its shadow", () => {
		const win = rule(".classicyWindow.finderOpenWithWindow");
		expect(win["background-color"]).toBe("var(--color-white)");
		expect(win["box-shadow"]).toBe("none");
		expect(win.overflow).toBe("visible");
		const contents = rule(
			".classicyWindow.finderOpenWithWindow > .classicyWindowContentsModal",
		);
		expect(contents["background-color"]).toBe("var(--color-white)");
		expect(contents.padding).toBe("0");
		// Light top and left (#BBBBBB), #555555 then #999999 at the right
		// and bottom.
		expect(contents["box-shadow"].replace(/\s+/g, " ")).toBe(
			"inset var(--window-border-size) var(--window-border-size) 0 0 color-mix(in srgb, var(--color-system-03), var(--color-system-04)), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 0 color-mix(in srgb, var(--color-system-05) 40%, var(--color-system-06)), inset calc(var(--control-frame-width) * -1) calc(var(--control-frame-width) * -1) 0 0 color-mix(in srgb, var(--color-system-04) 60%, var(--color-system-05))",
		);
		const shadow = rule(".classicyWindow.finderOpenWithWindow::after");
		expect(shadow).toMatchObject({
			top: "var(--window-border-size)",
			left: "var(--window-border-size)",
			right: "calc(var(--control-frame-width) * -1)",
			bottom: "calc(var(--control-frame-width) * -1)",
			"background-color": "var(--color-black)",
			"z-index": "-1",
		});
	});
});

describe("the dimmed default button under Platinum (finding 14, C9 (3))", () => {
	it("keeps its ring in the dimmed grays over the light face", () => {
		const dimmed = rule(".classicyButton.default:disabled");
		expect(dimmed["background-color"]).toBe("var(--color-system-02)");
		expect(dimmed["box-shadow"].replace(/\s+/g, " ")).toBe(
			"0 0 0 var(--window-border-size) color-mix(in srgb, var(--color-system-03), var(--color-system-04)), 0 0 0 var(--control-frame-width) color-mix(in srgb, var(--color-system-03), var(--color-system-04)), 0 0 0 var(--button-default-ring) color-mix(in srgb, var(--color-system-04) 19%, var(--color-system-05))",
		);
	});
});

describe("the Highlight Color (finding 10, C9 (2))", () => {
	it("draws Platinum's selected rows and tree nodes", () => {
		expect(rule(":where(.classicyListBoxOption).selected")).toMatchObject({
			color: "var(--color-highlight-text)",
			"background-color": "var(--color-highlight)",
		});
		expect(rule(":where(.classicyTreeNodeLabelHolder).selected")).toMatchObject(
			{
				background: "var(--color-highlight)",
			},
		);
		expect(
			rule(
				":where(.classicyTreeNodeLabelHolder).selected .classicyTreeNodeLabel",
			),
		).toMatchObject({ color: "var(--color-highlight-text)" });
	});

	// Finder round 3, the 8.5 audit's A5: Standard File's selected row is
	// the Highlight Color across the list (8.5's SimpleText Open: #CCCCFF
	// from border to border), not its name alone.
	it("draws Standard File's selected row across the list under Platinum", () => {
		const row = rule(
			".classicyFileOpenDialogWell :where(.classicyTreeNodeRow).selected",
		);
		expect(row["background-color"]).toBe("var(--color-highlight)");
		expect(row["box-shadow"].replace(/\s+/g, " ")).toBe(
			"calc(var(--window-padding-size) * -1) 0 0 0 var(--color-highlight), var(--window-padding-size) 0 0 0 var(--color-highlight)",
		);
		// Platinum's default Highlight is 8.5's Purple, #CCCCFF.
		expect(platinumJson.defaults.color.highlight).toBe(0xccccff);
	});

	// Finder round 3 (bin/check-list-geometry.ts under System 7): six rows
	// of six were cut by the list's frame, so a list whose rows fit
	// scrolled two pixels and drew a thumb. Its frame lies outside the rows.
	it("adds System 7's list frame outside its rows", () => {
		expect(
			system7(".classicyListBox")["--classicy-listbox-rows-height"].replace(
				/\s+/g,
				" ",
			),
		).toBe(
			"calc( var(--classicy-listbox-visible-rows, 8) * var(--classicy-listbox-row-height) + var(--box-pixel) + var(--box-pixel) )",
		);
	});

	it("draws System 7's with the text the highlight takes", () => {
		expect(system7(":where(.classicyListBoxOption).selected")).toMatchObject({
			color: "var(--color-highlight-text)",
		});
		expect(system7("*::selection")).toMatchObject({
			color: "var(--color-highlight-text)",
			background: "var(--color-highlight)",
		});
	});

	it("draws selected text in the base sheet, the same color", () => {
		const desktop = parseCssRules(
			compileScss(
				"src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scss",
			),
		);
		const selection = desktop.find((r) =>
			r.selectors.some((s) => s.endsWith("*::selection")),
		);
		expect(selection?.body).toContain("background: var(--color-highlight)");
		expect(selection?.body).toContain("color: var(--color-highlight-text)");
	});

	// finder-fix2 finding 7: the List Manager's hilite mode keeps black text
	// black on any highlight but black (8.1's Black & White, which inverts).
	it("takes white text on a black highlight only, black on every other", () => {
		const vars = (highlight: number, black?: number) =>
			(
				getThemeVars({
					...CLASSICY_CORE_DEFAULT_THEME,
					color: {
						...CLASSICY_CORE_DEFAULT_THEME.color,
						highlight,
						...(black === undefined ? {} : { black }),
					},
				}) as Record<string, string>
			)["--color-highlight-text"];
		expect(vars(0x000000)).toBe("#ffffff");
		// The theme's own black is its Black & White highlight too.
		expect(vars(0x111111, 0x111111)).toBe("#ffffff");
		for (const highlight of [
			0x000080, 0x333333, 0x0000ff, 0x800000, 0x006600, 0x808080, 0xffff00,
			0xccccff, 0xaaaaaa,
		]) {
			expect(vars(highlight), highlight.toString(16)).toBe("#000000");
		}
	});

	it("is each Platinum preset's accent highlight", () => {
		for (const theme of [platinumJson.defaults, ...platinumJson.presets]) {
			const color = (
				theme as { color?: { highlight: number; theme: number[] } }
			).color;
			if (!color) continue;
			expect(color.highlight).toBe(color.theme[1]);
		}
	});
});

describe("the system font throughout (finding 12)", () => {
	it("sets the dialog's and the alert's type in the UI size", () => {
		expect(
			scssRule(
				compileScss("src/SystemFolder/Finder/FinderOpenWith.scss"),
				".finderOpenWith",
			)["font-size"],
		).toBe("var(--ui-font-size)");
		expect(
			scssRule(
				compileScss(
					"src/SystemFolder/SystemResources/Alert/ClassicyAlert.scss",
				),
				".classicyAlert",
			)["font-size"],
		).toBe("var(--ui-font-size)");
	});
});

describe("Platinum's lists keep their bar (finding 11)", () => {
	it("declares a list's bars kept, the windows' left as they were", () => {
		expect(platinumJson.layout.scrollBar).toEqual({
			listFitsBars: "shown",
			small: true,
			arrows: ["together", "single"],
		});
	});
});
