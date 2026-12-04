import { describe, expect, it } from "vitest";
import {
	compileScss,
	cssRuleLookup,
	parseCssRules,
} from "@/__tests__/compiledCss";

// With a search source, Find File's form is a tab's (Find File, Search
// Internet). The window is content-sized, so a panel shorter than the other
// resized it on a switch (472 x 172 on Find File, 168 or 169 on Search
// Internet, and the smaller height kept back on Find File): the final
// review's finding 8, against the owner's ruling that Find File with a
// search source stays 472 x 172. Both panels share one grid cell, the one
// not shown laid out but not drawn, so the panel area is the taller panel's
// on either tab. Structure, so it holds under every package.
const rule = cssRuleLookup(
	parseCssRules(compileScss("src/SystemFolder/FindFile/FindFile.scss")),
);

describe("Find File's tab panels", () => {
	it("lie in one grid cell", () => {
		expect(rule(".classicyFindFile .classicyTabsHolder").display).toBe("grid");
		expect(
			rule(".classicyFindFile .classicyTabsHolder > [role=tabpanel]")[
				"grid-area"
			],
		).toBe("1/1");
	});

	it("keep the panel not shown laid out, and not drawn", () => {
		const hidden = rule(
			".classicyFindFile .classicyTabsHolder > .classicyTabHiddenContent",
		);
		expect(hidden.display).toBe("block");
		expect(hidden.visibility).toBe("hidden");
	});
});
