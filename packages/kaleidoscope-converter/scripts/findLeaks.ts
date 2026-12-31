import { parseArgs } from "node:util";
import type { Page } from "playwright";
import { CHECK_SIZES } from "../src/check.ts";
import {
	chosenParts,
	controlsQuery,
	convertFile,
	type Host,
	openHost,
	REFERENCE_SCHEME,
	requireBuiltCore,
	WINDOW_STATES,
	windowQuery,
	windowRow,
	windowSamples,
	ZOOM_PART,
	zoomPages,
} from "./lib/hostPage.ts";

// Lists what Platinum still paints on the parts a scheme draws:
//   node scripts/findLeaks.ts [--scheme <file>] [--part <name>]...
// It opens each page with Platinum's rules under the scheme's and without them,
// and prints each paint property that differs. Such a property belongs in the
// part's reset, unless the part's own rules set it. What the core's own sheet
// paints is on both pages and is not listed, and neither is a size, nor what no
// page shows. The zoom box of a window that zooms one way is looked at in each
// window that can have it. A window is its frame: what stands in its contents,
// and the face of a dialog's (`dialog.colors`), are other parts. Exits with 1
// when a part is not on its page.

const say = (line: string) => process.stdout.write(`${line}\n`);

const SIDES = ["top", "right", "bottom", "left"];
const PAINT = [
	...SIDES.flatMap((side) =>
		["width", "style", "color"].map((what) => `border-${side}-${what}`),
	),
	...["top-left", "top-right", "bottom-left", "bottom-right"].map(
		(corner) => `border-${corner}-radius`,
	),
	"box-shadow",
	"outline-width",
	"outline-style",
	"outline-color",
	...[
		"image",
		"color",
		"position-x",
		"position-y",
		"size",
		"repeat",
		"origin",
		"clip",
		"attachment",
	].map((what) => `background-${what}`),
	"filter",
	"opacity",
	"clip-path",
	"transform",
	"box-sizing",
	"flex-shrink",
];
/** What is also read on a pseudo-element. */
const PSEUDO = ["content", ...SIDES, "width", "height"];

/** What stands in a window's contents. */
const IN_CONTENTS = ".classicyWindowContentsInner";
/** The contents whose face is a part of its own. */
const FACE = ".classicyWindowContentsModal";
/** A window's zoom box, in the wrapper that Platinum paints too. */
const ZOOM_BOX = '.hostTarget [data-classicy-control="zoom"]';

/** An element or a pseudo-element of a part, and its computed style. */
interface Painted {
	name: string;
	/** Whether the page has a box for the element. */
	shown: boolean;
	style: Record<string, string>;
}

/** Reads every element under the roots, in the order of the document. */
const paintedUnder = (page: Page, roots: string): Promise<Painted[]> =>
	page.evaluate(
		({ roots, paint, pseudo, inContents, face }) => {
			const isShown = (element: Element | null): boolean =>
				!element ||
				(getComputedStyle(element).display !== "none" &&
					isShown(element.parentElement));
			const nameOf = (element: Element, root: Element): string => {
				const own = `${element.tagName.toLowerCase()}${[...element.classList].map((each) => `.${each}`).join("")}`;
				const parent = element.parentElement;
				return element === root || !parent
					? own
					: `${nameOf(parent, root).split(" > ").slice(-1)[0]} > ${own}`;
			};
			return [...document.querySelectorAll(roots)].flatMap((root) => {
				const isWindow = root.matches(".classicyWindow");
				const elements = [root, ...root.querySelectorAll("*")].filter(
					(element) => !isWindow || !element.closest(inContents),
				);
				return elements.flatMap((element) => {
					const shown = isShown(element);
					const hasFace = isWindow && element.matches(face);
					return [null, "::before", "::after"].map((which) => {
						const style = getComputedStyle(element, which);
						const read = which
							? [...paint, ...pseudo]
							: paint.filter((name) => !hasFace || name !== "background-color");
						return {
							name: nameOf(element, root) + (which ?? ""),
							shown,
							style: Object.fromEntries(
								read.map((name) => [name, style.getPropertyValue(name)]),
							),
						};
					});
				});
			});
		},
		{
			roots,
			paint: PAINT,
			pseudo: PSEUDO,
			inContents: IN_CONTENTS,
			face: FACE,
		},
	);

const isAbsent = ({ content }: Painted["style"]) =>
	content === "none" || content === "normal";

