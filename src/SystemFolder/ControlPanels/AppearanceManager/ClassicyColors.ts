export const hexToInt = (hex: string): number => {
	if (!hex.startsWith("0x")) {
		hex = `0x${hex}`;
	}
	return Number(hex);
};

export const intToHex = (int: number): string => {
	return `#${int.toString(16).padStart(6, "0")}`;
};

/**
 * Whether a Highlight Color (`0xRRGGBB`) is black, pure black or the
 * theme's own `black`: Mac OS 8.1's Black & White highlight, which inverts,
 * so text on it is white. On every other highlight, a dark one included,
 * text stays black, as the List Manager's hilite mode keeps it
 * (`--color-highlight-text`).
 */
export const classicyIsBlackHighlight = (
	highlight: number,
	themeBlack: number,
): boolean =>
	(highlight & 0xffffff) === 0 ||
	(highlight & 0xffffff) === (themeBlack & 0xffffff);
