import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ArtStore, type Rules, scopeOf } from "../emit/sheet.ts";
import {
	asPageDraws,
	fitFrameState,
	type Run,
	type WindowModel,
} from "../models/frame.ts";
import {
	createImage,
	crop,
	dataUri,
	differingPixels,
	equalImages,
	type Image,
	paste,
} from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import type { FrameSamples } from "../sample.ts";
import { withAddedWindowType } from "../testing/sources.ts";
import {
	type SyntheticCell,
	type SyntheticSpec,
	syntheticSamples,
} from "../testing/syntheticFrame.ts";
import {
	checkPopupFrame,
	drawPopupWindow,
	type PopupTab,
	popupReports,
	popupRules,
	popupTabOf,
} from "./popupWindow.ts";

const SCOPE = scopeOf("kaleidoscope-test");
const WINDOW = `${SCOPE} .classicyWindow.classicyWindowPopup`;
const BAR = " > .classicyWindowTitleBar";
const TITLE = `${BAR} .classicyWindowTitle`;
const TEXT = `${BAR} .classicyWindowTitleText`;
const CENTER = `${BAR} .classicyWindowTitleCenter`;
const INACTIVE = ":not(.active)";
const corner = (side: "left" | "right") =>
	` > .classicyWindowResizer[data-classicy-corner="top-${side}"]`;

// ---- The frame of the scheme 1138, as Scriptoscope 0.11.0 lays it out ------

const CORNER: SyntheticCell = { kind: "lead", length: 6, pixels: "ramp" };
const PULL: SyntheticCell = {
	kind: "lead",
	length: -4,
	pixels: "solid",
	code: 11,
};
const CAP: SyntheticCell = {
	kind: "lead",
	length: 13,
	pixels: "ramp",
	code: 6,
};
const PLATE: SyntheticCell = {
	kind: "lead",
	length: 11,
	pixels: "solid",
	code: 5,
};
const FILL: SyntheticCell = { kind: "grow", length: 1, pixels: "solid" };
const TRAIL: SyntheticCell = { kind: "trail", length: 6, pixels: "ramp" };
const TOP = [CORNER, PULL, CAP, PLATE, CAP, FILL, TRAIL];
/** The top side of the schemes that have a piece of their own after the tab. */
const EDGE: SyntheticCell = {
	kind: "lead",
	length: 8,
	pixels: "ramp",
	code: 1,
};
const EDGED = [CORNER, PULL, CAP, PLATE, CAP, EDGE, FILL, TRAIL];

const side = (length: number): SyntheticCell[] => [
	FILL,
	{ kind: "trail", length, pixels: "ramp" },
];
/** Scriptoscope's place for the title's text. */
const TITLE_RECT = { x: 14, y: 1, w: 13, h: 20 };

function samplesOf(spec: Partial<SyntheticSpec> = {}): FrameSamples {
	const samples = syntheticSamples({
		insets: { top: 28, right: 4, bottom: 4, left: 4 },
		top: TOP,
		bottom: [{ kind: "lead", length: 4, pixels: "ramp" }, ...side(4)],
		left: side(25),
		right: side(25),
		...spec,
	});
	return { ...samples, a: { ...samples.a, titleRect: TITLE_RECT } };
}

/** The pieces of the top side: seven, and then those of the other sides. */
const topOf = (samples: FrameSamples, x: number, w: number) =>
	crop(samples.a.image, { x, y: 0, w, h: 28 });

function modelOf(
	active: FrameSamples,
	inactive: FrameSamples | null = null,
): WindowModel {
	return {
		typeName: "popup-window",
		builtIn: false,
		active: fitFrameState(active),
		inactive: inactive && fitFrameState(inactive),
		collapsed: null,
		checks: [],
	};
}

// ---- The rules -------------------------------------------------------------

/** Each selector of a text with its declarations, in the order they win. */
function parse(css: string): Map<string, Record<string, string>> {
	const rules = new Map<string, Record<string, string>>();
	for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
		for (const selector of selectors.trim().split(",\n")) {
			const values = rules.get(selector) ?? {};
			for (const declaration of body.split(/;\s/).filter((each) => each.trim()))
				Object.assign(
					values,
					Object.fromEntries([
						declaration.split(/:(.*)/s, 2).map((each) => each.trim()),
					]),
				);
			rules.set(selector, values);
		}
	return rules;
}

