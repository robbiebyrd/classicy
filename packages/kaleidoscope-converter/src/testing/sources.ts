import type { ThemeManifest, WindowType } from "@khawkins98/scriptoscope";
import {
	createImage,
	fromPixels,
	type Image,
	paste,
	type Rect,
} from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import { shownLevel } from "../screenColors.ts";

// Copies of a source for the tests. A copy shares the art, the fork and `owned`
// with its source: Scriptoscope's control compositors, which take `owned`,
// still draw an element that a copy lacks. Dispose of the source only.

const withManifest = (
	source: SchemeSource,
	change: Partial<ThemeManifest>,
): SchemeSource => ({
	...source,
	loaded: {
		...source.loaded,
		manifest: { ...source.loaded.manifest, ...change },
	},
});

const windowTypeOf = (source: SchemeSource, typeName: string): WindowType => {
	const type = source.loaded.manifest.windowTypes[typeName];
	if (!type) throw new Error(`the scheme has no window type "${typeName}"`);
	return type;
};

/** The source without the chrome elements that have these resource ids. */
export function withoutElements(
	source: SchemeSource,
	ids: number[],
): SchemeSource {
	const kept = Object.entries(source.loaded.manifest.chromeElements).filter(
		([, { sourceCicnId }]) =>
			sourceCicnId === undefined || !ids.includes(sourceCicnId),
	);
	return {
		...withManifest(source, { chromeElements: Object.fromEntries(kept) }),
		element: (id) => (ids.includes(id) ? null : source.element(id)),
	};
}

/** The source with one of its window types changed, or removed by `null`. */
export function withWindowType(
	source: SchemeSource,
	typeName: string,
	change: ((type: WindowType) => WindowType) | null,
): SchemeSource {
	const type = windowTypeOf(source, typeName);
	const windowTypes = { ...source.loaded.manifest.windowTypes };
	if (change) windowTypes[typeName] = change(type);
	else delete windowTypes[typeName];
	return withManifest(source, { windowTypes });
}

/**
 * The source with the window type `typeName` as well, made from its type `from`
 * with that type's art, and changed by `change` when given.
 */
export function withAddedWindowType(
	source: SchemeSource,
	typeName: string,
	from: string,
	change: (type: WindowType) => WindowType = (type) => type,
): SchemeSource {
	return withManifest(source, {
		windowTypes: {
			...source.loaded.manifest.windowTypes,
			[typeName]: change(windowTypeOf(source, from)),
		},
	});
}

/** The source with other pieces along some sides of its window types. */
const withEdges = (
	source: SchemeSource,
	typeNames: string[],
	change: Partial<NonNullable<WindowType["edges"]>>,
): SchemeSource =>
	typeNames.reduce(
		(changed, typeName) =>
			withWindowType(changed, typeName, (type) => ({
				...type,
				edges: type.edges && { ...type.edges, ...change },
			})),
		source,
	);

/**
 * The Reference scheme with a document window that rolls up to a picture: all of
 * the template's 171 by 36 pixels, at every size of the window.
 */
export const withRolledUpPicture = (source: SchemeSource): SchemeSource =>
	withEdges(source, ["collapsed-document-window"], {
		top: [
			{ at: 0, part: "part-0" },
			{ at: 171, part: "part-1" },
		],
	});

/** A side of these pieces: the code of each, and where it ends. */
const sideOf = (...pieces: [code: number, at: number][]) => [
	{ at: 0, part: "part-0" },
	...pieces.map(([code, at]) => ({ at, part: `part-${code}` })),
];

/**
 * The Reference scheme with its document window's boxes in pieces of their own,
 * 21, 24 and 26 pixels long, open and collapsed. Where the close box would be,
 * a window without one has another piece, 9 pixels long. `typeNames` are the
 * window types that are changed.
 */
export const withBoxPieces = (
	source: SchemeSource,
	typeNames = ["document-window", "collapsed-document-window"],
): SchemeSource =>
	withEdges(source, typeNames, {
		top: sideOf(
			[1, 40],
			[15, 49],
			[2, 70],
			[1, 78],
			[11, 86],
			[6, 91],
			[5, 92],
			[6, 97],
			[8, 105],
			[1, 112],
			[3, 136],
			[4, 162],
			[1, 171],
		),
	});

/**
 * The Reference scheme with a utility window that has its title bar down its
 * left side, drawn from the document window's art. Its close box is a piece of
 * its own near the top, and its zoom box one near the bottom, where a window
 * without one has another piece.
 */
