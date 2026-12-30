import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { convertKaleidoscopeScheme } from "../src/convert.ts";
import { PARTS } from "../src/parts/index.ts";
import { WINDOW_ROWS } from "../src/parts.ts";
import type { PartStatus } from "../src/report.ts";

// What the tool makes of the Reference scheme, whole and strict. Do not weaken
// this file to get a change through: a part that is no longer exact, or that
// moves to another list, is the owner's decision.

const ID = "kaleidoscope-scriptoscope-reference";
const SCOPE = `.classicyDesktop[data-classicy-appearance="${ID}"]`;

const NO_DRAWING = "Scriptoscope has no drawing to check it against";
const NO_ART = "the scheme has no art for it";

/** Drawn, with nothing to compare the drawing with. */
const UNCHECKED = [
	"tabs.large",
	"tabs.small",
	"tabs.pane",
	"menu-bar",
	"menu",
	"menu.solo",
	"popup-menu",
];

/** Parts that keep Platinum's look, each with the reason. */
const NOT_CONVERTED = {
	"window.utility-titled.grow-box": NO_ART,
	"window.utility-untitled": NO_ART,
	"window.utility-side": NO_ART,
	"window.popup": NO_ART,
	"checkbox.alternate": NO_ART,
	"dialog.colors": "the scheme has no color for it",
	"alert.colors": "the scheme has no color for it",
};

/** The parts of the theme, which has no row in `PARTS`. */
const THEME_PARTS = ["theme.colors", "desktop.pattern"];

/** The exact parts that are copied or read, not drawn, so no pixel is counted. */
const NOT_COUNTED = [
	"window.document.grow-box",
	"window.movable-modal.grow-box",
	"checkbox",
	"radio",
	"little-arrows",
	"disclosure",
	"list.colors",
	"desktop.text",
	...THEME_PARTS,
];

/** The one element of the scheme that no part reads. */
const OTHER_ELEMENT = {
	part: "other-elements#128",
	status: "unused",
	reason: 'an element that no part reads, "About Box Icon"',
};

/** The rows of the controls, the menus and the colors. */
const ELEMENT_ROWS = PARTS.flatMap(({ rows }) => rows);

// One conversion for the file. The first test to wait for it has the time that
// a test has, which is longer than a hook's.
const converting = convertKaleidoscopeScheme(
	new Uint8Array(
		readFileSync(
			new URL("./fixtures/scriptoscope-reference/scheme.rsrc", import.meta.url),
		),
	),
	{ fileName: "scheme.rsrc", name: "Scriptoscope Reference", strict: true },
);

const partsWith = async (status: PartStatus) =>
	(await converting).report.parts.filter((each) => each.status === status);

/** The default export of the package's `styles.js`. */
async function sheet(): Promise<string> {
	const module = Buffer.from((await converting).files.get("styles.js") ?? "");
	const url = `data:text/javascript;base64,${module.toString("base64")}`;
	return ((await import(/* @vite-ignore */ url)) as { default: string })
		.default;
}

/** Each outer block of `css`: the text before its brace, and what it holds. */
function blocksOf(css: string): { head: string; body: string }[] {
	const blocks: { head: string; body: string }[] = [];
	let depth = 0;
	let start = 0;
	let head = "";
	for (const { 0: brace, index } of css.matchAll(/[{}]/g)) {
		if (brace === "{") {
			if (depth++ > 0) continue;
			head = css.slice(start, index).trim();
		} else {
			if (--depth > 0) continue;
			blocks.push({ head, body: css.slice(start, index) });
		}
		start = index + 1;
	}
	if (depth !== 0) throw new Error("the braces do not match");
	return blocks;
}

/** The selectors of a list: a comma inside `:not(…)` divides nothing. */
function selectorsOf(list: string): string[] {
	const selectors = [""];
	let depth = 0;
	for (const character of list) {
		if (character === "(") depth++;
		if (character === ")") depth--;
		if (character === "," && depth === 0) selectors.push("");
		else selectors[selectors.length - 1] += character;
	}
	return selectors.map((selector) => selector.trim());
}

it("converts the Reference scheme with --strict", async () => {
	await expect(converting).resolves.toMatchObject({ id: ID });
});

it("reports no part as approximate", async () => {
	expect(await partsWith("approximate")).toEqual([]);
});

it("pins the parts it cannot check", async () => {
	expect(await partsWith("unchecked")).toEqual(
		UNCHECKED.map((part) => ({
			part,
			status: "unchecked",
			reason: NO_DRAWING,
		})),
	);
});

it("pins the parts it does not convert", async () => {
	expect(await partsWith("not-converted")).toEqual(
		Object.entries(NOT_CONVERTED).map(([part, reason]) => ({
			part,
			status: "not-converted",
			reason,
		})),
	);
});

