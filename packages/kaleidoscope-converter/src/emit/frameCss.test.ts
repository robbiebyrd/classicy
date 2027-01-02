import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import {
	type Fill,
	type FillMode,
	type FrameState,
	fitFrameState,
	fitWindow,
	type Run,
	type Side,
	type WindowModel,
} from "../models/frame.ts";
import { WINDOW_ROWS, type WindowRow } from "../parts.ts";
import { createImage, dataUri, type Image, paste } from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import {
	withAddedWindowType,
	withBoxPieces,
	withoutElements,
	withTallSides,
	withTallSidesUntitled,
} from "../testing/sources.ts";
import {
	type SyntheticSpec,
	syntheticSamples,
} from "../testing/syntheticFrame.ts";
import {
	checksOf,
	frameRules,
	growBoxRules,
	type WindowKind,
} from "./frameCss.ts";
import { ArtStore, type Rules, scopeOf } from "./sheet.ts";

const SCOPE = scopeOf("kaleidoscope-test");
const DOCUMENT: WindowKind = {
	selector: ".classicyWindow.classicyWindowDocument:not(.classicyWindowModal)",
	titleBar: true,
};
const DIALOG: WindowKind = {
	selector:
		".classicyWindow.classicyWindowModal.classicyWindowModalFixed:not(.classicyWindowRed)",
	titleBar: false,
};
const ALERT: WindowKind = {
	selector:
		".classicyWindow.classicyWindowModal.classicyWindowModalFixed.classicyWindowRed",
	titleBar: false,
};
const MOVABLE_MODAL: WindowKind = {
	selector:
		".classicyWindow.classicyWindowModal:not(.classicyWindowModalFixed, .classicyAlertMovableWindow)",
	titleBar: true,
};

const BAR = " > .classicyWindowTitleBar";
const TITLE = `${BAR} .classicyWindowTitle`;
const TEXT = `${BAR} .classicyWindowTitleText`;
const LEFT = `${BAR} .classicyWindowTitleLeft`;
const RIGHT = `${BAR} .classicyWindowTitleRight`;
const CONTENTS = " > .classicyWindowContents";
const MODAL_BAR = " > .classicyWindowTitleBarModal";
const MODAL_CONTENTS = " > .classicyWindowContentsModal";
const CENTER = `${BAR} .classicyWindowTitleCenter`;
const ICON = `${BAR} .classicyWindowIcon`;
const BOXES = ["Close", "Zoom", "Collapse"].map(
	(name) => `${BAR} .classicyWindow${name}Box`,
);
const control = (role: string) => `${BAR} [data-classicy-control="${role}"]`;

/** Every selector of a text, with the values each property is given, in order. */
function parse(css: string): Map<string, Record<string, string[]>> {
	const rules = new Map<string, Record<string, string[]>>();
	for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
		for (const selector of selectors.trim().split(",\n")) {
			const values = rules.get(selector) ?? {};
			for (const declaration of body
				.split(/;\s/)
				.filter((text) => /\S/.test(text))) {
				const at = declaration.indexOf(":");
				const property = declaration.slice(0, at).trim();
				values[property] = [
					...(values[property] ?? []),
					declaration.slice(at + 1).trim(),
				];
			}
			rules.set(selector, values);
		}
	return rules;
}

/** Looks up a rule of a kind; `part` follows the kind's selector. */
const reader = (css: string, kind: WindowKind) => {
	const rules = parse(css);
	return (part: string) => rules.get(`${SCOPE} ${kind.selector}${part}`);
};
/** Each property's last value. */
const last = (rule: Record<string, string[]> | undefined) =>
	rule &&
	Object.fromEntries(
		Object.entries(rule).map(([name, values]) => [name, values.at(-1)]),
	);

let source: SchemeSource;
let model: WindowModel;
let dialog: WindowModel;
let rules: Rules;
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
	model = fitWindow(source, "document-window", "collapsed-document-window");
	dialog = fitWindow(source, "dialog", null);
	rules = frameRules(model, SCOPE, DOCUMENT, new ArtStore());
});

const rule = (part: string) => reader(rules.scheme, DOCUMENT)(part);
const resetRule = (part: string) => reader(rules.reset, DOCUMENT)(part);
const url = (image: Image | undefined) => {
	if (!image) throw new Error("no picture");
	return `url("${dataUri(image)}")`;
};
/** Two pictures as one, the second to the right of the first. */
const beside = (first: Image, second: Image): Image => {
	const both = createImage(
		first.width + second.width,
		Math.max(first.height, second.height),
	);
	paste(both, first, 0, 0);
	paste(both, second, first.width, 0);
	return both;
};
const active = () => {
	if (!model.active) throw new Error("no model");
	return model.active;
};

