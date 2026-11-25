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
 * Whether a color (`0xRRGGBB`) is dark: its perceived lightness (Rec. 601
 * luma) under half. Text on it is white, on a light one black: the Highlight
 * Color's text (`--color-highlight-text`).
 */
export const classicyIsDarkColor = (int: number): boolean => {
	const r = (int >> 16) & 0xff;
	const g = (int >> 8) & 0xff;
	const b = int & 0xff;
	return 0.299 * r + 0.587 * g + 0.114 * b < 128;
};
