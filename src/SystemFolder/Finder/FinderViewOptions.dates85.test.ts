// A list view's dates by their column's width, as the Mac OS 8.5 Finder
// picks them (finder round 4, the 8.5 audit's F7; captures 09-zoomed.png,
// 17-resize-after.png, 18-date-w163.png, 19-date-w93.png, 20-date-w53.png,
// 21-date-wide.png): the long form at 253 px, the abbreviated at the
// 178-px default, the numeric date with its time at 165 and 138, the
// numeric date alone at 95 and 83.
import { describe, expect, it } from "vitest";
import {
	FINDER_DATE_FORMS,
	type FinderDateForm,
	formatFinderClockDateForm,
	pickFinderDateForm,
} from "@/SystemFolder/Finder/FinderViewOptions";

// 11:21 PM on Wednesday, March 15, 2023, in the clock's frame (UTC fields).
const VALUE = new Date(Date.UTC(2023, 2, 15, 23, 21));
const NOW = new Date(Date.UTC(2026, 10, 25, 12));

const texts = Object.fromEntries(
	FINDER_DATE_FORMS.map((form) => [
		form,
		formatFinderClockDateForm(VALUE, NOW, true, form),
	]),
) as Record<FinderDateForm, string>;

// 8.5's text widths, measured in the captures: the abbreviated text 155 px
// (x 231-385), the numeric with its time 102 (x 232-333); the long and the
// numeric date alone scaled from them.
const WIDTHS: Record<string, number> = {
	[texts.long]: 228,
	[texts.abbreviated]: 155,
	[texts.numericTime]: 102,
	[texts.numeric]: 46,
};
const pick = (width: number) =>
	pickFinderDateForm(texts, width, 23, (text) => WIDTHS[text] ?? 0);

describe("8.5's list-view date forms", () => {
	it("reads each form as 8.5 writes it", () => {
		expect(texts).toEqual({
			long: "Wednesday, March 15, 2023, 11:21 PM",
			abbreviated: "Wed, Mar 15, 2023, 11:21 PM",
			numericTime: "3/15/23, 11:21 PM",
			numeric: "3/15/23",
		});
	});

	it("keeps Today and Yesterday in every form", () => {
		const today = new Date(Date.UTC(2026, 10, 25, 8, 5));
		for (const form of FINDER_DATE_FORMS)
			expect(formatFinderClockDateForm(today, NOW, true, form)).toBe(
				"Today, 8:05 AM",
			);
		expect(formatFinderClockDateForm(today, NOW, false, "numeric")).toBe(
			"11/25/26",
		);
	});

	it("picks the longest form that fits the column, as 8.5 did at each width", () => {
		expect(pick(253)).toBe("long");
		expect(pick(178)).toBe("abbreviated");
		expect(pick(165)).toBe("numericTime");
		expect(pick(138)).toBe("numericTime");
		expect(pick(127)).toBe("numericTime");
		expect(pick(124)).toBe("numeric");
		expect(pick(95)).toBe("numeric");
		expect(pick(83)).toBe("numeric");
	});
});
