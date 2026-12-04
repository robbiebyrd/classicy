import path from "node:path";
import * as sass from "sass";
import { describe, expect, it } from "vitest";

// Final review, finding 9: an open icon (an open disk, a running app's
// alias) filled its shape with a `backdrop-filter` that inverted the black
// outline box under it. Firefox gives a masked element's backdrop no
// content, so it drew the icon a solid black silhouette where Chromium drew
// the light halftone. The inside is now a plain white fill under the
// package's dither, drawn alike by every engine. (Measured in Chromium and
// Firefox in the track's report; jsdom draws nothing.)

const compile = (file: string) =>
	sass
		.compile(path.resolve(process.cwd(), file), { style: "expanded" })
		.css.replace(/\s+/g, " ");

const SHEETS = [
	[
		"src/SystemFolder/SystemResources/Desktop/ClassicyDesktopIcon.scss",
		"classicyDesktopIcon",
	],
	["src/SystemFolder/SystemResources/Icon/ClassicyIcon.scss", "classicyIcon"],
] as const;

/** Every declaration block whose selector list holds `selector`. */
const blocks = (css: string, selector: string): string[] =>
	[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
		.filter(([, list]) => list.split(",").some((s) => s.trim() === selector))
		.map(([, , body]) => body);

describe.each(SHEETS)("%s: an open icon's inside", (file, root) => {
	const css = compile(file);

	it("uses no backdrop-filter anywhere", () => {
		expect(css).not.toContain("backdrop-filter");
	});

	it("is filled white, open and selected-and-open", () => {
		for (const selector of [
			`:where(.${root}).open .${root}MaskOuter .${root}Mask`,
			`.${root}.selected.open .${root}MaskOuter .${root}Mask`,
		]) {
			const found = blocks(css, selector);
			expect(found, selector).not.toHaveLength(0);
			expect(found.join(";"), selector).toContain(
				"background-color: var(--color-white)",
			);
		}
	});
});
