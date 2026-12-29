import type { ThemeOverrides } from "../emit/packageFiles.ts";
import type { SchemeSource } from "../read.ts";
import type { PartReport } from "../report.ts";

/** The most a measurement of the core's theme schema may be; the least is 0. */
const MAX_MEASUREMENT = 512;

/** The resource id of Mac OS's desktop pattern (`ppat`). */
const DESKTOP_PATTERN_ID = 17;

/** A window color of the theme, and the header color it is taken from. */
const WINDOW_COLORS = [
	["frame", "fill"],
	["border", "frame"],
	["borderOutset", "lightTinge"],
	["borderInset", "darkTinge"],
] as const;

/** The colors an active window's header has in the scheme. */
function windowColorsOf(source: SchemeSource): {
	windowColors: ThemeOverrides["windowColors"];
	report: PartReport;
} {
	const part = "theme.colors";
	const header = source.loaded.manifest.headerColors?.active ?? {};
	const windowColors: ThemeOverrides["windowColors"] = {};
	for (const [color, from] of WINDOW_COLORS) {
		const hex = header[from];
		if (hex) windowColors[color] = Number.parseInt(hex.slice(1), 16);
	}
	const count = Object.keys(windowColors).length;
	if (count === WINDOW_COLORS.length)
		return { windowColors, report: { part, status: "exact" } };
	return {
		windowColors,
		report:
			count === 0
				? {
						part,
						status: "not-converted",
						reason: "the scheme has no header colors",
					}
				: {
						part,
						status: "approximate",
						reason: "the scheme lacks some of the header colors",
					},
	};
}

/** The parts' measurements as one: a later part's go over an earlier one's. */
function mergeMeasurements(
	parts: Record<string, Record<string, number>>[],
): ThemeOverrides["measurements"] {
	const merged: ThemeOverrides["measurements"] = {};
	for (const part of parts)
		for (const [family, values] of Object.entries(part)) {
			// The core refuses a whole package for one value out of range. Written
			// so that NaN is refused too.
			for (const [key, value] of Object.entries(values))
				if (!(value >= 0 && value <= MAX_MEASUREMENT))
					throw new Error(
						`The measurement ${family}.${key} is ${value}, outside the theme's range of 0 to ${MAX_MEASUREMENT}.`,
					);
			merged[family] = { ...merged[family], ...values };
		}
	return merged;
}

/**
 * What the package's theme changes in Platinum's: the scheme's window colors,
 * its desktop pattern as the wallpaper, and the measurements the converted
 * parts ask for. Throws for a measurement that the core's theme schema refuses.
 */
export function convertTheme(
	source: SchemeSource,
	measurements: Record<string, Record<string, number>>[],
): { theme: ThemeOverrides; reports: PartReport[] } {
	const { windowColors, report } = windowColorsOf(source);
	const patterns = source.loaded.manifest.patterns ?? {};
	// The keys are slugs of the names the scheme's author gave the patterns, so
	// the desktop pattern may have another one: its resource id still tells it.
	const pattern =
		patterns["desktop-pattern"] ??
		Object.values(patterns).find(
			({ sourcePpatId }) => sourcePpatId === DESKTOP_PATTERN_ID,
		);
	const wallpaper = pattern ? source.asset(pattern.asset) : null;
	return {
		theme: {
			windowColors,
			measurements: mergeMeasurements(measurements),
			wallpaper,
		},
		reports: [
			report,
			wallpaper
				? { part: "desktop.pattern", status: "exact" }
				: {
						part: "desktop.pattern",
						status: "not-converted",
						reason: "the scheme has no desktop pattern",
					},
		],
	};
}
