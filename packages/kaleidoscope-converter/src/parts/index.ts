import type { ConvertPart, ElementRow } from "../parts.ts";
import { BUTTON_ROWS, convertButtons } from "./buttons.ts";
import { convertMenus, MENU_ROWS } from "./menus.ts";
import { convertProgress, PROGRESS_ROWS } from "./progress.ts";
import { convertScrollBars, SCROLL_BAR_ROWS } from "./scrollBars.ts";
import { convertSliders, SLIDER_ROWS } from "./sliders.ts";
import { convertSmallControls, SMALL_CONTROL_ROWS } from "./smallControls.ts";
import { convertTabsAndLists, TAB_AND_LIST_ROWS } from "./tabsAndLists.ts";
import { convertWindows } from "./windows.ts";
import { convertZoomBoxes, ZOOM_BOX_ROWS } from "./zoomBoxes.ts";

/**
 * Every converter, in the order of the report. `rows` are the parts to report
 * as not converted when the converter throws; the windows look after their own.
 */
export const PARTS: readonly {
	rows: readonly ElementRow[];
	convert: ConvertPart;
}[] = [
	{ rows: [], convert: convertWindows },
	{ rows: ZOOM_BOX_ROWS, convert: convertZoomBoxes },
	{ rows: BUTTON_ROWS, convert: convertButtons },
	{ rows: SMALL_CONTROL_ROWS, convert: convertSmallControls },
	{ rows: SCROLL_BAR_ROWS, convert: convertScrollBars },
	{ rows: SLIDER_ROWS, convert: convertSliders },
	{ rows: PROGRESS_ROWS, convert: convertProgress },
	{ rows: TAB_AND_LIST_ROWS, convert: convertTabsAndLists },
	{ rows: MENU_ROWS, convert: convertMenus },
];
