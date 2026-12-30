import type { ChromeElement } from "@khawkins98/scriptoscope";
import type { WindowKind } from "./emit/frameCss.ts";
import type { ArtStore, Rules } from "./emit/sheet.ts";
import type { Image } from "./pixels.ts";
import type { SchemeSource } from "./read.ts";
import type { PartReport } from "./report.ts";
import { POPUP_TYPE } from "./sample.ts";

/** A window of the part table. */
export interface WindowRow {
	part: string;
	/** The scheme's window type, as Scriptoscope names it. */
	windowType: string;
	/** The type of the same window rolled up, where it can be. */
	collapsedType: string | null;
	kind: WindowKind;
	/** The resource ids of the grow box's art. */
	growBox: readonly [inactive: number, active: number] | null;
}

/**
 * The pop-up window. It has two grow boxes, whose art is in the window's own
 * (`popupRules`), and Scriptoscope never draws it closed.
 */
export const POPUP_ROW: WindowRow = {
	part: "window.popup",
	windowType: POPUP_TYPE,
	collapsedType: null,
	kind: {
		selector: ".classicyWindow.classicyWindowPopup",
		titleBar: true,
	},
	growBox: null,
};

/** The windows a scheme can draw, in the order of the report. */
export const WINDOW_ROWS: readonly WindowRow[] = [
	{
		part: "window.document",
		windowType: "document-window",
		collapsedType: "collapsed-document-window",
		kind: {
			selector:
				".classicyWindow.classicyWindowDocument:not(.classicyWindowModal)",
			titleBar: true,
		},
		growBox: [-14334, -14333],
	},
	{
		part: "window.movable-modal",
		windowType: "movable-modal",
		collapsedType: null,
		kind: {
			selector:
				".classicyWindow.classicyWindowModal:not(.classicyWindowModalFixed, .classicyAlertMovableWindow)",
			titleBar: true,
		},
		growBox: [-14310, -14309],
	},
	{
		part: "window.dialog",
		windowType: "dialog",
		collapsedType: null,
		kind: {
			selector:
				".classicyWindow.classicyWindowModal.classicyWindowModalFixed:not(.classicyWindowRed)",
			titleBar: false,
		},
		growBox: null,
	},
	{
		part: "window.alert",
		windowType: "alert",
		collapsedType: null,
		kind: {
			selector:
				".classicyWindow.classicyWindowModal.classicyWindowModalFixed.classicyWindowRed",
			titleBar: false,
		},
		growBox: null,
	},
	{
		part: "window.movable-alert",
		windowType: "movable-alert",
		collapsedType: null,
		kind: {
			selector:
				".classicyWindow.classicyWindowModal.classicyAlertMovableWindow",
			titleBar: true,
		},
		growBox: null,
	},
	{
		part: "window.utility-titled",
		windowType: "titled-utility-window",
		collapsedType: "collapsed-titled-utility",
		kind: {
			selector:
				".classicyWindow.classicyWindowUtility.classicyWindowUtilityTitled:not(.classicyWindowUtilitySide)",
			titleBar: true,
		},
		growBox: [-14302, -14301],
	},
	{
		part: "window.utility-untitled",
		windowType: "no-title-utility-window",
		collapsedType: "collapsed-no-title-utility",
		kind: {
			selector:
				".classicyWindow.classicyWindowUtility:not(.classicyWindowUtilityTitled):not(.classicyWindowUtilitySide)",
			titleBar: true,
		},
		growBox: [-14286, -14285],
	},
	{
		part: "window.utility-side",
		windowType: "side-floating-utility-window",
		collapsedType: "collapsed-side-utility",
		kind: {
			selector:
				".classicyWindow.classicyWindowUtility.classicyWindowUtilitySide",
			titleBar: true,
			titleSide: "left",
		},
		growBox: [-14294, -14293],
	},
	POPUP_ROW,
];

/**
 * A control, a menu or a set of colors of the part table. Each form is a name
 * and Kaleidoscope's resource id.
 */
export interface ElementRow {
	part: string;
	forms: Readonly<Record<string, number>>;
	/** Forms that Classicy does not draw. */
	unused: Readonly<Record<string, number>>;
}

/** The scheme's art for one form, and its record. */
export interface Form {
	image: Image;
	element: ChromeElement;
}

/** A row's forms by name, `null` for each one the scheme lacks. */
export function formsOf(
	source: SchemeSource,
	row: ElementRow,
): Record<string, Form | null> {
	return Object.fromEntries(
		Object.entries(row.forms).map(([form, id]) => {
			const found = source.element(id);
			return [form, found && { image: found.image, element: found.element }];
		}),
	);
}

/** An entry named `<part>#<form>` for each unused form the scheme has. */
export function unusedReports(
	source: SchemeSource,
	row: ElementRow,
): PartReport[] {
	return Object.entries(row.unused)
		.filter(([, id]) => source.element(id))
		.map(([form]) => ({ part: `${row.part}#${form}`, status: "unused" }));
}

/** A converted part, as the page is to draw it. */
export interface PartModel {
	part: string;
	states: readonly string[];
	/** `null` for a state or a size the model does not draw. */
	draw(state: string, width: number, height: number): Image | null;
}

/** The layout keys that a scheme's art sets, by the core's group. */
export interface LayoutOverrides {
	scrollBar?: {
		small?: boolean;
		arrows?: readonly ("single" | "together" | "double")[];
	};
}

/** What the converter of a part, or of several, gives. */
export interface Converted {
	rules: Rules;
	reports: PartReport[];
	models: PartModel[];
	/** The theme's measurements that the scheme's art sets, by family. */
	measurements: Record<string, Record<string, number>>;
	/** The package's layout where it is not Platinum's. */
	layout?: LayoutOverrides;
}

/** The layouts of several parts as one, group by group. */
export function mergeLayouts(converted: readonly Converted[]): LayoutOverrides {
	const merged: LayoutOverrides = {};
	for (const { layout } of converted)
		if (layout?.scrollBar)
			merged.scrollBar = { ...merged.scrollBar, ...layout.scrollBar };
	return merged;
}

/** `scope` is the package's, which starts every selector (`scopeOf`). */
export type ConvertPart = (
	source: SchemeSource,
	scope: string,
	art: ArtStore,
) => Converted | Promise<Converted>;

/** How the reason of a part whose conversion threw begins. */
export const THREW = "could not be converted: ";

/**
 * What `convert` gives. When it throws or rejects, the conversion goes on: each
 * of `parts` is reported as not converted, and keeps Platinum's look.
 */
export async function guarded(
	parts: readonly string[],
	convert: () => Converted | Promise<Converted>,
): Promise<Converted> {
	try {
		return await convert();
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		return {
			rules: { reset: "", scheme: "" },
			reports: parts.map((part) => ({
				part,
				status: "not-converted",
				reason: `${THREW}${message}`,
			})),
			models: [],
			measurements: {},
		};
	}
}
