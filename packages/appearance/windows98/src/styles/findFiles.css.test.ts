// Find: All Files' look (finder round 5, components/_FindFiles.scss):
// dialog 1062's places in grid pixels, the animation from the package's
// `findAnimation` art, playing only while a search runs and never under
// reduced motion.
import path from "node:path";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";

const css = compile(path.join(import.meta.dirname, "windows98.scss"), {
	style: "expanded",
	importers: [new NodePackageImporter()],
}).css.replace(/\s+/g, " ");

/** The declarations of the first rule whose selector ends with `selector`. */
const rule = (selector: string): string => {
	const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const match = new RegExp(`${escaped} \\{([^}]*)\\}`).exec(css);
	if (!match) throw new Error(`no rule for ${selector}`);
	return match[1] ?? "";
};

describe("Find: All Files under Windows 98", () => {
	it("places the buttons and the animation at dialog 1062's x 228 (342 px)", () => {
		expect(rule(".classicyFindFilesButtons")).toContain(
			"left: calc(var(--pixel-unit) * 342)",
		);
		expect(rule(".classicyFindFilesButtons")).toContain(
			"top: calc(var(--pixel-unit) * 29)",
		);
		expect(rule(".classicyFindFilesNamed")).toContain(
			"left: calc(var(--pixel-unit) * 93)",
		);
	});

	it("draws the animation from the findAnimation art, 48 x 50, playing only while running", () => {
		const still = rule(".classicyFindFilesAnimation");
		expect(still).toContain("var(--classicy-art-find-animation, none)");
		expect(still).toContain("width: calc(var(--pixel-unit) * 48)");
		expect(still).toContain("height: calc(var(--pixel-unit) * 50)");
		expect(still).not.toContain("animation:");
		expect(rule(".classicyFindFilesAnimationRunning")).toContain(
			"animation: classicyFindFilesFrames 3286ms steps(23) infinite",
		);
		expect(css).toMatch(
			/@keyframes classicyFindFilesFrames \{ to \{ background-position: calc\(var\(--pixel-unit\) \* -1104\) 0; \} \}/,
		);
		expect(css).toMatch(
			/@media \(prefers-reduced-motion: reduce\) \{[^}]*\.classicyFindFilesAnimationRunning \{ animation: none; \}/,
		);
	});
});
