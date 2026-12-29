import type { ThemeManifest, WindowType } from "@khawkins98/scriptoscope";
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
