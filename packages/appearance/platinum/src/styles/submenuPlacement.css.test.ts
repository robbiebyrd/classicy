import path from "node:path";
import { compile, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import { parseCssRules } from "../../../../../src/__tests__/compiledCss";

// A submenu opens beside its item, as Mac OS 8.1 and 8.5 draw a
// hierarchical menu (audit-85 `sheet-recent.png`,
// `platinum-85-control-panels-submenu.png`): its frame's top border a row
// above the item, its left border `menu.submenuOverlap` (5) inside the
// parent menu's right border. The base sheet pulled a nested submenu up
// 24 px and 12 px left of its wrapper, over the Apple menu's item above
// (final review finding 7); the browser check is
// `bin/check-menus-on-desktop.ts`.

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const rules = parseCssRules(
	compile(path.join(PLATINUM_SRC, "styles/platinum.scss"), {
		loadPaths: [CORE_SRC, PLATINUM_SRC],
		importers: [new NodePackageImporter()],
		style: "expanded",
	}).css,
);
const body = (suffix: string) =>
	rules
		.filter((r) => r.selectors.some((s) => s.endsWith(suffix)))
		.map((r) => r.body)
		.join("\n");

describe("Platinum's submenus", () => {
	it("hang from their item, the wrapper spanning it", () => {
		const wrapper = body(".classicyMenuItem > .classicyMenuWrapper");
		expect(wrapper).toContain("position: absolute");
		expect(wrapper).toContain("top: 0");
		expect(wrapper).toContain("left: 0");
		expect(wrapper).toContain("right: 0");
	});

	it("open a row above their item and five pixels over the parent's right border", () => {
		// (The compiled list splits inside `:is()`: its last part names it.)
		const sub = body(".classicyContextSubMenu)");
		expect(sub).toContain("top: 0");
		expect(sub).toContain("left: 100%");
		expect(sub).toContain(
			"margin: calc(var(--menu-frame-border-width) * -1) 0 0 calc(var(--window-border-size) - var(--menu-submenu-overlap))",
		);
		expect(sub).not.toContain("--menu-sub-menu-offset");
	});

	it("open as far over the parent's left border when flipped", () => {
		const flipped = body(".classicyContextSubMenu).classicySubMenuFlipLeft");
		expect(flipped).toContain("right: 100%");
		expect(flipped).toContain(
			"margin: calc(var(--menu-frame-border-width) * -1) calc(var(--window-border-size) - var(--menu-submenu-overlap)) 0 0",
		);
	});
});
