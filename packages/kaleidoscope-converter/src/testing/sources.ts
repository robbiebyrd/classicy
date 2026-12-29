import type { ThemeManifest, WindowType } from "@khawkins98/scriptoscope";
import {
	createImage,
	fromPixels,
	type Image,
	paste,
	type Rect,
} from "../pixels.ts";
import type { SchemeSource } from "../read.ts";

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