const reader = (css: string) => {
	const rules = parse(css);
	return (part: string) => rules.get(WINDOW + part);
};

const url = (image: Image | undefined) => {
	if (!image) throw new Error("no picture");
	return `url("${dataUri(image)}")`;
};
const imageOf = (run: Run | null | undefined) => url(run?.image);

let fixture: SchemeSource;
/** The fixture with a pop-up window that has the rectangles of 1138. */
let source: SchemeSource;
let samples: FrameSamples;
let tab: PopupTab;
let rules: Rules;
beforeAll(async () => {
	fixture = await readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
	// The dialog's art is too low for the rectangles.
	source = withAddedWindowType(
		fixture,
		"popup-window",
		"document-window",
		(type) => ({
			...type,
			parts: {
				"part-0": { rect: [4, 28, 37, 54] },
				"part-5": { rect: [4, 28, 14, 38] },
				"part-6": { rect: [27, 28, 36, 38] },
			},
		}),
	);
	samples = samplesOf();
	const read = popupTabOf(samples);
	if (!read) throw new Error("no tab");
	tab = read;
	rules = rulesOf(modelOf(samples), { active: tab, inactive: null });
});
afterAll(() => fixture.dispose());

const rulesOf = (
	model: WindowModel,
	tabs: Parameters<typeof popupRules>[1],
	from = source,
) => popupRules(model, tabs, from, SCOPE, new ArtStore());
const rule = (part: string) => reader(rules.scheme)(part);

describe("a pop-up window's samples", () => {
	it("fits a frame whose top side holds a cell of negative length", () => {
		expect(samples.cells[1].a).toEqual({ x: 6, y: 0, w: -4, h: 28 });
		expect(samples.cells[2].a.x).toBe(2);
		const { top, bottom, left, right } = fitFrameState(samples);
		for (const each of [bottom, left, right])
			expect(each).not.toHaveProperty("approximate");
		// The tab never moves: it is all in the run at the side's start.
		expect(top.approximate).toBeUndefined();
		expect(top.lead?.length).toBe(39);
		expect(top.title).toBeNull();
	});

	it("does not call the tiles after the tab wrong for the clear pixels in it", () => {
		const tiled: SyntheticCell = { kind: "grow", length: 4, pixels: "ramp" };
		const striped = samplesOf({
			top: [CORNER, PULL, CAP, PLATE, CAP, tiled, TRAIL],
			left: [tiled, { kind: "trail", length: 25, pixels: "ramp" }],
			right: [tiled, { kind: "trail", length: 25, pixels: "ramp" }],
		});
		const state = fitFrameState(striped);
		state.top.lead?.image.data.fill(0, 0, 4);
		expect(asPageDraws(state).top.approximate).toBe(
			"its tiles show through its ends",
		);
		expect(asPageDraws(state, true).top.approximate).toBeUndefined();
	});
});

describe("popupTabOf", () => {
	it("finds the tab on the top edge", () => {
		expect(tab.left).toBe(2);
		expect(tab.end).toBe(39);
		expect(tab.height).toBe(28);
		expect(tab.lead?.length).toBe(2);
		expect(tab.capBefore?.length).toBe(13);
		expect(tab.capAfter?.length).toBe(13);
		for (const [run, x, w] of [
			[tab.lead, 0, 2],
			[tab.capBefore, 2, 13],
			[tab.capAfter, 26, 13],
		] as const)
			expect(run && equalImages(run.image, topOf(samples, x, w))).toBe(true);
		expect(tab.plate).toMatchObject({ mode: "tile", period: 11 });
		expect(equalImages(tab.plate.image, topOf(samples, 15, 11))).toBe(true);
	});

	it("finds no tab without a plate", () => {
		const { code: _, ...plain } = PLATE;
		expect(
			popupTabOf(
				samplesOf({ top: [CORNER, PULL, CAP, plain, CAP, FILL, TRAIL] }),
			),
		).toBeNull();
		// A plate on another side is no tab.
		expect(
			popupTabOf(
				samplesOf({ top: [CORNER, FILL, TRAIL], left: [PLATE, FILL] }),
			),
		).toBeNull();
	});

	it("has no lead before a tab at the frame's edge", () => {
		const atEdge = popupTabOf(samplesOf({ top: [CAP, PLATE, CAP, FILL] }));
		expect(atEdge).toMatchObject({ left: 0, lead: null });
		expect(atEdge?.capBefore?.length).toBe(13);
	});

	it("takes neither a fill nor the corner beside a cap for a cap", () => {
		const bare = popupTabOf(samplesOf({ top: [CAP, PLATE, FILL, TRAIL] }));
		expect(bare?.capAfter).toBeNull();
		const beside = popupTabOf(
			samplesOf({ top: [CORNER, CAP, PLATE, CAP, FILL, TRAIL] }),
		);
		expect(beside).toMatchObject({ left: 6, end: 43 });
		expect(beside?.lead?.length).toBe(6);
		expect(beside?.capBefore?.length).toBe(13);
	});

	it("starts at the frame's edge a tab whose cap starts outside it", () => {
		const outside = samplesOf({
			top: [CORNER, { ...PULL, length: -14 }, CAP, PLATE, CAP, FILL, TRAIL],
		});
		expect(outside.cells[2].a.x).toBe(-8);
		const read = popupTabOf(outside);
		expect(read).toMatchObject({ left: 0, end: 29, lead: null });
		expect(read?.capBefore?.length).toBe(5);
		expect(
			read?.capBefore &&
				equalImages(read.capBefore.image, topOf(outside, 0, 5)),
		).toBe(true);
	});
});