describe("frameRules on a document window", () => {
	it("sets the window's padding to the frame's side and bottom insets and keeps content-box sizing", () => {
		expect(rule("")?.padding).toEqual(["0 8px 14px 8px"]);
		expect(rule("")).not.toHaveProperty("box-sizing");
	});

	it("publishes the title bar's height to the core", () => {
		expect(rule("")?.["--window-contents-chrome-height"]).toEqual(["36px"]);
	});

	it("publishes the height above contents that have a header", () => {
		// Platinum's strip is a control row with two lines above and two below.
		const strip = "var(--control-row-height) + 4 * var(--window-border-size)";
		expect(rule("")?.["--window-contents-header-chrome-height"]).toEqual([
			`calc(36px + ${strip})`,
		]);
		const { scheme } = frameRules(dialog, SCOPE, DIALOG, new ArtStore());
		expect(
			reader(scheme, DIALOG)("")?.["--window-contents-header-chrome-height"],
		).toEqual([`calc(0px + ${strip})`]);
	});

	it("turns the core's title rounding into a floor", () => {
		expect(rule(`${BAR} .classicyWindowTitle`)?.left).toEqual(["-0.25px"]);
		for (const area of [LEFT, RIGHT])
			expect(rule(area)).toMatchObject({
				position: ["relative"],
				left: ["var(--classicy-title-snap, 0px)"],
			});
	});

	it("sizes the title fills on whole pixels, with a fallback", () => {
		expect(rule(`${LEFT}::before`)?.width).toEqual([
			"100%",
			"round(down, 100%, 1px)",
		]);
		expect(rule(`${RIGHT}::before`)?.width).toEqual([
			"100%",
			"round(up, 100%, 1px)",
		]);
	});

	it("places each control box and its pressed picture", () => {
		const places = {
			close: { left: ["49px"], right: ["auto"] },
			zoom: { left: ["auto"], right: ["38px"] },
			collapse: { left: ["auto"], right: ["12px"] },
		};
		for (const { role, pressed } of active().widgets) {
			expect(rule(control(role))).toEqual({
				display: ["block"],
				"grid-column": ["auto"],
				top: ["8px"],
				...places[role],
				width: ["20px"],
				height: ["20px"],
			});
			expect(rule(`.active${control(role)}:active`)).toEqual({
				background: [`${url(pressed)} 0 0 no-repeat`],
				"image-rendering": ["pixelated"],
			});
		}
		expect(active().widgets).toHaveLength(3);
	});

	it("draws a window that is rolled up to a picture once, as wide as that", () => {
		const { collapsed } = model;
		if (!collapsed) throw new Error("no model");
		const image = createImage(60, 79);
		image.data.fill(255);
		const picture = (state: FrameState): FrameState => ({
			...state,
			titleRect: { x: 51, y: 59, w: 57, h: 17 },
			widgets: state.widgets
				.filter(({ role }) => role === "collapse")
				.map((widget) => ({
					...widget,
					pinned: "start",
					rect: { x: 49, y: 5, w: 55, h: 50 },
				})),
			fixed: { image, at: { x: 49, y: 0, w: 60, h: 79 } },
		});
		const { scheme } = frameRules(
			{
				...model,
				collapsed: {
					active: picture(collapsed.active),
					inactive: collapsed.inactive && picture(collapsed.inactive),
				},
			},
			SCOPE,
			DOCUMENT,
			new ArtStore(),
		);
		const read = reader(scheme, DOCUMENT);
		for (const state of [".collapsed", ".collapsed.inactive"]) {
			expect(read(state)).toMatchObject({
				height: ["79px"],
				"--window-collapsed-height": ["79px"],
				"--window-collapsed-min-width": ["0px"],
				"max-width": ["60px"],
				padding: ["0"],
			});
			expect(read(`${state}${BAR}`)).toMatchObject({
				width: ["60px"],
				margin: ["0"],
				background: [`url("${dataUri(image)}") 0 0 no-repeat`],
			});
			expect(read(`${state}${TEXT}`)).toMatchObject({
				top: ["59px"],
				left: ["2px"],
				width: ["57px"],
				background: ["none"],
			});
		}
		// All of the picture drags the window, under the boxes that are on it.
		expect(read(`.collapsed${BAR} .classicyWindowTitle`)).toMatchObject({
			width: ["60px"],
			height: ["79px"],
		});
		expect(read(`.collapsed${control("collapse")}`)).toMatchObject({
			left: ["0px"],
			top: ["5px"],
			width: ["55px"],
		});
		expect(read(`.collapsed${control("close")}`)?.display).toEqual(["none"]);
	});

	it("puts the control boxes over the title and the core's frame edges", () => {
		// A scheme can have a box inside the title's own run, and the title comes
		// later in the bar. The core's edges are at 5.
		for (const state of ["", ".inactive", ".collapsed", ".collapsed.inactive"])
			expect(
				rule(`${state}${BAR} .classicyWindowControlBox`)?.["z-index"],
			).toEqual(["6"]);
	});

	it("hides a control box that the frame has no place for, open or collapsed", () => {
		const { collapsed } = model;
		if (!collapsed?.active) throw new Error("no model");
		const noClose = (state: FrameState): FrameState => ({
			...state,
			widgets: state.widgets.filter(({ role }) => role !== "close"),
		});
		const displays = (changed: Partial<WindowModel>, role: string) => {
			const { scheme } = frameRules(
				{ ...model, ...changed },
				SCOPE,
				DOCUMENT,
				new ArtStore(),
			);
			const read = reader(scheme, DOCUMENT);
			return ["", ".inactive", ".collapsed", ".collapsed.inactive"].map(
				(state) => read(state + control(role))?.display?.[0],
			);
		};
		// The fixture draws no box on an inactive window: what holds for the
		// active one holds for it.
		const open = { active: noClose(active()) };
		expect(displays(open, "close")).toEqual([
			"none",
			undefined,
			"block",
			undefined,
		]);
		expect(displays(open, "zoom")).toEqual([
			"block",
			undefined,
			"block",
			undefined,
		]);
		const shut = {
			collapsed: { ...collapsed, active: noClose(collapsed.active) },
		};
		expect(displays(shut, "close")).toEqual([
			"block",
			undefined,
			"none",
			undefined,
		]);
	});

	it("draws the top side's runs on the bar, its fills beside the title and its plate behind it", () => {
		const { lead, trail, before, after, title } = active().top;
		expect(rule(BAR)?.background).toEqual([
			`${url(lead?.image)} 0 0 no-repeat border-box, ${url(trail?.image)} 100% 0 no-repeat border-box`,
		]);
		const tiles = `${url(before?.fills[0].image)} 100% 0 repeat-x border-box`;
		expect(rule(`${LEFT}::before`)?.background).toEqual([tiles]);
		expect(rule(CENTER)?.background).toEqual([tiles]);
		expect(rule(`${RIGHT}::before`)?.background).toEqual([
			`${url(after?.fills[0].image)} 0 0 repeat-x border-box`,
		]);
		expect(rule(TEXT)?.background).toEqual([
			`${url(title?.capBefore?.image)} 0 0 no-repeat border-box, ${url(title?.capAfter?.image)} 100% 0 no-repeat border-box, ${url(title?.plate.image)} 0 0 / 100% 36px no-repeat content-box`,
		]);
	});

	it("lays the proxy icon on the title's own art, before its text", () => {
		for (const state of [
			"",
			".inactive",
			".collapsed",
			".collapsed.inactive",
		]) {
			// The icon takes no room: the art of the title's text runs on
			// behind it, and the text starts after it and a gap.
			expect(rule(`${state}${ICON}`)).toEqual({
				"z-index": ["1"],
				"box-sizing": ["border-box"],
				flex: ["none"],
				width: ["16px"],
				height: ["16px"],
				margin: ["10px -21px 0 5px"],
				padding: ["0"],
			});
			expect(rule(`${state}${ICON} + .classicyWindowTitleText > p`)).toEqual({
				"margin-left": ["19px"],
			});
		}
	});

	it("keeps the proxy icon inside a low title bar", () => {
		const low = (top: number, y: number, h: number) =>
			withFrame({
				insets: { ...active().insets, top },
				titleRect: { ...active().titleRect, y, h },
			})(ICON);
		expect(low(20, 1, 10)).toMatchObject({
			height: ["16px"],
			margin: ["0px -21px 0 5px"],
		});
		expect(low(20, 9, 11)).toMatchObject({ margin: ["4px -21px 0 5px"] });
		expect(low(12, 1, 10)).toMatchObject({
			width: ["12px"],
			height: ["12px"],
			margin: ["0px -17px 0 5px"],
		});
	});

	it("draws the bottom and the sides on the window's two pseudo-elements", () => {
		const { bottom, left, right } = active();
		const shared = {
			content: ['""'],
			position: ["absolute"],
			"z-index": ["-1"],
			"box-sizing": ["border-box"],
			"pointer-events": ["none"],
			"image-rendering": ["pixelated"],
			left: ["0"],
			right: ["0"],
		};
		expect(rule("::before")).toEqual({
			...shared,
			bottom: ["0"],
			height: ["14px"],
			padding: ["0 18px 0 8px"],
			background: [
				`${url(bottom?.lead?.image)} 0 0 no-repeat border-box, ${url(bottom?.trail?.image)} 100% 0 no-repeat border-box, ${url(bottom?.fills[0].image)} 0 0 repeat-x content-box`,
			],
		});
		expect(rule("::after")).toEqual({
			...shared,
			top: ["36px"],
			bottom: ["14px"],
			padding: ["0px 0px 0px 0px"],
			background: [
				`${url(left?.fills[0].image)} 0 0 / 8px 100% no-repeat content-box, ${url(right?.fills[0].image)} 100% 0 / 8px 100% no-repeat content-box`,
			],
		});
	});

	it("draws the inactive and the collapsed states", () => {
		const { inactive, collapsed } = model;
		for (const [state, art] of [
			["", model.active],
			[".inactive", inactive],
			[".collapsed", collapsed?.active],
			[".collapsed.inactive", collapsed?.inactive],
		] as const)
			for (const [part, image] of [
				[BAR, art?.top.lead?.image],
				[`${LEFT}::before`, art?.top.before?.fills[0].image],
				[`${RIGHT}::before`, art?.top.after?.fills[0].image],
				[TEXT, art?.top.title?.capBefore?.image],
				[TEXT, art?.top.title?.plate.image],
			] as const)
				expect(rule(`${state}${part}`)?.background[0]).toContain(url(image));
		expect(rule(".inactive::before")?.background[0]).toContain(
			url(inactive?.bottom?.lead?.image),
		);
		for (const state of [".collapsed", ".collapsed.inactive"])
			expect(rule(state)).toMatchObject({
				height: ["36px"],
				"--window-collapsed-height": ["36px"],
				padding: ["0 8px 0 8px"],
			});
		expect(rule(`.collapsed.active${control("zoom")}:active`)).toBeDefined();
	});

	it("writes no pressed box for an inactive window, which has none", () => {
		const { inactive } = model;
		if (!inactive) throw new Error("no model");
		const { widgets } = active();
		const art = new ArtStore();
		const { scheme } = frameRules(
			{
				...model,
				inactive: { ...inactive, widgets },
				collapsed: {
					active: { ...inactive, widgets },
					inactive: { ...inactive, widgets },
				},
			},
			SCOPE,
			DOCUMENT,
			art,
		);
		const read = reader(scheme, DOCUMENT);
		for (const { role } of widgets) {
			expect(read(`.inactive${control(role)}`)).toBeDefined();
			expect(read(`.active${control(role)}:active`)).toBeDefined();
			expect(read(`.collapsed.active${control(role)}:active`)).toBeDefined();
		}
		expect(scheme).not.toMatch(/\.inactive[^{]*:active/);
		expect(
			[...art.files().keys()].filter((name) => name.includes("pressed")),
		).toHaveLength(6);
	});

	it("keeps a collapsed frame's bottom side and drops its sides", () => {
		const { collapsed } = model;
		if (!collapsed) throw new Error("no model");
		const shut: FrameState = {
			...collapsed.active,
			insets: { ...collapsed.active.insets, bottom: 14 },
			bottom: active().bottom,
			left: active().left,
			right: active().right,
		};
		const { scheme } = frameRules(
			{ ...model, collapsed: { active: shut, inactive: null } },
			SCOPE,
			DOCUMENT,
			new ArtStore(),
		);
		const read = reader(scheme, DOCUMENT);
		expect(read(".collapsed")).toMatchObject({
			height: ["50px"],
			"--window-collapsed-height": ["50px"],
			padding: ["0 8px 0 8px"],
		});
		expect(read(".collapsed::before")).toMatchObject({
			content: ['""'],
			height: ["14px"],
		});
		expect(read(".collapsed::after")).toEqual({ content: ["none"] });
	});

	it("collapses to the open frame's top and bottom where the scheme has no collapsed form", () => {
		const { scheme } = frameRules(
			{ ...model, collapsed: null },
			SCOPE,
			DOCUMENT,
			new ArtStore(),
		);
		const read = reader(scheme, DOCUMENT);
		for (const state of [".collapsed", ".collapsed.inactive"]) {
			expect(read(state)).toMatchObject({
				height: ["50px"],
				"--window-collapsed-height": ["50px"],
				padding: ["0 8px 0 8px"],
			});
			expect(read(`${state}::after`)).toEqual({ content: ["none"] });
			expect(read(`${state}${BAR}`)).toBeUndefined();
		}
	});

	it("hides the contents of a window that is rolled up, in front or not", () => {
		// Platinum shows those of an inactive window, by a rule that would win over
		// the core's. No state of the scheme's own may show them again.
		const utility: WindowKind = {
			selector: ".classicyWindow.classicyWindowUtility",
			titleBar: true,
		};
		for (const window of [model, { ...model, collapsed: null }])
			for (const kind of [DOCUMENT, utility, MOVABLE_MODAL]) {
				const { reset, scheme } = frameRules(
					window,
					SCOPE,
					kind,
					new ArtStore(),
				);
				expect(reader(reset, kind)(`.collapsed${CONTENTS}`)).toEqual({
					opacity: ["0"],
				});
				for (const [selector, { opacity }] of parse(scheme))
					expect(
						selector.includes("Contents") ? opacity : undefined,
					).toBeUndefined();
			}
		// A kind with no title bar does not roll up.
		expect(
			frameRules(dialog, SCOPE, DIALOG, new ArtStore()).reset,
		).not.toContain(".collapsed");
	});

	it("draws a rolled up window behind another from the inactive open frame", () => {
		const { scheme } = frameRules(
			{ ...model, collapsed: null },
			SCOPE,
			DOCUMENT,
			new ArtStore(),
		);
		const read = reader(scheme, DOCUMENT);
		const lit = url(active().bottom?.lead?.image);
		const dimmed = url(model.inactive?.bottom?.lead?.image);
		expect(dimmed).not.toBe(lit);
		expect(read(".collapsed::before")?.background[0]).toContain(lit);
		expect(read(".collapsed.inactive::before")?.background[0]).toContain(
			dimmed,
		);
	});

	it("draws an inactive window as the active one where the scheme has no art for it", () => {
		const { scheme } = frameRules(
			{ ...model, inactive: null, collapsed: null },
			SCOPE,
			DOCUMENT,
			new ArtStore(),
		);
		expect(scheme).not.toContain(".inactive");
		expect(scheme).not.toBe("");
	});

	it("declares no smallest size", () => {
		for (const css of [rules.reset, rules.scheme])
			expect(css).not.toMatch(/min-(width|height)/);
	});

	it("clears what Platinum paints on the same parts", () => {
		expect(resetRule("")).toEqual({ border: ["0"], "box-shadow": ["none"] });
		for (const pseudo of ["::before", "::after"])
			expect(resetRule(pseudo)).toEqual({
				inset: ["auto"],
				width: ["auto"],
				height: ["auto"],
			});
		expect(resetRule(`${BAR} .classicyWindowControlBox`)).toEqual({
			"box-shadow": ["none"],
			"flex-shrink": ["1"],
		});
		for (const box of BOXES)
			expect(resetRule(box)).toEqual({
				border: ["0"],
				background: ["none"],
				"box-sizing": ["content-box"],
			});
		for (const area of [LEFT, RIGHT])
			expect(resetRule(area)).toEqual({ background: ["none"] });
		expect(resetRule(TEXT)).toEqual({ "will-change": ["auto"] });
		expect(resetRule(" > .classicyWindowContents")).toEqual({
			border: ["0"],
			"box-shadow": ["none"],
		});
	});

	it("holds no !important and no selector outside its window", () => {
		const shown = fitWindow(source, "titled-utility-window", null);
		for (const [window, kind] of [
			[model, DOCUMENT],
			[dialog, DIALOG],
			[shown, { ...DOCUMENT, selector: ".classicyWindow:not(.a, .b)" }],
		] as const) {
			const written = frameRules(window, SCOPE, kind, new ArtStore());
			for (const css of [written.reset, written.scheme]) {
				expect(css).not.toContain("!important");
				const selectors = [...parse(css).keys()];
				expect(selectors.length).toBeGreaterThan(0);
				for (const selector of selectors)
					expect(selector.startsWith(`${SCOPE} ${kind.selector}`)).toBe(true);
			}
		}
	});

	it("names every size the layout rests on", () => {
		expect(rule("")?.background).toEqual(["none"]);
		for (const state of [
			"",
			".inactive",
			".collapsed",
			".collapsed.inactive",
		]) {
			const read = (part: string) => rule(`${state}${part}`);
			expect(read(BAR)).toMatchObject({
				"box-sizing": ["border-box"],
				position: ["relative"],
				// Tracks of 2 pixels, as many as fit, and the width with the odd one.
				display: ["grid"],
				"grid-template-columns": ["repeat(auto-fill, 1.5px)"],
				"column-gap": ["0.5px"],
				"container-type": ["inline-size"],
				height: ["36px"],
				padding: ["0 66px 0 78px"],
				margin: ["0 -8px 0 -8px"],
			});
			expect(read(`${BAR} .classicyWindowTitle`)).toMatchObject({
				"grid-column": ["1 / -1"],
				width: ["auto"],
				height: ["36px"],
				margin: ["0 -0.5px 0 0"],
			});
			for (const part of [LEFT, RIGHT, CENTER])
				expect(read(part)).toMatchObject({ height: ["36px"], margin: ["0"] });
			// The odd pixel is at the end of the bar, past the title's box.
			for (const part of [RIGHT, CENTER])
				expect(read(part)?.["margin-right"]).toEqual([
					"calc(-1 * (100cqi - 100%))",
				]);
			expect(read(LEFT)?.flex).toEqual(["1 1 0px"]);
			// 11 pixels, and one more where the content's width is odd.
			expect(read(RIGHT)?.flex).toEqual(["1 1 calc(11px + (100cqi - 100%))"]);
			for (const [area, left, right] of [
				[LEFT, "auto", "0"],
				[RIGHT, "0", "auto"],
			]) {
				expect(read(`${area}::before`)).toMatchObject({
					content: ['""'],
					position: ["absolute"],
					top: ["0"],
					height: ["100%"],
					margin: ["0"],
					border: ["none"],
					"box-shadow": ["none"],
					left: [left],
					right: [right],
				});
				expect(read(`${area}::after`)).toEqual({ content: ["none"] });
			}
			expect(read(TEXT)).toMatchObject({
				"box-sizing": ["border-box"],
				// It gives way only once the areas beside it have no room left.
				flex: ["0 0 auto"],
				"max-width": ["100cqi"],
				height: ["36px"],
				padding: ["0 5px 0 5px"],
				"font-family": ["var(--ui-font-chrome, var(--ui-font)), sans-serif"],
			});
			expect(read(`${TEXT} > p`)).toEqual({
				"margin-top": ["8px"],
				height: ["21px"],
				"line-height": ["21px"],
			});
			expect(read(`${BAR} .classicyWindowControlBox`)).toEqual({
				position: ["absolute"],
				"z-index": ["6"],
				"box-sizing": ["border-box"],
				padding: ["0"],
				margin: ["0"],
				opacity: ["1"],
			});
			for (const box of BOXES) {
				expect(read(box)).toEqual({ width: ["100%"], height: ["100%"] });
				for (const pseudo of ["::before", "::after"])
					expect(read(`${box}${pseudo}`)).toEqual({ content: ["none"] });
			}
		}
		for (const state of [".collapsed", ".collapsed.inactive"])
			for (const pseudo of ["::before", "::after"])
				expect(rule(`${state}${pseudo}`)).toEqual({ content: ["none"] });
	});

	it("gives a title at the start no room before it", () => {
		const { active: open } = model;
		if (!open?.top.title) throw new Error("no title");
		const atStart: FrameState = {
			...open,
			top: {
				...open.top,
				before: null,
				title: { ...open.top.title, anchor: "start", lean: 0 },
			},
		};
		const { scheme } = frameRules(
			{ ...model, active: atStart, inactive: null, collapsed: null },
			SCOPE,
			DOCUMENT,
			new ArtStore(),
		);
		const read = reader(scheme, DOCUMENT);
		expect(read(LEFT)?.flex).toEqual(["0 0 0px"]);
		expect(read(RIGHT)?.flex).toEqual(["1 1 0px"]);
		expect(read(`${LEFT}::before`)?.background).toEqual(["none"]);
		// A bar with an empty title is one band, of the fill the frame has.
		expect(read(CENTER)?.background).toEqual(
			read(`${RIGHT}::before`)?.background,
		);
	});

	it("cuts a long title before the fixed pieces between the fills beside it", () => {
		const { insets, top } = active();
		const { before, after } = top;
		if (!before || !after) throw new Error("no title");
		const piece = (length: number): Run => ({
			image: createImage(length, insets.top),
			length,
		});
		const withPieces = (side: Side, ...lengths: number[]): Side => ({
			...side,
			fills: [side.fills[0], ...lengths.map(() => side.fills[0])],
			between: lengths.map(piece),
		});
		const wide = {
			...active(),
			top: {
				...top,
				before: withPieces(before, 7),
				after: withPieces(after, 20, 4),
			},
		};
		const { scheme } = frameRules(
			{ ...model, active: wide },
			SCOPE,
			DOCUMENT,
			new ArtStore(),
		);
		const read = reader(scheme, DOCUMENT);
		expect(read(TEXT)?.["max-width"]).toEqual(["calc(100cqi - 31px)"]);
		expect(read(LEFT)?.["min-width"]).toEqual(["7px"]);
		expect(read(RIGHT)?.["min-width"]).toEqual(["24px"]);
		// Rolled up, the frame has none, and the title can fill the bar.
		expect(read(`.collapsed${TEXT}`)?.["max-width"]).toEqual(["100cqi"]);
		expect(read(`.collapsed${LEFT}`)?.["min-width"]).toEqual(["0"]);
		expect(read(`.collapsed${RIGHT}`)?.["min-width"]).toEqual(["0"]);
	});

	it("has a box beside the title at its place from the title's end", () => {
		const { active: open, collapsed } = model;
		if (!open?.top.title || !collapsed) throw new Error("no title");
		const following: FrameState = {
			...open,
			top: {
				...open.top,
				before: null,
				after: open.top.after && {
					...open.top.after,
					fills: [open.top.after.fills[0], open.top.after.fills[0]],
					between: [{ image: createImage(9, 36), length: 9 }],
				},
				title: { ...open.top.title, anchor: "start", lean: 0 },
			},
			widgets: open.widgets.map((widget) =>
				widget.role === "zoom"
					? { ...widget, pinned: "title", fromTitle: 2 }
					: widget,
			),
		};
		const { scheme } = frameRules(
			{ ...model, active: following, inactive: null, collapsed },
			SCOPE,
			DOCUMENT,
			new ArtStore(),
		);
		const read = reader(scheme, DOCUMENT);
		// The second column is as wide as the title, with its caps of 5 pixels.
		// The last keeps room for the fixed piece between its fills.
		expect(read(BAR)).toMatchObject({
			display: ["grid"],
			"grid-template-columns": ["0 minmax(0, max-content) minmax(9px, 1fr)"],
			"column-gap": ["0"],
		});
		expect(read(TITLE)).toMatchObject({
			display: ["grid"],
			"grid-template-columns": ["subgrid"],
			"grid-column": ["1 / -1"],
			margin: ["0"],
			left: ["0"],
		});
		expect(
			[LEFT, ICON, TEXT, RIGHT, CENTER].map(
				(part) => read(part)?.["grid-area"],
			),
		).toEqual([["1 / 1"], ["1 / 2"], ["1 / 2"], ["1 / 3"], ["1 / 1 / 2 / -1"]]);
		expect(read(RIGHT)?.["margin-right"]).toEqual(["0"]);
		const { rect } = following.widgets[1];
		expect(read(control("zoom"))).toMatchObject({
			"grid-column": ["2"],
			left: ["auto"],
			right: [`${5 - 2 - rect.w}px`],
		});
		expect(read(control("close"))).toMatchObject({
			"grid-column": ["auto"],
			left: ["49px"],
			right: ["auto"],
		});
		// The window rolled up, whose boxes follow the bar's ends, has none of it.
		expect(read(`.collapsed${BAR}`)?.["column-gap"]).toEqual(["0.5px"]);
		expect(read(`.collapsed${TITLE}`)?.display).toEqual(["flex"]);
		expect(read(`.collapsed${control("zoom")}`)?.["grid-column"]).toEqual([
			"auto",
		]);
	});

	it.each([
		// The title's area is 128 pixels narrower than the content, and 127 with
		// a left side of 9: an area of odd width has a content of even width.
		[-12, 8, RIGHT, "11px +"],
		[-12, 9, RIGHT, "12px -"],
		[7, 8, LEFT, "8px -"],
		[7, 9, LEFT, "7px +"],
	])("gives a title of lean %i in a frame %i thick on the left its room, and one pixel more or less by the content's parity", (lean, left, longer, length) => {
		const { insets, top } = active();
		if (!top.title) throw new Error("no title");
		const read = withFrame({
			insets: { ...insets, left },
			top: { ...top, title: { ...top.title, lean } },
		});
		expect(read(longer)?.flex).toEqual([`1 1 calc(${length} (100cqi - 100%))`]);
		expect(read(longer === LEFT ? RIGHT : LEFT)?.flex).toEqual(["1 1 0px"]);
	});

	it("places the title without mod(), which the browser floor lacks", () => {
		expect(rules.scheme).toContain(".classicyWindowTitleText");
		expect(rules.scheme).not.toContain("mod(");
	});

	it("draws the title in the scheme's own color", () => {
		expect(rule(TEXT)?.color).toEqual(["rgb(26, 24, 19)"]);
		expect(rule(`.inactive${TEXT}`)?.color).toEqual(["rgb(77, 73, 63)"]);
		const plain = {
			...model,
			active: { ...active(), titleColor: undefined },
		};
		const { scheme } = frameRules(plain, SCOPE, DOCUMENT, new ArtStore());
		expect(reader(scheme, DOCUMENT)(TEXT)).not.toHaveProperty("color");
	});

	it("draws every picture pixel for pixel", () => {
		const drawn = [...parse(rules.scheme).values()].filter((values) =>
			values.background?.some((value) => value.includes("url(")),
		);
		expect(drawn.length).toBeGreaterThan(0);
		for (const values of drawn)
			expect(values["image-rendering"]).toEqual(["pixelated"]);
	});

	it("gives a built-in frame, and a window with no art, no rules", () => {
		const none = { active: null, inactive: null, collapsed: null };
		for (const plain of [
			{ ...model, builtIn: true },
			{ ...model, ...none },
		]) {
			const art = new ArtStore();
			expect(frameRules(plain, SCOPE, DOCUMENT, art)).toEqual({
				reset: "",
				scheme: "",
			});
			expect(art.files().size).toBe(0);
		}
	});
});

describe("frameRules on a window that lacks boxes", () => {
	const box = (role: string) =>
		`:has(> .classicyWindowTitleBar > [data-classicy-control="${role}"])`;
	const COLLAPSED = "collapsed-document-window";

	it("draws what is not the same without a box, for the windows without it", () => {
		const boxed = fitWindow(
			withBoxPieces(source),
			"document-window",
			COLLAPSED,
		);
		const { scheme } = frameRules(boxed, SCOPE, DOCUMENT, new ArtStore());
		const barOf = (state: FrameState | undefined) =>
			[
				`${url(state?.top.lead?.image)} 0 0 no-repeat border-box`,
				`${url(state?.top.trail?.image)} 100% 0 no-repeat border-box`,
			].join(", ");
		const rules = parse(scheme);
		const lacking = [...rules].filter(([selector]) =>
			selector.includes(":where("),
		);
		const start = `${SCOPE} ${DOCUMENT.selector}`;
		expect(boxed.lacking).toHaveLength(7);
		for (const { lacks, active: without } of boxed.lacking ?? []) {
			const matched = ["close", "zoom", "collapse"]
				.map((role) =>
					lacks.some((each) => each === role)
						? `:not(${box(role)})`
						: box(role),
				)
				.join("");
			// The state's class comes first, so that `:where` can weigh nothing.
			const bars = lacking.filter(
				([selector]) =>
					selector.startsWith(`${start}:where(`) &&
					selector.includes(matched) &&
					selector.endsWith(`)${BAR}`),
			);
			expect(bars).toHaveLength(1);
			expect(bars[0][1].background).toEqual([barOf(without ?? undefined)]);
		}
		// The insets, the sides and the title's place are those of every window.
		for (const part of ["", "::before", "::after", `${BAR} p`])
			expect(
				lacking.filter(([selector]) => selector.endsWith(`)${part}`)),
			).toEqual([]);
	});

	it("moves a box that stays where another is gone", () => {
		const { scheme } = frameRules(
			fitWindow(withBoxPieces(source), "document-window", COLLAPSED),
			SCOPE,
			DOCUMENT,
			new ArtStore(),
		);
		const zoom = [...parse(scheme)].filter(
			([selector]) =>
				selector.includes(":where(") && selector.endsWith(control("zoom")),
		);
		// Without the collapse box, with a close box or with none, open and shut.
		expect(zoom.map(([, { right }]) => right)).toEqual([["12px"], ["12px"]]);
		for (const [selector] of zoom) {
			expect(selector.match(/:not\(:has[^)]*"collapse"\]\)\)/g)).toHaveLength(
				2,
			);
			expect(selector).not.toContain(`:not(${box("zoom")})`);
		}
	});

	it("comes after the rules of every window in the same state, which weigh the same", () => {
		const { scheme } = frameRules(
			fitWindow(withBoxPieces(source), "document-window", COLLAPSED),
			SCOPE,
			DOCUMENT,
			new ArtStore(),
		);
		const start = `${SCOPE} ${DOCUMENT.selector}`;
		const written = [...scheme.matchAll(/([^{}]+)\{/g)].map(([, selectors]) => {
			const rest = selectors.trim().slice(start.length);
			const [classes] = rest.match(/^[.\w]*/) ?? [""];
			return {
				state: classes.replace(".active", ""),
				lacks: rest.slice(classes.length).startsWith(":where("),
			};
		});
		for (const state of [
			"",
			".inactive",
			".collapsed",
			".collapsed.inactive",
		]) {
			const own = written.filter((each) => each.state === state);
			const first = own.findIndex(({ lacks }) => lacks);
			expect(first).toBeGreaterThan(0);
			expect(own.slice(first).every(({ lacks }) => lacks)).toBe(true);
		}
	});

	it("keeps room for the fixed pieces that only a window without a box has", () => {
		const { before } = active().top;
		if (!before) throw new Error("no title");
		const [fill] = before.fills;
		const parted: FrameState = {
			...active(),
			top: {
				...active().top,
				before: {
					...before,
					fills: [fill, fill],
					between: [{ image: createImage(7, 36), length: 7 }],
				},
			},
		};
		const { scheme } = frameRules(
			{
				...model,
				lacking: [
					{
						boxes: ["close"],
						lacks: ["close"],
						active: parted,
						inactive: null,
						collapsed: null,
					},
				],
			},
			SCOPE,
			DOCUMENT,
			new ArtStore(),
		);
		const room = [...parse(scheme)]
			.filter(([selector]) => selector.endsWith(LEFT))
			.flatMap(([selector, { "min-width": width }]) =>
				width ? [[selector.includes(":where("), width]] : [],
			);
		// Every window has the property, so that each state takes it back.
		expect(room).toEqual([
			[false, ["0"]],
			[true, ["7px"]],
			...Array(3).fill([false, ["0"]]),
		]);
	});

	it("writes nothing more where the boxes are in fixed pieces", () => {
		expect(rules.scheme).not.toContain(":where(");
	});
});

