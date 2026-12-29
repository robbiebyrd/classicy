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
});
