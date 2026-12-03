import { useActiveClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackage";

/**
 * Whether the active Appearance Package lays a window's contents out at a
 * width of its own: its defaults hold the knob `measurements.<family>.<key>`
 * as a positive number (Platinum's `findFile.width` and
 * `controlPanel.controlStripWidth`, Mac OS 8.x's own widths). Such a window
 * is sized by its contents, which the package's sheet sets to that width;
 * under any other package the window keeps its fixed width, so its look does
 * not change (chrome-round4 finding 2). Re-renders on a package switch.
 */
export const useClassicyPackageLaysWidth = (
	family: string,
	key: string,
): boolean => {
	const pkg = useActiveClassicyAppearancePackage();
	const measurements = pkg.defaults?.measurements as
		| Record<string, Record<string, unknown> | undefined>
		| undefined;
	const familyValues =
		measurements && Object.hasOwn(measurements, family)
			? measurements[family]
			: undefined;
	const value =
		familyValues && Object.hasOwn(familyValues, key)
			? familyValues[key]
			: undefined;
	return typeof value === "number" && Number.isFinite(value) && value > 0;
};
