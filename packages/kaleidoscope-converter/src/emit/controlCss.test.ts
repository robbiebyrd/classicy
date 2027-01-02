import type { ChromeElement } from "@khawkins98/scriptoscope";
import { describe, expect, it } from "vitest";
import type { NineSlice } from "../models/slice.ts";
import type { Form } from "../parts.ts";
import { createImage, crop, dataUri, type Rect } from "../pixels.ts";
import {
	BORROWED_REASON,
	KEEP_BOX,
	pickForm,
	rule,
	sliceDeclarations,
	spriteDeclarations,
	textColor,
} from "./controlCss.ts";
import { ArtStore, scopeOf } from "./sheet.ts";

const scope = scopeOf("kaleidoscope-test");

/** A picture of 20 by 10 pixels, no two alike. */
const image = createImage(20, 10);
for (let i = 0; i < 200; i++) image.data.set([i, 0, 0, 255], i * 4);
const urlOf = (rect: Rect) => `url("${dataUri(crop(image, rect))}")`;

const slice: NineSlice = {
	image,
	insets: { top: 2, right: 5, bottom: 3, left: 4 },
	edges: { top: "tile", right: "tile-end", bottom: "stretch", left: "tile" },
	center: "stretch",
};
const BOXES = [
	"background-origin: border-box",
	"background-clip: border-box",
	"image-rendering: pixelated",
];

describe("rule", () => {
	it("writes one rule under the scope", () => {
		expect(rule(scope, ".a", ["b: c", "d: e"])).toBe(
			`${scope} .a { b: c; d: e }\n`,
		);
	});

	it("puts every selector of a list under the scope", () => {
		expect(rule(scope, ".a:not(.b, .c), .d", ["e: f"])).toBe(
			`${scope} .a:not(.b, .c), ${scope} .d { e: f }\n`,
		);
	});

	it("refuses a list that a browser without :has() would drop", () => {
		expect(() => rule(scope, ".a, .b:has(.c)", ["d: e"])).toThrow(
			"a selector with :has() needs a rule of its own: .a, .b:has(.c)",
		);
		expect(rule(scope, ".b:has(.c)", ["d: e"])).toBe(
			`${scope} .b:has(.c) { d: e }\n`,
		);
		// One selector, with a list of its own.
		expect(rule(scope, ".b:has(.c, .d)", ["d: e"])).toBe(
			`${scope} .b:has(.c, .d) { d: e }\n`,
		);
	});
});

describe("sliceDeclarations", () => {
	it("writes one background of nine layers, corners first", () => {
		const layers = [
			`${urlOf({ x: 0, y: 0, w: 4, h: 2 })} 0 0 no-repeat`,
			`${urlOf({ x: 15, y: 0, w: 5, h: 2 })} 100% 0 no-repeat`,
			`${urlOf({ x: 0, y: 7, w: 4, h: 3 })} 0 100% no-repeat`,
			`${urlOf({ x: 15, y: 7, w: 5, h: 3 })} 100% 100% no-repeat`,
			`${urlOf({ x: 4, y: 0, w: 11, h: 2 })} 4px 0 repeat-x`,
			`${urlOf({ x: 15, y: 2, w: 5, h: 5 })} 100% calc(100% - 3px) repeat-y`,
			`${urlOf({ x: 4, y: 7, w: 11, h: 3 })} 4px 100% / calc(100% - 9px) 3px no-repeat`,
			`${urlOf({ x: 0, y: 2, w: 4, h: 5 })} 0 2px repeat-y`,
			`${urlOf({ x: 4, y: 2, w: 11, h: 5 })} 4px 2px / calc(100% - 9px) calc(100% - 5px) no-repeat`,
		];
		const art = new ArtStore();
		expect(sliceDeclarations(slice, art, "button")).toEqual([
			`background: ${layers.join(", ")}`,
			...BOXES,
		]);
		expect([...art.files().keys()]).toEqual([
			"art/button-top-left.png",
			"art/button-top-right.png",
			"art/button-bottom-left.png",
			"art/button-bottom-right.png",
			"art/button-top.png",
			"art/button-right.png",
			"art/button-bottom.png",
			"art/button-left.png",
			"art/button-center.png",
		]);
	});

	it("leaves out what a slice does not have", () => {
		const insets = { top: 0, right: 0, bottom: 0, left: 0 };
		const whole = urlOf({ x: 0, y: 0, w: 20, h: 10 });
		const written = (center: NineSlice["center"]) =>
			sliceDeclarations({ ...slice, insets, center }, new ArtStore(), "a");
		expect(written("stretch")).toEqual([
			`background: ${whole} 0 0 / 100% 100% no-repeat`,
			...BOXES,
		]);
		expect(written("tile")[0]).toBe(`background: ${whole} 0 0 repeat`);
		expect(written("tile-end")[0]).toBe(
			`background: ${whole} 100% 100% repeat`,
		);
		expect(written("solid")[0]).toBe(
			`background: ${urlOf({ x: 0, y: 0, w: 1, h: 1 })} 0 0 / 100% 100% no-repeat`,
		);
		expect(written("none")[0]).toBe("background: none");
	});
});

describe("spriteDeclarations", () => {
	it("lays the picture on the border box, at its size", () => {
		const background = `background: ${urlOf({ x: 0, y: 0, w: 20, h: 10 })} no-repeat`;
		const art = new ArtStore();
		expect(spriteDeclarations(image, art, "box")).toEqual([
			background,
			"background-origin: border-box",
			"width: 20px",
			"height: 10px",
		]);
		expect(spriteDeclarations(image, art, "box", { size: false })).toEqual([
			background,
			"background-origin: border-box",
		]);
		expect([...art.files().keys()]).toEqual(["art/box.png"]);
	});
});

const formWith = (colorSamples: unknown): Form => ({
	image,
	element: {
		asset: "a.png",
		width: 20,
		height: 10,
		colorSamples,
	} as ChromeElement,
});

describe("textColor", () => {
	it("gives the color of a form's text sample", () => {
		const text = { rgb16: [6682, 6168, 4883], displayRgb: [26, 24, 19] };
		expect(textColor(formWith({ text }))).toBe("rgb(26 24 19)");
		expect(textColor(formWith({ text: null }))).toBeNull();
		expect(textColor(formWith(null))).toBeNull();
		expect(textColor(null)).toBeNull();
	});
});

describe("KEEP_BOX", () => {
	it("clears what is painted and keeps the border's width", () => {
		expect(KEEP_BOX).toEqual([
			"border-color: transparent",
			"border-radius: 0",
			"box-shadow: none",
			"background-color: transparent",
			"background-image: none",
		]);
	});
});

describe("pickForm", () => {
	it("gives the wanted form, or the nearest as borrowed", () => {
		const normal = formWith(null);
		const pressed = formWith(null);
		const pick = (forms: Record<string, Form | null>) =>
			pickForm(forms, "pressed", "normal");
		const wanted = pick({ normal, pressed });
		expect(wanted.form).toBe(pressed);
		expect(wanted.borrowed).toBe(false);
		const nearest = pick({ normal, pressed: null });
		expect(nearest.form).toBe(normal);
		expect(nearest.borrowed).toBe(true);
		expect(pick({ normal: null })).toEqual({ form: null, borrowed: false });
		expect(BORROWED_REASON("pressed", "normal")).toBe(
			"no pressed art; the normal art is used",
		);
	});
});