/** Whether a property shows nothing with these values, as a border with no style. */
function paintsNothing(property: string, style: Painted["style"]): boolean {
	const edge = property.match(/^(border-\w+|outline)-(?:color|width|style)$/);
	if (edge)
		return (
			style[`${edge[1]}-style`] === "none" ||
			(property.endsWith("color") && style[`${edge[1]}-width`] === "0px") ||
			// A clear border, which keeps the box of a part (KEEP_BOX).
			style[`${edge[1]}-color`] === "rgba(0, 0, 0, 0)"
		);
	return (
		/^background-(?!image|color|clip)/.test(property) &&
		style["background-image"] === "none"
	);
}

/** One line for each property that differs. */
function leaksOf(inherited: Painted[], bare: Painted[]): string[] {
	if (inherited.length !== bare.length)
		throw new Error(
			`the two pages hold ${inherited.length} and ${bare.length} elements`,
		);
	return inherited.flatMap(({ name, shown, style }, i) => {
		const without = bare[i].style;
		if (!shown && !bare[i].shown) return [];
		if (isAbsent(style)) {
			// Not drawn. That leaks too, where the scheme's own would be.
			return style.content !== undefined && !isAbsent(without)
				? [`${name} { content: ${style.content} }`]
				: [];
		}
		return Object.keys(style)
			.filter(
				(property) =>
					style[property] !== without[property] &&
					!paintsNothing(property, style),
			)
			.map(
				(property) =>
					`${name} { ${property}: ${style[property]} } without Platinum: ${without[property]}`,
			);
	});
}

/**
 * The leaks of the elements under `roots` on the page of a query: `null` for a
 * root that is not on it.
 */
async function leaksOn(
	host: Host,
	query: string,
	roots: string[],
): Promise<(string[] | null)[]> {
	const read = async (page: Page) => {
		try {
			const all = [];
			for (const each of roots) all.push(await paintedUnder(page, each));
			return all;
		} finally {
			await page.context().close();
		}
	};
	const inherited = await read(await host.page(query));
	const bare = await read(await host.page(`${query}&inherited=off`));
	return inherited.map((painted, i) =>
		painted.length === 0 ? null : leaksOf(painted, bare[i]),
	);
}

async function main(): Promise<void> {
	const { values } = parseArgs({
		options: {
			scheme: { type: "string", default: REFERENCE_SCHEME },
			part: { type: "string", multiple: true },
		},
	});
	requireBuiltCore();
	const { source, conversion } = await convertFile(values.scheme);
	let host: Host | null = null;
	try {
		const chosen = chosenParts(conversion, values.part);
		const parts = conversion.models
			.map(({ part }) => part)
			.filter((part) => chosen(part));
		host = await openHost(conversion, { browser: "chromium" });

		const report = (where: string, leaks: string[] | null) => {
			if (!leaks) {
				say(`${where}: not on the page`);
				process.exitCode = 1;
				return;
			}
			const lines = [...new Set(leaks)];
			for (const line of lines) say(`${where}: ${line}`);
			say(`${where}: ${lines.length} listed`);
		};
		for (const part of parts) {
			const row = windowRow(part);
			if (!row) continue;
			for (const state of WINDOW_STATES) {
				const samples = windowSamples(source, row, state);
				if (!samples) continue;
				const query = windowQuery(row, state, CHECK_SIZES[0], samples);
				const [leaks] = await leaksOn(host, query, [".hostTarget"]);
				report(`${part} ${state}`, leaks);
			}
		}
		const zoomBoxes = conversion.models.find(({ part }) => part === ZOOM_PART);
		if (zoomBoxes && parts.includes(ZOOM_PART)) {
			let shown = false;
			for (const state of zoomBoxes.states)
				for (const { part, pressed, query } of zoomPages(
					source,
					state,
					CHECK_SIZES[0],
				)) {
					// The page is read with no button down, as it is for every part.
					if (pressed || query === null) continue;
					const [leaks] = await leaksOn(host, query, [ZOOM_BOX]);
					// A frame can have no zoom box.
					if (!leaks) continue;
					shown = true;
					report(`${ZOOM_PART} ${state} in ${part}`, leaks);
				}
			if (!shown) report(ZOOM_PART, null);
		}
		const controls = parts.filter(
			(part) => !windowRow(part) && part !== ZOOM_PART,
		);
		for (const query of new Set(controls.map(controlsQuery))) {
			const shown = controls.filter((part) => controlsQuery(part) === query);
			const leaks = await leaksOn(
				host,
				query,
				shown.map((part) => `[data-check^="${part}|"]`),
			);
			for (const [i, part] of shown.entries()) report(part, leaks[i]);
		}
	} finally {
		try {
			await host?.close();
		} finally {
			source.dispose();
		}
	}
}

await main().catch((error) => {
	process.stderr.write(`${error instanceof Error ? error.message : error}\n`);
	process.exitCode = 1;
});
