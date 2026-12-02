import path from "node:path";
import { render } from "@testing-library/react";
import * as sass from "sass";
import { afterEach, describe, expect, it } from "vitest";
import {
	CLASSICY_MENU_BAR_FIT_ATTRIBUTE,
	type ClassicyMenuBarFit,
	fitClassicyMenuBar,
} from "@/SystemFolder/SystemResources/Desktop/MenuBar/useClassicyMenuBarFit.internal";
import { ClassicyMenu } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

// The screen's menu bar on a narrow screen (Mac OS 8.5, W19): Graphing
// Calculator at 512 × 384 keeps its titles where the Finder draws them and
// drops the Application menu's name, its icon alone
// (`platinum-85-menu-bar-crowded-512x384.png`); Technote 1142 then has the
// titles condensed, then the long ones truncated. jsdom lays nothing out,
// so the bar's widths are stubbed per fit.

const bar = (
	widths: Record<ClassicyMenuBarFit, number>,
	room: number | (() => number),
) => {
	const nav = document.createElement("nav");
	const list = document.createElement("ul");
	list.className = "classicyDesktopMenu";
	nav.append(list);
	Object.defineProperty(list, "clientWidth", {
		get: () => (typeof room === "number" ? room : room()),
	});
	Object.defineProperty(list, "scrollWidth", {
		get: () =>
			widths[
				nav.getAttribute(CLASSICY_MENU_BAR_FIT_ATTRIBUTE) as ClassicyMenuBarFit
			],
	});
	return nav;
};

const WIDTHS = { full: 560, icon: 500, condensed: 470, truncated: 440 };

afterEach(() => document.body.replaceChildren());

describe("fitClassicyMenuBar", () => {
	it("keeps every title as drawn where they fit", () => {
		const nav = bar(WIDTHS, 640);
		expect(fitClassicyMenuBar(nav)).toBe("full");
		expect(nav.getAttribute(CLASSICY_MENU_BAR_FIT_ATTRIBUTE)).toBe("full");
	});

	it("drops the Application menu's name first, as 8.5 does at 512 × 384", () => {
		expect(fitClassicyMenuBar(bar(WIDTHS, 512))).toBe("icon");
	});

	it("then condenses the titles, then truncates the long ones", () => {
		expect(fitClassicyMenuBar(bar(WIDTHS, 480))).toBe("condensed");
		expect(fitClassicyMenuBar(bar(WIDTHS, 450))).toBe("truncated");
		expect(fitClassicyMenuBar(bar(WIDTHS, 300))).toBe("truncated");
	});

	it("goes back to the loosest fit once there is room again", () => {
		let room = 450;
		const nav = bar(WIDTHS, () => room);
		expect(fitClassicyMenuBar(nav)).toBe("truncated");
		room = 600;
		expect(fitClassicyMenuBar(nav)).toBe("full");
	});
});

describe("ClassicyDesktopMenuBar.scss on a narrow screen", () => {
	const css = sass
		.compile(
			path.resolve(
				process.cwd(),
				"src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar.scss",
			),
			{ style: "expanded" },
		)
		.css.replace(/\s+/g, " ");

	it("never wraps or shrinks a title, so the bar stays one row", () => {
		expect(css).toContain(
			".classicyDesktopMenuBar .classicyDesktopMenu { flex-wrap: nowrap; }",
		);
		expect(css).toContain(
			".classicyDesktopMenuBar .classicyDesktopMenu > * { flex-shrink: 0; white-space: nowrap; }",
		);
	});

	it("hides the Application menu's name from the icon fit on, and condenses a pixel a glyph", () => {
		expect(css).toMatch(
			/\[data-classicy-menu-bar-fit=icon\][^{]*\.classicyDesktopMenuAppSwitcher > p > \.classicyMenuItemTitleSizer \{ display: none; \}/,
		);
		expect(css).toMatch(
			/\[data-classicy-menu-bar-fit=condensed\][^{]*> p \{ letter-spacing: calc\(var\(--window-border-size\) \* -1\); \}/,
		);
		expect(css).toMatch(
			/\[data-classicy-menu-bar-fit=truncated\] \.classicyDesktopMenu \[data-classicy-part=app\] > p \{ overflow: hidden; text-overflow: ellipsis; \}/,
		);
	});
});

describe("the Application menu's title in its sizer", () => {
	it("wraps the title when samples are given, even when it is the only one, so the bar can drop the name", () => {
		const { container } = render(
			<ClassicyMenu
				name="test-menu"
				menuItems={[
					{ id: "s", title: "Finder", titleWidthSamples: ["Finder"] },
				]}
			/>,
		);
		expect(
			container.querySelector(".classicyMenuItemTitleSizer")?.textContent,
		).toBe("Finder");
	});
});
