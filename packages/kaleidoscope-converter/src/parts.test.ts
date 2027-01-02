import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import {
	type Converted,
	formsOf,
	guarded,
	unusedReports,
	WINDOW_ROWS,
} from "./parts.ts";
import { createImage, equalImages } from "./pixels.ts";
import { readScheme, type SchemeSource } from "./read.ts";
import {
	withAddedWindowType,
	withoutElements,
	withWindowType,
} from "./testing/sources.ts";

let source: SchemeSource;
beforeAll(async () => {
	source = await readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
});

const windowTypes = (from: SchemeSource) => from.loaded.manifest.windowTypes;

describe("WINDOW_ROWS", () => {
	it("lists the nine window rows in the table's order", () => {
		// Each: the part, its type, its collapsed type, its selector, whether it
		// has a title bar, and its grow box. The Reference scheme lacks some of
		// the types and grow boxes, so no conversion of it shows a wrong one.
		const table: [
			string,
			string,
			string | null,
			string,
			boolean,
			[number, number] | null,
		][] = [
			[
				"window.document",
				"document-window",
				"collapsed-document-window",
				".classicyWindow.classicyWindowDocument:not(.classicyWindowModal)",
				true,
				[-14334, -14333],
			],
			[
				"window.movable-modal",
				"movable-modal",
				null,
				".classicyWindow.classicyWindowModal:not(.classicyWindowModalFixed, .classicyAlertMovableWindow)",
				true,
				[-14310, -14309],
			],
			[
				"window.dialog",
				"dialog",
				null,
				".classicyWindow.classicyWindowModal.classicyWindowModalFixed:not(.classicyWindowRed)",
				false,
				null,
			],
			[
				"window.alert",
				"alert",
				null,
				".classicyWindow.classicyWindowModal.classicyWindowModalFixed.classicyWindowRed",
				false,
				null,
			],
			[
				"window.movable-alert",
				"movable-alert",
				null,
				".classicyWindow.classicyWindowModal.classicyAlertMovableWindow",
				true,
				null,
			],
			[
				"window.utility-titled",
				"titled-utility-window",
				"collapsed-titled-utility",
				".classicyWindow.classicyWindowUtility.classicyWindowUtilityTitled:not(.classicyWindowUtilitySide)",
				true,
				[-14302, -14301],
			],
			[
				"window.utility-untitled",
				"no-title-utility-window",
				"collapsed-no-title-utility",
				".classicyWindow.classicyWindowUtility:not(.classicyWindowUtilityTitled):not(.classicyWindowUtilitySide)",
				true,
				[-14286, -14285],
			],
			[
				"window.utility-side",
				"side-floating-utility-window",
				"collapsed-side-utility",
				".classicyWindow.classicyWindowUtility.classicyWindowUtilitySide",
				true,
				[-14294, -14293],
			],
			[
				"window.popup",
				"popup-window",
				null,
				".classicyWindow.classicyWindowPopup",
				true,
				null,
			],
		];
		/** One window alone has its title bar down its side. */
		const side = (part: string) =>
			part === "window.utility-side" ? { titleSide: "left" } : {};
		expect(WINDOW_ROWS).toEqual(
			table.map(
				([part, windowType, collapsedType, selector, titleBar, growBox]) => ({
					part,
					windowType,
					collapsedType,
					kind: { selector, titleBar, ...side(part) },
					growBox,
				}),
			),
		);
	});

	it("has a kind of Classicy's for every window", () => {
		for (const { part, kind } of WINDOW_ROWS)
			expect(kind, part).toMatchObject({ selector: expect.any(String) });
	});

	it("keeps the top-titled utility rules off a side-titled window", () => {
		// The Reference scheme has no untitled utility window, and so no rules
		// for one: the rows are asked.
		for (const part of ["window.utility-titled", "window.utility-untitled"]) {
			const row = WINDOW_ROWS.find((each) => each.part === part);
			expect(row?.kind.selector).toContain(":not(.classicyWindowUtilitySide)");
		}
	});

	it("names every part once", () => {
		const parts = WINDOW_ROWS.map((row) => row.part);
		expect(new Set(parts).size).toBe(parts.length);
	});

	it("takes every window type of the scheme once", () => {
		const taken = WINDOW_ROWS.flatMap((row) => [
			row.windowType,
			...(row.collapsedType ? [row.collapsedType] : []),
		]);
		expect(new Set(taken).size).toBe(taken.length);
		expect(taken).toEqual(
			expect.arrayContaining(Object.keys(windowTypes(source))),
		);
	});

	it("gives a grow box's inactive art first", () => {
		const keys = WINDOW_ROWS.flatMap((row) =>
			row.growBox
				? [[row.part, ...row.growBox.map((id) => source.element(id)?.key)]]
				: [],
		);
		// The Reference scheme has no grow box for a utility window.
		expect(keys).toEqual([
			["window.document", "inactive-grow-box", "active-grow-box"],
			[
				"window.movable-modal",
				"inactive-movable-modal-grow-box",
				"active-movable-modal-grow-box",
			],
			["window.utility-titled", undefined, undefined],
			["window.utility-untitled", undefined, undefined],
			["window.utility-side", undefined, undefined],
		]);
	});
});

