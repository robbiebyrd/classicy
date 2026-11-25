import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { classicyDesktopIconEventHandler } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconContext";
import {
	classicyDesktopIconInReach,
	classicyDesktopIconsBroughtIntoView,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconReach.internal";

// Review of round 3, finding 1: a full-window desktop booted at 1100×760
// and shrunk to 640×480 kept every icon at x 992, outside it, after a reload
// too, with nothing to bring them back. The icons the desktop no longer
// shows any of now go to the nearest free cell of its grid.

const setViewport = (width: number, height: number) => {
	Object.defineProperty(window, "innerWidth", {
		configurable: true,
		writable: true,
		value: width,
	});
	Object.defineProperty(window, "innerHeight", {
		configurable: true,
		writable: true,
		value: height,
	});
};

describe("classicyDesktopIconsBroughtIntoView", () => {
	const footprint: [number, number] = [96, 96];
	// A 640 × 480 desktop's top-right grid, step 108: columns at x 532, 424,
	// …, rows at y 48, 156, 264, 372.
	const cells: [number, number][] = [];
	for (const x of [532, 424, 316, 208, 100]) {
		for (const y of [48, 156, 264, 372]) cells.push([x, y]);
	}

	it("leaves an icon whose middle shows where it is", () => {
		// The middles at (628, 96) and (8, 448): at least half of each image
		// shows (a drag may leave an icon so).
		expect(classicyDesktopIconInReach([580, 48], footprint, [640, 480])).toBe(
			true,
		);
		expect(
			classicyDesktopIconsBroughtIntoView(
				[[580, 48], [-40, 400], undefined],
				footprint,
				[640, 480],
				cells,
			).size,
		).toBe(0);
	});

	// Review of fix round 4, finding 3: icons laid out at x 992 on a
	// 1100-wide desktop that then grew to 2000 × 1500 at (100, 60) of an
	// 1100 × 760 page showed 8 px of their cells, empty, at its edge: none
	// could be reached. An icon whose middle does not show is out of reach.
	it("brings in an icon only a sliver of whose cell shows", () => {
		expect(classicyDesktopIconInReach([992, 48], footprint, [1000, 700])).toBe(
			false,
		);
		expect(classicyDesktopIconInReach([600, 48], footprint, [640, 480])).toBe(
			false,
		);
		expect([
			...classicyDesktopIconsBroughtIntoView(
				[[600, 48]],
				footprint,
				[640, 480],
				cells,
			).entries(),
		]).toEqual([[0, [532, 48]]]);
	});

	it("moves each icon none of which shows to the nearest free cell, none on another", () => {
		const moved = classicyDesktopIconsBroughtIntoView(
			[
				[992, 48],
				[992, 156],
				[992, 264],
				[992, 372],
				[992, 480],
				[532, 48],
			],
			footprint,
			[640, 480],
			cells,
		);
		// The icon already at (532, 48) shows and stays. Each of the others is
		// held to the right edge at its own height and takes the free cell
		// nearest that: the first the one below the icon that stayed, and so
		// down the right column; the right column full, the last two go to
		// the next column's nearest (Trash's row is past the bottom).
		expect([...moved.entries()]).toEqual([
			[0, [532, 156]],
			[1, [532, 264]],
			[2, [532, 372]],
			[3, [424, 372]],
			[4, [424, 264]],
		]);
		const boxes = [...moved.values(), [532, 48] as [number, number]];
		for (const [i, a] of boxes.entries()) {
			expect(a[0] + 96).toBeLessThanOrEqual(640);
			expect(a[1] + 96).toBeLessThanOrEqual(480);
			for (const b of boxes.slice(i + 1)) expect(a).not.toEqual(b);
		}
	});

	it("holds an icon inside the desktop where no cell is free", () => {
		expect([
			...classicyDesktopIconsBroughtIntoView(
				[
					[900, 900],
					[0, 0],
				],
				footprint,
				[200, 150],
				[[0, 0]],
			).entries(),
		]).toEqual([[0, [104, 54]]]);
	});
});

describe("ClassicyDesktopIconBringIntoView", () => {
	beforeEach(() => setViewport(1100, 760));
	afterEach(() => {
		document.getElementById("classicyDesktop")?.remove();
		setViewport(1024, 768);
	});

	const store = (locations: [number, number][]) =>
		({
			System: {
				Manager: {
					Appearance: { activeTheme: getTheme("default") },
					Desktop: {
						icons: locations.map((location, i) => ({
							appId: `${i}.app`,
							appName: `${i}`,
							icon: "",
							kind: "app_shortcut",
							location,
						})),
						selectedIcons: [],
					},
				},
			},
		}) as unknown as ClassicyStore;

	it("brings the icons of a desktop shrunk from 1100 × 760 to 640 × 480 back into it, after a reload too", () => {
		// The locations a 1100 × 760 desktop gave them (step 108: x 992).
		const ds = store([
			[992, 48],
			[992, 156],
			[992, 264],
			[992, 372],
			[992, 480],
		]);
		const desktop = document.createElement("div");
		desktop.id = "classicyDesktop";
		desktop.className = "classicyDesktop";
		Object.defineProperty(desktop, "clientWidth", { get: () => 640 });
		Object.defineProperty(desktop, "clientHeight", { get: () => 480 });
		document.body.append(desktop);
		classicyDesktopIconEventHandler(ds, {
			type: "ClassicyDesktopIconBringIntoView",
		});
		const locations = ds.System.Manager.Desktop.icons.map(
			(icon) => icon.location as [number, number],
		);
		expect(locations).toEqual([
			[532, 48],
			[532, 156],
			[532, 264],
			[532, 372],
			[424, 372],
		]);
		// Run again (the next resize, a reload): nothing more moves.
		classicyDesktopIconEventHandler(ds, {
			type: "ClassicyDesktopIconBringIntoView",
		});
		expect(
			ds.System.Manager.Desktop.icons.map((icon) => icon.location),
		).toEqual(locations);
	});

	// Review of fix round 4, finding 3: on a 2000 × 1500 desktop at (100, 60)
	// of an 1100 × 760 page that hides its overflow, every icon was laid out
	// and kept at desktop x 1892 (page x 1992, past the browser window's
	// edge), while windows opened in the 1000 × 700 the browser window shows.
	// Icons are laid out and kept in that same room.
	const bigDesktop = (left: number, top: number) => {
		const desktop = document.createElement("div");
		desktop.id = "classicyDesktop";
		desktop.className = "classicyDesktop";
		Object.defineProperty(desktop, "clientWidth", { get: () => 2000 });
		Object.defineProperty(desktop, "clientHeight", { get: () => 1500 });
		desktop.getBoundingClientRect = () => new DOMRect(left, top, 2000, 1500);
		document.body.append(desktop);
	};

	it("lays out a desktop larger than the browser window in the part that shows", () => {
		bigDesktop(100, 60);
		const ds = store([]);
		for (const id of ["HD", "Browser", "Trash"]) {
			classicyDesktopIconEventHandler(ds, {
				type: "ClassicyDesktopIconAdd",
				app: { id: `${id}.app`, name: id, icon: "" },
				kind: "app_shortcut",
			});
		}
		const xs = ds.System.Manager.Desktop.icons.map(
			(icon) => (icon.location as [number, number])[0],
		);
		// The room: 1100 - 100 across, 760 - 60 down. Its right column is
		// 1000 - 108, page x 992 + 100: inside the browser window.
		expect(xs.length).toBe(3);
		for (const x of xs) expect(x).toBe(1000 - 108);
	});

	it("brings icons past the part that shows into it, on an offset desktop larger than the browser window", () => {
		bigDesktop(100, 60);
		// Where the uncapped desktop box put them, and where a smaller
		// desktop left them before it grew (8 px of their cells in the room).
		const ds = store([
			[1892, 48],
			[1892, 156],
			[992, 264],
		]);
		classicyDesktopIconEventHandler(ds, {
			type: "ClassicyDesktopIconBringIntoView",
		});
		const locations = ds.System.Manager.Desktop.icons.map(
			(icon) => icon.location as [number, number],
		);
		for (const [x, y] of locations) {
			// Wholly in the 1000 × 700 room, page x 100 + x inside 1100.
			expect(x).toBeGreaterThanOrEqual(0);
			expect(x + 96).toBeLessThanOrEqual(1000);
			expect(y + 96).toBeLessThanOrEqual(700);
		}
		expect(locations).toEqual([
			[892, 48],
			[892, 156],
			[892, 264],
		]);
	});
});
