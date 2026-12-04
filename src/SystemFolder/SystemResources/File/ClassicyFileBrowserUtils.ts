import { useCallback } from "react";
import { resolveClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import {
	type ClassicyFileTypeNames,
	getClassicyFileTypeNames,
	useClassicyFileTypeNames,
} from "@/Appearance/ClassicyFileTypeNames";
import type { ClassicyTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { readClassicyThemeVar } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetricReader";
import {
	type ClassicyDesktopIconMetrics,
	classicyDesktopIconMetrics,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconContext";

export const capitalizeFirst = (s: string) => {
	return s && String(s[0]).toUpperCase() + String(s).slice(1);
};

/** The core's name for a file type: its id, spaced and capitalized. */
const coreFileTypeName = (fileType: string): string => {
	if (fileType === "app_shortcut") return "Application";
	return capitalizeFirst(fileType.replaceAll("_", " "));
};

/**
 * A type's name from `names` (a package's `fileTypeNames`), else the core's
 * ("text_file" → "Text file"). Looked up with `Object.hasOwn`, so a type
 * such as `"constructor"` never reaches the prototype. Pure.
 */
export const classicyFileTypeNameFrom = (
	names: ClassicyFileTypeNames,
	fileType: string,
): string =>
	Object.hasOwn(names, fileType)
		? ((names as Record<string, string>)[fileType] ??
			coreFileTypeName(fileType))
		: coreFileTypeName(fileType);

/**
 * Human-readable label for a ClassicyFileSystemEntryFileType value in file
 * listings and property sheets: `packageId`'s package's name for it (the
 * active package's when no id is given; its `fileTypeNames`, Windows 98's
 * "Text Document" or "File Folder"), else the core's ("app_shortcut" →
 * "Application", "text_file" → "Text file"). Store-free; components use
 * `useClassicyFileTypeDisplayName`, which follows a package switch.
 */
export const fileTypeDisplayName = (fileType: string, packageId?: string) =>
	classicyFileTypeNameFrom(getClassicyFileTypeNames(packageId), fileType);

/**
 * `fileTypeDisplayName` for the active package, live: the callback changes
 * when the package's names do, so a list re-renders its Kind column on a
 * package switch.
 */
export const useClassicyFileTypeDisplayName = (): ((
	fileType: string,
) => string) => {
	const names = useClassicyFileTypeNames();
	return useCallback(
		(fileType: string) => classicyFileTypeNameFrom(names, fileType),
		[names],
	);
};

/**
 * The icon for an entry of type `byType` that has none of its own: the
 * folder icon for a directory; otherwise the type's own document icon,
 * `system.files.byType.<type>`, when a package registers one (Windows 98
 * does, for the types it had a handler's icon for: WIG Ch.10 "Registering
 * Icons", p.200; Platinum and System 7 register none), else the generic file
 * icon, `system.files.file`; each from `packageId`'s icons (default: the
 * active package's), then the default package's. Pass
 * `CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID` for the core's icon, which every
 * icon surface draws as the active package's (`resolveClassicyIconImage`),
 * to store an icon or hand it to a surface that may not re-render on a
 * package or theme switch.
 */
export const iconImageByType = (byType: string, packageId?: string) => {
	switch (byType) {
		case "directory": {
			return (
				resolveClassicyAsset("icons", "system.folders.directory", packageId) ??
				""
			);
		}
		default: {
			return (
				(byType !== ""
					? resolveClassicyAsset(
							"icons",
							`system.files.byType.${byType}`,
							packageId,
						)
					: undefined) ??
				resolveClassicyAsset("icons", "system.files.file", packageId) ??
				""
			);
		}
	}
};

export const createGrid = (
	iconSize: number,
	iconPadding: number,
	containerMeasure: [number, number],
): [number, number] => {
	return [
		Math.floor(containerMeasure[0] / (iconSize * 2 + iconPadding)),
		Math.floor(containerMeasure[1] / (iconSize * 2 + iconPadding)),
	];
};

export const getGridPosition = (
	i: number,
	grid: [number, number],
): [number, number] => {
	return [i % grid[0], Math.floor(i / grid[0])];
};

/**
 * The desktop-icon metrics as the desktop draws them: `--desktop-icon-size`,
 * `--desktop-icon-padding` and `--desktop-icon-cell` read from
 * `#classicyDesktop`, each falling back to `theme`'s value as
 * `drawnPackageId` draws it (`classicyDesktopIconMetrics`, the store's
 * `Appearance.packageId`; story 0235-xgi) before the desktop mounts or with
 * no DOM. The two agree whenever the desktop's inline variables are the
 * theme's.
 *
 * Render and handler code only — never a reducer path. Each call forces a
 * style read: read once per layout pass or theme and pass the result on.
 */
export const readClassicyDesktopIconMetrics = (
	theme: ClassicyTheme,
	el?: Element | null,
	drawnPackageId?: string,
): ClassicyDesktopIconMetrics => {
	const fromTheme = classicyDesktopIconMetrics(theme, drawnPackageId);
	return {
		size: readClassicyThemeVar("--desktop-icon-size", fromTheme.size, el),
		padding: readClassicyThemeVar(
			"--desktop-icon-padding",
			fromTheme.padding,
			el,
		),
		cell: readClassicyThemeVar("--desktop-icon-cell", fromTheme.cell, el),
	};
};

/**
 * The single definition of the icon-view lattice: `origin` is the top-left of
 * cell (0, 0) and `pitch` is the distance between adjacent cells. Both
 * `cleanupIcon` (which lays icons out) and the icons view's "Always snap to
 * grid" (which rounds a dropped icon) must use *this* lattice — computing
 * either one independently is how they drifted apart before, leaving snapped
 * icons on half-rows that overlapped the row above.
 *
 * `pitch` is the cell, `--desktop-icon-cell` (two icon widths), rather than
 * cell plus padding: an icon's label is wider than the icon, so a Mac OS 8
 * icon cell is two icon-widths across, and the padding is the *margin* before
 * the first cell, not part of the repeat. An `iconSizeOverride` (the icon
 * view's size option) makes the cell two override widths instead.
 *
 * `metrics` defaults to a live read (`readClassicyDesktopIconMetrics`); a
 * caller laying out many icons reads once and passes them in.
 */
export const iconGridLattice = (
	theme: ClassicyTheme,
	iconSizeOverride?: number,
	metrics: ClassicyDesktopIconMetrics = readClassicyDesktopIconMetrics(theme),
): { origin: [number, number]; pitch: [number, number] } => {
	const step =
		iconSizeOverride !== undefined ? iconSizeOverride * 2 : metrics.cell;
	return {
		origin: [metrics.padding, metrics.padding],
		pitch: [step, step],
	};
};

/**
 * Where icon `iconIndex` of an icon view sits, on the `iconGridLattice`.
 * `metrics` defaults to a live read, as for `iconGridLattice`; pass them in
 * when laying out more than one icon.
 */
export const cleanupIcon = (
	theme: ClassicyTheme,
	iconIndex: number,
	_iconTotal: number,
	containerMeasure: [number, number],
	iconSizeOverride?: number,
	metrics: ClassicyDesktopIconMetrics = readClassicyDesktopIconMetrics(theme),
): [number, number] => {
	const { origin, pitch } = iconGridLattice(theme, iconSizeOverride, metrics);
	// Columns and rows are counted on the very lattice the icons are placed
	// on: a cell is the pitch plus the padding margin.
	const grid: [number, number] = [
		Math.floor(containerMeasure[0] / (pitch[0] + metrics.padding)),
		Math.floor(containerMeasure[1] / (pitch[1] + metrics.padding)),
	];
	const [startX, startY] = getGridPosition(iconIndex, grid);

	return [
		origin[0] + Math.floor(pitch[0] * startX),
		origin[1] + Math.floor(pitch[1] * startY),
	];
};

/**
 * Explorer's Line Up Icons (Windows 98 SE's View ▸ Line Up Icons, the
 * Finder's Clean Up): each icon, in the order given, moves to the cell of
 * the lattice (`pitch` from `origin`) nearest where it is that no earlier
 * icon took, never left of or above the lattice's first cell. Pure: `places`
 * are the icons' top-left corners, as the icons draw them.
 */
export const classicyLineUpIconPlaces = (
	places: readonly (readonly [number, number])[],
	pitch: readonly [number, number],
	origin: readonly [number, number],
): [number, number][] => {
	const taken = new Set<string>();
	return places.map(([x, y]) => {
		const home: [number, number] = [
			Math.max(0, Math.round((x - origin[0]) / pitch[0])),
			Math.max(0, Math.round((y - origin[1]) / pitch[1])),
		];
		const at = ([c, r]: [number, number]): [number, number] => [
			origin[0] + c * pitch[0],
			origin[1] + r * pitch[1],
		];
		// Rings of cells around the nearest one, nearest first: the lattice
		// has a cell free for every icon, so a ring always holds one.
		for (let ring = 0; ; ring++) {
			const cells: [number, number][] = [];
			for (let dc = -ring; dc <= ring; dc++) {
				for (let dr = -ring; dr <= ring; dr++) {
					if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) continue;
					const cell: [number, number] = [home[0] + dc, home[1] + dr];
					if (cell[0] >= 0 && cell[1] >= 0) cells.push(cell);
				}
			}
			const distance = (cell: [number, number]) => {
				const [cx, cy] = at(cell);
				return (cx - x) ** 2 + (cy - y) ** 2;
			};
			cells.sort((a, b) => distance(a) - distance(b));
			const free = cells.find((cell) => !taken.has(`${cell[0]},${cell[1]}`));
			if (free) {
				taken.add(`${free[0]},${free[1]}`);
				return at(free);
			}
		}
	});
};

/**
 * The first of `cells` (an icon view's cells, in its layout order) that no
 * icon at `taken` covers, a cover being within half a `pitch` on both axes:
 * where Explorer's New puts an item made from the menu bar. Undefined when
 * every cell is covered (give one more cell than there are icons).
 */
export const classicyFreeIconCell = (
	taken: readonly (readonly [number, number])[],
	cells: readonly [number, number][],
	pitch: readonly [number, number],
): [number, number] | undefined =>
	cells.find(
		(cell) =>
			!taken.some(
				([x, y]) =>
					Math.abs(x - cell[0]) < pitch[0] / 2 &&
					Math.abs(y - cell[1]) < pitch[1] / 2,
			),
	);
