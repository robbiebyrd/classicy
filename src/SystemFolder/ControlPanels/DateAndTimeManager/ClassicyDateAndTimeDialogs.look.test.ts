import { compile } from "sass";
import { describe, expect, it } from "vitest";
import {
	cssRuleLookup,
	PLATINUM_ROOT,
	PLATINUM_STYLES_DIR,
	parseCssRules,
	platinumSassOptions,
} from "@/__tests__/compiledCss";

/**
 * Date & Time's dialogs under Platinum (finder round 4). Set Time Zone's
 * selected city is the Highlight Color with its text, as Mac OS 8.5 draws
 * it (resources/screenshots/mac-os-8.5/date-time/85-set-time-zone.png; the
 * 8.5 audit's D18, round 3's finding 3), not the generic table's white on
 * the Select color, which under Platinum (0xDDDDDD) was unreadable.
 */
const rule = cssRuleLookup(
	parseCssRules(
		compile(`${PLATINUM_STYLES_DIR}/platinum.scss`, platinumSassOptions()).css,
	),
	PLATINUM_ROOT,
);

describe("Set Time Zone's selection under Platinum", () => {
	it("is the Highlight Color with the highlight text", () => {
		expect(
			rule(".classicySetTimeZoneList :where(.classicyTableRow).selected"),
		).toMatchObject({
			color: "var(--color-highlight-text)",
			background: "var(--color-highlight)",
		});
	});
});
