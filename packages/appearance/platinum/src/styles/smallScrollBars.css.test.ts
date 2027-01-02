import path from "node:path";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import platinum from "../platinum.json";

// Platinum's small scroll bars (`layout.scrollBar.small`): one rule points
// the normal bar's rules at the small bar's three knobs, on the two classes
// the core marks a small window and a small scroll area with.

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const P = ".classicyDesktop[data-classicy-appearance=platinum]";
const WINDOW = `${P} .classicyWindow.classicyWindowSmallScrollBars`;
const AREA = `${P} .classicyScrollArea.classicyScrollAreaSmall`;

/** Every rule of the package's sheet: its selector list, its declarations. */
const rules = [
	...compile(path.join(PLATINUM_SRC, "styles", "platinum.scss"), {
		loadPaths: [CORE_SRC, PLATINUM_SRC],
		importers: [new NodePackageImporter()],
	})
		.css.replace(/\/\*[\s\S]*?\*\//g, "")
		.matchAll(/([^{};]+)\{([^{}]*)\}/g),
].map(([, selectors, body]) => ({
	selectors: selectors.split(",").map((s) => s.trim().replace(/\s+/g, " ")),
	props: Object.fromEntries(
		body
			.split(";")
			.filter((line) => line.includes(":"))
			.map((line) => {
				const colon = line.indexOf(":");
				return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
			}),
	),
}));

/** The declarations of the one rule whose selector list holds `selector`. */
const ruleWith = (selector: string): Record<string, string> => {
	const found = rules.filter((r) => r.selectors.includes(selector));
	expect(found, `rules for ${selector}`).toHaveLength(1);
	return found[0].props;
};

const SMALL_SIZES = {
	"--window-scrollbar-size": "var(--scrollbar-small-size)",
	"--window-scrollbar-arrow-size": "calc(var(--scrollbar-small-size) / 4)",
};

describe("Platinum's small scroll bars", () => {
	it("draws a small window's bars at the small thickness", () => {
		expect(ruleWith(WINDOW)).toMatchObject(SMALL_SIZES);
	});

	it("draws a small scroll area's bars the same", () => {
		expect(ruleWith(AREA)).toBe(ruleWith(WINDOW));
	});

	it("gives the small thumb its own grip", () => {
		expect(ruleWith(WINDOW)).toMatchObject({
			"--scrollbar-thumb-grip-width": "var(--scrollbar-small-thumb-grip-width)",
			"--scrollbar-thumb-grip-height":
				"var(--scrollbar-small-thumb-grip-height)",
		});
	});

	it("declares the three knobs", () => {
		expect(platinum.knobs.scrollbar).toMatchObject({
			smallSize: { default: 11 },
			smallThumbGripWidth: { default: 5 },
			smallThumbGripHeight: { default: 6 },
		});
		expect(platinum.defaults.measurements.scrollbar).toMatchObject({
			smallSize: 11,
			smallThumbGripWidth: 5,
			smallThumbGripHeight: 6,
		});
	});

	it("has no second set of bar rules", () => {
		// Every rule that names either class: the one that sets the four
		// variables, so none draws an arrow, a track or a thumb.
		const named = rules.filter((r) =>
			r.selectors.some((s) =>
				/classicyWindowSmallScrollBars|classicyScrollAreaSmall/.test(s),
			),
		);
		expect(named.map((r) => r.selectors)).toEqual([[WINDOW, AREA]]);
		expect(Object.keys(named[0].props).sort()).toEqual([
			"--scrollbar-thumb-grip-height",
			"--scrollbar-thumb-grip-width",
			"--window-scrollbar-arrow-size",
			"--window-scrollbar-size",
		]);
	});
});
