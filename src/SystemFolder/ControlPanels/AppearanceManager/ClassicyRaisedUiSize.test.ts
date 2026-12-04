// Chrome round 6, finding 2 and its class: at a raised UI size (the Fonts
// tab) nothing clips or runs over anything else. The core's share: the
// window title bar's rows and the screen menu bar's band hold the title's
// line, tabs hold their label, the time picker's fields their digits, and the
// Appearance Manager's theme file buttons wrap rather than shrink under their
// titles. Every shipped package's default is unchanged.
import "@classicy/appearance-platinum";
import "@classicy/appearance-system7";
import "@classicy/appearance-windows98";
import { describe, expect, it } from "vitest";
import {
	compileScss,
	cssDeclarations,
	parseCssRules,
	scssRule,
} from "@/__tests__/compiledCss";
import { getClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackageRegistry";
import {
	type ClassicyTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";

const defaultsOf = (packageId: string): ClassicyTheme => {
	const theme = getClassicyAppearancePackage(packageId)?.defaults;
	expect(theme, packageId).toBeTruthy();
	return theme as ClassicyTheme;
};

/** The theme's variables in px, its UI size set to `uiSize` when given. */
const varsOf = (
	theme: ClassicyTheme,
	uiSize?: number,
): Record<string, number> => {
	const vars = getThemeVars(
		uiSize === undefined
			? theme
			: { ...theme, typography: { ...theme.typography, uiSize } },
	) as Record<string, string>;
	const out: Record<string, number> = {};
	for (const [name, value] of Object.entries(vars))
		if (/^-?\d+(\.\d+)?px$/.test(value)) out[name] = Number.parseFloat(value);
	return out;
};

/** A length (`calc()`, `max()`, a lone `var()` or px) in px. */
const px = (value: string, vars: Record<string, number>): number => {
	const text = value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
		expect(vars[name], name).toBeTypeOf("number");
		return String(vars[name]);
	});
	const tokens = text.match(/max|min|calc|\d+(?:\.\d+)?|px|[-+*/(),]/g) ?? [];
	let i = 0;
	const args = (): number[] => {
		const out: number[] = [];
		i++;
		out.push(sum());
		while (tokens[i] === ",") {
			i++;
			out.push(sum());
		}
		i++;
		return out;
	};
	const atom = (): number => {
		const t = tokens[i];
		if (t === "max" || t === "min" || t === "calc") {
			i++;
			const a = args();
			return t === "max" ? Math.max(...a) : t === "min" ? Math.min(...a) : a[0];
		}
		if (t === "(") {
			i++;
			const v = sum();
			i++;
			return v;
		}
		i++;
		const n = Number(t);
		if (tokens[i] === "px") i++;
		return n;
	};
	const product = (): number => {
		let v = atom();
		while (tokens[i] === "*" || tokens[i] === "/") {
			const op = tokens[i++];
			const r = atom();
			v = op === "*" ? v * r : v / r;
		}
		return v;
	};
	function sum(): number {
		let v = product();
		while (tokens[i] === "+" || tokens[i] === "-") {
			const op = tokens[i++];
			const r = product();
			v = op === "+" ? v + r : v - r;
		}
		return v;
	}
	return sum();
};

const SIZES = [12, 14, 16, 18, 24, 36, 72];

describe("the chrome's bars at a raised UI size", () => {
	it("give a window's title bar and the screen menu bar the title's line and four rows", () => {
		for (const packageId of ["platinum", "system7"]) {
			const theme = defaultsOf(packageId);
			for (const uiSize of SIZES) {
				const vars = varsOf(theme, uiSize);
				const need =
					vars["--ui-font-line-height"] + 4 * vars["--window-border-size"];
				expect(
					vars["--window-title-bar-rows"],
					`${packageId} title bar at ${uiSize}`,
				).toBeGreaterThanOrEqual(need);
				expect(
					vars["--menu-bar-height"],
					`${packageId} menu bar at ${uiSize}`,
				).toBeGreaterThanOrEqual(need);
			}
		}
	});

	it("keeps every package's default bars", () => {
		// Mac OS 8.1's and 8.5's 20-row title bar and menu bar, System 7.5's
		// 20-row menu bar.
		const platinum = varsOf(defaultsOf("platinum"));
		expect(platinum["--window-title-bar-rows"]).toBe(20);
		expect(platinum["--menu-bar-height"]).toBe(20);
		expect(varsOf(defaultsOf("system7"))["--menu-bar-height"]).toBe(20);
		// Windows 98 sets no `menuBar.bandBorders`: its band is the control
		// size's, unchanged by the UI size.
		const w98 = defaultsOf("windows98");
		expect(varsOf(w98, 24)["--menu-bar-height"]).toBe(
			varsOf(w98)["--menu-bar-height"],
		);
	});
});

