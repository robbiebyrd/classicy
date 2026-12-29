import path from "node:path";
import * as sass from "sass";
import { describe, expect, it } from "vitest";
import { cssDeclarations, parseCssRules } from "@/__tests__/compiledCss";

/**
 * A utility window with its title bar down its left side
 * (`classicyWindowUtilitySide`). jsdom does no layout, so the rules that lay
 * it out are pinned on the compiled stylesheet.
 */

// vitest's root is the repo root (vitest.config.ts sets none), and jsdom leaves
// import.meta.url as a non-file URL, so resolve from the project root.
const rules = parseCssRules(
	sass.compile(
		path.resolve(
			process.cwd(),
			"src/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
		),
		{ style: "expanded" },
	).css,
);

const SIDE = ".classicyWindow.classicyWindowUtility.classicyWindowUtilitySide";

describe("a side-titled utility window's layout", () => {
	it("lays a side-titled window out as a row", () => {
		expect(cssDeclarations(rules, SIDE)).toMatchObject({
			display: "flex",
			"flex-direction": "row",
			"align-items": "stretch",
		});
	});

	it("stands the bar on end", () => {
		expect(
			cssDeclarations(rules, `${SIDE} > .classicyWindowTitleBar`),
		).toMatchObject({
			"flex-direction": "column",
			width: "var(--window-utility-title-bar-height)",
			height: "auto",
			"padding-bottom": "0",
			"padding-right": "var(--window-border-size)",
		});
	});

	it("stacks the drag area between the boxes", () => {
		expect(
			cssDeclarations(
				rules,
				`${SIDE} > .classicyWindowTitleBar .classicyWindowTitle`,
			),
		).toMatchObject({
			"flex-direction": "column",
			"min-height": "var(--window-control-size)",
		});
	});

	// Shrunk boxes would measure less than they need
	// (`classicyWindowSmallestSize`).
	it("keeps the boxes whole in a bar too short for them", () => {
		expect(
			cssDeclarations(
				rules,
				`${SIDE} > .classicyWindowTitleBar .classicyWindowControlBox`,
			),
		).toMatchObject({ "flex-shrink": "0" });
	});

	it("lets the content fill the rest", () => {
		expect(
			cssDeclarations(rules, `${SIDE} > .classicyWindowContents`),
		).toMatchObject({
			height: "auto",
			flex: "1 1 auto",
			"min-width": "0",
		});
	});

	it("keeps a collapsed side-titled window's height and takes its width", () => {
		expect(cssDeclarations(rules, `${SIDE}.collapsed`)).toMatchObject({
			height: "auto",
		});
		expect(
			cssDeclarations(rules, `${SIDE}.collapsed > .classicyWindowContents`),
		).toMatchObject({ "max-width": "0" });
	});
});
