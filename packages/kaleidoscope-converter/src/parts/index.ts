import type { ConvertPart, ElementRow } from "../parts.ts";
import { convertProgress, PROGRESS_ROWS } from "./progress.ts";
import { convertScrollBars, SCROLL_BAR_ROWS } from "./scrollBars.ts";
import { convertSliders, SLIDER_ROWS } from "./sliders.ts";
import { convertWindows } from "./windows.ts";

/**
 * Every converter, in the order of the report. `rows` are the parts to report
 * as not converted when the converter throws; the windows look after their own.
 */
export const PARTS: readonly {
	rows: readonly ElementRow[];
	convert: ConvertPart;
}[] = [
	{ rows: [], convert: convertWindows },
	{ rows: SCROLL_BAR_ROWS, convert: convertScrollBars },
	{ rows: SLIDER_ROWS, convert: convertSliders },
	{ rows: PROGRESS_ROWS, convert: convertProgress },
];
