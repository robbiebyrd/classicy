import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BORROWED_REASON, KEEP_BOX } from "../emit/controlCss.ts";
import { ArtStore, scopeOf } from "../emit/sheet.ts";
import type { Converted } from "../parts.ts";
import { createImage, crop, dataUri, type Image, paste } from "../pixels.ts";
import { readScheme, type SchemeSource } from "../read.ts";
import { withoutElements } from "../testing/sources.ts";
import { PARTS } from "./index.ts";
import { convertSmallControls, SMALL_CONTROL_ROWS } from "./smallControls.ts";

const scope = scopeOf("kaleidoscope-test");
const KEPT = [...KEEP_BOX, "box-sizing: border-box", "flex-shrink: 0"];
const TURN = "--kaleidoscope-test-triangle-turn";
const UP_PRESSED =
	":has(.classicyLittleArrowsButton:first-child:active:not(:disabled))";
const DOWN_PRESSED =
	":has(.classicyLittleArrowsButtonDown:active:not(:disabled))";
const X_BOX = `${scope} input.classicyCheckbox.classicyCheckboxX:is(:checked, .checked):not(.mixed)`;

let source: SchemeSource;
let reference: Converted;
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
	reference = await convert(source);
});
afterAll(() => source.dispose());

const convert = async (from: SchemeSource) =>
	convertSmallControls(from, scope, new ArtStore());

/** The source with a copy of other elements' art under new ids. */
const withCopies = (copies: Record<number, number>): SchemeSource => ({
	...source,
	element: (id) => source.element(copies[id] ?? id),
});

/** The source with one element's art drawn by `change`. */
const withArt = (
	id: number,
	change: (image: Image) => Image,
): SchemeSource => ({
	...source,
	element: (each) => {
		const found = source.element(each);
		return found && each === id
			? { ...found, image: change(found.image) }
			: found;
	},
});

function artOf(id: number): Image {
	const found = source.element(id);
	if (!found) throw new Error(`the fixture has no element ${id}`);
	return found.image;
}

const urlOf = (image: Image) => `url("${dataUri(image)}")`;
const drawn = (image: Image) => [
	`background: ${urlOf(image)} no-repeat`,
	"background-origin: border-box",
];
const pictureOf = (id: number) => drawn(artOf(id));

/** The first rows of one element's art, and the rest of another's. */
function rowsOf(above: number, rows: number, below: number): Image {
	const first = artOf(above);
	const { width: w, height } = first;
	const image = createImage(w, height);
	const rest = { x: 0, y: rows, w, h: height - rows };
	paste(image, crop(first, { x: 0, y: 0, w, h: rows }), 0, 0);
	paste(image, crop(artOf(below), rest), 0, rows);
	return image;
}

/** The declarations of the one rule with this selector; `null` without one. */
function ruleOf(css: string, selector: string): string[] | null {
	const written = css
		.split("\n")
		.filter((line) => line.startsWith(`${selector} { `));
	if (written.length > 1) throw new Error(`two rules for ${selector}`);
	return written[0]?.slice(selector.length + 3, -2).split("; ") ?? null;
}
const inScheme = (selector: string, { rules } = reference) =>
	ruleOf(rules.scheme, selector);
const inReset = (selector: string, { rules } = reference) =>
	ruleOf(rules.reset, selector);

const partOf = ({ reports }: Converted, part: string) =>
	reports.find((each) => each.part === part);

