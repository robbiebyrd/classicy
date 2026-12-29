import { BORROWED_REASON } from "../emit/controlCss.ts";
import {
	checksOf,
	frameRules,
	growBoxRules,
	type WindowKind,
} from "../emit/frameCss.ts";
import { type ArtStore, mergeRules } from "../emit/sheet.ts";
import { drawFrameState } from "../models/drawFrame.ts";
import { fitWindow, type WindowModel } from "../models/frame.ts";
import {
	type Converted,
	type ConvertPart,
	guarded,
	type PartModel,
	WINDOW_ROWS,
	type WindowRow,
} from "../parts.ts";
import type { SchemeSource } from "../read.ts";
import { type PartReport, partReport } from "../report.ts";
import { contentSize, FRAME_SIZES } from "../sample.ts";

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
			return drawFrameState(frame, w, h, FRAME_SIZES.title);
		},
	};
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
	if (!kind) return notConverted(part, "Classicy has no such window");

	const model = fitWindow(source, windowType, collapsedType);
	// A type that the scheme names and draws in no state.
	if (!model.active && !model.builtIn) return noArt();
	const report = partReport(part, checksOf(model, kind));
	return {
		rules: mergeRules([
			frameRules(model, scope, kind, art),
			growBoxRules(row, model, source, scope, art),
		]),
		reports: [report, ...growBoxReports(row, model, report, source)],
		// Kaleidoscope's built-in frame is Platinum's here: no model draws it.
		models: model.builtIn ? [] : [partModel(part, model, kind)],
		measurements: {},
	};
}

/** The scheme's window frames. One that fails does not stop the others. */
export const convertWindows: ConvertPart = async (source, scope, art) => {
	const converted: Converted[] = [];
	for (const row of WINDOW_ROWS)
		converted.push(
			await guarded([row.part], () => convertWindow(source, scope, art, row)),
		);
	return {
		rules: mergeRules(converted.map(({ rules }) => rules)),
		reports: converted.flatMap(({ reports }) => reports),
		models: converted.flatMap(({ models }) => models),
		measurements: {},
	};
};
