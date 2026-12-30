import { readFileSync } from "node:fs";
import {
	composeBevelButton,
	composeButton,
	loadOwnedKaleidoscopeScheme,
} from "@khawkins98/scriptoscope";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { UNCHECKED_REASON } from "../check.ts";
import { KEEP_BOX } from "../emit/controlCss.ts";
import { ArtStore, type Rules, scopeOf } from "../emit/sheet.ts";
import { loadInheritedCss } from "../inherited.ts";
import type { Converted } from "../parts.ts";
import { fromPixels } from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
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
		loadOwnedKaleidoscopeScheme: vi.fn(async (fork: Uint8Array) => {
			const theme = await original.loadOwnedKaleidoscopeScheme(fork);
			vi.spyOn(theme, "dispose");
			return theme;
		}),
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
			["button.classicyButton", "rgb(39 37 30)"],
			[PRESSED, "rgb(244 240 230)"],
			[".classicyButton:disabled", "rgb(118 110 96)"],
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
				fromPixels(composed),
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
	it("converts the small and the normal bevel button exactly and reports the large one as unchecked", () => {
		for (const part of ["bevel-button.small", "bevel-button.normal"])
			expect(reportOf(converted, part)).toEqual({
				part,
				status: "exact",
				differingPixels: 0,
				checkedSizes: ["83x33"],
			});
		expect(reportOf(converted, "bevel-button.large")).toEqual({
			part: "bevel-button.large",
			status: "unchecked",
			reason: UNCHECKED_REASON,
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
		expect(colorOf(NORMAL)).toBe("rgb(39 37 30)");
		expect(colorOf(`${NORMAL}.checked, ${NORMAL}.mixed`)).toBe(
			"rgb(255 253 245)",
		);
		expect(colorOf(`${NORMAL}.disabled`)).toBe("rgb(118 110 96)");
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
		["off", { on: false, pressed: false, disabled: false }],
		["offPressed", { on: false, pressed: true, disabled: false }],
		["offDisabled", { on: false, pressed: false, disabled: true }],
		["on", { on: true, pressed: false, disabled: false }],
		["onPressed", { on: true, pressed: true, disabled: false }],
		["onDisabled", { on: true, pressed: false, disabled: true }],
	])("draws the model's state %s as Scriptoscope does", async (state, options) => {
		for (const [part, small] of [
			["bevel-button.small", true],
			["bevel-button.normal", false],
		] as const) {
			const composed = await composeBevelButton(source.owned, {
				minWidth: 83,
				height: 33,
				small,
				...options,
			});
			if (!composed) throw new Error("no composition");
			const model = converted.models.find((each) => each.part === part);
			expect(model?.draw(state, 83, 33), part).toEqual(fromPixels(composed));
		}
	});

	it("takes each size from Scriptoscope's set of that size", async () => {
		// The fixture's two sets have the same pixels: only the calls differ.
		const smallIds = [-10175, -10174, -10176, -10172, -10171, -10173];
		const normalIds = [-10166, -10165, -10167, -10163, -10162, -10164];
		const compose = vi.mocked(composeBevelButton);
		for (const [others, small] of [
			[normalIds, true],
			[smallIds, false],
		] as const) {
			compose.mockClear();
			await convert(withoutElements(source, [...others]));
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

	it("reports a borrowed form of a part it cannot check", async () => {
		const bare = await convert(withoutElements(source, [-10156]));
		expect(reportOf(bare, "bevel-button.large")).toEqual({
			part: "bevel-button.large",
			status: "approximate",
			reason: "no offPressed art; the off art is used",
		});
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
			fork = withSwappedIds(fork, from, to);
		const withMixed = await readScheme(fork);
		try {
			const load = vi.mocked(loadOwnedKaleidoscopeScheme);
			load.mockClear();
			const mixed = await convert(withMixed);
			// A theme of its own for each size, which is let go of.
			expect(load).toHaveBeenCalledTimes(2);
			for (const { value } of load.mock.settledResults)
				expect((value as SchemeSource["owned"]).dispose).toHaveBeenCalledOnce();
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
				withSwappedIds(source.fork, -10156, -10172),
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
			expect(small?.draw("mixed", 70, 40)).toEqual(fromPixels(composed));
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

	it("draws a mixed large button with the large mixed art", async () => {
		// The fixture has none: the art of its small buttons is given these ids.
		let fork = source.fork;
		for (const [from, to] of [
			[-10174, -10151],
			[-10173, -10150],
			[-10176, -10152],
		] as const)
			fork = withSwappedIds(fork, from, to);
		// The same art as that of a large button that is on, by the same record.
		const [withMixed, withOn] = await Promise.all([
			readScheme(fork),
			readScheme(withSwappedIds(source.fork, -10174, -10154)),
		]);
		try {
			const [mixed, on] = [await convert(withMixed), await convert(withOn)];
			const own = declarationsOf(mixed.rules.scheme, `${LARGE}.mixed`);
			expect(own).toEqual(
				declarationsOf(on.rules.scheme, `${LARGE}.checked, ${LARGE}.mixed`),
			);
			expect(own).not.toEqual(
				declarationsOf(mixed.rules.scheme, `${LARGE}.checked`),
			);
			const modelIn = ({ models }: Converted) =>
				models.find(({ part }) => part === "bevel-button.large");
			expect(modelIn(mixed)?.draw("mixed", 70, 40)).toEqual(
				modelIn(on)?.draw("on", 70, 40),
			);
			expect(reportOf(mixed, "bevel-button.large")).toEqual({
				part: "bevel-button.large",
				status: "unchecked",
				reason: UNCHECKED_REASON,
			});
			expect(mixed.reports.filter(({ status }) => status === "unused")).toEqual(
				[
					{ part: "bevel-button.large#mixedPressed", status: "unused" },
					{ part: "bevel-button.large#mixedDisabled", status: "unused" },
				],
			);
		} finally {
			withMixed.dispose();
			withOn.dispose();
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