describe("tabs at a raised UI size", () => {
	const css = compileScss(
		"src/SystemFolder/SystemResources/Tabs/ClassicyTabs.scss",
	);
	const medium = scssRule(css, ".classicyTabButton");
	const mediumWrapper = scssRule(css, ".classicyTabButtonWrapper");
	const small = scssRule(css, ".classicyTabsSizeSmall .classicyTabButton");
	const smallBox = cssDeclarations(
		parseCssRules(css),
		".classicyTabsSizeSmall .classicyTabButtonWrapper",
	);
	const sides = (padding: string) => {
		const parts: string[] = [];
		let depth = 0;
		let current = "";
		for (const c of `${padding} `) {
			if (c === "(") depth++;
			if (c === ")") depth--;
			if (c === " " && depth === 0) {
				if (current) parts.push(current);
				current = "";
			} else current += c;
		}
		return parts;
	};

	it("holds the label's size and the padding in a tab's height, and pads its sides by the label's size", () => {
		const theme = defaultsOf("platinum");
		for (const uiSize of SIZES) {
			const vars = varsOf(theme, uiSize);
			const [mt, mr, mb, ml] = sides(medium.padding).map((p) => px(p, vars));
			const mh = px(medium.height, vars);
			expect(px(mediumWrapper.height, vars)).toBe(mh);
			expect(mh - mt - mb, `medium at ${uiSize}`).toBeGreaterThanOrEqual(
				vars["--ui-font-size"],
			);
			expect(
				Math.min(mr, ml),
				`medium sides at ${uiSize}`,
			).toBeGreaterThanOrEqual(vars["--ui-font-size"]);
			const [st, sr, sb, sl] = sides(small.padding).map((p) => px(p, vars));
			const sh = px(smallBox.height, vars);
			expect(sh - st - sb, `small at ${uiSize}`).toBeGreaterThanOrEqual(
				vars["--ui-font-size-compact"],
			);
			expect(
				Math.min(sr, sl),
				`small sides at ${uiSize}`,
			).toBeGreaterThanOrEqual(vars["--ui-font-size-compact"]);
		}
		// The control's square and the knobs at Platinum's and System 7's
		// defaults (Windows 98 draws its own tabs' height and padding).
		for (const packageId of ["platinum", "system7"]) {
			const at = varsOf(defaultsOf(packageId));
			expect(px(medium.height, at), packageId).toBe(
				at["--control-square-size"],
			);
			expect(px(smallBox.height, at), packageId).toBe(at["--tab-height"]);
			expect(px(sides(medium.padding)[1], at), packageId).toBe(
				at["--tab-padding-inline"],
			);
			expect(px(sides(small.padding)[1], at), packageId).toBe(
				at["--tab-small-padding-inline"],
			);
		}
	});
});

describe("the time picker's fields at a raised UI size", () => {
	it("are the text's line tall, the control row at the UI size 12", () => {
		const css = compileScss(
			"src/SystemFolder/SystemResources/TimePicker/ClassicyTimePicker.scss",
		);
		const height = scssRule(css, ".classicyTimePicker input").height;
		const theme = defaultsOf("platinum");
		for (const uiSize of SIZES) {
			const vars = varsOf(theme, uiSize);
			expect(px(height, vars), `UI size ${uiSize}`).toBeGreaterThanOrEqual(
				vars["--ui-font-line-height"],
			);
		}
		const at12 = varsOf(theme, 12);
		expect(px(height, at12)).toBe(at12["--control-row-height"]);
	});
});

describe("the Appearance Manager's theme file buttons", () => {
	it("wrap to another line rather than shrink under their titles", () => {
		const css = compileScss(
			"src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.scss",
		);
		expect(
			scssRule(css, ".classicyAppearanceManagerThemeFileRow"),
		).toMatchObject({ display: "flex", "flex-wrap": "wrap" });
		expect(
			scssRule(css, ".classicyAppearanceManagerThemeFileRow > .classicyButton"),
		).toMatchObject({ "flex-shrink": "0" });
	});
});
