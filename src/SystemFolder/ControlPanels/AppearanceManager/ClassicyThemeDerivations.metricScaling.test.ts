import { describe, expect, it } from "vitest";
// A Platinum theme file reads only while Platinum is registered.
import "@classicy/appearance-platinum";
import {
	type ClassicyTheme,
	classicyThemeAppleGuideBody,
	getTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	CLASSICY_THEME_DERIVATIONS,
	type ClassicyThemeDerivationInputs,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeDerivations";
import { px3 } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeDerivations.internal";
import {
	exportClassicyTheme,
	parseClassicyThemeFile,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFile";
import { isReservedClassicyThemeVar } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetrics";
import {
	CLASSICY_THEME_METRIC_TARGETS,
	type ClassicyThemeMetricKey,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetricTargets";
import { ClassicyThemeSchema } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeSchema";
import {
	type ActionMessage,
	type ClassicyStore,
	DefaultAppManagerState,
	mergeClassicyState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { classicyDesktopEventHandler } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";

// H-R25: a multiplier of a user-editable metric (the Metrics tab's window
// sizes, the Fonts tab's UI size, the desktop icon sizes) is named as a
// derivation, never a fixed knob, so it keeps scaling when a user edits the
// metric. Each row is a variable H 6.2 named, the metrics it reads, and the
// stylesheet calc() it replaced, as a function of the inputs.
type Inputs = {
	control: number;
	padding: number;
	border: number;
	titleBar: number;
	utilityTitleBar: number;
	itemGap: number;
	groupGap: number;
	ui: number;
	icon: number;
	iconFont: number;
};
type Metric = keyof Inputs;

const ROWS: readonly [string, readonly Metric[], (i: Inputs) => number][] = [
	// H 6.2a, first pass.
	[
		"--window-max-height-reserve",
		["control", "padding"],
		(i) => i.control * 4 + i.padding,
	],
	[
		"--window-contents-chrome-height",
		["control", "padding"],
		(i) => i.control * 1 + i.padding * 1.5,
	],
	[
		"--window-contents-header-chrome-height",
		["control", "padding"],
		(i) => i.control * 3 + i.padding,
	],
	// The window-chrome pass: a modal window's title bar is the document
	// bar (twenty rows in Mac OS 8.1: the bar's height and the border under
	// it), over the line above the contents and their padding, three of
	// --control-padding-tight (ClassicyWindow.scss).
	[
		"--window-modal-contents-chrome-height",
		["titleBar", "border", "padding"],
		(i) => i.titleBar + i.border + i.padding * 0.75,
	],
	[
		"--window-utility-contents-chrome-height",
		["control", "padding"],
		(i) => i.control * 0.25 + i.padding * 1.5,
	],
	["--window-placard-end-reserve", ["control"], (i) => i.control * 3.5],
	["--window-modal-title-reserve", ["control"], (i) => i.control * 5],
	["--window-menu-bar-height", ["control"], (i) => i.control * 1.75],
	["--ui-font-size-xlarge", ["ui"], (i) => i.ui * 2],
	["--control-label-spacing", ["control"], (i) => i.control / 2],
	["--radio-mark-width", ["control"], (i) => i.control / 3],
	["--radio-mixed-mark-top", ["control"], (i) => i.control / 2.5],
	["--radio-mixed-mark-height", ["control"], (i) => i.control / 4],
	["--radio-mixed-mark-border", ["control"], (i) => i.control / 8],
	["--checkbox-x-mark-font-size", ["ui"], (i) => i.ui * 1.25],
	["--checkbox-x-mark-line-height", ["ui"], (i) => i.ui * 0.65],
	["--balloon-help-font-size", ["ui"], (i) => i.ui * 0.85],
	["--quick-time-time-font-size", ["ui"], (i) => i.ui * 0.85],
	["--quick-time-control-icon-size", ["control"], (i) => i.control * 0.875],
	["--quick-time-volume-track-inset", ["padding"], (i) => i.padding * 0.75],
	["--finder-about-font-size", ["ui"], (i) => i.ui * 0.8571],
	["--finder-about-title-font-size", ["ui"], (i) => i.ui * 1.8571],
	["--finder-about-heading-font-size", ["ui"], (i) => i.ui * 1.0714],
	["--finder-about-copyright-font-size", ["ui"], (i) => i.ui * 0.7857],
	["--menu-item-padding-inline", ["padding"], (i) => i.padding * 1.25],
	["--slider-thumb-corner-radius", ["border"], (i) => i.border * 1.5],
	["--tab-scroll-arrow-size", ["control"], (i) => i.control / 3],
	["--tab-scroll-arrow-size-large", ["control"], (i) => i.control / 2.25],
	["--tab-min-width-medium", ["control"], (i) => i.control * 7],
	["--tab-height-large", ["control"], (i) => i.control * 3],
	["--tab-large-padding-top", ["padding"], (i) => i.padding * 0.75],
	// H-R25: the former component knobs.
	["--assistant-header-gap", ["control"], (i) => i.control * 0.5],
	["--assistant-accessory-icon-medium", ["control"], (i) => i.control * 1.75],
	["--assistant-accessory-icon-large", ["control"], (i) => i.control * 2.5],
	["--button-toolbar-square-button-width", ["control"], (i) => i.control * 3],
	["--desktop-icon-label-gap", ["iconFont"], (i) => i.iconFont / 2],
	["--disclosure-triangle-offset", ["control"], (i) => i.control / 2],
	["--file-browser-list-icon-spacing", ["icon"], (i) => i.icon / 16],
	["--menu-sub-menu-offset-block", ["padding"], (i) => i.padding * 4],
	["--menu-sub-menu-offset-inline", ["padding"], (i) => i.padding * 2],
	["--picker-swatch-size", ["control"], (i) => i.control * 2.5],
	["--picker-layout-gap", ["padding"], (i) => i.padding * 2],
	["--quick-time-undocked-video-inset", ["border"], (i) => i.border * 4],
	["--quick-time-controls-end-reserve", ["control"], (i) => i.control * 2],
	["--quick-time-volume-bar-length", ["control"], (i) => i.control * 5],
	["--quick-time-volume-bar-offset", ["control"], (i) => i.control * 1.75],
	["--quick-time-thumb-rise", ["control"], (i) => i.control * 0.5],
	["--quick-time-thumb-shift-inline", ["control"], (i) => i.control * 0.25],
	["--quick-time-volume-track-top", ["control"], (i) => i.control * 0.25],
	["--quick-time-progress-track-top", ["control"], (i) => i.control * 0.25],
	["--quick-time-progress-track-height", ["control"], (i) => i.control * 0.75],
	["--radio-offset-top", ["control"], (i) => i.control / 2],
	["--tab-gap", ["padding"], (i) => i.padding * 2],
	["--tab-padding-inline", ["padding"], (i) => i.padding * 3],
	["--tab-scroll-button-min-width", ["control"], (i) => i.control * 3],
	["--tab-small-row-indent", ["control"], (i) => i.control / 2],
	["--tab-small-padding-inline", ["padding"], (i) => i.padding * 2],
	["--tab-small-icon-size", ["control"], (i) => i.control * 0.75],
	["--tab-large-padding-inline", ["padding"], (i) => i.padding * 4],
	["--text-editor-height-inset", ["border"], (i) => i.border * 4],
	["--text-editor-auto-min-height", ["control"], (i) => i.control * 3],
	["--time-picker-period-min-width", ["ui"], (i) => i.ui * 4],
	// H-R28b: the title-bar cap offset, formerly read from --control-padding.
	// (The site negates it: calc((var(--window-padding-size) * -1) / 2).)
	["--window-title-cap-offset", ["padding"], (i) => i.padding / 2],
	// H-R29d: the H 2.1–6.1 derivations of an editable metric.
	[
		"--window-frame-inset-whole",
		["padding"],
		(i) => Math.floor(i.padding / 1.25),
	],
	["--layout-item-gap-half", ["itemGap"], (i) => i.itemGap / 2],
	// H 6.2b: the sites in H 6.1's files.
	[
		"--window-utility-control-box-size",
		["utilityTitleBar", "border"],
		// width/height clamp a negative calc() to 0.
		(i) => Math.max(0, i.utilityTitleBar - i.border * 4),
	],
	["--appearance-manager-swatch-label-gap", ["itemGap"], (i) => i.itemGap / 2],
	["--drive-setup-list-min-height", ["control"], (i) => i.control * 8],
	["--startup-screen-panel-gap", ["padding"], (i) => i.padding * 3],
	["--startup-screen-panel-padding-block", ["padding"], (i) => i.padding * 6],
	["--startup-screen-panel-padding-inline", ["padding"], (i) => i.padding * 8],
	["--startup-screen-extensions-inset", ["padding"], (i) => i.padding * 2],
	["--control-group-legend-overhang", ["ui"], (i) => (i.ui * 0.75 * 1.4) / 2],
	["--keyboard-equivalent-display-inset", ["groupGap"], (i) => i.groupGap * 2],
	["--slider-vertical-min-height", ["control"], (i) => i.control * 8],
	["--slider-tick-length", ["padding"], (i) => i.padding * 0.75],
	["--slider-tick-labels-height", ["ui"], (i) => i.ui * 1.2],
	["--table-sort-arrow-height", ["ui"], (i) => i.ui * 0.5],
	["--window-frame-body-padding", ["padding"], (i) => i.padding * 2],
];

// The rows H 6.2b added: every one is exact at three decimals for whole-pixel
// inputs, so px3 rounds nothing away from the calc() it replaced.
const H62B_ROWS = ROWS.slice(
	ROWS.findIndex(([v]) => v === "--window-utility-control-box-size"),
);

// How a user edits each metric, and the non-default value it is set to.
const EDITS: Record<Metric, { action: ActionMessage; value: number }> = {
	control: {
		action: {
			type: "ClassicyDesktopChangeMetric",
			metricKey: "windowControlSize",
			value: 16,
		},
		value: 16,
	},
	padding: {
		action: {
			type: "ClassicyDesktopChangeMetric",
			metricKey: "windowPaddingSize",
			value: 8,
		},
		value: 8,
	},
	border: {
		action: {
			type: "ClassicyDesktopChangeMetric",
			metricKey: "windowBorderSize",
			value: 2,
		},
		value: 2,
	},
	titleBar: {
		action: {
			type: "ClassicyDesktopChangeMetric",
			metricKey: "windowTitleBarHeight",
			value: 24,
		},
		value: 24,
	},
	utilityTitleBar: {
		action: {
			type: "ClassicyDesktopChangeMetric",
			metricKey: "windowUtilityTitleBarHeight",
			value: 14,
		},
		value: 14,
	},
	itemGap: {
		action: {
			type: "ClassicyDesktopChangeMetric",
			metricKey: "layoutItemGap",
			value: 6,
		},
		value: 6,
	},
	groupGap: {
		action: {
			type: "ClassicyDesktopChangeMetric",
			metricKey: "layoutGroupGap",
			value: 20,
		},
		value: 20,
	},
	ui: {
		action: {
			type: "ClassicyDesktopChangeFontSize",
			fontType: "uiSize",
			fontSize: 18,
		},
		value: 18,
	},
	icon: {
		action: {
			type: "ClassicyDesktopChangeAppearanceOption",
			path: "desktop.iconSize",
			value: 32,
		},
		value: 32,
	},
	iconFont: {
		action: {
			type: "ClassicyDesktopChangeAppearanceOption",
			path: "desktop.iconFontSize",
			value: 16,
		},
		value: 16,
	},
};

const inputsOf = (t: ClassicyTheme): Inputs => ({
	control: t.measurements.window.controlSize,
	padding: t.measurements.window.paddingSize,
	border: t.measurements.window.borderSize,
	titleBar: t.measurements.window.titleBarHeight,
	utilityTitleBar: t.measurements.window.utilityTitleBarHeight,
	itemGap: t.measurements.layout.itemGap,
	groupGap: t.measurements.layout.groupGap,
	ui: t.typography.uiSize,
	icon: t.desktop.iconSize,
	iconFont: t.desktop.iconFontSize,
});

// The calc() result, as getThemeVars writes it: unrounded for the font
// sizes, three decimals otherwise.
const UNROUNDED = new Set(
	CLASSICY_THEME_DERIVATIONS.filter((d) => d.unrounded).map((d) => d.cssVar),
);
const asVar = (cssVar: string, n: number) =>
	UNROUNDED.has(cssVar) ? `${n}px` : px3(n);

const edited = (metric: Metric): ClassicyTheme => {
	const ds: ClassicyStore = mergeClassicyState(DefaultAppManagerState, {});
	classicyDesktopEventHandler(ds, EDITS[metric].action);
	return ds.System.Manager.Appearance.activeTheme;
};

describe("H-R25: the named multipliers follow the metrics a user edits", () => {
	it("lists every H 6.2 name and the H-R29d pair, each a named derivation", () => {
		const derived = new Set(CLASSICY_THEME_DERIVATIONS.map((d) => d.cssVar));
		for (const [cssVar] of ROWS) expect(derived.has(cssVar), cssVar).toBe(true);
		expect(new Set(ROWS.map(([cssVar]) => cssVar)).size).toBe(79);
	});

	it.each(
		Object.keys(EDITS) as Metric[],
	)("editing %s rescales every variable that reads it, as its calc() did", (metric) => {
		const theme = edited(metric);
		const inputs = inputsOf(theme);
		expect(inputs[metric], "the edit reached the active theme").toBe(
			EDITS[metric].value,
		);
		const before = getThemeVars(getTheme("default")) as Record<string, string>;
		const after = getThemeVars(theme) as Record<string, string>;
		const rows = ROWS.filter(([, metrics]) => metrics.includes(metric));
		expect(rows.length, metric).toBeGreaterThan(0);
		for (const [cssVar, , calc] of rows) {
			expect(after[cssVar], cssVar).toBe(asVar(cssVar, calc(inputs)));
			expect(after[cssVar], `${cssVar} moved`).not.toBe(before[cssVar]);
		}
	});
});

// The Metrics-tab key of each window and layout input; the font and desktop
// sizes have no Metrics-tab target and sweep 1–512 like the others' ceiling.
const METRIC_KEYS: Partial<Record<Metric, ClassicyThemeMetricKey>> = {
	control: "windowControlSize",
	padding: "windowPaddingSize",
	border: "windowBorderSize",
	titleBar: "windowTitleBarHeight",
	utilityTitleBar: "windowUtilityTitleBarHeight",
	itemGap: "layoutItemGap",
	groupGap: "layoutGroupGap",
};
const rangeOf = (metric: Metric): readonly [number, number] => {
	const key = METRIC_KEYS[metric];
	const info = CLASSICY_THEME_METRIC_TARGETS.find(
		(t) => t.target.metricKey === key,
	);
	return info ? [info.min, info.max] : [1, 512];
};
// The default theme's inputs with one metric set to `v`, as the Inputs the
// rows read and as the derivation inputs getThemeVars passes.
const withInput = (
	t: ClassicyTheme,
	metric: Metric,
	v: number,
): [Inputs, ClassicyThemeDerivationInputs] => {
	const m = t.measurements;
	const i: Inputs = { ...inputsOf(t), [metric]: v };
	return [
		i,
		{
			measurements: {
				...m,
				window: {
					...m.window,
					controlSize: i.control,
					paddingSize: i.padding,
					borderSize: i.border,
					titleBarHeight: i.titleBar,
					utilityTitleBarHeight: i.utilityTitleBar,
				},
				layout: { ...m.layout, itemGap: i.itemGap, groupGap: i.groupGap },
			},
			typography: { uiSize: i.ui },
			desktop: { iconSize: i.icon, iconFontSize: i.iconFont },
		},
	];
};

describe("H 6.2: each named multiplier equals its calc() at every whole-pixel value", () => {
	it.each(
		ROWS.map(([cssVar, metrics, calc]) => ({ cssVar, metrics, calc })),
	)("$cssVar", ({ cssVar, metrics, calc }) => {
		const derivation = CLASSICY_THEME_DERIVATIONS.find(
			(d) => d.cssVar === cssVar,
		);
		expect(derivation, cssVar).toBeDefined();
		const theme = getTheme("default");
		const exact = H62B_ROWS.some(([v]) => v === cssVar);
		for (const metric of metrics) {
			const [min, max] = rangeOf(metric);
			for (let v = min; v <= max; v++) {
				const [rowInputs, inputs] = withInput(theme, metric, v);
				const want = calc(rowInputs);
				const got = derivation?.compute(inputs) ?? Number.NaN;
				expect(asVar(cssVar, got), `${cssVar} at ${metric} ${v}`).toBe(
					asVar(cssVar, want),
				);
				// H 6.2b's sites: px3 drops nothing the calc() kept.
				if (exact)
					expect(
						Math.abs(Number.parseFloat(asVar(cssVar, got)) - want),
						`${cssVar} at ${metric} ${v} rounds`,
					).toBeLessThan(1e-9);
			}
		}
	});
});

// H 6.2b review m2: the sweep above varies only the metrics a row lists, so a
// derivation that also read another metric would still pass it. Each name must
// hold still while every metric it does not list sweeps its whole range.
describe("H 6.2: each named multiplier reads only the metrics it lists", () => {
	const ALL_METRICS = Object.keys(EDITS) as Metric[];
	it.each(
		ROWS.map(([cssVar, metrics, calc]) => ({ cssVar, metrics, calc })),
	)("$cssVar", ({ cssVar, metrics, calc }) => {
		const derivation = CLASSICY_THEME_DERIVATIONS.find(
			(d) => d.cssVar === cssVar,
		);
		expect(derivation, cssVar).toBeDefined();
		const theme = getTheme("default");
		const want = asVar(cssVar, calc(inputsOf(theme)));
		const moved: string[] = [];
		for (const metric of ALL_METRICS.filter((m) => !metrics.includes(m))) {
			const [min, max] = rangeOf(metric);
			for (let v = min; v <= max; v++) {
				const [, inputs] = withInput(theme, metric, v);
				const got = asVar(cssVar, derivation?.compute(inputs) ?? Number.NaN);
				if (got !== want) moved.push(`${metric} ${v}: ${got}`);
			}
		}
		expect(moved, `${cssVar} follows a metric it does not list`).toEqual([]);
	});
});

// H-R29d: the stripe period derives from a knob, progressBar.stripeWidth, that
// no tab edits; a theme file sets it. The period must follow every width a
// theme file can carry, through the file's own round trip.
describe("--progress-bar-stripe-period follows progressBar.stripeWidth", () => {
	const withStripeWidth = (stripeWidth: number): ClassicyTheme => {
		const theme = getTheme("default");
		return {
			...theme,
			measurements: { ...theme.measurements, progressBar: { stripeWidth } },
		};
	};

	it("is twice the stripe width at every whole-pixel width", () => {
		for (let w = 1; w <= 512; w++) {
			const vars = getThemeVars(withStripeWidth(w)) as Record<string, string>;
			expect(vars["--progress-bar-stripe-width"], `width ${w}`).toBe(`${w}px`);
			expect(vars["--progress-bar-stripe-period"], `width ${w}`).toBe(
				px3(w * 2),
			);
		}
	});

	it("follows a stripe width loaded from a theme file", () => {
		const loaded = parseClassicyThemeFile(
			exportClassicyTheme(withStripeWidth(7)),
		);
		expect(loaded.ok).toBe(true);
		if (!loaded.ok) return;
		const vars = getThemeVars(loaded.theme) as Record<string, string>;
		expect(vars["--progress-bar-stripe-period"]).toBe("14px");
		expect(
			(getThemeVars(getTheme("default")) as Record<string, string>)[
				"--progress-bar-stripe-period"
			],
		).toBe("20px");
	});
});

// Plan 0018-dbd §3.3: a theme may set a fixed band, the optional knob
// menuBar.bandHeight (3.5's; the shipped packages now set
// menuBar.bandBorders, below). Without either the band stays
// controlSize × 2.5: a theme
// of a package that sets none (here an unregistered one, completed from the
// core floor).
describe("--menu-bar-height follows menuBar.bandHeight when a theme sets it", () => {
	const withMenuBar = (
		menuBar: Record<string, number> | undefined,
		controlSize = 12,
	): ClassicyTheme => {
		const theme = getTheme("default");
		const measurements: ClassicyTheme["measurements"] = {
			...theme.measurements,
			window: { ...theme.measurements.window, controlSize },
		};
		if (menuBar) measurements.menuBar = menuBar;
		else delete measurements.menuBar;
		return { ...theme, measurements };
	};
	// The derivation over the theme's own measurements, as getThemeVars runs
	// it once the theme is complete (a Platinum theme completes with its
	// package's band, so the knob-less cases read the derivation directly).
	const derivation = CLASSICY_THEME_DERIVATIONS.find(
		(d) => d.cssVar === "--menu-bar-height",
	);
	const band = (theme: ClassicyTheme) =>
		`${Number(
			derivation
				?.compute({
					measurements: theme.measurements,
					typography: theme.typography,
					desktop: theme.desktop,
				})
				.toFixed(3),
		)}px`;

	it("is the knob, whatever the control size", () => {
		expect(band(withMenuBar({ bandHeight: 20 }, 11))).toBe("20px");
		expect(band(withMenuBar({ bandHeight: 20 }, 16))).toBe("20px");
		expect(band(withMenuBar({ bandHeight: 0 }, 11))).toBe("0px");
	});

	it("is controlSize × 2.5 without the knob", () => {
		expect(band(withMenuBar(undefined, 12))).toBe("30px");
		expect(band(withMenuBar(undefined, 11))).toBe("27.5px");
		// A family without the key, or a value that is not a finite number.
		expect(band(withMenuBar({ inset: 9 }, 11))).toBe("27.5px");
		expect(band(withMenuBar({ bandHeight: Number.NaN }, 11))).toBe("27.5px");
	});

	it("is controlSize × 2.5 for a negative band", () => {
		expect(band(withMenuBar({ bandHeight: -1 }, 11))).toBe("27.5px");
		expect(band(withMenuBar({ bandHeight: -0.001 }, 12))).toBe("30px");
		expect(
			band(withMenuBar({ bandHeight: Number.NEGATIVE_INFINITY }, 12)),
		).toBe("30px");
	});
});

// The window chrome's second fix round (re-review finding 3, H-R25): the
// shipped packages' bands are their control size and a fixed number of
// border widths (`menuBar.bandBorders`: Platinum 8, System 7 9), twenty rows
// at their default metrics and following the Metrics tab's control size and
// border; and the chrome text's size (titles, menus, Platinum's dialog text)
// is the Fonts tab's UI size's derivation, 12 at 14.
describe("the screen band and the chrome text follow the Metrics and Fonts tabs (H-R25)", () => {
	const derivation = (name: string) =>
		CLASSICY_THEME_DERIVATIONS.find((d) => d.cssVar === name);
	const withMetrics = (
		menuBar: Record<string, number> | undefined,
		controlSize: number,
		borderSize = 1,
	) => {
		const theme = getTheme("default");
		return {
			measurements: {
				...theme.measurements,
				window: { ...theme.measurements.window, controlSize, borderSize },
				...(menuBar ? { menuBar } : {}),
			},
			typography: theme.typography,
			desktop: theme.desktop,
		} as Parameters<NonNullable<ReturnType<typeof derivation>>["compute"]>[0];
	};

	it("is the control size and menuBar.bandBorders border widths", () => {
		const band = derivation("--menu-bar-height");
		expect(band?.compute(withMetrics({ bandBorders: 8 }, 12))).toBe(20);
		expect(band?.compute(withMetrics({ bandBorders: 8 }, 16))).toBe(24);
		expect(band?.compute(withMetrics({ bandBorders: 8 }, 12, 2))).toBe(28);
		expect(band?.compute(withMetrics({ bandBorders: 9 }, 11))).toBe(20);
		// A fixed band a theme sets still wins; a negative knob is ignored.
		expect(
			band?.compute(withMetrics({ bandBorders: 8, bandHeight: 40 }, 12)),
		).toBe(40);
		expect(band?.compute(withMetrics({ bandBorders: -1 }, 12))).toBe(30);
	});

	it("draws Platinum's and System 7's bands twenty rows at their defaults, and more at a larger control size", () => {
		const platinum = getTheme("default");
		expect(
			(getThemeVars(platinum) as Record<string, string>)["--menu-bar-height"],
		).toBe("20px");
		const bigger = {
			...platinum,
			measurements: {
				...platinum.measurements,
				window: { ...platinum.measurements.window, controlSize: 16 },
			},
		};
		expect(
			(getThemeVars(bigger) as Record<string, string>)["--menu-bar-height"],
		).toBe("24px");
	});

	it("gives Platinum's title bars more rows as the control size grows, never clipping a box", () => {
		// Re-review finding 14 (M02): `--window-title-bar-rows` is
		// max(titleBarHeight + border, controlSize + 8 border widths): 8.1's
		// twenty at Control Size 12, 24 at 16.
		const theme = getTheme("default");
		const rows = (controlSize: number, borderSize = 1) =>
			(
				getThemeVars({
					...theme,
					measurements: {
						...theme.measurements,
						window: {
							...theme.measurements.window,
							controlSize,
							borderSize,
						},
					},
				}) as Record<string, string>
			)["--window-title-bar-rows"];
		expect(rows(12)).toBe("20px");
		expect(rows(16)).toBe("24px");
		expect(rows(8)).toBe("20px");
		expect(rows(12, 2)).toBe("28px");
	});

	it("derives the chrome text from the UI size: the UI size itself, following the Fonts tab", () => {
		const theme = getTheme("default");
		const size = (uiSize: number) =>
			(
				getThemeVars({
					...theme,
					typography: { ...theme.typography, uiSize },
				}) as Record<string, string>
			)["--chrome-text-font-size"];
		// Charcoal 12 is the UI type (the owner's ruling of 2026-11-25).
		expect(size(12)).toBe("12px");
		expect(size(14)).toBe("14px");
		expect(size(18)).toBe("18px");
		expect(size(12.4)).toBe("12px");
		expect(derivation("--chrome-text-font-size")?.formula).toBe(
			"round(typography.uiSize)",
		);
		expect(derivation("--chrome-text-small-font-size")?.formula).toBe(
			"round(typography.uiSize * 5 / 6)",
		);
		const small = (uiSize: number) =>
			(
				getThemeVars({
					...theme,
					typography: { ...theme.typography, uiSize },
				}) as Record<string, string>
			)["--chrome-text-small-font-size"];
		expect(small(12)).toBe("10px");
		expect(small(18)).toBe("15px");
	});
});

// Story 0210-aal: System 7's small UI text is 9 px, a whole size, not
// uiSize × 0.8 (9.6 px at its 12 px uiSize). A package sets the optional knob
// uiText.smallFontSize; without it the size still follows uiSize. Platinum's
// small text is Geneva 10 under its 12 px uiSize and follows the Fonts tab:
// its knobs uiText.smallFontNumerator and smallFontDenominator, 5 and 6, make
// it round(uiSize × 5/6)
// (chrome-round4 finding 4).
describe("--ui-font-size-small follows uiText.smallFontSize when a theme sets it", () => {
	const withUiText = (
		uiText: Record<string, number> | undefined,
		uiSize = 12,
	): ClassicyTheme => {
		const theme = getTheme("default");
		const { uiText: _platinums, ...rest } = theme.measurements;
		const measurements = rest as ClassicyTheme["measurements"];
		if (uiText) measurements.uiText = uiText;
		// Platinum sets its own knobs (5/6); these cases replace them.
		return {
			...theme,
			typography: { ...theme.typography, uiSize },
			measurements,
		};
	};
	// The derivation itself, over the theme's own measurements: getThemeVars
	// would complete a theme without the knob from Platinum's, which sets it.
	const small = (theme: ClassicyTheme) => {
		const d = CLASSICY_THEME_DERIVATIONS.find(
			(x) => x.cssVar === "--ui-font-size-small",
		);
		return `${d?.compute({
			measurements: theme.measurements,
			typography: theme.typography,
			desktop: theme.desktop,
		})}px`;
	};

	it("is the knob, whatever the UI size", () => {
		expect(small(withUiText({ smallFontSize: 9 }, 12))).toBe("9px");
		expect(small(withUiText({ smallFontSize: 9 }, 20))).toBe("9px");
		expect(small(withUiText({ smallFontSize: 10.5 }, 12))).toBe("10.5px");
	});

	it("is uiSize × 0.8 without the knob, or with one that is not a positive finite number", () => {
		expect(small(withUiText(undefined, 12))).toBe(`${12 * 0.8}px`);
		expect(small(withUiText(undefined, 14))).toBe(`${14 * 0.8}px`);
		expect(small(withUiText({ other: 9 }, 12))).toBe(`${12 * 0.8}px`);
		expect(small(withUiText({ smallFontSize: Number.NaN }, 12))).toBe(
			`${12 * 0.8}px`,
		);
		expect(small(withUiText({ smallFontSize: 0 }, 12))).toBe(`${12 * 0.8}px`);
		expect(small(withUiText({ smallFontSize: -9 }, 12))).toBe(`${12 * 0.8}px`);
	});

	it("is round(uiSize × numerator / denominator) under the fraction knobs, the fixed size winning", () => {
		const scale = { smallFontNumerator: 5, smallFontDenominator: 6 };
		expect(small(withUiText(scale, 12))).toBe("10px");
		expect(small(withUiText(scale, 14))).toBe("12px");
		expect(small(withUiText(scale, 15))).toBe("13px");
		expect(small(withUiText(scale, 18))).toBe("15px");
		expect(small(withUiText({ ...scale, smallFontSize: 9 }, 18))).toBe("9px");
		expect(small(withUiText({ smallFontNumerator: 5 }, 12))).toBe(
			`${12 * 0.8}px`,
		);
		expect(small(withUiText({ ...scale, smallFontDenominator: 0 }, 12))).toBe(
			`${12 * 0.8}px`,
		);
		expect(
			small(withUiText({ ...scale, smallFontNumerator: Number.NaN }, 12)),
		).toBe(`${12 * 0.8}px`);
	});

	it("follows the Fonts tab's UI size in Platinum's themes", () => {
		const at = (uiSize: number) =>
			(
				getThemeVars({
					...getTheme("default"),
					typography: { ...getTheme("default").typography, uiSize },
				}) as Record<string, string>
			)["--ui-font-size-small"];
		expect(at(12)).toBe("10px");
		expect(at(14)).toBe("12px");
		expect(at(18)).toBe("15px");
	});

	it("leaves the other UI text sizes on uiSize", () => {
		const vars = getThemeVars(withUiText({ smallFontSize: 9 }, 12)) as Record<
			string,
			string
		>;
		expect(vars["--ui-font-size-caption"]).toBe(`${12 * 0.75}px`);
		expect(vars["--ui-font-size"]).toBe("12px");
	});
});

// Story 0214-c61: System 7 draws its small UI text in Geneva, not in its UI
// family (Chicago). A theme names the small text's family in the optional
// `typography.uiSmall`, emitted as `--ui-font-small`; stylesheets read it
// with the UI family as the fallback, so a theme without it (Platinum's)
// draws its small text in the UI family as before.
describe("--ui-font-small is typography.uiSmall when a theme sets it", () => {
	const withUiSmall = (uiSmall: string | undefined): ClassicyTheme => {
		const theme = getTheme("default");
		const typography: ClassicyTheme["typography"] = { ...theme.typography };
		if (uiSmall === undefined) delete typography.uiSmall;
		else typography.uiSmall = uiSmall;
		return { ...theme, typography };
	};
	const vars = (theme: ClassicyTheme) =>
		getThemeVars(theme) as Record<string, string>;

	it("is emitted from the field", () => {
		expect(vars(withUiSmall('"Geneva", sans-serif'))["--ui-font-small"]).toBe(
			'"Geneva", sans-serif',
		);
	});

	it("is not emitted without the field, or with an empty one", () => {
		expect(vars(withUiSmall(undefined))).not.toHaveProperty("--ui-font-small");
		expect(vars(withUiSmall(""))).not.toHaveProperty("--ui-font-small");
	});

	it("is a theme file's optional field", () => {
		const theme = withUiSmall('"Geneva", sans-serif');
		expect(ClassicyThemeSchema.parse(theme).typography.uiSmall).toBe(
			'"Geneva", sans-serif',
		);
		expect(
			ClassicyThemeSchema.parse(withUiSmall(undefined)).typography,
		).not.toHaveProperty("uiSmall");
		expect(
			ClassicyThemeSchema.safeParse(withUiSmall("x; } body { color: red"))
				.success,
		).toBe(false);
	});
});

// Review r0 Minor: a package measurement `uiFont.small` would make
// `--ui-font-small`, a length where a font family is read; the name is
// reserved like `--ui-font`.
describe("--ui-font-small is reserved against package measurements", () => {
	it("is a reserved theme variable", () => {
		expect(isReservedClassicyThemeVar("--ui-font-small")).toBe(true);
	});
});

// Owner ruling 3 (2026-12-03): Apple Guide's body text family is the
// optional `typography.appleGuideBody`, emitted as `--apple-guide-body-font`
// (Platinum's Classicy Schoolbook 12), completed from the theme's own
// package's defaults when the theme lacks it (rulings-serif-r2 finding 1: a
// custom, host-loaded or file theme saved before Platinum named the face is
// saved whole and never refreshed); the guide reads it with the body family
// as the fallback, so a theme of a package naming none (System 7's) sets its
// guide copy in the body family.
describe("--apple-guide-body-font is typography.appleGuideBody, else its package's", () => {
	const withGuide = (
		appleGuideBody: string | undefined,
		packageId = "platinum",
	): ClassicyTheme => {
		const theme = getTheme("default");
		const typography: ClassicyTheme["typography"] = { ...theme.typography };
		if (appleGuideBody === undefined) delete typography.appleGuideBody;
		else typography.appleGuideBody = appleGuideBody;
		return { ...theme, package: packageId, typography };
	};
	const vars = (theme: ClassicyTheme) =>
		getThemeVars(theme) as Record<string, string>;

	it("is emitted from the field", () => {
		expect(
			vars(withGuide('"Classicy Schoolbook 12", serif'))[
				"--apple-guide-body-font"
			],
		).toBe('"Classicy Schoolbook 12", serif');
	});

	it("is the theme's own over its package's", () => {
		expect(
			vars(withGuide('"Geneva", sans-serif'))["--apple-guide-body-font"],
		).toBe('"Geneva", sans-serif');
	});

	// A Platinum custom theme forked before the face existed.
	it("is Platinum's default for a Platinum theme without the field, or with an empty one", () => {
		for (const theme of [withGuide(undefined), withGuide("")]) {
			expect(classicyThemeAppleGuideBody(theme)).toBe(
				'"Classicy Schoolbook 12", serif',
			);
			expect(vars(theme)["--apple-guide-body-font"]).toBe(
				'"Classicy Schoolbook 12", serif',
			);
		}
	});

	// A package that names none (System 7) is pinned in ClassicySystem7.test.ts.
	it("is not emitted for a theme of a package that is not registered", () => {
		const unregistered = withGuide(undefined, "nonesuch");
		expect(classicyThemeAppleGuideBody(unregistered)).toBeUndefined();
		expect(vars(unregistered)).not.toHaveProperty("--apple-guide-body-font");
	});

	it("is a theme file's optional field", () => {
		expect(
			ClassicyThemeSchema.parse(withGuide('"Classicy Schoolbook 12", serif'))
				.typography.appleGuideBody,
		).toBe('"Classicy Schoolbook 12", serif');
		expect(
			ClassicyThemeSchema.parse(withGuide(undefined)).typography,
		).not.toHaveProperty("appleGuideBody");
		expect(
			ClassicyThemeSchema.safeParse(withGuide("x; } body { color: red"))
				.success,
		).toBe(false);
	});

	// A package measurement `appleGuide.bodyFont` (the `appleGuide` knobs'
	// namespace) would make it a length where a font family is read.
	it("is a reserved theme variable", () => {
		expect(isReservedClassicyThemeVar("--apple-guide-body-font")).toBe(true);
	});
});
