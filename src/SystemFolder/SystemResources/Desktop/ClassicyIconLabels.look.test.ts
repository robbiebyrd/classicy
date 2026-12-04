import { describe, expect, it } from "vitest";
import { compileScss, scssRule } from "@/__tests__/compiledCss";

/**
 * Icon labels as Mac OS 8.5 draws them (finder round 4, the 8.5 audit's
 * F9): an unselected label is white at 175/255 (68.6%) over whatever lies
 * under it, so the desktop's pattern shows through (#DFDFEF on the #9999CC
 * desktop; Mac OS 8.1's was opaque white), and a selected label is solid
 * black with white text, selected and open alike. The window's icons
 * (ClassicyIcon) draw the same label.
 */
const sheets = [
	[
		"src/SystemFolder/SystemResources/Desktop/ClassicyDesktopIcon.scss",
		".classicyDesktopIcon",
	],
	["src/SystemFolder/SystemResources/Icon/ClassicyIcon.scss", ".classicyIcon"],
] as const;

describe.each(sheets)("%s's label", (file, root) => {
	const css = compileScss(file);
	it("is white at 68.6% over the desktop", () => {
		const label = scssRule(css, `${root} p`);
		expect(label.background.replace(/\s+/g, " ")).toBe(
			"color-mix(in srgb, var(--color-white) 68.6%, transparent)",
		);
		expect(label.color).toBe("var(--color-black)");
	});

	it("is solid black with white text while selected, and selected and open", () => {
		for (const selector of [
			`:where(${root}).selected p`,
			`${root}.selected.open p`,
		]) {
			expect(scssRule(css, selector)).toMatchObject({
				color: "var(--color-white)",
				background: "var(--color-black)",
			});
		}
	});
});