it("reports every other part as exact", async () => {
	const others = (await converting).report.parts.filter(
		({ part, status }) =>
			status !== "unused" &&
			!UNCHECKED.includes(part) &&
			!Object.hasOwn(NOT_CONVERTED, part),
	);
	expect(others.filter(({ status }) => status !== "exact")).toEqual([]);
	// The names too: a part must not leave the table unseen.
	expect(others.map(({ part }) => part)).toEqual([
		"window.document",
		"window.document.grow-box",
		"window.movable-modal",
		"window.movable-modal.grow-box",
		"window.dialog",
		"window.alert",
		"window.movable-alert",
		"window.utility-titled",
		"button.push",
		"button.default-ring",
		"bevel-button.small",
		"bevel-button.normal",
		"bevel-button.large",
		"checkbox",
		"radio",
		"little-arrows",
		"disclosure",
		"scroll-bar.horizontal",
		"scroll-bar.vertical",
		"slider.down",
		"slider.up",
		"slider.horizontal",
		"slider.right",
		"slider.left",
		"slider.vertical",
		"progress",
		"progress.indeterminate",
		"window.header",
		"list.header",
		"list.colors",
		"desktop.text",
		...THEME_PARTS,
	]);
	// A part that loses its check has no count, and must not pass as exact.
	const uncounted = others.filter((each) => each.differingPixels === undefined);
	expect(uncounted.map(({ part }) => part)).toEqual(NOT_COUNTED);
	for (const { part, differingPixels } of others)
		if (!NOT_COUNTED.includes(part)) expect(differingPixels, part).toBe(0);
});

it("names every unused form from a row", async () => {
	const forms = ELEMENT_ROWS.flatMap((row) =>
		Object.keys(row.unused).map((form) => `${row.part}#${form}`),
	);
	const parts = await partsWith("unused");
	const unused = parts.filter(({ part }) => part !== OTHER_ELEMENT.part);
	expect(unused.filter(({ part }) => !forms.includes(part))).toEqual([]);
	// Four of each scroll bar's, and 20 of the small one's.
	expect(unused).toHaveLength(28);
	expect(parts.filter((each) => !unused.includes(each))).toEqual([
		OTHER_ELEMENT,
	]);
});

it("has a report entry for every row of the table", async () => {
	const { parts } = (await converting).report;
	const reported = parts.map(({ part }) => part);
	expect(new Set(reported).size).toBe(reported.length);

	// A row with nothing but unused forms is reported by those alone.
	const named = new Set(
		reported.map((part) => part.replace(/#.*$|\.grow-box$/, "")),
	);
	expect([...named]).toEqual([
		...WINDOW_ROWS.map(({ part }) => part),
		...ELEMENT_ROWS.map(({ part }) => part),
		...THEME_PARTS,
		"other-elements",
	]);
});

it("registers the scheme's own icon under the package's key", async () => {
	const { report, files } = await converting;
	expect(report.icons).toEqual({
		declared: [],
		own: [{ id: -16455, key: "kaleidoscope.icons.n16455" }],
		controlArt: [],
	});
	expect(files.get("index.js")).toMatch(
		/"kaleidoscope": \{\s*"icons": \{\s*"n16455": \{/,
	);
});

it("writes only ASCII, scoped, unforced CSS", async () => {
	const whole = await sheet();
	expect(whole).not.toMatch(/\P{ASCII}/u);
	expect(whole).not.toMatch(/!\s*important/i);

	// Without the pictures, no string of the sheet holds a brace or a comma.
	const css = whole.replaceAll(/url\("data:[^"]*"\)/g, "url()");
	const [{ head, body }, ...rest] = blocksOf(css);
	expect(head).toBe("@layer classicy.package");
	expect(rest).toEqual([]);
	const layers = blocksOf(body);
	expect(layers.map((layer) => layer.head)).toEqual([
		"@layer inherited",
		"@layer reset",
		"@layer scheme",
	]);

	for (const layer of layers.slice(1)) {
		const rules = blocksOf(layer.body);
		const heads = rules.map((rule) => rule.head);
		// The rules inside a media query take the scope as any other.
		const scoped = rules
			.flatMap((rule) =>
				rule.head.startsWith("@media") ? blocksOf(rule.body) : [rule],
			)
			.map((rule) => rule.head)
			.filter((rule) => !rule.startsWith("@"));
		expect(scoped, layer.head).not.toEqual([]);
		expect(
			scoped.flatMap(selectorsOf).filter((each) => !each.startsWith(SCOPE)),
		).toEqual([]);
		// Another at-rule takes no scope: its name holds the id. The queries end
		// the fill of a progress bar, in each engine and each state, on a pixel.
		expect(heads.filter((rule) => rule.startsWith("@"))).toEqual(
			layer.head === "@layer scheme"
				? [
						`@property --${ID}-triangle-turn`,
						"@media (resolution: 1dppx)",
						"@media (resolution: 1dppx)",
						`@keyframes ${ID}-progress`,
						"@media (resolution: 1dppx)",
						"@media (resolution: 1dppx)",
						`@keyframes ${ID}-progress-inactive`,
					]
				: [],
		);
	}
});