describe("formsOf", () => {
	it("finds a row's forms by resource id", () => {
		const forms = formsOf(source, {
			part: "t",
			forms: { normal: -10239, gone: -1 },
			unused: {},
		});
		expect(Object.keys(forms)).toEqual(["normal", "gone"]);
		const { normal, gone } = forms;
		expect([normal?.image.width, normal?.image.height]).toEqual([20, 20]);
		expect(normal?.element.sourceCicnId).toBe(-10239);
		expect(gone).toBeNull();
	});
});

describe("unusedReports", () => {
	it("reports an unused form only when the scheme has it", () => {
		expect(
			unusedReports(source, {
				part: "t",
				forms: {},
				unused: { strip: -8283, none: -1 },
			}),
		).toEqual([{ part: "t#strip", status: "unused" }]);
	});
});

describe("guarded", () => {
	const failed = {
		rules: { reset: "", scheme: "" },
		reports: ["x", "y"].map((part) => ({
			part,
			status: "not-converted",
			reason: "could not be converted: boom",
		})),
		models: [],
		measurements: {},
	};

	it("turns a converter that throws into reports", async () => {
		expect(
			await guarded(["x", "y"], () => {
				throw new Error("boom");
			}),
		).toEqual(failed);
	});

	it("turns a converter that rejects into the same reports", async () => {
		expect(
			await guarded(["x", "y"], () => Promise.reject(new Error("boom"))),
		).toEqual(failed);
	});

	it("passes a converter's result through unchanged", async () => {
		const converted: Converted = {
			rules: { reset: "a", scheme: "b" },
			reports: [{ part: "x", status: "exact" }],
			models: [
				{ part: "x", states: ["normal"], draw: () => createImage(1, 1) },
			],
			measurements: { window: { scrollbarSize: 16 } },
		};
		expect(await guarded(["x"], () => converted)).toBe(converted);
		expect(await guarded(["x"], async () => converted)).toBe(converted);
	});
});

describe("the changed sources", () => {
	it("takes elements from a source", () => {
		const { chromeElements } = source.loaded.manifest;
		const without = withoutElements(source, [-10239]);
		expect(without.element(-10239)).toBeNull();
		expect(without.element(-10238)?.key).toBe(source.element(-10238)?.key);
		expect(source.element(-10239)).not.toBeNull();

		expect(Object.keys(chromeElements)).toContain("push-button");
		expect(Object.keys(without.loaded.manifest.chromeElements)).toEqual(
			Object.keys(chromeElements).filter((key) => key !== "push-button"),
		);
	});

	it("takes more elements from a source that already lacks some", () => {
		const without = withoutElements(
			withoutElements(source, [-10239]),
			[-10238],
		);
		expect([-10239, -10238].map((id) => without.element(id))).toEqual([
			null,
			null,
		]);
	});

	it("changes a window type, or takes it away", () => {
		const changed = withWindowType(source, "document-window", (type) => ({
			...type,
			model: "corner-sprite",
		}));
		const before = windowTypes(source)["document-window"];
		expect(windowTypes(changed)["document-window"]).toEqual({
			...before,
			model: "corner-sprite",
		});
		expect(before.model).not.toBe("corner-sprite");

		const removed = withWindowType(source, "document-window", null);
		expect(Object.keys(windowTypes(removed))).toEqual(
			Object.keys(windowTypes(source)).filter((n) => n !== "document-window"),
		);
	});

	it("gives a source a window type it lacks", () => {
		const added = withAddedWindowType(source, "popup-window", "dialog");
		const { active } = windowTypes(added)["popup-window"].chrome;
		expect(active).toBe(windowTypes(source).dialog.chrome.active);
		const art = added.asset(active as string);
		expect(
			art &&
				equalImages(
					art,
					source.asset("cicns/cicn-n14327-active-dialog.png") as typeof art,
				),
		).toBe(true);
		expect(windowTypes(source)).not.toHaveProperty("popup-window");
	});

	it("changes the window type it adds, and not the one it is made from", () => {
		const added = withAddedWindowType(
			source,
			"popup-window",
			"dialog",
			(type) => ({ ...type, model: "corner-sprite" }),
		);
		expect(windowTypes(added)["popup-window"].model).toBe("corner-sprite");
		expect(windowTypes(added).dialog).toBe(windowTypes(source).dialog);
	});

	it("refuses a window type the source lacks", () => {
		const message = 'the scheme has no window type "popup-window"';
		expect(() => withWindowType(source, "popup-window", null)).toThrow(message);
		expect(() =>
			withAddedWindowType(
				source,
				"side-floating-utility-window",
				"popup-window",
			),
		).toThrow(message);
	});
});