describe("frameRules on a title bar under the upright sides", () => {
	it("draws the sides' ends over the fills beside the title", () => {
		const tall = fitWindow(withTallSides(source), "document-window", null);
		const { scheme } = frameRules(tall, SCOPE, DOCUMENT, new ArtStore());
		const read = reader(scheme, DOCUMENT);
		const { before, after } = tall.active?.top ?? {};
		expect(read(`${LEFT}::before`)?.background?.at(-1)).toMatch(
			`${url(before?.lead?.image)} 0 0 no-repeat border-box, `,
		);
		expect(read(`${RIGHT}::before`)?.background?.at(-1)).toMatch(
			`${url(after?.trail?.image)} 100% 0 no-repeat border-box, `,
		);
	});
});

describe("frameRules on a frame with no title", () => {
	it("draws the sides' ends over the fills of a top with no title bar", () => {
		const { top } = active();
		if (!dialog.active || !top.lead || !top.trail) throw new Error("no ends");
		const own = dialog.active.top;
		if (!own.before || !own.lead || !own.trail) throw new Error("no top");
		const reaching = {
			...dialog,
			active: {
				...dialog.active,
				top: {
					...own,
					before: { ...own.before, lead: top.lead, trail: top.trail },
				},
			},
		};
		const { scheme } = frameRules(reaching, SCOPE, DIALOG, new ArtStore());
		const whole = frameRules(dialog, SCOPE, DIALOG, new ArtStore()).scheme;
		const { background = [], padding } =
			reader(scheme, DIALOG)("::after") ?? {};
		// The fills start and end where they did: the ends lie over them.
		expect(padding).toEqual(reader(whole, DIALOG)("::after")?.padding);
		expect(background[0]?.split(", ").slice(0, 3)).toEqual([
			`${url(beside(own.lead.image, top.lead.image))} 0 0 no-repeat border-box`,
			`${url(beside(top.trail.image, own.trail.image))} 100% 0 no-repeat border-box`,
			`${url(own.before.fills[0].image)} 0 0 repeat-x content-box`,
		]);
	});

	it("draws a top side with no title on the window itself", () => {
		const { scheme } = frameRules(dialog, SCOPE, DIALOG, new ArtStore());
		const read = reader(scheme, DIALOG);
		expect(read("")).toMatchObject({
			padding: ["8px 8px 14px 8px"],
			"--window-contents-chrome-height": ["0px"],
		});
		expect(scheme).not.toContain("classicyWindowTitleBar");
		expect(scheme).not.toContain(".collapsed");
		const { top, left, right } = dialog.active ?? {};
		expect(read("::after")).toMatchObject({
			top: ["0"],
			bottom: ["14px"],
			// The top side's tiles are kept off its corners, whose clear pixels
			// they would show through.
			padding: ["0px 8px 0px 8px"],
			background: [
				[
					`${url(top?.lead?.image)} 0 0 no-repeat border-box`,
					`${url(top?.trail?.image)} 100% 0 no-repeat border-box`,
					`${url(top?.before?.fills[0].image)} 0 0 repeat-x content-box`,
					`${url(left?.fills[0].image)} 0 8px / 8px calc(100% - 8px) no-repeat border-box`,
					`${url(right?.fills[0].image)} 100% 8px / 8px calc(100% - 8px) no-repeat border-box`,
				].join(", "),
			],
		});
	});

	it("keeps a shown title bar over a top side with no plate", () => {
		const boxed: WindowModel = {
			...dialog,
			active: dialog.active && {
				...dialog.active,
				widgets: active().widgets,
			},
		};
		const shown = { ...DIALOG, titleBar: true };
		const { scheme } = frameRules(boxed, SCOPE, shown, new ArtStore());
		const read = reader(scheme, shown);
		expect(read("")).toMatchObject({
			padding: ["0 8px 14px 8px"],
			"--window-contents-chrome-height": ["8px"],
		});
		expect(read("::after")?.top).toEqual(["0"]);
		expect(read(BAR)).toMatchObject({
			height: ["8px"],
			background: ["none"],
		});
		for (const part of [`${LEFT}::before`, `${RIGHT}::before`, CENTER, TEXT])
			expect(read(part)?.background).toEqual(["none"]);
		// The text has no line to show on, and the icon none to stand on.
		expect(read(ICON)).toEqual({ display: ["none"] });
		expect(read(control("close"))).toMatchObject({ left: ["49px"] });
		expect(read(`.active${control("close")}:active`)).toBeDefined();
	});

	it("draws the upright sides' ends over a top side with no title", () => {
		const tall = fitWindow(
			withTallSidesUntitled(source),
			"document-window",
			null,
		);
		const { lead, trail, before } = tall.active?.top ?? {};
		if (!lead || !trail || !before?.lead || !before.trail)
			throw new Error("no ends");
		const ends = [
			`${url(beside(lead.image, before.lead.image))} 0 0 no-repeat border-box`,
			`${url(beside(before.trail.image, trail.image))} 100% 0 no-repeat border-box`,
		];
		const top = [...ends, url(before.fills[0].image)].join(", ");
		for (const kind of [DOCUMENT, DIALOG]) {
			const { scheme } = frameRules(tall, SCOPE, kind, new ArtStore());
			const read = reader(scheme, kind);
			expect(read("::after")?.background?.at(-1)).toContain(top);
		}
		// Rolled up, the window has no upright sides.
		const { scheme } = frameRules(tall, SCOPE, DOCUMENT, new ArtStore());
		for (const state of [".collapsed", ".collapsed.inactive"]) {
			const drawn = reader(scheme, DOCUMENT)(`${state}::after`)?.background;
			expect(drawn?.at(-1)).toContain("100% 0 no-repeat border-box");
			for (const end of ends) expect(drawn?.at(-1)).not.toContain(end);
		}
	});

	it("draws no title group on a window whose title bar is hidden", () => {
		const { scheme } = frameRules(model, SCOPE, DIALOG, new ArtStore());
		const read = reader(scheme, DIALOG);
		expect(scheme).not.toContain("classicyWindowTitle");
		const { lead, trail, before } = active().top;
		expect(read("::after")?.background[0]).toContain(
			[
				`${url(lead?.image)} 0 0 no-repeat border-box`,
				`${url(trail?.image)} 100% 0 no-repeat border-box`,
				`${url(before?.fills[0].image)} 100% 0 repeat-x content-box`,
			].join(", "),
		);
		expect(read("::after")?.padding).toEqual(["0px 66px 0px 78px"]);
	});

	it("runs the fill after a title it hides where there is none before it", () => {
		const { top } = active();
		const atStart = {
			...model,
			active: { ...active(), top: { ...top, before: null } },
		};
		const { scheme } = frameRules(atStart, SCOPE, DIALOG, new ArtStore());
		expect(reader(scheme, DIALOG)("::after")?.background[0]).toContain(
			`${url(top.after?.fills[0].image)} 0 0 repeat-x content-box`,
		);
	});
});

