import { describe, expect, it } from "vitest";
import { render } from "@/__tests__/test-utils";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import {
	APPLE_GUIDE_END_ROWS,
	APPLE_GUIDE_LEAD_ROWS,
	appleGuideListPanels,
	appleGuidePanelLines,
} from "@/SystemFolder/Extensions/AppleGuide/AppleGuidePanels.internal";

// Review of round 3, findings 5 and 19: a guide topic's list ran past the
// 97 px body (six 14 px lines) and scrolled, where Mac OS 8.1's guide panels
// are written to fit and none scrolls. A list is now split into panels that
// fit: the lead and its gap take two rows, each item one, and the topic's
// last panel keeps two for "- End -".

const items = (n: number) =>
	Array.from({ length: n }, (_, i) => ({ key: `k${i}`, node: `Item ${i}` }));

// The rows a panel takes, as the guide body lays them out: a lead paragraph
// and its gap, one row per item (or the one-line empty note), and on the
// topic's last panel the gap and "- End -".
const rowsOf = (panel: Element, last: boolean) => {
	const lead = panel.querySelector(":scope > p:first-child") ? 1 : 0;
	const lines = panel.querySelectorAll("li").length;
	const empty = lines === 0 && panel.querySelectorAll("p").length > 1 ? 1 : 0;
	return (
		lead * APPLE_GUIDE_LEAD_ROWS +
		lines +
		empty +
		(last ? APPLE_GUIDE_END_ROWS : 0)
	);
};

const renderPanels = (panels: ReturnType<typeof appleGuideListPanels>) => {
	const { container } = render(
		<div>
			{panels.map((panel, index) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: positional panels
				<section key={index}>{panel}</section>
			))}
		</div>,
	);
	return [...container.querySelectorAll("section")];
};

describe("appleGuidePanelLines", () => {
	it("is six lines under Mac OS 8.1's knobs: 146 − 23 − 1 − 25 − 7 − 6 = 84, of 14 px", () => {
		expect(appleGuidePanelLines(CLASSICY_CORE_DEFAULT_THEME)).toBe(6);
		expect(appleGuidePanelLines(undefined)).toBe(6);
	});
});

describe("appleGuideListPanels", () => {
	it.each([
		0, 1, 4, 5, 6, 10, 11, 16, 23,
	])("splits %i items into panels of six rows at most, the lead on the first", (n) => {
		for (const last of [false, true]) {
			const panels = renderPanels(
				appleGuideListPanels({
					lead: "In Finder:",
					items: items(n),
					empty: "None.",
					lines: 6,
					last,
				}),
			);
			const rows = panels.map((panel, index) =>
				rowsOf(panel, last && index === panels.length - 1),
			);
			for (const r of rows) expect(r).toBeLessThanOrEqual(6);
			// Every item is listed once, in order, each kept to one line.
			const listed = panels.flatMap((panel) =>
				[...panel.querySelectorAll("li")].map((li) => li.textContent),
			);
			expect(listed).toEqual(items(n).map((i) => i.node));
			for (const panel of panels) {
				for (const li of panel.querySelectorAll("li")) {
					expect(li.firstElementChild).toHaveClass("appleGuideLine");
				}
			}
			expect(panels[0].textContent).toMatch(/^In Finder:/);
			for (const panel of panels.slice(1)) {
				expect(panel.textContent).not.toContain("In Finder:");
			}
		}
	});

	it("fills each panel it can: the lead and four, then six a panel", () => {
		const panels = renderPanels(
			appleGuideListPanels({
				lead: "In Finder:",
				items: items(10),
				empty: "None.",
				lines: 6,
			}),
		);
		expect(panels.map((p) => p.querySelectorAll("li").length)).toEqual([4, 6]);
	});

	it("keeps room for - End - on the topic's last panel", () => {
		const panels = renderPanels(
			appleGuideListPanels({
				lead: "In every application:",
				items: items(4),
				empty: "None.",
				lines: 6,
				last: true,
			}),
		);
		expect(panels.map((p) => p.querySelectorAll("li").length)).toEqual([2, 2]);
	});

	it("notes an empty list under its lead", () => {
		const [panel, ...more] = renderPanels(
			appleGuideListPanels({
				lead: "In Gamma:",
				items: [],
				empty: "Gamma has no keyboard equivalents.",
				lines: 6,
				last: true,
			}),
		);
		expect(more).toHaveLength(0);
		expect(panel.textContent).toBe(
			"In Gamma:Gamma has no keyboard equivalents.",
		);
	});
});