describe("popupRules", () => {
	it("draws the tab as wide as its title", () => {
		expect(rule(TEXT)).toMatchObject({
			"box-sizing": "border-box",
			height: "28px",
			padding: "0 13px 0 13px",
			background: [
				`${imageOf(tab.capBefore)} 0 0 no-repeat border-box`,
				`${imageOf(tab.capAfter)} 100% 0 no-repeat border-box`,
				`${url(tab.plate.image)} 0 0 repeat-x content-box`,
			].join(", "),
		});
		expect(rule(TITLE)).toMatchObject({
			height: "28px",
			margin: "0 0 0 2px",
			left: "0",
		});
		for (const part of [TITLE, TEXT])
			for (const state of ["", ".inactive", INACTIVE, ".collapsed"])
				expect(rule(state + part) ?? {}).not.toHaveProperty("width");
	});

	it("draws the sides' ends over the fills beside the tab", () => {
		const edged = samplesOf({ top: EDGED });
		const read = popupTabOf(edged);
		const model = modelOf(edged);
		const { active } = model;
		if (!read || !active?.top.before) throw new Error("no tab");
		const { lead, trail, before } = active.top;
		if (!lead || !trail) throw new Error("no ends");
		const over = { image: topOf(edged, 100, 3), length: 3 };
		const reaching = {
			...model,
			active: {
				...active,
				top: { ...active.top, before: { ...before, lead: over, trail: over } },
			},
		};
		const { scheme } = rulesOf(reaching, { active: read, inactive: null });
		const { background, padding } = reader(scheme)(`${BAR}::after`) ?? {};
		// The fills start after the scheme's own piece, and end before its corner.
		expect(padding).toBe("0 6px 0 8px");
		const both = (first: Image, second: Image) => {
			const image = createImage(first.width + second.width, 28);
			paste(image, first, 0, 0);
			paste(image, second, first.width, 0);
			return url(image);
		};
		const rest = crop(lead.image, { x: 39, y: 0, w: 8, h: 28 });
		expect(background?.split(", ").slice(0, 2)).toEqual([
			`${both(rest, over.image)} 0 0 no-repeat border-box`,
			`${both(over.image, trail.image)} 100% 0 no-repeat border-box`,
		]);

		// The same beside Platinum's tab, where the scheme's cannot be read.
		const bare = rulesOf(reaching, { active: null, inactive: null });
		expect(reader(bare.scheme)("::after")?.background).not.toBe(
			reader(rulesOf(model, { active: null, inactive: null }).scheme)("::after")
				?.background,
		);
	});

	it("lays the tab out as a row, and not on the grid of a centered title", () => {
		expect(rule(BAR)).toMatchObject({
			display: "flex",
			"column-gap": "0",
			"container-type": "normal",
		});
		expect(rule(TEXT)?.["max-width"]).toBe("100%");
		for (const part of [`${BAR} .classicyWindowTitleRight`, CENTER])
			expect(rule(part)?.["margin-right"]).toBe("0");
	});

	it("shows the title's icon on the tab", () => {
		expect(rule(`${BAR} .classicyWindowIcon`)).toMatchObject({
			display: "flex",
			width: "16px",
			// On the text's box, after its cap.
			margin: "3px -29px 0 13px",
		});
		expect(
			rule(`${BAR} .classicyWindowIcon + .classicyWindowTitleText > p`),
		).toEqual({ "margin-left": "19px" });
	});

	it("draws what the top side shows before the tab", () => {
		expect(rule(BAR)?.background).toBe(`${imageOf(tab.lead)} 0 0 no-repeat`);
		expect(tab.lead?.image.width).toBe(tab.left);
		const { scheme } = rulesOf(modelOf(samples), {
			active: { ...tab, left: 0, lead: null },
			inactive: null,
		});
		expect(reader(scheme)(BAR)?.background).toBe("none");
	});

	it("draws the top edge once", () => {
		const model = modelOf(samples);
		const { before, trail } = model.active?.top ?? {};
		expect(rule(`${BAR}::after`)).toMatchObject({
			content: '""',
			// After the title area, whose own order is 20.
			order: "30",
			flex: "1 1 0",
			height: "28px",
			padding: "0 6px 0 0",
			background: `${imageOf(trail)} 100% 0 no-repeat border-box, ${url(before?.fills[0].image)} 0 0 / 100% 28px no-repeat content-box`,
		});
		// The two sides alone, from under the top one.
		const { left, right } = model.active ?? {};
		const sides = rule("::after")?.background ?? "";
		expect(sides).not.toContain(imageOf(trail));
		expect(sides).not.toContain(url(before?.fills[0].image));
		for (const each of [left, right])
			expect(sides).toContain(imageOf(each?.trail));
		expect(sides.split("url(")).toHaveLength(5);
	});

	it("draws the piece between the tab and the top side's fill", () => {
		const edged = samplesOf({ top: EDGED });
		const own = popupTabOf(edged);
		// Its code is not the cap's: it is not the tab's, nor the closed window's.
		expect(own).toMatchObject({ left: 2, end: 39 });
		const model = modelOf(edged);
		const { scheme } = rulesOf(model, { active: own, inactive: null });
		const { before, trail } = model.active?.top ?? {};
		expect(reader(scheme)(`${BAR}::after`)).toMatchObject({
			padding: "0 6px 0 8px",
			background: [
				`${url(topOf(edged, 39, 8))} 0 0 no-repeat border-box`,
				`${imageOf(trail)} 100% 0 no-repeat border-box`,
				`${url(before?.fills[0].image)} 0 0 / 100% 28px no-repeat content-box`,
			].join(", "),
		});
	});

	it("draws an inactive tab from its own art", () => {
		const other = samplesOf({
			top: TOP.map((cell) =>
				cell.length > 0 ? { ...cell, pixels: "stripes" as const } : cell,
			),
		});
		const inactive = popupTabOf(other);
		if (!inactive) throw new Error("no tab");
		const { scheme } = rulesOf(modelOf(samples, other), {
			active: tab,
			inactive,
		});
		const read = reader(scheme);
		expect(read(INACTIVE + TEXT)?.background).toContain(
			imageOf(inactive.capBefore),
		);
		expect(read(INACTIVE + BAR)?.background).toContain(imageOf(inactive.lead));
		expect(read(INACTIVE + TEXT)?.background).not.toContain(
			imageOf(tab.capBefore),
		);
		expect(read(TEXT)?.background).toContain(imageOf(tab.capBefore));
		// The frame's own rules for an inactive window come before these.
		const names = [...parse(scheme).keys()];
		expect(names.lastIndexOf(`${WINDOW}.inactive${TITLE}`)).toBeLessThan(
			names.indexOf(`${WINDOW}${INACTIVE}${TITLE}`),
		);
		// With one art for both states there is one tab.
		expect(rules.scheme).not.toContain(INACTIVE);
	});

	it("draws the scheme's two corner pictures on the two grow boxes", () => {
		const type = source.loaded.manifest.windowTypes["popup-window"];
		const template = source.asset(type.chrome.active as string);
		if (!template) throw new Error("no art");
		const picture = (x: number, w: number) =>
			url(crop(template, { x, y: 28, w, h: 10 }));
		expect(rule(corner("left"))).toEqual({
			top: "28px",
			bottom: "auto",
			left: "4px",
			right: "auto",
			width: "10px",
			height: "10px",
			background: `${picture(4, 10)} 0 0 no-repeat`,
			"image-rendering": "pixelated",
			"clip-path": "none",
		});
		// The body ends at 37, and the picture at 36.
		expect(rule(corner("right"))).toEqual({
			top: "28px",
			bottom: "auto",
			left: "auto",
			right: "5px",
			width: "9px",
			height: "10px",
			background: `${picture(27, 9)} 0 0 no-repeat`,
			"image-rendering": "pixelated",
			"clip-path": "none",
		});
		for (const each of ["left", "right"] as const)
			expect(reader(rules.reset)(`${corner(each)}::before`)).toEqual({
				content: "none",
			});
		// The one grow box of other windows is not this one's.
		expect(rules.scheme).not.toMatch(/\.classicyWindowResizer(?!\[)/);
	});

	it("shows its corner pictures whole beside a small bar", () => {
		// Platinum cuts its own handle to a small bar's width.
		const { scheme } = rulesOf(modelOf(samples), {
			active: tab,
			inactive: null,
		});
		for (const each of ["left", "right"] as const)
			expect(reader(scheme)(corner(each))).toMatchObject({
				"clip-path": "none",
			});
	});

	it("starts the bar under a right corner picture that reaches past Platinum's gap", () => {
		const BAR_BELOW =
			" > .classicyWindowTitleBar + .classicyWindowContents > .classicyScrollAreaBody:first-child > .classicyScrollBarVertical";
		/** The right picture `down` from the content's top and in from its side. */
		const gapWith = (down: number, height: number, inward = 1) => {
			const right = 37 - inward;
			const top = 28 + down;
			const from = withAddedWindowType(
				fixture,
				"popup-window",
				"document-window",
				(type) => ({
					...type,
					parts: {
						"part-0": { rect: [4, 28, 37, 54] },
						"part-6": { rect: [right - 9, top, right, top + height] },
					},
				}),
			);
			const { scheme } = rulesOf(
				modelOf(samples),
				{ active: tab, inactive: null },
				from,
			);
			return reader(scheme)(BAR_BELOW);
		};
		expect(gapWith(0, 19)).toEqual({ "padding-top": "19px" });
		expect(gapWith(3, 14)).toEqual({ "padding-top": "17px" });
		// Platinum's gap has room for these.
		expect(gapWith(0, 16)).toBeUndefined();
		expect(gapWith(-3, 19)).toBeUndefined();
		// One beside the content's corner is over no bar.
		expect(gapWith(0, 19, -9)).toBeUndefined();
		expect(rule(BAR_BELOW)).toBeUndefined();
	});

	it("keeps Platinum's grow boxes, on the content's corners, without pictures", () => {
		const added = withAddedWindowType(fixture, "popup-window", "dialog");
		const { reset, scheme } = rulesOf(
			modelOf(samples),
			{ active: tab, inactive: null },
			added,
		);
		expect(reader(scheme)(corner("left"))).toEqual({
			top: "28px",
			left: "4px",
		});
		expect(reader(scheme)(corner("right"))).toEqual({
			top: "28px",
			right: "4px",
		});
		expect(reset).not.toContain(".classicyWindowResizer");
	});

	it("draws a closed pop-up window as its tab", () => {
		expect(rule(".collapsed")).toMatchObject({
			height: "28px",
			"--window-collapsed-height": "28px",
			"padding-bottom": "0",
		});
		for (const part of ["::before", "::after", `${BAR}::after`])
			expect(rule(`.collapsed${part}`)).toMatchObject({ content: "none" });
		// Nor is there a frame before the tab.
		expect(rule(`.collapsed${BAR}`)?.background).toBe("none");

		// An inactive window's rules are heavier than those.
		const { scheme } = rulesOf(modelOf(samples, samples), {
			active: tab,
			inactive: tab,
		});
		const read = reader(scheme);
		expect(read(`.collapsed${INACTIVE}`)?.height).toBe("28px");
		expect(read(`.collapsed${INACTIVE}${BAR}::after`)?.content).toBe("none");
	});

	it("takes presses on the frame and not beside the tab", () => {
		// The core lets a press through a pop-up window's root and its bar. The
		// four rows of the frame's top side are under the tab's.
		const clear = (run: { image: Image } | null | undefined) =>
			run?.image.data.fill(0, 0, run.image.width * 24 * 4);
		const own = samplesOf();
		const model = modelOf(own);
		const read = (lead: Run | null) =>
			reader(
				rulesOf(model, { active: { ...tab, lead }, inactive: null }).scheme,
			);
		clear(model.active?.top.before?.fills[0]);
		clear(model.active?.top.trail);
		const { "clip-path": whole } = read(tab.lead)("::after") ?? {};
		expect(whole).toBe("inset(0 0 0)");
		const lead = popupTabOf(own)?.lead ?? null;
		clear(lead);
		expect(read(lead)("::before")?.["pointer-events"]).toBe("auto");
		expect(read(lead)("::after")).toMatchObject({
			top: "0",
			"pointer-events": "auto",
			"clip-path": "inset(24px 0 0)",
		});

		// A piece beside the tab is the frame's too.
		const edged = modelOf(samplesOf({ top: EDGED }));
		const { top } = edged.active ?? {};
		for (const each of [top?.lead, top?.before?.fills[0], top?.trail])
			clear(each);
		// One pixel of it, in row 10.
		const at = (10 * 47 + 40) * 4;
		top?.lead?.image.data.fill(255, at, at + 4);
		const { scheme } = rulesOf(edged, {
			active: { ...tab, lead },
			inactive: null,
		});
		expect(reader(scheme)("::after")?.["clip-path"]).toBe("inset(10px 0 0)");
	});

	it("keeps Platinum's tab when the scheme's cannot be read", () => {
		const model = modelOf(samplesOf({ top: [CORNER, FILL, TRAIL] }));
		const { reset, scheme } = rulesOf(model, { active: null, inactive: null });
		expect(reset + scheme).not.toMatch(/\.classicyWindowTitle(?!Bar)/);
		const read = reader(scheme);
		// The scheme's frame is under the nineteen rows of Platinum's tab.
		expect(read("")?.padding).toBe("47px 4px 4px 4px");
		expect(read(BAR)).toMatchObject({
			display: "flex",
			height: "47px",
			margin: "-47px -4px 0 -4px",
			background: "none",
		});
		expect(read("::after")).toMatchObject({
			top: "0",
			"clip-path": "inset(19px 0 0)",
		});
		expect(read(".collapsed")).toMatchObject({
			height: "19px",
			"--window-collapsed-height": "19px",
			"padding-top": "0",
			"padding-bottom": "0",
		});
		expect(read(corner("left"))).toMatchObject({ top: "47px" });

		expect(
			popupReports(model, { active: null, inactive: null }, source)[0],
		).toEqual({
			part: "window.popup",
			status: "approximate",
			reason: "its tab could not be read, and is Platinum's",
		});
	});

	it("gives nothing for a window that keeps Platinum's frame", () => {
		const builtIn: WindowModel = {
			...modelOf(samples),
			builtIn: true,
			active: null,
		};
		expect(rulesOf(builtIn, { active: null, inactive: null })).toEqual({
			reset: "",
			scheme: "",
		});
	});
});

describe("popupReports", () => {
	const unchecked = "Scriptoscope has no drawing to check it against";
	const both = () => ({ active: tab, inactive: tab });

	it("calls the window unchecked, and its grow boxes exact", () => {
		expect(popupReports(modelOf(samples, samples), both(), source)).toEqual([
			{ part: "window.popup", status: "unchecked", reason: unchecked },
			{ part: "window.popup.grow-box", status: "exact" },
		]);
	});

	it("calls the window approximate when its frame does not fit", () => {
		const model = modelOf(samples, samples);
		model.checks = [
			{
				status: "approximate",
				differingPixels: 7,
				checkedSizes: ["405x300"],
				reason: "its fills do not share the space equally",
			},
		];
		expect(popupReports(model, both(), source)[0]).toEqual({
			part: "window.popup",
			status: "approximate",
			reason: "its fills do not share the space equally",
			differingPixels: 7,
			checkedSizes: ["405x300"],
		});
	});

	it("says when one state's tab is the other's", () => {
		expect(
			popupReports(
				modelOf(samples, samples),
				{ active: tab, inactive: null },
				source,
			)[0],
		).toMatchObject({
			status: "approximate",
			reason: "no inactive art; the active art is used",
		});
	});

	it("reports a grow box with no picture", () => {
		const without = (...parts: string[]) =>
			withAddedWindowType(source, "popup-window", "popup-window", (type) => ({
				...type,
				parts: Object.fromEntries(
					Object.entries(type.parts ?? {}).filter(
						([name]) => !parts.includes(name),
					),
				),
			}));
		const boxOf = (from: SchemeSource) =>
			popupReports(modelOf(samples, samples), both(), from)[1];
		expect(boxOf(without("part-5", "part-6"))).toEqual({
			part: "window.popup.grow-box",
			status: "not-converted",
			reason: "the scheme has no art for it",
		});
		expect(boxOf(without("part-6"))).toEqual({
			part: "window.popup.grow-box",
			status: "approximate",
			reason: "one of its two corners has no picture",
		});
	});
});

describe("checkPopupFrame", () => {
	const sizes = ["405x300", "521x375", "200x120", "640x333"];

	it("compares the window with Scriptoscope's drawing, at its tab's width", () => {
		for (const top of [TOP, EDGED]) {
			const own = samplesOf({ top });
			expect(checkPopupFrame(fitFrameState(own), own)).toEqual({
				status: "exact",
				differingPixels: 0,
				checkedSizes: sizes,
			});
		}
	});

	it("counts what the tab and the rest of the top side leave out", () => {
		// A fill before the tab: the model's tab starts where that of `a` does.
		const moving = samplesOf({ top: [CORNER, FILL, CAP, PLATE, CAP, TRAIL] });
		const { status, differingPixels: lost } = checkPopupFrame(
			fitFrameState(moving),
			moving,
		);
		expect(status).toBe("approximate");
		expect(lost).toBeGreaterThan(0);
	});

	it("checks a frame without a tab as any frame", () => {
		const plain = samplesOf({ top: [CORNER, FILL, TRAIL] });
		expect(checkPopupFrame(fitFrameState(plain), plain)).toMatchObject({
			status: "exact",
			checkedSizes: sizes,
		});
	});
});

describe("drawPopupWindow", () => {
	it("draws the frame as Scriptoscope does, and the tab at any width", () => {
		const state = fitFrameState(samples);
		const drawn = drawPopupWindow(state, tab, 405, 300, 11);
		const { image } = samples.compose(405, 300);
		const masks = [
			{ x: 4, y: 28, w: 405, h: 300 },
			// The text's place on the plate.
			{ x: 15, y: 1, w: 11, h: 20 },
		];
		expect(differingPixels(drawn, image, masks)).toBe(0);

		const wide = drawPopupWindow(state, tab, 405, 300, 60);
		const at = (from: Image, x: number, w: number) =>
			crop(from, { x, y: 0, w, h: 28 });
		expect(equalImages(at(wide, 0, 15), at(drawn, 0, 15))).toBe(true);
		expect(equalImages(at(wide, 75, 13), at(drawn, 26, 13))).toBe(true);
		expect(equalImages(at(wide, 88, 325), at(drawn, 88, 325))).toBe(true);
	});

	it("draws a piece that lies after the tab beside it", () => {
		const edged = samplesOf({ top: EDGED });
		const state = fitFrameState(edged);
		const own = popupTabOf(edged);
		if (!own) throw new Error("no tab");
		const at = (from: Image, x: number, w: number) =>
			crop(from, { x, y: 0, w, h: 28 });
		const { image } = edged.compose(405, 300);
		for (const [titleWidth, end] of [
			[11, 39],
			[60, 88],
		]) {
			const drawn = drawPopupWindow(state, own, 405, 300, titleWidth);
			expect(equalImages(at(drawn, end, 8), at(image, 39, 8))).toBe(true);
			expect(
				equalImages(at(drawn, end + 8, 300), at(image, end + 8, 300)),
			).toBe(true);
		}
		const closed = drawPopupWindow(state, own, 405, 300, 11, true);
		expect(equalImages(at(closed, 39, 374), createImage(374, 28))).toBe(true);
	});

	it("draws a closed window as its tab alone", () => {
		const closed = drawPopupWindow(
			fitFrameState(samples),
			tab,
			405,
			300,
			60,
			true,
		);
		expect([closed.width, closed.height]).toEqual([413, 28]);
		const blank = (x: number, w: number) =>
			equalImages(crop(closed, { x, y: 0, w, h: 28 }), createImage(w, 28));
		expect(blank(0, 2)).toBe(true);
		expect(blank(2, 13)).toBe(false);
		expect(blank(75, 13)).toBe(false);
		expect(blank(88, 325)).toBe(true);
	});
});