describe("frameRules on a modal window", () => {
	const rulesOf = (typeName: string, kind: WindowKind) => {
		const { reset, scheme } = frameRules(
			fitWindow(source, typeName, null),
			SCOPE,
			kind,
			new ArtStore(),
		);
		return {
			reset,
			scheme,
			resetRule: reader(reset, kind),
			rule: reader(scheme, kind),
		};
	};

	it("clears what Platinum paints on a modal window", () => {
		for (const [typeName, kind] of [
			["dialog", DIALOG],
			["movable-modal", MOVABLE_MODAL],
		] as const) {
			const { resetRule } = rulesOf(typeName, kind);
			expect(resetRule("")).toEqual({
				border: ["0"],
				"box-shadow": ["none"],
				background: ["none"],
			});
			for (const part of [MODAL_BAR, MODAL_CONTENTS])
				for (const pseudo of ["::before", "::after"])
					expect(resetRule(`${part}${pseudo}`)).toEqual({ content: ["none"] });
			expect(resetRule(MODAL_BAR)).toEqual({
				background: ["none"],
				"box-shadow": ["none"],
			});
			expect(resetRule(MODAL_CONTENTS)).toEqual({
				"border-top": ["0"],
				"box-shadow": ["none"],
			});
		}
	});

	it("leaves a document window without the modal reset", () => {
		expect(rules.reset).not.toMatch(/(TitleBar|Contents)Modal/);
	});

	it("shows no title bar for a kind that hides it, whatever Platinum does", () => {
		expect(rulesOf("dialog", DIALOG).resetRule(BAR)).toEqual({
			display: ["none"],
		});
		const { resetRule } = rulesOf("movable-modal", MOVABLE_MODAL);
		expect(resetRule(BAR)).toBeUndefined();
	});

	it("writes no control box rule for a kind whose title bar is hidden", () => {
		const { reset, scheme } = rulesOf("alert", ALERT);
		expect(scheme).toContain(ALERT.selector);
		for (const css of [reset, scheme]) {
			expect(css).not.toContain("[data-classicy-control");
			expect(css).not.toContain("classicyWindowControlBox");
		}
	});

	it("leaves no unseen control box in a title bar whose art has none", () => {
		const { rule } = rulesOf("movable-modal", MOVABLE_MODAL);
		for (const role of ["close", "zoom", "collapse"]) {
			expect(rule(control(role))).toEqual({ display: ["none"] });
			// No other state's rule shows it again.
			for (const state of [".inactive", ".collapsed", ".collapsed.inactive"])
				expect(rule(state + control(role))).toBeUndefined();
		}
	});

	it("sizes a modal window's contents under a shown title bar", () => {
		const { rule } = rulesOf("movable-modal", MOVABLE_MODAL);
		expect(rule(MODAL_CONTENTS)).toEqual({
			height: ["calc(100% - 36px - 4px)"],
		});
		// Platinum's own height fits a kind with no title bar.
		expect(rulesOf("dialog", DIALOG).rule(MODAL_CONTENTS)).toBeUndefined();
		expect(rules.scheme).not.toContain("classicyWindowContentsModal");
	});
});

