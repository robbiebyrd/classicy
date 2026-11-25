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
import { classicyCssRules } from "../../../../bin/classicyCssCascade";

const css = sass.compile(
	path.resolve(
		process.cwd(),
		"src/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	),
	{ style: "expanded" },
).css;

const declarationsOf = (selector: string) =>
	classicyCssRules(css)
		.filter((rule) => rule.selector.replace(/\s+/g, " ").trim() === selector)
		.flatMap((rule) => rule.declarations);

describe("ClassicyWindow.scss: a collapsed window's contents", () => {
	it("are clipped by the window's own box", () => {
		expect(declarationsOf(":where(.classicyWindow).collapsed")).toContainEqual([
			"overflow",
			"clip",
		]);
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
