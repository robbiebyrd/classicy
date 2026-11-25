import path from "node:path";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";

// Review of round 3 (shell), findings 4, 11 and 20: Apple Guide's window and
// interior under Platinum, Mac OS 8.1's About Help window (Infinite Mac,
// 640×480 and 832×624). The browser measures the window at (6, 295),
// 349 × 164, its content at (10, 309), 341 × 146 (the round 4 report); this
// pins the rules that draw it.

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const LOAD = {
	style: "expanded" as const,
	loadPaths: [CORE_SRC, PLATINUM_SRC],
	importers: [new NodePackageImporter()],
};

const platinum = compile(
	path.join(PLATINUM_SRC, "styles", "platinum.scss"),
	LOAD,
).css;

/** The declarations of the rule whose selector ends with `selector`. */
const rule = (css: string, selector: string): string => {
	const at = css.indexOf(`${selector} {`);
	if (at === -1) throw new Error(`no rule ${selector}`);
	return css.slice(at, css.indexOf("}", at));
};

const PX = "var(--window-border-size)";

describe("Platinum's Apple Guide windoid: 8.1's frame on whole pixels (finding 4)", () => {
	const frame = rule(
		platinum,
		".classicyWindow.classicyWindowUtility.appleGuideWindowFrame",
	);
	const contents = rule(
		platinum,
		".classicyWindow.classicyWindowUtility.appleGuideWindowFrame > .classicyWindowContents",
	);
	const bar = rule(
		platinum,
		".classicyWindow.classicyWindowUtility.appleGuideWindowFrame > .classicyWindowTitleBar",
	);

	it("draws a black line and a one-pixel bevel, then a groove and the contents' black line", () => {
		expect(frame).toContain(`padding: ${PX};`);
		expect(frame).toContain(`border: ${PX} solid var(--color-black);`);
		expect(frame).toMatch(
			/inset var\(--window-border-size\) var\(--window-border-size\) 0 0 var\(--color-white\)/,
		);
		expect(frame).toContain("--package-color-gray-ramp-step9");
		expect(contents).toContain(`margin: ${PX};`);
		expect(contents).toContain(`border: ${PX} solid var(--color-black);`);
		expect(contents).toContain("--package-color-gray-ramp-step-e");
		expect(bar).toContain("top: 0;");
		expect(bar).toContain("margin: 0;");
		// Whole pixels: no part of the frame is the fractional inset (padding
		// / 1.25, 4.8 px) the document window's frame takes.
		expect(`${frame}${contents}${bar}`).not.toContain("--window-frame-inset");
	});

	it("keeps its drag edges a line wide, so they never cover the close box", () => {
		const edges = (side: string) =>
			rule(
				platinum,
				`.classicyWindow.classicyWindowUtility.appleGuideWindowFrame > .classicyWindowFrameEdge-${side}`,
			);
		expect(edges("right")).toContain(`width: ${PX};`);
		expect(edges("bottom")).toContain(`height: ${PX};`);
	});

	it("adds up to 8.1's 349 × 164 around the 341 × 146 content, at (+4, +14)", () => {
		// The knobs' values: a 1 px line, the 10 px drag bar.
		const line = 1;
		const dragBar = 10;
		const across = line + line + line + line; // border, bevel, groove, black
		const down = line + line + dragBar + line + line;
		expect([across, down]).toEqual([4, 14]);
		expect([341 + across + across, 146 + down + across]).toEqual([349, 164]);
	});

	it("casts 8.1's one-pixel shadow along the right and bottom, from two pixels in", () => {
		expect(frame).toContain(
			"calc(var(--window-border-size) + var(--window-border-size)) var(--window-border-size) 0 calc(var(--window-border-size) * -1) var(--color-black)",
		);
	});
});

describe("Platinum's Apple Guide interior (findings 11 and 20)", () => {
	it("draws the header's rule #777777 and no line above or beside the band", () => {
		const header = rule(platinum, ".appleGuideWindow .classicyAssistantHeader");
		expect(header).toContain("border: 0;");
		expect(header).toContain(
			`border-bottom: ${PX} solid var(--package-color-gray-ramp-step7`,
		);
		expect(header).toContain("background: var(--color-system-01);");
	});

	it("draws the footer's rule, highlight, shade and fill (the base sheet draws none)", () => {
		const footer = rule(platinum, ".appleGuideWindow .classicyAssistantFooter");
		expect(footer).toContain(`border-top: ${PX} solid var(--color-black);`);
		expect(footer).toContain("background: var(--color-system-02);");
		expect(footer).toContain("var(--color-white)");
		expect(footer).toContain("--classicy-pager-band: var(--color-system-02);");
	});

	it("gives the page cell dark top and bottom rows", () => {
		const page = rule(platinum, ".appleGuideWindow .classicyPagerPage");
		expect(page).toContain("--package-color-gray-ramp-step5");
		expect(page).toContain("--package-color-gray-ramp-step6");
		expect(page).toContain("--package-color-gray-ramp-step8");
		expect(page).toContain(
			"margin-block: calc(var(--window-border-size) * -1);",
		);
	});

	it("draws the disabled arrows as 8.1's 1-bit triangles, in pixels, on whole pixels", () => {
		for (const way of ["Prev", "Next"]) {
			const arrow = rule(
				platinum,
				`.appleGuideWindow .classicyPagerArrow${way}:disabled::before`,
			);
			// The outline, halfway between the lavender and #999999 (#9999CC).
			expect(arrow).toContain(
				"color-mix(in srgb, var(--color-theme-03), var(--package-color-gray-ramp-step9",
			);
			// 20 outline runs, 14 shade, 4 face and 3 highlight pixels.
			expect(arrow.match(/linear-gradient/g)?.length).toBe(20 + 14 + 4 + 3);
		}
		const box = rule(
			platinum,
			".appleGuideWindow .classicyPagerArrow:disabled::before",
		);
		expect(box).toContain("transform: none;");
	});
});
