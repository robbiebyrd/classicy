import { fromPixels, type Image } from "./pixels.ts";

// Scriptoscope lightens every color of a scheme, to show on today's screens
// (gamma 2.2) what a Macintosh's screen (gamma 1.8) showed. Classicy's own
// looks keep Mac OS's values as they are, as a screenshot of a Macintosh has
// them, and a converted scheme is drawn beside Platinum's parts. So the
// converter takes the change back wherever a color comes from Scriptoscope.

/** What Scriptoscope makes of a level of the scheme's. */
export const shownLevel = (level: number): number =>
	Math.round(255 * (level / 255) ** (1.8 / 2.2));

/**
 * The scheme's level for each level of Scriptoscope's. Two of the scheme's can
 * give the same one: then a gray of Mac OS's palette is taken, which are the
 * multiples of 17, or else the lower. So a level is at most 1 off.
 */
const SCHEME_LEVELS = Uint8Array.from({ length: 256 }, (_, shown) => {
	let best = 0;
	for (let level = 1; level < 256; level++) {
		const gain =
			Math.abs(shownLevel(best) - shown) - Math.abs(shownLevel(level) - shown);
		if (gain > 0 || (gain === 0 && level % 17 === 0)) best = level;
	}
	return best;
});

/** The scheme's own level, from 0 to 255, for one that Scriptoscope gives. */
export const schemeLevel = (shown: number): number => SCHEME_LEVELS[shown];

/** A copy of what Scriptoscope decoded or drew, in the scheme's own colors. */
export function fromDrawing(source: {
	width: number;
	height: number;
	data: ArrayLike<number>;
}): Image {
	const image = fromPixels(source);
	const { data } = image;
	for (let i = 0; i < data.length; i++)
		if (i % 4 !== 3) data[i] = SCHEME_LEVELS[data[i]];
	return image;
}

const schemeHex = (hex: string): string =>
	hex.replace(/[0-9a-f]{2}/gi, (pair) =>
		schemeLevel(Number.parseInt(pair, 16)).toString(16).padStart(2, "0"),
	);

/**
 * A copy of a manifest with the scheme's own colors: its `displayRgb` samples,
 * wherever they are, and its `headerColors`.
 */
export function schemeColors<T>(manifest: T): T {
	const copy = (value: unknown, key: string, inHeader: boolean): unknown => {
		if (typeof value === "string")
			return inHeader && /^#[0-9a-f]{6}$/i.test(value)
				? schemeHex(value)
				: value;
		if (Array.isArray(value))
			return key === "displayRgb"
				? value.map(schemeLevel)
				: value.map((each) => copy(each, "", inHeader));
		if (!value || typeof value !== "object") return value;
		return Object.fromEntries(
			Object.entries(value).map(([name, each]) => [
				name,
				copy(each, name, inHeader || name === "headerColors"),
			]),
		);
	};
	return copy(manifest, "", false) as T;
}
