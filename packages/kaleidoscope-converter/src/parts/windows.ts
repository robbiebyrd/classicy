import { BORROWED_REASON } from "../emit/controlCss.ts";
import {
	checksOf,
	frameRules,
	growBoxRules,
	type WindowKind,
} from "../emit/frameCss.ts";
import { type ArtStore, mergeRules } from "../emit/sheet.ts";
import { drawFrameState } from "../models/drawFrame.ts";
import {
	type FrameState,
	fitWindow,
	orList,
	type WindowModel,
} from "../models/frame.ts";
import {
	type Converted,
	type ConvertPart,
	guarded,
	type PartModel,
	POPUP_ROW,
	WINDOW_ROWS,
	type WindowRow,
} from "../parts.ts";
import { crop } from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import { type PartReport, partReport } from "../report.ts";
import {
	contentSize,
	FRAME_SIZES,
	fixedBoxes,
	sampleAnyWindow,
	type WindowStateName,
} from "../sample.ts";
import {
	checkPopupFrame,
	drawPopupWindow,
	type PopupTab,
	popupReports,
	popupRules,
	popupTabOf,
} from "./popupWindow.ts";

const NO_ART = "the scheme has no art for it";

/** The window keeps Platinum's look. */
const notConverted = (part: string, reason: string): Converted => ({
	rules: { reset: "", scheme: "" },
	reports: [{ part, status: "not-converted", reason }],
	models: [],
	measurements: {},
});

function partModel(
	part: string,
	model: WindowModel,
	{ titleSide }: WindowKind,
): PartModel {
	const { active, collapsed } = model;
	const frames = new Map([
		["active", active],
		["inactive", model.inactive ?? active],
		...(collapsed ? [["collapsed", collapsed.active] as const] : []),
	]);
	return {
		part,
		states: [...frames.keys()],
		draw(state, width, height) {
			const frame = frames.get(state);
			if (!frame) return null;
			// A collapsed window shows no content.
			const [w, h] = contentSize(
				{
					collapsed: state === "collapsed",
					collapses: titleSide === "left" ? "width" : "height",
				},
				width,
				height,
			);
			const drawn = drawFrameState(frame, w, h, FRAME_SIZES.title);
			// The page's window is no wider than the picture it is rolled up to.
			return frame.fixed ? crop(drawn, frame.fixed.at) : drawn;
		},
	};
}

/** A pop-up window, whose tab is as wide as the title of the samples. */
function popupModel(
	active: FrameState,
	inactive: FrameState | null,
	tab: PopupTab,
	inactiveTab: PopupTab | null,
): PartModel {
	return {
		part: POPUP_ROW.part,
		states: ["active", "inactive", "collapsed"],
		draw(state, width, height) {
			const closed = state === "collapsed";
			if (!closed && state !== "active" && state !== "inactive") return null;
			const [frame, own] =
				state === "inactive"
					? [inactive ?? active, inactiveTab ?? tab]
					: [active, tab];
			return drawPopupWindow(
				frame,
				own,
				width,
				height,
				FRAME_SIZES.title,
				closed,
			);
		},
	};
}

/**
 * What a reader is told of the boxes that a window shows though it lacks them:
 * those in a fixed piece of the frame, which Kaleidoscope drew on every window.
 * The rolled up form has pieces of its own, so a box can be fixed in one form
 * only. `null` where there are none.
 */
function fixedBoxesNote(
	source: SchemeSource,
	{ windowType, collapsedType, kind }: WindowRow,
	{ active, collapsed }: WindowModel,
): string | null {
	if (!kind?.titleBar || !active) return null;
	const open = fixedBoxes(source, windowType, false);
	// A window with no form of its own to roll up to keeps the bar it has open.
	// One that rolls up to a picture shows the boxes that are on it, and is rolled
	// up by the collapse box alone.
	const picture = collapsed?.active.fixed && collapsed.active.widgets;
	const shut =
		collapsed && collapsedType
			? fixedBoxes(source, collapsedType, true).filter(
					(role) =>
						!picture ||
						(role !== "collapse" && picture.some((each) => each.role === role)),
				)
			: open;
	const notes = [
		{ boxes: open.filter((role) => shut.includes(role)), when: "" },
		{
			boxes: open.filter((role) => !shut.includes(role)),
			when: " while it is open",
		},
		{
			boxes: shut.filter((role) => !open.includes(role)),
			when: " while it is rolled up",
		},
	]
		.filter(({ boxes }) => boxes.length > 0)
		.map(
			({ boxes, when }) =>
				`a window that lacks its ${orList(boxes)} box shows it all the same${when}: the scheme draws it as part of the title bar`,
		);
	return notes.length > 0 ? notes.join("; ") : null;
}

