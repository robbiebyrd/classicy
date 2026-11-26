// A collapsed window keeps its contents mounted below its title bar, and a
// field in them keeps the DOM focus, so the keys typed while it is collapsed
// go into it (Mac OS 8.1: "d" typed into Note Pad while it was collapsed was
// in its text when it was expanded; the window-core report). `visibility:
// hidden` takes the focus from a field in both Chromium and Firefox, so the
// contents are clipped by the window's own box and left unpainted instead.
// jsdom applies no stylesheet: the compiled one is read here, and the
// browser check measures the rest.
import path from "node:path";
import * as sass from "sass";
import { describe, expect, it } from "vitest";
import { classicyCascadeWinner } from "@/Appearance/__tests__/classicyCascadeWinner";
import { classicyCssRules } from "../../../../bin/classicyCssCascade";

const SHEET = "src/SystemFolder/SystemResources/Window/ClassicyWindow.scss";

const css = sass.compile(path.resolve(process.cwd(), SHEET), {
	style: "expanded",
}).css;

const declarationsOf = (selector: string) =>
	classicyCssRules(css)
		.filter((rule) => rule.selector.replace(/\s+/g, " ").trim() === selector)
		.flatMap((rule) => rule.declarations);

// A window root with these classes, inside a desktop drawn by `packageId`.
const windowRoot = (classes: string, packageId = "platinum"): HTMLElement => {
	const desktop = document.createElement("div");
	desktop.className = "classicyDesktop";
	desktop.setAttribute("data-classicy-appearance", packageId);
	const root = document.createElement("div");
	root.className = classes;
	desktop.append(root);
	document.body.append(desktop);
	return root;
};

// The classes ClassicyWindow gives a collapsed window that does not scroll
// (scrollable={false}: Find File and about 25 other bundled windows), read
// from one in the browser, and its utility counterpart.
const COLLAPSED_NO_SCROLL = [
	"classicyWindow classicyWindowDocument active collapsed classicyWindowNoScroll",
	"classicyWindow classicyWindowUtility classicyWindowFloating active collapsed classicyWindowNoScroll",
	"classicyWindow classicyWindowDocument inactive collapsed classicyWindowNoScroll",
];

describe("ClassicyWindow.scss: a collapsed window's contents", () => {
	it("are clipped by the window's own box", () => {
		expect(declarationsOf(":where(.classicyWindow).collapsed")).toContainEqual([
			"overflow",
			"clip",
		]);
	});

	// `overflow: hidden` makes a scroll container: the caret reveal of a key
	// typed into a field below the clip scrolled the collapsed window's own
	// box (Firefox 7 px, Chromium 1 px), sliding its title bar up inside the
	// frame. `clip` makes none. Both rules sit in classicy.base and tie at
	// one class, so the order decides it.
	it.each(
		COLLAPSED_NO_SCROLL,
	)("a window that does not scroll still clips when it is collapsed (%s)", (classes) => {
		const root = windowRoot(classes);
		expect(classicyCascadeWinner(root, [SHEET], "overflow")).toMatchObject({
			value: "clip",
			selector: ":where(.classicyWindow).collapsed",
		});
		for (const longhand of ["overflow-x", "overflow-y"])
			expect(classicyCascadeWinner(root, [SHEET], longhand)).toBeUndefined();
	});

	it("a window that does not scroll clips with `hidden` while it is expanded", () => {
		const root = windowRoot(
			"classicyWindow classicyWindowDocument active classicyWindowNoScroll",
		);
		expect(classicyCascadeWinner(root, [SHEET], "overflow")?.value).toBe(
			"hidden",
		);
	});

	// A package's sheet is in classicy.package, which beats every base rule
	// whatever its specificity: neither package may set a window's overflow.
	it.each([
		["platinum", "packages/appearance/platinum/src/styles/platinum.scss"],
		["system7", "packages/appearance/system7/src/styles/system7.scss"],
	])("%s's sheet sets no overflow on a collapsed window", (packageId, sheet) => {
		for (const classes of COLLAPSED_NO_SCROLL) {
			const root = windowRoot(classes, packageId);
			for (const property of ["overflow", "overflow-x", "overflow-y"])
				expect(classicyCascadeWinner(root, [sheet], property)).toBeUndefined();
		}
	});

	it("are unpainted and take no pointer, but are never visibility: hidden", () => {
		const contents = declarationsOf(
			":where(.classicyWindowContents, .classicyWindowContentsModal).collapsed",
		);
		expect(contents).toContainEqual(["opacity", "0"]);
		expect(contents).toContainEqual(["pointer-events", "none"]);
		expect(css).not.toMatch(/visibility:\s*hidden/);
	});
});
