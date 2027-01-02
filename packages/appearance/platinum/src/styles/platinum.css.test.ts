import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { compile, compileString, NodePackageImporter } from "sass";
import { describe, expect, it } from "vitest";
import { isSingleClassicyLayerBlock } from "../../../../../bin/classicyPackageCss";
import { CLASSICY_LAYER_ORDER } from "../../../../../bin/classicyStyleInjector";

// Platinum's src/ and the core's src/: both are Sass load paths (the core's
// for the vocabulary and the base sheets), and Platinum's own sheets reach
// the vocabulary as `pkg:@classicy/classicy/scss/*`.
const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
// Under Platinum's src/.
const STYLES = "styles";
// Where the modules _mixins/_scrollbars/_assets were copied from; deleted once
// no base sheet used them (ruling R7).
const ORIGINALS = "SystemFolder/ControlPanels/AppearanceManager/styles";
// A file under the core's src/, or under Platinum's src/.
const read = (file: string) => readFileSync(path.join(CORE_SRC, file), "utf8");
const readPlatinum = (file: string) =>
	readFileSync(path.join(PLATINUM_SRC, file), "utf8");

const PLATINUM_SCOPE =
	/^\.classicyDesktop\[data-classicy-appearance=("?)platinum\1\](?=$|[\s.:#[>+~])/;

/**
 * A selector list split at its own commas, not at those inside a
 * pseudo-class's parentheses (`:is(a, b)`, `:not(a, b)`), so a scoped rule
 * whose selector holds such a list is read whole.
 */
const splitSelectorList = (header: string): string[] => {
	const parts: string[] = [];
	let depth = 0;
	let start = 0;
	for (let i = 0; i < header.length; i++) {
		if (header[i] === "(") depth++;
		else if (header[i] === ")") depth--;
		else if (header[i] === "," && depth === 0) {
			parts.push(header.slice(start, i).trim());
			start = i + 1;
		}
	}
	parts.push(header.slice(start).trim());
	return parts;
};

/**
 * Every style-rule selector in Sass's expanded output, and those not scoped
 * under the Platinum root. Steps through at-rules (`@supports`, `@media`,
 * `@layer`); the steps of a `@keyframes` are not selectors. A selector list
 * may span lines (`.a,\n.b {`), so every line ending in `,` counts too.
 */
const scanSelectors = (css: string) => {
	const selectors: string[] = [];
	const stack: ("at" | "keyframes" | "rule")[] = [];
	let pending = "";
	for (const raw of css.split("\n")) {
		const line = raw.trim();
		if (!line || line.startsWith("/*")) continue;
		if (line === "}") {
			stack.pop();
			continue;
		}
		const inRule = stack.at(-1) === "rule";
		if (!inRule && line.endsWith(",")) {
			pending += `${line} `;
			continue;
		}
		if (line.endsWith("{")) {
			const header = `${pending}${line.slice(0, -1)}`.trim();
			pending = "";
			if (header.startsWith("@keyframes")) stack.push("keyframes");
			else if (header.startsWith("@")) stack.push("at");
			else {
				if (stack.at(-1) !== "keyframes")
					selectors.push(...splitSelectorList(header));
				stack.push("rule");
			}
		}
	}
	return {
		selectors,
		unscoped: selectors.filter((s) => !PLATINUM_SCOPE.test(s)),
	};
};

/**
 * A compound-selector chain's specificity as [ids, classes, types]: classes
 * count attributes and pseudo-classes, types count pseudo-elements, and
 * `:where(…)` counts nothing. Enough for the package's own selectors (no
 * `:is`/`:not`/`:has` arguments are weighed).
 */
const specificity = (selector: string): [number, number, number] => {
	const s = selector.replace(/:where\([^)]*\)/g, "");
	const ids = (s.match(/#[\w-]+/g) ?? []).length;
	const pseudoElements = (s.match(/::[\w-]+/g) ?? []).length;
	const classes =
		(s.match(/\.[\w-]+/g) ?? []).length +
		(s.match(/\[[^\]]*\]/g) ?? []).length +
		(s.replace(/::[\w-]+/g, "").match(/:[\w-]+/g) ?? []).length;
	const types = (s.match(/(^|[\s>+~])[a-zA-Z][\w-]*/g) ?? []).length;
	return [ids, classes, types + pseudoElements];
};

/** > 0 when `a` is more specific than `b`, 0 when equal. */
const compareSpecificity = (a: string, b: string): number => {
	const [x, y] = [specificity(a), specificity(b)];
	return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

const LOAD = {
	loadPaths: [CORE_SRC, PLATINUM_SRC],
	importers: [new NodePackageImporter()],
};

// A stand-in for a package stylesheet with components in it: the real
// platinum.scss includes none until 4.2, so its compiled CSS is an empty
// block and the scoping checks on it would hold vacuously.
const SAMPLE = compileString(
	`@use "Appearance/vocabulary/package";
@include package.classicy-package("platinum") {
	.classicyButton { color: red; }
	.classicyWindow,
	.classicyWindow .classicyWindowTitleBar,
	.classicyCheckbox:active { border: 1px solid; }
	@supports not selector(::-webkit-scrollbar) {
		& { scrollbar-width: auto; }
		.classicyTabScroller { scrollbar-width: none; }
	}
	@keyframes classicyPlatinumSample {
		from { opacity: 0; }
		50% { opacity: 0.5; }
		to { opacity: 1; }
	}
}`,
	LOAD,
).css;

/**
 * A fixed modal holding a window of its own, under the `id` package root:
 * each rule a fixed modal keys on must reach its own title bar and contents
 * only (child combinators), never a window nested in its content.
 */
const nestedWindowInFixedModal = (id: string) => {
	document.body.innerHTML = `
<div class="classicyDesktop" data-classicy-appearance="${id}">
  <div class="classicyWindow classicyWindowModal classicyWindowModalFixed">
    <div class="classicyWindowTitleBar" id="ownBar"></div>
    <div class="classicyWindowContentsModal" id="ownContents">
      <div class="classicyWindowContentsInner classicyWindowContentsModalInner">
        <div class="classicyWindow classicyWindowModal">
          <div class="classicyWindowTitleBar" id="nestedBar"></div>
          <div class="classicyWindowContentsModal" id="nestedContents"></div>
        </div>
      </div>
    </div>
  </div>
</div>`;
	const el = (elementId: string) =>
		document.getElementById(elementId) as HTMLElement;
	return {
		ownBar: el("ownBar"),
		ownContents: el("ownContents"),
		nestedBar: el("nestedBar"),
		nestedContents: el("nestedContents"),
	};
};

describe("specificity (this file's helper)", () => {
	it("weighs classes, attributes, pseudo-classes, pseudo-elements and :where", () => {
		const P = ".classicyDesktop[data-classicy-appearance=platinum]";
		expect(specificity(`${P} .classicyTabScroller`)).toEqual([0, 3, 0]);
		expect(specificity(`${P} *`)).toEqual([0, 2, 0]);
		expect(
			specificity(
				`${P} :where(.classicyWindow.inactive)::-webkit-scrollbar-track`,
			),
		).toEqual([0, 2, 1]);
		expect(
			specificity(`${P} *::-webkit-scrollbar-button:end:vertical`),
		).toEqual([0, 4, 1]);
		expect(specificity("#a div > .b:hover")).toEqual([1, 2, 1]);
		expect(compareSpecificity(`${P} *`, `${P} *`)).toBe(0);
	});
});

describe("classicy-package (src/Appearance/vocabulary/_package.scss)", () => {
	it("wraps its content in one @layer classicy.package block", () => {
		expect(SAMPLE.startsWith("@layer classicy.package {")).toBe(true);
		expect(
			isSingleClassicyLayerBlock(
				SAMPLE,
				"classicy.package",
				CLASSICY_LAYER_ORDER,
			),
		).toBe(true);
	});

	it("scopes every rule under the package root, through @supports, not into @keyframes", () => {
		const { selectors, unscoped } = scanSelectors(SAMPLE);
		expect(selectors).toEqual([
			".classicyDesktop[data-classicy-appearance=platinum] .classicyButton",
			".classicyDesktop[data-classicy-appearance=platinum] .classicyWindow",
			".classicyDesktop[data-classicy-appearance=platinum] .classicyWindow .classicyWindowTitleBar",
			".classicyDesktop[data-classicy-appearance=platinum] .classicyCheckbox:active",
			".classicyDesktop[data-classicy-appearance=platinum]",
			".classicyDesktop[data-classicy-appearance=platinum] .classicyTabScroller",
		]);
		expect(unscoped).toEqual([]);
	});

	it("the scan catches an unscoped rule, alone or in a multi-line list", () => {
		const css = compileString(
			`@use "Appearance/vocabulary/package";
@include package.classicy-package("platinum") { .a { color: red; } }
@layer classicy.package {
	.b,
	.classicyDesktop[data-classicy-appearance=platinum] .c { color: red; }
	@supports (display: grid) { .d { color: red; } }
}`,
			LOAD,
		).css;
		expect(scanSelectors(css).unscoped).toEqual([".b", ".d"]);
	});

	it("contains no platinumCamelCase mixin name", () =>
		expect(SAMPLE).not.toMatch(/platinum[A-Z]/));
});

describe("platinum.scss (compiled)", () => {
	const css = compile(
		path.join(PLATINUM_SRC, STYLES, "platinum.scss"),
		LOAD,
	).css;

	it("is wrapped in the package layer", () => {
		expect(css.startsWith("@layer classicy.package")).toBe(true);
		expect(
			isSingleClassicyLayerBlock(css, "classicy.package", CLASSICY_LAYER_ORDER),
		).toBe(true);
	});

	// But the screen savers' (plan 0016-vbq §2.1): keyed on their own
	// classes, outside the scope, so a saver another package names renders the
	// same there (screenSavers/platinumScreenSaverStyles.test.ts).
	it("every rule is scoped under the platinum root, but the screen savers'", () => {
		const { selectors, unscoped } = scanSelectors(css);
		expect(
			unscoped.filter(
				(selector) =>
					!/^\.classicySaver[A-Z]/.test(selector) &&
					// The savers' reduced-motion pause (_screenSavers.scss).
					!/^#classicy-screen-saver-overlay( \*)?$/.test(selector),
			),
		).toEqual([]);
		expect(unscoped.length).toBeGreaterThan(0);
		expect(selectors.length).toBeGreaterThan(unscoped.length);
	});

	// Story 0214-c61 fix round 3: a hidden application's icon is drawn by
	// the core with Platinum's dimming rule (`iconDimming`); the opacity is
	// the fallback for an icon a canvas cannot read, so it stands down over
	// the dimmed image (`classicyIconDimmedImage`). 0.42 puts black at
	// #7F7F7F on the menu's #DDDDDD, as Mac OS 8.5's rule does (the 8.5
	// audit's M10; measured in Chromium and Firefox).
	it("dims a hidden application's icon by opacity only when the core drew no dimmed image", () => {
		// The Application Switcher's palette shares the rule (story 0231-8c6).
		expect(css).toMatch(
			/\.classicyDesktopMenuAppHidden > p > img:not\(\.classicyIconDimmedImage\),\s*[^{]*\.classicyApplicationSwitcherHidden \.classicyApplicationSwitcherIcon:not\(\.classicyIconDimmedImage\) \{\s*opacity: 0\.42;\s*\}/,
		);
		expect(css).not.toMatch(/\.classicyDesktopMenuAppHidden > p > img \{/);
	});

	// Found during the feature-review integration: under an alert 8.1 dims
	// the Apple and Application titles' images with the same rule
	// (ClassicyModalMenus.ts); the opacity is their fallback too.
	it("dims a dimmed menu-bar item's image by opacity only when the core drew no dimmed image", () => {
		expect(css).toMatch(
			/\.classicyDesktopMenu \.classicyMenuItem\.disabled > p > img:not\(\.classicyIconDimmedImage\) \{\s*opacity: 0\.46;\s*\}/,
		);
		// And a menu-bar extension's icon, dimmed under a fixed modal.
		expect(css).toMatch(
			/\.classicyDesktopMenuExtension\.disabled > \.classicyDesktopMenuExtensionTrigger > img:not\(\.classicyIconDimmedImage\) \{\s*opacity: 0\.46;\s*\}/,
		);
	});

	it("contains no platinumCamelCase mixin name", () =>
		expect(css).not.toMatch(/platinum[A-Z]/));

	const P = ".classicyDesktop[data-classicy-appearance=platinum]";
	// Sass indents the rules inside the layer block and keeps a selector
	// list's source line breaks; one selector list per line, unindented.
	const flat = css.replace(/,\s*\n\s*/g, ", ").replace(/\n\s+/g, "\n");
	// The first rule whose selector list is exactly `selector`: its offset and
	// its declarations, last one winning.
	const rule = (selector: string) => {
		const at = flat.indexOf(`\n${selector} {\n`);
		if (at < 0) throw new Error(`no rule for ${selector}`);
		const body = flat.slice(at + selector.length + 4, flat.indexOf("}", at));
		const props: Record<string, string> = {};
		for (const line of body.split(";\n")) {
			const colon = line.indexOf(":");
			if (colon > 0)
				props[line.slice(0, colon).trim()] = line
					.slice(colon + 1)
					.trim()
					.replace(/;$/, "");
		}
		return { at, props };
	};

	// The three stripe bands of `ancestor`'s title bar, as one selector list.
	const stripeBands = (ancestor: string) =>
		["Center", "Left", "Right"]
			.map(
				(band) =>
					`${ancestor} .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitle${band}`,
			)
			.join(", ");

	// HIGOS8 p.61, Figure 3-4: a movable alert box has red highlights on its
	// title bar, whatever the alert's type (the window is marked, not the
	// icon); Platinum draws them now that the base sheet holds no look
	// (story 0226-a6f, found in its second re-review).
	it("draws a movable alert box's red title bar, through the error token", () => {
		// Mac OS 8.5's (task A1; alert85.css.test.ts holds its rows): the
		// face and its bevel tints of the error token, the stripes too.
		const bar = rule(
			`${P} .classicyWindow.classicyAlertMovableWindow > .classicyWindowTitleBar`,
		).props;
		expect(bar.background).toContain("var(--color-error)");
		expect(
			rule(
				[
					".classicyWindowTitleCenter",
					".classicyWindowTitleLeft",
					".classicyWindowTitleRight",
				]
					.map(
						(band) =>
							`${P} .classicyWindow.classicyAlertMovableWindow > .classicyWindowTitleBar .classicyWindowTitle ${band}`,
					)
					.join(", "),
			).props["background-image"],
		).toContain("var(--color-error)");
	});

	it("scopes the window chrome", () => {
		const window_ = rule(`${P} .classicyWindow`).props;
		expect(window_.border).toBeDefined();
		expect(window_["box-shadow"]).toBeDefined();
		// The movable alert box draws Mac OS 8.5's bar of its own (_Alert.scss;
		// alert85.css.test.ts), not the stripes' art.
		expect(flat).toContain(
			`${P} .classicyWindow.classicyAlertMovableWindow > .classicyWindowTitleBar {`,
		);
		expect(
			rule(`${P} .classicyWindow .classicyWindowResizer`).props[
				"background-image"
			],
		).toBe("var(--classicy-art-window-grip)");
		expect(flat).toContain(
			`${stripeBands(`${P} :where(.classicyWindow).active`)} {`,
		);
	});

	// HIGOS8 p.60, figure 3-3: a (non-movable) modal dialog box has no title
	// bar, the drag affordance of a movable one (p.59), and shows its items
	// on one placard-like face inside the window's frame. The fixed alert
	// (`classicyWindowRed`) has none either (p.62, figure 3-5, and Mac OS
	// 8.1's Finder alerts; story 0236-2f8): its contents draw the alert's red
	// rings instead of the face's bevel (alertFrame.css.test.ts).
	it("draws a fixed modal as figure 3-3: no title bar, one face", () => {
		const fixed = `${P} .classicyWindow.classicyWindowModalFixed`;
		expect(rule(`${fixed} > .classicyWindowTitleBar`).props).toEqual({
			display: "none",
		});
		const contents = rule(`${fixed} > .classicyWindowContentsModal`);
		// The contents fill the window (less the two rings above and below,
		// their padding), with no line across the top.
		expect(contents.props).toEqual({
			height:
				"calc(100% - var(--control-frame-width) - var(--control-frame-width))",
			"border-top": "none",
		});
		// They draw Figure 3-3's two rings, after the movable box's (the same
		// two classes: order decides) and under the alert's (three).
		const rings = (selector: string) => rule(`${P} ${selector}`);
		const fixedRings = rings(
			".classicyWindowModalFixed > .classicyWindowContentsModal",
		);
		expect(fixedRings.props["box-shadow"]).toBeDefined();
		expect(fixedRings.at).toBeGreaterThan(
			rings(".classicyWindowModal > .classicyWindowContentsModal").at,
		);
		// After the modal contents' own box.
		expect(contents.at).toBeGreaterThan(
			rule(`${P} .classicyWindow .classicyWindowContentsModal`).at,
		);
		// Its own title bar and contents only: a window nested in its content
		// keeps its bar and its contents' layout.
		const fixedRules = scanSelectors(css).selectors.filter((selector) =>
			selector.includes("classicyWindowModalFixed"),
		);
		const dom = nestedWindowInFixedModal("platinum");
		const matched = (el: HTMLElement) =>
			fixedRules.filter((selector) => el.matches(selector));
		expect(matched(dom.ownBar)).not.toEqual([]);
		expect(matched(dom.ownContents)).not.toEqual([]);
		expect(matched(dom.nestedBar)).toEqual([]);
		expect(matched(dom.nestedContents)).toEqual([]);
		// The fixed alert's title bar goes with every other fixed modal's.
		expect(flat).not.toMatch(/classicyWindowModalFixed:not\(/);
		const alertBar = nestedWindowInFixedModal("platinum").ownBar;
		alertBar.closest(".classicyWindow")?.classList.add("classicyWindowRed");
		expect(matched(alertBar)).toEqual([`${fixed} > .classicyWindowTitleBar`]);
	});

	// Part E 2.2: the submenu triangle (ruling E24) and the pop-up double
	// arrow (ruling E21) are their boxes' own images, like the grow-box grip.
	it("draws the menu and pop-up arrows from registered art", () => {
		const triangle = rule(
			`${P} .classicyMenuItemChildMenuIndicator:after`,
		).props;
		expect(triangle["background-image"]).toBe(
			"var(--classicy-art-submenu-arrow)",
		);
		expect(triangle["mask-image"]).toBeUndefined();
		expect(
			rule(`${P} .classicyPopUpMenuIndicator`).props["background-image"],
		).toBe("var(--classicy-art-popup-arrows)");
	});

	// A long pop-up menu scrolls by its indicators (HIG7 p.78): a black
	// triangle on the menu's face over the first or last row, and no native
	// bar, which the desktop's Firefox fallback would otherwise show.
	// A scrolling list clips its own shadow pseudo-elements: they are off,
	// and the frame's shadow is drawn, as the frame draws it, on the sibling
	// ClassicyMenu puts over the list in their wrapper (its transparent
	// border the frame's, so its padding edge is the list's).
	it("draws a scrolling menu's frame shadow on its sibling, as the frame draws it", () => {
		const lists = [
			"classicyMenu",
			"classicySubMenu",
			"classicyContextMenu",
			"classicyContextSubMenu",
		];
		const scrolling = rule(
			lists.map((l) => `${P} .${l}.classicyMenuListScrolls`).join(", "),
		).props;
		expect(scrolling["box-shadow"]).toBeUndefined();
		expect(scrolling["scrollbar-width"]).toBe("none");
		expect(
			rule(
				lists
					.flatMap((l) =>
						["before", "after"].map(
							(p) => `${P} .${l}.classicyMenuListScrolls::${p}`,
						),
					)
					.join(", "),
			).props.display,
		).toBe("none");
		const sibling = rule(`${P} .classicyMenuScrollShadow`).props;
		expect(sibling.border).toBe(
			"var(--menu-frame-border-width) solid transparent",
		);
		expect(sibling["box-sizing"]).toBe("border-box");
		// The frame's inner bevel over the rows, which scroll over the list's
		// padding: the frame's own layers, less its face.
		const frame = rule(`${P} .classicySubMenu`).props;
		expect(frame.background.endsWith(", var(--color-system-02)")).toBe(true);
		expect(sibling.background).toBe(
			frame.background.slice(0, -", var(--color-system-02)".length),
		);
		// The frame's own shadow strips, on the sibling.
		const frameAfter = rule(`${P} .classicySubMenu::after`).props;
		const siblingAfter = rule(`${P} .classicyMenuScrollShadow::after`).props;
		expect(siblingAfter).toEqual(frameAfter);
		expect(rule(`${P} .classicyMenuScrollShadow::before`).props).toEqual(
			rule(`${P} .classicySubMenu::before`).props,
		);
	});

	it("draws a pop-up menu's scroll indicators on the menu's face, and no native bar", () => {
		const arrow = rule(`${P} .classicyPopUpMenuScrollArrow`).props;
		expect(arrow["background-color"]).toBe("var(--color-system-02)");
		expect(arrow.color).toBe("var(--color-black)");
		expect(rule(`${P} .classicyPopUpMenuList`).props["scrollbar-width"]).toBe(
			"none",
		);
	});

	// Part E 5.1: the text glyphs are package look, drawn as `::before`
	// content on the state or variant class. Escapes, so the Sass output stays
	// ASCII: no `@charset` (or BOM) ahead of the layer block. This guards the
	// Sass stage only; the shipped dist/*.css files are guarded by verify:dist
	// invariant 9 (bin/classicyDistCharset.ts).
	// The menu scroll indicators are no longer text: Mac OS 8.5's 11 × 6
	// triangles, pixel art (menus85.css.test.ts).
	it("draws the menu, pop-up, bevel, placard and file-input glyphs as content", () => {
		const glyphs: [string, string][] = [
			[".classicyMenuItemCheck.mixed::before", '"\\2013"'],
			[".classicyBevelButtonArrowHorizontal::before", '"\\25B8"'],
			[".classicyBevelButtonArrowVertical::before", '"\\25BE"'],
			[".classicyPlacardArrow::before", '"\\25BE"'],
			[".classicyFileInputRemoveGlyph::before", '"\\2715"'],
		];
		for (const [selector, content] of glyphs)
			expect(rule(`${P} ${selector}`).props.content).toBe(content);
		expect([...css].every((ch) => ch.charCodeAt(0) < 0x80)).toBe(true);
	});

	// Story 0225-ci7, fix round 1: the bundled Charcoal has neither the check
	// nor the diamond, so they are Charcoal 12's own bitmaps from Mac OS 8.1
	// (_marks.scss): an empty inline box on the title's baseline, one
	// `currentColor` rectangle per run, on the `menu.markPixel` grid.
	it("draws the menu, pop-up and palette checks and the diamond as Charcoal's bitmaps", () => {
		const runs = (props: Record<string, string>) =>
			(
				props.background.match(
					/linear-gradient\(currentColor, currentColor\)/g,
				) ?? []
			).length;
		const marks: [string, number, string, string][] = [
			[
				".classicyMenuItemCheck.checked::before",
				9,
				"calc(var(--menu-mark-pixel) * 9)",
				"calc(var(--menu-mark-pixel) * 8)",
			],
			[
				".classicyPopUpMenuCheck.checked::before",
				9,
				"calc(var(--menu-mark-pixel) * 9)",
				"calc(var(--menu-mark-pixel) * 8)",
			],
			[
				".classicyHyperCardPaletteEntry.selected .classicyHyperCardPaletteEntryMark::after",
				9,
				"calc(var(--menu-mark-pixel) * 9)",
				"calc(var(--menu-mark-pixel) * 8)",
			],
			[
				".classicyMenuItemCheck.classicyMenuItemDiamond::before",
				7,
				"calc(var(--menu-mark-pixel) * 7)",
				"calc(var(--menu-mark-pixel) * 7)",
			],
		];
		for (const [selector, count, width, height] of marks) {
			const { props } = rule(`${P} ${selector}`);
			expect(props.content, selector).toBe('""');
			expect(props.display).toBe("inline-block");
			expect(props["vertical-align"]).toBe("baseline");
			expect(props.width).toBe(width);
			expect(props.height).toBe(height);
			expect(runs(props), selector).toBe(count);
		}
		// The palette's mark keeps the space the glyph had before it.
		expect(
			rule(
				`${P} .classicyHyperCardPaletteEntry.selected .classicyHyperCardPaletteEntryMark::before`,
			).props.content,
		).toBe('" "');
		// The gutter is one line of the title's font, so the mark meets its
		// baseline.
		expect(rule(`${P} .classicyMenuItemCheck`).props.display).toBe("block");
	});

	// Story 0225-ci7, fix rounds 2 and 3: Platinum's checkbox is HIGOS8
	// Figure 2-8 (1997, p.28, resources/Apple_HIGOS8_1997_Guidelines.pdf),
	// pixel for pixel, as Mac OS 8.5 draws it at rest (resources/screenshots/
	// mac-os-8.5/date-time/85-clock-options.png) and 8.1 pressed
	// (mac-os-8.1/platinum-81-finder-preferences-pressed-*.png): the box at rest,
	// pressed and dimmed, and its check, mixed dash and X. The figure's
	// boxes, row by row in gray levels (its inline images 9 to 19, decoded
	// from the page's content stream). A mark is every pixel where a marked
	// box differs from the empty box of the same state, the columns past the
	// box (page white elsewhere) included, one pixel up and left: the art's
	// origin is the box's inner corner.
	describe("the checkbox, as Figure 2-8 draws it", () => {
		const FIGURE_2_8 = {
			// Inline image 9.
			empty: [
				"000000000000000000000000",
				"00FFFFFFFFFFFFFFFFFFDD00",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00DD88888888888888888800",
				"000000000000000000000000",
			],
			// Inline image 10.
			emptyPressed: [
				"000000000000000000000000",
				"005555555555555555557700",
				"005577777777777777779900",
				"005577777777777777779900",
				"005577777777777777779900",
				"005577777777777777779900",
				"005577777777777777779900",
				"005577777777777777779900",
				"005577777777777777779900",
				"005577777777777777779900",
				"007799999999999999999900",
				"000000000000000000000000",
			],
			// Inline image 11.
			emptyDimmed: [
				"888888888888888888888888",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"888888888888888888888888",
			],
			// Inline image 13.
			checked: [
				"000000000000000000000000FFFF",
				"00FFFFFFFFFFFFFFFFFFDD0000FF",
				"00FFDDDDDDDDDDDDDDDD000077AA",
				"00FFDDDDDDDDDDDDDD000000AAFF",
				"00FFDDDDDDDDDDDD00005500FFFF",
				"00FF0000DDDDDD0000777700FFFF",
				"00FFDD0000DD000077AA8800FFFF",
				"00FFDDAA00000077AADD8800FFFF",
				"00FFDDDDAA0077AADDDD8800FFFF",
				"00FFDDDDDD77AADDDDDD8800FFFF",
				"00DD88888888888888888800FFFF",
				"000000000000000000000000FFFF",
			],
			// Inline image 12.
			checkedPressed: [
				"000000000000000000000000FFFF",
				"00555555555555555555770000FF",
				"0055777777777777777700005577",
				"00557777777777777700000077FF",
				"005577777777777700004400FFFF",
				"005500007777770000445500FFFF",
				"005577000077000044559900FFFF",
				"005577550000004455779900FFFF",
				"005577775500445577779900FFFF",
				"005577777744557777779900FFFF",
				"007799999999999999999900FFFF",
				"000000000000000000000000FFFF",
			],
			// Inline image 14.
			checkedDimmed: [
				"888888888888888888888888FF",
				"88DDDDDDDDDDDDDDDDDDDD8888",
				"88DDDDDDDDDDDDDDDDDD8888FF",
				"88DDDDDDDDDDDDDDDD888888FF",
				"88DDDDDDDDDDDDDD8888DD88FF",
				"88DD8888DDDDDD8888DDDD88FF",
				"88DDDD8888DD8888DDDDDD88FF",
				"88DDDDDD888888DDDDDDDD88FF",
				"88DDDDDDDD88DDDDDDDDDD88FF",
				"88DDDDDDDDDDDDDDDDDDDD88FF",
				"88DDDDDDDDDDDDDDDDDDDD88FF",
				"888888888888888888888888FF",
			],
			// Inline image 16.
			mixed: [
				"000000000000000000000000",
				"00FFFFFFFFFFFFFFFFFFDD00",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00FFDD000000000000AA8800",
				"00FFDD000000000000AA8800",
				"00FFDDDDAAAAAAAAAAAA8800",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00FFDDDDDDDDDDDDDDDD8800",
				"00DD88888888888888888800",
				"000000000000000000000000",
			],
			// Inline image 15.
			mixedPressed: [
				"000000000000000000000000",
				"005555555555555555557700",
				"005577777777777777779900",
				"005577777777777777779900",
				"005577777777777777779900",
				"005577000000000000559900",
				"005577000000000000559900",
				"005577775555555555559900",
				"005577777777777777779900",
				"005577777777777777779900",
				"007799999999999999999900",
				"000000000000000000000000",
			],
			// Inline image 17.
			mixedDimmed: [
				"888888888888888888888888",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDD888888888888DDDD88",
				"88DDDD888888888888DDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"88DDDDDDDDDDDDDDDDDDDD88",
				"888888888888888888888888",
			],
			// Inline image 19.
			x: [
				"000000000000000000000000",
				"00FFFFFFFFFFFFFFFFFFDD00",
				"00FFDD00DDDDDDDD00DD8800",
				"00FFDD0000DDDD0000778800",
				"00FFDDDD0000000077AA8800",
				"00FFDDDDDD000077AADD8800",
				"00FFDDDD00000000DDDD8800",
				"00FFDD000077AA0000DD8800",
				"00FFDD0077AADDDD00778800",
				"00FFDDDDAADDDDDDDDAA8800",
				"00DD88888888888888888800",
				"000000000000000000000000",
			],
			// Inline image 18.
			xPressed: [
				"000000000000000000000000",
				"005555555555555555557700",
				"005577007777777700779900",
				"005577000077770000449900",
				"005577770000000044559900",
				"005577777700004455779900",
				"005577770000000077779900",
				"005577000044550000779900",
				"005577004455777700449900",
				"005577775577777777559900",
				"007799999999999999999900",
				"000000000000000000000000",
			],
		};
		const ROWS = (rows: string[]) => rows.map((row) => row.match(/../g) ?? []);
		// The mark the figure implies: `marked` over `empty`, past the box
		// only where the figure is not page white.
		const expected = (marked: string[], empty: string[]) => {
			const on = ROWS(marked);
			const off = ROWS(empty);
			const art = new Map<string, string>();
			for (const [y, row] of on.entries())
				for (const [x, level] of row.entries()) {
					const past = x >= off[y].length;
					if (past ? level !== "FF" : level !== off[y][x])
						art.set(`${x - 1},${y - 1}`, level);
				}
			return art;
		};
		// The token each figure level is drawn in.
		const INK: Record<string, string> = {
			"00": "var(--color-black)",
			FF: "var(--color-white)",
			DD: "var(--color-system-02)",
			"44": "var(--package-color-gray-ramp-step4, var(--color-system-06))",
			"55": "var(--package-color-gray-ramp-step5, var(--color-system-06))",
			"77": "var(--package-color-gray-ramp-step7, var(--color-system-05))",
			"88": "var(--package-color-gray-ramp-step8, var(--color-system-05))",
			"99": "var(--package-color-gray-ramp-step9, var(--color-system-04))",
			AA: "var(--package-color-gray-ramp-step-a, var(--color-system-04))",
		};
		const grid = (n: string) => {
			if (n === "0") return 0;
			if (n === "var(--checkbox-pixel)") return 1;
			const m = n.match(/^calc\(var\(--checkbox-pixel\) \* (\d+)\)$/);
			if (!m) throw new Error(`not a grid length: ${n}`);
			return Number(m[1]);
		};
		// Arithmetic over numbers, `+ - * /` and parentheses: a `calc()`
		// with its variables put in.
		const evaluate = (text: string): number => {
			const tokens = text.match(/\d+(?:\.\d+)?|[-+*/()]/g) ?? [];
			let at = 0;
			const factor = (): number => {
				const token = tokens[at++];
				if (token === "(") {
					const value = sum();
					at++;
					return value;
				}
				if (token === "-") return -factor();
				return Number(token);
			};
			const product = (): number => {
				let value = factor();
				while (tokens[at] === "*" || tokens[at] === "/")
					value = tokens[at++] === "*" ? value * factor() : value / factor();
				return value;
			};
			const sum = (): number => {
				let value = product();
				while (tokens[at] === "+" || tokens[at] === "-")
					value = tokens[at++] === "+" ? value + product() : value - product();
				return value;
			};
			return sum();
		};
		// A length of the box's bevel at a control size `c` and a frame width
		// `b` (the theme's `window.controlSize` and `window.borderSize`, CSS
		// pixels), `100%` being the padding box's side.
		const metricLength = (c: number, b: number) => (expr: string) => {
			const text = expr
				.replaceAll("var(--window-border-size)", String(b))
				.replaceAll("var(--control-frame-width)", String(b * 2))
				.replace(/(\d+(?:\.\d+)?)%/g, (_all, n: string) =>
					String((Number(n) / 100) * (c - b * 2)),
				)
				.replace(/^calc/, "");
			if (!/^[\d\s.+\-*/()]+$/.test(text))
				throw new Error(`not a box length: ${expr}`);
			return evaluate(text);
		};
		// A CSS value's space-separated words, parentheses kept whole.
		const words = (value: string) => {
			const out: string[] = [];
			let depth = 0;
			let word = "";
			for (const ch of value.trim()) {
				if (ch === "(") depth++;
				if (ch === ")") depth--;
				if (ch === " " && depth === 0) {
					if (word) out.push(word);
					word = "";
				} else word += ch;
			}
			if (word) out.push(word);
			return out;
		};
		// A background's pixel layers, by ink (`linear-gradient(ink, ink) x
		// y / w h no-repeat`, the position two values or edge-offset pairs
		// against a padding box `side` long), and the color under them.
		const decode = (background: string, length = grid, side = 0) => {
			const art = new Map<string, string>();
			let color: string | undefined;
			for (const layer of background.split(" no-repeat")) {
				const text = layer.replace(/^,\s*/, "");
				if (!text) continue;
				if (!text.startsWith("linear-gradient(")) {
					color = text;
					continue;
				}
				let depth = 0;
				let close = -1;
				for (let i = "linear-gradient".length; i < text.length; i++) {
					if (text[i] === "(") depth++;
					else if (text[i] === ")" && --depth === 0) {
						close = i;
						break;
					}
				}
				const inks = text.slice("linear-gradient(".length, close);
				const ink = inks.slice(0, (inks.length - 2) / 2);
				expect(inks).toBe(`${ink}, ${ink}`);
				const [place, size] = text
					.slice(close + 1)
					.trim()
					.split(/\s*\/\s*/);
				const [w, h] = words(size).map(length);
				const at = words(place);
				const edge = (name: string, offset: string, extent: number) =>
					name === "right" || name === "bottom"
						? side - extent - length(offset)
						: length(offset);
				const [x, y] =
					at.length === 4
						? [edge(at[0], at[1], w), edge(at[2], at[3], h)]
						: at.map(length);
				for (let dy = 0; dy < h; dy++)
					for (let dx = 0; dx < w; dx++) {
						const key = `${x + dx},${y + dy}`;
						expect(art.has(key), key).toBe(false);
						art.set(key, ink);
					}
			}
			return { art, color };
		};
		const asInks = (art: Map<string, string>) =>
			new Map([...art].map(([key, level]) => [key, INK[level]]));
		// The box a rule draws at a control size `c` and a frame width `b`
		// (Figure 2-8's 12 and 1 by default): its frame, then the padding
		// box's layers over its face color.
		const box = (frame: string, background: string, c = 12, b = 1) => {
			const { art, color } = decode(background, metricLength(c, b), c - b * 2);
			const rows: string[][] = [];
			for (let y = 0; y < c; y++) {
				const row: string[] = [];
				for (let x = 0; x < c; x++)
					row.push(
						x < b || y < b || x >= c - b || y >= c - b
							? frame
							: (art.get(`${x - b},${y - b}`) ?? String(color)),
					);
				rows.push(row);
			}
			return rows;
		};
		// Figure 2-8's bevel at any size: a frame `b` wide, then bands `b`
		// wide inside it, the highlight's along the top (short of the top
		// right corner) and the left (between the corners), the shadow's
		// along the right (below the top right corner) and the bottom
		// (between the corners), the corners left to the face.
		const bevelModel = (
			c: number,
			b: number,
			[frame, light, dark, face]: string[],
		) => {
			const side = c - b * 2;
			const rows: string[][] = [];
			for (let y = 0; y < c; y++) {
				const row: string[] = [];
				for (let x = 0; x < c; x++) {
					const [u, v] = [x - b, y - b];
					row.push(
						x < b || y < b || x >= c - b || y >= c - b
							? frame
							: (v < b && u < side - b) || (u < b && v >= b && v < side - b)
								? light
								: (u >= side - b && v >= b) ||
										(v >= side - b && u >= b && u < side - b)
									? dark
									: face,
					);
				}
				rows.push(row);
			}
			return rows;
		};
		const figureBox = (rows: string[], frame: string) =>
			ROWS(rows).map((row, y) =>
				row
					.slice(0, 12)
					.map((level, x) =>
						x === 0 || y === 0 || x === 11 || y === 11 ? frame : INK[level],
					),
			);
		// Mac OS 8.5 draws the figure's boxes at rest: Date & Time's Clock
		// Options, "Display the time with seconds" (empty) and "Append AM/PM
		// to the time" (checked). Mac OS 8.1 draws them held down by their
		// labels: Finder Preferences' "Simple Finder" (empty) and
		// "Spring-loaded folders" (checked), read back through the emulator's
		// display colors (resources/README.md); no 8.5 capture holds a box
		// pressed. Each equals the figure's, the window face (#DDDDDD) where
		// the figure's page is white.
		it("is what Mac OS 8.5 draws at rest and 8.1 pressed", () => {
			const SHOTS = path.resolve(PLATINUM_SRC, "../resources/screenshots");
			// The 8.1 emulator's gray for each of the figure's.
			const DISPLAY = new Map<number, string>([
				[0x00, "00"],
				[0xff, "FF"],
				[0xe7, "DD"],
				[0xa5, "88"],
				[0xc0, "AA"],
				[0xb3, "99"],
				[0x96, "77"],
				[0x77, "55"],
				[0x66, "44"],
			]);
			// 8.5's captures are true color: a gray is its own.
			const shown = (file: string, red: number) =>
				file.startsWith("mac-os-8.5/")
					? red.toString(16).padStart(2, "0").toUpperCase()
					: (DISPLAY.get(red) ?? "??");
			const capture = (file: string, x0: number, y0: number, w: number) => {
				const png = PNG.sync.read(readFileSync(path.join(SHOTS, file)));
				const rows: string[] = [];
				for (let y = y0; y < y0 + 12; y++) {
					let row = "";
					for (let x = x0; x < x0 + w; x++) {
						const at = (y * png.width + x) * 4;
						const [red, green, blue] = png.data.subarray(at, at + 3);
						// Every pixel of a box is gray: a tint is a mismatch,
						// never read by its red channel alone.
						row += green === red && blue === red ? shown(file, red) : "!!";
					}
					rows.push(row);
				}
				return rows;
			};
			const onFace = (rows: string[], w: number) =>
				rows.map((row) =>
					row
						.padEnd(w * 2, "F")
						.replace(/(..)/g, (pair, _p, at: number) =>
							at >= 24 && pair === "FF" ? "DD" : pair,
						),
				);
			const cases: [string, number, number, string[], number][] = [
				[
					"mac-os-8.5/date-time/85-clock-options.png",
					84,
					100,
					FIGURE_2_8.empty,
					12,
				],
				[
					"mac-os-8.5/date-time/85-clock-options.png",
					84,
					120,
					FIGURE_2_8.checked,
					14,
				],
				[
					"mac-os-8.1/platinum-81-finder-preferences-pressed-empty.png",
					154,
					84,
					FIGURE_2_8.emptyPressed,
					12,
				],
				[
					"mac-os-8.1/platinum-81-finder-preferences-pressed-checked.png",
					154,
					128,
					FIGURE_2_8.checkedPressed,
					14,
				],
			];
			for (const [file, x, y, figure, w] of cases)
				expect(capture(file, x, y, w), `${file} ${y}`).toEqual(
					onFace(figure, w),
				);
		});

		const CB = `${P} .classicyCheckbox`;
		const FRAME = "var(--color-window-border)";
		const DIMMED_FRAME = INK["88"];

		it("draws the empty box at rest, pressed and dimmed, with no shadow outside it", () => {
			const rest = rule(CB).props;
			expect(rest.border).toBe(
				"var(--window-border-size) solid var(--color-window-border)",
			);
			expect(rest["box-shadow"]).toBeUndefined();
			expect(rest["border-radius"]).toBe("0");
			expect(FIGURE_2_8.empty[0]).toBe("00".repeat(12));
			expect(box(FRAME, rest.background)).toEqual(
				figureBox(FIGURE_2_8.empty, FRAME),
			);
			expect(box(FRAME, rule(`${CB}:active`).props.background)).toEqual(
				figureBox(FIGURE_2_8.emptyPressed, FRAME),
			);
			const dimmed = rule(`${CB}:disabled, ${CB}:disabled:active`).props;
			expect(dimmed["border-color"]).toBe(DIMMED_FRAME);
			expect(FIGURE_2_8.emptyDimmed[0]).toBe("88".repeat(12));
			expect(box(DIMMED_FRAME, dimmed.background)).toEqual(
				figureBox(FIGURE_2_8.emptyDimmed, DIMMED_FRAME),
			);
			// No package rule anywhere gives the box a shadow.
			expect(flat).not.toMatch(/\.classicyCheckbox[^{]*\{[^}]*box-shadow/);
		});

		// Re-review 2, C1: the box is the theme's `window.controlSize` square
		// in a `window.borderSize` frame, both editable; the bevel follows
		// them, Figure 2-8's at the default metrics.
		it("draws the bevel from the box's metrics, the figure's at the default ones", () => {
			const REST = [FRAME, INK.FF, INK["88"], INK.DD];
			const PRESSED = [FRAME, INK["55"], INK["99"], INK["77"]];
			expect(bevelModel(12, 1, REST)).toEqual(
				figureBox(FIGURE_2_8.empty, FRAME),
			);
			expect(bevelModel(12, 1, PRESSED)).toEqual(
				figureBox(FIGURE_2_8.emptyPressed, FRAME),
			);
			const rest = rule(CB).props.background;
			const pressed = rule(`${CB}:active`).props.background;
			const dimmed = rule(`${CB}:disabled, ${CB}:disabled:active`).props
				.background;
			for (const [c, b] of [
				[12, 1],
				[16, 1],
				[12, 2],
				[20, 3],
				[13, 1],
			]) {
				expect(box(FRAME, rest, c, b), `${c}/${b}`).toEqual(
					bevelModel(c, b, REST),
				);
				expect(box(FRAME, pressed, c, b), `${c}/${b} pressed`).toEqual(
					bevelModel(c, b, PRESSED),
				);
				const flat = box(DIMMED_FRAME, dimmed, c, b).flat();
				expect(new Set(flat)).toEqual(new Set([DIMMED_FRAME, INK.DD]));
			}
		});

		const MARKS = `${CB}:checked::after, ${CB}.mixed::after`;
		const CHECK = `${CB}:checked:not(.mixed):not(.classicyCheckboxX)`;
		const X = `${CB}.classicyCheckboxX:checked:not(.mixed)`;
		const MIXED = `${CB}.mixed`;
		const art = (selector: string) =>
			decode(rule(selector).props.background).art;

		it("places every mark in one box from the inner corner, past the box's right side", () => {
			const { props } = rule(MARKS);
			expect(props.content).toBe('""');
			expect(props.display).toBe("block");
			expect(props.width).toBe("calc(var(--checkbox-pixel) * 13)");
			expect(props.height).toBe("calc(var(--checkbox-pixel) * 9)");
		});

		it("draws the check at rest, pressed and dimmed", () => {
			const rest = expected(FIGURE_2_8.checked, FIGURE_2_8.empty);
			expect(rest.size).toBe(34);
			expect(art(`${CHECK}::after`)).toEqual(asInks(rest));
			expect(art(`${CHECK}:active::after`)).toEqual(
				asInks(expected(FIGURE_2_8.checkedPressed, FIGURE_2_8.emptyPressed)),
			);
			expect(art(`${CHECK}:disabled::after`)).toEqual(
				asInks(expected(FIGURE_2_8.checkedDimmed, FIGURE_2_8.emptyDimmed)),
			);
		});

		it("draws the mixed dash at rest, pressed and dimmed", () => {
			expect(art(`${MIXED}::after`)).toEqual(
				asInks(expected(FIGURE_2_8.mixed, FIGURE_2_8.empty)),
			);
			expect(art(`${MIXED}:active::after`)).toEqual(
				asInks(expected(FIGURE_2_8.mixedPressed, FIGURE_2_8.emptyPressed)),
			);
			expect(art(`${MIXED}:disabled::after`)).toEqual(
				asInks(expected(FIGURE_2_8.mixedDimmed, FIGURE_2_8.emptyDimmed)),
			);
		});

		// The figure prints its dimmed X only at another size (14 x 15), and
		// draws every dimmed mark it prints at the box's size as the mark's
		// black pixels alone, in #888888: so is the dimmed X.
		it("draws the X at rest and pressed, and dimmed by the figure's rule", () => {
			const rest = expected(FIGURE_2_8.x, FIGURE_2_8.empty);
			expect(art(`${X}::after`)).toEqual(asInks(rest));
			expect(art(`${X}:active::after`)).toEqual(
				asInks(expected(FIGURE_2_8.xPressed, FIGURE_2_8.emptyPressed)),
			);
			const blackIn88 = (marked: Map<string, string>) =>
				new Map(
					[...marked]
						.filter(([, level]) => level === "00")
						.map(([key]) => [key, "88"]),
				);
			for (const [marked, dimmed] of [
				[FIGURE_2_8.checked, FIGURE_2_8.checkedDimmed],
				[FIGURE_2_8.mixed, FIGURE_2_8.mixedDimmed],
			])
				expect(expected(dimmed, FIGURE_2_8.emptyDimmed)).toEqual(
					blackIn88(expected(marked, FIGURE_2_8.empty)),
				);
			expect(art(`${X}:disabled::after`)).toEqual(asInks(blackIn88(rest)));
		});

		// HIGOS8 p.66: keyboard focus, and its ring, belong to the edit text
		// fields and lists that take keystrokes; a click on a checkbox shows
		// nothing. The browser's keyboard focus gets a ring clear of the
		// check's two columns past the box.
		it("shows no focus ring for a click, and keeps the check clear of the keyboard's", () => {
			expect(flat).not.toContain(`\n${CB}:focus {`);
			const ring = rule(`${CB}:focus-visible`).props;
			expect(ring.outline).toBe(
				"var(--color-outline) solid var(--control-frame-width)",
			);
			expect(ring["outline-offset"]).toBe("calc(var(--checkbox-pixel) * 2)");
			const overhang = Math.max(
				...[...expected(FIGURE_2_8.checked, FIGURE_2_8.empty).keys()].map(
					(key) => Number(key.split(",")[0]) + 1,
				),
			);
			expect(overhang - 11).toBe(2);
		});
	});

	// Story 0228-e9l: the Mac OS 8.1 Finder's selection rectangle, a two-
	// pixel frame of the 50% checker drawn in XOR, its white cells (inverted
	// to black over white) at the desktop's odd x + y, laid from the corner
	// the core publishes on the part.
	it("draws the selection rectangle as a two-pixel XOR checker frame", () => {
		const marquee = rule(`${P} [data-classicy-part=selection-marquee]`).props;
		expect(marquee.padding).toBe("var(--selection-marquee-width)");
		expect(marquee.background).toBe(
			"conic-gradient(var(--color-white) 0 25%, transparent 0 50%, var(--color-white) 0 75%, transparent 0)",
		);
		expect(marquee["background-position"]).toBe(
			"var(--classicy-pattern-origin-x) var(--classicy-pattern-origin-y)",
		);
		expect(marquee["background-size"]).toBe(
			"var(--selection-marquee-tile-size) var(--selection-marquee-tile-size)",
		);
		expect(marquee["mask-composite"]).toBe("exclude");
		expect(marquee["mix-blend-mode"]).toBe("difference");
		expect(readPlatinum("platinum.json")).toMatch(
			/"selectionMarquee": \{\s*"width": 2,\s*"tileSize": 2\s*\}/,
		);
	});

	// Story 0230-n6c: the Mac OS 8.1 Finder's zoom rectangles, the selection
	// rectangle's two-pixel XOR checker frame, laid from the desktop's
	// corner the core publishes on each rectangle; the path and pace are
	// 8.1's (six steps nearest the window of 11, each 140% of the last, one
	// a tick, all kept).
	it("draws the zoom rectangles as a two-pixel XOR checker frame", () => {
		const zoom = rule(`${P} [data-classicy-part=zoom-rect]`).props;
		expect(zoom.padding).toBe("var(--zoom-rects-width)");
		expect(zoom.background).toBe(
			"conic-gradient(var(--color-white) 0 25%, transparent 0 50%, var(--color-white) 0 75%, transparent 0)",
		);
		expect(zoom["background-position"]).toBe(
			"var(--classicy-pattern-origin-x) var(--classicy-pattern-origin-y)",
		);
		expect(zoom["background-size"]).toBe(
			"var(--zoom-rects-tile-size) var(--zoom-rects-tile-size)",
		);
		expect(zoom["mask-composite"]).toBe("exclude");
		expect(zoom["mix-blend-mode"]).toBe("difference");
		expect(
			JSON.parse(readPlatinum("platinum.json")).defaults.measurements.zoomRects,
		).toEqual({
			enabled: 1,
			steps: 11,
			growthPercent: 140,
			firstStep: 5,
			trail: 0,
			rate: 60,
			width: 2,
			tileSize: 2,
		});
	});

	// The window-core track's round 3: Mac OS 8.5's DragWindow draws a band
	// two pixels wide of the 50% checker in XOR just inside the window's
	// frame and shadow (8.1 drew one pixel), and GrowWindow a one-pixel grow
	// image: the new frame, and the content region notched around the grow
	// box, the content's and the box's frames cancelling in XOR where they
	// meet. The grow image's root draws its frame on `::before`, so the
	// parts inside it are not masked with it, and lays its group over the
	// desktop in XOR.
	it("draws the drag outline as a two-pixel XOR checker band and the grow image in one pixel", () => {
		const drag = rule(`${P} [data-classicy-part=drag-outline]`).props;
		expect(drag.padding).toBe("var(--drag-outline-width)");
		expect(drag["background-size"]).toBe(
			"var(--drag-outline-tile-size) var(--drag-outline-tile-size)",
		);
		expect(drag["background-position"]).toBe(
			"var(--classicy-pattern-origin-x) var(--classicy-pattern-origin-y)",
		);
		expect(drag["mask-composite"]).toBe("exclude");
		expect(drag["mix-blend-mode"]).toBe("difference");
		expect(rule(`${P} [data-classicy-part=grow-outline]`).props).toEqual({
			"mix-blend-mode": "difference",
		});
		const frame = rule(`${P} [data-classicy-part=grow-outline]::before`).props;
		expect(frame.padding).toBe("var(--grow-outline-width)");
		expect(frame.inset).toBe("0");
		const parts = rule(
			`${P} [data-classicy-part=grow-outline-content], ${P} [data-classicy-part=grow-outline-grow-box]`,
		).props;
		expect(parts.padding).toBe("var(--grow-outline-width)");
		expect(parts["mix-blend-mode"]).toBe("difference");
		const m = JSON.parse(readPlatinum("platinum.json")).defaults.measurements;
		expect(m.dragOutline).toEqual({ width: 2, tileSize: 2 });
		expect(m.growOutline).toEqual({ width: 1, tileSize: 2 });
	});

	it("scopes the desktop scrollbars", () => {
		expect(flat).toContain(`${P} *::-webkit-scrollbar {`);
		expect(flat).toContain(`${P}.classicyDesktopSplitArrows`);
	});

	it("scopes the menu frame", () => {
		expect(flat).toContain(
			`${P} .classicyContextSubMenu .classicySeparatorHorizontal {`,
		);
		expect(rule(`${P} .classicySubMenu`).props.border).toBe(
			"var(--menu-frame-border-width) solid var(--color-black)",
		);
	});

	// I 3.2: the chosen item's flash is Platinum's; the MenuItem press hook
	// adds the class. The keyframes sit in the package layer, unscoped (a
	// @keyframes has no selector), and leave the base sheet.
	it("scopes the menu item flash and carries its keyframes", () => {
		const flash = rule(`${P} .classicyMenuItemFlash`).props;
		expect(flash["animation-name"]).toBe("classicyMenuItemFlashKeyframes");
		expect(flash["animation-duration"]).toBe("0.25s");
		expect(flash["animation-iteration-count"]).toBe("1");
		expect(flash["animation-timing-function"]).toBe("steps(1, end)");
		const keyframes = flat.slice(
			flat.indexOf("@keyframes classicyMenuItemFlashKeyframes {"),
		);
		expect(keyframes.length).toBeLessThan(flat.length);
		for (const step of ["0%", "20%", "40%", "60%", "80%", "100%"])
			expect(keyframes).toContain(`\n${step} {\n`);
		expect(
			read("SystemFolder/SystemResources/Menu/ClassicyMenu.scss"),
		).not.toMatch(/classicyMenuItemFlash/);
	});

	// R15: a base override that beat a moved declaration moves with it, after
	// it, so it still wins from inside the package layer.
	it("keeps every override of the moved window look after what it overrides", () => {
		const winsOver = (
			winner: string,
			loser: string,
			prop: string,
			value: string,
		) => {
			const w = rule(`${P} ${winner}`);
			expect(w.props[prop], winner).toBe(value);
			expect(w.at, `${winner} follows ${loser}`).toBeGreaterThan(
				rule(`${P} ${loser}`).at,
			);
		};
		// P2: the dotted drag/resize outline. (P1, the error border color, is
		// gone: the fixed alert's border is black, as Mac OS 8.1 draws it,
		// HIGOS8 p.62, Figure 3-5; story 0236-2f8.)
		// Every window's, the floating window's, the Application Switcher
		// palette's (three classes) and an inactive window's (four) included:
		// the outline rule names the class four times and comes after them.
		const outline =
			".classicyWindow.classicyWindow.classicyWindow.classicyWindow.dragging, " +
			`${P} .classicyWindow.classicyWindow.classicyWindow.classicyWindow.classicyWindowResizing`;
		// The specificity of a compound selector, read from its text: ids,
		// then classes, attributes and pseudo-classes, then types (no
		// :not()/:is() here; `:where()` counts nothing).
		const selectorSpecificity = (
			selector: string,
		): [number, number, number] => {
			const bare = selector.replace(/:where\([^)]*\)/g, "");
			return [
				(bare.match(/#[\w-]+/g) ?? []).length,
				(bare.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) ?? []).length,
				(bare.match(/(?:^|[\s>+~])[a-z][\w-]*/g) ?? []).length,
			];
		};
		const beats = (a: [number, number, number], b: [number, number, number]) =>
			a[0] !== b[0] ? a[0] > b[0] : a[1] !== b[1] ? a[1] > b[1] : a[2] > b[2];
		const outlineSpecificity = selectorSpecificity(
			`${P} .classicyWindow.classicyWindow.classicyWindow.classicyWindow.dragging`,
		);
		for (const loser of [
			".classicyWindow",
			".classicyWindow.classicyWindowUtility",
			".classicyWindow.classicyWindowUtility.classicyWindowUtilityTitled",
			".classicyWindow.classicyWindowUtility.classicyApplicationSwitcherPalette",
			".classicyWindow.classicyWindow.classicyWindow.inactive",
		] as const) {
			// Specificity decides (the palette's partial comes later in the
			// sheet): the outline's selector, computed from its text, beats
			// every root rule's.
			const props = rule(`${P} ${outline}`).props;
			expect(props["box-shadow"]).toBe("none");
			expect(props["background-color"]).toBe("transparent");
			expect(props.border).toBe(
				"var(--control-padding-tight) dotted var(--color-black)",
			);
			expect(rule(`${P} ${loser}`).props, loser).toBeDefined();
			expect(
				beats(outlineSpecificity, selectorSpecificity(`${P} ${loser}`)),
				loser,
			).toBe(true);
		}
		// The frame's corner squares go too.
		expect(
			rule(
				`${P} .classicyWindow.classicyWindow.classicyWindow.classicyWindow.dragging::before, ${P} .classicyWindow.classicyWindow.classicyWindow.classicyWindow.dragging::after, ${P} .classicyWindow.classicyWindow.classicyWindow.classicyWindow.classicyWindowResizing::before, ${P} .classicyWindow.classicyWindow.classicyWindow.classicyWindow.classicyWindowResizing::after`,
			).props.content,
		).toBe("none");
		// P5, P6, P7: dimmed and list parts drop their bevels.
		winsOver(
			".classicyWindow .classicyWindowResizerDimmed",
			".classicyWindow .classicyWindowResizer",
			"background-image",
			"none",
		);
		winsOver(
			".classicyWindow .classicyWindowContentsDimmed",
			".classicyWindow .classicyWindowContents",
			"box-shadow",
			"none",
		);
		winsOver(
			".classicyWindow .classicyWindowContentsDimmed",
			".classicyWindow .classicyWindowContentsModal",
			"box-shadow",
			"none",
		);
		winsOver(
			".classicyWindowHeader.classicyWindowHeaderList",
			".classicyWindowHeader",
			"border-bottom",
			"none",
		);
		winsOver(
			".classicyWindowHeaderDimmed",
			".classicyWindowHeader",
			"box-shadow",
			"none",
		);
		// The title bar keeps no border under the dimmed-header class too.
		expect(
			rule(`${P} .classicyWindow .classicyWindowTitleBar`).props.border,
		).toBe("none");
		// P3, P4: the floating window's bands draw its dots over the active
		// stripes (ClassicyWindow.art.test.ts has the rest of the bands).
		const utility = `${P} .classicyWindow.classicyWindowUtility > .classicyWindowTitleBar .classicyWindowTitle`;
		const active = `${P} :where(.classicyWindow).active .classicyWindowTitleBar .classicyWindowTitle`;
		// Specificity decides, not source order (the active group comes
		// last): the windoid's bands outrank it, (0,7,0) against (0,6,0) with
		// the root prefix. (ids, classes/attributes/pseudo-classes,
		// types/pseudo-elements); `:where()` counts nothing.
		const specificity = (selector: string) => {
			const s = selector.replace(/:where\([^)]*\)/g, "");
			return [
				(s.match(/#[\w-]+/g) ?? []).length,
				(s.match(/\.[\w-]+|\[[^\]]*\]|(?<!:):(?!:)[\w-]+/g) ?? []).length,
				(s.match(/::[\w-]+|(?:^|[\s>+~])[a-z][\w-]*/gi) ?? []).length,
			];
		};
		const BANDS = [
			".classicyWindowTitleLeft",
			".classicyWindowTitleRight",
			".classicyWindowTitleCenter",
		];
		const dots = rule(BANDS.map((band) => `${utility} ${band}`).join(", "));
		expect(dots.props["background-image"]).toContain(
			"var(--classicy-art-window-utility-texture)",
		);
		for (const band of BANDS) {
			expect(specificity(`${utility} ${band}`), band).toEqual([0, 7, 0]);
			expect(specificity(`${active} ${band}`), band).toEqual([0, 6, 0]);
		}
		const activeBands = rule(
			stripeBands(`${P} :where(.classicyWindow).active`),
		);
		expect(activeBands.props.background).toContain(
			"var(--classicy-art-window-stripes) ",
		);
		// The movable alert draws Mac OS 8.5's bar (_Alert.scss, the shell
		// track): one-row gradients, not the stripes' art. (The fixed alert, a
		// red window, has no title bar under Platinum, so no stripes: story
		// 0236-2f8.)
		expect(
			rule(
				[
					".classicyWindowTitleCenter",
					".classicyWindowTitleLeft",
					".classicyWindowTitleRight",
				]
					.map(
						(band) =>
							`${P} .classicyWindow.classicyAlertMovableWindow > .classicyWindowTitleBar .classicyWindowTitle ${band}`,
					)
					.join(", "),
			).props["background-size"],
		).toBe(
			"calc(100% - var(--window-border-size)) calc(var(--window-border-size) + var(--window-border-size))",
		);
		expect(flat).not.toContain(
			`${P} .classicyWindowRed .classicyWindowTitleBar`,
		);
		expect(
			rule(stripeBands(`${P} .classicyWindowFrame`)).props.background,
		).toBe(activeBands.props.background);
		// The control boxes are Mac OS 8.1's (windowChrome.css.test.ts lays
		// them on the 8.1 and 8.5 captures): the package sizes its box, an
		// eleven-pixel frame a control size less a border, and its wrapper,
		// a control size, inside the base's layout (the parts' order and
		// gaps); a box draws its registered face with its glyph's lines over
		// it, and no pseudo-element (the base's two layers are not drawn).
		const bar = `${P} .classicyWindow .classicyWindowTitleBar`;
		const sizes = rule(
			`${bar} .classicyWindowCloseBox, ${bar} .classicyWindowZoomBox, ${bar} .classicyWindowCollapseBox`,
		).props;
		expect(sizes.width).toBe(
			"calc(var(--window-control-size) - var(--window-border-size))",
		);
		expect(sizes.height).toBe(sizes.width);
		expect(rule(`${bar} .classicyWindowControlBox`).props.width).toBe(
			"var(--window-control-size)",
		);
		for (const box of ["CloseBox", "ZoomBox", "CollapseBox"]) {
			const own = rule(`${bar} .classicyWindow${box}`).props;
			expect(own.background, box).toMatch(
				/var\(--classicy-art-window-dither\) 0 0 \/ 100% 100% no-repeat$/,
			);
			expect(
				rule(
					`${bar} .classicyWindow${box}::before, ${bar} .classicyWindow${box}::after`,
				).props.content,
			).toBe("none");
			expect(
				rule(`${bar} .classicyWindow${box}:active`).props["background-image"],
			).toMatch(/var\(--classicy-art-window-control-box-pressed\)$/);
		}
		const boxRules = [
			...flat.matchAll(/\n([^\n{}@][^\n{}]*) \{\n([^}]*)\}/g),
		].filter(([, selectors]) =>
			/classicyWindow(Close|Zoom|Collapse)Box/.test(selectors),
		);
		expect(boxRules.length).toBeGreaterThan(0);
		for (const [, selectors, body] of boxRules)
			expect(body, selectors).not.toMatch(/(^|\n)(top|position|display):/);
	});

	// A floating window (HIGOS8 Figure 5-4, Mac OS 8.1's About Help): one
	// shared look (`platinum-windoid`), and with a title (`utilityTitle`) the
	// bar a row taller above and below its boxes, the title in the small
	// font, bold (Mac OS 8.5's palette). A hidden application's icon in the
	// palette is dimmed as in the Application menu, for an icon a canvas
	// cannot read. (windowChrome.css.test.ts compares the pixels.)
	it("draws a floating window's frame and bar, a titled one's a row taller", () => {
		const px = "var(--window-border-size)";
		const windoid = `${P} .classicyWindow.classicyWindowUtility`;
		const frame = rule(windoid);
		expect(frame.props.padding).toBe(px);
		expect(frame.props.border).toBe(`${px} solid var(--color-black)`);
		expect(frame.props["box-shadow"]).toBe(
			`inset ${px} ${px} 0 0 var(--color-white), inset calc(${px} * -1) calc(${px} * -1) 0 0 var(--package-color-gray-ramp-step9, var(--color-system-04)), calc(${px} + ${px}) ${px} 0 calc(${px} * -1) var(--color-black), ${px} calc(${px} + ${px}) 0 calc(${px} * -1) var(--color-black), calc(${px} + ${px}) calc(${px} + ${px}) 0 calc(${px} * -1) var(--color-black)`,
		);
		expect(rule(`${windoid} > .classicyWindowTitleBar`).props.height).toBe(
			"var(--window-utility-title-bar-height)",
		);
		expect(rule(`${windoid}.collapsed`).props.height).toBe(
			"var(--window-utility-title-bar-height)",
		);
		expect(rule(`${windoid} > .classicyWindowContents`).props.height).toBe(
			"calc(100% - var(--window-utility-title-bar-height) - var(--control-bevel-lg))",
		);
		const titled = `${windoid}.classicyWindowUtilityTitled`;
		const tall = `calc(var(--window-utility-title-bar-height) + ${px} + ${px})`;
		const titledBar = rule(`${titled} > .classicyWindowTitleBar`);
		expect(titledBar.props.height).toBe(tall);
		expect(titledBar.at).toBeGreaterThan(
			rule(`${windoid} > .classicyWindowTitleBar`).at,
		);
		expect(rule(`${titled}.collapsed`).props.height).toBe(tall);
		const title = rule(
			`${titled} > .classicyWindowTitleBar .classicyWindowTitleText`,
		).props;
		// Mac OS 8.5's small emphasized system font, Geneva 10 bold, its
		// one-pixel strike while unsmoothed (re-review finding 6).
		expect(title["font-family"]).toBe(
			"var(--ui-font-chrome-small, var(--body-font)), sans-serif",
		);
		expect(title["font-size"]).toBe("var(--chrome-text-small-font-size)");
		expect(title["font-weight"]).toBe("bold");
		expect(title["-webkit-font-smoothing"]).toBe(
			"var(--ui-font-chrome-small-smoothing, antialiased)",
		);
		expect(title["will-change"]).toBe("transform");
		expect(
			rule(
				`${P} .classicyDesktopMenuAppHidden > p > img:not(.classicyIconDimmedImage), ${P} .classicyApplicationSwitcherHidden .classicyApplicationSwitcherIcon:not(.classicyIconDimmedImage)`,
			).props.opacity,
		).toBe("0.42");
	});

	// The Application Switcher's palette as Mac OS 8.5 draws it
	// (`resources/screenshots/mac-os-8.5/platinum-85-switcher-palette.png`,
	// review M8 of story 0231-8c6): the floating window's frame and bar
	// (`platinum-windoid`), the bar a row taller above and below the boxes
	// and its dots' shade #777777 as 8.5 draws them, the title in the small
	// font, bold, and a sunken well of packed buttons with two one-pixel
	// bevels each, the held one darker.
	it("draws the Application Switcher's palette as Mac OS 8.5 does", () => {
		const windoid = `${P} .classicyWindow.classicyWindowUtility`;
		const palette = `${windoid}.classicyApplicationSwitcherPalette`;
		const px = "var(--window-border-size)";
		const gray = (pct: string) =>
			`color-mix(in srgb, var(--color-black), white ${pct})`;
		const frame = rule(palette);
		// The shared frame: every declaration the floating window's.
		expect(frame.props).toEqual(rule(windoid).props);
		// After the floating window's own rules, whose bar it makes taller.
		expect(frame.at).toBeGreaterThan(
			rule(`${windoid}.classicyWindowUtilityTitled`).at,
		);

		const bar = rule(`${palette} > .classicyWindowTitleBar`);
		expect(bar.props.height).toBe(
			`calc(var(--window-utility-title-bar-height) + ${px} + ${px})`,
		);
		const bands = ["Left", "Right", "Center"]
			.map(
				(b) =>
					`${palette} > .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitle${b}`,
			)
			.join(", ");
		// The white pixel is the registered art; the shade, a column a pixel
		// into each cell with the cell's first and last rows covered by the
		// face, is 8.5's #777777.
		const two = `calc(${px} + ${px})`;
		const face = "var(--color-system-03)";
		const cell =
			"var(--window-utility-dot-cell) var(--window-utility-dot-cell)";
		const dots = rule(bands).props;
		expect(dots["background-image"]).toBe(
			[
				`linear-gradient(to bottom, ${face} ${px}, transparent ${px})`,
				"var(--classicy-art-window-utility-texture)",
				`linear-gradient(to bottom, ${face} ${px}, transparent ${px}, transparent ${two}, ${face} ${two})`,
				`linear-gradient(to right, transparent ${px}, var(--package-color-gray-ramp-step7, var(--color-system-05)) ${px}, var(--package-color-gray-ramp-step7, var(--color-system-05)) ${two}, transparent ${two})`,
			].join(", "),
		);
		expect(dots["background-position"]).toBe("right top, 0 0, 0 0, 0 0");
		expect(dots["background-size"]).toBe(
			`${px} var(--window-utility-dot-cell), ${cell}, ${cell}, ${cell}`,
		);
		const title = rule(
			`${palette} > .classicyWindowTitleBar .classicyWindowTitleText`,
		).props;
		// Mac OS 8.5's small emphasized system font, Geneva 10 bold, its
		// one-pixel strike while unsmoothed (re-review finding 6).
		expect(title["font-family"]).toBe(
			"var(--ui-font-chrome-small, var(--body-font)), sans-serif",
		);
		expect(title["font-size"]).toBe("var(--chrome-text-small-font-size)");
		expect(title["font-weight"]).toBe("bold");
		expect(title["-webkit-font-smoothing"]).toBe(
			"var(--ui-font-chrome-small-smoothing, antialiased)",
		);
		expect(title["will-change"]).toBe("transform");
		// The buttons are the contents: the window's own contents box draws
		// nothing of the floating window's groove.
		const ownContents = `\n${palette} > .classicyWindowContents {\n`;
		const last = flat.lastIndexOf(ownContents);
		expect(last).toBeGreaterThan(flat.indexOf(ownContents));
		expect(
			flat
				.slice(last + ownContents.length, flat.indexOf("}", last))
				.trim()
				.split(";\n")
				.map((line) => line.replace(/;$/, "")),
		).toEqual([
			"height: auto",
			"margin: 0",
			"padding: 0",
			"border: 0",
			"box-shadow: none",
			"background: transparent",
		]);

		expect(
			rule(`${palette} .classicyApplicationSwitcherButtons`).props.border,
		).toBe(`${px} solid var(--color-black)`);
		const button = `${palette} .classicyApplicationSwitcherButtons .classicyBevelButton.classicyApplicationSwitcherButton`;
		const bevel = "var(--control-bevel-sm)";
		const bevels = (a: string, b: string, c: string, d: string) =>
			`inset ${px} ${px} 0 0 ${a}, inset calc(${px} * -1) calc(${px} * -1) 0 0 ${b}, inset ${bevel} ${bevel} 0 0 ${c}, inset calc(${bevel} * -1) calc(${bevel} * -1) 0 0 ${d}`;
		expect(rule(button).props["box-shadow"]).toBe(
			bevels(gray("40%"), gray("20%"), "var(--color-white)", gray("53.333%")),
		);
		const held = rule(`${button}.checked, ${button}.pressed`).props;
		expect(held["background-color"]).toBe(gray("53.333%"));
		expect(held["box-shadow"]).toBe(
			bevels(
				gray("6.667%"),
				gray("26.667%"),
				gray("33.333%"),
				"var(--color-system-04)",
			),
		);
	});

	// Integration review G round 3, F4: 8.5's icon is 4 pixels in from the
	// button's edge on every side (`platinum-85-switcher-no-names.png`: a
	// 24 x 24 button, the icon at 4, 4; `-large-icons.png`: 40 x 40), and the
	// name's box 23 pixels in, its first ink at 24 (`-palette.png`).
	it("pads the palette's buttons 4 pixels on every side, the name 23 pixels in", () => {
		const palette = `${P} .classicyWindow.classicyWindowUtility.classicyApplicationSwitcherPalette`;
		const button = `${palette} .classicyApplicationSwitcherButtons .classicyBevelButton.classicyApplicationSwitcherButton`;
		expect(rule(button).props.padding).toBe("var(--control-padding-loose)");
		expect(rule(`${button} .classicyBevelButtonLabel`).props.gap).toBe(
			"calc(var(--control-padding-loose) - var(--window-border-size))",
		);
	});

	// Integration review G round 3, F5: 8.5's palette with names is 158
	// pixels wide whatever the names (150-pixel buttons, in every capture
	// with names), so a named button is never narrower; the knob is Platinum's.
	it("draws named buttons at least 8.5's 150 pixels wide, none without names", () => {
		const palette = `${P} .classicyWindow.classicyWindowUtility.classicyApplicationSwitcherPalette`;
		const named = rule(
			`${palette}:not(.classicyApplicationSwitcherNoNames) .classicyApplicationSwitcherButtons .classicyBevelButton.classicyApplicationSwitcherButton`,
		).props;
		expect(named["min-width"]).toBe(
			"var(--application-switcher-named-button-width)",
		);
		expect(named["box-sizing"]).toBe("border-box");
		expect(
			JSON.parse(readPlatinum("platinum.json")).defaults.measurements
				.applicationSwitcher,
		).toEqual({ namedButtonWidth: 150 });
	});

	// Integration review G round 3, F2: down a column the palette collapses
	// to its bar; across, the base sheet keeps its height and shows its side
	// bar alone, so this rule must not reach a horizontal palette.
	it("collapses only a vertical palette to its bar", () => {
		const palette = `${P} .classicyWindow.classicyWindowUtility.classicyApplicationSwitcherPalette`;
		expect(
			rule(`${palette}.collapsed:not(.classicyApplicationSwitcherHorizontal)`)
				.props.height,
		).toBe(
			"calc(var(--window-utility-title-bar-height) + var(--window-border-size) + var(--window-border-size))",
		);
		expect(() => rule(`${palette}.collapsed`)).toThrow();
	});

	// Integration review G round 7: the floating window's collapsed height
	// (`platinum-windoid`, every `.classicyWindowUtility.collapsed`) is in the
	// package layer, which beats the base sheet's `height: auto` for a
	// horizontal palette whatever its specificity, so collapsed across the
	// palette shrank to its bar's 14 by 14 pixels and its zoom and collapse
	// boxes were cut off. Within the package layer, the `height` that wins on
	// the collapsed palette's root (specificity, then source order) is `auto`
	// across and the bar's height down a column.
	it("keeps a horizontal palette's height when collapsed, over the floating window's collapsed height", () => {
		const winningHeight = (classes: readonly string[]) => {
			const has = new Set(classes);
			// A compound of the root alone: classes, and `:not()` of one class.
			const compound = /^(?:\.[\w-]+|:not\(\.[\w-]+\))+$/;
			let best: { selector: string; at: number; value: string } | undefined;
			const head = /\n([^\n{}@]+) \{\n/g;
			for (let m = head.exec(flat); m; m = head.exec(flat)) {
				const body = flat.slice(
					m.index + m[0].length,
					flat.indexOf("}", m.index),
				);
				const height = body.match(/(?:^|;\n|\n)height: ([^;]+);/);
				if (!height) continue;
				for (const selector of splitSelectorList(m[1])) {
					if (!selector.startsWith(`${P} `)) continue;
					const tail = selector.slice(P.length + 1);
					if (!compound.test(tail)) continue;
					const matches = [...tail.matchAll(/(:not\()?\.([\w-]+)\)?/g)].every(
						([, not, name]) => (not ? !has.has(name) : has.has(name)),
					);
					if (!matches) continue;
					if (!best || compareSpecificity(selector, best.selector) >= 0)
						best = { selector, at: m.index, value: height[1].trim() };
				}
			}
			return best;
		};
		const root = [
			"classicyWindow",
			"classicyWindowUtility",
			"classicyApplicationSwitcherPalette",
			"classicyApplicationSwitcherLargeIcons",
			"collapsed",
		];
		// The floating window's own collapsed rule reaches the palette.
		expect(
			rule(`${P} .classicyWindow.classicyWindowUtility.collapsed`).props.height,
		).toBe("var(--window-utility-title-bar-height)");
		expect(
			winningHeight([
				...root,
				"classicyApplicationSwitcherHorizontal",
				"classicyWindowUtilitySide",
			])?.value,
		).toBe("auto");
		expect(winningHeight(root)?.value).toBe(
			"calc(var(--window-utility-title-bar-height) + var(--window-border-size) + var(--window-border-size))",
		);
	});

	// The palette's windoid rules come later in the sheet, so the side bar's
	// must outrank them.
	it("keeps the side bar's rules above the palette's own windoid rules", () => {
		const own = `${P} .classicyWindow.classicyWindowUtility.classicyApplicationSwitcherPalette > .classicyWindowTitleBar`;
		const side = `${P} .classicyWindow.classicyWindowUtility.classicyWindowUtilitySide.classicyWindowUtilitySide > .classicyWindowTitleBar`;
		expect(rule(own).props["min-height"]).toBeDefined();
		expect(rule(side).props.width).toBe(
			"var(--window-utility-title-bar-height)",
		);
		expect(compareSpecificity(side, own)).toBeGreaterThan(0);
	});

	// The inactive window's scroll-bar rules targeted the window root, which
	// never scrolls (its contents do), and tied the desktop's `& *` rules and
	// lost on order anyway: dead, so removed (0082-lgo d). Nothing styles the
	// root's own scroll bars.
	it("styles no scroll bar of the window root itself", () =>
		expect(flat).not.toMatch(/classicyWindow[^,{]*::-webkit-scrollbar/));

	it("keeps the disabled pop-up fill over the undepressable face (P14)", () =>
		expect(
			rule(`${P} .classicyPopUpMenu.disabled`).props["background-color"],
		).toBe("var(--color-system-01)"));

	// P12 (Firefox only): the desktop's `scrollbar-width: auto` fallback would
	// beat the base tab scroller's `none` from the package layer, so the tab
	// scroller re-asserts it there. Scoped, it is one class above the
	// fallback's `& *` ((0,3,0) vs (0,2,0)): it wins on specificity, and comes
	// after the fallback as well.
	it("hides the tab scroller's scrollbar over the desktop scrollbar fallback", () => {
		const supports = flat.lastIndexOf(
			"@supports not selector(::-webkit-scrollbar)",
		);
		const fallback = flat.indexOf(`, ${P} * {`, supports);
		expect(fallback).toBeGreaterThan(-1);
		expect(rule(`${P}, ${P} *`).props["scrollbar-width"]).toBe("auto");
		// Every package rule that sets the tab scroller's scrollbar-width, by
		// its declaration, whatever its selector.
		const tabRules = [...flat.matchAll(/\n([^\n{}]*) \{\n([^}]*)\}/g)]
			.filter(
				([, selector, body]) =>
					selector.includes(".classicyTabScroller") &&
					/(^|\n)scrollbar-width:/.test(body),
			)
			.map(([, selector, body]) => ({ selector, body }));
		expect(tabRules).toHaveLength(1);
		const [tabs] = tabRules;
		expect(tabs.body).toMatch(/(^|\n)scrollbar-width: none;/);
		expect(compareSpecificity(tabs.selector, `${P} *`)).toBeGreaterThan(0);
		expect(flat.indexOf(`\n${tabs.selector} {`)).toBeGreaterThan(fallback);
	});

	// Plan 0018-dbd §3.5: the group box's title face left ClassicyControlGroup's
	// inline default (`var(--color-system-03)`) for this partial, so another
	// package can paint its own; a host's `backgroundColor` prop still wins.
	it("paints the window face behind a group box's title, in the system font at the UI size", () => {
		expect(rule(`${P} .classicyControlGroupLegend`).props).toEqual({
			"background-color": "var(--color-system-03)",
			"font-size": "var(--ui-font-size)",
			"line-height": "var(--ui-font-size)",
		});
		// The frame keeps about half the title's line above it, whole.
		expect(
			rule(`${P} .classicyControlGroupFieldsetLabeled`).props["margin-top"],
		).toBe(
			"round(var(--control-group-legend-overhang), var(--window-border-size))",
		);
	});

	// Story 0196-1i1: the pop-up menu's look left ClassicyPopUpMenu.scss (now
	// pinned by ClassicyBaseHoldsNoControlLook) for this partial, value for
	// value, so Platinum draws the same pixels.
	// The rich text editor's toolbar tips (MDXEditor's Radix tooltips), now
	// opened in the desktop (the WIG audit's 12.10, a defect under every
	// package): Platinum's help balloon box (HIG (1995) Ch.11 "Balloon
	// Help", pp.316-317, Figure 11-8), the base `.classicyBalloonHelp`'s
	// declarations and text.
	it("draws the rich text editor's toolbar tips as its help balloon", () => {
		const { props } = rule(
			`${P} .classicyRichTextEditorPopups [data-radix-popper-content-wrapper] > *`,
		);
		expect(props).toEqual({
			"min-width": "var(--balloon-help-min-width)",
			"max-width": "var(--balloon-help-max-width)",
			padding: "var(--window-padding-size)",
			border: "var(--window-border-size) solid var(--color-black)",
			"border-radius": "var(--balloon-help-corner-radius)",
			color: "var(--color-black)",
			background: "var(--color-white)",
			"font-family": "var(--ui-font)",
			"font-size": "var(--balloon-help-font-size)",
			"line-height": "1.3",
		});
	});

	describe("the pop-up menu's look, moved from the base sheet", () => {
		it("dims a disabled box with the gradient over its fill", () =>
			expect(rule(`${P} .classicyPopUpMenu.disabled`).props).toEqual({
				"background-color": "var(--color-system-01)",
				"background-image":
					"linear-gradient(to top, var(--color-system-02), var(--color-system-01) 33%)",
			}));

		it("rings the focused button, for the keyboard only", () => {
			expect(rule(`${P} .classicyPopUpMenuButton:focus`).props).toEqual({
				"border-radius": "var(--window-padding-size)",
				outline: "var(--color-outline) solid var(--control-frame-width)",
			});
			expect(
				rule(`${P} .classicyPopUpMenuButton:focus:not(:focus-visible)`).props,
			).toEqual({ outline: "none" });
		});

		it("draws the indicator's raised tab and arrows", () =>
			expect(rule(`${P} .classicyPopUpMenuIndicator`).props).toEqual({
				"border-left": "var(--window-border-size) solid var(--color-system-05)",
				"border-top-right-radius": "var(--window-padding-size)",
				"border-bottom-right-radius": "var(--window-padding-size)",
				"background-image": "var(--classicy-art-popup-arrows)",
				"background-repeat": "no-repeat",
				"background-position": "center",
				"background-size": "45%",
				"box-shadow":
					"inset var(--control-frame-width) var(--window-border-size) 0 0 var(--color-white)",
			}));

		it("drops the mini pop-up's divider and bevel, after the indicator", () => {
			const mini = rule(
				`${P} .classicyPopUpMenuSizeMini .classicyPopUpMenuIndicator`,
			);
			expect(mini.props).toEqual({
				"border-left": "none",
				"box-shadow": "none",
			});
			expect(mini.at).toBeGreaterThan(
				rule(`${P} .classicyPopUpMenuIndicator`).at,
			);
		});

		it("frames the open menu and inks its items, the highlight last", () => {
			expect(rule(`${P} .classicyPopUpMenuList`).props).toEqual({
				"scrollbar-width": "none",
				color: "var(--color-black)",
				"background-color": "var(--color-system-02)",
				border: "var(--window-border-size) solid var(--color-black)",
				"box-shadow":
					"inset var(--window-border-size) var(--window-border-size) 0 0 var(--color-white), var(--control-frame-width) var(--control-frame-width) 0 0 var(--color-black)",
			});
			const item = rule(`${P} .classicyPopUpMenuListItem`);
			const highlight = rule(`${P} .classicyPopUpMenuListItemHighlight`);
			expect(item.props).toEqual({ color: "var(--color-black)" });
			expect(highlight.props).toEqual({
				color: "var(--color-white)",
				"background-color": "var(--color-theme-04)",
			});
			expect(highlight.at).toBeGreaterThan(item.at);
			expect(rule(`${P} .classicyPopUpMenuGroupHeader`).props).toEqual({
				color: "var(--package-color-gray-ramp-step7, var(--color-system-05))",
			});
		});

		// Story 0227-815: a divider between a pop-up's groups (Find File's
		// location and date pop-ups) is the menus' etched divider.
		it("draws a divider in an open pop-up as the menus' divider", () =>
			expect(
				rule(`${P} .classicyPopUpMenuList > .classicySeparatorHorizontal`)
					.props,
			).toEqual({
				"border-top-color":
					"var(--package-color-gray-ramp-step8, var(--color-system-05))",
				"border-bottom-color": "var(--color-white)",
			}));

		it("sizes the open menu's labels as the closed control's current item, .75em", () => {
			expect(rule(`${P} .classicyPopUpMenuListItemLabel`).props).toEqual({
				"font-size": "0.75em",
			});
		});
	});

	// Story 0194-5bs, fix rounds 3 and 4: Platinum's slider drawn pixel for
	// pixel from HIGOS8 Figures 2-18 and 2-19 (the slider at rest: the
	// channel, the indicator, the tick marks), the 1996 draft's Figure 13
	// (the vertical slider) and Figure 2-17 (the pressed indicator and the
	// ghost). Every part is pixel art, one px-rect layer per run of one ink
	// in a row; these tests decode the compiled layers back into rows and
	// compare them with the figures'.
	describe("the slider, drawn from HIGOS8 Figures 2-18 and 2-17", () => {
		// Grid pixels of a `--slider-pixel` length: 0, the pixel, or a multiple.
		const grid = (length: string): number => {
			if (length === "0") return 0;
			if (length === "var(--slider-pixel)") return 1;
			const m = /^calc\(var\(--slider-pixel\) \* (-?[\d.]+)\)$/.exec(length);
			if (!m) throw new Error(`not a grid length: ${length}`);
			return Number(m[1]);
		};
		// Splits a background on its top-level commas.
		const layers = (background: string): string[] => {
			const out: string[] = [];
			let depth = 0;
			let from = 0;
			for (let i = 0; i < background.length; i++) {
				const c = background[i];
				if (c === "(") depth++;
				else if (c === ")") depth--;
				else if (c === "," && depth === 0) {
					out.push(background.slice(from, i).trim());
					from = i + 1;
				}
			}
			out.push(background.slice(from).trim());
			return out;
		};
		const INK: Record<string, string> = {
			"--color-black": "#",
			"--color-theme-01": ",",
			"--color-theme-02": "l",
			"--color-theme-03": "m",
			"--color-theme-04": "n",
			"--color-theme-05": "o",
			"--color-theme-07": "q",
			"--color-white": "W",
			// The channel's and the tick's grays are HIGOS8's 16-step gray
			// ramp (Platinum's `grayRamp` color family): the figures' own
			// #AAAAAA, #222222 and #888888.
			"--package-color-gray-ramp-step-a": "a",
			"--package-color-gray-ramp-step2": "K",
			"--package-color-gray-ramp-step8": "8",
		};
		// Space-separated tokens at parenthesis depth 0.
		const tokens = (text: string): string[] => {
			const out: string[] = [];
			let depth = 0;
			let current = "";
			for (const c of text.trim()) {
				if (c === "(") depth++;
				if (c === ")") depth--;
				if (c === " " && depth === 0) {
					if (current) out.push(current);
					current = "";
				} else current += c;
			}
			if (current) out.push(current);
			return out;
		};
		// Every gray-ramp read falls back to the core token the slider drew
		// with before 3.5 (a theme of another package emits no ramp), here
		// checked and then dropped, so the decoders read the ramp's name.
		const RAMP_FALLBACK: Record<string, string> = {
			"--package-color-gray-ramp-step2": "--color-system-07",
			// The softened steps down an unchosen tab's right side (Mac OS
			// 8.5's #333333, _Tabs.scss), a new read, with the core token
			// nearest it.
			"--package-color-gray-ramp-step3": "--color-system-06",
			"--package-color-gray-ramp-step4": "--color-system-06",
			// The checkbox check's shading (story 0225-ci7, _marks.scss), new
			// reads, with the core token nearest each.
			"--package-color-gray-ramp-step5": "--color-system-06",
			"--package-color-gray-ramp-step6": "--color-system-05",
			"--package-color-gray-ramp-step7": "--color-system-05",
			"--package-color-gray-ramp-step8": "--color-system-05",
			// The checkbox's pressed shadow (story 0225-ci7, fix round 3).
			"--package-color-gray-ramp-step9": "--color-system-04",
			"--package-color-gray-ramp-step-a": "--color-system-04",
			"--package-color-gray-ramp-step-b": "--color-system-03",
			// The screen's rounded corners over the menu bar (Mac OS 8.5's
			// #CCCCCC, _MenuBar.scss) and Navigation Services' list header
			// (_NavigationDialog.scss).
			"--package-color-gray-ramp-step-c": "--color-system-03",
			"--package-color-gray-ramp-step-d": "--color-system-02",
			// The floating window's groove (Mac OS 8.1's #EEEEEE; the
			// window-chrome pass, `platinum-gray` in _mixins.scss), Apple
			// Guide's windoid's light side among them.
			"--package-color-gray-ramp-step-e": "--color-system-01",
			// The Control Strip's own face and inner shade (Mac OS 8.5's
			// #C0C0C0 and #A0A0A0, _ControlStrip.scss), with the core tokens
			// the strip drew with before.
			"--package-color-control-strip-face": "--color-system-03",
			"--package-color-control-strip-shadow": "--color-system-04",
			// A held cell's dark edge (8.5's #404040).
			"--package-color-control-strip-dark-edge": "--color-system-06",
		};
		const withoutFallbacks = (background: string): string =>
			background.replace(
				/var\((--package-color-[\w-]+), var\((--color-[\w-]+)\)\)/g,
				(_all, name: string, fallback: string) => {
					expect(fallback, name).toBe(RAMP_FALLBACK[name]);
					return `var(${name})`;
				},
			);

		it("reads every gray-ramp step with its pre-3.5 core token as fallback", () => {
			const reads = [...css.matchAll(/var\((--package-color-[\w-]+)([,)])/g)];
			expect(reads.length).toBeGreaterThan(0);
			expect(reads.filter(([, , next]) => next !== ",")).toEqual([]);
			for (const [, name] of reads)
				expect(RAMP_FALLBACK, name).toHaveProperty(name);
			withoutFallbacks(css);
		});
		// The rows a box of `w` x `h` grid pixels draws: each layer is
		// `linear-gradient(var(--ink), var(--ink)) [left] X [top] Y/W H
		// no-repeat`.
		const decode = (background: string, w: number, h: number): string[] => {
			const rows = Array.from({ length: h }, () => Array(w).fill("."));
			for (const layer of layers(withoutFallbacks(background))) {
				const m =
					/^linear-gradient\(var\((--[\w-]+)\), var\(\1\)\) (.*) no-repeat$/.exec(
						layer,
					);
				if (!m) throw new Error(`not a pixel layer: ${layer}`);
				const slash = m[2].lastIndexOf("/");
				const place = tokens(m[2].slice(0, slash)).filter(
					(t) => t !== "left" && t !== "top",
				);
				const [x, y, lw, lh] = [...place, ...tokens(m[2].slice(slash + 1))].map(
					grid,
				);
				for (let j = y; j < y + lh; j++)
					for (let i = x; i < x + lw; i++) rows[j][i] = INK[m[1]] ?? "?";
			}
			return rows.map((r) => r.join(""));
		};

		// At rest: Figure 2-18's indicator (16 rows, as extracted from the
		// PDF; Figure 2-19 draws the same), the box's last row clear.
		const AT_REST = [
			".#############.",
			"#,lllllllllllm#",
			"#lmmmmmmmmmmmn#",
			"#lmm,m,m,mmmmn#",
			"#lmmlololommmn#",
			"#lmmlololommmn#",
			"#lmmlololommmn#",
			"#lmmlololommmn#",
			"#lmmlololommmn#",
			"#lmmmomomommmn#",
			".#nmmmmmmmmmn#.",
			"..#nmmmmmmmn#..",
			"...#nmmmmmn#...",
			"....#nmmmn#....",
			".....#nnn#.....",
			"......###......",
			"...............",
		];
		// Pressed (fix round 5): Figure 2-17's indicator is 2-18's with every
		// ink a step down the ramp, resampled a row and a column larger; the
		// pressed art is the rest art stepped, the shape unchanged. These are
		// 2-17's rows as extracted from the PDF less its doubled grip row.
		const STEP: Record<string, string> = {
			W: ",",
			",": "l",
			l: "m",
			m: "n",
			n: "o",
			o: "q",
		};
		const step = (rows: string[]) =>
			rows.map((r) => [...r].map((c) => STEP[c] ?? c).join(""));
		const PRESSED = [
			".#############.",
			"#lmmmmmmmmmmmn#",
			"#mnnnnnnnnnnno#",
			"#mnnlnlnlnnnno#",
			"#mnnmqmqmqnnno#",
			"#mnnmqmqmqnnno#",
			"#mnnmqmqmqnnno#",
			"#mnnmqmqmqnnno#",
			"#mnnmqmqmqnnno#",
			"#mnnnqnqnqnnno#",
			".#onnnnnnnnno#.",
			"..#onnnnnnno#..",
			"...#onnnnno#...",
			"....#onnno#....",
			".....#ooo#.....",
			"......###......",
			"...............",
		];
		// The pressed and highlighted rules of a slider class, one group.
		const pressedRule = (cls: string, pseudo: string) =>
			rule(
				`${P} ${cls}:active${pseudo}, ${P} ${cls}.classicySliderHighlighted${pseudo}, ${P} ${cls}.classicySliderHighlighted:active${pseudo}`,
			);

		it("draws the indicator at rest and pressed, pixel for pixel", () => {
			expect(step(AT_REST)).toEqual(PRESSED);
			const thumb = rule(`${P} .classicySlider::-webkit-slider-thumb`).props;
			expect(decode(thumb.background, 15, 17)).toEqual(AT_REST);
			const pressed = pressedRule(".classicySlider", "::-webkit-slider-thumb");
			expect(decode(pressed.props.background, 15, 17)).toEqual(PRESSED);
			expect(pressed.at).toBeGreaterThan(
				rule(`${P} .classicySlider::-webkit-slider-thumb`).at,
			);
			// Firefox draws the same.
			expect(
				rule(`${P} .classicySlider::-moz-range-thumb`).props.background,
			).toBe(thumb.background);
			expect(
				pressedRule(".classicySlider", "::-moz-range-thumb").props.background,
			).toBe(pressed.props.background);
			// No old art: the pentagon clip and the registered thumb images.
			expect(thumb["clip-path"]).toBeUndefined();
			expect(thumb.background).not.toMatch(/--classicy-art-/);
		});

		// Fix round 5: the turned indicators are lit from the top left like
		// the down one, not the down one turned. Pointing left is the 1996
		// draft's Figure 13 (a four-gray screenshot: F1F1F1 theme-01, E4E4E4
		// theme-02, B8B8B8 theme-03, 8A8A8A theme-04, 686868 theme-05, white
		// and black), as extracted from the PDF; pointing right and up have no
		// figure and follow the same rule. The base sheet turns the 15 x 17
		// box (90deg pointing left, -90deg right, 180deg up), so the box is
		// decoded and turned here, as the browser does, and compared as seen.
		const FIG13_LEFT = [
			"......#########.",
			".....#,lllllllm#",
			"....#,mmmmmmmmn#",
			"...#,mmmmmmmmmn#",
			"..#,mmWlllllmmn#",
			".#,mmmmoooooomn#",
			"#WmmmmWlllllmmn#",
			"#lmmmmmoooooomn#",
			"#lmmmmWlllllmmn#",
			".#nmmmmoooooomn#",
			"..#nmmmmmmmmmmn#",
			"...#nmmmmmmmmmn#",
			"....#nmmmmmmmmn#",
			".....#nnnnnnnnn#",
			"......#########.",
		];
		const RIGHT = [
			".#########......",
			"#,llllllll#.....",
			"#lmmmmmmmml#....",
			"#lmmmmmmmmml#...",
			"#lmWlllllmmml#..",
			"#lmmoooooommml#.",
			"#lmWlllllmmmmml#",
			"#lmmoooooommmmn#",
			"#lmWlllllmmmmmn#",
			"#lmmoooooommmn#.",
			"#lmmmmmmmmmmn#..",
			"#lmmmmmmmmmn#...",
			"#lmmmmmmmmn#....",
			"#mnnnnnnnn#.....",
			".#########......",
		];
		const UP = [
			"......###......",
			".....#,Wl#.....",
			"....#,mmml#....",
			"...#,mmmmml#...",
			"..#,mmmmmmml#..",
			".#,mmmmmmmmml#.",
			"#,mm,m,m,mmmml#",
			"#lmmlololommmn#",
			"#lmmlololommmn#",
			"#lmmlololommmn#",
			"#lmmlololommmn#",
			"#lmmlololommmn#",
			"#lmmmomomommmn#",
			"#lmmmmmmmmmmmn#",
			"#mnnnnnnnnnnnn#",
			".#############.",
		];
		// The box as the browser shows it after the base sheet's turn: a
		// quarter clockwise (left), counterclockwise (right) or a half (up),
		// the box's clear spare row (carried past the point) dropped.
		const turned = (box: string[], turn: "left" | "right" | "up") => {
			const at = (x: number, y: number) =>
				turn === "left"
					? box[16 - x][y]
					: turn === "right"
						? box[x][14 - y]
						: box[16 - y][14 - x];
			if (turn === "up")
				return Array.from({ length: 16 }, (_, y) =>
					Array.from({ length: 15 }, (_, x) => at(x, y + 1)).join(""),
				);
			const from = turn === "left" ? 1 : 0;
			return Array.from({ length: 15 }, (_, y) =>
				Array.from({ length: 16 }, (_, x) => at(x + from, y)).join(""),
			);
		};

		it("lights the turned indicators from the top left: Figure 13 pointing left", () => {
			for (const [cls, turn, art] of [
				[".classicySliderIndicatorLeft", "left", FIG13_LEFT],
				[".classicySliderIndicatorRight", "right", RIGHT],
				[".classicySliderIndicatorUp", "up", UP],
			] as const) {
				const rest = rule(`${P} ${cls}::-webkit-slider-thumb`);
				expect(rest.at).toBeGreaterThan(
					pressedRule(".classicySlider", "::-webkit-slider-thumb").at,
				);
				const box = decode(rest.props.background, 15, 17);
				expect(turned(box, turn)).toEqual(art);
				expect(rule(`${P} ${cls}::-moz-range-thumb`).props.background).toBe(
					rest.props.background,
				);
				// Pressed and highlighted: the same art a step darker.
				const pressed = pressedRule(cls, "::-webkit-slider-thumb");
				expect(turned(decode(pressed.props.background, 15, 17), turn)).toEqual(
					step(art),
				);
				expect(pressedRule(cls, "::-moz-range-thumb").props.background).toBe(
					pressed.props.background,
				);
			}
			// The left art is the down art's shape turned, relit: the same
			// outline cells.
			const outline = (rows: string[]) =>
				rows.map((r) => r.replace(/[^#.]/g, "m"));
			expect(outline(turned(AT_REST, "left"))).toEqual(outline(FIG13_LEFT));
			expect(outline(turned(AT_REST, "right"))).toEqual(outline(RIGHT));
			expect(outline(turned(AT_REST, "up"))).toEqual(outline(UP));
		});

		// Fix round 4: every placement is derived from the knobs (the vertical
		// margins were measured at the defaults). Under Platinum's defaults
		// (channel 7, along 15, across 17, rise 3): the vertical thumb pointing
		// left -6, pointing right -2; Firefox's shift 2, back -2.
		it("places the indicator's flat side three pixels past the channel, from the knobs", () => {
			expect(
				rule(`${P} .classicySlider::-webkit-slider-thumb`).props["margin-top"],
			).toBe("calc(var(--slider-thumb-rise) * -1)");
			expect(
				rule(`${P} .classicySliderIndicatorUp::-webkit-slider-thumb`).props[
					"margin-top"
				],
			).toBe(
				"calc(var(--slider-channel) + var(--slider-thumb-rise) - var(--slider-thumb-across))",
			);
			// A vertical thumb's box lies from the channel's edge and turns
			// about its center: (channel + rise) - (across + along) / 2, and
			// (across - along) / 2 - rise.
			expect(
				rule(`${P} .classicySliderInputVertical::-webkit-slider-thumb`).props,
			).toEqual({
				"margin-top": "0",
				"margin-left":
					"calc(var(--slider-channel) + var(--slider-thumb-rise) - (var(--slider-thumb-across) + var(--slider-thumb-along)) / 2)",
			});
			expect(
				rule(
					`${P} .classicySliderInputVertical.classicySliderIndicatorRight::-webkit-slider-thumb`,
				).props["margin-left"],
			).toBe(
				"calc((var(--slider-thumb-across) - var(--slider-thumb-along)) / 2 - var(--slider-thumb-rise))",
			);
			// Firefox centers its own thumb on the channel: the same places by
			// a translation of (across - channel) / 2 - rise, down the channel
			// or back up it, before the base sheet's turn.
			const shift =
				"calc((var(--slider-thumb-across) - var(--slider-channel)) / 2 - var(--slider-thumb-rise))";
			const back =
				"calc(((var(--slider-thumb-across) - var(--slider-channel)) / 2 - var(--slider-thumb-rise)) * -1)";
			expect(
				rule(`${P} .classicySlider::-moz-range-thumb`).props.transform,
			).toBe(`translateY(${shift})`);
			expect(
				rule(`${P} .classicySliderIndicatorUp::-moz-range-thumb`).props
					.transform,
			).toBe(`translateY(${back}) rotate(180deg)`);
			expect(
				rule(`${P} .classicySliderIndicatorLeft::-moz-range-thumb`).props
					.transform,
			).toBe(`translateX(${back}) rotate(90deg)`);
			expect(
				rule(`${P} .classicySliderIndicatorRight::-moz-range-thumb`).props
					.transform,
			).toBe(`translateX(${shift}) rotate(-90deg)`);
		});

		// The input is the indicator at rest (its box less the pressed one's
		// extra row) plus its rise (19): odd like the channel, so the centered
		// channel sits on a whole pixel, the point's six rows above and below
		// it, and the rest indicator's point ends on the input's edge.
		it("sizes the thumb's box, the input and the channel by the slider knobs", () => {
			expect(rule(`${P} .classicySliderTrackGroup`).props).toEqual({
				"--slider-thumb-width": "var(--slider-thumb-along)",
				"--slider-thumb-height": "var(--slider-thumb-across)",
			});
			const thickness =
				"calc(var(--slider-thumb-across) - var(--slider-pixel) + var(--slider-thumb-rise))";
			expect(rule(`${P} .classicySlider`).props.height).toBe(thickness);
			expect(rule(`${P} .classicySliderInputVertical`).props.width).toBe(
				thickness,
			);
			// The ghost's box where the indicator's lies: the channel's room
			// above it (the point's rows) less the rise; turned up, a pixel
			// above the input.
			expect(rule(`${P} .classicySliderGhost`).props["margin-top"]).toBe(
				"calc(var(--slider-thumb-across) - var(--slider-pixel) - var(--slider-thumb-rise) - var(--slider-channel) - var(--slider-thumb-rise))",
			);
			expect(
				rule(`${P} .classicySliderGhost.classicySliderIndicatorUp`).props[
					"margin-top"
				],
			).toBe("calc(var(--slider-pixel) * -1)");
		});

		// The channel's caps and runs, decoded on a 40-pixel channel: Figure
		// 2-18's left end (a one-pixel cap), straight run and right end, the
		// three flat rows reading --classicy-slider-track first.
		it("draws the channel, and the same art turned for a vertical slider", () => {
			const horizontal = rule(
				`${P} .classicySlider::-webkit-slider-runnable-track`,
			).props;
			expect(horizontal.height).toBe("var(--slider-channel)");
			const fill =
				"var(--classicy-slider-track, linear-gradient(var(--package-color-gray-ramp-step-a), var(--package-color-gray-ramp-step-a)))";
			// The channel's layers at a length of 40 grid pixels: a `100% - n`
			// size becomes 40 - n, a place from the far end (`right` or
			// `bottom` X) becomes 40 - X - its size, and the fill a plain
			// #AAAAAA layer.
			const at40 = (background: string, vertical: boolean) =>
				decode(
					layers(withoutFallbacks(background))
						.map((l) => {
							const flat = l.replace(
								fill,
								"linear-gradient(var(--package-color-gray-ramp-step-a), var(--package-color-gray-ramp-step-a))",
							);
							const m =
								/^(linear-gradient\([^)]*\)[^)]*\)\)) (.*) no-repeat$/.exec(
									flat,
								);
							if (!m) throw new Error(`not a channel layer: ${l}`);
							const slash = m[2].lastIndexOf("/");
							const place = tokens(m[2].slice(0, slash));
							const size = tokens(m[2].slice(slash + 1)).map((t) => {
								const rest = /^calc\(100% - (.*)\)$/.exec(t);
								return rest
									? `calc(var(--slider-pixel) * ${40 - grid(rest[1])})`
									: t;
							});
							const along = vertical ? 1 : 0;
							const keyword = place[along * 2];
							let at = grid(place[along * 2 + 1]);
							if (keyword === "right" || keyword === "bottom")
								at = 40 - at - grid(size[along]);
							const across = grid(place[(1 - along) * 2 + 1]);
							const [x, y] = vertical ? [across, at] : [at, across];
							return `${m[1]} left calc(var(--slider-pixel) * ${x}) top calc(var(--slider-pixel) * ${y})/${size[0]} ${size[1]} no-repeat`;
						})
						.join(", "),
					vertical ? 7 : 40,
					vertical ? 40 : 7,
				);
			const rows = at40(horizontal.background, false);
			expect(rows).toEqual([
				".aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa..",
				"aaKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKW.",
				"aKaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaKW",
				"aKaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaKW",
				"aKaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaKW",
				".WKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKWW",
				"..WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.",
			]);
			expect(withoutFallbacks(horizontal.background)).toContain(fill);
			const vertical = rule(
				`${P} .classicySliderInputVertical::-webkit-slider-runnable-track`,
			);
			expect(vertical.at).toBeGreaterThan(
				rule(`${P} .classicySlider::-webkit-slider-runnable-track`).at,
			);
			// Turned (the 1996 draft's Figure 13: the etch on the left, the
			// white row on the right, the start cap at the top): column c of
			// the vertical is row c of the horizontal.
			const turned = at40(vertical.props.background, true);
			expect(
				Array.from({ length: 7 }, (_, c) => turned.map((r) => r[c]).join("")),
			).toEqual(rows);
		});

		it("draws Figure 2-18's tick mark, and turned for a vertical slider", () => {
			const tick = rule(`${P} .classicySliderTick`).props;
			expect(decode(tick.background, 3, 8)).toEqual([
				"WW.",
				"W#8",
				"W#8",
				"W#8",
				"W#8",
				"W#8",
				"W#8",
				".88",
			]);
			// Shifted by a margin, not a transform, so it lands on a pixel.
			expect(tick.transform).toBe("none");
			expect(tick["margin-left"]).toBe("calc(var(--slider-pixel) * -1.5)");
			const turned = rule(
				`${P} .classicySliderStackVertical .classicySliderTick`,
			).props;
			expect(decode(turned.background, 8, 3)).toEqual([
				"WWWWWWW.",
				"W######8",
				".8888888",
			]);
			expect(turned.top).toBe("auto");
		});

		it("draws the knob over the plain indicator, pressed a step darker", () => {
			const KNOB = [
				"...............",
				".#############.",
				"#,lllllllllllm#",
				"#lmmmmmmmmmmmn#",
				"#lmm,m,m,mmmmn#",
				"#lmmlololommmn#",
				"#lmmlololommmn#",
				"#lmmlololommmn#",
				"#lmmlololommmn#",
				"#lmmmomomommmn#",
				"#lnnnnnnnnnnnn#",
				".#############.",
				"...............",
				"...............",
				"...............",
				"...............",
				"...............",
			];
			for (const pseudo of ["::-webkit-slider-thumb", "::-moz-range-thumb"]) {
				const knob = rule(
					`${P} .classicySliderIndicatorNondirectional${pseudo}`,
				);
				// After the down indicator's pressed rule, which it outranks
				// when pressed through its own.
				expect(knob.at).toBeGreaterThan(
					pressedRule(".classicySlider", pseudo).at,
				);
				// Eleven rows, one down in the box: two past the seven-row
				// channel each side.
				expect(decode(knob.props.background, 15, 17)).toEqual(KNOB);
				const pressed = pressedRule(
					".classicySliderIndicatorNondirectional",
					pseudo,
				);
				expect(pressed.at).toBeGreaterThan(knob.at);
				expect(decode(pressed.props.background, 15, 17)).toEqual(step(KNOB));
			}
		});

		// The knob on a vertical channel (story 0198-0kv): the horizontal one
		// turned about its top-left to bottom-right diagonal, which keeps the
		// light at the top left, its grips across the channel, each light line
		// above its dark one; written into the 15 x 17 box as seen (nothing
		// turns it), two columns in, so it lies two pixels past the channel on
		// each side, as the horizontal one does, a row clear at each end.
		it("turns the knob on a vertical channel, lit from the top left", () => {
			const TURNED = [
				"...............",
				"...#########...",
				"..#,llllllll#..",
				"..#lmmmmmmmn#..",
				"..#lmmmmmmmn#..",
				"..#lm,llllmn#..",
				"..#lmmooooon#..",
				"..#lm,llllmn#..",
				"..#lmmooooon#..",
				"..#lm,llllmn#..",
				"..#lmmooooon#..",
				"..#lmmmmmmmn#..",
				"..#lmmmmmmmn#..",
				"..#lmmmmmmmn#..",
				"..#mnnnnnnnn#..",
				"...#########...",
				"...............",
			];
			for (const pseudo of ["::-webkit-slider-thumb", "::-moz-range-thumb"]) {
				const knob = rule(
					`${P} .classicySliderInputVertical.classicySliderIndicatorNondirectional${pseudo}`,
				);
				expect(decode(knob.props.background, 15, 17), pseudo).toEqual(TURNED);
				const pressed = pressedRule(
					".classicySliderInputVertical.classicySliderIndicatorNondirectional",
					pseudo,
				);
				expect(decode(pressed.props.background, 15, 17)).toEqual(step(TURNED));
			}
			// Centered on the channel, untranslated: Chromium places the box
			// from the channel's edge, Firefox centers it.
			expect(
				rule(
					`${P} .classicySliderInputVertical.classicySliderIndicatorNondirectional::-webkit-slider-thumb`,
				).props["margin-left"],
			).toBe("calc((var(--slider-channel) - var(--slider-thumb-along)) / 2)");
			expect(
				rule(
					`${P} .classicySliderInputVertical.classicySliderIndicatorNondirectional::-moz-range-thumb`,
				).props.transform,
			).toBe("none");
		});

		// Figure 2-17's ghost, opaque, in the gray ramp: its outline #888888,
		// its faces white, #DDDDDD and #BBBBBB; where it lies over the
		// channel's two dark border rows (its rows 4 and 8 from its flat side,
		// whichever way it points) the figure draws the channel showing
		// through, a step lighter (#DDDDDD, #AAAAAA, #888888, #666666 and a
		// #444444 outline), and its grip shades #AAAAAA over the three flat
		// rows, white over the white row.
		const GHOST_INK: Record<string, string> = {
			"--color-white": "W",
			"--package-color-gray-ramp-step4": "4",
			"--package-color-gray-ramp-step6": "6",
			"--package-color-gray-ramp-step8": "8",
			"--package-color-gray-ramp-step-a": "A",
			"--package-color-gray-ramp-step-b": "B",
			"--package-color-gray-ramp-step-d": "D",
		};
		const decodeGhost = (background: string, w: number, h: number) => {
			const saved = { ...INK };
			for (const key of Object.keys(INK)) delete INK[key];
			Object.assign(INK, GHOST_INK);
			try {
				return decode(background, w, h);
			} finally {
				for (const key of Object.keys(INK)) delete INK[key];
				Object.assign(INK, saved);
			}
		};
		const GHOST_DOWN = [
			".8888888888888.",
			"8WWWWWWWWWWWWD8",
			"8WDDDDDDDDDDDB8",
			"8WDDWDWDWDDDDB8",
			"4DAAD6D6D6AAA84",
			"8WDDWAWAWADDDB8",
			"8WDDWAWAWADDDB8",
			"8WDDWAWAWADDDB8",
			"4DAAD6D6D6AAA84",
			"8WDDDWDWDWDDDB8",
			".8BDDDDDDDDDB8.",
			"..8BDDDDDDDB8..",
			"...8BDDDDDB8...",
			"....8BDDDB8....",
			".....8BBB8.....",
			"......888......",
			"...............",
		];

		it("draws Figure 2-17's ghost, opaque, in the gray ramp, and none while hidden", () => {
			const ghost = rule(`${P} .classicySliderGhost`);
			expect(ghost.props).not.toHaveProperty("opacity");
			expect(ghost.props.transition).toBe("opacity 0.1s linear");
			expect(decodeGhost(ghost.props.background, 15, 17)).toEqual(GHOST_DOWN);
			const hidden = rule(`${P} .classicySliderGhostHidden`);
			expect(hidden.props).toEqual({ opacity: "0" });
			expect(hidden.at).toBeGreaterThan(ghost.at);
		});

		it("draws every direction's ghost from its own indicator, the dark rows 4 and 8 from its flat side", () => {
			// The ghost's inks for an indicator ink on a row of the art as the
			// box holds it before the base sheet's turn (its row k lies k
			// pixels from the flat side): rows 4 and 8 lie on the channel's
			// border rows, 5 to 7 on its flat rows.
			const LIGHT: Record<string, string> = {
				"#": "8",
				W: "W",
				",": "W",
				l: "W",
				m: "D",
				n: "B",
				o: "W",
				".": ".",
			};
			const DARK: Record<string, string> = {
				...LIGHT,
				"#": "4",
				W: "D",
				",": "D",
				l: "D",
				m: "A",
				n: "8",
				o: "6",
			};
			const FILL: Record<string, string> = { ...LIGHT, o: "A" };
			const ghostOf = (rows: string[]) =>
				rows.map((row, k) =>
					[...row]
						.map(
							(c) =>
								(k === 4 || k === 8 ? DARK : k >= 5 && k <= 7 ? FILL : LIGHT)[
									c
								] ?? "?",
						)
						.join(""),
				);
			expect(ghostOf(AT_REST)).toEqual(GHOST_DOWN);
			for (const cls of [
				".classicySliderIndicatorUp",
				".classicySliderIndicatorLeft",
				".classicySliderIndicatorRight",
				".classicySliderIndicatorNondirectional",
			]) {
				const thumb = decode(
					rule(`${P} ${cls}::-webkit-slider-thumb`).props.background,
					15,
					17,
				);
				expect(
					decodeGhost(
						rule(`${P} .classicySliderGhost${cls}`).props.background,
						15,
						17,
					),
					cls,
				).toEqual(ghostOf(thumb));
			}
			// The vertical knob is written as seen (nothing turns it): the
			// channel's border columns are its columns 5 and 9.
			const knob = decode(
				rule(
					`${P} .classicySliderInputVertical.classicySliderIndicatorNondirectional::-webkit-slider-thumb`,
				).props.background,
				15,
				17,
			);
			const columns = (rows: string[]) =>
				Array.from({ length: rows[0].length }, (_, c) =>
					rows.map((r) => r[c]).join(""),
				);
			expect(
				columns(
					decodeGhost(
						rule(
							`${P} .classicySliderStackVertical .classicySliderGhost.classicySliderIndicatorNondirectional`,
						).props.background,
						15,
						17,
					),
				).slice(1),
			).toEqual(ghostOf(columns(knob).slice(1)).map((c) => c));
		});

		// Figure 2-17 draws the pressed indicator over the ghost and the ghost
		// over the channel. With a ghost, the channel moves onto the track
		// layer (a stacking context) under the ghost, the track is left clear
		// and the ghost goes under the input, whose thumb paints over it.
		it("layers the channel, the ghost and the indicator as Figure 2-17 does, keyed on the ghost's class", () => {
			const LAYER = ".classicySliderTrackLayer.classicySliderHasGhost";
			const before = rule(`${P} ${LAYER}::before`).props;
			expect(before.position).toBe("absolute");
			expect(before["z-index"]).toBe("-2");
			expect(before.top).toBe(
				"calc(var(--slider-thumb-across) - var(--slider-pixel) - var(--slider-thumb-rise) - var(--slider-channel))",
			);
			expect(before.height).toBe("var(--slider-channel)");
			expect(before.background).toBe(
				rule(`${P} .classicySlider::-webkit-slider-runnable-track`).props
					.background,
			);
			expect(rule(`${P} ${LAYER} > .classicySliderGhost`).props).toEqual({
				"z-index": "-1",
			});
			for (const track of [
				"::-webkit-slider-runnable-track",
				"::-moz-range-track",
			])
				expect(rule(`${P} ${LAYER} > .classicySlider${track}`).props).toEqual({
					background: "none",
				});
			const vertical = rule(
				`${P} .classicySliderStackVertical ${LAYER}::before`,
			).props;
			expect(vertical.background).toBe(
				rule(`${P} .classicySliderInputVertical::-webkit-slider-runnable-track`)
					.props.background,
			);
			expect(vertical.width).toBe("var(--slider-channel)");
			expect(rule(`${P} :where(${LAYER}).disabled::before`).props).toEqual({
				filter: "contrast(0.5)",
			});
			// No `:has()`: Firefox before 121 lacks it.
			expect(css).not.toMatch(/classicySlider[\w-]*:has\(/);
		});

		// The vertical ghost lies where the indicator does across the channel
		// (the base sheet centers it on the input and moves it up the track):
		// pointing left its turned box is centered two pixels left of the
		// channel's center line, pointing right two right, the knob on it.
		it("places the vertical ghost across the channel where its indicator lies", () => {
			const vertical = (cls = "") =>
				rule(`${P} .classicySliderStackVertical .classicySliderGhost${cls}`)
					.props;
			expect(vertical()["margin-top"]).toBe("0");
			expect(vertical(".classicySliderIndicatorLeft")["margin-left"]).toBe(
				"calc(calc(var(--slider-channel) + var(--slider-thumb-rise) - (var(--slider-thumb-across) + var(--slider-thumb-along)) / 2) + calc((var(--slider-thumb-along) - var(--slider-channel)) / 2))",
			);
			expect(vertical(".classicySliderIndicatorRight")["margin-left"]).toBe(
				"calc(calc((var(--slider-thumb-across) - var(--slider-thumb-along)) / 2 - var(--slider-thumb-rise)) + calc((var(--slider-thumb-along) - var(--slider-channel)) / 2))",
			);
			expect(
				vertical(".classicySliderIndicatorNondirectional")["margin-left"],
			).toBe("0");
		});

		it("dims a slider and its ticks, and inks the tick labels", () => {
			expect(rule(`${P} :where(.classicySlider).disabled`).props).toEqual({
				filter: "contrast(0.5)",
			});
			expect(rule(`${P} :where(.classicySliderTicks).disabled`).props).toEqual({
				filter: "contrast(0.5)",
			});
			expect(rule(`${P} .classicySliderTickLabel`).props).toEqual({
				color: "var(--color-black)",
			});
		});
	});

	// Fix round 2: the Desktop tab's preview, picture or None alike, sits in
	// Platinum's recessed content frame (the window's content well: a 1 px
	// border etched into the face), so a None preview whose desktop color
	// matches the panel still shows its edge.
	it("frames the Appearance Manager's desktop preview", () =>
		expect(rule(`${P} .classicyAppearanceManagerDesktopPreview`).props).toEqual(
			{
				"box-sizing": "border-box",
				border: "var(--window-border-size) solid var(--color-window-border)",
				"box-shadow":
					"calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--color-system-05), var(--window-border-size) var(--window-border-size) var(--color-window-border-outset)",
			},
		));

	describe("4.3b: the assistant, startup screen, QuickTime, Control Strip, slider, icon and tab-scroller looks", () => {
		// Every rule whose selector list is exactly `selector`, in order: Sass
		// emits a rule's declarations that follow a nested rule as a second rule
		// for the same selector, after the nested ones.
		const rules = (selector: string) => {
			const found: ReturnType<typeof rule>[] = [];
			for (
				let at = flat.indexOf(`\n${selector} {\n`);
				at >= 0;
				at = flat.indexOf(`\n${selector} {\n`, at + 1)
			) {
				const body = flat.slice(
					at + selector.length + 4,
					flat.indexOf("}", at),
				);
				const props: Record<string, string> = {};
				for (const line of body.split(";\n")) {
					const colon = line.indexOf(":");
					if (colon > 0)
						props[line.slice(0, colon).trim()] = line
							.slice(colon + 1)
							.trim()
							.replace(/;$/, "");
				}
				found.push({ at, props });
			}
			if (!found.length) throw new Error(`no rule for ${selector}`);
			return found;
		};
		it("scopes the assistant header bevel", () => {
			const header = rule(`${P} .classicyAssistantHeader`).props;
			expect(header.border).toBe(
				"var(--window-border-size) solid var(--color-system-07)",
			);
			expect(header["border-bottom"]).toBe(
				"var(--window-border-size) solid var(--color-system-05)",
			);
			expect(header["box-shadow"]).toBe(
				"inset var(--window-border-size) var(--window-border-size) var(--color-window-border-outset)",
			);
		});

		it("scopes the startup screen panel border", () => {
			const panel = rule(`${P} .classicyStartupScreenPanel`).props;
			expect(panel.border).toBe(
				"var(--window-border-size) solid var(--color-window-border)",
			);
			expect(panel["box-shadow"]).toBeDefined();
		});

		// P11: the controller's cells drop the mixins' border and rounded
		// corners right after them, from the same layer.
		it("keeps the QuickTime controller cells flat over the raised face (P11)", () => {
			// The face, then (last) the flat edges: in the same rule for the time
			// display, in a later rule for the same selector after the mixin's
			// nested :active and :disabled rules for the others.
			const flatAfterFace = (cell: string, flatProps: string[]) => {
				const found = rules(`${P} ${cell}`);
				const [face, last] = [found[0], found.at(-1)];
				expect(face.props["background-color"], cell).toBe(
					"var(--color-system-02)",
				);
				expect(face.props["border-radius"], cell).toBeDefined();
				for (const prop of flatProps)
					expect(last?.props[prop], `${cell} ${prop}`).toBe("0");
				if (last !== face)
					expect(last?.at).toBeGreaterThan(rule(`${P} ${cell}:disabled`).at);
			};
			flatAfterFace(".quickTimePlayerVideoControlsTime", [
				"border",
				"border-radius",
			]);
			flatAfterFace(".quickTimePlayerVideoControlsButton", [
				"border",
				"border-radius",
			]);
			flatAfterFace(".quickTimePlayerVideoControlsProgressBarHolder", [
				"border-radius",
			]);
			// A held cell is a held push button's face (8.5's #666666).
			expect(
				rule(`${P} .quickTimePlayerVideoControlsButton:active`).props[
					"background-color"
				],
			).toBe("var(--package-color-gray-ramp-step6, var(--color-system-05))");
			expect(
				rule(`${P} .quickTimePlayerVideoControlsVolumeBar`).props["box-shadow"],
			).toMatch(/var\(--color-window-border-outset\)$/);
		});

		it("scopes the control strip bevels", () => {
			const raised = rule(`${P} .classicyControlStripCell`).props.background;
			expect(raised).toMatch(/^linear-gradient\(/);
			expect(raised).toMatch(
				/var\(--package-color-control-strip-face, var\(--color-system-03\)\)$/,
			);
			const pressed = rule(
				`${P} .classicyControlStripCell:active:not(:disabled)`,
			).props.background;
			expect(pressed).toMatch(/var\(--color-system-05\)$/);
			expect(
				rule(`${P} .classicyControlStripScroll:disabled`).props.background,
			).toMatch(
				/^linear-gradient\(var\(--color-system-05\), var\(--color-system-05\)\) 0 0/,
			);
			const module = `${P} .classicyControlStrip .classicyBevelButton.classicyControlStripModule`;
			expect(rule(module).props.background).toBe(raised);
			const moduleDown = rule(`${module}.pressed, ${module}.open`);
			expect(moduleDown.props.background).toBe(pressed);
			expect(moduleDown.at).toBeGreaterThan(rule(module).at);
			// The module's box-shadow (P15) and the cells' borders are structure.
			expect(rule(module).props["box-shadow"]).toBeUndefined();
			expect(
				rule(`${P} .classicyControlStripCell`).props.border,
			).toBeUndefined();
		});

		// P9 (the nondirectional knob and the highlighted indicator follow
		// the plain one they override) is now in "the slider, drawn from
		// HIGOS8 Figure 2-17", above.

		it("scopes the icon halftones", () => {
			for (const mask of [".classicyDesktopIconMask", ".classicyIconMask"]) {
				expect(rule(`${P} ${mask}`).props.position, mask).toBe("relative");
				const props = rule(`${P} ${mask}::before`).props;
				expect(props["background-color"], mask).toBe("var(--color-black)");
				expect(props["mask-image"], mask).toBe("var(--classicy-art-halftone)");
				expect(props["mask-repeat"], mask).toBe("repeat");
				expect(props["mask-size"], mask).toBe("7%");
			}
		});

		// Carried from 4.2's review: the tab scroller's re-assertion belongs to
		// a Tabs partial, included after the desktop's.
		it("hides the tab scroller's scrollbar from the Tabs partial, included after the desktop's", () => {
			expect(readPlatinum(`${STYLES}/components/_Desktop.scss`)).not.toContain(
				"classicyTabScroller",
			);
			expect(readPlatinum(`${STYLES}/components/_Tabs.scss`)).toMatch(
				/\.classicyTabScroller \{\s*scrollbar-width: none;\s*\}/,
			);
			const platinum = readPlatinum(`${STYLES}/platinum.scss`);
			expect(platinum.indexOf("@include Tabs.tabs;")).toBeGreaterThan(
				platinum.indexOf("@include Desktop.desktop;"),
			);
		});

		it.each([
			"SystemFolder/SystemResources/Assistant/ClassicyAssistant.scss",
			"SystemFolder/SystemResources/Boot/ClassicyStartupScreen.scss",
			"SystemFolder/SystemResources/QuickTime/QuickTimeMovieEmbed.scss",
			"SystemFolder/SystemResources/ControlStrip/ClassicyControlStrip.scss",
			"SystemFolder/SystemResources/Slider/ClassicySlider.scss",
			"SystemFolder/SystemResources/Desktop/ClassicyDesktopIcon.scss",
			"SystemFolder/SystemResources/Icon/ClassicyIcon.scss",
		])("%s no longer references the Platinum look", (file) => {
			const sheet = read(file);
			expect(sheet).not.toMatch(
				/AppearanceManager\/styles|@include appearance\.|platinum-|assets\.\$|bevel-(raised|recessed|pressed)|thumb-appearance|\$_thumb-|\$thumb-shape/,
			);
		});
	});

	describe("4.3a: the push button, bevel pop-up panel, checkbox, placard, table, drive list, meter, output, progress bar and split view looks", () => {
		// Every rule whose selector list is exactly `selector` (a list joined by
		// ", "), each part scoped (Sass splits a rule around its nested rules), in
		// order: the offset of each, and the declarations of all of them, the last
		// one winning.
		const rules = (selector: string) => {
			const scoped = selector
				.split(", ")
				.map((part) => `${P} ${part}`)
				.join(", ");
			const head = `\n${scoped} {\n`;
			const at: number[] = [];
			const props: Record<string, string> = {};
			for (let i = flat.indexOf(head); i >= 0; i = flat.indexOf(head, i + 1)) {
				at.push(i);
				const body = flat.slice(i + head.length, flat.indexOf("}", i));
				for (const line of body.split(";\n")) {
					const colon = line.indexOf(":");
					if (colon > 0)
						props[line.slice(0, colon).trim()] = line
							.slice(colon + 1)
							.trim()
							.replace(/;$/, "");
				}
			}
			if (!at.length) throw new Error(`no rule for ${scoped}`);
			return { first: at[0], last: at.at(-1) ?? at[0], props };
		};
		// R15: `winner` sets `prop` to `value` and follows `loser`.
		const winsOver = (
			winner: string,
			loser: string,
			prop: string,
			value: string,
		) => {
			const w = rules(winner);
			expect(w.props[prop], winner).toBe(value);
			expect(w.last, `${winner} follows ${loser}`).toBeGreaterThan(
				rules(loser).first,
			);
		};
		const BORDER = "var(--window-border-size) solid var(--color-window-border)";

		it("scopes the push button bevels", () => {
			const button = rules(".classicyButton").props;
			expect(button["border-radius"]).toBe("var(--window-padding-size)");
			expect(button["box-shadow"]).toBeDefined();
			expect(rules(".classicyButton:active").props["background-color"]).toBe(
				"var(--package-color-gray-ramp-step6, var(--color-system-05))",
			);
			expect(
				rules(":where(.classicyButton).pressed").props["box-shadow"],
			).toBeDefined();
			expect(
				rules(".classicyButtonKeyActive").props["box-shadow"],
			).toBeDefined();
			expect(
				rules(":where(.classicyButton).default.classicyButtonKeyActive").props[
					"box-shadow"
				],
			).toBeDefined();
		});

		// Mac OS 8.5's held push button (`platinum-85-push-button-pressed.png`,
		// Date & Time's Set Time Zone at x 360-478, y 220-239): inside the
		// black frame #444444 then #555555 along the top and left, #777777
		// then #888888 along the bottom and right, a #666666 face and a white
		// title. A held default button (`platinum-85-default-button-pressed.png`,
		// Date Formats' OK) draws the same inside its ring, the ring as at rest.
		it("draws a held push button in Mac OS 8.5's grays", () => {
			const g = (step: number, fallback: string) =>
				`var(--package-color-gray-ramp-step${step}, var(--color-system-${fallback}))`;
			const one = "var(--window-border-size)";
			const two = "var(--control-frame-width)";
			const HELD = `inset calc(${one} * -1) calc(${one} * -1) ${g(8, "05")}, inset calc(${two} * -1) calc(${two} * -1) ${g(7, "05")}, inset ${one} ${one} ${g(4, "06")}, inset ${two} ${two} ${g(5, "06")}`;
			for (const selector of [
				".classicyButton:active",
				":where(.classicyButton).pressed",
				".classicyButtonKeyActive",
			]) {
				const held = rules(selector).props;
				expect(held["box-shadow"], selector).toBe(HELD);
				expect(held["background-color"], selector).toBe(g(6, "05"));
				expect(held.color, selector).toBe("var(--color-white)");
			}
			const RING = `0 0 0 ${one} var(--color-system-04), ${one} ${one} 0 ${one} ${g(7, "05")}, 0 0 0 ${two} var(--color-system-02), 0 0 0 var(--button-default-ring) var(--color-black)`;
			// At rest the ring comes first, the button's own bevel after it.
			expect(
				rules(":where(.classicyButton).default").props["box-shadow"].slice(
					0,
					RING.length + 2,
				),
			).toBe(`${RING}, `);
			for (const selector of [
				":where(.classicyButton).default:active",
				":where(.classicyButton).default.classicyButtonKeyActive",
			])
				expect(rules(selector).props["box-shadow"], selector).toBe(
					`${RING}, ${HELD}`,
				);
		});

		// Mac OS 8.5's dimmed push button (`date-time/85-date-time.png`,
		// Server Options at x 359-477, y 286-305): a #888888 frame, the flat
		// #DDDDDD face and a #777777 title.
		it("draws a dimmed push button's title #777777 in a #888888 frame", () => {
			const dimmed = rules(".classicyButton:disabled").props;
			expect(dimmed["border-color"]).toBe(
				"var(--package-color-gray-ramp-step8, var(--color-system-05))",
			);
			expect(dimmed.color).toBe(
				"var(--package-color-gray-ramp-step7, var(--color-system-05))",
			);
			expect(dimmed["background-color"]).toBe("var(--color-system-02)");
			expect(dimmed["box-shadow"]).toBe("none");
			expect(rules(".classicyButton:disabled *").props.color).toBe(
				"var(--package-color-gray-ramp-step7, var(--color-system-05))",
			);
		});

		it("keeps the push button overrides after the bevels they override (P8, P8b)", () => {
			// P8: square and small buttons keep their radius over the bevel's.
			winsOver(
				".classicyButtonShapeSquare",
				".classicyButton",
				"border-radius",
				"0",
			);
			winsOver(
				".classicyButtonSmall",
				".classicyButton",
				"border-radius",
				"var(--control-padding)",
			);
			winsOver(
				".classicyButtonShapeSquare",
				":where(.classicyButton).pressed",
				"border-radius",
				"0",
			);
			// P8b: the default ring's layers are one border each (border, frame,
			// --button-default-ring), its outer row #777777 along the bottom
			// and right (8.1's OK button), and a disabled default button shows
			// no pressed shadow.
			expect(
				rules(":where(.classicyButton).default").props["box-shadow"],
			).toMatch(
				/^0 0 0 var\(--window-border-size\) var\(--color-system-04\), var\(--window-border-size\) var\(--window-border-size\) 0 var\(--window-border-size\) var\(--package-color-gray-ramp-step7, var\(--color-system-05\)\), 0 0 0 var\(--control-frame-width\) var\(--color-system-02\), 0 0 0 var\(--button-default-ring\) /,
			);
			winsOver(
				":where(.classicyButton).default:active:disabled",
				":where(.classicyButton).default:active",
				"box-shadow",
				"none",
			);
		});

		it("scopes the bevel button's pop-up panel frame and keeps its face over it (P10)", () => {
			const panel = rules(
				".classicyBevelButtonPopup.classicyBevelButtonPopupPanel",
			);
			expect(panel.props.border).toBe(
				"var(--menu-frame-border-width) solid var(--color-black)",
			);
			expect(panel.props.background).toBe("var(--color-system-03)");
			expect(panel.props["box-shadow"]).toBe(
				"inset var(--menu-frame-bevel-width) var(--menu-frame-bevel-width) 0 0 var(--color-white)",
			);
			expect(panel.last).toBeGreaterThan(panel.first);
			expect(flat).toContain(
				`${P} .classicyBevelButtonPopup.classicyBevelButtonPopupPanel::before {`,
			);
		});

		// HIGOS8 Ch.4, "Menus": the item being chosen is drawn highlighted.
		// The item the arrows walk to in a bevel button's pop-up menu takes
		// the highlight the base sheet gives the item under the pointer, and
		// no browser focus ring (3.0 to 3.7 drew the ring instead); a dimmed
		// item takes no highlight.
		it("highlights the keyboard's item in a bevel pop-up menu, with no focus ring", () => {
			expect(
				rule(`${P} .classicyBevelButtonPopup .classicyMenuItem:focus`).props,
			).toEqual({ outline: "none" });
			expect(
				rule(
					`${P} .classicyBevelButtonPopup .classicyMenuItem:focus-visible:not(.disabled)`,
				).props,
			).toEqual({
				color: "var(--color-white)",
				"background-color": "var(--color-theme-04)",
			});
		});

		// One item highlighted at a time: while the pointer is over the
		// pop-up, the item under it is the one tracked, and the item the
		// arrows left elsewhere shows plain (one open on its submenu keeps
		// its highlight), as System 7's menus do.
		it("highlights one item in a bevel pop-up, the one tracked by whichever of pointer and keyboard moved last", () => {
			const focusRule = flat.indexOf(
				`${P} .classicyBevelButtonPopup .classicyMenuItem:focus-visible:not(.disabled)`,
			);
			// The pointer moved last: the keyboard's item shows plain.
			const pointerLed = `${P} .classicyBevelButtonPopup:hover:not(.focused) .classicyMenuItem:not(.hover):not(.open):focus-visible`;
			// The arrows moved last: the resting pointer's item shows plain.
			const keyboardLed = `${P} .classicyBevelButtonPopup.focused .classicyMenuItem.hover:not(:focus-visible):not(.open)`;
			for (const selector of [pointerLed, keyboardLed]) {
				expect(rule(selector).props).toEqual({
					color: "inherit",
					"background-color": "transparent",
				});
				expect(flat.indexOf(selector)).toBeGreaterThan(focusRule);
			}
		});

		// Story 0225-ci7, fix round 3: the box is Figure 2-8's (its pixels
		// are tested above); its state rules still follow the base rule.
		it("scopes the checkbox border and keeps its pressed, disabled and default overrides after it (P13)", () => {
			expect(rules(".classicyCheckbox").props.border).toBe(BORDER);
			const ramp8 =
				"var(--package-color-gray-ramp-step8, var(--color-system-05))";
			winsOver(
				".classicyCheckbox:active",
				".classicyCheckbox",
				"background",
				rules(".classicyCheckbox:active").props.background,
			);
			const disabled =
				".classicyCheckbox:disabled, .classicyCheckbox:disabled:active";
			winsOver(disabled, ".classicyCheckbox", "border-color", ramp8);
			winsOver(
				disabled,
				".classicyCheckbox:active",
				"background",
				"var(--color-system-02)",
			);
			winsOver(
				".classicyCheckbox.default:checked, .classicyCheckbox.default:active",
				".classicyCheckbox",
				"border-color",
				"var(--color-theme-06)",
			);
			winsOver(
				".classicyCheckbox.default:disabled",
				".classicyCheckbox.default:checked, .classicyCheckbox.default:active",
				"border-color",
				ramp8,
			);
		});

		it("scopes the placard menu, table header, drive list head, meter, output, progress bar and split view bevels", () => {
			expect(rules(".classicyPlacardMenu").props.border).toBe(BORDER);
			expect(
				rules(".classicyTableColumnHeader").props["box-shadow"],
			).toBeDefined();
			const selected = rules(":where(.classicyTableColumnHeader).selected");
			expect(selected.props["border-bottom"]).toBe(
				"var(--window-border-size) solid var(--color-black)",
			);
			expect(selected.first).toBeGreaterThan(
				rules(".classicyTableColumnHeader").first,
			);
			expect(rules(".classicyMeter").props.border).toBe(BORDER);
			expect(rules(".classicyOutputInset").props.border).toBe(BORDER);
			expect(
				rules(".classicyProgress progress[value]::-webkit-progress-bar").props
					.border,
			).toBe(BORDER);
			expect(rules(".classicySplitViewDivider").props.border).toBe(BORDER);
			// A closed split's split box wears the divider's border.
			expect(rules(".classicySplitViewSplitBox").props.border).toBe(BORDER);
		});

		// A name being edited in an icon view (a slow second click on a
		// selected icon's name, as in Mac OS 8's Finder): the edit box, the
		// name black on white in a one-pixel black frame. Platinum draws the
		// icon view's selection rectangle as the desktop's (the base rule).
		it("frames an icon's name being edited in one black pixel, on white", () => {
			const field = rules(".classicyIcon .classicyIconRename").props;
			expect(field.border).toBe(
				"var(--window-border-size) solid var(--color-black)",
			);
			expect(field.background).toBe("var(--color-white)");
			expect(field.color).toBe("var(--color-black)");
			expect(field.outline).toBe("none");
			expect(flat).not.toContain("classicyFileBrowserSelect");
			expect(flat).not.toContain("classicyFileOpenDialogWellColumns");
		});

		it.each([
			"SystemFolder/SystemResources/Button/ClassicyButton.scss",
			"SystemFolder/SystemResources/BevelButton/ClassicyBevelButton.scss",
			"SystemFolder/SystemResources/Checkbox/ClassicyCheckbox.scss",
			"SystemFolder/SystemResources/Placard/ClassicyPlacard.scss",
			"SystemFolder/SystemResources/Table/ClassicyTable.scss",
			"SystemFolder/ControlPanels/DriveSetup/DriveSetupList.scss",
			"SystemFolder/SystemResources/Meter/ClassicyMeter.scss",
			"SystemFolder/SystemResources/Output/ClassicyOutput.scss",
			"SystemFolder/SystemResources/ProgressBar/ClassicyProgressBar.scss",
			"SystemFolder/SystemResources/SplitView/ClassicySplitView.scss",
		])("%s no longer references the old style modules or the Platinum mixins", (file) =>
			expect(read(file)).not.toMatch(
				/styles\/(appearance|scrollbars|assets)['"]|@include appearance\.|platinum-|assets\.\$/,
			));
	});
});

describe("the old AppearanceManager style modules", () => {
	// Every core stylesheet outside src/Appearance/ (the vocabulary; Platinum's
	// files, the modules' renamed copies, are in its own package).
	const sheets = globSync("**/*.scss", { cwd: CORE_SRC })
		.filter((file) => !file.replaceAll("\\", "/").startsWith("Appearance/"))
		.map((file) => path.join(CORE_SRC, file));

	it("no base stylesheet uses the old style modules", () => {
		expect(sheets.length).toBeGreaterThan(0);
		expect(
			sheets.filter((file) =>
				/@use ['"][^'"]*styles\/(appearance|scrollbars|assets)['"]|@include (appearance|scrollbars)\.|assets\.\$/.test(
					readFileSync(file, "utf8"),
				),
			),
		).toEqual([]);
	});

	it("are deleted, with their directory (ruling R7)", () =>
		expect(existsSync(path.join(CORE_SRC, ORIGINALS))).toBe(false));
});

describe("the six base stylesheets 4.2 moved the Platinum look out of", () => {
	it.each([
		"SystemFolder/SystemResources/Window/ClassicyWindow.scss",
		"SystemFolder/SystemResources/Window/ClassicyWindowFrame.scss",
		"SystemFolder/SystemResources/Alert/ClassicyAlert.scss",
		"SystemFolder/SystemResources/Desktop/ClassicyDesktop.scss",
		"SystemFolder/SystemResources/Menu/ClassicyMenu.scss",
		"SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu.scss",
	])("%s no longer references the Platinum mixins", (file) =>
		expect(read(file)).not.toMatch(
			/AppearanceManager\/styles|platinum-|assets\.\$/,
		));
});

describe("the moved Platinum mixin files", () => {
	const declared = (file: string) =>
		[
			...readPlatinum(`${STYLES}/${file}`).matchAll(
				/@(mixin|function)\s+([\w-]+)/g,
			),
		].map(([, kind, name]) => `${kind} ${name}`);

	it("declare only the renamed mixins", () => {
		expect(declared("_mixins.scss")).toEqual([
			// The window-chrome pass (Mac OS 8.1's windows): the gray ramp's
			// steps, the window's drop shadow apart from a raised part's line,
			// the contents' groove, the bands' places and the floating window.
			"function platinum-gray",
			"mixin platinum-menu-frame",
			"function platinum-menu-frame-bevel",
			"mixin platinum-menu-frame-shadow",
			"mixin platinum-menu-divider",
			"function platinum-window-drop-shadow",
			"mixin platinum-window-box-shadow",
			"mixin platinum-contents-groove",
			"mixin platinum-raised-box-shadow",
			"mixin platinum-box-shadow",
			"mixin platinum-window-border",
			"mixin platinum-raised-border",
			"mixin platinum-window-header-border",
			"mixin platinum-window-header",
			"mixin platinum-window-header-border-depressed",
			"mixin platinum-window-inner-box-shadow",
			"mixin platinum-window-inner-box-shadow-outer",
			"mixin platinum-window-inner-border",
			"mixin platinum-window-control-box",
			"mixin platinum-window-control-box-border",
			"mixin platinum-window-control-box-depressable",
			"function platinum-zoom-glyph",
			"function platinum-zoom-glyph-vertical",
			"function platinum-zoom-glyph-horizontal",
			"function platinum-collapse-glyph",
			"mixin platinum-window-undepressable",
			// Mac OS 8.5's held push button and the default button's ring,
			// each drawn by more than one rule.
			"function platinum-held-bevel",
			"mixin platinum-window-depressable",
			"mixin platinum-window-depressed",
			"function platinum-default-ring",
			"mixin platinum-depressable-default",
			"mixin platinum-depressable-box-shadow-active",
			"mixin platinum-halftone",
			"mixin platinum-title-bar-stripes",
			"mixin platinum-title-bar-bands",
			"mixin platinum-title-bar-inactive-icon",
			"mixin platinum-windoid-dots",
			"mixin platinum-windoid",
			"mixin platinum-windoid-title",
			"mixin platinum-xor-checker-frame",
		]);
		expect(declared("_scrollbars.scss")).toEqual([
			"mixin platinum-scrollbar-glyph-up",
			"mixin platinum-scrollbar-glyph-down",
			"mixin platinum-scrollbar-glyph-left",
			"mixin platinum-scrollbar-glyph-right",
			"mixin platinum-scrollbar-button-box",
			"mixin platinum-scrollbar-button-pressed",
			"mixin platinum-scrollbars",
			"mixin platinum-scroll-track-box",
			"mixin platinum-scroll-track-bevel-vertical",
			"mixin platinum-scroll-track-bevel-horizontal",
			"mixin platinum-scroll-corner",
			"mixin platinum-scrollbars-split-arrows",
			"mixin platinum-scrollbars-themed",
			"mixin platinum-scroll-thumb-box",
			"mixin platinum-scroll-thumb-grip-vertical",
			"mixin platinum-scroll-thumb-grip-horizontal",
			// Classicy's own scroll bars (ClassicyScrollArea), the same look.
			"mixin platinum-scroll-bar-parts",
			"mixin platinum-scroll-bar-parts-split-arrows",
			"mixin platinum-scroll-thumb-vertical",
			"mixin platinum-scroll-thumb-horizontal",
		]);
		expect(declared("_assets.scss")).toEqual([
			"mixin platinum-root-properties",
		]);
		for (const file of ["_mixins.scss", "_scrollbars.scss", "_assets.scss"])
			expect(readPlatinum(`${STYLES}/${file}`)).not.toMatch(
				/platinum[A-Z]|\bsb-(?:glyph|btn)|theme-halftone|[^-]encode-color|[^-]px-rect|[^-]no-select/,
			);
	});

	// Every piece of Platinum art is registered system art (Part E 2.1, 2.2),
	// read through `--classicy-art-*`, so _assets.scss embeds none.
	it("_assets.scss declares no art variables, only the root-properties mixin", () => {
		const assets = readPlatinum(`${STYLES}/_assets.scss`);
		expect(assets).not.toMatch(/^\$[\w-]+:/m);
		expect(assets).not.toMatch(/url\(/);
	});

	it("platinum-root-properties compiles to its pinned output", () =>
		expect(
			include(`${STYLES}/assets`, "platinum-root-properties", ""),
		).toMatchInlineSnapshot(`
			".x {
			  --classicy-color-picker-crayon-outline: rgba(0, 0, 0, 0.4);
			  --classicy-color-picker-crayon-facet-light: rgba(255, 255, 255, 0.25);
			  --classicy-color-picker-crayon-facet-dark: rgba(0, 0, 0, 0.2);
			  --classicy-color-picker-crayon-strip-dark: rgba(0, 0, 0, 0.22);
			  --classicy-color-picker-crayon-strip-light: rgba(255, 255, 255, 0.22);
			  --classicy-color-picker-crayon-gloss: rgba(255, 255, 255, 0.07);
			  --classicy-color-picker-crayon-band: rgba(255, 255, 255, 0.48);
			  --classicy-color-picker-crayon-line-1: rgba(0, 0, 0, 0.2);
			  --classicy-color-picker-crayon-line-2: rgba(0, 0, 0, 0.14);
			  --classicy-color-picker-crayon-end-outline: rgba(0, 0, 0, 0.28);
			  --classicy-color-picker-crosshair: #ffffff;
			}"
		`));

	// Sass evaluates a mixin body only when it is included, so each mixin is
	// included into `.x` and its whole output pinned: a body edit to any
	// Platinum mixin fails here. The snapshots were taken from the copies that
	// 4.1 proved compile exactly as their AppearanceManager/styles originals
	// (since deleted, ruling R7). One test per mixin, because an inline
	// snapshot cannot sit in a loop.
	const include = (use: string, name: string, args: string) =>
		compileString(
			`@use "${use}" as m;\n.x { @include m.${name}${args}; }`,
			LOAD,
		).css;
	const mixin = (name: string, args = "") =>
		include(`${STYLES}/mixins`, name, args);
	const scrollbarMixin = (name: string, args = "") =>
		include(`${STYLES}/scrollbars`, name, args);

	it("platinum-menu-frame compiles to its pinned output", () =>
		expect(mixin("platinum-menu-frame")).toMatchInlineSnapshot(`
			".x {
			  border: var(--menu-frame-border-width) solid var(--color-black);
			  box-shadow: none;
			  background: linear-gradient(var(--color-white), var(--color-white)) 0 0/calc(100% - var(--menu-frame-bevel-width)) var(--menu-frame-bevel-width) no-repeat, linear-gradient(var(--color-white), var(--color-white)) 0 0/var(--menu-frame-bevel-width) calc(100% - var(--menu-frame-bevel-width)) no-repeat, linear-gradient(var(--package-color-gray-ramp-step9, var(--color-system-04)), var(--package-color-gray-ramp-step9, var(--color-system-04))) 100% var(--menu-frame-bevel-width)/var(--menu-frame-bevel-width) calc(100% - var(--menu-frame-bevel-width)) no-repeat, linear-gradient(var(--package-color-gray-ramp-step9, var(--color-system-04)), var(--package-color-gray-ramp-step9, var(--color-system-04))) var(--menu-frame-bevel-width) 100%/calc(100% - var(--menu-frame-bevel-width)) var(--menu-frame-bevel-width) no-repeat, var(--color-system-02);
			}
			.x::before, .x::after {
			  content: "";
			  position: absolute;
			  background-color: var(--package-color-gray-ramp-step2, var(--color-system-07));
			  pointer-events: none;
			}
			.x::after {
			  top: var(--menu-frame-shadow-start);
			  right: calc((var(--menu-frame-border-width) + var(--menu-frame-shadow-gap) + var(--menu-frame-shadow-width)) * -1);
			  bottom: calc((var(--menu-frame-border-width) + var(--menu-frame-shadow-gap) + var(--menu-frame-shadow-width)) * -1);
			  width: var(--menu-frame-shadow-width);
			}
			.x::before {
			  left: var(--menu-frame-shadow-start);
			  right: calc((var(--menu-frame-border-width) + var(--menu-frame-shadow-gap) + var(--menu-frame-shadow-width)) * -1);
			  bottom: calc((var(--menu-frame-border-width) + var(--menu-frame-shadow-gap) + var(--menu-frame-shadow-width)) * -1);
			  height: var(--menu-frame-shadow-width);
			}"
		`));

	it("platinum-menu-divider compiles to its pinned output", () =>
		expect(mixin("platinum-menu-divider")).toMatchInlineSnapshot(`
			".x {
			  border-top-color: var(--package-color-gray-ramp-step8, var(--color-system-05));
			  border-bottom-color: var(--color-white);
			}"
		`));

	it("platinum-window-box-shadow compiles to its pinned output", () =>
		expect(mixin("platinum-window-box-shadow")).toMatchInlineSnapshot(`
			".x {
			  box-shadow: inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--package-color-gray-ramp-step9, var(--color-system-04)), inset var(--window-border-size) var(--window-border-size) var(--color-window-border-outset), calc(var(--window-border-size) + var(--window-border-size)) var(--window-border-size) 0 calc(var(--window-border-size) * -1) var(--color-black), var(--window-border-size) calc(var(--window-border-size) + var(--window-border-size)) 0 calc(var(--window-border-size) * -1) var(--color-black), calc(var(--window-border-size) + var(--window-border-size)) calc(var(--window-border-size) + var(--window-border-size)) 0 calc(var(--window-border-size) * -1) var(--color-black);
			}"
		`));

	it("platinum-box-shadow compiles to its pinned output", () =>
		expect(mixin("platinum-box-shadow")).toMatchInlineSnapshot(`
			".x {
			  box-shadow: inset var(--window-border-size) var(--window-border-size) var(--package-color-gray-ramp-step8, var(--color-system-05)), var(--window-border-size) var(--window-border-size) var(--color-window-border-outset);
			}"
		`));

	it("platinum-window-border compiles to its pinned output", () =>
		expect(mixin("platinum-window-border")).toMatchInlineSnapshot(`
			".x {
			  border: var(--window-border-size) solid var(--color-window-border);
			  box-shadow: inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--package-color-gray-ramp-step9, var(--color-system-04)), inset var(--window-border-size) var(--window-border-size) var(--color-window-border-outset), calc(var(--window-border-size) + var(--window-border-size)) var(--window-border-size) 0 calc(var(--window-border-size) * -1) var(--color-black), var(--window-border-size) calc(var(--window-border-size) + var(--window-border-size)) 0 calc(var(--window-border-size) * -1) var(--color-black), calc(var(--window-border-size) + var(--window-border-size)) calc(var(--window-border-size) + var(--window-border-size)) 0 calc(var(--window-border-size) * -1) var(--color-black);
			}"
		`));

	it("platinum-window-header-border compiles to its pinned output", () =>
		expect(mixin("platinum-window-header-border")).toMatchInlineSnapshot(`
			".x {
			  border: var(--window-border-size) solid var(--color-system-07);
			  border-bottom: var(--window-border-size) solid var(--color-system-05);
			  box-shadow: inset var(--window-border-size) var(--window-border-size) var(--color-window-border-outset);
			}"
		`));

	it("platinum-window-header-border-depressed compiles to its pinned output", () =>
		expect(
			mixin("platinum-window-header-border-depressed"),
		).toMatchInlineSnapshot(`
			".x {
			  box-shadow: inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--color-system-03), inset var(--window-border-size) var(--window-border-size) var(--color-system-05), var(--window-border-size) var(--window-border-size) var(--color-system-06);
			  border-bottom: var(--window-border-size) solid var(--color-black);
			  color: var(--color-black);
			}"
		`));

	it("platinum-window-inner-box-shadow compiles to its pinned output", () =>
		expect(mixin("platinum-window-inner-box-shadow")).toMatchInlineSnapshot(`
			".x {
			  box-shadow: calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--color-system-05), var(--window-border-size) var(--window-border-size) var(--color-window-border-outset);
			}"
		`));

	it("platinum-window-inner-box-shadow-outer compiles to its pinned output", () =>
		expect(
			mixin("platinum-window-inner-box-shadow-outer"),
		).toMatchInlineSnapshot(`
			".x {
			  box-shadow: calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--color-system-05);
			}"
		`));

	it("platinum-window-inner-border compiles to its pinned output", () =>
		expect(mixin("platinum-window-inner-border")).toMatchInlineSnapshot(`
			".x {
			  border: var(--window-border-size) solid var(--color-window-border);
			  box-shadow: calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--color-system-05), var(--window-border-size) var(--window-border-size) var(--color-window-border-outset);
			}"
		`));

	it("platinum-window-control-box-border compiles to its pinned output", () =>
		expect(mixin("platinum-window-control-box-border")).toMatchInlineSnapshot(`
			".x {
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 0 var(--color-system-03), inset calc((var(--window-border-size)) * -1) calc((var(--window-border-size)) * -1) 0 0 var(--color-system-05);
			  border: var(--window-border-size) solid var(--package-color-gray-ramp-step2, var(--color-system-07));
			}"
		`));

	// The published names a host may still call bare: the registered
	// document box faces, the pressed one while held.
	it("platinum-window-control-box and -depressable compile with no arguments", () => {
		for (const name of [
			"platinum-window-control-box",
			"platinum-window-control-box-depressable",
		]) {
			const css = mixin(name);
			expect(css, name).toMatch(
				/background: var\(--classicy-art-window-dither\) 0 0 \/ 100% 100% no-repeat;/,
			);
			expect(css, name).toMatch(
				/\.x:active \{\n\s+background-image: var\(--classicy-art-window-control-box-pressed\);/,
			);
		}
	});

	it("platinum-window-control-box compiles to its pinned output", () =>
		expect(
			mixin(
				"platinum-window-control-box",
				"(var(--face), var(--pressed), m.platinum-zoom-glyph(var(--inset)))",
			),
		).toMatchInlineSnapshot(`
			".x {
			  box-sizing: border-box;
			  border: var(--window-border-size) solid var(--package-color-gray-ramp-step2, var(--color-system-07));
			  box-shadow: none;
			  background: linear-gradient(var(--package-color-gray-ramp-step2, var(--color-system-07)), var(--package-color-gray-ramp-step2, var(--color-system-07))) 0 var(--inset)/calc(var(--inset) + var(--window-border-size)) var(--window-border-size) no-repeat, linear-gradient(var(--package-color-gray-ramp-step2, var(--color-system-07)), var(--package-color-gray-ramp-step2, var(--color-system-07))) var(--inset) 0/var(--window-border-size) calc(var(--inset) + var(--window-border-size)) no-repeat, var(--face) 0 0 / 100% 100% no-repeat;
			}
			.x::before, .x::after {
			  content: none;
			}
			.x:active {
			  background-image: linear-gradient(var(--package-color-gray-ramp-step2, var(--color-system-07)), var(--package-color-gray-ramp-step2, var(--color-system-07))), linear-gradient(var(--package-color-gray-ramp-step2, var(--color-system-07)), var(--package-color-gray-ramp-step2, var(--color-system-07))), var(--pressed);
			}"
		`));

	it("platinum-collapse-glyph compiles to its pinned output", () =>
		expect(
			compileString(
				`@use "${STYLES}/mixins" as m;\n.x { background: m.platinum-collapse-glyph(var(--inset)); }\n.y { background: m.platinum-collapse-glyph(var(--inset), $down: true); }`,
				LOAD,
			).css,
		).toMatchInlineSnapshot(`
			".x {
			  background: linear-gradient(var(--package-color-gray-ramp-step2, var(--color-system-07)), var(--package-color-gray-ramp-step2, var(--color-system-07))) 0 calc(var(--inset) - var(--control-frame-width))/100% var(--window-border-size) no-repeat, linear-gradient(var(--package-color-gray-ramp-step2, var(--color-system-07)), var(--package-color-gray-ramp-step2, var(--color-system-07))) 0 var(--inset)/100% var(--window-border-size) no-repeat;
			}

			.y {
			  background: linear-gradient(var(--package-color-gray-ramp-step2, var(--color-system-07)), var(--package-color-gray-ramp-step2, var(--color-system-07))) calc(var(--inset) - var(--control-frame-width)) 0/var(--window-border-size) 100% no-repeat, linear-gradient(var(--package-color-gray-ramp-step2, var(--color-system-07)), var(--package-color-gray-ramp-step2, var(--color-system-07))) var(--inset) 0/var(--window-border-size) 100% no-repeat;
			}"
		`));

	it("platinum-window-header compiles to its pinned output", () =>
		expect(
			mixin("platinum-window-header", "(var(--light))"),
		).toMatchInlineSnapshot(`
			".x {
			  box-sizing: content-box;
			  height: var(--control-row-height);
			  padding-top: var(--window-border-size);
			  padding-bottom: var(--window-border-size);
			  border: var(--window-border-size) solid var(--color-window-border);
			  background-color: var(--color-system-02);
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 0 var(--color-white), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 0 var(--color-system-04), calc(var(--window-border-size) * -1) 0 0 0 var(--package-color-gray-ramp-step9, var(--color-system-04)), 0 calc(var(--window-border-size) * -1) 0 0 var(--package-color-gray-ramp-step9, var(--color-system-04)), calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 0 var(--package-color-gray-ramp-step9, var(--color-system-04)), var(--window-border-size) 0 0 0 var(--light);
			}
			.x::before, .x::after {
			  position: absolute;
			  width: var(--window-border-size);
			  height: var(--window-border-size);
			  content: "";
			  background-color: var(--color-system-02);
			  pointer-events: none;
			}
			.x::before {
			  top: 0;
			  right: 0;
			}
			.x::after {
			  bottom: 0;
			  left: 0;
			}"
		`));

	it("platinum-title-bar-inactive-icon compiles to its pinned output", () =>
		expect(mixin("platinum-title-bar-inactive-icon")).toMatchInlineSnapshot(`
			".x .classicyWindowIcon img {
			  filter: invert(1) brightness(0.5) invert(1);
			}
			.x .classicyWindowIconVolume {
			  visibility: hidden;
			}"
		`));

	it("platinum-window-undepressable compiles to its pinned output", () =>
		expect(mixin("platinum-window-undepressable")).toMatchInlineSnapshot(`
			".x {
			  box-shadow: inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--color-system-05), inset calc(var(--control-frame-width) * -1) calc(var(--control-frame-width) * -1) var(--color-system-04), inset var(--window-border-size) var(--window-border-size) var(--color-system-04), inset var(--control-frame-width) var(--control-frame-width) var(--color-white);
			  background-color: var(--color-system-02);
			  border: var(--window-border-size) solid var(--color-black);
			  border-radius: var(--window-padding-size);
			}"
		`));

	it("platinum-window-depressable compiles to its pinned output", () =>
		expect(mixin("platinum-window-depressable")).toMatchInlineSnapshot(`
			".x {
			  box-shadow: inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--color-system-05), inset calc(var(--control-frame-width) * -1) calc(var(--control-frame-width) * -1) var(--color-system-04), inset var(--window-border-size) var(--window-border-size) var(--color-system-04), inset var(--control-frame-width) var(--control-frame-width) var(--color-white);
			  background-color: var(--color-system-02);
			  border: var(--window-border-size) solid var(--color-black);
			  border-radius: var(--window-padding-size);
			}
			.x:active {
			  box-shadow: inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--package-color-gray-ramp-step8, var(--color-system-05)), inset calc(var(--control-frame-width) * -1) calc(var(--control-frame-width) * -1) var(--package-color-gray-ramp-step7, var(--color-system-05)), inset var(--window-border-size) var(--window-border-size) var(--package-color-gray-ramp-step4, var(--color-system-06)), inset var(--control-frame-width) var(--control-frame-width) var(--package-color-gray-ramp-step5, var(--color-system-06));
			  background-color: var(--package-color-gray-ramp-step6, var(--color-system-05));
			  color: var(--color-white);
			}
			.x:disabled {
			  box-shadow: none;
			  background-color: var(--color-system-02);
			  border-color: var(--package-color-gray-ramp-step8, var(--color-system-05));
			  color: var(--package-color-gray-ramp-step7, var(--color-system-05));
			}
			.x:disabled * {
			  color: var(--package-color-gray-ramp-step7, var(--color-system-05));
			}"
		`));

	it("platinum-window-depressed compiles to its pinned output", () =>
		expect(mixin("platinum-window-depressed")).toMatchInlineSnapshot(`
			".x {
			  border-radius: var(--window-padding-size);
			  box-shadow: inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--package-color-gray-ramp-step8, var(--color-system-05)), inset calc(var(--control-frame-width) * -1) calc(var(--control-frame-width) * -1) var(--package-color-gray-ramp-step7, var(--color-system-05)), inset var(--window-border-size) var(--window-border-size) var(--package-color-gray-ramp-step4, var(--color-system-06)), inset var(--control-frame-width) var(--control-frame-width) var(--package-color-gray-ramp-step5, var(--color-system-06));
			  background-color: var(--package-color-gray-ramp-step6, var(--color-system-05));
			  color: var(--color-white);
			}"
		`));

	it("platinum-depressable-default compiles to its pinned output", () =>
		expect(mixin("platinum-depressable-default")).toMatchInlineSnapshot(`
			".x {
			  box-shadow: inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--color-system-05), inset calc(var(--control-frame-width) * -1) calc(var(--control-frame-width) * -1) var(--color-system-04), inset var(--window-border-size) var(--window-border-size) var(--color-system-04), inset var(--control-frame-width) var(--control-frame-width) var(--color-white);
			  background-color: var(--color-system-02);
			  border: var(--window-border-size) solid var(--color-black);
			  border-radius: var(--window-padding-size);
			}
			.x:active {
			  box-shadow: inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--package-color-gray-ramp-step8, var(--color-system-05)), inset calc(var(--control-frame-width) * -1) calc(var(--control-frame-width) * -1) var(--package-color-gray-ramp-step7, var(--color-system-05)), inset var(--window-border-size) var(--window-border-size) var(--package-color-gray-ramp-step4, var(--color-system-06)), inset var(--control-frame-width) var(--control-frame-width) var(--package-color-gray-ramp-step5, var(--color-system-06));
			  background-color: var(--package-color-gray-ramp-step6, var(--color-system-05));
			  color: var(--color-white);
			}
			.x:disabled {
			  box-shadow: none;
			  background-color: var(--color-system-02);
			  border-color: var(--package-color-gray-ramp-step8, var(--color-system-05));
			  color: var(--package-color-gray-ramp-step7, var(--color-system-05));
			}
			.x:disabled * {
			  color: var(--package-color-gray-ramp-step7, var(--color-system-05));
			}
			.x {
			  box-shadow: 0 0 0 var(--window-border-size) var(--color-system-04), 0 0 0 var(--control-frame-width) var(--color-system-02), 0 0 0 var(--control-bevel-md) var(--color-black), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 0 var(--color-system-05), inset var(--window-border-size) var(--window-border-size) 0 0 var(--color-system-06);
			}
			.x:active {
			  box-shadow: 0 0 0 var(--window-border-size) var(--color-system-04), var(--window-border-size) var(--window-border-size) 0 var(--window-border-size) var(--package-color-gray-ramp-step7, var(--color-system-05)), 0 0 0 var(--control-frame-width) var(--color-system-02), 0 0 0 var(--button-default-ring) var(--color-black), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--package-color-gray-ramp-step8, var(--color-system-05)), inset calc(var(--control-frame-width) * -1) calc(var(--control-frame-width) * -1) var(--package-color-gray-ramp-step7, var(--color-system-05)), inset var(--window-border-size) var(--window-border-size) var(--package-color-gray-ramp-step4, var(--color-system-06)), inset var(--control-frame-width) var(--control-frame-width) var(--package-color-gray-ramp-step5, var(--color-system-06));
			}"
		`));

	it("platinum-depressable-box-shadow-active compiles to its pinned output", () =>
		expect(
			mixin("platinum-depressable-box-shadow-active"),
		).toMatchInlineSnapshot(`
			".x {
			  box-shadow: 0 0 0 var(--window-border-size) var(--color-system-04), var(--window-border-size) var(--window-border-size) 0 var(--window-border-size) var(--package-color-gray-ramp-step7, var(--color-system-05)), 0 0 0 var(--control-frame-width) var(--color-system-02), 0 0 0 var(--button-default-ring) var(--color-black), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) var(--package-color-gray-ramp-step8, var(--color-system-05)), inset calc(var(--control-frame-width) * -1) calc(var(--control-frame-width) * -1) var(--package-color-gray-ramp-step7, var(--color-system-05)), inset var(--window-border-size) var(--window-border-size) var(--package-color-gray-ramp-step4, var(--color-system-06)), inset var(--control-frame-width) var(--control-frame-width) var(--package-color-gray-ramp-step5, var(--color-system-06));
			}"
		`));

	it("platinum-halftone compiles to its pinned output", () =>
		expect(
			mixin("platinum-halftone", '("--color-system-05", 10%)'),
		).toMatchInlineSnapshot(`
			".x {
			  position: relative;
			  isolation: isolate;
			}
			.x::before {
			  content: "";
			  position: absolute;
			  inset: 0;
			  z-index: -1;
			  pointer-events: none;
			  background-color: var(--color-system-05);
			  mask-image: var(--classicy-art-halftone);
			  mask-repeat: repeat;
			  mask-size: 10%;
			}"
		`));

	it("platinum-halftone defaults to --color-black at 5%", () => {
		const css = mixin("platinum-halftone");
		expect(css).toContain("background-color: var(--color-black);");
		expect(css).toContain("mask-size: 5%;");
	});

	it("platinum-halftone takes a custom-property name, not a color", () =>
		expect(() => mixin("platinum-halftone", "(#000000, 7%)")).toThrow(
			/custom-property name/,
		));

	it("platinum-title-bar-stripes compiles to its pinned output", () =>
		expect(mixin("platinum-title-bar-stripes")).toMatchInlineSnapshot(`
			".x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleCenter,
			.x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleLeft,
			.x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleRight {
			  background: linear-gradient(to bottom, transparent 50%, var(--color-window-frame) 50%) left top/var(--window-border-size) calc(var(--window-border-size) + var(--window-border-size)) repeat-y, linear-gradient(to bottom, var(--color-window-frame) 50%, transparent 50%) right top/var(--window-border-size) calc(var(--window-border-size) + var(--window-border-size)) repeat-y, var(--classicy-art-window-stripes) left top/calc(var(--window-border-size) + var(--window-border-size)) calc(var(--window-border-size) + var(--window-border-size)) repeat;
			}
			.x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleLeft:before, .x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleLeft:after,
			.x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleRight:before,
			.x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleRight:after {
			  background-image: linear-gradient(transparent, transparent);
			}"
		`));

	it("platinum-title-bar-stripes compiles to its pinned output, red", () =>
		expect(
			mixin(
				"platinum-title-bar-stripes",
				'("-red", $ground: var(--color-error), $face: var(--color-white))',
			),
		).toMatchInlineSnapshot(`
			".x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleCenter,
			.x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleLeft,
			.x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleRight {
			  background: linear-gradient(to bottom, transparent 50%, var(--color-white) 50%) left top/var(--window-border-size) calc(var(--window-border-size) + var(--window-border-size)) repeat-y, linear-gradient(to bottom, var(--color-white) 50%, transparent 50%) right top/var(--window-border-size) calc(var(--window-border-size) + var(--window-border-size)) repeat-y, var(--classicy-art-window-stripes-red) left top/calc(var(--window-border-size) + var(--window-border-size)) calc(var(--window-border-size) + var(--window-border-size)) repeat;
			  background-color: var(--color-error);
			}
			.x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleLeft:before, .x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleLeft:after,
			.x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleRight:before,
			.x .classicyWindowTitleBar .classicyWindowTitle .classicyWindowTitleRight:after {
			  background-image: linear-gradient(transparent, transparent);
			}"
		`));

	it("platinum-windoid-dots compiles to its pinned output", () =>
		expect(
			mixin("platinum-windoid-dots", "(var(--color-black))"),
		).toMatchInlineSnapshot(`
			".x {
			  background-image: linear-gradient(to bottom, var(--color-system-03) var(--window-border-size), transparent var(--window-border-size)), var(--classicy-art-window-utility-texture), linear-gradient(to bottom, var(--color-system-03) var(--window-border-size), transparent var(--window-border-size), transparent calc(var(--window-border-size) + var(--window-border-size)), var(--color-system-03) calc(var(--window-border-size) + var(--window-border-size))), linear-gradient(to right, transparent var(--window-border-size), var(--color-black) var(--window-border-size), var(--color-black) calc(var(--window-border-size) + var(--window-border-size)), transparent calc(var(--window-border-size) + var(--window-border-size)));
			  background-position: right top, 0 0, 0 0, 0 0;
			  background-size: var(--window-border-size) var(--window-utility-dot-cell), var(--window-utility-dot-cell) var(--window-utility-dot-cell), var(--window-utility-dot-cell) var(--window-utility-dot-cell), var(--window-utility-dot-cell) var(--window-utility-dot-cell);
			  background-repeat: repeat-y, repeat, repeat, repeat;
			}"
		`));

	it("platinum-scrollbar-glyph-up compiles to its pinned output", () =>
		expect(
			scrollbarMixin("platinum-scrollbar-glyph-up", "(var(--color-system-02))"),
		).toMatchInlineSnapshot(`
			".x {
			  background: linear-gradient(transparent 75%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 2) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(transparent 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 1.5) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) / 2) var(--window-scrollbar-arrow-size) no-repeat, var(--color-system-02);
			}"
		`));

	it("platinum-scrollbar-glyph-down compiles to its pinned output", () =>
		expect(
			scrollbarMixin("platinum-scrollbar-glyph-down", "(white)"),
		).toMatchInlineSnapshot(`
			".x {
			  background: linear-gradient(0deg, transparent 75%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 2) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(0deg, transparent 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 1.5) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(0deg, transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) / 2) var(--window-scrollbar-arrow-size) no-repeat, white;
			}"
		`));

	it("platinum-scrollbar-glyph-left compiles to its pinned output", () =>
		expect(
			scrollbarMixin("platinum-scrollbar-glyph-left", "(white)"),
		).toMatchInlineSnapshot(`
			".x {
			  background: linear-gradient(90deg, transparent 75%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 2) no-repeat, linear-gradient(90deg, transparent 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 1.5) no-repeat, linear-gradient(90deg, transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) / 2) no-repeat, white;
			}"
		`));

	it("platinum-scrollbar-glyph-right compiles to its pinned output", () =>
		expect(
			scrollbarMixin("platinum-scrollbar-glyph-right", "(white)"),
		).toMatchInlineSnapshot(`
			".x {
			  background: linear-gradient(270deg, transparent 75%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 2) no-repeat, linear-gradient(270deg, transparent 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 1.5) no-repeat, linear-gradient(270deg, transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) / 2) no-repeat, white;
			}"
		`));

	it("platinum-scrollbar-button-box compiles to its pinned output", () =>
		expect(
			scrollbarMixin("platinum-scrollbar-button-box"),
		).toMatchInlineSnapshot(`
			".x {
			  display: block;
			  width: var(--window-scrollbar-size);
			  height: var(--window-scrollbar-size);
			}"
		`));

	it("platinum-scrollbar-button-pressed compiles to its pinned output", () =>
		expect(
			scrollbarMixin("platinum-scrollbar-button-pressed"),
		).toMatchInlineSnapshot(`
			".x {
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 var(--color-system-07), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 var(--color-system-07);
			}"
		`));

	it("platinum-scrollbars compiles to its pinned output", () =>
		expect(scrollbarMixin("platinum-scrollbars")).toMatchInlineSnapshot(`
			"@supports not selector(::-webkit-scrollbar) {
			  .x {
			    scrollbar-width: auto;
			    scrollbar-color: var(--color-theme-03) var(--color-system-04);
			  }
			}
			.x::-webkit-scrollbar {
			  width: var(--window-scrollbar-size);
			  height: var(--window-scrollbar-size);
			}
			.x::-webkit-scrollbar-button:end:vertical {
			  display: block;
			  width: var(--window-scrollbar-size);
			  height: var(--window-scrollbar-size);
			  background-color: var(--color-system-02);
			  border-left: var(--window-border-size) solid var(--color-black);
			  border-right: var(--window-border-size) solid var(--color-black);
			  border-top: var(--window-border-size) solid var(--color-black);
			}
			.x::-webkit-scrollbar-button:end:vertical:decrement {
			  background: linear-gradient(transparent 75%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 2) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(transparent 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 1.5) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) / 2) var(--window-scrollbar-arrow-size) no-repeat, var(--color-system-02);
			  border-bottom: var(--window-border-size) solid var(--color-black);
			}
			.x::-webkit-scrollbar-button:end:vertical:decrement:active {
			  background: linear-gradient(transparent 75%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 2) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(transparent 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 1.5) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) / 2) var(--window-scrollbar-arrow-size) no-repeat, var(--color-system-06);
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 var(--color-system-07), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 var(--color-system-07);
			}
			.x::-webkit-scrollbar-button:end:vertical:increment {
			  background: linear-gradient(0deg, transparent 75%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 2) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(0deg, transparent 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 1.5) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(0deg, transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) / 2) var(--window-scrollbar-arrow-size) no-repeat, var(--color-system-02);
			}
			.x::-webkit-scrollbar-button:end:vertical:increment:active {
			  background: linear-gradient(0deg, transparent 75%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 2) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(0deg, transparent 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 1.5) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(0deg, transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) / 2) var(--window-scrollbar-arrow-size) no-repeat, var(--color-system-06);
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 var(--color-system-07), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 var(--color-system-07);
			}
			.x::-webkit-scrollbar-button:end:horizontal {
			  display: block;
			  width: var(--window-scrollbar-size);
			  height: var(--window-scrollbar-size);
			  background-color: var(--color-system-02);
			  border-top: var(--window-border-size) solid var(--color-black);
			  border-bottom: var(--window-border-size) solid var(--color-black);
			  border-left: var(--window-border-size) solid var(--color-black);
			}
			.x::-webkit-scrollbar-button:end:horizontal:decrement {
			  background: linear-gradient(90deg, transparent 75%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 2) no-repeat, linear-gradient(90deg, transparent 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 1.5) no-repeat, linear-gradient(90deg, transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) / 2) no-repeat, var(--color-system-02);
			  border-right: var(--window-border-size) solid var(--color-black);
			}
			.x::-webkit-scrollbar-button:end:horizontal:decrement:active {
			  background: linear-gradient(90deg, transparent 75%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 2) no-repeat, linear-gradient(90deg, transparent 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 1.5) no-repeat, linear-gradient(90deg, transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) / 2) no-repeat, var(--color-system-06);
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 var(--color-system-07), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 var(--color-system-07);
			}
			.x::-webkit-scrollbar-button:end:horizontal:increment {
			  background: linear-gradient(270deg, transparent 75%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 2) no-repeat, linear-gradient(270deg, transparent 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 1.5) no-repeat, linear-gradient(270deg, transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) / 2) no-repeat, var(--color-system-02);
			}
			.x::-webkit-scrollbar-button:end:horizontal:increment:active {
			  background: linear-gradient(270deg, transparent 75%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 2) no-repeat, linear-gradient(270deg, transparent 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 1.5) no-repeat, linear-gradient(270deg, transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) / 2) no-repeat, var(--color-system-06);
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 var(--color-system-07), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 var(--color-system-07);
			}
			.x::-webkit-scrollbar-track {
			  background-color: var(--color-system-04);
			  border: var(--window-border-size) solid var(--color-black);
			}
			.x::-webkit-scrollbar-track:vertical {
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 var(--color-system-06), inset calc(var(--window-border-size) * -1) var(--control-frame-width) 0 var(--color-system-03), inset var(--control-frame-width) 0 0 color-mix(in srgb, var(--color-black) 25%, transparent), inset calc(var(--control-frame-width) * -1) 0 0 color-mix(in srgb, var(--color-white) 25%, transparent);
			}
			.x::-webkit-scrollbar-track:horizontal {
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 var(--color-system-06), inset var(--control-frame-width) calc(var(--window-border-size) * -1) 0 var(--color-system-03), inset var(--control-frame-width) 0 0 color-mix(in srgb, var(--color-black) 25%, transparent), inset calc(var(--control-frame-width) * -1) 0 0 color-mix(in srgb, var(--color-white) 25%, transparent);
			}
			.x::-webkit-scrollbar-corner {
			  border-top: var(--window-border-size) solid var(--color-black);
			  border-left: var(--window-border-size) solid var(--color-black);
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 var(--color-white);
			  background: var(--color-system-03);
			}"
		`));

	it("platinum-scrollbars-split-arrows compiles to its pinned output", () =>
		expect(
			scrollbarMixin("platinum-scrollbars-split-arrows"),
		).toMatchInlineSnapshot(`
			".x::-webkit-scrollbar-button:end:vertical:decrement, .x::-webkit-scrollbar-button:end:horizontal:decrement {
			  display: none;
			}
			.x::-webkit-scrollbar-button:start:vertical:decrement {
			  display: block;
			  width: var(--window-scrollbar-size);
			  height: var(--window-scrollbar-size);
			  background-color: var(--color-system-02);
			  border-left: var(--window-border-size) solid var(--color-black);
			  border-right: var(--window-border-size) solid var(--color-black);
			  border-bottom: var(--window-border-size) solid var(--color-black);
			  background: linear-gradient(transparent 75%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 2) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(transparent 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 1.5) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) / 2) var(--window-scrollbar-arrow-size) no-repeat, var(--color-system-02);
			}
			.x::-webkit-scrollbar-button:start:vertical:decrement:active {
			  background: linear-gradient(transparent 75%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 2) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(transparent 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) * 1.5) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/calc(var(--window-scrollbar-arrow-size) / 2) var(--window-scrollbar-arrow-size) no-repeat, var(--color-system-06);
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 var(--color-system-07), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 var(--color-system-07);
			}
			.x::-webkit-scrollbar-button:start:horizontal:decrement {
			  display: block;
			  width: var(--window-scrollbar-size);
			  height: var(--window-scrollbar-size);
			  background-color: var(--color-system-02);
			  border-top: var(--window-border-size) solid var(--color-black);
			  border-bottom: var(--window-border-size) solid var(--color-black);
			  border-right: var(--window-border-size) solid var(--color-black);
			  background: linear-gradient(90deg, transparent 75%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 2) no-repeat, linear-gradient(90deg, transparent 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 1.5) no-repeat, linear-gradient(90deg, transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) / 2) no-repeat, var(--color-system-02);
			}
			.x::-webkit-scrollbar-button:start:horizontal:decrement:active {
			  background: linear-gradient(90deg, transparent 75%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 2) no-repeat, linear-gradient(90deg, transparent 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) * 1.5) no-repeat, linear-gradient(90deg, transparent 25%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) var(--window-scrollbar-arrow-size) no-repeat, linear-gradient(var(--color-black) 50%, var(--color-black) 0) 50%/var(--window-scrollbar-arrow-size) calc(var(--window-scrollbar-arrow-size) / 2) no-repeat, var(--color-system-06);
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 var(--color-system-07), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 var(--color-system-07);
			}"
		`));

	it("platinum-scrollbars-themed compiles to its pinned output", () =>
		expect(scrollbarMixin("platinum-scrollbars-themed")).toMatchInlineSnapshot(`
			".x::-webkit-scrollbar-thumb {
			  min-width: var(--window-control-size);
			  min-height: var(--window-control-size);
			  border: var(--window-border-size) solid var(--color-theme-07);
			  box-shadow: inset var(--window-border-size) var(--window-border-size) 0 var(--color-system-02), inset calc(var(--window-border-size) * -1) calc(var(--window-border-size) * -1) 0 var(--color-theme-04);
			}
			.x::-webkit-scrollbar-thumb:vertical {
			  background: linear-gradient(transparent 12.5%, var(--color-theme-05) 0, var(--color-theme-05) 25%, transparent 0, transparent 37.5%, var(--color-theme-05) 0, var(--color-theme-05) 50%, transparent 0, transparent 62.5%, var(--color-theme-05) 0, var(--color-theme-05) 75%, transparent 0, transparent 87.5%, var(--color-theme-05) 0) 50%/var(--scrollbar-thumb-grip-width) var(--scrollbar-thumb-grip-height) no-repeat, linear-gradient(var(--color-theme-01) 12.5%, transparent 0, transparent 25%, var(--color-theme-01) 0, var(--color-theme-01) 37.5%, transparent 0, transparent 50%, var(--color-theme-01) 0, var(--color-theme-01) 62.5%, transparent 0, transparent 75%, var(--color-theme-01) 0, var(--color-theme-01) 87.5%, transparent 0) 49%/var(--scrollbar-thumb-grip-width) var(--scrollbar-thumb-grip-height) no-repeat, var(--color-theme-03);
			}
			.x::-webkit-scrollbar-thumb:horizontal {
			  background: linear-gradient(90deg, transparent 12.5%, var(--color-theme-05) 0, var(--color-theme-05) 25%, transparent 0, transparent 37.5%, var(--color-theme-05) 0, var(--color-theme-05) 50%, transparent 0, transparent 62.5%, var(--color-theme-05) 0, var(--color-theme-05) 75%, transparent 0, transparent 87.5%, var(--color-theme-05) 0) 50%/var(--scrollbar-thumb-grip-height) var(--scrollbar-thumb-grip-width) no-repeat, linear-gradient(90deg, var(--color-theme-01) 12.5%, transparent 0, transparent 25%, var(--color-theme-01) 0, var(--color-theme-01) 37.5%, transparent 0, transparent 50%, var(--color-theme-01) 0, var(--color-theme-01) 62.5%, transparent 0, transparent 75%, var(--color-theme-01) 0, var(--color-theme-01) 87.5%, transparent 0) center 49%/var(--scrollbar-thumb-grip-height) var(--scrollbar-thumb-grip-width) no-repeat, var(--color-theme-03);
			}"
		`));

	// The mixins local to a component partial (the Control Strip bevels, the
	// slider thumb), which the package's `./scss/*` wildcard export
	// also exposes, pinned the same way. The Part B final review matched their
	// compiled declarations against the originals in ClassicyControlStrip.scss
	// and ClassicySlider.scss; the slider thumb is included with the normal
	// (raised) body gradient its first call site passes.
	const controlStripMixin = (name: string) =>
		include(`${STYLES}/components/ControlStrip`, name, "");

	it("platinum-control-strip-bevel-raised compiles to its pinned output", () =>
		expect(
			controlStripMixin("platinum-control-strip-bevel-raised"),
		).toMatchInlineSnapshot(`
			".x {
			  background: linear-gradient(var(--color-white), var(--color-white)) var(--control-strip-bevel-width) var(--control-strip-bevel-width)/calc(100% - var(--control-strip-bevel-width) * 3) var(--control-strip-bevel-width) no-repeat, linear-gradient(var(--color-white), var(--color-white)) var(--control-strip-bevel-width) var(--control-strip-bevel-width)/var(--control-strip-bevel-width) calc(100% - var(--control-strip-bevel-width) * 3) no-repeat, linear-gradient(var(--package-color-control-strip-shadow, var(--color-system-04)), var(--package-color-control-strip-shadow, var(--color-system-04))) calc(100% - var(--control-strip-bevel-width)) calc(var(--control-strip-bevel-width) * 2)/var(--control-strip-bevel-width) calc(100% - var(--control-strip-bevel-width) * 4) no-repeat, linear-gradient(var(--package-color-control-strip-shadow, var(--color-system-04)), var(--package-color-control-strip-shadow, var(--color-system-04))) calc(var(--control-strip-bevel-width) * 2) calc(100% - var(--control-strip-bevel-width))/calc(100% - var(--control-strip-bevel-width) * 3) var(--control-strip-bevel-width) no-repeat, linear-gradient(var(--color-system-05), var(--color-system-05)) 100% var(--control-strip-bevel-width)/var(--control-strip-bevel-width) calc(100% - var(--control-strip-bevel-width)) no-repeat, linear-gradient(var(--color-system-05), var(--color-system-05)) var(--control-strip-bevel-width) 100%/calc(100% - var(--control-strip-bevel-width)) var(--control-strip-bevel-width) no-repeat, var(--package-color-control-strip-face, var(--color-system-03));
			}"
		`));

	it("platinum-control-strip-bevel-recessed compiles to its pinned output", () =>
		expect(
			controlStripMixin("platinum-control-strip-bevel-recessed"),
		).toMatchInlineSnapshot(`
			".x {
			  background: linear-gradient(var(--color-system-05), var(--color-system-05)) 0 0/var(--control-strip-bevel-width) calc(100% - var(--control-strip-bevel-width)) no-repeat, linear-gradient(var(--color-system-05), var(--color-system-05)) 0 0/calc(100% - var(--control-strip-bevel-width)) var(--control-strip-bevel-width) no-repeat, linear-gradient(var(--color-white), var(--color-white)) 100% var(--control-strip-bevel-width)/var(--control-strip-bevel-width) calc(100% - var(--control-strip-bevel-width)) no-repeat, linear-gradient(var(--color-white), var(--color-white)) var(--control-strip-bevel-width) 100%/calc(100% - var(--control-strip-bevel-width)) var(--control-strip-bevel-width) no-repeat, var(--package-color-control-strip-face, var(--color-system-03));
			}"
		`));

	it("platinum-control-strip-bevel-pressed compiles to its pinned output", () =>
		expect(
			controlStripMixin("platinum-control-strip-bevel-pressed"),
		).toMatchInlineSnapshot(`
			".x {
			  background: linear-gradient(var(--package-color-control-strip-dark-edge, var(--color-system-06)), var(--package-color-control-strip-dark-edge, var(--color-system-06))) 0 0/calc(100% - var(--control-strip-bevel-width)) var(--control-strip-bevel-width) no-repeat, linear-gradient(var(--package-color-control-strip-dark-edge, var(--color-system-06)), var(--package-color-control-strip-dark-edge, var(--color-system-06))) 0 var(--control-strip-bevel-width)/calc(100% - var(--control-strip-bevel-width) * 2) var(--control-strip-bevel-width) no-repeat, linear-gradient(var(--package-color-control-strip-dark-edge, var(--color-system-06)), var(--package-color-control-strip-dark-edge, var(--color-system-06))) 0 0/var(--control-strip-bevel-width) calc(100% - var(--control-strip-bevel-width)) no-repeat, linear-gradient(var(--package-color-control-strip-dark-edge, var(--color-system-06)), var(--package-color-control-strip-dark-edge, var(--color-system-06))) var(--control-strip-bevel-width) 0/var(--control-strip-bevel-width) calc(100% - var(--control-strip-bevel-width) * 2) no-repeat, linear-gradient(var(--package-color-control-strip-face, var(--color-system-03)), var(--package-color-control-strip-face, var(--color-system-03))) 100% var(--control-strip-bevel-width)/var(--control-strip-bevel-width) calc(100% - var(--control-strip-bevel-width)) no-repeat, linear-gradient(var(--package-color-control-strip-face, var(--color-system-03)), var(--package-color-control-strip-face, var(--color-system-03))) calc(100% - var(--control-strip-bevel-width)) var(--control-strip-bevel-width)/var(--control-strip-bevel-width) calc(100% - var(--control-strip-bevel-width)) no-repeat, linear-gradient(var(--package-color-control-strip-face, var(--color-system-03)), var(--package-color-control-strip-face, var(--color-system-03))) var(--control-strip-bevel-width) calc(100% - var(--control-strip-bevel-width))/calc(100% - var(--control-strip-bevel-width)) var(--control-strip-bevel-width) no-repeat, linear-gradient(var(--package-color-control-strip-face, var(--color-system-03)), var(--package-color-control-strip-face, var(--color-system-03))) var(--control-strip-bevel-width) 100%/calc(100% - var(--control-strip-bevel-width)) var(--control-strip-bevel-width) no-repeat, var(--color-system-05);
			}"
		`));
});
