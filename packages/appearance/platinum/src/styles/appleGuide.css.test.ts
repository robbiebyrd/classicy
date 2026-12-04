import path from "node:path";
import { compile, NodePackageImporter } from "sass";
import { beforeAll, describe, expect, it } from "vitest";
import {
	getTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	classicyCssRules,
	splitClassicySelectorList,
} from "../../../../../bin/classicyCssCascade.ts";

// Review of round 3 (shell), findings 4, 11 and 20: Apple Guide's window and
// interior under Platinum, Mac OS 8.1's About Help window (Infinite Mac,
// 640×480 and 832×624). The browser measures the window at (6, 295),
// 349 × 164, its content at (10, 309), 341 × 146 (the round 4 report); this
// pins the rules that draw it.

const PLATINUM_SRC = path.resolve(import.meta.dirname, "..");
const CORE_SRC = path.resolve(import.meta.dirname, "../../../../../src");
const LOAD = {
	style: "expanded" as const,
	loadPaths: [CORE_SRC, PLATINUM_SRC],
	importers: [new NodePackageImporter()],
};

const platinum = compile(
	path.join(PLATINUM_SRC, "styles", "platinum.scss"),
	LOAD,
).css;

/** The declarations of the rule whose selector ends with `selector`. */
const rule = (css: string, selector: string): string => {
	const at = css.indexOf(`${selector} {`);
	if (at === -1) throw new Error(`no rule ${selector}`);
	return css.slice(at, css.indexOf("}", at));
};

const PX = "var(--window-border-size)";

const FRAME = ".classicyWindow.classicyWindowUtility.appleGuideWindowFrame";

// Every compiled rule, each selector of a list on its own: the declarations
// a selector gets (written as is, or under the package's scope), in the
// order the sheet gives them.
const declarationsFor = (css: string, selector: string): [string, string][] =>
	classicyCssRules(css)
		.filter((r) =>
			splitClassicySelectorList(r.selector).some((each) => {
				const s = each.trim();
				return s === selector || s.endsWith(` ${selector}`);
			}),
		)
		.flatMap((r) => r.declarations);

// The base sheet's windoid, for the bar's height.
const baseWindow = compile(
	path.join(
		CORE_SRC,
		"SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	),
	LOAD,
).css;

// A length as the sheet writes it, its variables the default theme's.
let vars: Record<string, string> = {};
const length = (value: string): number => {
	const expression = value
		.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
			const v = vars[name];
			if (v === undefined) throw new Error(`no variable ${name}`);
			return String(Number.parseFloat(v));
		})
		.replace(/calc\(/g, "(")
		.replace(/px/g, "");
	if (!/^[\d\s.+\-*/()]+$/.test(expression)) {
		throw new Error(`not a length: ${value}`);
	}
	return Function(`return (${expression});`)() as number;
};

// The value's space-separated parts, outside parentheses.
const parts = (value: string): string[] => {
	const out: string[] = [];
	let depth = 0;
	let part = "";
	for (const ch of value) {
		if (ch === "(") depth++;
		if (ch === ")") depth--;
		if (ch === " " && depth === 0) {
			if (part) out.push(part);
			part = "";
		} else part += ch;
	}
	if (part) out.push(part);
	return out;
};

type Sides = { top: number; right: number; bottom: number; left: number };
const SIDES = ["top", "right", "bottom", "left"] as const;

// The box an element's rules give it, longhands after shorthands as the
// cascade has them (within these rules, in order).
const boxOf = (declarations: [string, string][]) => {
	const box = {
		padding: { top: 0, right: 0, bottom: 0, left: 0 } as Sides,
		margin: { top: 0, right: 0, bottom: 0, left: 0 } as Sides,
		border: { top: 0, right: 0, bottom: 0, left: 0 } as Sides,
		height: undefined as number | undefined,
	};
	const four = (value: string): Sides => {
		const [t, r = t, b = t, l = r] = parts(value).map(length);
		return { top: t, right: r, bottom: b, left: l };
	};
	for (const [property, value] of declarations) {
		if (property === "padding" || property === "margin") {
			box[property] = four(value);
		} else if (property === "border") {
			const width = value === "0" ? 0 : length(parts(value)[0]);
			box.border = { top: width, right: width, bottom: width, left: width };
		} else if (property === "height") {
			box.height = length(value);
		} else {
			const side =
				/^(padding|margin|border)-(top|right|bottom|left)(-width)?$/.exec(
					property,
				);
			if (!side) continue;
			const [, kind, edge] = side as unknown as [
				string,
				"padding" | "margin" | "border",
				(typeof SIDES)[number],
			];
			box[kind][edge] = length(
				kind === "border" && !side[3] ? parts(value)[0] : value,
			);
		}
	}
	return box;
};