const rowOf = (part: string): WindowRow & { kind: WindowKind } => {
	const row = WINDOW_ROWS.find((each) => each.part === part);
	if (!row?.kind) throw new Error(`no window kind for ${part}`);
	return { ...row, kind: row.kind };
};

describe("frameRules on a utility window", () => {
	const CONTENTS = " > .classicyWindowContents";
	const rulesOf = (part: string, from: SchemeSource) => {
		const { kind, windowType } = rowOf(part);
		const window = fitWindow(from, windowType, null);
		const { reset, scheme } = frameRules(window, SCOPE, kind, new ArtStore());
		return { resetRule: reader(reset, kind), rule: reader(scheme, kind) };
	};
	/** The fixture with a utility window that has no title, 8 pixels of top. */
	const withUntitled = () =>
		withAddedWindowType(source, "no-title-utility-window", "dialog");

	it("sizes a utility window's contents to its frame", () => {
		for (const [part, top] of [
			["window.utility-titled", 36],
			["window.utility-untitled", 8],
		] as const) {
			const { rule } = rulesOf(part, withUntitled());
			for (const state of ["", ".inactive"]) {
				expect(rule(state + CONTENTS)).toEqual({
					margin: ["0"],
					border: ["0"],
					height: [`calc(100% - ${top}px)`],
				});
				expect(rule(`${state}${CONTENTS}WithHeader`)).toEqual({
					height: ["calc(100% - var(--window-contents-header-chrome-height))"],
				});
				expect(
					rule(
						`${state} > .classicyWindowHeaderList + .classicyWindowContents`,
					),
				).toEqual({
					height: [
						"calc(100% - var(--window-contents-header-chrome-height) + var(--window-border-size))",
					],
				});
				expect(rule(`${state} > .classicyWindowHeader`)).toEqual({
					margin: ["0"],
				});
			}
		}
		// Where the title's text gets no art, the core's gray is taken away too.
		const { rule, resetRule } = rulesOf(
			"window.utility-untitled",
			withUntitled(),
		);
		expect(rule(TEXT)?.background).toEqual(["none"]);
		expect(resetRule(TEXT)?.background).toEqual(["none"]);
		expect(rules.scheme).not.toContain(CONTENTS);
	});

	it("lets no size of the palette's own bar into a utility frame", () => {
		const { rule } = rulesOf("window.utility-untitled", withUntitled());
		expect(rule(BAR)).toMatchObject({ height: ["8px"], "min-height": ["0"] });
		for (const area of [LEFT, RIGHT, CENTER])
			expect(rule(area)?.["min-width"]).toEqual(["0"]);
	});

	it("sets a utility window's title in the small system font, from its own place", () => {
		const { rule } = rulesOf("window.utility-titled", source);
		expect(rule(TEXT)).toMatchObject({
			"font-family": [
				"var(--ui-font-chrome-small, var(--body-font)), sans-serif",
			],
			"align-items": ["flex-start"],
		});
	});

	it("draws the utility window's boxes from its own pressed strip", () => {
		// The fixture's two strips are the same: this one is all of one color.
		const plain: SchemeSource = {
			...source,
			element(id) {
				const found = source.element(id);
				if (id !== -14298 || !found) return found;
				const image = createImage(found.image.width, found.image.height);
				for (let i = 0; i < image.data.length; i += 4)
					image.data.set([1, 2, 3, 255], i);
				return { ...found, image };
			},
		};
		const box = createImage(20, 20);
		for (let i = 0; i < box.data.length; i += 4)
			box.data.set([1, 2, 3, 255], i);
		const { rule } = rulesOf("window.utility-titled", plain);
		for (const role of ["close", "zoom", "collapse"])
			expect(rule(`.active${control(role)}:active`)?.background).toEqual([
				`${url(box)} 0 0 no-repeat`,
			]);
		const other = rulesOf("window.document", plain);
		expect(
			other.rule(`.active${control("close")}:active`)?.background,
		).not.toEqual([`${url(box)} 0 0 no-repeat`]);
	});
});

