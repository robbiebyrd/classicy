import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { publishClassicyDesktopSize } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";
import { classicyDesktopIconEventHandler as reduceIcons } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconContext";
import { classicyWindowRoom } from "@/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal";

// The reducer reads the desktop's size and room as its ClassicyDesktop
// publishes them, when it mounts and whenever it resizes (the times the
// desktop dispatches ClassicyDesktopIconBringIntoView), never the DOM: each
// call here publishes the desktop as laid out now, first.
const classicyDesktopIconEventHandler: typeof reduceIcons = (ds, action) => {
	publishClassicyDesktopSize(
		document.getElementById("classicyDesktop"),
		classicyWindowRoom,
	);
	return reduceIcons(ds, action);
};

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

	// Review of round 5 (round 2 finding 1): with no free cell, every out-of-
	// reach icon went to its location held inside the room, so in Firefox five
	// icons laid out at x 992 and 884 of a 0-tall room all landed on (704, 0).
	it("leaves an icon where it is where no cell is free, never on another's place", () => {
		expect(
			classicyDesktopIconsBroughtIntoView(
				[
					[900, 900],
					[0, 0],
				],
				footprint,
				[200, 150],
				[[0, 0]],
			).size,
		).toBe(0);
		// Five out of reach, one cell: one moves, four stay apart where they are.
		const moved = classicyDesktopIconsBroughtIntoView(
			[
				[992, 0],
				[884, 0],
				[776, 0],
				[992, 108],
				[884, 108],
			],
			footprint,
			[800, 100],
			[[692, 0]],
		);
		expect([...moved.entries()]).toEqual([[0, [692, 0]]]);
	});
});

describe("ClassicyDesktopIconBringIntoView", () => {
	beforeEach(() => setViewport(1100, 760));
	afterEach(() => {
		publishClassicyDesktopSize(null);
		document.getElementById("classicyDesktop")?.remove();
		document.documentElement.style.overflow = "";
		setViewport(1024, 768);
	});

	// No package is registered here, so the core's theme draws, on the
	// grid's own formula. At a 48 px icon (12 px padding, 96 px cells, a
	// 108 px step, the first row at 48) the cases' numbers stay the ones
	// these reviews were written against.
	const store = (locations: [number, number][]) =>
		({
			System: {
				Manager: {
					Appearance: {
						activeTheme: getTheme("default", { desktop: { iconSize: 48 } }),
					},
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
	const desktopAt = (
		left: number,
		top: number,
		width = 2000,
		height = 1500,
	) => {
		const desktop = document.createElement("div");
		desktop.id = "classicyDesktop";
		desktop.className = "classicyDesktop";
		Object.defineProperty(desktop, "clientWidth", { get: () => width });
		Object.defineProperty(desktop, "clientHeight", { get: () => height });
		const rect = { left, top };
		desktop.getBoundingClientRect = () =>
			new DOMRect(rect.left, rect.top, width, height);
		document.body.append(desktop);
		return rect;
	};
	const bigDesktop = (left: number, top: number) => {
		// The page hides its overflow (the viewport's, the root's).
		document.documentElement.style.overflow = "hidden";
		desktopAt(left, top);
	};
	const addIcons = (ds: ClassicyStore, count: number) => {
		for (let i = 0; i < count; i++) {
			classicyDesktopIconEventHandler(ds, {
				type: "ClassicyDesktopIconAdd",
				app: { id: `I${i}.app`, name: `I${i}`, icon: "" },
				kind: "app_shortcut",
			});
		}
	};
	const locationsOf = (ds: ClassicyStore) =>
		ds.System.Manager.Desktop.icons.map((icon) => icon.location);

	// Review of round 5 (round 2 findings 1 and 2): the room was cut where the
	// browser window ends, so an 800 × 500 desktop below the fold of a page
	// that scrolls (its top at viewport y 900) had a room 0 px tall. Its five
	// icons were laid out in one row, two on one cell, then moved to y 0
	// under the menu bar and stored; one partly in view (top 600) got one
	// row at y 48; and a browser resize with the desktop partly scrolled out
	// moved its bottom-row icon. The room no longer depends on the scroll.
	it("lays out a desktop below the fold of a page that scrolls in its column, and moves none", () => {
		const column = [
			[692, 48],
			[692, 156],
			[692, 264],
			[692, 372],
			[584, 48],
		];
		for (const top of [900, 600, 60]) {
			const ds = store([]);
			desktopAt(100, top, 800, 500);
			addIcons(ds, 5);
			expect(locationsOf(ds)).toEqual(column);
			classicyDesktopIconEventHandler(ds, {
				type: "ClassicyDesktopIconBringIntoView",
			});
			expect(locationsOf(ds)).toEqual(column);
			document.getElementById("classicyDesktop")?.remove();
		}
	});

	it("moves nothing when the browser window resizes while the desktop is partly scrolled out of view", () => {
		const ds = store([]);
		const rect = desktopAt(100, 60, 800, 500);
		addIcons(ds, 5);
		const laidOut = locationsOf(ds);
		// Scrolled so its top sits at viewport y 400, then a resize (a phone's
		// address bar hiding): the desktop's hook dispatches this.
		rect.top = 400;
		setViewport(1100, 740);
		classicyDesktopIconEventHandler(ds, {
			type: "ClassicyDesktopIconBringIntoView",
		});
		expect(locationsOf(ds)).toEqual(laidOut);
		expect(laidOut[3]).toEqual([692, 372]);
	});

	it("never lays icons out in a room smaller than one cell: the desktop's box stands in", () => {
		// A host box that clips the desktop to 20 px of height, not scrolling.
		const host = document.createElement("div");
		host.style.overflow = "hidden";
		Object.defineProperty(host, "clientWidth", { get: () => 800 });
		Object.defineProperty(host, "clientHeight", { get: () => 20 });
		host.getBoundingClientRect = () => new DOMRect(100, 60, 800, 20);
		document.body.append(host);
		desktopAt(100, 60, 800, 500);
		const desktop = document.getElementById("classicyDesktop");
		if (desktop) host.append(desktop);
		const ds = store([]);
		addIcons(ds, 5);
		expect(locationsOf(ds)).toEqual([
			[692, 48],
			[692, 156],
			[692, 264],
			[692, 372],
			[584, 48],
		]);
		host.remove();
	});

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
