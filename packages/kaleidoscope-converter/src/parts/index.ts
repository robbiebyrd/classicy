import type { ConvertPart, ElementRow } from "../parts.ts";
import { convertScrollBars, SCROLL_BAR_ROWS } from "./scrollBars.ts";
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
];