describe("convertSmallControls", () => {
	it("reports every row, in the order of the part table", () => {
		expect(SMALL_CONTROL_ROWS.map(({ part }) => part)).toEqual([
			"checkbox",
			"checkbox.alternate",
			"radio",
			"little-arrows",
			"disclosure",
		]);
		expect(reference.reports).toEqual([
			{ part: "checkbox", status: "exact" },
			{
				part: "checkbox.alternate",
				status: "not-converted",
				reason: "the scheme has no art for it",
			},
			{ part: "radio", status: "exact" },
			{ part: "little-arrows", status: "exact" },
			{ part: "disclosure", status: "exact" },
		]);
		expect(PARTS).toContainEqual({
			rows: SMALL_CONTROL_ROWS,
			convert: convertSmallControls,
		});
	});

	it("draws the check box from nine sprites", () => {
		const box = `${scope} input.classicyCheckbox`;
		expect(inScheme(box)).toEqual([
			...pictureOf(-9503),
			"width: 13px",
			"height: 13px",
			"image-rendering: pixelated",
		]);
		const on = ":is(:checked, .checked)";
		const pressed = ":active:not(:disabled)";
		const disabled = ":is(:disabled, .disabled)";
		for (const [state, id] of [
			[pressed, -9502],
			[disabled, -9504],
			[on, -9500],
			[on + pressed, -9499],
			[on + disabled, -9501],
			[".mixed", -9497],
			[`.mixed${pressed}`, -9496],
			[`.mixed${disabled}`, -9498],
		] as const)
			expect(inScheme(box + state), state).toEqual(pictureOf(id));
		expect(inReset(box)).toEqual(KEPT);
		expect(inReset(`${scope} .classicyCheckbox::after`)).toEqual([
			"content: none",
		]);
	});

	it("shows a check box that is both checked and mixed as mixed", () => {
		// The two weigh the same, so the later rule wins.
		const { scheme } = reference.rules;
		const box = `${scope} input.classicyCheckbox`;
		for (const state of [
			"",
			":active:not(:disabled)",
			":is(:disabled, .disabled)",
		]) {
			const on = scheme.indexOf(`${box}:is(:checked, .checked)${state} {`);
			expect(on, state).toBeGreaterThan(-1);
			expect(scheme.indexOf(`${box}.mixed${state} {`), state).toBeGreaterThan(
				on,
			);
		}
	});

	it("draws the radio button on its wrapper", () => {
		const wrapper = `${scope} .classicyRadioInputWrapper`;
		expect(inScheme(wrapper)).toEqual([
			...pictureOf(-9491),
			"width: 13px",
			"height: 13px",
			"image-rendering: pixelated",
		]);
		const mixed = ":has(.classicyRadioInput.mixed)";
		const pressed = ":active:not(.disabled)";
		for (const [state, id] of [
			[pressed, -9490],
			[".disabled", -9492],
			[".checked", -9488],
			[`.checked${pressed}`, -9487],
			[".checked.disabled", -9489],
			[mixed, -9485],
			[mixed + pressed, -9484],
			[`${mixed}.disabled`, -9486],
		] as const)
			expect(inScheme(wrapper + state), state).toEqual(pictureOf(id));
		expect(inReset(wrapper)).toEqual(KEPT);
		expect(inReset(`${scope} input.classicyRadioInput`)).toEqual([
			"border-color: transparent",
			"background: none",
		]);
		// The outline goes after a click, and stays for the keyboard's focus.
		const outlines = reference.rules.reset
			.split("\n")
			.filter((line) => line.includes("outline"));
		expect(outlines).toEqual([
			`${scope} input.classicyRadioInput:focus:not(:focus-visible) { outline: none }`,
		]);
	});

	it("draws the little arrows as one picture", () => {
		const pair = `${scope} .classicyLittleArrows`;
		expect(inScheme(pair)).toEqual([
			...pictureOf(-10047),
			"width: 13px",
			"height: 23px",
			"image-rendering: pixelated",
		]);
		expect(inScheme(`${pair}.disabled`)).toEqual(pictureOf(-10048));
		// A pressed picture holds one arrow, and is clear where the other is.
		const model = reference.models.find(({ part }) => part === "little-arrows");
		for (const [state, name, picture] of [
			[UP_PRESSED, "pressedUp", rowsOf(-10046, 12, -10047)],
			[DOWN_PRESSED, "pressedDown", rowsOf(-10047, 11, -10045)],
		] as const) {
			expect(inScheme(pair + state), name).toEqual(drawn(picture));
			expect(model?.draw(name, 13, 23), name).toEqual(picture);
		}
		expect(inReset(pair)).toEqual(["border: 0", "box-shadow: none"]);
		expect(inReset(`${pair} .classicyLittleArrowsButton`)).toEqual([
			"min-height: 0",
			"border: 0",
			"background: none",
			"box-shadow: none",
		]);
		expect(inReset(`${pair} .classicyLittleArrowsButton img`)).toEqual([
			"visibility: hidden",
		]);
		expect(
			inScheme(`${scope} .classicyLittleArrowsGroup > .classicyLittleArrows`),
		).toEqual(["align-self: center"]);
	});

	describe("the disclosure triangle", () => {
		const closed = "svg.classicyTriangle.classicyTriangleRightClosed";
		const open = "svg.classicyTriangle.classicyTriangleRightOpen";
		const both = (before: string, after = "") =>
			`${scope} ${before}${closed}${after}, ${scope} ${before}${open}${after}`;
		const PLACE = [
			"width: 12px",
			"height: 12px",
			"margin: 3px 3px 3px calc(3px - var(--disclosure-triangle-offset))",
			"transform: none",
			"image-rendering: pixelated",
		];
		const FRAMES = [-10109, -10108, -10107, -10101, -10100, -10099];

		it("draws the disclosure triangle closed and open", () => {
			for (const pressable of [
				".classicyDisclosureHeader:active",
				".classicyFileBrowserViewTableDisclosureTriangle:active",
			])
				for (const [triangle, id] of [
					[closed, -10110],
					[open, -10102],
				] as const)
					expect(inScheme(`${scope} ${pressable} ${triangle}`)).toEqual([
						...pictureOf(id),
						"background-position-x: 0",
					]);
			expect(inScheme(both(""))).toEqual(PLACE);
			expect(inReset(both("", " > *"))).toEqual(["visibility: hidden"]);
		});

		it("keeps the triangle's place", () => {
			expect(inScheme(both(""))).toContain(
				"margin: 3px 3px 3px calc(3px - var(--disclosure-triangle-offset))",
			);
			// The core's triangle is 15 pixels tall there, and the row fits it.
			expect(
				inScheme(both(".classicyFileBrowserViewTableDisclosure ")),
			).toEqual(["margin: 1px 3px 2px 3px"]);
		});

		it("turns the triangle through the scheme's frames", () => {
			const { scheme } = reference.rules;
			expect(scheme.match(/@property[^\n]*/g)).toEqual([
				`@property ${TURN} { syntax: "<integer>"; inherits: false; initial-value: 0 }`,
			]);
			const sheetOf = (ids: number[]) => {
				const sheet = createImage(60, 12);
				for (const [i, id] of ids.entries()) paste(sheet, artOf(id), i * 12, 0);
				return sheet;
			};
			for (const [triangle, turn, ids] of [
				[closed, 0, [-10111, -10099, -10100, -10101, -10103]],
				[open, 4, [-10111, -10109, -10108, -10107, -10103]],
			] as const)
				expect(inScheme(`${scope} ${triangle}`)).toEqual([
					`background: ${urlOf(sheetOf([...ids]))} no-repeat`,
					"background-origin: border-box",
					`${TURN}: ${turn}`,
					`transition: ${TURN} 150ms steps(5, jump-none)`,
					`background-position-x: calc(var(${TURN}) * -12px)`,
				]);
		});

		it("draws a triangle without frames as two pictures", async () => {
			const still = async (ids: number[]) => {
				const converted = await convert(withoutElements(source, ids));
				expect(converted.rules.scheme).not.toContain("@property");
				expect(converted.rules.scheme).not.toContain(TURN);
				for (const [triangle, id] of [
					[closed, -10111],
					[open, -10103],
				] as const)
					expect(inScheme(`${scope} ${triangle}`, converted)).toEqual([
						...pictureOf(id),
						"transition: none",
					]);
				return partOf(converted, "disclosure");
			};
			expect(await still(FRAMES)).toEqual({
				part: "disclosure",
				status: "exact",
			});
			expect(await still([-10108])).toEqual({
				part: "disclosure",
				status: "approximate",
				reason: "5 of the 6 turning frames; the triangle does not turn",
			});
		});

		it("draws the inactive triangles in an inactive window", () => {
			for (const [triangle, id] of [
				[closed, -10112],
				[open, -10104],
			] as const)
				expect(
					inScheme(`${scope} .classicyWindowContentsDimmed ${triangle}`),
				).toEqual([
					...pictureOf(id),
					"background-position-x: 0",
					"transition: none",
				]);
			// After every other rule of the triangle.
			const { scheme } = reference.rules;
			expect(scheme.indexOf(".classicyWindowContentsDimmed")).toBeGreaterThan(
				scheme.lastIndexOf(":active"),
			);
		});

		it("gives the turning frames and the still triangles one box", async () => {
			const converted = await convert(
				withArt(-10108, (image) => {
					const large = createImage(14, 16);
					paste(large, image, 0, 0);
					return large;
				}),
			);
			expect(inScheme(both(""), converted)).toEqual([
				"width: 14px",
				"height: 16px",
				"margin: 1px 2px 1px calc(2px - var(--disclosure-triangle-offset))",
				"transform: none",
				"image-rendering: pixelated",
			]);
			for (const triangle of [closed, open])
				expect(inScheme(`${scope} ${triangle}`, converted)).toContain(
					`background-position-x: calc(var(${TURN}) * -14px)`,
				);
		});

		describe("that points left", () => {
			const leftClosed = "svg.classicyTriangle.classicyTriangleLeftClosed";
			const leftOpen = "svg.classicyTriangle.classicyTriangleLeftOpen";
			// The fixture has none: these are its little boxes' art, 13 pixels wide.
			const LEFT = {
				[-10095]: -9503,
				[-10094]: -9502,
				[-10096]: -9504,
				[-10087]: -9500,
				[-10086]: -9499,
				[-10088]: -9501,
			};

			it("keeps Platinum's look without art for it", () => {
				const { reset, scheme } = reference.rules;
				expect(reset + scheme).not.toContain("classicyTriangleLeft");
			});

			it("is drawn with the scheme's art", async () => {
				const converted = await convert(withCopies(LEFT));
				expect(partOf(converted, "disclosure")).toEqual({
					part: "disclosure",
					status: "exact",
				});
				for (const [triangle, rest, pressed, inactive] of [
					[leftClosed, -9503, -9502, -9504],
					[leftOpen, -9500, -9499, -9501],
				] as const) {
					expect(inScheme(`${scope} ${triangle}`, converted)).toEqual([
						...pictureOf(rest),
						"transition: none",
					]);
					expect(
						inScheme(
							`${scope} .classicyDisclosureHeader:active ${triangle}`,
							converted,
						)?.slice(0, 2),
					).toEqual(pictureOf(pressed));
					expect(
						inScheme(
							`${scope} .classicyWindowContentsDimmed ${triangle}`,
							converted,
						)?.slice(0, 2),
					).toEqual(pictureOf(inactive));
				}
				// Its box is its own art's, and the other triangle keeps its rules.
				const pair = `${scope} ${leftClosed}, ${scope} ${leftOpen}`;
				expect(inScheme(pair, converted)).toContain("width: 13px");
				expect(converted.rules.scheme).toContain(
					reference.rules.scheme
						.split("\n")
						.filter((line) => line.includes("classicyTriangleRight"))
						.join("\n"),
				);
				expect(
					inReset(
						`${scope} ${leftClosed} > *, ${scope} ${leftOpen} > *`,
						converted,
					),
				).toEqual(["visibility: hidden"]);
				const model = converted.models.find(
					({ part }) => part === "disclosure",
				);
				expect(model?.draw("leftOpenPressed", 13, 13)).toEqual(artOf(-9499));
			});

			it("takes the nearest art for a form that is missing", async () => {
				const converted = await convert(
					withCopies({ [-10095]: -10111, [-10096]: -10112 }),
				);
				expect(partOf(converted, "disclosure")).toEqual({
					part: "disclosure",
					status: "approximate",
					reason: BORROWED_REASON("leftClosedPressed", "leftClosed"),
				});
				expect(
					inScheme(`${scope} ${leftOpen}`, converted)?.slice(0, 2),
				).toEqual(pictureOf(-10103));
			});
		});

		it("needs the closed and the open art", async () => {
			const converted = await convert(withoutElements(source, [-10103]));
			expect(partOf(converted, "disclosure")).toEqual({
				part: "disclosure",
				status: "not-converted",
				reason: "the scheme has no art for it",
			});
			expect(converted.rules.scheme).not.toContain("classicyTriangle");
			expect(converted.rules.reset).not.toContain("classicyTriangle");
		});
	});

	it("leaves the X check box to the plain art when the scheme has no alternate forms", async () => {
		expect(reference.rules.scheme + reference.rules.reset).not.toContain(
			"classicyCheckboxX",
		);
		// The art of the mixed check box, which no other X rule holds.
		const converted = await convert(
			withCopies({ [-9494]: -9497, [-9493]: -9496, [-9495]: -9498 }),
		);
		expect(partOf(converted, "checkbox.alternate")).toEqual({
			part: "checkbox.alternate",
			status: "exact",
		});
		expect(inScheme(X_BOX, converted)).toEqual([
			...pictureOf(-9497),
			"width: 13px",
			"height: 13px",
			"image-rendering: pixelated",
		]);
		expect(inScheme(`${X_BOX}:active:not(:disabled)`, converted)).toEqual(
			pictureOf(-9496),
		);
		expect(inScheme(`${X_BOX}:is(:disabled, .disabled)`, converted)).toEqual(
			pictureOf(-9498),
		);
	});

	it("keeps the X check box's own box without a plain check box", async () => {
		const converted = await convert(
			withoutElements(withCopies({ [-9494]: -9497 }), [-9503]),
		);
		expect(partOf(converted, "checkbox")?.status).toBe("not-converted");
		expect(inReset(X_BOX, converted)).toEqual(KEPT);
		expect(inReset(`${X_BOX}::after`, converted)).toEqual(["content: none"]);
	});

	describe("a form that the scheme lacks", () => {
		const pair = `${scope} .classicyLittleArrows`;
		const triangle = "svg.classicyTriangle.classicyTriangleRight";
		const header = `${scope} .classicyDisclosureHeader:active ${triangle}`;
		const dimmed = `${scope} .classicyWindowContentsDimmed ${triangle}`;
		it.each([
			[
				"little-arrows",
				"disabled",
				-10048,
				"normal",
				-10047,
				`${pair}.disabled`,
			],
			[
				"little-arrows",
				"pressedUp",
				-10046,
				"normal",
				-10047,
				pair + UP_PRESSED,
			],
			[
				"little-arrows",
				"pressedDown",
				-10045,
				"normal",
				-10047,
				pair + DOWN_PRESSED,
			],
			[
				"disclosure",
				"closedPressed",
				-10110,
				"closed",
				-10111,
				`${header}Closed`,
			],
			["disclosure", "openPressed", -10102, "open", -10103, `${header}Open`],
			[
				"disclosure",
				"closedInactive",
				-10112,
				"closed",
				-10111,
				`${dimmed}Closed`,
			],
			["disclosure", "openInactive", -10104, "open", -10103, `${dimmed}Open`],
			[
				"checkbox.alternate",
				"onPressed",
				-9493,
				"on",
				-9494,
				`${X_BOX}:active:not(:disabled)`,
			],
			[
				"checkbox.alternate",
				"onDisabled",
				-9495,
				"on",
				-9494,
				`${X_BOX}:is(:disabled, .disabled)`,
			],
		] as const)("%s: %s takes the nearest", async (part, form, id, near, nearId, selector) => {
			// The fixture has no X check box, so it is given a mixed one's art.
			const mixed = { [-9494]: -9497, [-9493]: -9496, [-9495]: -9498 };
			const converted = await convert(withoutElements(withCopies(mixed), [id]));
			expect(partOf(converted, part)).toEqual({
				part,
				status: "approximate",
				reason: BORROWED_REASON(form, near),
			});
			expect(inScheme(selector, converted)?.slice(0, 2)).toEqual(
				pictureOf(nearId === -9494 ? mixed[nearId] : nearId),
			);
		});
	});

	it("borrows the off art for a scheme with no mixed check box", async () => {
		const converted = await convert(
			withoutElements(source, [-9497, -9496, -9498]),
		);
		expect(partOf(converted, "checkbox")).toEqual({
			part: "checkbox",
			status: "approximate",
			reason: BORROWED_REASON("mixed", "off"),
		});
		const mixed = `${scope} input.classicyCheckbox.mixed`;
		expect(inScheme(mixed, converted)).toEqual(pictureOf(-9503));
		// The off art of the same state, before the off art at rest.
		expect(inScheme(`${mixed}:active:not(:disabled)`, converted)).toEqual(
			pictureOf(-9502),
		);
		expect(inScheme(`${mixed}:is(:disabled, .disabled)`, converted)).toEqual(
			pictureOf(-9504),
		);
	});

	it("keeps a disabled control's art under a press", () => {
		const rulesOf = (name: string) =>
			reference.rules.scheme
				.split("\n")
				.filter((line) => line.includes(name) && line.includes(":active"));
		const boxes = rulesOf("input.classicyCheckbox");
		expect(boxes).toHaveLength(3);
		for (const each of boxes) expect(each).toContain(":not(:disabled)");
		const radios = rulesOf(".classicyRadioInputWrapper");
		expect(radios).toHaveLength(3);
		for (const each of radios) expect(each).toContain(":not(.disabled)");
	});

	it("gives a part's forms one box, the largest's", async () => {
		const converted = await convert(
			withArt(-9500, (image) => {
				const wide = createImage(16, 13);
				paste(wide, image, 0, 0);
				wide.data.set([255, 0, 0, 255], 15 * 4);
				return wide;
			}),
		);
		expect(inScheme(`${scope} input.classicyCheckbox`, converted)).toContain(
			"width: 16px",
		);
		const model = converted.models.find(({ part }) => part === "checkbox");
		expect(model?.draw("off", 16, 13)?.width).toBe(16);
	});

	it("does not let one part's art stop the others", async () => {
		const converted = await convert(
			withArt(-9484, () => createImage(2_000_000, 1)),
		);
		// 2,000,000 by 13 pixels is over the cap of an image.
		expect(partOf(converted, "radio")?.status).toBe("not-converted");
		expect(partOf(converted, "checkbox")?.status).toBe("exact");
		expect(partOf(converted, "disclosure")?.status).toBe("exact");
	});

	it("gives a model that draws each state's sprite", () => {
		const statesOf = Object.fromEntries(
			reference.models.map(({ part, states }) => [part, states]),
		);
		const nine = ["off", "on", "mixed"].flatMap((each) => [
			each,
			`${each}Pressed`,
			`${each}Disabled`,
		]);
		expect(statesOf).toEqual({
			checkbox: nine,
			radio: nine,
			"little-arrows": ["normal", "disabled", "pressedUp", "pressedDown"],
			disclosure: [
				"closed",
				"closedPressed",
				"open",
				"openPressed",
				"closedInactive",
				"openInactive",
			],
		});
		const [checkbox] = reference.models;
		expect(checkbox.draw("onPressed", 13, 13)).toEqual(artOf(-9499));
		expect(checkbox.draw("ghost", 13, 13)).toBeNull();
	});
});
