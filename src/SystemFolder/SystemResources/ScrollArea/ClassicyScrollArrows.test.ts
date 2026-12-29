import { describe, expect, it } from "vitest";
import { CLASSICY_SCROLL_ARROWS } from "@/Appearance/ClassicyAppearancePackage";
import {
	classicyScrollArrowsChoice,
	resolveClassicyScrollArrows,
} from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows";

describe("classicyScrollArrowsChoice", () => {
	it("reads the stored choice", () => {
		expect(
			classicyScrollArrowsChoice({
				scrollArrows: "double",
				smartScrolling: true,
			}),
		).toBe("double");
	});

	it("reads a state saved before the choice from Smart Scrolling", () => {
		expect(classicyScrollArrowsChoice({ smartScrolling: true })).toBe(
			"together",
		);
		expect(classicyScrollArrowsChoice({})).toBe("together");
		expect(classicyScrollArrowsChoice({ smartScrolling: false })).toBe(
			"single",
		);
	});

	it("reads a name it does not know as unset", () => {
		expect(
			classicyScrollArrowsChoice({
				scrollArrows: "both",
				smartScrolling: false,
			}),
		).toBe("single");
	});
});

describe("resolveClassicyScrollArrows", () => {
	it("draws the choice when the package has it", () => {
		const layout = { scrollBar: { arrows: ["together", "single"] as const } };
		expect(
			resolveClassicyScrollArrows({ scrollArrows: "together" }, layout),
		).toBe("together");
		expect(
			resolveClassicyScrollArrows({ scrollArrows: "single" }, layout),
		).toBe("single");
	});

	it("draws the package's first layout otherwise", () => {
		expect(
			resolveClassicyScrollArrows(
				{ scrollArrows: "double" },
				{ scrollBar: { arrows: ["together", "single"] } },
			),
		).toBe("together");
		expect(
			resolveClassicyScrollArrows(
				{ scrollArrows: "together" },
				{ scrollBar: { arrows: ["single", "double"] } },
			),
		).toBe("single");
	});

	it("draws one arrow at each end under a package without the key", () => {
		for (const scrollArrows of CLASSICY_SCROLL_ARROWS) {
			expect(
				resolveClassicyScrollArrows({ scrollArrows }, { scrollBar: {} }),
			).toBe("single");
			expect(resolveClassicyScrollArrows({ scrollArrows }, {})).toBe("single");
		}
	});
});
