import { fillLayer } from "../models/fills.ts";
import {
	EDGE_AXES,
	type NineSlice,
	type SliceCorner,
	type SliceEdge,
	sliceCells,
} from "../models/slice.ts";
import type { Form } from "../parts.ts";
import type { Image } from "../pixels.ts";
import type { ArtStore } from "./sheet.ts";

/** The selectors of a list; a comma inside brackets is a selector's own. */
function selectorsOf(list: string): string[] {
	const selectors = [""];
	let depth = 0;
	for (const character of list) {
		if ("([".includes(character)) depth++;
		if (")]".includes(character)) depth--;
		if (character === "," && depth === 0) selectors.push("");
		else selectors[selectors.length - 1] += character;
	}
	return selectors.map((selector) => selector.trim());
}

/**
 * A rule of a package, every selector of its list under the scope. Throws for a
 * list with a `:has()` in it: Firefox before 121 cannot read one, and a browser
 * drops the whole rule. An engine's own pseudo-element needs a rule of its own
 * for the same reason, which is not checked here.
 */
export function rule(
	scope: string,
	selector: string,
	declarations: string[],
): string {
	const selectors = selectorsOf(selector);
	if (selectors.length > 1 && selector.includes(":has("))
		throw new Error(
			`a selector with :has() needs a rule of its own: ${selector}`,
		);
	const scoped = selectors.map((each) => `${scope} ${each}`).join(", ");
	return `${scoped} { ${declarations.join("; ")} }\n`;
}

const px = (length: number) => (length === 0 ? "0" : `${length}px`);
/** The whole box, less some pixels. */
const less = (length: number) =>
	length === 0 ? "100%" : `calc(100% - ${length}px)`;

const CORNER_PLACES: readonly (readonly [SliceCorner, string])[] = [
	["top-left", "0 0"],
	["top-right", "100% 0"],
	["bottom-left", "0 100%"],
	["bottom-right", "100% 100%"],
];
const EDGES: readonly SliceEdge[] = ["top", "right", "bottom", "left"];

/**
 * The layers of a `background` that draw a nine-slice as `drawNineSlice` does,
 * the first on top: none for one that is clear all over.
 */
export function sliceLayers(
	slice: NineSlice,
	art: ArtStore,
	name: string,
): string[] {
	const { corners, edges, center } = sliceCells(slice);
	const { top, right, bottom, left } = slice.insets;
	const layers: string[] = [];
	/** Adds a layer, unless the slice has no pixels there. */
	const add = (
		cell: string,
		image: Image,
		layerOf: (url: string) => string,
	) => {
		if (image.width > 0 && image.height > 0)
			layers.push(layerOf(art.add(`${name}-${cell}`, image)));
	};

	for (const [corner, place] of CORNER_PLACES)
		add(corner, corners[corner], (url) => `${url} ${place} no-repeat`);
	for (const edge of EDGES) {
		const axis = EDGE_AXES[edge];
		const [before, after] = axis === "x" ? [left, right] : [top, bottom];
		add(edge, edges[edge].image, (url) =>
			fillLayer(edges[edge], url, axis, {
				start: px(before),
				end: less(after),
				length: less(before + after),
				across: edge === "top" || edge === "left" ? "0" : "100%",
			}),
		);
	}
	if (center)
		add("center", center.image, (url) => {
			const start = `${url} ${px(left)} ${px(top)}`;
			if (center.mode === "tile") return `${start} repeat`;
			if (center.mode === "tile-end")
				return `${url} ${less(right)} ${less(bottom)} repeat`;
			return `${start} / ${less(left + right)} ${less(top + bottom)} no-repeat`;
		});
	return layers;
}

/**
 * The declarations that draw a nine-slice on the element's border box, as
 * `drawNineSlice` does, over the layers in `under`. `image-rendering` is
 * inherited: an element that holds pictures of its own has to set it back for
 * them.
 */
export function sliceDeclarations(
	slice: NineSlice,
	art: ArtStore,
	name: string,
	under: readonly string[] = [],
): string[] {
	const layers = [...sliceLayers(slice, art, name), ...under];
	return [
		`background: ${layers.join(", ") || "none"}`,
		"background-origin: border-box",
		"background-clip: border-box",
		"image-rendering: pixelated",
	];
}

/**
 * The declarations that draw a picture once, from the corner of the element's
 * border box, and give the element the picture's size, unless `size` is false:
 * for one the core sizes.
 */
export function spriteDeclarations(
	image: Image,
	art: ArtStore,
	name: string,
	{ size = true }: { size?: boolean } = {},
): string[] {
	return [
		`background: ${art.add(name, image)} no-repeat`,
		"background-origin: border-box",
		...(size ? [`width: ${image.width}px`, `height: ${image.height}px`] : []),
	];
}

/** The color a form's text has in the scheme; `null` when it says none. */
export function textColor(form: Form | null): string | null {
	const text = form?.element.colorSamples?.text;
	return text ? `rgb(${text.displayRgb.join(" ")})` : null;
}

/**
 * Takes away what Platinum paints on a part, and leaves the part's box: a
 * border keeps its width, clear, and the art is laid on the border box.
 */
export const KEEP_BOX: readonly string[] = [
	"border-color: transparent",
	"border-radius: 0",
	"box-shadow: none",
	"background-color: transparent",
	"background-image: none",
];

/**
 * A part's form, or the nearest one where the scheme lacks it. `borrowed` says
 * that the nearest is given.
 */
export function pickForm(
	forms: Record<string, Form | null>,
	wanted: string,
	nearest: string,
): { form: Form | null; borrowed: boolean } {
	const form = forms[wanted] ?? null;
	const near = forms[nearest] ?? null;
	return form
		? { form, borrowed: false }
		: { form: near, borrowed: near !== null };
}

/** Why a part with a borrowed form is `approximate`. */
export const BORROWED_REASON = (wanted: string, nearest: string): string =>
	`no ${wanted} art; the ${nearest} art is used`;