// Importing the whole package registers Platinum; on a cold transform cache
// under load that takes longer than the default 10 s hook timeout.
beforeAll(async () => {
	await import("../index");
	vars = getThemeVars(getTheme("default")) as Record<string, string>;
}, 60_000);

describe("Platinum's Apple Guide windoid: 8.1's frame on whole pixels (finding 4)", () => {
	const frame = rule(
		platinum,
		".classicyWindow.classicyWindowUtility.appleGuideWindowFrame",
	);
	const contents = rule(
		platinum,
		".classicyWindow.classicyWindowUtility.appleGuideWindowFrame > .classicyWindowContents",
	);
	const bar = rule(
		platinum,
		".classicyWindow.classicyWindowUtility.appleGuideWindowFrame > .classicyWindowTitleBar",
	);

	it("draws a black line and a one-pixel bevel, then a groove and the contents' black line", () => {
		expect(frame).toContain(`padding: ${PX};`);
		expect(frame).toContain(`border: ${PX} solid var(--color-black);`);
		expect(frame).toMatch(
			/inset var\(--window-border-size\) var\(--window-border-size\) 0 0 var\(--color-white\)/,
		);
		expect(frame).toContain("--package-color-gray-ramp-step9");
		expect(contents).toContain(`margin: ${PX};`);
		expect(contents).toContain(`border: ${PX} solid var(--color-black);`);
		expect(contents).toContain("--package-color-gray-ramp-step-e");
		expect(bar).toContain("top: 0;");
		expect(bar).toContain("margin: 0;");
		// Whole pixels: no part of the frame is the fractional inset (padding
		// / 1.25, 4.8 px) the document window's frame takes.
		expect(`${frame}${contents}${bar}`).not.toContain("--window-frame-inset");
	});

	// Review of fix round 4, finding 12: each edge pair is one selector list
	// once compiled, and a rule found by the text before its `{` was only
	// ever the list's last selector, so the left and top edges went unread
	// (the left edge back at the frame's padding width covers the close box).
	it("keeps its drag edges a line wide, so they never cover the close box", () => {
		const edge = (side: string, property: string) =>
			declarationsFor(
				platinum,
				`${FRAME} > .classicyWindowFrameEdge-${side}`,
			).filter(([name]) => name === property);
		for (const side of ["left", "right"]) {
			expect(edge(side, "width").at(-1)?.[1]).toBe(PX);
		}
		for (const side of ["top", "bottom"]) {
			expect(edge(side, "height").at(-1)?.[1]).toBe(PX);
		}
	});

	// Review of fix round 4, finding 12: the size was the test's own sums.
	// It is now what the compiled frame, contents and bar add up to around
	// the guide's content area, under Platinum's default theme.
	it("adds up to 8.1's 349 × 164 around the 341 × 146 content, at (+4, +14)", () => {
		const frame = boxOf(declarationsFor(platinum, FRAME));
		const contents = boxOf(
			declarationsFor(platinum, `${FRAME} > .classicyWindowContents`),
		);
		const titleBar = boxOf(
			declarationsFor(platinum, `${FRAME} > .classicyWindowTitleBar`),
		);
		const barHeight = boxOf(
			declarationsFor(
				baseWindow,
				".classicyWindowUtility .classicyWindowTitleBar",
			),
		).height;
		expect(barHeight).toBe(10);
		const inset = (side: (typeof SIDES)[number]) =>
			frame.border[side] +
			frame.padding[side] +
			contents.margin[side] +
			contents.border[side] +
			contents.padding[side];
		const left = inset("left");
		const top =
			inset("top") +
			(barHeight ?? 0) +
			titleBar.margin.top +
			titleBar.margin.bottom;
		const width = length("var(--apple-guide-content-width)");
		// As tall as its page (Mac OS 8.5): About Help's six lines, the
		// header, the body, the rule and the footer.
		const height =
			length("var(--apple-guide-header-height)") +
			length("var(--apple-guide-body-padding-top)") +
			length("var(--apple-guide-panel-lines)") *
				length("var(--apple-guide-body-line-height)") +
			length("var(--apple-guide-body-padding-bottom)") +
			length("var(--window-border-size)") +
			length("var(--apple-guide-footer-height)");
		expect([width, height]).toEqual([341, 146]);
		expect([left, top]).toEqual([4, 14]);
		expect([
			left + width + inset("right"),
			top + height + inset("bottom"),
		]).toEqual([349, 164]);
	});

	// Review of fix round 4, finding 1: the frame's padding became a line,
	// and a rolled-up guide kept the windoid's collapsed height (6 px), so it
	// was 10 px in all and showed 7 of its bar's 10 rows, its boxes cut. A
	// collapsed 8.1 windoid keeps its whole bar and frame.
	it("rolls up to its whole drag bar and the frame's lines above and below it", () => {
		const frame = boxOf(declarationsFor(platinum, FRAME));
		const collapsed = boxOf([
			...declarationsFor(platinum, FRAME),
			...declarationsFor(platinum, `${FRAME}.collapsed`),
		]);
		const barHeight = length("var(--window-utility-title-bar-height)");
		expect(collapsed.height).toBe(barHeight);
		const outer =
			frame.border.top +
			frame.padding.top +
			(collapsed.height ?? 0) +
			frame.padding.bottom +
			frame.border.bottom;
		// The black line, the bevel's white row, the 10-row bar, the bevel's
		// #999999 row and the black line.
		expect(outer).toBe(barHeight + 4);
		expect(outer).toBe(14);
	});

	// Fix round 5: compared with 8.1's About Help in Chromium and Firefox,
	// the groove's top right corner was the boxes' art and its corners one
	// pixel short, and a rolled-up bar's boxes ran over the line under it.
	it("keeps the bar's boxes in its 10 rows, and draws the groove's corners as 8.1 does", () => {
		const bar = Object.fromEntries(
			declarationsFor(platinum, `${FRAME} > .classicyWindowTitleBar`),
		);
		expect(bar.overflow).toBe("hidden");
		const groove = Object.fromEntries(
			declarationsFor(platinum, `${FRAME} > .classicyWindowContents`),
		)["box-shadow"];
		const shadows = splitClassicySelectorList(groove).map((shadow) =>
			parts(shadow).slice(0, 4).join(" "),
		);
		const LESS = "calc(var(--window-border-size) * -1)";
		expect(shadows).toEqual([
			`${LESS} ${LESS} 0 0`,
			`0 ${LESS} 0 0`,
			`${LESS} 0 0 0`,
			`${PX} 0 0 0`,
			`${PX} ${PX} 0 0`,
		]);
		const inks = splitClassicySelectorList(groove);
		expect(inks.slice(0, 3).every((ink) => ink.includes("step9"))).toBe(true);
		expect(inks.slice(3).every((ink) => ink.includes("step-e"))).toBe(true);
	});

	it("casts 8.1's one-pixel shadow along the right and bottom, from two pixels in", () => {
		expect(frame).toContain(
			"calc(var(--window-border-size) + var(--window-border-size)) var(--window-border-size) 0 calc(var(--window-border-size) * -1) var(--color-black)",
		);
	});
});

