import { describe, expect, it } from "vitest";
import {
	compileScss,
	cssRuleLookup,
	parseCssRules,
} from "@/__tests__/compiledCss";

// A menu list too long for the screen is capped and scrolls (ClassicyMenu).
// The capped list is a column flex box, so its rows would shrink toward
// their line boxes to fit the cap: System 7's 16 px rows drew 14 px apart,
// their text cramped. Structure, so it holds in every package.
const rule = cssRuleLookup(
	parseCssRules(
		compileScss("src/SystemFolder/SystemResources/Menu/ClassicyMenu.scss"),
	),
);

describe("ClassicyMenu's scrolling rows", () => {
	it("keep their height instead of shrinking to the cap", () => {
		expect(rule(".classicyMenuListScrolls > *")["flex-shrink"]).toBe("0");
	});

	it("are as tall as their content, not the capped list", () => {
		// `.classicyMenuItem { height: 100% }` would make an unshrinkable row
		// the capped list's height.
		expect(rule(".classicyMenuItem").height).toBe("100%");
		expect(rule(".classicyMenuListScrolls > .classicyMenuItem").height).toBe(
			"auto",
		);
	});
});

// The base sheet draws no hover highlight on a menu item: each package draws
// its own (Platinum's accent band over the frame's bevel, System 7's black
// row, Windows 98's highlight), and a bar title highlights only while open.
// A base fill across the item's inline padding showed through as a second,
// differently colored highlight where a package drew none (Platinum's bar
// titles), and needed cancel rules in the clock, the sound widget, System
// 7 and Windows 98.
describe("ClassicyMenu's hover", () => {
	it("is left to the package", () => {
		expect(
			compileScss("src/SystemFolder/SystemResources/Menu/ClassicyMenu.scss"),
		).not.toMatch(/:hover/);
	});
});