/**
 * What became of a converted window's grow box, where its row has one. A sprite
 * needs no check.
 */
function growBoxReports(
	{ part, growBox }: WindowRow,
	{ builtIn }: WindowModel,
	{ reason: frameReason }: PartReport,
	source: SchemeSource,
): PartReport[] {
	if (!growBox) return [];
	const box = `${part}.grow-box`;
	const [dimmed, lit] = growBox.map((id) => source.element(id) !== null);
	if (!dimmed && !lit)
		return [{ part: box, status: "not-converted", reason: NO_ART }];
	// Platinum's frame keeps Platinum's grow box.
	if (builtIn)
		return [{ part: box, status: "approximate", reason: frameReason }];
	if (dimmed && lit) return [{ part: box, status: "exact" }];
	const reason = lit
		? BORROWED_REASON("inactive", "active")
		: BORROWED_REASON("active", "inactive");
	return [{ part: box, status: "approximate", reason }];
}

function convertWindow(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
	row: WindowRow,
): Converted {
	const { part, windowType, collapsedType, kind } = row;
	const noArt = () => notConverted(part, NO_ART);
	if (!source.loaded.manifest.windowTypes[windowType]) return noArt();

	const model = fitWindow(source, windowType, collapsedType);
	// A type that the scheme names and draws in no state.
	if (!model.active && !model.builtIn) return noArt();
	const report = partReport(part, checksOf(model, kind));
	const note = fixedBoxesNote(source, row, model);
	const noted = note
		? { ...report, reason: [report.reason, note].filter(Boolean).join("; ") }
		: report;
	return {
		rules: mergeRules([
			frameRules(model, scope, kind, art),
			growBoxRules(row, model, source, scope, art),
		]),
		reports: [noted, ...growBoxReports(row, model, report, source)],
		// Kaleidoscope's built-in frame is Platinum's here: no model draws it.
		models: model.builtIn ? [] : [partModel(part, model, kind)],
		measurements: {},
	};
}

const POPUP_PARTS = [POPUP_ROW.part, `${POPUP_ROW.part}.grow-box`];

/** The pop-up window: a frame with a tab on it, and two grow boxes. */
function convertPopup(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
): Converted {
	const { windowType } = POPUP_ROW;
	const model = fitWindow(source, windowType, null, checkPopupFrame);
	if (!model.active && !model.builtIn) {
		const [frame, boxes] = POPUP_PARTS.map((each) =>
			notConverted(each, NO_ART),
		);
		return { ...frame, reports: [...frame.reports, ...boxes.reports] };
	}
	const tabOf = (state: WindowStateName) => {
		const sampled = sampleAnyWindow(source, windowType, state, false);
		return sampled && "samples" in sampled ? popupTabOf(sampled.samples) : null;
	};
	const tabs = { active: tabOf("active"), inactive: tabOf("inactive") };
	const tab = tabs.active ?? tabs.inactive;
	return {
		rules: popupRules(model, tabs, source, scope, art),
		reports: popupReports(model, tabs, source),
		// Platinum's tab is no model's.
		models:
			model.active && tab
				? [popupModel(model.active, model.inactive, tab, tabs.inactive)]
				: [],
		measurements: {},
	};
}

/** The scheme's window frames. One that fails does not stop the others. */
export const convertWindows: ConvertPart = async (source, scope, art) => {
	const converted: Converted[] = [];
	for (const row of WINDOW_ROWS)
		converted.push(
			row === POPUP_ROW
				? await guarded(POPUP_PARTS, () => convertPopup(source, scope, art))
				: await guarded([row.part], () =>
						convertWindow(source, scope, art, row),
					),
		);
	return {
		rules: mergeRules(converted.map(({ rules }) => rules)),
		reports: converted.flatMap(({ reports }) => reports),
		models: converted.flatMap(({ models }) => models),
		measurements: {},
	};
};