export const withSideBoxPieces = (source: SchemeSource): SchemeSource =>
	withEdges(
		withAddedWindowType(
			source,
			"side-floating-utility-window",
			"document-window",
			(type) => ({
				...type,
				parts: {
					"part-0": { rect: [8, 4, 163, 47] },
					"part-1": { rect: [1, 7, 7, 13] },
					"part-2": { rect: [1, 33, 7, 39] },
				},
			}),
		),
		["side-floating-utility-window"],
		{
			top: sideOf([1, 30], [8, 31], [1, 171]),
			left: sideOf(
				[1, 6],
				[2, 14],
				[1, 27],
				[8, 28],
				[16, 32],
				[3, 40],
				[1, 47],
			),
			right: sideOf([1, 20], [8, 21], [1, 47]),
		},
	);

/**
 * The Reference scheme with upright sides that reach to the top of its document
 * window, 8 pixels wide, over a title bar with no boxes whose own ends are 3
 * pixels long.
 */
export const withTallSides = (source: SchemeSource): SchemeSource => {
	const upright = sideOf([1, 36], [8, 37]);
	const bare = withWindowType(source, "document-window", (type) => ({
		...type,
		parts: { "part-0": type.parts["part-0"], "part-4": type.parts["part-4"] },
	}));
	return withEdges(bare, ["document-window"], {
		top: sideOf(
			[1, 3],
			[11, 86],
			[6, 91],
			[5, 92],
			[6, 97],
			[8, 168],
			[1, 171],
		),
		left: upright,
		right: upright,
	});
};

/** The same with no place for a title in the bar: one fill between its ends. */
export const withTallSidesUntitled = (source: SchemeSource): SchemeSource =>
	withEdges(
		withWindowType(withTallSides(source), "document-window", (type) => ({
			...type,
			parts: { "part-0": type.parts["part-0"] },
		})),
		["document-window"],
		{ top: sideOf([1, 3], [11, 168], [1, 171]) },
	);

/** An icon of a synthetic scheme, as `iconIndex` names its form. */
export interface TestIcon {
	id: number;
	type: "icl8" | "icl4" | "ics8" | "ics4";
	image: Image;
	/** Whether the scheme has a mask for it, which `image` is then cut by. */
	masked?: boolean;
}

/** The source with these icons in place of its own. */
export function withIcons(
	source: SchemeSource,
	icons: TestIcon[],
): SchemeSource {
	const images = new Map<string, Image>();
	const iconIndex = icons.map(({ id, type, image, masked = true }) => {
		const file = `${type}-${id}.png`;
		images.set(`icons/${file}`, image);
		const depth = type.endsWith("8") ? 8 : 4;
		return { id, type, size: image.width, depth, file, masked };
	});
	return {
		...source,
		loaded: { ...source.loaded, iconIndex },
		asset(path) {
			if (!path.startsWith("icons/")) return source.asset(path);
			const image = images.get(path);
			return image ? fromPixels(image) : null;
		},
	};
}

/** A picture of one color, or a clear one with a box of that color. */
export function flatIcon(
	size: 32 | 16,
	color: readonly [red: number, green: number, blue: number],
	box: Rect = { x: 0, y: 0, w: size, h: size },
): Image {
	const fill = createImage(box.w, box.h);
	for (let i = 0; i < fill.data.length; i += 4)
		fill.data.set([...color, 255], i);
	const image = createImage(size, size);
	paste(image, fill, box.x, box.y);
	return image;
}

/** The icons of the package that the registration test registers. */
export const REGISTRATION_ICONS: TestIcon[] = [
	{ id: -3999, type: "icl8", image: flatIcon(32, [200, 160, 40]) },
	{ id: -3999, type: "ics8", image: flatIcon(16, [210, 170, 50]) },
	{ id: -3993, type: "icl8", image: flatIcon(32, [90, 90, 90]) },
	{ id: -3993, type: "ics8", image: flatIcon(16, [100, 100, 100]) },
	{ id: -3994, type: "icl8", image: flatIcon(32, [160, 40, 40]) },
	{ id: -12345, type: "icl8", image: flatIcon(32, [40, 160, 40]) },
	{
		id: -20786,
		type: "icl8",
		image: flatIcon(32, [40, 40, 160], { x: 0, y: 25, w: 7, h: 7 }),
	},
];

/** A picture in a scheme's colors, as Scriptoscope gives it: lightened. */
export function asDrawn(image: Image): Image {
	const drawn = fromPixels(image);
	drawn.data.forEach((level, i) => {
		if (i % 4 !== 3) drawn.data[i] = shownLevel(level);
	});
	return drawn;
}
