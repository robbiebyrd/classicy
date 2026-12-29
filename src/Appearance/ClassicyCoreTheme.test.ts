// The core theme floor (H-R13, plan 0014-ahm "A core floor that is not
// Platinum"): the core five and every structural knob, owned by the core and
// equal to Platinum's values, so a theme of any package emits what base
// stylesheets and components read, and Platinum renders as it did.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { readClassicyReferenceDocs } from "@/__tests__/classicyDocsText";
import "@classicy/appearance-platinum";
import { platinumJson } from "@classicy/appearance-platinum";
import {
	getClassicyAppearancePackage,
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackageRegistry";
import {
	CLASSICY_CORE_DEFAULT_THEME,
	CLASSICY_CORE_MEASUREMENT_DEFAULTS,
} from "@/Appearance/ClassicyCoreTheme";
import {
	type ClassicyTheme,
	getAllThemes,
	getTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	CLASSICY_DEFAULT_THEME_METRICS,
	classicyMeasurementVarName,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetrics";

const CORE_FIVE = ["window", "control", "button", "groupBox", "layout"];

// The knobs off the floor (AGENT-REFERENCE §8, "Package knob families",
// the table's "Structural: no" rows): only the
// optional ones, read with a fallback: the file browser's list view's (HIGOS8
// Figure 2-24), since a floor value would size every package's list, and the
// zoom rectangles' opt-in, a package's own (ClassicyZoomRects.ts reads it
// with a fallback of 0, so a package that draws no rectangles has no zoom;
// story 0230-n6c). Every knob Platinum's own partials read without a
// fallback is on the floor too, since story 0225-ci7: `ChangeTheme` may draw
// any package's theme under Platinum, the selection and zoom rectangles'
// pens and checkers included. Since story 0235-xgi a theme drawn under
// another package is also completed from that package's own defaults
// (ClassicyPackageKnobReads.test.ts); the floor keeps them all the same.
// Finder round 4 added Platinum's Mac OS 8.5 list columns and name cell
// (`fileBrowserList`) and Apple Menu Options' fields (`appleMenuOptions`),
// optional knobs read with a fallback, so other packages keep their own.
// Theme format 4 added Mac OS 8.5's desktop grid (`desktopIconGrid`, read
// with the grid's formula as fallback), the list view's small and large
// steps, and the desktop names' box (`iconLabel`, Platinum's partial only).
// The small scroll bars' three (`scrollbar.small*`) are Platinum's partial
// only too.
const LOOK_ONLY = [
	"scrollbar.smallSize",
	"scrollbar.smallThumbGripWidth",
	"scrollbar.smallThumbGripHeight",
	"controlPanel.dateTimeWidth",
	"controlPanel.dateTimeClockIndent",
	"controlPanel.controlStripWidth",
	"findFile.width",
	"findFile.locationWidth",
	"easyOpen.width",
	"easyOpen.height",
	"easyOpen.translationTop",
	"easyOpen.groupLeft",
	"easyOpen.groupTop",
	"easyOpen.groupWidth",
	"easyOpen.groupHeight",
	"easyOpen.checkboxLeft",
	"easyOpen.checkboxTop",
	"easyOpen.checkboxPitch",
	"easyOpen.rightLeft",
	"easyOpen.buttonTop",
	"easyOpen.buttonWidth",
	"easyOpen.versionTop",
	"uiText.smallFontNumerator",
	"uiText.smallFontDenominator",
	"fileDialog.width",
	"fileDialog.height",
	"fileDialog.saveWidth",
	"fileDialog.saveHeight",
	"fileBrowserList.smallIconSize",
	"fileBrowserList.mediumIconSize",
	"fileBrowserList.largeIconSize",
	"fileBrowserList.rowPadding",
	"fileBrowserList.disclosureInset",
	"fileBrowserList.iconInset",
	"fileBrowserList.nameInset",
	"fileBrowserList.nameColumnWidth",
	"fileBrowserList.dateColumnWidth",
	"fileBrowserList.sizeColumnWidth",
	"fileBrowserList.kindColumnWidth",
	"fileBrowserList.dateColumnMinWidth",
	"fileBrowserList.dateFitPadding",
	"desktopIconGrid.rowGap",
	"desktopIconGrid.columnGap",
	"desktopIconGrid.top",
	"iconLabel.height",
	"iconLabel.pad",
	"iconLabel.gap",
	"appleMenuOptions.countFieldWidth",
	"appleMenuOptions.rowPitch",
	"zoomRects.enabled",
	"menuBar.bandBorders",
];

const platinumMeasurements = platinumJson.defaults.measurements as Record<
	string,
	Record<string, number>
>;

/** `family.key` for every leaf of a measurements object. */
const leaves = (measurements: object): string[] =>
	Object.entries(measurements).flatMap(([family, keys]) =>
		Object.keys(keys as object).map((key) => `${family}.${key}`),
	);

const leaf = (measurements: object, path: string): unknown => {
	const [family, key] = path.split(".");
	return (measurements as Record<string, Record<string, unknown>>)[family]?.[
		key
	];
};

/** The knob-families table in AGENT-REFERENCE §8: `family.key` → structural. */
const documentedKnobs = (): Map<string, boolean> => {
	const doc = readClassicyReferenceDocs();
	const rows = new Map<string, boolean>();
	for (const line of doc.split("\n")) {
		const cells = line.split("|").map((cell) => cell.trim());
		// | `family.key` | `--var` | value | Options tab | Structural | Read by |
		if (cells.length !== 8) continue;
		const name = /^`([a-z][A-Za-z0-9]*\.[a-z][A-Za-z0-9]*)`$/.exec(cells[1]);
		if (!name || !/^`--[a-z-]+`$/.test(cells[2])) continue;
		if (cells[5] !== "yes" && cells[5] !== "no") continue;
		rows.set(name[1], cells[5] === "yes");
	}
	return rows;
};

const isDeepFrozen = (value: unknown): boolean =>
	value === null ||
	typeof value !== "object" ||
	(Object.isFrozen(value) && Object.values(value).every(isDeepFrozen));

describe("CLASSICY_CORE_MEASUREMENT_DEFAULTS", () => {
	it("pins every value to Platinum's defaults.measurements", () => {
		for (const path of leaves(CLASSICY_CORE_MEASUREMENT_DEFAULTS)) {
			expect(
				leaf(CLASSICY_CORE_MEASUREMENT_DEFAULTS, path),
				`${path} differs from platinum.json`,
			).toBe(leaf(platinumMeasurements, path));
		}
	});

	it("holds the core five exactly as CLASSICY_DEFAULT_THEME_METRICS", () => {
		for (const family of CORE_FIVE) {
			expect(CLASSICY_CORE_MEASUREMENT_DEFAULTS[family]).toEqual(
				(CLASSICY_DEFAULT_THEME_METRICS as Record<string, unknown>)[family],
			);
		}
	});

	it("holds exactly the knobs AGENT-REFERENCE §8 marks structural", () => {
		const documented = documentedKnobs();
		expect(documented.size).toBe(254);
		const structural = [...documented]
			.filter(([, isStructural]) => isStructural)
			.map(([path]) => path)
			.sort();
		expect(structural).toHaveLength(203);
		const knobs = leaves(CLASSICY_CORE_MEASUREMENT_DEFAULTS)
			.filter((path) => !CORE_FIVE.includes(path.split(".")[0]))
			.sort();
		expect(knobs).toEqual(structural);
		// The table covers every Platinum knob, so none escapes the split.
		expect(
			leaves(platinumMeasurements)
				.filter((path) => !CORE_FIVE.includes(path.split(".")[0]))
				.sort(),
		).toEqual([...documented.keys()].sort());
	});

	it("leaves out only the optional knobs", () => {
		const documented = documentedKnobs();
		expect([...documented].filter(([, s]) => !s).map(([path]) => path)).toEqual(
			LOOK_ONLY,
		);
		for (const path of LOOK_ONLY) {
			expect(leaf(CLASSICY_CORE_MEASUREMENT_DEFAULTS, path), path).toBe(
				undefined,
			);
		}
	});

	it("is frozen all the way down", () => {
		expect(isDeepFrozen(CLASSICY_CORE_MEASUREMENT_DEFAULTS)).toBe(true);
	});
});

describe("CLASSICY_CORE_DEFAULT_THEME", () => {
	it("is Platinum's defaults without the wallpaper, the optional knobs and Platinum's own colors", () => {
		const expected = structuredClone(platinumJson.defaults) as unknown as {
			color: { families?: unknown };
			desktop: { backgroundImage: string };
			measurements: Record<string, Record<string, number>>;
			typography: { appleGuideBody?: string };
		};
		expected.desktop.backgroundImage = "";
		// Apple Guide's body face is Platinum's own (Classicy Schoolbook 12,
		// which Platinum ships): the core names no face it does not load, so
		// its guide draws in the body family until Platinum registers.
		delete expected.typography.appleGuideBody;
		// Package colors (the gray ramp) are a package's look alone: no base
		// stylesheet reads one, so the core holds none.
		delete expected.color.families;
		for (const path of LOOK_ONLY) {
			const [family, key] = path.split(".");
			delete expected.measurements[family][key];
			if (Object.keys(expected.measurements[family]).length === 0)
				delete expected.measurements[family];
		}
		expect(CLASSICY_CORE_DEFAULT_THEME).toEqual(expected);
		expect(CLASSICY_CORE_DEFAULT_THEME.id).toBe("default");
		expect(CLASSICY_CORE_DEFAULT_THEME.package).toBe("platinum");
	});

	it("measures with the floor itself, and is frozen all the way down", () => {
		expect(CLASSICY_CORE_DEFAULT_THEME.measurements).toBe(
			CLASSICY_CORE_MEASUREMENT_DEFAULTS,
		);
		expect(isDeepFrozen(CLASSICY_CORE_DEFAULT_THEME)).toBe(true);
	});

	it("is plain data: its module imports nothing from Platinum", () => {
		const source = readFileSync("src/Appearance/ClassicyCoreTheme.ts", "utf8");
		expect(source).not.toMatch(/from\s+["'][^"']*Platinum/);
		expect(source).not.toMatch(/(from|import)\s+["'][^"']*platinum\.json/);
		// Its one value import is the default package id.
		const valueImports = [
			...source.matchAll(/^import\s+(?!type\b)[^;]*?from\s+"([^"]+)"/gms),
		].map((match) => match[1]);
		expect(valueImports).toEqual(["@/Appearance/ClassicyAppearanceDefaults"]);
	});
});

describe("themes with no package registered", () => {
	const platinum = getClassicyAppearancePackage("platinum");

	afterEach(() => {
		if (platinum && !getClassicyAppearancePackage("platinum"))
			registerClassicyAppearancePackage(platinum);
	});

	it("getAllThemes and getTheme read the registered packages", () => {
		expect(platinum).toBeDefined();
		const ids = getAllThemes().map((t) => t.id);
		expect(ids).toEqual(platinumJson.presets.map((t) => t.id));
		getAllThemes().forEach((theme, i) => {
			expect(theme).toBe(platinum?.presets?.[i]);
		});
		expect(getTheme("bondi")).toBe(
			platinum?.presets?.find((t) => t.id === "bondi"),
		);
		expect(getTheme("default")).toBe(platinum?.defaults);
	});

	it("getAllThemes is the core default theme alone", () => {
		resetClassicyAppearancePackagesForTests();
		expect(getAllThemes()).toEqual([CLASSICY_CORE_DEFAULT_THEME]);
		expect(getAllThemes()[0]).toBe(CLASSICY_CORE_DEFAULT_THEME);
		expect(getTheme("default")).toBe(CLASSICY_CORE_DEFAULT_THEME);
		expect(getTheme("bondi")).toBe(CLASSICY_CORE_DEFAULT_THEME);
	});

	it("getThemeVars emits what Platinum's default emits, but the look-only knobs and package colors", () => {
		const today = getThemeVars(getTheme("default")) as Record<string, string>;
		resetClassicyAppearancePackagesForTests();
		const floor = getThemeVars(getTheme("default") as ClassicyTheme) as Record<
			string,
			string
		>;
		const lookOnly = LOOK_ONLY.map((path) => {
			const [family, key] = path.split(".");
			return classicyMeasurementVarName(family, key);
		});
		for (const name of lookOnly) expect(today).toHaveProperty(name);
		// The band is derived from an optional knob (`menuBar.bandBorders`):
		// Platinum's bar is 20 rows, the floor's band the control size × 2.5.
		expect(today["--menu-bar-height"]).toBe("20px");
		// So is the small text's size (`uiText.smallFontNumerator` over
		// `smallFontDenominator`): Platinum's Geneva 10, round(12 × 5/6), the
		// floor's the UI size × 0.8.
		expect(today["--ui-font-size-small"]).toBe("10px");
		const expected = Object.fromEntries(
			Object.entries(today).filter(
				([name]) =>
					!lookOnly.includes(name) &&
					!name.startsWith("--package-color-") &&
					name !== "--desktop-background-image" &&
					// Platinum's own Apple Guide face, which the core does not ship.
					name !== "--apple-guide-body-font" &&
					name !== "--menu-bar-height" &&
					name !== "--ui-font-size-small",
			),
		);
		expect(today).toHaveProperty("--package-color-gray-ramp-step2");
		const {
			"--desktop-background-image": _wallpaper,
			"--menu-bar-height": floorBand,
			"--ui-font-size-small": floorSmall,
			...rest
		} = floor;
		expect(floorBand).toBe("30px");
		expect(Number.parseFloat(floorSmall)).toBeCloseTo(12 * 0.8, 6);
		expect(rest).toEqual(expected);
		for (const name of lookOnly) expect(floor).not.toHaveProperty(name);
	});
});
