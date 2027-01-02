import { readFileSync } from "node:fs";
import {
	type ChromeElement,
	composeBevelButton,
	composeButton,
	loadOwnedKaleidoscopeScheme,
} from "@khawkins98/scriptoscope";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { KEEP_BOX } from "../emit/controlCss.ts";
import { ArtStore, type Rules, scopeOf } from "../emit/sheet.ts";
import { loadInheritedCss } from "../inherited.ts";
import type { Converted } from "../parts.ts";
import {
	createImage,
	crop,
	differingPixels,
	equalImages,
	type Image,
} from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { fromDrawing } from "../screenColors.ts";
import { withSwappedIds } from "../swapIds.ts";
import { withoutElements } from "../testing/sources.ts";
import { BUTTON_ROWS, convertButtons } from "./buttons.ts";
import { PARTS } from "./index.ts";

// The real compositor, wrapped so that a test can see how it is called.
vi.mock("@khawkins98/scriptoscope", async (importOriginal) => {
	const original =
		await importOriginal<typeof import("@khawkins98/scriptoscope")>();
	return {
		...original,
		composeBevelButton: vi.fn(original.composeBevelButton),
		loadOwnedKaleidoscopeScheme: vi.fn(original.loadOwnedKaleidoscopeScheme),
	};
});

const SCOPE = scopeOf("test");
const BEVEL =
	"button.classicyBevelButton:not(.classicyHelpButton, .classicyApplicationSwitcherButton, .classicyControlStripModule)";
const SMALL = `${BEVEL}.classicyBevelButtonBevelSmall`;
const NORMAL = `${BEVEL}:not(.classicyBevelButtonBevelSmall, .classicyBevelButtonBevelLarge)`;
const LARGE = `${BEVEL}.classicyBevelButtonBevelLarge`;
const PRESSED =
	".classicyButton:active:not(:disabled), .classicyButton.pressed, .classicyButton.classicyButtonKeyActive";
const NO_ART = "the scheme has no art for it";
/** The large button is checked at the size of the core's square one as well. */
const LARGE_SIZES = ["83x33", "48x48"];

let source: SchemeSource;
let converted: Converted;
const convert = async (from: SchemeSource) =>
	convertButtons(from, SCOPE, new ArtStore());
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

