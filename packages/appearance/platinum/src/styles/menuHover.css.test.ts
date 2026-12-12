import path from "node:path";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";

// Platinum draws the row under the pointer in an open menu from the core's
// `hover` state (the row the menu tracks, `ClassicyMenuTrackedItem.internal.ts`),
// never from CSS `:hover` on a menu item: a CSS hover lit a row the menu was
// not tracking (under the keyboard's row, in a menu the pointer reached
// through another layer) and needed cancel rules. The base sheet holds no
// `:hover` at all (`ClassicyMenu.styles.test.ts`); this holds Platinum's.

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const css = compile(path.join(PLATINUM_SRC, "styles/platinum.scss"), {
	loadPaths: [CORE_SRC, PLATINUM_SRC],
	importers: [new NodePackageImporter()],
	style: "expanded",
})
	.css.replace(/\/\*[\s\S]*?\*\//g, "")
	.replace(/\s+/g, " ");

/** `text` split at `separators` outside parentheses. */
const splitTopLevel = (text: string, separators: RegExp): string[] => {
	const out: string[] = [];
	let depth = 0;
	let current = "";
	for (const c of text) {
		if (c === "(") depth++;
		if (c === ")") depth--;
		if (depth === 0 && separators.test(c)) {
			if (current.trim()) out.push(current.trim());
			current = "";
		} else current += c;
	}
	if (current.trim()) out.push(current.trim());
	return out;
};

/** Every style rule's selector list in the sheet (at-rule preludes left out). */
const selectorLists = (sheet: string): string[] => {
	const out: string[] = [];
	for (const match of sheet.matchAll(/([^{}]+)\{/g)) {
		const prelude = match[1].trim();
		if (!prelude.startsWith("@")) out.push(prelude);
	}
	return out;
};

/** The compound selectors of `selector` (split at its combinators). */
const compoundsOf = (selector: string): string[] =>
	splitTopLevel(selector, /[\s>+~]/);

const MENU_ITEM = /\.classicyMenuItem(?![\w-])/;

describe("Platinum's menu item hover", () => {
	const compounds = selectorLists(css)
		.flatMap((list) => splitTopLevel(list, /,/))
		.flatMap(compoundsOf);

	it("never keys a menu item on CSS :hover", () => {
		const offenders = compounds.filter(
			(compound) => MENU_ITEM.test(compound) && compound.includes(":hover"),
		);
		expect(offenders).toEqual([]);
	});

	it("draws the tracked row from the core's hover state", () => {
		expect(
			compounds.some(
				(compound) => compound === ".classicyMenuItem:not(.disabled).hover",
			),
		).toBe(true);
	});

	// Mac OS 8.x draws a highlighted item's title, command key, marks and
	// submenu triangle white (the marks and triangle are `currentColor`).
	// 4.0 moved the highlight off the base sheet's `li:hover`, which carried
	// the white ink, and the `.hover` rule took only the fill (#403).
	it("draws the tracked row's text white", () => {
		const declarations = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
			.filter(([, selectors]) =>
				splitTopLevel(selectors, /,/).some((selector) =>
					selector.endsWith(".classicyMenuItem:not(.disabled).hover"),
				),
			)
			.map(([, , body]) => body);
		expect(declarations).not.toEqual([]);
		expect(
			declarations.some((body) =>
				/(?:^|;)\s*color:\s*var\(--color-white\)\s*(?:;|$)/.test(body.trim()),
			),
		).toBe(true);
	});
});