describe("frameRules on a side-titled window", () => {
	const CONTENTS = " > .classicyWindowContents";
	const TITLE = `${BAR} .classicyWindowTitle`;
	const { kind } = rowOf("window.utility-side");
	const end = (length: number, trail = length): SyntheticSpec["top"] => [
		{ kind: "lead", length, pixels: "ramp" },
		{ kind: "grow", length: 1, pixels: "solid" },
		{ kind: "trail", length: trail, pixels: "ramp" },
	];
	const SPEC: SyntheticSpec = {
		insets: { top: 5, right: 4, bottom: 6, left: 13 },
		left: end(10, 12),
		widgets: [
			{ role: "close", from: "top", at: 6, size: 8 },
			{ role: "zoom", from: "bottom", at: 18, size: 8 },
			{ role: "collapse", from: "bottom", at: 7, size: 8 },
		],
	};
	const openFrame = fitFrameState(
		syntheticSamples({
			...SPEC,
			top: end(13, 6),
			bottom: end(13, 6),
			right: end(3),
		}),
	);
	const shutFrame = fitFrameState(
		syntheticSamples({
			...SPEC,
			insets: { top: 7, right: 2, bottom: 9, left: 11 },
			left: end(20, 21),
			right: end(5),
			collapses: "width",
		}),
	);
	const side: WindowModel = {
		typeName: "side-floating-utility-window",
		builtIn: false,
		active: openFrame,
		inactive: null,
		collapsed: { active: shutFrame, inactive: null },
		checks: [],
	};
	const rulesOf = (window: WindowModel) => {
		const texts = frameRules(window, SCOPE, kind, new ArtStore());
		return {
			...texts,
			rule: reader(texts.scheme, kind),
			resetRule: reader(texts.reset, kind),
		};
	};
	const runs = (frame: FrameState, edge: "left" | "right") => {
		const { lead, trail, fills } = frame[edge] ?? sideOf([]);
		return [lead?.image, trail?.image, fills[0]?.image].map(url);
	};

	it("writes a side-titled kind with its bar down the left", () => {
		const { reset, scheme, rule } = rulesOf(side);
		for (const selector of [...parse(reset).keys(), ...parse(scheme).keys()])
			expect(selector.startsWith(`${SCOPE} ${kind.selector}`)).toBe(true);
		expect(scheme).not.toContain("flex-direction");

		expect(rule("")).toMatchObject({
			padding: ["5px 4px 6px 0"],
			background: ["none"],
			// The bar is beside the contents and takes none of their height.
			"--window-contents-chrome-height": ["0px"],
			"--window-contents-header-chrome-height": [
				expect.stringMatching(/^calc\(0px \+ /),
			],
		});
		// Platinum gives the title area another least height.
		expect(rule(TITLE)).toMatchObject({
			"min-height": ["var(--window-control-size)"],
		});
		expect(rule(BAR)).toMatchObject({
			position: ["relative"],
			top: ["0"],
			left: ["0"],
			width: ["13px"],
			"min-width": ["13px"],
			height: ["auto"],
			"min-height": ["0"],
			padding: ["0"],
			margin: ["-5px 0 -6px 0"],
			background: ["none"],
		});
		expect(rule(CONTENTS)).toEqual({
			margin: ["0"],
			border: ["0"],
			height: ["auto"],
		});
		// The drag area is between the boxes, whose reach its margins are.
		expect(rule(TITLE)).toMatchObject({
			margin: ["14px 0 26px"],
			width: ["auto"],
			height: ["auto"],
		});
		expect(rule(CENTER)).toMatchObject({
			margin: ["0"],
			height: ["auto"],
			background: ["none"],
		});

		const box = {
			display: ["block"],
			left: ["4px"],
			width: ["8px"],
			height: ["8px"],
		};
		expect(rule(control("close"))).toEqual({
			...box,
			right: ["auto"],
			top: ["6px"],
			bottom: ["auto"],
		});
		expect(rule(control("zoom"))).toEqual({
			...box,
			right: ["auto"],
			top: ["auto"],
			bottom: ["18px"],
		});
		expect(rule(control("collapse"))).toEqual({
			...box,
			right: ["auto"],
			top: ["auto"],
			bottom: ["7px"],
		});
		for (const { role, pressed } of openFrame.widgets)
			expect(rule(`.active${control(role)}:active`)?.background).toEqual([
				`${url(pressed)} 0 0 no-repeat`,
			]);
	});

	it("draws the frame of a side-titled window on the window itself", () => {
		const { rule } = rulesOf(side);
		const [lead, trail, fill] = runs(openFrame, "left");
		expect(rule("::before")).toMatchObject({
			bottom: ["0"],
			height: ["6px"],
		});
		// The padding, which the fill is clipped to, is what the ends take up.
		expect(rule("::after")).toMatchObject({
			top: ["0"],
			bottom: ["6px"],
			padding: ["15px 0px 12px 0px"],
		});
		const layers = rule("::after")?.background.at(-1);
		expect(layers).toContain(
			`${url(openFrame.top.lead?.image)} 0 0 no-repeat border-box`,
		);
		expect(layers).toContain(`${lead} 0 5px no-repeat border-box`);
		expect(layers).toContain(`${trail} 0 100% no-repeat border-box`);
		expect(layers).toContain(`${fill} 0 0 / 13px 100% no-repeat content-box`);
	});

	it("draws the collapsed side-titled window from its own type", () => {
		const { rule } = rulesOf(side);
		const shut = rule(".collapsed");
		expect(shut).toEqual({ width: ["13px"], padding: ["7px 0 9px 0"] });
		expect(rule(`.collapsed${BAR}`)).toMatchObject({
			width: ["11px"],
			margin: ["-7px 0 -9px 0"],
		});
		// The two sides, from the frame's top to its bottom, and nothing else.
		expect(rule(".collapsed::before")).toEqual({ content: ["none"] });
		expect(rule(".collapsed::after")).toMatchObject({
			top: ["0"],
			bottom: ["0"],
			padding: ["20px 0px 21px 0px"],
		});
		const [lead, trail, fill] = runs(shutFrame, "left");
		const [rightLead] = runs(shutFrame, "right");
		const layers = rule(".collapsed::after")?.background.at(-1);
		expect(layers?.startsWith(`${lead} 0 0 no-repeat border-box`)).toBe(true);
		expect(layers).toContain(`${trail} 0 100% no-repeat border-box`);
		expect(layers).toContain(`${fill} 0 0 / 11px 100% no-repeat content-box`);
		expect(layers).toContain(`${rightLead} 100% 0 no-repeat border-box`);
	});

	it("draws the window that lacks a box from its own frame", () => {
		const without = {
			...openFrame,
			left: shutFrame.left,
			widgets: openFrame.widgets
				.filter(({ role }) => role !== "zoom")
				.map((box) =>
					box.role === "collapse" ? { ...box, fromBottom: 9 } : box,
				),
		};
		const lacking = {
			boxes: ["zoom" as const],
			lacks: ["zoom" as const],
			active: without,
			inactive: null,
			collapsed: null,
		};
		const { rule, scheme } = rulesOf({ ...side, lacking: [lacking] });
		const has = `:where(:not(:has(> .classicyWindowTitleBar > [data-classicy-control="zoom"])))`;
		// The bar's drag area reaches to the one box that is left there.
		expect(rule(has + TITLE)?.margin).toEqual(["14px 0 17px"]);
		expect(rule(has + control("collapse"))).toMatchObject({
			top: ["auto"],
			bottom: ["9px"],
		});
		const [lead] = runs(shutFrame, "left");
		expect(rule(`${has}::after`)?.background.at(-1)).toContain(
			`${lead} 0 5px no-repeat border-box`,
		);
		// What is the same for every window is written once.
		expect(rule(has + control("close"))).toBeUndefined();
		expect(rule(has + BAR)).toBeUndefined();
		expect(scheme).not.toContain(":where(lacking)");
	});

	it("puts the control boxes over the title and the frame's edges", () => {
		const { rule } = rulesOf(side);
		expect(rule(`${BAR} .classicyWindowControlBox`)).toMatchObject({
			position: ["absolute"],
			"z-index": ["6"],
		});
	});

	it("collapses to the whole open frame at no width where the scheme has no collapsed form", () => {
		const { rule } = rulesOf({ ...side, collapsed: null });
		expect(rule(".collapsed")).toEqual({
			width: ["17px"],
			padding: ["5px 0 6px 0"],
		});
		for (const part of ["::before", "::after"])
			expect(rule(`.collapsed${part}`)).toEqual(rule(part));
		// The bar and its boxes stay as they are open.
		expect(rule(`.collapsed${BAR}`)).toBeUndefined();
	});
});

describe("growBoxRules", () => {
	const RESIZER = " > .classicyWindowResizer";
	const DIMMED = `${RESIZER}.classicyWindowResizerDimmed`;
	const rulesOf = (
		part: string,
		from = source,
		change: Partial<WindowModel> = {},
	) => {
		const row = rowOf(part);
		const window = {
			...fitWindow(from, row.windowType, row.collapsedType),
			...change,
		};
		const { reset, scheme } = growBoxRules(
			row,
			window,
			from,
			SCOPE,
			new ArtStore(),
		);
		return {
			reset,
			scheme,
			resetRule: reader(reset, row.kind),
			rule: reader(scheme, row.kind),
		};
	};
	const drawn = (id: number) => ({
		right: ["8px"],
		bottom: ["14px"],
		width: ["16px"],
		height: ["16px"],
		background: [`${url(source.element(id)?.image)} 0 0 no-repeat`],
		"image-rendering": ["pixelated"],
	});

	it("places the grow box on the content area's corner", () => {
		for (const [part, dimmed, lit] of [
			["window.document", -14334, -14333],
			["window.movable-modal", -14310, -14309],
		] as const) {
			const { rule, resetRule } = rulesOf(part);
			expect(rule(RESIZER)).toEqual(drawn(lit));
			expect(rule(DIMMED)).toEqual(drawn(dimmed));
			expect(resetRule(`${RESIZER}::before`)).toEqual({ content: ["none"] });
		}
	});

	it("follows the inactive frame's own insets", () => {
		const { inactive } = model;
		if (!inactive) throw new Error("no model");
		const { rule } = rulesOf("window.document", source, {
			inactive: {
				...inactive,
				insets: { ...inactive.insets, right: 3, bottom: 0 },
			},
		});
		expect(rule(RESIZER)).toMatchObject({ right: ["8px"], bottom: ["14px"] });
		expect(rule(DIMMED)).toMatchObject({ right: ["3px"], bottom: ["0"] });
	});

	it("draws a state with no art from the other state's", () => {
		const noInactive = rulesOf(
			"window.document",
			withoutElements(source, [-14334]),
		);
		const noActive = rulesOf(
			"window.document",
			withoutElements(source, [-14333]),
		);
		for (const part of [RESIZER, DIMMED]) {
			expect(noInactive.rule(part)).toEqual(drawn(-14333));
			expect(noActive.rule(part)).toEqual(drawn(-14334));
		}
	});

	const CONTENTS = [
		" > .classicyWindowContents:not(.classicyWindowContentsWithHeader)",
		" > .classicyWindowHeader + .classicyWindowContents",
	];
	const VERTICAL = " > .classicyScrollAreaBody > .classicyScrollBarVertical";
	const CORNER = " > .classicyScrollAreaFoot > .classicyScrollAreaCorner";
	const BAR = "var(--window-scrollbar-size)";
	const endsBefore = (width: number, height: number) =>
		[
			[VERTICAL, { "margin-bottom": [`max(0px, ${height}px - ${BAR})`] }],
			[
				CORNER,
				{
					width: [`max(${BAR}, ${width}px)`],
					height: [`max(${BAR}, ${height}px)`],
					"margin-top": [`min(0px, ${BAR} - ${height}px)`],
				},
			],
		] as const;

	it("ends small bars where a larger grow box begins", () => {
		const small = ".classicyWindowSmallScrollBars:not(.classicyWindowNoResize)";
		const { rule } = rulesOf("window.document");
		for (const contents of CONTENTS)
			for (const [part, declarations] of endsBefore(16, 16))
				expect(rule(small + contents + part)).toEqual(declarations);
	});

	it("ends them over a status bar that the box is taller than", () => {
		const status =
			".classicyWindowSmallScrollBars:not(.classicyWindowNoResize) > .classicyWindowTitleBar + .classicyWindowContents.classicyWindowContentsWithHeader";
		const strip = "(var(--control-row-height) + 4 * var(--window-border-size))";
		const tall = (rows: number) =>
			rulesOf("window.document", {
				...source,
				element: (id) => {
					const form = source.element(id);
					return form && [-14333, -14334].includes(id)
						? { ...form, image: createImage(17, rows) }
						: form;
				},
			}).rule;
		const reach = `36px - ${strip}`;
		expect(tall(36)(status + VERTICAL)).toEqual({
			"margin-bottom": [`max(0px, ${reach} - ${BAR})`],
		});
		expect(tall(36)(status + CORNER)).toEqual({
			width: [`max(${BAR}, 17px)`],
			height: [`max(${BAR}, ${reach})`],
			"margin-top": [`min(0px, ${BAR} - (${reach}))`],
		});
		expect(tall(22)(status + VERTICAL)).toBeUndefined();
	});

	it("does so in every utility window that did not ask for normal bars", () => {
		// The core narrows them where the scheme's small bars are not converted.
		const small =
			":not(.classicyWindowFullScrollBars):not(.classicyWindowNoResize)";
		const row = rowOf("window.utility-titled");
		const { rule } = rulesOf("window.utility-titled", {
			...source,
			element: (id) =>
				source.element(
					id === row.growBox?.[0]
						? -14334
						: id === row.growBox?.[1]
							? -14333
							: id,
				),
		});
		for (const contents of CONTENTS)
			for (const [part, declarations] of endsBefore(16, 16))
				expect(rule(small + contents + part)).toEqual(declarations);
	});

	it("ends them at the larger of the two states' boxes, so that they never move", () => {
		const { rule } = rulesOf("window.document", {
			...source,
			element(id) {
				const found = source.element(id);
				return found && id === -14334
					? { ...found, image: createImage(19, 12) }
					: found;
			},
		});
		const [contents] = CONTENTS;
		for (const [part, declarations] of endsBefore(19, 16))
			expect(
				rule(
					`.classicyWindowSmallScrollBars:not(.classicyWindowNoResize)${contents}${part}`,
				),
			).toEqual(declarations);
	});

	it("leaves the bars of a dialog, which has none, and of Platinum's grow box", () => {
		for (const part of ["window.movable-modal", "window.utility-titled"])
			expect(rulesOf(part).scheme).not.toContain("classicyScroll");
	});

	it("moves Platinum's grow box off the frame where the scheme has none", () => {
		for (const part of ["window.utility-titled", "window.dialog"]) {
			const { reset, rule } = rulesOf(part);
			expect(reset).toBe("");
			// Its line lies on the last column of the arrow beside it.
			expect(rule(`${RESIZER}::before`)).toEqual({ left: ["0"] });
			for (const box of [RESIZER, DIMMED])
				expect(rule(box)).toEqual({
					right: ["8px"],
					bottom: ["14px"],
					width: ["var(--window-scrollbar-size)"],
					height: ["var(--window-scrollbar-size)"],
				});
		}
	});

	it("leaves the grow box of a built-in frame", () => {
		const { reset, scheme } = rulesOf("window.document", source, {
			builtIn: true,
			active: null,
			inactive: null,
			collapsed: null,
		});
		expect({ reset, scheme }).toEqual({ reset: "", scheme: "" });
	});
});

describe("checksOf", () => {
	const reason = "it has a title, and its window shows none";

	it("calls a frame approximate where its window hides its title", () => {
		expect(model.checks.map(({ status }) => status)).toEqual(
			Array(4).fill("exact"),
		);
		expect(checksOf(model, DIALOG)).toEqual(
			model.checks.map((check) => ({
				...check,
				status: "approximate",
				reason,
			})),
		);
		const known = { ...model.checks[0], reason: "it said so before" };
		expect(checksOf({ ...model, checks: [known] }, DIALOG)).toEqual([
			{ ...known, status: "approximate" },
		]);
	});

	it("keeps the checks where its sides reach over a top with no bar", () => {
		// The page draws them there, as the model does.
		const { active } = dialog;
		if (!active?.top.before || !active.top.lead) throw new Error("no top");
		const before = { ...active.top.before, lead: active.top.lead };
		const covered = {
			...dialog,
			active: { ...active, top: { ...active.top, before } },
		};
		expect(covered.checks.length).toBeGreaterThan(0);
		for (const kind of [DIALOG, DOCUMENT])
			expect(checksOf(covered, kind)).toEqual(dialog.checks);
	});

	it("leaves the checks of any other frame as they are", () => {
		expect(checksOf(model, DOCUMENT)).toEqual(model.checks);
		expect(checksOf(dialog, DIALOG)).toEqual(dialog.checks);
		const none = { ...model, active: null, inactive: null, collapsed: null };
		expect(checksOf(none, DIALOG)).toEqual(model.checks);
	});
});

/** An image whose steps along the side are the numbers given. */
const strip = (axis: "x" | "y", steps: number[], thickness: number): Image => {
	const image =
		axis === "x"
			? createImage(steps.length, thickness)
			: createImage(thickness, steps.length);
	for (let y = 0; y < image.height; y++)
		for (let x = 0; x < image.width; x++)
			image.data.set(
				[steps[axis === "x" ? x : y], 0, 0, 255],
				(y * image.width + x) * 4,
			);
	return image;
};
const steps = (from: number, count: number) =>
	Array.from({ length: count }, (_, i) => from + i);
const runOf = (axis: "x" | "y", from: number, length: number): Run => ({
	image: strip(axis, steps(from, length), 8),
	length,
});
const fillOf = (
	axis: "x" | "y",
	mode: FillMode,
	from: number,
	period: number,
	thickness = 8,
): Fill => ({
	image: strip(axis, steps(from, period), thickness),
	mode,
	period,
});
const sideOf = (fills: Fill[], rest: Partial<Side> = {}): Side => ({
	lead: null,
	trail: null,
	between: [],
	...rest,
	fills,
});

/** The rules of the document window with parts of its frame changed. */
function withFrame(change: Partial<FrameState>) {
	const { scheme } = frameRules(
		{
			...model,
			active: { ...active(), ...change },
			inactive: null,
			collapsed: null,
		},
		SCOPE,
		DOCUMENT,
		new ArtStore(),
	);
	return reader(scheme, DOCUMENT);
}

describe("frameRules on sides the fixture does not have", () => {
	it("shares a side between its fills on whole pixels, with a fallback", () => {
		const fills = [
			fillOf("x", "tile", 10, 4),
			fillOf("x", "stretch", 20, 5),
			fillOf("x", "solid", 30, 1),
		];
		const between = [runOf("x", 40, 3), runOf("x", 50, 6)];
		const read = withFrame({
			bottom: sideOf(fills, { lead: runOf("x", 60, 2), between }),
		});
		expect(read("::before")?.padding).toEqual(["0 0px 0 2px"]);
		// A percentage of a position is of the box less the picture, so each
		// place is counted from the pieces beside the one it is for.
		const layers = (whole: (length: string) => string) =>
			[
				`${url(strip("x", steps(60, 2), 8))} 0 0 no-repeat border-box`,
				`${url(between[0].image)} calc(${whole("calc((100% - 6px + 0.25px) / 3)")}) 0 no-repeat content-box`,
				`${url(between[1].image)} calc(${whole("calc((100% - 3px + 0.25px) / 3)")} + ${whole("calc((100% - 3px + 1.25px) / 3)")} + 3px) 0 no-repeat content-box`,
				`${url(fills[0].image)} 0 0 / ${whole("calc((100% - 9px + 0.25px) / 3)")} 8px no-repeat content-box`,
				`${url(fills[1].image)} calc(${whole("calc((100% - 9px + 0.25px) / 2)")} + 3px) 0 / ${whole("calc((100% - 9px + 1.25px) / 3)")} 8px no-repeat content-box`,
				`${url(fills[2].image)} calc(${whole("calc((100% - 9px + 0.25px) / 2)")} + ${whole("calc((100% - 9px + 1.25px) / 2)")} + 9px) 0 / ${whole("calc((100% - 9px + 2.25px) / 3)")} 8px no-repeat content-box`,
			].join(", ");
		expect(read("::before")?.background).toEqual([
			layers((length) => length),
			layers((length) => `round(down, ${length}, 1px)`),
		]);
	});

	it("lengthens the shorter end of a tiled side with its own tiles", () => {
		const read = withFrame({
			left: sideOf([fillOf("y", "tile", 10, 4)], {
				lead: runOf("y", 60, 2),
				trail: runOf("y", 70, 3),
			}),
			right: sideOf([fillOf("y", "tile-end", 20, 4)], {
				lead: runOf("y", 80, 7),
				trail: runOf("y", 90, 2),
			}),
		});
		expect(read("::after")).toMatchObject({
			padding: ["7px 0px 3px 0px"],
			background: [
				[
					`${url(strip("y", [60, 61, 10, 11, 12, 13, 10], 8))} 0 0 no-repeat border-box`,
					`${url(strip("y", steps(70, 3), 8))} 0 100% no-repeat border-box`,
					`${url(strip("y", steps(10, 4), 8))} 0 -5px repeat-y content-box`,
					`${url(strip("y", steps(80, 7), 8))} 100% 0 no-repeat border-box`,
					`${url(strip("y", [23, 90, 91], 8))} 100% 100% no-repeat border-box`,
					`${url(strip("y", steps(20, 4), 8))} 100% calc(100% + 1px) repeat-y content-box`,
				].join(", "),
			],
		});
	});

	it("sizes a fill that is not tiled from its own ends", () => {
		const stretched = fillOf("y", "stretch", 20, 4, 6);
		const read = withFrame({
			left: sideOf([fillOf("y", "tile", 10, 4)], { lead: runOf("y", 60, 2) }),
			right: sideOf([stretched], { trail: runOf("y", 90, 3) }),
		});
		expect(read("::after")?.padding).toEqual(["2px 0px 0px 0px"]);
		// The picture is thinner than the side: it is at the side's left.
		expect(read("::after")?.background[0]).toContain(
			`${url(stretched.image)} calc(100% - 2px) 0 / 6px calc(100% - 3px) no-repeat border-box`,
		);
	});

	it("lays the top side's tiles under its ends where a side is tiled too", () => {
		const { scheme } = frameRules(
			{
				...dialog,
				active: dialog.active && {
					...dialog.active,
					left: sideOf([fillOf("y", "tile", 10, 4)]),
				},
				inactive: null,
			},
			SCOPE,
			DIALOG,
			new ArtStore(),
		);
		const after = reader(scheme, DIALOG)("::after");
		expect(after?.padding).toEqual(["8px 0px 0px 0px"]);
		expect(after?.background[0]).toContain(" 8px 0 repeat-x border-box");
		expect(after?.background[0]).toContain(" 0 0 repeat-y content-box");
	});

	it("leaves out a picture with no pixels", () => {
		const none: Run = { image: createImage(4, 0), length: 4 };
		const read = withFrame({
			insets: { top: 36, right: 8, bottom: 0, left: 8 },
			bottom: sideOf([{ image: createImage(1, 0), mode: "solid", period: 1 }], {
				lead: none,
			}),
		});
		expect(last(read("::before"))).toEqual({ content: "none" });
	});
});
