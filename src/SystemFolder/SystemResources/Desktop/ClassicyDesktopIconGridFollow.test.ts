import "@classicy/appearance-platinum";
import "@classicy/appearance-system7";
import "@classicy/appearance-windows98";
import { beforeEach, describe, expect, it } from "vitest";
import { getAllThemes } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	type ClassicyStore,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	adoptPersistedClassicyState,
	dispatch,
	sanitizeStateForPersistence,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	classicyDesktopIconGridPosition,
	classicyDesktopIconMetrics,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconContext";
import { classicyDrawnDesktopIconGrid } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconGridFollow.internal";
import type { ClassicyStoreSystemDesktopManagerIcon } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";
import { setClassicyTaskbarBand } from "@/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarBand.internal";

const desktop = () => useAppManager.getState().System.Manager.Desktop;
const appearance = () => useAppManager.getState().System.Manager.Appearance;
const icon = (id: string) =>
	desktop().icons.find(
		(i) => i.appId === id,
	) as ClassicyStoreSystemDesktopManagerIcon;
const switchTo = (packageId: string) =>
	dispatch({ type: "ClassicyDesktopChangeAppearancePackage", packageId });

// Where the drawn package's Clean Up puts cell (col, row).
const cell = (col: number, row: number): [number, number] =>
	classicyDesktopIconGridPosition(
		classicyDesktopIconMetrics(
			appearance().activeTheme,
			appearance().packageId,
		),
		col,
		row,
		classicyDrawnDesktopIconGrid(appearance())?.origin,
	);

const IDS = ["A.app", "B.app", "C.app", "D.app", "E.app"];

beforeEach(() => {
	useAppManager.setState(DefaultAppManagerState, true);
	switchTo("windows98");
	for (const id of IDS)
		dispatch({
			type: "ClassicyDesktopIconAdd",
			app: { id, name: id.replace(".app", ""), icon: "x.png" },
			kind: "app_shortcut",
		});
	dispatch({
		type: "ClassicyDesktopIconAdd",
		app: { id: "Hidden.app", name: "Hidden", icon: "x.png" },
		kind: "app_shortcut",
		hidden: true,
		location: [3, 4],
	});
});

