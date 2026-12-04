import { getRegisteredClassicyAppearancePackageOrDefault } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { getClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import type { ClassicyStoreSystemAppearanceManager } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	classicyDesktopIconGridOf,
	classicyDesktopIconGridSpace,
	classicyDesktopIconMetrics,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconContext";
import {
	type ClassicyDesktopIconGrid,
	isClassicyDesktopIconGrid,
	mapClassicyDesktopIconLocation,
	sameClassicyDesktopIconGrid,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconGridMap";
import {
	CLASSICY_TASKBAR_NO_INSETS,
	type ClassicyTaskbarInsets,
	classicyTaskbarHasBand,
	getClassicyTaskbarBandLeftBehind,
	getClassicyTaskbarInsets,
	setClassicyTaskbarBandLeftBehind,
} from "@/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarBand.internal";

/**
 * Desktop icons follow the icon grid the desktop draws (owner, feature
 * review: switching between Windows 98, System 7 and Platinum left icons
 * spaced for the package they were laid out under, and unmirrored).
 * `System.Manager.Desktop.iconGrid` records the grid the stored icon
 * locations were laid out in; whenever the grid drawn differs from it (a
 * package switch, a theme or metric that changes the icon cell or the
 * grid's knobs, a saved desktop loaded under another package), every drawn
 * icon is carried to the same column and row of the new grid, fractions
 * kept, counted from the new grid's origin corner
 * (`mapClassicyDesktopIconLocation`), in the same store update, and the
 * record is the new grid. Hidden icons, and icons with no location, are
 * left as they are; nothing but `location` changes.
 */

/**
 * The grid the desktop draws icons in under `appearance`: the drawn
 * package's origin and taskbar, and the active theme's icon metrics as that
 * package draws them (as Clean Up reads them). Undefined while no package
 * is registered (the desktop draws its stop screen and no icons).
 */
export const classicyDrawnDesktopIconGrid = (
	appearance: Pick<
		ClassicyStoreSystemAppearanceManager,
		"packageId" | "activeTheme"
	>,
): ClassicyDesktopIconGrid | undefined => {
	if (!getRegisteredClassicyAppearancePackageOrDefault(appearance.packageId))
		return undefined;
	const layout = getClassicyAppearanceLayout(appearance.packageId);
	return classicyDesktopIconGridOf(
		classicyDesktopIconMetrics(appearance.activeTheme, appearance.packageId),
		layout.desktop.iconGridOrigin,
		layout.taskbar !== undefined,
	);
};

// The bands `grid` keeps out of: none for a package with no taskbar; the
// band published now for one (its taskbar is the one mounted when the grid
// is left), else the band its taskbar last left behind (a grid switched
// to, whose taskbar is not drawn yet).
const bandOf = (grid: ClassicyDesktopIconGrid): ClassicyTaskbarInsets => {
	if (!grid.taskbar) return CLASSICY_TASKBAR_NO_INSETS;
	const now = getClassicyTaskbarInsets();
	return classicyTaskbarHasBand(now) ? now : getClassicyTaskbarBandLeftBehind();
};

// The grid the icons of `desktop` were laid out in: its record, else
// `fallback` (the grid drawn before an action, which the reducer knows).
const laidOutIn = (
	desktop: Pick<ClassicyStore["System"]["Manager"]["Desktop"], "iconGrid">,
	fallback?: ClassicyDesktopIconGrid,
): ClassicyDesktopIconGrid | undefined =>
	isClassicyDesktopIconGrid(desktop.iconGrid) ? desktop.iconGrid : fallback;

/**
 * Whether the grid drawn under `appearance` differs from the one the icons
 * of `desktop` were laid out in (its record, else `fallback`), so
 * `followClassicyDesktopIconGrid` would write.
 */
export const classicyDesktopIconGridChanged = (
	desktop: Pick<ClassicyStore["System"]["Manager"]["Desktop"], "iconGrid">,
	appearance: Pick<
		ClassicyStoreSystemAppearanceManager,
		"packageId" | "activeTheme"
	>,
	fallback?: ClassicyDesktopIconGrid,
): boolean => {
	const from = laidOutIn(desktop, fallback);
	const next = classicyDrawnDesktopIconGrid(appearance);
	return (
		from !== undefined &&
		next !== undefined &&
		!sameClassicyDesktopIconGrid(from, next)
	);
};

const isLocation = (value: unknown): value is [number, number] =>
	Array.isArray(value) &&
	value.length === 2 &&
	Number.isFinite(value[0]) &&
	Number.isFinite(value[1]);

/**
 * Carries the desktop's icons of `ds` (a draft) to the grid its appearance
 * draws, when that differs from the grid they were laid out in (the
 * record, else `fallback`: the grid drawn before the action the reducer
 * runs), and records the new grid. With neither, or with the same grid,
 * nothing is written: a desktop saved before the record existed keeps its
 * icons where they are, and the save starts the record
 * (`classicyDesktopIconGridToSave`). Store-free: the room is the one the
 * desktop published (`classicyPublishedDesktopRoom`; with no desktop
 * mounted the viewport's, as Clean Up's), the bands the taskbar's.
 */
export const followClassicyDesktopIconGrid = (
	ds: ClassicyStore,
	fallback?: ClassicyDesktopIconGrid,
): void => {
	const desktop = ds.System.Manager.Desktop;
	const from = laidOutIn(desktop, fallback);
	const next = classicyDrawnDesktopIconGrid(ds.System.Manager.Appearance);
	if (!from || !next || sameClassicyDesktopIconGrid(from, next)) return;
	const fromBand = bandOf(from);
	if (from.taskbar) setClassicyTaskbarBandLeftBehind(fromBand);
	const fromSpace = classicyDesktopIconGridSpace(from, fromBand);
	const toSpace = classicyDesktopIconGridSpace(next, bandOf(next));
	for (const icon of desktop.icons) {
		if (icon.hidden || !isLocation(icon.location)) continue;
		icon.location = mapClassicyDesktopIconLocation(
			from,
			fromSpace,
			next,
			toSpace,
			icon.location,
		);
	}
	desktop.iconGrid = next;
};

/**
 * The grid record a save of `state` carries: its own, else the grid drawn
 * now, when the desktop has an icon drawn at a place (so a save made under
 * one package and loaded under another knows the grid to carry it from).
 * Undefined when there is nothing to record.
 */
export const classicyDesktopIconGridToSave = (
	state: ClassicyStore,
): ClassicyDesktopIconGrid | undefined => {
	const desktop = state.System?.Manager?.Desktop;
	const appearance = state.System?.Manager?.Appearance;
	if (!desktop || !appearance?.activeTheme) return undefined;
	if (isClassicyDesktopIconGrid(desktop.iconGrid)) return undefined;
	if (
		!Array.isArray(desktop.icons) ||
		!desktop.icons.some((i) => !i.hidden && isLocation(i.location))
	)
		return undefined;
	return classicyDrawnDesktopIconGrid(appearance);
};
