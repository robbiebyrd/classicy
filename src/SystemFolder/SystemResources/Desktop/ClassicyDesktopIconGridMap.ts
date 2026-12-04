import type { ClassicyAppearanceLayout } from "@/Appearance/ClassicyAppearancePackage";

/**
 * A desktop icon grid, described without its package: the corner it is
 * counted from (`layout.desktop.iconGridOrigin`), its pitches and insets in
 * px (from the theme's desktop icon metrics, `classicyDesktopIconMetrics`),
 * and whether its package draws a taskbar (`layout.taskbar`), whose band the
 * grid keeps out of. `System.Manager.Desktop.iconGrid` records the grid the
 * stored icon locations were laid out in, so a package or theme that draws
 * another grid can carry them over (`ClassicyDesktopIconGridFollow.internal.ts`).
 */
export type ClassicyDesktopIconGrid = {
	origin: ClassicyAppearanceLayout["desktop"]["iconGridOrigin"];
	/** The distance between columns. */
	columnStep: number;
	/** The distance between rows. */
	rowStep: number;
	/** The first column's inset for a left origin; a bottom origin's rows
	 * end `4 × padding` above the room's bottom. */
	padding: number;
	/** The first row's top for a top origin, and the highest a bottom
	 * origin's row goes. */
	top: number;
	/** The grid cell (icon plus label room): a room narrower than one cell
	 * and its padding is no room to lay icons out in. */
	cell: number;
	/** The grid's package draws a taskbar, whose band the grid keeps out of. */
	taskbar?: true;
};

/**
 * The work area a grid is laid out in, in desktop px: its corner (`left`,
 * `top`: past a docked taskbar's left or top band) and size.
 */
export type ClassicyDesktopIconGridSpace = {
	left: number;
	top: number;
	width: number;
	height: number;
};

/**
 * The desktop location of grid cell (`col`, `row`), `col` from 1 and `row`
 * from 0, counted from the grid's origin corner in `space`: the formula
 * `classicyDesktopIconGridPosition` places Clean Up's icons by. Columns
 * step in from the right edge (a right origin) or out from the left inset
 * (a left one); rows down from the first-row top (a top origin) or up from
 * the room's bottom, never above the first-row top (a bottom one).
 */
export const classicyDesktopIconGridCell = (
	grid: ClassicyDesktopIconGrid,
	space: ClassicyDesktopIconGridSpace,
	col: number,
	row: number,
): [number, number] => {
	const [x, y] = gridCell(grid, space, col, row);
	// Never above the top origins' first row, so a row forced into a
	// viewport too short for it stays on screen.
	return [
		x,
		grid.origin.startsWith("top") ? y : Math.max(space.top + grid.top, y),
	];
};

// The cell's place before a bottom origin's clamp: a row past the room's
// top keeps going up, so places map one to one.
const gridCell = (
	grid: ClassicyDesktopIconGrid,
	space: ClassicyDesktopIconGridSpace,
	col: number,
	row: number,
): [number, number] => {
	const { origin, columnStep, rowStep, padding, top } = grid;
	return [
		space.left +
			(origin.endsWith("right")
				? Math.floor(space.width - columnStep * col)
				: Math.floor(columnStep * (col - 1) + padding)),
		space.top +
			(origin.startsWith("top")
				? Math.floor(rowStep * row) + top
				: Math.floor(space.height - rowStep * (row + 1)) - padding * 4),
	];
};

// One axis of a grid: where its whole index `k` (0-based) lies, and which
// way (and how far) one index steps.
type Axis = { at: (k: number) => number; step: number };

const axes = (
	grid: ClassicyDesktopIconGrid,
	space: ClassicyDesktopIconGridSpace,
): [Axis, Axis] => [
	{
		at: (k) => gridCell(grid, space, k + 1, 0)[0],
		step: grid.origin.endsWith("right") ? -grid.columnStep : grid.columnStep,
	},
	{
		at: (k) => gridCell(grid, space, 1, k)[1],
		step: grid.origin.startsWith("top") ? grid.rowStep : -grid.rowStep,
	},
];

// The fractional index of `px` on `axis`: the nearest whole index, plus the
// rest in steps, so a cell's own place is its whole index exactly.
const indexOf = ({ at, step }: Axis, px: number): number => {
	if (step === 0) return 0;
	const whole = Math.round((px - at(0)) / step);
	return whole + (px - at(whole)) / step + 0;
};

