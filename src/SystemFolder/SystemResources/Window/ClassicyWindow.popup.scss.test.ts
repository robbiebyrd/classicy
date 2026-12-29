import { describe, expect, it } from "vitest";
import {
	compileScss,
	cssDeclarations,
	parseCssRules,
} from "@/__tests__/compiledCss";

// A pop-up window's rules in the core's sheet, read from the compiled CSS
// (jsdom does no layout): its title area is its tab, and presses go through
// everything beside it to what lies under the window.
const rules = parseCssRules(
	compileScss("src/SystemFolder/SystemResources/Window/ClassicyWindow.scss"),
);
const ROOT = ".classicyWindow.classicyWindowPopup";
const BAR = `${ROOT} > .classicyWindowTitleBar`;
const TAB = `${BAR} > .classicyWindowTitle`;
const CONTENTS = `${ROOT}:not(.collapsed) > :not(.classicyWindowTitleBar)`;

describe("a pop-up window's sheet", () => {
	it("lets presses through all but the tab and the contents", () => {
		expect(cssDeclarations(rules, ROOT)["pointer-events"]).toBe("none");
		expect(cssDeclarations(rules, BAR)["pointer-events"]).toBe("none");
		const tab = cssDeclarations(rules, TAB);
		expect(tab["pointer-events"]).toBe("auto");
		expect(tab.flex).toBe("0 1 auto");
		expect(cssDeclarations(rules, CONTENTS)["pointer-events"]).toBe("auto");
	});

	it("keeps a closed pop-up window's contents out of reach", () => {
		// Every rule of the kind that takes presses, whatever its state: the
		// tab's, and one that a closed window does not match.
		const takesPresses = rules
			.filter(({ body }) => /pointer-events: auto/.test(body))
			.flatMap(({ selectors }) => selectors)
			.filter((selector) => selector.includes("classicyWindowPopup"));
		expect(takesPresses).toEqual([TAB, CONTENTS]);
	});

	const growBox = (corner: string) =>
		`${ROOT} > .classicyWindowResizer[data-classicy-corner=${corner}]`;
	const LINE = "var(--window-border-size) solid var(--color-black)";
	const NUDGED = "calc(var(--window-border-size) * -1)";

	it("puts the two grow boxes in the top corners", () => {
		const top = "var(--window-title-bar-height)";
		expect(cssDeclarations(rules, growBox("top-left"))).toEqual({
			top,
			bottom: "auto",
			left: "0",
			right: "auto",
		});
		expect(cssDeclarations(rules, growBox("top-right"))).toEqual({
			top,
			bottom: "auto",
			right: "0",
			left: "auto",
		});
	});

	it.each([
		["top-left", "nwse-resize"],
		["top-right", "nesw-resize"],
	])("keeps the package's resize cursor (%s, %s)", (corner, keyword) => {
		const base = ".classicyWindow .classicyWindowResizer";
		// The base rule's image, then the corner's own diagonal.
		const [image] = cssDeclarations(rules, base).cursor.split(
			/, (?=nwse-resize$)/,
		);
		const selector = `.classicyWindow > .classicyWindowResizer:where([data-classicy-corner=${corner}])`;
		expect(cssDeclarations(rules, selector)).toEqual({
			cursor: `${image}, ${keyword}`,
		});
		// As specific as the base rule and as the one of a resize under way,
		// and between them, so the grabbing hand still shows.
		const place = (s: string) =>
			rules.findIndex(({ selectors }) => selectors.includes(s));
		expect(place(selector)).toBeGreaterThan(place(base));
		expect(place(selector)).toBeLessThan(
			place(".classicyWindowResizing .classicyWindowResizer"),
		);
	});

	it("draws each grip's edges toward the content", () => {
		expect(cssDeclarations(rules, `${growBox("top-left")}::before`)).toEqual({
			top: "auto",
			bottom: "0",
			left: "auto",
			right: NUDGED,
			"border-top": "none",
			"border-bottom": LINE,
			"border-left": "none",
			"border-right": LINE,
		});
		expect(cssDeclarations(rules, `${growBox("top-right")}::before`)).toEqual({
			top: "auto",
			bottom: "0",
			left: NUDGED,
			right: "auto",
			"border-top": "none",
			"border-bottom": LINE,
			"border-left": LINE,
			"border-right": "none",
		});
	});
});
