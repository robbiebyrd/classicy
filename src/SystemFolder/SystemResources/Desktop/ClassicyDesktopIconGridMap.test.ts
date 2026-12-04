import { describe, expect, it } from "vitest";
import {
	type ClassicyDesktopIconGrid,
	type ClassicyDesktopIconGridSpace,
	classicyDesktopIconGridCell,
	classicyDesktopIconGridCoordinates,
	classicyDesktopIconGridLocation,
	isClassicyDesktopIconGrid,
	mapClassicyDesktopIconLocation,
	sameClassicyDesktopIconGrid,
} from "./ClassicyDesktopIconGridMap";

// The three packages' grids as their default themes draw them
// (classicyDesktopIconMetrics): Platinum 108 px both ways from the top
// right, System 7 72 across and 52 down from the top right, Windows 98 75
// both ways from the top left.
const PLATINUM: ClassicyDesktopIconGrid = {
	origin: "top-right",
	columnStep: 108,
	rowStep: 108,
	padding: 12,
	top: 48,
	cell: 96,
};
const SYSTEM7: ClassicyDesktopIconGrid = {
	origin: "top-right",
	columnStep: 72,
	rowStep: 52,
	padding: 8,
	top: 28,
	cell: 64,
};
const WINDOWS98: ClassicyDesktopIconGrid = {
	origin: "top-left",
	columnStep: 75,
	rowStep: 75,
	padding: 8,
	top: 32,
	cell: 64,
	taskbar: true,
};
const ORIGINS: ClassicyDesktopIconGrid["origin"][] = [
	"top-right",
	"top-left",
	"bottom-right",
	"bottom-left",
];
const GRIDS = [PLATINUM, SYSTEM7, WINDOWS98].flatMap((grid) =>
	ORIGINS.map((origin) => ({ ...grid, origin })),
);
const name = (g: ClassicyDesktopIconGrid) =>
	`${g.columnStep}x${g.rowStep} ${g.origin}`;

const SPACE: ClassicyDesktopIconGridSpace = {
	left: 0,
	top: 0,
	width: 1024,
	height: 740,
};
// A taskbar docked left: the work area starts past its band.
const BANDED: ClassicyDesktopIconGridSpace = {
	left: 30,
	top: 0,
	width: 994,
	height: 740,
};

describe("classicyDesktopIconGridCell", () => {
	it("is the clean-up formula for each origin", () => {
		expect(classicyDesktopIconGridCell(PLATINUM, SPACE, 1, 0)).toEqual([
			916, 48,
		]);
		expect(classicyDesktopIconGridCell(PLATINUM, SPACE, 2, 1)).toEqual([
			808, 156,
		]);
		expect(classicyDesktopIconGridCell(WINDOWS98, SPACE, 1, 0)).toEqual([
			8, 32,
		]);
		expect(classicyDesktopIconGridCell(WINDOWS98, BANDED, 2, 3)).toEqual([
			30 + 83,
			257,
		]);
		expect(
			classicyDesktopIconGridCell(
				{ ...SYSTEM7, origin: "bottom-left" },
				SPACE,
				1,
				0,
			),
		).toEqual([8, 740 - 52 - 32]);
	});
});

describe("grid coordinates", () => {
	it("count a cell from the grid's origin corner in whole cells", () => {
		for (const grid of GRIDS) {
			for (const [col, row] of [
				[1, 0],
				[3, 2],
				[6, 4],
			]) {
				const at = classicyDesktopIconGridCell(grid, SPACE, col, row);
				expect(
					classicyDesktopIconGridCoordinates(grid, SPACE, at),
					name(grid),
				).toEqual([col - 1, row]);
			}
		}
	});

	it("keep the fraction of a place between cells", () => {
		const [x, y] = classicyDesktopIconGridCell(WINDOWS98, SPACE, 2, 1);
		const [c, r] = classicyDesktopIconGridCoordinates(WINDOWS98, SPACE, [
			x + 30,
			y - 15,
		]);
		expect(c).toBeCloseTo(1.4, 10);
		expect(r).toBeCloseTo(0.8, 10);
		expect(classicyDesktopIconGridLocation(WINDOWS98, SPACE, [c, r])).toEqual([
			x + 30,
			y - 15,
		]);
	});
});