// Where fractional index `index` lies on `axis`: the inverse of `indexOf`.
const pxOf = ({ at, step }: Axis, index: number): number => {
	const whole = Math.round(index);
	return at(whole) + (index - whole) * step;
};

/**
 * `location` in package-neutral grid coordinates: `[column, row]`, each
 * counted from the grid's origin corner in cells (0 is the first column
 * or row), fractions kept, so an icon placed off the grid keeps its offset
 * and one past the room's edge stays past it.
 */
export const classicyDesktopIconGridCoordinates = (
	grid: ClassicyDesktopIconGrid,
	space: ClassicyDesktopIconGridSpace,
	location: readonly [number, number],
): [number, number] => {
	const [x, y] = axes(grid, space);
	return [indexOf(x, location[0]), indexOf(y, location[1])];
};

/** The desktop location of grid coordinates `[column, row]`, the inverse
 * of `classicyDesktopIconGridCoordinates`. */
export const classicyDesktopIconGridLocation = (
	grid: ClassicyDesktopIconGrid,
	space: ClassicyDesktopIconGridSpace,
	coordinates: readonly [number, number],
): [number, number] => {
	const [x, y] = axes(grid, space);
	return [pxOf(x, coordinates[0]), pxOf(y, coordinates[1])];
};

// Locations are kept to a thousandth of a pixel: an off-grid icon carried
// between grids of different pitches lands between pixels, and a round
// trip must bring it back (the icon draws at the nearest whole pixel).
const thousandth = (px: number) => Math.round(px * 1000) / 1000 + 0;

/**
 * `location`, laid out in grid `from` over `fromSpace`, carried to grid
 * `to` over `toSpace`: the same column and row, fractions kept, counted
 * from `to`'s own origin corner at its own pitches. So an arrangement from
 * the top left (Windows 98) becomes the mirrored arrangement from the top
 * right (Mac OS) and back, each spaced by its own grid, and an icon on a
 * cell of `from` lands on the matching cell of `to`.
 */
export const mapClassicyDesktopIconLocation = (
	from: ClassicyDesktopIconGrid,
	fromSpace: ClassicyDesktopIconGridSpace,
	to: ClassicyDesktopIconGrid,
	toSpace: ClassicyDesktopIconGridSpace,
	location: readonly [number, number],
): [number, number] => {
	const [x, y] = classicyDesktopIconGridLocation(
		to,
		toSpace,
		classicyDesktopIconGridCoordinates(from, fromSpace, location),
	);
	return [thousandth(x), thousandth(y)];
};

/** Whether two grids lay icons out alike (every field equal). */
export const sameClassicyDesktopIconGrid = (
	a: ClassicyDesktopIconGrid | undefined,
	b: ClassicyDesktopIconGrid | undefined,
): boolean =>
	a === b ||
	(a !== undefined &&
		b !== undefined &&
		a.origin === b.origin &&
		a.columnStep === b.columnStep &&
		a.rowStep === b.rowStep &&
		a.padding === b.padding &&
		a.top === b.top &&
		a.cell === b.cell &&
		a.taskbar === b.taskbar);

const ORIGINS: readonly ClassicyDesktopIconGrid["origin"][] = [
	"top-right",
	"top-left",
	"bottom-right",
	"bottom-left",
];

const finite = (value: unknown): value is number =>
	typeof value === "number" && Number.isFinite(value);

/** Whether `value` is a `ClassicyDesktopIconGrid` (persisted state is
 * untrusted: a record that is not one is no grid to map from). */
export const isClassicyDesktopIconGrid = (
	value: unknown,
): value is ClassicyDesktopIconGrid => {
	if (typeof value !== "object" || value === null) return false;
	const v = value as Record<string, unknown>;
	return (
		ORIGINS.includes(v.origin as ClassicyDesktopIconGrid["origin"]) &&
		finite(v.columnStep) &&
		v.columnStep > 0 &&
		finite(v.rowStep) &&
		v.rowStep > 0 &&
		finite(v.padding) &&
		finite(v.top) &&
		finite(v.cell) &&
		(v.taskbar === undefined || v.taskbar === true)
	);
};
