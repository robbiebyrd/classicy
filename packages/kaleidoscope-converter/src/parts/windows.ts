import { checksOf, frameRules } from "../emit/frameCss.ts";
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
import { partReport } from "../report.ts";
import { FRAME_SIZES } from "../sample.ts";

/** The window keeps Platinum's look. */
const notConverted = (part: string, reason: string): Converted => ({
	rules: { reset: "", scheme: "" },
	reports: [{ part, status: "not-converted", reason }],
	models: [],
	measurements: {},
});

function partModel(part: string, model: WindowModel): PartModel {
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
			const contentHeight = state === "collapsed" ? 0 : height;
			return drawFrameState(frame, width, contentHeight, FRAME_SIZES.title);
		},
	};
}

function convertWindow(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
	{ part, windowType, collapsedType, kind }: WindowRow,
): Converted {
	const noArt = () => notConverted(part, "the scheme has no art for it");
	if (!source.loaded.manifest.windowTypes[windowType]) return noArt();
	if (!kind) return notConverted(part, "Classicy has no such window");

	const model = fitWindow(source, windowType, collapsedType);
	// A type that the scheme names and draws in no state.
	if (!model.active && !model.builtIn) return noArt();
	return {
		rules: frameRules(model, scope, kind, art),
		reports: [partReport(part, checksOf(model, kind))],
		// Kaleidoscope's built-in frame is Platinum's here: no model draws it.
		models: model.builtIn ? [] : [partModel(part, model)],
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