describe("Platinum's Apple Guide interior (findings 11 and 20)", () => {
	it("draws the header's rule #777777 and no line above or beside the band", () => {
		const header = rule(platinum, ".appleGuideWindow .classicyAssistantHeader");
		expect(header).toContain("border: 0;");
		expect(header).toContain(
			`border-bottom: ${PX} solid var(--package-color-gray-ramp-step7`,
		);
		expect(header).toContain("background: var(--color-system-01);");
	});

	it("draws the footer's rule, highlight, shade and fill (the base sheet draws none)", () => {
		const footer = rule(platinum, ".appleGuideWindow .classicyAssistantFooter");
		expect(footer).toContain(`border-top: ${PX} solid var(--color-black);`);
		expect(footer).toContain("background: var(--color-system-02);");
		expect(footer).toContain("var(--color-white)");
		expect(footer).toContain("--classicy-pager-band: var(--color-system-02);");
	});

	// Fix round 5: 8.1's footer band is raised on all four sides, a white
	// line down its left too, its top right and bottom left corners the face.
	it("raises the footer band on four sides with face-colored corners", () => {
		const footer = Object.fromEntries(
			declarationsFor(platinum, ".appleGuideWindow .classicyAssistantFooter"),
		);
		expect(footer.position).toBe("relative");
		expect(footer["box-shadow"]).toContain(
			`inset ${PX} 0 0 0 var(--color-white)`,
		);
		const corner = (pseudo: string) =>
			Object.fromEntries(
				declarationsFor(
					platinum,
					`.appleGuideWindow .classicyAssistantFooter${pseudo}`,
				),
			);
		for (const pseudo of ["::before", "::after"]) {
			expect(corner(pseudo)).toMatchObject({
				position: "absolute",
				width: PX,
				height: PX,
				background: "var(--color-system-02)",
			});
		}
		expect(corner("::before")).toMatchObject({ top: "0", right: "0" });
		expect(corner("::after")).toMatchObject({
			bottom: "calc(var(--window-border-size) * -1)",
			left: "0",
		});
	});

	it("gives the page cell dark top and bottom rows", () => {
		const page = rule(platinum, ".appleGuideWindow .classicyPagerPage");
		expect(page).toContain("--package-color-gray-ramp-step5");
		expect(page).toContain("--package-color-gray-ramp-step6");
		expect(page).toContain("--package-color-gray-ramp-step8");
		expect(page).toContain(
			"margin-block: calc(var(--window-border-size) * -1);",
		);
	});

	// Review of fix round 4, finding 5: 8.1's page cell starts its bottom
	// row with one #555555 pixel before the #666666 run; the inset shadows
	// drew the row #666666 throughout.
	it("draws the bottom row's first pixel #555555, over the shadows", () => {
		expect(
			declarationsFor(platinum, ".appleGuideWindow .classicyPagerPage"),
		).toContainEqual(["position", "relative"]);
		const corner = Object.fromEntries(
			declarationsFor(platinum, ".appleGuideWindow .classicyPagerPage::after"),
		);
		expect(corner).toMatchObject({
			content: '""',
			position: "absolute",
			left: "0",
			bottom: "0",
			width: PX,
			height: PX,
		});
		expect(corner.background).toContain("--package-color-gray-ramp-step5");
	});

	// Review of fix round 4, finding 5: drawn as gradient layers, one
	// outline pixel came out #9A9ACC in Chromium, which dithers gradients;
	// each pixel is now a solid box shadow.
	it("draws the disabled arrows as 8.1's 1-bit triangles, a solid shadow a pixel", () => {
		for (const way of ["Prev", "Next"]) {
			const arrow = rule(
				platinum,
				`.appleGuideWindow .classicyPagerArrow${way}:disabled::before`,
			);
			// The outline, halfway between the lavender and #999999 (#9999CC).
			expect(arrow).toContain(
				"color-mix(in srgb, var(--color-theme-03), var(--package-color-gray-ramp-step9",
			);
			expect(arrow).not.toContain("gradient");
			const shadows = Object.fromEntries(
				declarationsFor(
					platinum,
					`.appleGuideWindow .classicyPagerArrow${way}:disabled::before`,
				),
			)["box-shadow"];
			// 22 outline, 16 shade, 6 face and 3 highlight pixels, none blurred
			// or spread.
			const pixels = splitClassicySelectorList(shadows);
			expect(pixels).toHaveLength(22 + 16 + 6 + 3);
			for (const pixel of pixels) {
				expect(parts(pixel).slice(2, 4)).toEqual(["0", "0"]);
			}
		}
		const box = Object.fromEntries(
			declarationsFor(
				platinum,
				".appleGuideWindow .classicyPagerArrow:disabled::before",
			),
		);
		// A one-pixel box a pixel above and left of the art (three rows down
		// and five in): its shadows draw it, its own box nothing.
		expect(box).toMatchObject({
			top: "calc(var(--menu-mark-pixel) * 2)",
			left: "calc(var(--menu-mark-pixel) * 4)",
			width: "var(--menu-mark-pixel)",
			height: "var(--menu-mark-pixel)",
			background: "none",
			transform: "none",
		});
	});
});