describe("mapClassicyDesktopIconLocation", () => {
	it("puts an icon on a cell of one grid on the same cell of every other", () => {
		for (const from of GRIDS) {
			for (const to of GRIDS) {
				for (const [col, row] of [
					[1, 0],
					[2, 4],
					[5, 1],
				]) {
					expect(
						mapClassicyDesktopIconLocation(
							from,
							SPACE,
							to,
							SPACE,
							classicyDesktopIconGridCell(from, SPACE, col, row),
						),
						`${name(from)} -> ${name(to)}`,
					).toEqual(classicyDesktopIconGridCell(to, SPACE, col, row));
				}
			}
		}
	});

	it("mirrors Windows 98's arrangement from the top left onto Mac OS's from the top right", () => {
		// Windows 98's second column, third row: Platinum's and System 7's
		// second column from the right, third row, at their own spacing.
		const at = classicyDesktopIconGridCell(WINDOWS98, SPACE, 2, 2);
		expect(at).toEqual([83, 182]);
		expect(
			mapClassicyDesktopIconLocation(WINDOWS98, SPACE, PLATINUM, SPACE, at),
		).toEqual([1024 - 216, 48 + 216]);
		expect(
			mapClassicyDesktopIconLocation(WINDOWS98, SPACE, SYSTEM7, SPACE, at),
		).toEqual([1024 - 144, 28 + 104]);
	});

	it("brings every place back from a round trip through any pair of grids", () => {
		const places: [number, number][] = [
			[10, 40], // near the top left
			[517, 333], // the middle, off every grid
			[1001, 701], // near the bottom right
			[-37, 12], // past the left edge
			[1180, 905], // past the right and bottom edges
		];
		for (const a of GRIDS) {
			for (const b of GRIDS) {
				for (const place of places) {
					const there = mapClassicyDesktopIconLocation(
						a,
						SPACE,
						b,
						BANDED,
						place,
					);
					const back = mapClassicyDesktopIconLocation(
						b,
						BANDED,
						a,
						SPACE,
						there,
					);
					expect(
						Math.abs(back[0] - place[0]),
						`${name(a)} <-> ${name(b)} ${place}`,
					).toBeLessThan(0.01);
					expect(Math.abs(back[1] - place[1])).toBeLessThan(0.01);
				}
			}
		}
	});

	it("brings a place back from Platinum through Windows 98 and System 7", () => {
		const places: [number, number][] = [
			[916, 48],
			[700, 401],
			[333, 77],
		];
		for (const place of places) {
			let at: [number, number] = place;
			const hops: ClassicyDesktopIconGrid[] = [
				PLATINUM,
				WINDOWS98,
				SYSTEM7,
				PLATINUM,
			];
			for (let i = 1; i < hops.length; i++)
				at = mapClassicyDesktopIconLocation(
					hops[i - 1],
					SPACE,
					hops[i],
					SPACE,
					at,
				);
			expect(Math.round(at[0])).toBe(place[0]);
			expect(Math.round(at[1])).toBe(place[1]);
			expect(Math.abs(at[0] - place[0])).toBeLessThan(0.01);
		}
	});

	it("keeps an icon past the desktop's edge past the mirrored edge", () => {
		// 40 px right of the right edge under Platinum: under Windows 98,
		// past its last column's place on the left edge's mirror.
		const there = mapClassicyDesktopIconLocation(
			PLATINUM,
			SPACE,
			WINDOWS98,
			SPACE,
			[1064, 48],
		);
		expect(there[0]).toBeLessThan(0);
		expect(there[1]).toBe(32);
	});

	it("returns whole thousandths of a pixel", () => {
		const there = mapClassicyDesktopIconLocation(
			WINDOWS98,
			SPACE,
			PLATINUM,
			SPACE,
			[31, 40],
		);
		for (const v of there) expect(Math.round(v * 1000) / 1000).toBe(v);
	});
});

describe("grid records", () => {
	it("compare every field", () => {
		expect(sameClassicyDesktopIconGrid(PLATINUM, { ...PLATINUM })).toBe(true);
		expect(sameClassicyDesktopIconGrid(PLATINUM, SYSTEM7)).toBe(false);
		expect(
			sameClassicyDesktopIconGrid(WINDOWS98, {
				...WINDOWS98,
				taskbar: undefined,
			}),
		).toBe(false);
		expect(sameClassicyDesktopIconGrid(undefined, PLATINUM)).toBe(false);
	});

	it("validate a persisted record", () => {
		for (const grid of GRIDS)
			expect(isClassicyDesktopIconGrid(grid)).toBe(true);
		expect(isClassicyDesktopIconGrid(undefined)).toBe(false);
		expect(isClassicyDesktopIconGrid({ ...PLATINUM, origin: "middle" })).toBe(
			false,
		);
		expect(isClassicyDesktopIconGrid({ ...PLATINUM, columnStep: 0 })).toBe(
			false,
		);
		expect(isClassicyDesktopIconGrid({ ...PLATINUM, top: "48" })).toBe(false);
		expect(isClassicyDesktopIconGrid({ ...PLATINUM, taskbar: 1 })).toBe(false);
	});
});
