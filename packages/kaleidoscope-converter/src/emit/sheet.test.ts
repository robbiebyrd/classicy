import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import {
	createImage,
	dataUri,
	equalImages,
	fromPixels,
	type Image,
} from "../pixels.ts";
import {
	ArtStore,
	assembleSheet,
	mergeRules,
	type Rules,
	scopeOf,
} from "./sheet.ts";

const INHERITED = `@layer classicy.package {
  @layer inherited {
    .classicyDesktop[data-classicy-appearance=kaleidoscope-placeholder] .classicyButton, .classicyDesktop[data-classicy-appearance=kaleidoscope-placeholder] .classicyMenu { color: black; }
  }
}`;

const NO_RULES: Rules = { reset: "", scheme: "" };

/** A 2 by 1 image of one opaque gray. */
const gray = (level: number): Image => {
	const image = createImage(2, 1);
	image.data.fill(level);
	for (const alpha of [3, 7]) image.data[alpha] = 255;
	return image;
};

describe("scopeOf", () => {
	it("is the desktop under the package's id", () => {
		expect(scopeOf("1138")).toBe(
			'.classicyDesktop[data-classicy-appearance="1138"]',
		);
	});
});

describe("mergeRules", () => {
	it("joins each sub-layer's texts in order", () => {
		expect(
			mergeRules([
				{ reset: "a {}", scheme: "b {}" },
				{ reset: "", scheme: "c {}" },
				{ reset: "d {}", scheme: "" },
			]),
		).toEqual({ reset: "a {}\nd {}", scheme: "b {}\nc {}" });
		expect(mergeRules([])).toEqual(NO_RULES);
	});
});

describe("assembleSheet", () => {
	it("puts the three sub-layers in one classicy.package block, in order", () => {
		const scope = scopeOf("test");
		const sheet = assembleSheet(INHERITED, "test", {
			reset: `${scope} .classicyButton { border: 0; }`,
			scheme: `${scope} .classicyButton { color: red; }`,
		});
		expect(sheet).toBe(`@layer classicy.package {
  @layer inherited {
    .classicyDesktop[data-classicy-appearance="test"] .classicyButton, .classicyDesktop[data-classicy-appearance="test"] .classicyMenu { color: black; }
  }
  @layer reset {
.classicyDesktop[data-classicy-appearance="test"] .classicyButton { border: 0; }
  }
  @layer scheme {
.classicyDesktop[data-classicy-appearance="test"] .classicyButton { color: red; }
  }
}
`);
	});

	it("writes an empty sub-layer too", () => {
		const sheet = assembleSheet(INHERITED, "test", NO_RULES);
		expect(sheet.match(/@layer [^ ]+ \{/g)).toEqual([
			"@layer classicy.package {",
			"@layer inherited {",
			"@layer reset {",
			"@layer scheme {",
		]);
	});

	it("quotes the id in the scope", () => {
		const sheet = assembleSheet(INHERITED, "1138", NO_RULES);
		expect(sheet).toContain('[data-classicy-appearance="1138"]');
		expect(sheet).toContain(`${scopeOf("1138")} .classicyButton`);
		expect(sheet).not.toContain("kaleidoscope-placeholder");
	});

	it("refuses what a package sheet may not hold", () => {
		const withScheme = (scheme: string) => () =>
			assembleSheet(INHERITED, "test", { reset: "", scheme });
		const withReset = (reset: string) => () =>
			assembleSheet(INHERITED, "test", { reset, scheme: "" });
		expect(withScheme("a { color: red !important; }")).toThrow("!important");
		expect(withReset("a { color: red ! IMPORTANT; }")).toThrow("!important");
		expect(withScheme('a { content: "\u00e9"; }')).toThrow("U+00E9");
		expect(() =>
			assembleSheet(
				INHERITED.replaceAll("kaleidoscope-placeholder", "platinum"),
				"test",
				NO_RULES,
			),
		).toThrow("kaleidoscope-placeholder");
		expect(() => assembleSheet(`a {}\n${INHERITED}`, "test", NO_RULES)).toThrow(
			"@layer classicy.package {",
		);
	});
});

describe("ArtStore", () => {
	it("gives a picture's data URI and keeps its file", () => {
		const art = new ArtStore();
		const image = gray(10);
		const url = art.add("push-button", image);
		expect(url.startsWith('url("data:image/png;base64,')).toBe(true);
		expect(url).toBe(`url("${dataUri(image)}")`);
		expect([...art.files().keys()]).toEqual(["art/push-button.png"]);
		const file = art.files().get("art/push-button.png") as Uint8Array;
		const decoded = fromPixels(PNG.sync.read(Buffer.from(file)));
		expect(equalImages(decoded, image)).toBe(true);
	});

	it("numbers another picture under a name that is taken", () => {
		const art = new ArtStore();
		const urls = [10, 20, 30].map((level) =>
			art.add("push-button", gray(level)),
		);
		expect(new Set(urls).size).toBe(3);
		expect([...art.files().keys()]).toEqual([
			"art/push-button.png",
			"art/push-button-2.png",
			"art/push-button-3.png",
		]);
		const second = art.files().get("art/push-button-2.png") as Uint8Array;
		const decoded = fromPixels(PNG.sync.read(Buffer.from(second)));
		expect(equalImages(decoded, gray(20))).toBe(true);
	});

	it("stores the same name and pixels once", () => {
		const art = new ArtStore();
		const urls = [10, 20, 10, 20].map((level) =>
			art.add("push-button", gray(level)),
		);
		expect(urls[2]).toBe(urls[0]);
		expect(urls[3]).toBe(urls[1]);
		expect(art.files().size).toBe(2);
	});

	it("refuses a picture without pixels", () => {
		expect(() => new ArtStore().add("edge", createImage(0, 4))).toThrow(
			"edge is 0 by 4 pixels",
		);
		expect(() => new ArtStore().add("edge", createImage(4, 0))).toThrow(
			"edge is 4 by 0 pixels",
		);
	});
});
