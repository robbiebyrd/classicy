import { compile } from "sass";
import { describe, expect, it } from "vitest";
import {
	compileScss,
	cssDeclarations,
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

/**
 * The dialogs' own groups (finder round 5, finding 1): Date Formats' Long
 * Date and Short Date, Time Formats' Format and Clock Options' boxes are
 * flex columns spaced by the control padding; the Long Date and Format rows
 * line up on their right edges. A selector list left without its block once
 * merged the four into the next rule and dropped the columns.
 */
describe("Date & Time's dialog groups", () => {
	const base = parseCssRules(
		compileScss(
			"src/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeDialogs.scss",
		),
	);
	it.each([
		".classicyDateFormatsLong",
		".classicyDateFormatsShort",
		".classicyTimeFormatsFormat",
		".classicyClockOptionsBoxes",
	])("%s is a flex column spaced by the control padding", (selector) => {
		expect(cssDeclarations(base, selector)).toMatchObject({
			display: "flex",
			"flex-direction": "column",
			gap: "var(--control-padding)",
		});
	});
	it("ends the Long Date and Format rows on the right, the others on the left", () => {
		expect(
			cssDeclarations(base, ".classicyDateFormatsLong")["align-items"],
		).toBe("flex-end");
		expect(
			cssDeclarations(base, ".classicyTimeFormatsFormat")["align-items"],
		).toBe("flex-end");
		expect(
			cssDeclarations(base, ".classicyDateFormatsShort")["align-items"],
		).toBe("flex-start");
		expect(
			cssDeclarations(base, ".classicyClockOptionsBoxes")["align-items"],
		).toBe("flex-start");
	});
});
