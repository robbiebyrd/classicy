import path from "node:path";
import * as sass from "sass";
import { describe, expect, it } from "vitest";

// Review of round 3 (shell), finding 21 (m26–m28): the guide's `--pager-*`
// overrides, its 14 px line pitch and its 341 × 146 content size could each
// be taken out of AppleGuide.scss with every test passing, the knobs then
// read by nothing. The compiled sheet holds them.

const css = sass.compile(
	path.resolve(
		process.cwd(),
		"src/SystemFolder/Extensions/AppleGuide/AppleGuide.scss",
	),
	{ style: "expanded" },
).css;

const rule = (selector: string): string => {
	const at = css.indexOf(`${selector} {`);
	if (at === -1) throw new Error(`no rule ${selector}`);
	return css.slice(at, css.indexOf("}", at));
};

describe("AppleGuide.scss: the guide's structure at Mac OS 8.1's scale", () => {
	// Mac OS 8.5 sizes the guide's window to each page (Apple Video Player
	// Guide: 245, 114 and 240 rows), the shell track's 8.5 difference M8:
	// the content area is 341 wide by the knob and as tall as its page.
	it("sizes the topic's content area 341 wide by the knob, and as tall as its page", () => {
		const content = rule(
			".appleGuideWindow:not(.appleGuideWindowWithButtonBar)",
		);
		expect(content).toContain("width: var(--apple-guide-content-width);");
		expect(content).toContain("height: auto;");
		expect(css).not.toContain("--apple-guide-content-height");
	});

	// Owner ruling 3 (2026-12-03): Mac OS 8's guide sets its copy in New
	// York 12. The body reads `--apple-guide-body-font`, emitted from the
	// theme's `typography.appleGuideBody`, else its own registered package's
	// default (Platinum's Classicy Schoolbook 12); when neither names one the
	// variable is absent and the body family applies, then a serif.
	it("sets the body in the theme's Apple Guide family, else the body family", () => {
		const body = rule(".appleGuideWindow .classicyAssistantBody");
		expect(body).toContain(
			"font-family: var(--apple-guide-body-font, var(--body-font)), serif;",
		);
	});

	// Final review, finding 3: WinHelp's window is given its outer size
	// (700 × 322), so it is border-box; Mac OS 8's windoid, sized by its
	// content, keeps the window's content-box.
	it("makes WinHelp's window, and only it, border-box", () => {
		expect(rule(".classicyWindow.appleGuideWindowFrameWinHelp")).toContain(
			"box-sizing: border-box;",
		);
		expect(css).not.toContain(".classicyWindow.appleGuideWindowFrame {");
	});

	it("sets the body's 12 px text on its 14 px pitch", () => {
		const body = rule(".appleGuideWindow .classicyAssistantBody");
		expect(body).toContain("font-size: var(--apple-guide-body-font-size);");
		expect(body).toContain("line-height: var(--apple-guide-body-line-height);");
	});

	it("gives the guide's pager its own sizes, all seven", () => {
		const content = rule(
			".appleGuideWindow:not(.appleGuideWindowWithButtonBar)",
		);
		for (const [pager, guide] of [
			["cell-height", "pager-cell-height"],
			["arrow-width", "pager-arrow-width"],
			["page-min-width", "pager-page-width"],
			["glyph-half-height", "pager-glyph-half-height"],
			["glyph-depth", "pager-glyph-depth"],
			["punch-half-height", "pager-punch-half-height"],
			["punch-depth", "pager-punch-depth"],
		]) {
			expect(content).toContain(
				`--pager-${pager}: var(--apple-guide-${guide});`,
			);
		}
	});

	it("keeps each list line and lead to one line, at the body's pitch", () => {
		const line = rule(
			".appleGuideWindow .classicyAssistantBody .appleGuideLine",
		);
		expect(line).toContain("white-space: nowrap;");
		expect(line).toContain("text-overflow: ellipsis;");
		expect(css).toMatch(
			/\.appleGuideWindow \.classicyAssistantBody \.classicyKbd,\s*\.appleGuideWindow \.classicyAssistantBody strong \{\s*line-height: 0;/,
		);
	});

	// Windows 98's WinHelp window (`help.topicWindow` "winhelp") is
	// resizable: its topic fills the window and scrolls, as 3.8 drew it, so
	// none of the windoid's sizing reaches it.
	it("leaves WinHelp's resizable window its own layout", () => {
		expect(rule(".appleGuideWindowWithButtonBar")).toContain("height: 100%;");
		expect(
			rule(".appleGuideWindowWithButtonBar .classicyAssistantBody"),
		).toContain("line-height: 1.45;");
		const footer = rule(
			".appleGuideWindowWithButtonBar .classicyAssistantFooter",
		);
		expect(footer).toContain("height: var(--apple-guide-footer-height);");
		expect(footer).toContain("padding: 0 var(--apple-guide-footer-padding-x);");
	});
});
