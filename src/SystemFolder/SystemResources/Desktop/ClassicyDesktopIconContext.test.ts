// jsdom's getComputedStyle reports inline custom properties set with
// `style.setProperty`, so the metric tests mount a real #classicyDesktop
// carrying the desktop-icon variables; no getComputedStyle stub is needed.

import { PLATINUM_APPEARANCE_PACKAGE_ID } from "@classicy/appearance-platinum";
import { produce } from "immer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	registerTestMirrorPackage,
	TEST_MIRROR_PACKAGE_ID,
} from "@/__tests__/testMirrorPackage";
import {
	registerTestRenamePackage,
	TEST_RENAME_PACKAGE_ID,
} from "@/__tests__/testRenamePackage";
import {
	type ClassicyAppearancePackage,
	getClassicyAppearancePackage,
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import {
	type ClassicyTheme,
	getTheme,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	type ClassicyStore,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	sanitizeStateForPersistence,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { publishClassicyDesktopSize } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";
import {
	type ClassicyDesktopIconMetrics,
	classicyDesktopFreeIconLocation,
	classicyDesktopIconEventHandler,
	classicyDesktopIconGridPosition,
	classicyDesktopIconMetrics,
	classicyDesktopLineUpLocations,
	getIconSize,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconContext";
import type { ClassicyStoreSystemDesktopManagerIcon } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";
import {
	iconGridLattice,
	readClassicyDesktopIconMetrics,
} from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserUtils";
import windows98 from "../../../../packages/appearance/windows98/src/windows98.json";

const platinum = getClassicyAppearancePackage(
	PLATINUM_APPEARANCE_PACKAGE_ID,
) as ClassicyAppearancePackage;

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

const originalViewport: [number, number] = [
	window.innerWidth,
	window.innerHeight,
];

// iconSize 64 → padding 16, cell 64 * 2 = 128; the grid step is cell +
// padding = 144.
const metrics64: ClassicyDesktopIconMetrics = {
	size: 64,
	padding: 16,
	cell: 128,
};

describe("classicyDesktopIconGridPosition", () => {
	beforeEach(() => setViewport(1024, 768));
	afterEach(() => setViewport(...originalViewport));

	it("top-right reproduces today's formula", () =>
		expect(classicyDesktopIconGridPosition(metrics64, 1, 0)).toEqual([
			880, 64,
		]));
	// The default origin is the default layout's, so the two cannot drift.
	it("defaults the origin to the default layout's", () =>
		expect(classicyDesktopIconGridPosition(metrics64, 2, 3)).toEqual(
			classicyDesktopIconGridPosition(
				metrics64,
				2,
				3,
				CLASSICY_DEFAULT_APPEARANCE_LAYOUT.desktop.iconGridOrigin,
			),
		));
	it("top-left fills from the left edge", () =>
		expect(
			classicyDesktopIconGridPosition(metrics64, 1, 0, "top-left"),
		).toEqual([16, 64]));
	it("bottom-right fills from the bottom", () =>
		expect(
			classicyDesktopIconGridPosition(metrics64, 1, 0, "bottom-right"),
		).toEqual([880, 560]));
	it("bottom-left", () =>
		expect(
			classicyDesktopIconGridPosition(metrics64, 1, 0, "bottom-left"),
		).toEqual([16, 560]));

	// A desktop embedded in its page is its own box, smaller than the
	// viewport: its icons count from its edges, so they land inside it (it
	// clips what is placed past them).
	describe("on a desktop embedded in its page", () => {
		beforeEach(() => {
			const desktop = document.createElement("div");
			desktop.id = "classicyDesktop";
			desktop.className = "classicyDesktop";
			Object.defineProperty(desktop, "clientWidth", {
				configurable: true,
				get: () => 800,
			});
			Object.defineProperty(desktop, "clientHeight", { get: () => 500 });
			document.body.append(desktop);
			// As its ClassicyDesktop does when it mounts: the reducer reads the
			// size the desktop published, never the DOM.
			publishClassicyDesktopSize(desktop);
		});
		afterEach(() => {
			publishClassicyDesktopSize(null);
			document.getElementById("classicyDesktop")?.remove();
		});

		it("steps in from the desktop's right edge, not the viewport's", () =>
			expect(classicyDesktopIconGridPosition(metrics64, 1, 0)).toEqual([
				800 - 144,
				64,
			]));
		it("fills from the desktop's bottom edge", () =>
			expect(
				classicyDesktopIconGridPosition(metrics64, 1, 0, "bottom-right"),
			).toEqual([800 - 144, 500 - 144 - 64]));
		it("lays a Clean Up out in the columns and rows the desktop holds", () => {
			const ds = {
				System: {
					Manager: {
						Appearance: { activeTheme: getTheme("default") },
						Desktop: {
							icons: ["A", "B", "C", "D", "E", "F"].map((n) => ({
								appId: `${n}.app`,
								appName: n,
								icon: "",
								kind: "app_shortcut",
							})),
							selectedIcons: [],
						},
					},
				},
			} as unknown as ClassicyStore;
			classicyDesktopIconEventHandler(ds, {
				type: "ClassicyDesktopIconCleanup",
			});
			const locations = ds.System.Manager.Desktop.icons.map(
				(i) => i.location as [number, number],
			);
			// Step 108 (48 * 2 + 12): 500 / 108 gives four rows a column.
			for (const [x, y] of locations) {
				expect(x).toBeLessThanOrEqual(800 - 108);
				expect(x).toBeGreaterThanOrEqual(0);
				expect(y).toBeLessThan(500);
			}
			expect(locations.slice(0, 5)).toEqual([
				[692, 48],
				[692, 156],
				[692, 264],
				[692, 372],
				[584, 48],
			]);
		});
		it("counts its columns from the desktop's width too, so a full desktop starts over in its first column", () => {
			// 324 wide: three steps of 108, of which Clean Up fills two columns
			// of four rows; the ninth icon starts over at the first place.
			const desktop = document.getElementById("classicyDesktop") as HTMLElement;
			Object.defineProperty(desktop, "clientWidth", {
				configurable: true,
				get: () => 324,
			});
			publishClassicyDesktopSize(desktop);
			const ds = {
				System: {
					Manager: {
						Appearance: { activeTheme: getTheme("default") },
						Desktop: {
							icons: Array.from({ length: 9 }, (_, i) => ({
								appId: `${i}.app`,
								appName: `${i}`,
								icon: "",
								kind: "app_shortcut",
							})),
							selectedIcons: [],
						},
					},
				},
			} as unknown as ClassicyStore;
			classicyDesktopIconEventHandler(ds, {
				type: "ClassicyDesktopIconCleanup",
			});
			const locations = ds.System.Manager.Desktop.icons.map(
				(i) => i.location as [number, number],
			);
			expect(locations[4]).toEqual([108, 48]);
			expect(locations[8]).toEqual(locations[0]);
			expect(locations[0]).toEqual([216, 48]);
		});
		it("reads the size the desktop published, never the desktop's box, from the reducer", () => {
			const desktop = document.getElementById("classicyDesktop") as HTMLElement;
			const reads = vi.spyOn(desktop, "getBoundingClientRect");
			const ds = {
				System: {
					Manager: {
						Appearance: { activeTheme: getTheme("default") },
						Desktop: {
							icons: [
								{
									appId: "A.app",
									appName: "A",
									icon: "",
									kind: "app_shortcut",
								},
							],
							selectedIcons: [],
						},
					},
				},
			} as unknown as ClassicyStore;
			// The desktop resized since it published: the reducer keeps to
			// what it was told, so it reads no layout inside the store's set().
			Object.defineProperty(desktop, "clientWidth", {
				configurable: true,
				get: () => 4000,
			});
			classicyDesktopIconEventHandler(ds, {
				type: "ClassicyDesktopIconCleanup",
			});
			expect(ds.System.Manager.Desktop.icons[0].location).toEqual([692, 48]);
			expect(reads).not.toHaveBeenCalled();
		});
	});

	// F 7.1 review: a viewport shorter than 8 × padding + one cell (272 px
	// here) still gets one row, and that row stays below the menu bar's band
	// (y ≥ 4 × padding) instead of landing at y = -8.
	it.each([
		"bottom-right",
		"bottom-left",
	] as const)("keeps a %s row on screen in a short viewport", (origin) => {
		setViewport(1024, 200);
		expect(classicyDesktopIconGridPosition(metrics64, 1, 0, origin)[1]).toBe(
			64,
		);
	});
});

// Story 0216-1im F3: a package may declare its rows' geometry with the
// optional knobs `desktopIconGrid.rowGap` (the room under each icon's box
// before the next row's, so rows step by the icon size plus it) and
// `desktopIconGrid.top` (the first row's top); unset, rows step by
// `cell + padding` from `4 × padding`, as before. Columns are unchanged.
describe("the optional desktopIconGrid knobs", () => {
	beforeEach(() => setViewport(1024, 768));
	afterEach(() => setViewport(...originalViewport));

	// System 7's grid (`*-desktop-menubar-icons.png`): 32 px icons, label
	// tops 60, 112, 164, 216, so boxes from y 28 on a 52 px pitch.
	const metrics32: ClassicyDesktopIconMetrics = {
		size: 32,
		padding: 8,
		cell: 64,
		rowPitch: 52,
		top: 28,
	};

	it("steps rows by rowPitch from top, columns as before", () => {
		expect(
			[0, 1, 2, 3].map((row) =>
				classicyDesktopIconGridPosition(metrics32, 1, row, "top-right"),
			),
		).toEqual([
			[952, 28],
			[952, 80],
			[952, 132],
			[952, 184],
		]);
		expect(
			classicyDesktopIconGridPosition(metrics32, 2, 0, "top-left"),
		).toEqual([80, 28]);
	});

	it("steps a bottom origin's rows by rowPitch, never above top", () => {
		expect(
			classicyDesktopIconGridPosition(metrics32, 1, 0, "bottom-right"),
		).toEqual([952, 768 - 52 - 32]);
		setViewport(1024, 60);
		expect(
			classicyDesktopIconGridPosition(metrics32, 1, 0, "bottom-left")[1],
		).toBe(28);
	});

	it("reads the knobs from the theme: rowPitch is the icon size plus rowGap", () => {
		const theme = getTheme("default");
		const withGrid = {
			...theme,
			desktop: { ...theme.desktop, iconSize: 32 },
			measurements: {
				...theme.measurements,
				desktopIconGrid: { rowGap: 20, top: 28 },
			},
		} as ClassicyTheme;
		expect(classicyDesktopIconMetrics(withGrid)).toEqual(metrics32);
		// Following the editable icon size.
		expect(
			classicyDesktopIconMetrics({
				...withGrid,
				desktop: { ...withGrid.desktop, iconSize: 64 },
			}),
		).toMatchObject({ rowPitch: 84, top: 28 });
	});

	it("ignores knobs that are not finite numbers of zero or more", () => {
		const theme = getTheme("default");
		for (const desktopIconGrid of [
			{ rowGap: -1, columnGap: -1, top: -1 },
			{
				rowGap: Number.NaN,
				columnGap: Number.NaN,
				top: Number.POSITIVE_INFINITY,
			},
			{},
		]) {
			const metrics = classicyDesktopIconMetrics({
				...theme,
				measurements: { ...theme.measurements, desktopIconGrid },
			} as ClassicyTheme);
			expect(metrics.rowPitch).toBeUndefined();
			expect(metrics.columnPitch).toBeUndefined();
			expect(metrics.top).toBeUndefined();
		}
	});

	// Windows 98's IconSpacing: icon cells 75 px apart both ways (Wine
	// sysparams.c, 1125 twips), declared as `columnGap` and `rowGap` 43 over
	// a 32 px icon. Without `columnGap`, columns keep `cell + padding`.
	it("steps columns by columnPitch, the icon size plus columnGap, when the package declares it", () => {
		const theme = getTheme("default");
		const spaced = classicyDesktopIconMetrics({
			...theme,
			desktop: { ...theme.desktop, iconSize: 32 },
			measurements: {
				...theme.measurements,
				desktopIconGrid: { rowGap: 43, columnGap: 43 },
			},
		} as ClassicyTheme);
		expect(spaced).toMatchObject({ rowPitch: 75, columnPitch: 75 });
		expect(
			[1, 2, 3].map(
				(col) => classicyDesktopIconGridPosition(spaced, col, 0, "top-left")[0],
			),
		).toEqual([8, 83, 158]);
		expect(classicyDesktopIconGridPosition(spaced, 1, 1, "top-left")[1]).toBe(
			32 + 75,
		);
		expect(classicyDesktopIconGridPosition(spaced, 2, 0, "top-right")[0]).toBe(
			1024 - 150,
		);
		// Absent, the columns step by cell + padding (72) as before.
		expect(
			classicyDesktopIconGridPosition(metrics32, 3, 0, "top-left")[0],
		).toBe(8 + 2 * 72);
	});

	it("lays the desktop out on the knobs' rows, as many as fit", () => {
		resetClassicyAppearancePackagesForTests();
		registerClassicyAppearancePackage(platinum);
		useAppManager.setState(
			produce(DefaultAppManagerState, (draft) => {
				const theme = draft.System.Manager.Appearance.activeTheme;
				theme.desktop.iconSize = 32;
				theme.measurements.desktopIconGrid = { rowGap: 20, top: 28 };
				draft.System.Manager.Desktop.icons = Array.from(
					{ length: 16 },
					(_, i) => ({
						appId: `I${String(i).padStart(2, "0")}.app`,
						appName: `I${String(i).padStart(2, "0")}`,
						icon: "i.png",
						kind: "app_shortcut",
					}),
				);
			}),
			true,
		);
		try {
			dispatch({ type: "ClassicyDesktopIconCleanup" });
			const at = useAppManager
				.getState()
				.System.Manager.Desktop.icons.map((icon) => icon.location);
			expect(at.slice(0, 3)).toEqual([
				[952, 28],
				[952, 80],
				[952, 132],
			]);
			// floor(768 / 52) = 14 rows a column, then the next column.
			expect(at[13]).toEqual([952, 28 + 13 * 52]);
			expect(at[14]).toEqual([880, 28]);
		} finally {
			useAppManager.setState(DefaultAppManagerState, true);
		}
	});
});

describe("ClassicyDesktopIconCleanup", () => {
	const icons = [
		{ appId: "A.app", appName: "A", icon: "a.png", kind: "app_shortcut" },
		{ appId: "B.app", appName: "B", icon: "b.png", kind: "app_shortcut" },
	];

	const seedStore = (packageId: string, seeded = icons) =>
		useAppManager.setState(
			produce(DefaultAppManagerState, (draft) => {
				draft.System.Manager.Appearance.packageId = packageId;
				// A theme of the drawn package: a default-package defaults
				// theme under another drawn package gives way to that
				// package's defaults (0144-6sc), dropping the edit below.
				draft.System.Manager.Appearance.activeTheme.package = packageId;
				draft.System.Manager.Appearance.activeTheme.desktop.iconSize = 64;
				draft.System.Manager.Desktop.icons = seeded.map((icon) => ({
					...icon,
				}));
			}),
			true,
		);

	/** `count` app icons, named so the kind-then-name sort keeps their order. */
	const manyIcons = (count: number) =>
		Array.from({ length: count }, (_, i) => ({
			appId: `I${String(i).padStart(2, "0")}.app`,
			appName: `I${String(i).padStart(2, "0")}`,
			icon: "i.png",
			kind: "app_shortcut",
		}));

	/** A CSS-less package whose only change is the icon grid's origin. */
	const registerOriginPackage = (
		id: string,
		iconGridOrigin: "bottom-right" | "bottom-left",
	) =>
		registerClassicyAppearancePackage({
			id,
			name: id,
			css: "",
			defaults: { ...getTheme("default"), id: `${id}-default`, package: id },
			layout: {
				window: { growBoxCorner: "bottom-right" },
				menuBar: { placement: "screen" },
				desktop: { iconGridOrigin },
			},
		});

	const locations = () =>
		useAppManager
			.getState()
			.System.Manager.Desktop.icons.map((icon) => icon.location);

	beforeEach(() => {
		setViewport(1024, 768);
		resetClassicyAppearancePackagesForTests();
		registerClassicyAppearancePackage(platinum);
	});

	afterEach(() => {
		setViewport(...originalViewport);
		resetClassicyAppearancePackagesForTests();
		registerClassicyAppearancePackage(platinum);
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("ClassicyDesktopIconCleanup uses the active package's origin", () => {
		// test-mirror lays icons out from the top left.
		registerTestMirrorPackage();
		seedStore(TEST_MIRROR_PACKAGE_ID);
		dispatch({ type: "ClassicyDesktopIconCleanup" });
		expect(locations()).toEqual([
			[16, 64],
			[16, 208],
		]);
	});

	describe("sort by name", () => {
		// "Tetris" sorts between "Television" and "TV", so the order tells
		// which name the sort used.
		const named = [
			{ appId: "Zed.app", appName: "Zed", icon: "z.png", kind: "app_shortcut" },
			{ appId: "TV.app", appName: "TV", icon: "tv.png", kind: "app_shortcut" },
			{
				appId: "Tetris.app",
				appName: "Tetris",
				icon: "t.png",
				kind: "app_shortcut",
			},
			{
				appId: "Scrapbook.app",
				appName: "Scrapbook",
				icon: "s.png",
				kind: "app_shortcut",
			},
		];
		const order = () =>
			useAppManager
				.getState()
				.System.Manager.Desktop.icons.map((icon) => icon.appId);

		it("ClassicyDesktopIconSort sorts app shortcuts by the package's name under test-rename", () => {
			registerTestRenamePackage();
			seedStore(TEST_RENAME_PACKAGE_ID, named);
			dispatch({ type: "ClassicyDesktopIconSort", sortBy: "name" });
			expect(order()).toEqual([
				"Scrapbook.app",
				"TV.app",
				"Tetris.app",
				"Zed.app",
			]);
			// "Television" after "Scrapbook" and before "Zed"; the record keeps
			// the app's own name.
			const tv = useAppManager
				.getState()
				.System.Manager.Desktop.icons.find((icon) => icon.appId === "TV.app");
			expect(tv?.appName).toBe("TV");
		});

		it("sorts by the app's own name under Platinum", () => {
			registerTestRenamePackage();
			seedStore(PLATINUM_APPEARANCE_PACKAGE_ID, named);
			dispatch({ type: "ClassicyDesktopIconSort", sortBy: "name" });
			expect(order()).toEqual([
				"Scrapbook.app",
				"Tetris.app",
				"TV.app",
				"Zed.app",
			]);
		});

		it("ClassicyDesktopIconSort by kind breaks ties on the package's name", () => {
			registerTestRenamePackage();
			seedStore(TEST_RENAME_PACKAGE_ID, [
				...named,
				{ appId: "Trash", appName: "Trash", icon: "t.png", kind: "trash" },
			]);
			dispatch({ type: "ClassicyDesktopIconSort", sortBy: "kind" });
			expect(order()).toEqual([
				"Scrapbook.app",
				"TV.app",
				"Tetris.app",
				"Zed.app",
				"Trash",
			]);
		});

		it("ClassicyDesktopIconAdd lays the desktop out by the package's name", () => {
			registerTestRenamePackage();
			seedStore(
				TEST_RENAME_PACKAGE_ID,
				named.filter((icon) => icon.appId !== "Tetris.app"),
			);
			dispatch({
				type: "ClassicyDesktopIconAdd",
				app: { id: "Tetris.app", name: "Tetris", icon: "t.png" },
				kind: "app_shortcut",
			});
			expect(order()).toEqual([
				"Scrapbook.app",
				"TV.app",
				"Tetris.app",
				"Zed.app",
			]);
			const tv = useAppManager
				.getState()
				.System.Manager.Desktop.icons.find((icon) => icon.appId === "TV.app");
			expect(tv?.appName).toBe("TV");
		});

		it("keeps a drive sharing an overridden app id under its own name", () => {
			// Extend the fixture locally: test-rename also renames Finder.
			registerTestRenamePackage();
			const pkg = getClassicyAppearancePackage(
				TEST_RENAME_PACKAGE_ID,
			) as ClassicyAppearancePackage;
			registerClassicyAppearancePackage({
				...pkg,
				apps: { ...pkg.apps, "Finder.app": { name: "Aardvark" } },
			});
			seedStore(TEST_RENAME_PACKAGE_ID, [
				{
					appId: "Finder.app",
					appName: "Zip Disk",
					icon: "d.png",
					kind: "drive",
				},
				{
					appId: "Disk2",
					appName: "Macintosh HD",
					icon: "d.png",
					kind: "drive",
				},
			]);
			dispatch({ type: "ClassicyDesktopIconSort", sortBy: "name" });
			expect(order()).toEqual(["Disk2", "Finder.app"]);
		});
	});

	it("keeps today's top-right locations under Platinum", () => {
		seedStore(PLATINUM_APPEARANCE_PACKAGE_ID);
		dispatch({ type: "ClassicyDesktopIconCleanup" });
		expect(locations()).toEqual([
			[880, 64],
			[880, 208],
		]);
	});

	// F-R5: every cleaned-up icon stays on screen, whatever the origin.
	it.each([
		"bottom-right",
		"bottom-left",
	] as const)("keeps every %s row below the menu bar", (origin) => {
		registerOriginPackage(`test-${origin}`, origin);
		seedStore(`test-${origin}`, manyIcons(6));
		dispatch({ type: "ClassicyDesktopIconCleanup" });
		const ys = locations().map((location) => location?.[1] ?? -1);
		expect(ys).toHaveLength(6);
		for (const y of ys) expect(y).toBeGreaterThanOrEqual(64);
		// 768 px tall, 8 × 16 px reserved, 144 px a row: four rows, then the
		// next column.
		expect(ys).toEqual([560, 416, 272, 128, 560, 416]);
	});

	it("counts the desktop's columns with the icon step (7 at 1024 px)", () => {
		// One row per column (144 px ≤ height < 288 px), so every icon starts a
		// column: with 7 columns counted, the 7th icon wraps back to the first.
		setViewport(1024, 200);
		seedStore(PLATINUM_APPEARANCE_PACKAGE_ID, manyIcons(8));
		dispatch({ type: "ClassicyDesktopIconCleanup" });
		const xs = locations().map((location) => location?.[0]);
		expect(xs).toEqual([880, 736, 592, 448, 304, 160, 880, 736]);
	});

	it("keeps Platinum's first top-right positions with many icons", () => {
		seedStore(PLATINUM_APPEARANCE_PACKAGE_ID, manyIcons(6));
		dispatch({ type: "ClassicyDesktopIconCleanup" });
		expect(locations()).toEqual([
			[880, 64],
			[880, 208],
			[880, 352],
			[880, 496],
			[880, 640],
			[736, 64],
		]);
	});
});

const mountDesktop = (vars: Record<string, string>): HTMLElement => {
	const desktop = document.createElement("div");
	desktop.id = "classicyDesktop";
	for (const [name, value] of Object.entries(vars)) {
		desktop.style.setProperty(name, value);
	}
	document.body.append(desktop);
	return desktop;
};

// A desktop whose inline variables disagree with the default theme (48 / 12
// / 96), so a test can tell a DOM read from a theme computation.
const mountDisagreeingDesktop = () =>
	mountDesktop({
		"--desktop-icon-size": "64px",
		"--desktop-icon-padding": "16px",
		"--desktop-icon-cell": "80px",
	});

afterEach(() => {
	document.getElementById("classicyDesktop")?.remove();
	vi.restoreAllMocks();
});

describe("getIconSize (reducer-side, pure)", () => {
	it("derives from the theme in state and never reads the desktop", () => {
		mountDisagreeingDesktop();
		const styleRead = vi.spyOn(window, "getComputedStyle");
		expect(getIconSize(getTheme("default"))).toEqual([48, 12]);
		expect(styleRead).not.toHaveBeenCalled();
	});

	it("getIconSize falls back to the theme without a desktop", () =>
		expect(getIconSize(getTheme("default"))).toEqual([48, 12]));

	it("follows a theme with a different desktop.iconSize", () =>
		expect(
			getIconSize(getTheme("default", { desktop: { iconSize: 32 } })),
		).toEqual([32, 8]));

	it("classicyDesktopIconMetrics matches what getThemeVars emits", () =>
		expect(classicyDesktopIconMetrics(getTheme("default"))).toEqual({
			size: 48,
			padding: 12,
			cell: 96,
		}));
});

describe("readClassicyDesktopIconMetrics (render-side)", () => {
	it("readClassicyDesktopIconMetrics prefers the desktop's --desktop-icon-size over the theme number", () => {
		mountDesktop({
			"--desktop-icon-size": "64px",
			"--desktop-icon-padding": "16px",
		});
		const { size, padding } = readClassicyDesktopIconMetrics(
			getTheme("default"),
		);
		expect([size, padding]).toEqual([64, 16]);
	});

	it("falls back to the theme in hand, not the default theme, without a desktop", () =>
		expect(
			readClassicyDesktopIconMetrics(
				getTheme("default", { desktop: { iconSize: 32 } }),
			),
		).toEqual({ size: 32, padding: 8, cell: 64 }));
});

describe("iconGridLattice (render-side)", () => {
	it("iconGridLattice pitch reads --desktop-icon-cell", () => {
		mountDisagreeingDesktop();
		expect(iconGridLattice(getTheme("default"))).toEqual({
			origin: [16, 16],
			pitch: [80, 80],
		});
	});

	it("iconGridLattice with an override ignores the CSS cell", () => {
		mountDisagreeingDesktop();
		expect(iconGridLattice(getTheme("default"), 32).pitch).toEqual([64, 64]);
	});
});

describe("desktop Clean Up (reducer path)", () => {
	// The theme variables read from the DOM (`getPropertyValue("--…")`): the
	// reducer path reads none, its sizes coming from the theme in hand. (The
	// room it lays icons out in is the desktop's box and the page's overflow,
	// `classicyWindowRoom`, read from the DOM by design.)
	const themeVarReads = () => {
		const spy = vi.spyOn(CSSStyleDeclaration.prototype, "getPropertyValue");
		return () =>
			spy.mock.calls
				.map(([name]) => name)
				.filter((name) => name.startsWith("--"));
	};

	const icons = (): ClassicyStoreSystemDesktopManagerIcon[] => [
		{ appId: "A.app", appName: "A", icon: "a.png", kind: "app_shortcut" },
		{ appId: "B.app", appName: "B", icon: "b.png", kind: "app_shortcut" },
		{ appId: "C.app", appName: "C", icon: "c.png", kind: "app_shortcut" },
	];

	const cleanUp = (theme: ClassicyTheme) => {
		const ds = {
			System: {
				Manager: {
					Appearance: { activeTheme: theme },
					Desktop: { icons: icons(), selectedIcons: [] },
				},
			},
		} as unknown as ClassicyStore;
		classicyDesktopIconEventHandler(ds, { type: "ClassicyDesktopIconCleanup" });
		return ds.System.Manager.Desktop.icons.map((i) => i.location);
	};

	it("lays out the default theme exactly as before, without touching the DOM", () => {
		// jsdom's window is 1024 × 768.
		expect([window.innerWidth, window.innerHeight]).toEqual([1024, 768]);
		mountDisagreeingDesktop();
		const varRead = themeVarReads();
		// Column 1 from the right: 1024 - (48 * 2 + 12) = 916; rows step by
		// 108 from a top margin of 12 * 4 = 48.
		expect(cleanUp(getTheme("default"))).toEqual([
			[916, 48],
			[916, 156],
			[916, 264],
		]);
		expect(varRead()).toEqual([]);
	});

	it("lays out a theme with a different desktop.iconSize from that theme", () => {
		mountDisagreeingDesktop();
		const varRead = themeVarReads();
		// iconSize 32, padding 8: 1024 - (32 * 2 + 8) = 952; rows step by 72
		// from a top margin of 8 * 4 = 32.
		expect(cleanUp(getTheme("default", { desktop: { iconSize: 32 } }))).toEqual(
			[
				[952, 32],
				[952, 104],
				[952, 176],
			],
		);
		expect(varRead()).toEqual([]);
	});

	it("the spy does see a render-side read (sanity check for the tests above)", () => {
		mountDisagreeingDesktop();
		const varRead = themeVarReads();
		readClassicyDesktopIconMetrics(getTheme("default"));
		expect(varRead()).toContain("--desktop-icon-size");
	});
});

// The desktop's modified selection and focus icon (the audit's 5.10 / A.6,
// 5.17 / B.2, 5.18's desktop part; WIG Ch.5 "Selection Adjustment",
// pp.38-39, "Keyboard Selection", p.43; App. A Tables A.2 and A.3), under
// a package declaring Windows 98's layout and under Platinum's.
describe("the desktop's anchor, focus icon and modified selection", () => {
	const WINDOWS = "windows-selection";
	// A 3 × 3 grid, 100 px apart; iconSize 32 makes a 64 px cell.
	const grid = (): ClassicyStoreSystemDesktopManagerIcon[] =>
		["A", "B", "C", "D", "E", "F", "G", "H", "I"].map((id, i) => ({
			appId: id,
			appName: id,
			icon: `${id}.png`,
			kind: "app_shortcut",
			location: [100 + (i % 3) * 100, 100 + Math.floor(i / 3) * 100] as [
				number,
				number,
			],
		}));
	const seedStore = (packageId: string, selected: string[] = []) =>
		useAppManager.setState(
			produce(DefaultAppManagerState, (draft) => {
				draft.System.Manager.Appearance.packageId = packageId;
				draft.System.Manager.Appearance.activeTheme.package = packageId;
				draft.System.Manager.Appearance.activeTheme.desktop.iconSize = 32;
				draft.System.Manager.Desktop.icons = grid();
				draft.System.Manager.Desktop.selectedIcons = selected;
			}),
			true,
		);
	const desktop = () => useAppManager.getState().System.Manager.Desktop;

	beforeEach(() => {
		resetClassicyAppearancePackagesForTests();
		registerClassicyAppearancePackage(platinum);
		registerClassicyAppearancePackage({
			id: WINDOWS,
			name: WINDOWS,
			css: "",
			defaults: {
				...getTheme("default"),
				id: `${WINDOWS}-default`,
				package: WINDOWS,
			},
			layout: windows98.layout as never,
		});
	});

	afterEach(() => {
		resetClassicyAppearancePackagesForTests();
		registerClassicyAppearancePackage(platinum);
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("records no anchor or focus icon for a plain selection without the keys", () => {
		seedStore(PLATINUM_APPEARANCE_PACKAGE_ID);
		dispatch({ type: "ClassicyDesktopIconFocus", iconId: "E" });
		expect(desktop().selectedIcons).toEqual(["E"]);
		expect("selectionAnchor" in desktop()).toBe(false);
		expect("focusIcon" in desktop()).toBe(false);
	});

	it("makes a plain selection the anchor and the focus icon under the Windows layout", () => {
		seedStore(WINDOWS);
		dispatch({ type: "ClassicyDesktopIconFocus", iconId: "E" });
		expect(desktop().selectedIcons).toEqual(["E"]);
		expect(desktop().selectionAnchor).toBe("E");
		expect(desktop().focusIcon).toBe("E");
	});

	it("toggles an icon in and out, moving the anchor and the focus icon", () => {
		seedStore(WINDOWS);
		dispatch({ type: "ClassicyDesktopIconFocus", iconId: "A" });
		dispatch({
			type: "ClassicyDesktopIconSelect",
			iconId: "I",
			mode: "toggle",
		});
		expect(desktop().selectedIcons).toEqual(["A", "I"]);
		expect(desktop().selectionAnchor).toBe("I");
		expect(desktop().focusIcon).toBe("I");
		dispatch({
			type: "ClassicyDesktopIconSelect",
			iconId: "A",
			mode: "toggle",
		});
		expect(desktop().selectedIcons).toEqual(["I"]);
		expect(desktop().selectionAnchor).toBe("A");
		// The desktop's click focuses Finder, as a plain click does.
		expect(
			useAppManager.getState().System.Manager.Applications.apps["Finder.app"]
				.focused,
		).toBe(true);
	});

	it("selects the anchor's rectangle with range, replacing the rest, the anchor staying", () => {
		seedStore(WINDOWS);
		dispatch({ type: "ClassicyDesktopIconFocus", iconId: "A" });
		dispatch({
			type: "ClassicyDesktopIconSelect",
			iconId: "I",
			mode: "toggle",
		});
		dispatch({ type: "ClassicyDesktopIconSelect", iconId: "E", mode: "range" });
		// The anchor is I, the last toggled: I's and E's boxes.
		expect(desktop().selectedIcons).toEqual(["E", "F", "H", "I"]);
		expect(desktop().selectionAnchor).toBe("I");
		expect(desktop().focusIcon).toBe("E");
	});

	it("sets the anchor's rectangle to the anchor's state with addRange, keeping the rest", () => {
		seedStore(WINDOWS);
		dispatch({ type: "ClassicyDesktopIconFocus", iconId: "C" });
		dispatch({
			type: "ClassicyDesktopIconSelect",
			iconId: "A",
			mode: "toggle",
		});
		// A is selected, the anchor: A..E joins C.
		dispatch({
			type: "ClassicyDesktopIconSelect",
			iconId: "E",
			mode: "addRange",
		});
		expect(desktop().selectedIcons).toEqual(["C", "A", "B", "D", "E"]);
		// A toggled out, still the anchor: A..E leaves, C stays.
		dispatch({
			type: "ClassicyDesktopIconSelect",
			iconId: "A",
			mode: "toggle",
		});
		dispatch({
			type: "ClassicyDesktopIconSelect",
			iconId: "E",
			mode: "addRange",
		});
		expect(desktop().selectedIcons).toEqual(["C"]);
		expect(desktop().selectionAnchor).toBe("A");
	});

	it("leaves hidden icons out of a rectangle, and makes the icon the anchor when there is none", () => {
		seedStore(WINDOWS);
		useAppManager.setState(
			produce(useAppManager.getState(), (draft) => {
				draft.System.Manager.Desktop.icons[1].hidden = true;
			}),
		);
		dispatch({ type: "ClassicyDesktopIconSelect", iconId: "E", mode: "range" });
		expect(desktop().selectedIcons).toEqual(["E"]);
		expect(desktop().selectionAnchor).toBe("E");
		dispatch({ type: "ClassicyDesktopIconSelect", iconId: "A", mode: "range" });
		// B is hidden.
		expect(desktop().selectedIcons).toEqual(["A", "D", "E"]);
	});

	it("ignores a select with no icon or an unknown mode", () => {
		seedStore(WINDOWS, ["A"]);
		dispatch({ type: "ClassicyDesktopIconSelect", mode: "toggle" });
		dispatch({ type: "ClassicyDesktopIconSelect", iconId: "E", mode: "all" });
		expect(desktop().selectedIcons).toEqual(["A"]);
		expect(desktop().focusIcon).toBeUndefined();
	});

	it("moves the focus icon alone", () => {
		seedStore(PLATINUM_APPEARANCE_PACKAGE_ID, ["A", "B"]);
		dispatch({ type: "ClassicyDesktopIconMoveFocus", iconId: "H" });
		expect(desktop().focusIcon).toBe("H");
		expect(desktop().selectedIcons).toEqual(["A", "B"]);
		dispatch({ type: "ClassicyDesktopIconMoveFocus" });
		expect(desktop().focusIcon).toBe("H");
	});

	it("never persists the anchor or the focus icon", () => {
		seedStore(WINDOWS);
		dispatch({ type: "ClassicyDesktopIconFocus", iconId: "E" });
		const saved = sanitizeStateForPersistence(useAppManager.getState()).System
			.Manager.Desktop;
		expect(saved.selectedIcons).toEqual(["E"]);
		expect("selectionAnchor" in saved).toBe(false);
		expect("focusIcon" in saved).toBe(false);
	});
});

// Explorer's desktop commands (the remaining chapters' audit's 5.40 and A.4;
// Windows 98 SE's desktop menu): New puts an item made from the menu bar at
// the first free cell, and Line Up Icons moves each icon to its nearest free
// cell, the others staying where they are.
describe("the desktop's free cell and Line Up Icons", () => {
	beforeEach(() => setViewport(1024, 768));
	afterEach(() => {
		setViewport(...originalViewport);
		useAppManager.setState(DefaultAppManagerState, true);
	});

	const theme = produce(getTheme("default"), (draft) => {
		draft.desktop.iconSize = 64;
	});
	const metrics = classicyDesktopIconMetrics(theme);
	const cell = (col: number, row: number) =>
		classicyDesktopIconGridPosition(metrics, col, row);

	it("finds the first cell, down the first column, no drawn icon covers", () => {
		expect(classicyDesktopFreeIconLocation(theme, [])).toEqual(cell(1, 0));
		expect(
			classicyDesktopFreeIconLocation(theme, [
				{ location: cell(1, 0) },
				{ location: [cell(1, 1)[0] + 5, cell(1, 1)[1] - 5] },
				{ location: cell(1, 2), hidden: true },
			]),
		).toEqual(cell(1, 2));
	});

	it("lines each drawn icon up on its nearest free cell, in the desktop's order", () => {
		const lined = classicyDesktopLineUpLocations(theme, [
			{ appId: "A", location: [cell(1, 0)[0] - 20, cell(1, 0)[1] + 10] },
			{ appId: "B", location: [cell(1, 0)[0] + 3, cell(1, 0)[1] + 3] },
			{ appId: "C", location: cell(2, 1), hidden: true },
			{ appId: "D" },
		]);
		expect(lined.get("A")).toEqual(cell(1, 0));
		expect(lined.get("B")).not.toEqual(cell(1, 0));
		expect(lined.has("C")).toBe(false);
		expect(lined.has("D")).toBe(false);
	});

	it("ClassicyDesktopIconLineUp moves the icons and keeps the selection", () => {
		useAppManager.setState(
			produce(DefaultAppManagerState, (draft) => {
				draft.System.Manager.Appearance.activeTheme.desktop.iconSize = 64;
				draft.System.Manager.Desktop.icons = [
					{
						appId: "A.app",
						appName: "A",
						icon: "a.png",
						kind: "app_shortcut",
						location: [cell(1, 1)[0] + 9, cell(1, 1)[1] - 7],
					},
				];
				draft.System.Manager.Desktop.selectedIcons = ["A.app"];
			}),
			true,
		);
		dispatch({ type: "ClassicyDesktopIconLineUp" });
		const desktop = useAppManager.getState().System.Manager.Desktop;
		expect(desktop.icons[0].location).toEqual(
			classicyDesktopIconGridPosition(
				classicyDesktopIconMetrics(
					useAppManager.getState().System.Manager.Appearance.activeTheme,
				),
				1,
				1,
			),
		);
		expect(desktop.selectedIcons).toEqual(["A.app"]);
	});
});