describe("desktop icons follow the package's icon grid", () => {
	it("lays Windows 98's icons out from the top left, then mirrors them onto each Mac OS grid", () => {
		expect(icon("A.app").location).toEqual(cell(1, 0));
		expect(cell(1, 0)[0]).toBe(8);
		const order = IDS.map((id) => icon(id).location);
		// Each icon's column and row of Windows 98's grid.
		const cells = order.map((at) => {
			for (let col = 1; col < 20; col++)
				for (let row = 0; row < 20; row++) {
					const c = cell(col, row);
					if (c[0] === at?.[0] && c[1] === at?.[1]) return [col, row];
				}
			throw new Error(`${at} is on no cell`);
		});
		expect(new Set(cells.map(String)).size).toBe(IDS.length);
		for (const packageId of ["system7", "platinum", "windows98"]) {
			switchTo(packageId);
			// Each icon on the same column and row of the package's own grid:
			// the first column at the right edge for Mac OS, the left for
			// Windows, each spaced by its own pitch.
			IDS.forEach((id, i) => {
				expect(icon(id).location, `${packageId} ${id}`).toEqual(
					cell(cells[i][0], cells[i][1]),
				);
			});
			const lay = IDS.map((id) => icon(id).location);
			// Clean Up under the package changes nothing: the icons are
			// already on its grid, in its order.
			dispatch({ type: "ClassicyDesktopIconCleanup" });
			expect(IDS.map((id) => icon(id).location)).toEqual(lay);
		}
		expect(IDS.map((id) => icon(id).location)).toEqual(order);
	});

	it("puts each package's first column at its own origin corner and pitch", () => {
		switchTo("platinum");
		const width = window.innerWidth;
		// Mac OS 8.5's grid: columns 80 apart, rows 64 apart from 27.
		expect(icon("A.app").location).toEqual([width - 80, 27]);
		expect(icon("B.app").location).toEqual([width - 80, 91]);
		switchTo("system7");
		expect(icon("A.app").location).toEqual([width - 72, 28]);
		expect(icon("B.app").location).toEqual([width - 72, 80]);
	});

	it("brings an off-grid icon back from Windows 98 through System 7 and Platinum", () => {
		const [x, y] = cell(2, 1);
		dispatch({
			type: "ClassicyDesktopIconMove",
			app: { id: "C.app" },
			location: [x + 20, y + 10],
		});
		switchTo("system7");
		switchTo("platinum");
		// Mirrored: 20 px right of Windows 98's second column is 20 × 80/75
		// px left of Platinum's second column from the right, and 10 px
		// down 10 × 64/75 px down (Platinum's 80 and 64 px pitches).
		const [px, py] = cell(2, 1);
		const [cx, cy] = icon("C.app").location as [number, number];
		expect(cx).toBeCloseTo(px - (20 * 80) / 75, 2);
		expect(cy).toBeCloseTo(py + (10 * 64) / 75, 2);
		switchTo("windows98");
		const [bx, by] = icon("C.app").location as [number, number];
		expect(Math.abs(bx - (x + 20))).toBeLessThan(0.01);
		expect(Math.abs(by - (y + 10))).toBeLessThan(0.01);
	});

	it("leaves hidden icons and every other field alone", () => {
		const before = desktop().icons.map(({ location, ...rest }) => rest);
		switchTo("platinum");
		expect(icon("Hidden.app").location).toEqual([3, 4]);
		expect(desktop().icons.map(({ location, ...rest }) => rest)).toEqual(
			before,
		);
	});

	it("moves nothing on a switch between themes of one package with the same grid", () => {
		switchTo("platinum");
		const lay = desktop().icons.map((i) => i.location);
		const other = getAllThemes().find(
			(t) => t.package === "platinum" && t.id !== appearance().activeTheme.id,
		);
		expect(other).toBeDefined();
		dispatch({ type: "ClassicyDesktopChangeTheme", activeTheme: other?.id });
		expect(appearance().activeTheme.id).toBe(other?.id);
		expect(desktop().icons.map((i) => i.location)).toEqual(lay);
	});

	it("carries icons to the new cell when a theme edit changes the grid's metrics", () => {
		switchTo("platinum");
		expect(icon("B.app").location).toEqual(cell(1, 1));
		dispatch({
			type: "ClassicyDesktopChangeAppearanceOption",
			path: "desktop.iconSize",
			value: 32,
		});
		expect(appearance().activeTheme.desktop.iconSize).toBe(32);
		expect(icon("B.app").location).toEqual(cell(1, 1));
		expect(desktop().iconGrid).toEqual(
			classicyDrawnDesktopIconGrid(appearance()),
		);
	});

	it("records the grid in the saved state", () => {
		switchTo("system7");
		const saved = sanitizeStateForPersistence(useAppManager.getState());
		expect(saved.System.Manager.Desktop.iconGrid).toEqual(
			classicyDrawnDesktopIconGrid(appearance()),
		);
	});

	it("maps a saved desktop laid out under another package's grid when it loads", () => {
		const windowsLayout = IDS.map((id) => icon(id).location);
		const windowsGrid = desktop().iconGrid;
		switchTo("platinum");
		const platinumLayout = IDS.map((id) => icon(id).location);
		// A save laid out under Windows 98, read under Platinum.
		const saved = structuredClone(
			sanitizeStateForPersistence(useAppManager.getState()),
		) as ClassicyStore;
		saved.System.Manager.Desktop.iconGrid = windowsGrid;
		saved.System.Manager.Desktop.icons.forEach((i, n) => {
			const at = windowsLayout[IDS.indexOf(i.appId)];
			if (at) saved.System.Manager.Desktop.icons[n].location = at;
		});
		expect(adoptPersistedClassicyState(saved)).toBe(true);
		expect(IDS.map((id) => icon(id).location)).toEqual(platinumLayout);
	});

	it("moves nothing for a save with no record, and the next save starts one", () => {
		switchTo("platinum");
		const saved = structuredClone(
			sanitizeStateForPersistence(useAppManager.getState()),
		) as ClassicyStore;
		delete saved.System.Manager.Desktop.iconGrid;
		const moved = saved.System.Manager.Desktop.icons.find(
			(i) => i.appId === "A.app",
		);
		if (moved) moved.location = [5, 6];
		expect(adoptPersistedClassicyState(saved)).toBe(true);
		expect(icon("A.app").location).toEqual([5, 6]);
		expect(icon("B.app").location).toEqual(cell(1, 1));
		expect(desktop().iconGrid).toBeUndefined();
		expect(
			sanitizeStateForPersistence(useAppManager.getState()).System.Manager
				.Desktop.iconGrid,
		).toEqual(classicyDrawnDesktopIconGrid(appearance()));
		// A switch with no record carries the icons from the grid drawn before.
		switchTo("windows98");
		expect(icon("B.app").location).toEqual(cell(1, 1));
	});

	it("writes nothing for an appearance action that leaves the grid as it is", () => {
		useAppManager.setState(DefaultAppManagerState, true);
		const before = useAppManager.getState();
		dispatch({
			type: "ClassicyDesktopChangeAppearancePackage",
			packageId: "beos",
		});
		expect(useAppManager.getState().System.Manager.Desktop).toBe(
			before.System.Manager.Desktop,
		);
	});

	it("keeps a docked taskbar's band across a round trip through Mac OS", () => {
		// Windows 98's taskbar docked to the left edge, 30 px wide.
		const owner = {};
		setClassicyTaskbarBand(30, owner, "left");
		dispatch({ type: "ClassicyDesktopIconCleanup" });
		const lay = IDS.map((id) => icon(id).location);
		expect(lay[0]).toEqual([38, 32]);
		switchTo("platinum");
		// The taskbar unmounts with its package.
		setClassicyTaskbarBand(0, owner, "left");
		expect(icon("A.app").location).toEqual([window.innerWidth - 80, 27]);
		switchTo("windows98");
		expect(IDS.map((id) => icon(id).location)).toEqual(lay);
	});
});
