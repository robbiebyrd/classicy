import { describe, expect, it } from "vitest";
import type { Check } from "./check.ts";
import {
	approximateParts,
	isConverterReport,
	type PartReport,
	partReport,
	REPORT_GENERATOR,
	type Report,
	summarize,
	UNDRAWN_SYSTEM_ART,
	unusedElements,
} from "./report.ts";

const exactCheck: Check = {
	status: "exact",
	differingPixels: 0,
	checkedSizes: ["405x300", "521x375"],
};

const PARTS: PartReport[] = [
	{ part: "window.document", status: "exact", differingPixels: 0 },
	{ part: "checkbox", status: "exact" },
	{
		part: "window.dialog",
		status: "approximate",
		reason: "the bottom side does not fit",
		differingPixels: 7,
	},
	{
		part: "window.alert",
		status: "approximate",
		reason: "Kaleidoscope's built-in frame",
	},
	{ part: "button.push", status: "approximate", differingPixels: 1 },
	{ part: "menu", status: "unchecked", reason: "nothing to check it against" },
	{
		part: "window.popup",
		status: "not-converted",
		reason: "the scheme has no art for it",
	},
	{ part: "scroll-bar.vertical#ghost", status: "unused" },
];

const reportOf = (parts: PartReport[], name = "Test Scheme"): Report => ({
	generator: REPORT_GENERATOR,
	versions: { tool: "4.7.7", scriptoscope: "0.11.0" },
	scheme: { name, file: "scheme.rsrc", sha256: "00" },
	package: { id: "kaleidoscope-test", name },
	parts,
	icons: { declared: [], own: [], controlArt: [] },
});

describe("partReport", () => {
	it("makes a part exact when every check is", () => {
		expect(partReport("x", [exactCheck, exactCheck])).toEqual({
			part: "x",
			status: "exact",
			differingPixels: 0,
			checkedSizes: ["405x300", "521x375"],
		});
	});

	it("makes a part approximate when one check is", () => {
		expect(
			partReport("x", [
				exactCheck,
				{
					status: "approximate",
					differingPixels: 7,
					checkedSizes: ["405x300"],
					reason: "r",
				},
			]),
		).toEqual({
			part: "x",
			status: "approximate",
			reason: "r",
			differingPixels: 7,
			checkedSizes: ["405x300", "521x375"],
		});
	});

	it("adds the pixels and gives the first reason", () => {
		const approximate = (differingPixels: number, reason?: string): Check => ({
			status: "approximate",
			differingPixels,
			checkedSizes: ["200x120"],
			reason,
		});
		expect(
			partReport("x", [
				approximate(7),
				approximate(5, "first"),
				approximate(1, "second"),
			]),
		).toMatchObject({ reason: "first", differingPixels: 13 });
	});

	it("claims no count where no size was checked", () => {
		expect(partReport("x", [])).toStrictEqual({ part: "x", status: "exact" });
		expect(
			partReport("x", [
				{
					status: "approximate",
					differingPixels: 0,
					checkedSizes: [],
					reason: "r",
				},
			]),
		).toStrictEqual({ part: "x", status: "approximate", reason: "r" });
	});
});

describe("approximateParts", () => {
	it("gives the approximate parts in the report's order", () => {
		expect(approximateParts(reportOf(PARTS)).map((each) => each.part)).toEqual([
			"window.dialog",
			"window.alert",
			"button.push",
		]);
	});
});

describe("summarize", () => {
	it("summarizes by status", () => {
		expect(summarize(reportOf(PARTS))).toBe(
			[
				"Test Scheme (kaleidoscope-test)",
				"2 exact, 3 approximate, 1 unchecked, 1 not-converted, 1 unused",
				"approximate: window.dialog: the bottom side does not fit (pixels that differ: 7)",
				"approximate: window.alert: Kaleidoscope's built-in frame",
				"approximate: button.push (pixels that differ: 1)",
				"unchecked: menu: nothing to check it against",
				"not-converted: window.popup: the scheme has no art for it",
			].join("\n"),
		);
	});

	it("counts a status no part has", () => {
		expect(summarize(reportOf([]))).toBe(
			"Test Scheme (kaleidoscope-test)\n0 exact, 0 approximate, 0 unchecked, 0 not-converted, 0 unused",
		);
	});

	it("names the badges it did not register", () => {
		const report = reportOf([]);
		report.icons.badgesWithoutMask = [-20789, -20788];
		expect(summarize(report).split("\n").at(-1)).toBe(
			"not registered: badges -20789, -20788: the picture has no mask and would hide the icon under it",
		);
	});

	it("lets no text of the scheme control the terminal or add a line", () => {
		const text = summarize(
			reportOf(
				[{ part: "x", status: "unchecked", reason: "a\r\nb\u009bc" }],
				"\u001b[31mRed\nScheme\u0007",
			),
		);
		expect(text.split("\n")).toEqual([
			"[31mRed Scheme (kaleidoscope-test)",
			"0 exact, 0 approximate, 1 unchecked, 0 not-converted, 0 unused",
			"unchecked: x: a b c",
		]);
	});
});

describe("unusedElements", () => {
	it("gives neighboring elements one line, in the order of their ids", () => {
		expect(
			unusedElements([
				{ id: 128, label: "About Box Icon" },
				{ id: -12272, label: "Menu Colors" },
				{ id: -12288, label: "Menu bar" },
				{ id: -12287, label: "Menu Highlight: Lavender" },
				{ id: -12286, label: "Menu Highlight: Gold" },
				{ id: -8224, label: null },
				{ id: -8223, label: null },
			]),
		).toEqual([
			{
				part: "other-elements#-12288..-12272",
				status: "unused",
				reason:
					'4 elements that no part reads, among them "Menu bar", "Menu Highlight: Lavender", "Menu Highlight: Gold"',
			},
			{
				part: "other-elements#-8224..-8223",
				status: "unused",
				reason: "2 elements that no part reads",
			},
			{
				part: "other-elements#128",
				status: "unused",
				reason: 'an element that no part reads, "About Box Icon"',
			},
		]);
		expect(unusedElements([])).toEqual([]);
	});

	it("names a label once, and none that is no words", () => {
		const labels = [
			"Normal",
			"Normal",
			"\u0000\ufffd3\u0007",
			`A${"a".repeat(99)}`,
		];
		expect(
			unusedElements(labels.map((label, id) => ({ id, label })))[0].reason,
		).toBe(
			`4 elements that no part reads, among them "Normal", "A${"a".repeat(38)}…"`,
		);
	});
});

describe("isConverterReport", () => {
	it("knows its own reports", () => {
		const report = reportOf(PARTS);
		expect(isConverterReport(report)).toBe(true);
		expect(isConverterReport(JSON.parse(JSON.stringify(report)))).toBe(true);
		for (const other of [
			{},
			null,
			undefined,
			REPORT_GENERATOR,
			{ ...report, generator: "another-tool" },
		])
			expect(isConverterReport(other)).toBe(false);
	});
});

describe("UNDRAWN_SYSTEM_ART", () => {
	it("lists the system art that nothing draws", () => {
		expect(UNDRAWN_SYSTEM_ART).toEqual([
			"sharedBadge",
			"mountedBadge",
			"lockedBadge",
			"scriptBadge",
			"openFolderIcon",
		]);
	});
});