/** Every rule of a sub-layer: its selectors without the scope, and its body. */
const rulesIn = (css: string) =>
	css
		.split("\n")
		.filter((line) => line !== "")
		.map((line) => {
			const [selectors, body] = line.split(" { ");
			return {
				selector: selectors.replaceAll(`${SCOPE} `, ""),
				declarations: body.replace(/ }$/, "").split("; "),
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

/** The selectors of the scheme's rules that lose their art, or get other art. */
const changedRules = (bare: Converted) =>
	rulesIn(converted.rules.scheme)
		.filter(
			({ selector, declarations }) =>
				declarationsOf(bare.rules.scheme, selector).join() !==
				declarations.join(),
		)
		.map(({ selector }) => selector);

/** Where a plain fork has a resource: its number in the map, and its data. */
function resourceIn(fork: Uint8Array, type: string, id: number) {
	const view = new DataView(fork.buffer, fork.byteOffset, fork.byteLength);
	const map = view.getUint32(4);
	const types = map + view.getUint16(map + 24);
	for (let i = 0; i <= view.getUint16(types); i++) {
		const typeAt = types + 2 + 8 * i;
		if (String.fromCharCode(...fork.subarray(typeAt, typeAt + 4)) !== type)
			continue;
		const list = types + view.getUint16(typeAt + 6);
		for (let j = 0; j <= view.getUint16(typeAt + 4); j++) {
			const idAt = list + 12 * j;
			if (view.getInt16(idAt) !== id) continue;
			// Its attributes are in the offset's first byte, its length before it.
			const dataAt =
				view.getUint32(0) + (view.getUint32(idAt + 4) & 0xffffff) + 4;
			return { view, idAt, dataAt };
		}
	}
	throw new Error(`the fork has no ${type} ${id}`);
}

const LARGE_STATES = [
	"off",
	"offPressed",
	"offDisabled",
	"on",
	"onPressed",
	"onDisabled",
];
const LARGE_EXACT = {
	part: "bevel-button.large",
	status: "exact",
	differingPixels: 0,
	checkedSizes: LARGE_SIZES,
};

/**
 * The fixture with the desktop's pattern for the body of its large buttons,
 * under the number of one of them. Their own records say no more than their art.
 */
function patternedFork(): Uint8Array {
	const fork = source.fork.slice();
	const pattern = resourceIn(fork, "ppat", 17);
	pattern.view.setInt16(pattern.idAt, -10157);
	for (const id of [-10157, -10156, -10158, -10154, -10153, -10155]) {
		const { view, dataAt } = resourceIn(fork, "cinf", id);
		view.setUint8(dataAt + 3, 1); // From the top left corner.
		view.setInt16(dataAt + 4, -10157);
	}
	return fork;
}

/** The states of the large button that `patternedFork`'s pattern shows in. */
function patternedStates({ models }: Converted): string[] {
	const large = models.find(({ part }) => part === "bevel-button.large");
	const pattern = source.asset("ppats/ppat-17-desktop-pattern.png") as Image;
	return LARGE_STATES.filter((state) => {
		const button = large?.draw(state, 83, 33);
		const inside = { x: 16, y: 16, w: 8, h: 8 };
		return button && equalImages(crop(button, inside), pattern);
	});
}

/** Scriptoscope draws nothing from a scheme that was let go of. */
const isDisposed = async (
	theme: ReturnType<typeof loadOwnedKaleidoscopeScheme>,
) => expect(composeBevelButton(await theme)).rejects.toThrow("disposed");

const bothOf = ({ reset, scheme }: Rules) => [
	...rulesIn(reset),
	...rulesIn(scheme),
];

describe("the push button", () => {
	it("converts the push button exactly, in three states", () => {
		expect(reportOf(converted, "button.push")).toEqual({
			part: "button.push",
			status: "exact",
			differingPixels: 0,
			checkedSizes: ["97x27"],
		});
		const colors = [
			["button.classicyButton", "rgb(26 24 19)"],
			[PRESSED, "rgb(242 237 225)"],
			[".classicyButton:disabled", "rgb(99 91 77)"],
		];
		const backgrounds = colors.map(([selector, color]) => {
			const declarations = declarationsOf(converted.rules.scheme, selector);
			expect(propertyOf(declarations, "color")).toBe(color);
			return propertyOf(declarations, "background");
		});
		expect(new Set(backgrounds).size).toBe(3);
		for (const background of backgrounds)
			expect(background).toMatch(/^url\("data:image\/png;base64,/);
	});

	it.each([
		["pressed", -10238, PRESSED],
		["disabled", -10240, ".classicyButton:disabled"],
	])("draws the %s button with that form's art", async (_, id, selector) => {
		const bare = await convert(withoutElements(source, [id]));
		expect(changedRules(bare)).toEqual([selector]);
	});

	it("keeps the button's box", () => {
		expect(declarationsOf(converted.rules.reset, ".classicyButton")).toEqual(
			KEEP_BOX,
		);
	});

	it("leaves the button's size to the core and to Platinum", () => {
		const sizes =
			/^((min-)?(width|height)|padding(-block)?|line-height|text-box)$/;
		const rules = bothOf(converted.rules).filter(({ selector }) =>
			/\.classicyButton\b(?!.*::before)/.test(selector),
		);
		expect(rules.length).toBeGreaterThan(3);
		for (const { selector, declarations } of rules)
			expect(
				declarations
					.map((each) => each.split(":")[0])
					.filter((property) => sizes.test(property)),
				selector,
			).toEqual([]);
	});

	it("gives a dimmed button's contents the scheme's color", () => {
		expect(
			declarationsOf(converted.rules.reset, ".classicyButton:disabled *"),
		).toEqual(["color: inherit"]);
	});

	it("keeps the pictures inside a button smooth", () => {
		for (const selector of ["button.classicyButton > *", `${SMALL} > *`])
			expect(declarationsOf(converted.rules.scheme, selector)).toEqual([
				"image-rendering: auto",
			]);
	});

	it("borrows the normal art for a missing pressed form", async () => {
		const bare = await convert(withoutElements(source, [-10238]));
		expect(reportOf(bare, "button.push")).toEqual({
			part: "button.push",
			status: "approximate",
			reason: "no pressed art; the normal art is used",
			differingPixels: 0,
			checkedSizes: ["97x27"],
		});
		expect(declarationsOf(bare.rules.scheme, PRESSED)).toEqual(
			declarationsOf(converted.rules.scheme, "button.classicyButton"),
		);
		const model = bare.models.find(({ part }) => part === "button.push");
		expect(model?.draw("pressed", 97, 27)).toEqual(
			model?.draw("normal", 97, 27),
		);
	});

	it("leaves a part the scheme has no art for", async () => {
		const bare = await convert(
			withoutElements(source, [-10239, -10238, -10240]),
		);
		expect(reportOf(bare, "button.push")).toEqual({
			part: "button.push",
			status: "not-converted",
			reason: NO_ART,
		});
		// The ring lies around the button's art: Platinum's stays with its button.
		expect(reportOf(bare, "button.default-ring")).toEqual({
			part: "button.default-ring",
			status: "not-converted",
			reason: "the scheme has no art for the button inside it",
		});
		expect(bare.rules.reset + bare.rules.scheme).not.toContain(
			".classicyButton",
		);
		expect(bare.models.map(({ part }) => part)).toEqual([
			"bevel-button.small",
			"bevel-button.normal",
			"bevel-button.large",
		]);
	});

	it("does not convert a button without its normal art", async () => {
		const bare = await convert(withoutElements(source, [-10239]));
		expect(reportOf(bare, "button.push")).toEqual({
			part: "button.push",
			status: "not-converted",
			reason: "the scheme has no normal art for it",
		});
	});
});

describe("the text of a button whose form names no color", () => {
	/** The forms without a text sample, in one gray but for the pixel at 8, 8. */
	const unnamed = (
		face: number,
		change: Partial<ChromeElement> = {},
		id?: number,
	): SchemeSource => ({
		...source,
		element(each) {
			const found = source.element(each);
			if (!found || (id !== undefined && each !== id)) return found;
			const image = createImage(16, 16);
			for (let i = 0; i < image.data.length; i += 4)
				image.data.set([face, face, face, 255], i);
			image.data.set([255 - face, 0, 0, 255], (8 * 16 + 8) * 4);
			const element = {
				...found.element,
				slice: undefined,
				bgAnchor: null,
				textAnchor: null,
				colorSamples: null,
				...change,
			} as ChromeElement;
			return { ...found, image, element };
		},
	});
	const colorsOf = async (from: SchemeSource, selectors: string[]) => {
		const { scheme } = (await convert(from)).rules;
		return selectors.map((selector) =>
			propertyOf(declarationsOf(scheme, selector), "color"),
		);
	};
	const NORMAL_PUSH = "button.classicyButton";
	const DIMMED_PUSH = ".classicyButton:disabled";

	// Scriptoscope's rule for a face with no sample of its text. It goes by the
	// lighter color that it makes of this one: 127 of 109, and 129 of 111.
	it.each([
		["dark", 0, "#ffffff", "#b0b0b0"],
		["dark", 109, "#ffffff", "#b0b0b0"],
		["light", 111, "#000000", "#707070"],
		["light", 255, "#000000", "#707070"],
	])("shows on a %s face of %i in every state", async (_, face, on, dimmed) => {
		const from = unnamed(face);
		expect(await colorsOf(from, [NORMAL_PUSH, PRESSED, DIMMED_PUSH])).toEqual([
			on,
			on,
			dimmed,
		]);
		for (const button of [SMALL, NORMAL, LARGE])
			expect(
				await colorsOf(from, [
					button,
					`${button}.pressed`,
					`${button}.checked, ${button}.mixed`,
					`${button}.checked.pressed`,
					`${button}.disabled`,
					`${button}.checked.disabled`,
				]),
			).toEqual([on, on, on, on, dimmed, dimmed]);
	});

	it("is of the art that draws the state", async () => {
		// Pressed has no art, and disabled borrows the normal art too.
		const from = withoutElements(unnamed(0), [-10238, -10240]);
		expect(await colorsOf(from, [NORMAL_PUSH, PRESSED, DIMMED_PUSH])).toEqual([
			"#ffffff",
			"#ffffff",
			"#b0b0b0",
		]);
		const one = unnamed(0, {}, -10238);
		const [normal, pressed] = await colorsOf(one, [NORMAL_PUSH, PRESSED]);
		expect(normal).toMatch(/^rgb\(/);
		expect(pressed).toBe("#ffffff");
	});

	it("goes by the pixel that the record points at", async () => {
		// The pixel at 8, 8 is black, and the face is white.
		const push = async (change: Partial<ChromeElement>) =>
			(await colorsOf(unnamed(255, change), [NORMAL_PUSH]))[0];
		expect(await push({ bgAnchor: [8, 8] })).toBe("#ffffff");
		expect(await push({ bgAnchor: [8, 99] })).toBe("#000000");
		// Three pixels left of the text's own.
		expect(await push({ textAnchor: [11, 8] })).toBe("#ffffff");
		expect(await push({ bgAnchor: [0, 0], textAnchor: [11, 8] })).toBe(
			"#000000",
		);
		const slice = { corner: 8, side: 2, tile: false };
		expect(await push({ slice })).toBe("#ffffff");
	});
});

describe("the default ring", () => {
	const RING = ".classicyButton.default::before";
	const DIMMED_RING = ".classicyButton.default:disabled::before";

	it("draws the default ring outside the button", () => {
		expect(reportOf(converted, "button.default-ring")).toEqual({
			part: "button.default-ring",
			status: "exact",
			differingPixels: 0,
			checkedSizes: ["97x27"],
		});
		const { scheme } = converted.rules;
		const ring = declarationsOf(scheme, RING);
		expect(ring).toContain('content: ""');
		expect(ring).toContain("position: absolute");
		expect(ring).toContain("inset: -4px");
		// `inset` is from inside the button's border, and the ring goes around it.
		expect(ring).toContain("margin: calc(var(--window-border-size) * -1)");
		expect(ring).toContain("pointer-events: none");
		const dimmed = propertyOf(
			declarationsOf(scheme, DIMMED_RING),
			"background",
		);
		expect(dimmed).toMatch(/^url\("data:image\/png;base64,/);
		expect(dimmed).not.toBe(propertyOf(ring, "background"));
	});

	it("cuts the ring's dots where a corner is clear", () => {
		// The dots of an edge run on under the corners, and the ring's are clear
		// in places. The mask is the four corners and all that is between them.
		const { scheme } = converted.rules;
		for (const selector of [RING, DIMMED_RING]) {
			const declarations = declarationsOf(scheme, selector);
			expect(propertyOf(declarations, "background")).toContain(" repeat-x");
			const mask = propertyOf(declarations, "mask") ?? "";
			expect(mask.match(/url\("[^"]*"\) [0-9% ]+ no-repeat/g)).toHaveLength(4);
			expect(mask).toContain(
				"linear-gradient(black, black) 2px 0 / calc(100% - 10px) 100% no-repeat, linear-gradient(black, black) 0 2px / 100% calc(100% - 11px) no-repeat",
			);
		}
	});

	it("leaves a default button where the core puts it", () => {
		// Positions the ring; the file dialog's own is absolute already.
		const placed = bothOf(converted.rules).filter(({ declarations }) =>
			declarations.includes("position: relative"),
		);
		expect(placed.map(({ selector }) => selector)).toEqual([
			".classicyButton.default:not(.classicyNavDialogDefault)",
		]);
	});

	it("draws the ring's model with the button inside it", async () => {
		const model = converted.models.find(
			({ part }) => part === "button.default-ring",
		);
		expect(model?.states).toEqual(["normal", "disabled"]);
		for (const disabled of [false, true]) {
			const composed = await composeButton(source.owned, {
				minWidth: 97,
				height: 27,
				default: true,
				disabled,
			});
			if (!composed) throw new Error("no composition");
			expect(model?.draw(disabled ? "disabled" : "normal", 105, 35)).toEqual(
				fromDrawing(composed),
			);
		}
		expect(model?.draw("pressed", 105, 35)).toBeNull();
		expect(model?.draw("normal", 8, 35)).toBeNull();
	});

	it("borrows the normal ring for a missing disabled one", async () => {
		const bare = await convert(withoutElements(source, [-10232]));
		expect(reportOf(bare, "button.default-ring")).toMatchObject({
			status: "approximate",
			reason: "no disabled art; the normal art is used",
		});
		expect(reportOf(bare, "button.push")?.status).toBe("exact");
		// Only the dimmed ring was drawn with it.
		expect(changedRules(bare)).toEqual([DIMMED_RING]);
	});

	it("keeps Platinum's ring around the scheme's button when it has none", async () => {
		const bare = await convert(withoutElements(source, [-10231, -10232]));
		expect(reportOf(bare, "button.default-ring")).toEqual({
			part: "button.default-ring",
			status: "not-converted",
			reason: NO_ART,
		});
		expect(reportOf(bare, "button.push")?.status).toBe("exact");

		// Each shadow is one that Platinum's sheet draws outside the button.
		const platinum = loadInheritedCss().replace(/\s+/g, " ");
		for (const [selector, layers] of [
			[RING, 4],
			[DIMMED_RING, 3],
		] as const) {
			const shadow = propertyOf(
				declarationsOf(bare.rules.scheme, selector),
				"box-shadow",
			);
			expect(
				shadow?.split(/, (?=0 0 0|var\(--window-border-size\) var)/),
			).toHaveLength(layers);
			expect(platinum).toContain(`box-shadow: ${shadow}`);
		}
	});
});

describe("the bevel buttons", () => {
	it("converts the three sizes of bevel button exactly", () => {
		for (const [part, checkedSizes] of [
			["bevel-button.small", ["83x33"]],
			["bevel-button.normal", ["83x33"]],
			["bevel-button.large", LARGE_SIZES],
		] as const)
			expect(reportOf(converted, part)).toEqual({
				part,
				status: "exact",
				differingPixels: 0,
				checkedSizes,
			});
	});

	it("maps the bevel button's states", () => {
		for (const base of [SMALL, NORMAL, LARGE]) {
			const backgrounds = [
				base,
				`${base}.pressed`,
				`${base}.checked, ${base}.mixed`,
				`${base}.checked.pressed`,
				`${base}.disabled`,
				`${base}.checked.disabled`,
			].map((selector) =>
				propertyOf(
					declarationsOf(converted.rules.scheme, selector),
					"background",
				),
			);
			expect(new Set(backgrounds).size, base).toBe(6);
			expect(declarationsOf(converted.rules.reset, base)).toEqual(KEEP_BOX);
		}
		const { scheme } = converted.rules;
		const colorOf = (selector: string) =>
			propertyOf(declarationsOf(scheme, selector), "color");
		expect(colorOf(NORMAL)).toBe("rgb(26 24 19)");
		expect(colorOf(`${NORMAL}.checked, ${NORMAL}.mixed`)).toBe(
			"rgb(255 252 243)",
		);
		expect(colorOf(`${NORMAL}.disabled`)).toBe("rgb(99 91 77)");
	});

	// `off` is not here: a button without it is not converted. Six rules have six
	// backgrounds, so its art is on the rule that none of these change.
	it.each([
		["offPressed", [-10174, -10165, -10156], ".pressed"],
		["offDisabled", [-10176, -10167, -10158], ".disabled"],
		["on", [-10172, -10163, -10154], ".checked"],
		["onPressed", [-10171, -10162, -10153], ".checked.pressed"],
		["onDisabled", [-10173, -10164, -10155], ".checked.disabled"],
	])("draws the state %s with that form's art", async (_, ids, classes) => {
		const bare = await convert(withoutElements(source, ids));
		expect(changedRules(bare)).toEqual(
			[SMALL, NORMAL, LARGE].map((base) =>
				classes === ".checked"
					? `${base}.checked, ${base}.mixed`
					: `${base}${classes}`,
			),
		);
	});

	it.each([
		["off", { on: false, pressed: false, disabled: false }, -10157, -10175],
		[
			"offPressed",
			{ on: false, pressed: true, disabled: false },
			-10156,
			-10174,
		],
		[
			"offDisabled",
			{ on: false, pressed: false, disabled: true },
			-10158,
			-10176,
		],
		["on", { on: true, pressed: false, disabled: false }, -10154, -10172],
		["onPressed", { on: true, pressed: true, disabled: false }, -10153, -10171],
		[
			"onDisabled",
			{ on: true, pressed: false, disabled: true },
			-10155,
			-10173,
		],
	])("draws the model's state %s as Scriptoscope does", async (state, options, largeId, smallId) => {
		// Scriptoscope draws the large art where it looks for the small one's.
		const large = await loadOwnedKaleidoscopeScheme(
			withSwappedIds(source.fork, [[largeId, smallId]]),
		);
		try {
			for (const [part, owned, small] of [
				["bevel-button.small", source.owned, true],
				["bevel-button.normal", source.owned, false],
				["bevel-button.large", large, true],
			] as const) {
				const composed = await composeBevelButton(owned, {
					minWidth: 83,
					height: 33,
					small,
					...options,
				});
				if (!composed) throw new Error("no composition");
				const model = converted.models.find((each) => each.part === part);
				expect(model?.draw(state, 83, 33), part).toEqual(fromDrawing(composed));
			}
		} finally {
			large.dispose();
		}
	});

	it("takes each size from Scriptoscope's set of that size", async () => {
		// The fixture's two sets have the same pixels: only the calls differ.
		const smallIds = [-10175, -10174, -10176, -10172, -10171, -10173];
		const normalIds = [-10166, -10165, -10167, -10163, -10162, -10164];
		const largeIds = [-10157, -10156, -10158, -10154, -10153, -10155];
		const compose = vi.mocked(composeBevelButton);
		for (const [others, small] of [
			[normalIds, true],
			[smallIds, false],
		] as const) {
			compose.mockClear();
			await convert(withoutElements(source, [...others, ...largeIds]));
			// Six states, at three sizes to fit the slice and one to check it.
			expect(compose).toHaveBeenCalledTimes(24);
			for (const [, options] of compose.mock.calls)
				expect(options?.small).toBe(small);
		}
	});

	it("gives a dimmed button that is on the last word", () => {
		// The states have the weight of their classes: the order settles the rest.
		const order = rulesIn(converted.rules.scheme).map((each) => each.selector);
		expect(order.indexOf(`${NORMAL}.disabled`)).toBeGreaterThan(
			order.indexOf(`${NORMAL}.checked, ${NORMAL}.mixed`),
		);
	});

	it("borrows the nearest art, through a form that is missing too", async () => {
		const bare = await convert(withoutElements(source, [-10163, -10162]));
		expect(reportOf(bare, "bevel-button.normal")).toMatchObject({
			status: "approximate",
			reason: "no on art; the offPressed art is used",
			differingPixels: 0,
		});
		const pressed = propertyOf(
			declarationsOf(bare.rules.scheme, `${NORMAL}.pressed`),
			"background",
		);
		for (const selector of [
			`${NORMAL}.checked, ${NORMAL}.mixed`,
			`${NORMAL}.checked.pressed`,
		])
			expect(
				propertyOf(declarationsOf(bare.rules.scheme, selector), "background"),
			).toBe(pressed);
	});

	it("draws each state of the large button by its whole record", async () => {
		const patterned = await readScheme(patternedFork());
		try {
			const drawn = await convert(patterned);
			expect(reportOf(drawn, "bevel-button.large")).toEqual(LARGE_EXACT);
			expect(patternedStates(drawn)).toEqual(LARGE_STATES);
		} finally {
			patterned.dispose();
		}
	});

	it("takes the large art where the scheme has art of the positive id too", async () => {
		// Scriptoscope draws the first of the ids that differ in sign alone.
		const fork = patternedFork();
		for (const id of [-10166, -10165, -10167, -10163, -10162, -10164])
			for (const type of ["cicn", "cinf"]) {
				const { view, idAt } = resourceIn(fork, type, id);
				view.setInt16(idAt, -id);
			}
		// Of the large set as well, which has its own beside it.
		const twin = resourceIn(fork, "cicn", -10175);
		twin.view.setInt16(twin.idAt, 10157);
		const signed = await readScheme(fork);
		try {
			const drawn = await convert(signed);
			expect(reportOf(drawn, "bevel-button.large")).toEqual(LARGE_EXACT);
			expect(patternedStates(drawn)).toEqual(LARGE_STATES);
		} finally {
			signed.dispose();
		}
	});

	it.each([
		["the normal button's art", -10163],
		["its own art", -10154],
		["another large button's art", -10153],
	])("draws a large button whose body is %s as Scriptoscope does", async (_, body) => {
		// Body mode 5 is a picture, drawn at the one size that it fits: 48 by 48.
		const fork = source.fork.slice();
		const record = resourceIn(fork, "cinf", -10154);
		record.view.setUint8(record.dataAt + 1, body === -10163 ? 14 : 12);
		record.view.setUint8(record.dataAt + 3, 5);
		record.view.setInt16(record.dataAt + 4, body);
		const withBody = await readScheme(fork);
		// The same art and record under the small button's ids, by hand.
		const placed = fork.slice();
		for (const type of ["cicn", "cinf"]) {
			const small = resourceIn(placed, type, -10172);
			small.view.setInt16(small.idAt, -10998);
			const large = resourceIn(placed, type, -10154);
			large.view.setInt16(large.idAt, -10172);
			if (type === "cinf" && body === -10154)
				large.view.setInt16(large.dataAt + 4, -10172);
		}
		const owned = await loadOwnedKaleidoscopeScheme(placed);
		try {
			const drawn = await convert(withBody);
			const model = drawn.models.find(
				({ part }) => part === "bevel-button.large",
			);
			let differing = 0;
			for (const [width, height] of [
				[83, 33],
				[48, 48],
			]) {
				const composed = await composeBevelButton(owned, {
					minWidth: width,
					height,
					small: true,
					on: true,
				});
				const button = model?.draw("on", width, height);
				if (!composed || !button) throw new Error("no drawing");
				differing += differingPixels(button, fromDrawing(composed));
			}
			expect(reportOf(drawn, "bevel-button.large")).toEqual({
				...LARGE_EXACT,
				status: differing > 0 ? "approximate" : "exact",
				differingPixels: differing,
			});
		} finally {
			owned.dispose();
			withBody.dispose();
		}
	});

	it("loads the scheme once more for the large set and once for a mixed form", async () => {
		const withMixed = await readScheme(
			withSwappedIds(source.fork, [[-10174, -10151]]),
		);
		const load = vi.mocked(loadOwnedKaleidoscopeScheme);
		try {
			for (const [from, loads] of [
				[source, 1],
				[withMixed, 2],
			] as const) {
				load.mockClear();
				await convert(from);
				expect(load).toHaveBeenCalledTimes(loads);
				for (const { value } of load.mock.results) await isDisposed(value);
			}
		} finally {
			withMixed.dispose();
		}
	});

	it("lets go of the one scheme when the other does not load", async () => {
		const withMixed = await readScheme(
			withSwappedIds(source.fork, [[-10174, -10151]]),
		);
		const load = vi.mocked(loadOwnedKaleidoscopeScheme);
		const real = await vi.importActual<
			typeof import("@khawkins98/scriptoscope")
		>("@khawkins98/scriptoscope");
		try {
			load.mockClear();
			load.mockImplementationOnce(real.loadOwnedKaleidoscopeScheme);
			load.mockRejectedValueOnce(new Error("no memory"));
			const drawn = await convert(withMixed);
			expect(reportOf(drawn, "bevel-button.large")).toEqual({
				part: "bevel-button.large",
				status: "not-converted",
				reason: "could not be converted: no memory",
			});
			await isDisposed(load.mock.results[0].value);
		} finally {
			withMixed.dispose();
		}
	});

	it("draws a mixed large button with the scheme's mixed art", async () => {
		// The fixture has none: it gets the art of a small button held down.
		const withMixed = await readScheme(
			withSwappedIds(source.fork, [[-10174, -10151]]),
		);
		try {
			const mixed = await convert(withMixed);
			expect(reportOf(mixed, "bevel-button.large")).toEqual({
				part: "bevel-button.large",
				status: "exact",
				differingPixels: 0,
				checkedSizes: LARGE_SIZES,
			});
			const composed = await composeBevelButton(source.owned, {
				minWidth: 70,
				height: 40,
				small: true,
				pressed: true,
			});
			if (!composed) throw new Error("no composition");
			const large = mixed.models.find(
				({ part }) => part === "bevel-button.large",
			);
			expect(large?.draw("mixed", 70, 40)).toEqual(fromDrawing(composed));
			expect(
				rulesIn(mixed.rules.scheme).map(({ selector }) => selector),
			).toContain(`${LARGE}.mixed`);
		} finally {
			withMixed.dispose();
		}
	});

	it("draws a mixed bevel button with the scheme's mixed art", async () => {
		// The fixture has none: some of its large buttons' art is given these ids.
		let fork = source.fork;
		for (const [from, to] of [
			[-10156, -10169],
			[-10155, -10160],
			// Classicy has no pressed and no disabled look of a mixed button.
			[-10153, -10168],
			[-10158, -10170],
		] as const)
			fork = withSwappedIds(fork, [[from, to]]);
		const withMixed = await readScheme(fork);
		try {
			const mixed = await convert(withMixed);
			const { scheme } = mixed.rules;
			const order = rulesIn(scheme).map(({ selector }) => selector);
			for (const base of [SMALL, NORMAL]) {
				const [own, on] = [`${base}.mixed`, `${base}.checked`];
				expect(propertyOf(declarationsOf(scheme, own), "background")).not.toBe(
					propertyOf(declarationsOf(scheme, on), "background"),
				);
				// A button can be on and mixed: the later rule wins.
				expect(order.indexOf(own)).toBeGreaterThan(order.indexOf(on));
			}
			for (const part of ["bevel-button.small", "bevel-button.normal"])
				expect(reportOf(mixed, part)).toEqual({
					part,
					status: "exact",
					differingPixels: 0,
					checkedSizes: ["83x33"],
				});
			// The large button's art, by Scriptoscope's rules for a small one.
			const pressed = await loadOwnedKaleidoscopeScheme(
				withSwappedIds(source.fork, [[-10156, -10172]]),
			);
			const composed = await composeBevelButton(pressed, {
				minWidth: 70,
				height: 40,
				small: true,
				on: true,
			});
			pressed.dispose();
			if (!composed) throw new Error("no composition");
			const small = mixed.models.find(
				({ part }) => part === "bevel-button.small",
			);
			expect(small?.draw("mixed", 70, 40)).toEqual(fromDrawing(composed));
			expect(mixed.reports.filter(({ status }) => status === "unused")).toEqual(
				[
					{ part: "bevel-button.small#mixedPressed", status: "unused" },
					{ part: "bevel-button.small#mixedDisabled", status: "unused" },
				],
			);
		} finally {
			withMixed.dispose();
		}
	});

	it("leaves Platinum's look on a size the scheme has no art for", async () => {
		const bare = await convert(
			withoutElements(source, [-10157, -10156, -10158, -10154, -10153, -10155]),
		);
		expect(reportOf(bare, "bevel-button.large")).toEqual({
			part: "bevel-button.large",
			status: "not-converted",
			reason: NO_ART,
		});
		expect(
			bothOf(bare.rules).filter(({ selector }) => selector.startsWith(LARGE)),
		).toEqual([]);
	});
});

it("reports the rows and models them in the table's order", () => {
	const parts = [
		"button.push",
		"button.default-ring",
		"bevel-button.small",
		"bevel-button.normal",
		"bevel-button.large",
	];
	expect(BUTTON_ROWS.map(({ part }) => part)).toEqual(parts);
	expect(converted.reports.map(({ part }) => part)).toEqual(parts);
	expect(converted.models.map(({ part, states }) => [part, ...states])).toEqual(
		// The fixture has no mixed art.
		BUTTON_ROWS.map(({ part, forms }) => [
			part,
			...Object.keys(forms).filter((form) => form !== "mixed"),
		]),
	);
	expect(PARTS).toContainEqual({ rows: BUTTON_ROWS, convert: convertButtons });
});
