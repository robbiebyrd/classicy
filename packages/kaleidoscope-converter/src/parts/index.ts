import type { ConvertPart, ElementRow } from "../parts.ts";
import { convertMenus, MENU_ROWS } from "./menus.ts";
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
	{ rows: MENU_ROWS, convert: convertMenus },
];
