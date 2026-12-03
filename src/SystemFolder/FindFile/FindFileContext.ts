/**
 * Find File's manifest and reducer (story 0227-815). The Finder's File ▸
 * Find… sends `ClassicyAppFindFileShowFind`, which launches Find File or
 * brings it to the front, its windows in their own order (the Find window
 * reopened only when none is open). The location pop-up's choice is
 * kept (`data.location`), as Mac OS 8.1 kept it across launches; the rows
 * and the results are the open session's, and go when Find File quits.
 */
import { z } from "zod";
import { getClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import {
	focusApp,
	focusWindow,
	openApp,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import type {
	ActionMessage,
	ClassicyStore,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { registerApp } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import {
	getAppWindow,
	listAppWindows,
	updateAppWindow,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";

export const FIND_FILE_APP_ID = "FindFile.app";
export const FIND_FILE_APP_NAME = "Find File";
/** The Find window: the location and the rows. */
export const FIND_FILE_WINDOW_ID = "FindFile.app_find";
/** The results window, Items Found. */
export const FIND_FILE_RESULTS_WINDOW_ID = "FindFile.app_results";
/**
 * `ClassicyAppFindFileShowFind`'s `lookIn` for Windows 98's "My Computer"
 * (every disk): F3 in the Finder's My Computer window. No path starts with
 * a NUL, so it never names a folder.
 */
export const FIND_FILE_LOOK_IN_MY_COMPUTER = "\u0000myComputer";

export const FindFileDataSchema = z.looseObject({
	lookIn: z
		.string()
		.optional()
		.describe(
			"Windows 98's Find: All Files only: the folder the last Show Find asked it to look in (F3 in a folder window, the Start button's Find...), or FIND_FILE_LOOK_IN_MY_COMPUTER (F3 in My Computer), else none; with `lookInSeq`, which each such Show Find advances.",
		),
	lookInSeq: z
		.number()
		.optional()
		.describe(
			"Advanced by every Show Find, so Find: All Files takes `lookIn` (or its default) again.",
		),
	location: z
		.string()
		.optional()
		.describe(
			"The location pop-up's choice: all, local, desktop, selection (the Finder selection) or disk:<name>. Kept across launches, as Mac OS 8.1 kept it, except the Finder selection, which a launch turns to all.",
		),
});

export type FindFileData = z.infer<typeof FindFileDataSchema>;

export const classicyFindFileEventHandler = (
	ds: ClassicyStore,
	action: ActionMessage,
) => {
	const app = ds.System.Manager.Applications.apps[FIND_FILE_APP_ID];
	if (!app) return ds;
	switch (action.type) {
		case "ClassicyAppFindFileShowFind": {
			// Where Windows 98's Find: All Files looks (F3 in a folder window,
			// the Start button's Find...): a folder, else its default. Mac OS
			// 8.1's Find File reads neither, and stores neither.
			if (
				getClassicyAppearanceLayout(ds.System.Manager.Appearance?.packageId)
					.find?.window === "filesOrFolders"
			)
				app.data = {
					...(app.data ?? {}),
					lookIn:
						typeof action.lookIn === "string" && action.lookIn !== ""
							? action.lookIn
							: undefined,
					lookInSeq:
						(typeof app.data?.lookInSeq === "number" ? app.data.lookInSeq : 0) +
						1,
				};
			if (!app.open) {
				// A launch: the Find window opens as Find File mounts it.
				openApp(ds, FIND_FILE_APP_ID, app.name, app.icon);
				break;
			}
			// From the Finder, running with a window open: Find File comes
			// forward with its windows in their own order, the one in front
			// last in front (Items Found when it was), and a closed Find window
			// stays closed, as Mac OS 8.1's ⌘F from the Finder did (Infinite
			// Mac; re-review 2, R2-4). Find File's own Find… (`findWindow`)
			// brings the Find window itself forward, reopened if closed.
			const find = getAppWindow(app, FIND_FILE_WINDOW_ID);
			if (
				!find ||
				(action.findWindow !== true &&
					listAppWindows(app).some((w) => !w.closed))
			) {
				focusApp(ds, FIND_FILE_APP_ID);
				break;
			}
			if (find.closed) {
				updateAppWindow(app, FIND_FILE_WINDOW_ID, {
					closed: false,
					closedThisSession: false,
				});
			}
			focusWindow(ds, FIND_FILE_APP_ID, FIND_FILE_WINDOW_ID);
			break;
		}
		case "ClassicyAppFindFileSetLocation": {
			if (typeof action.location !== "string") break;
			app.data = { ...(app.data ?? {}), location: action.location };
			break;
		}
	}
	return ds;
};

registerApp({
	id: FIND_FILE_APP_ID,
	description:
		"Search the disks for items by name, kind, date, size, label and more, and search the channels the site adds.",
	prefix: "ClassicyAppFindFile",
	handler: classicyFindFileEventHandler,
	actions: {
		ClassicyAppFindFileShowFind: {
			description:
				"Launch Find File, or bring it to the front with its windows in their own order, reopening the Find window when none is open (the Finder's File ▸ Find…).",
			params: z.object({
				findWindow: z
					.boolean()
					.optional()
					.describe(
						"Bring the Find window itself to the front, reopened if it was closed (Find File's own File ▸ Find…).",
					),
				lookIn: z
					.string()
					.optional()
					.describe(
						"Windows 98's Find: All Files: the folder to look in (F3 in a folder window), or FIND_FILE_LOOK_IN_MY_COMPUTER for every disk (F3 in My Computer); absent, its default.",
					),
			}),
		},
		ClassicyAppFindFileSetLocation: {
			description: "Remember the location pop-up's choice.",
			params: z.object({
				location: z
					.string()
					.describe(
						"all, local, desktop, selection (the Finder selection) or disk:<name> (one disk).",
					),
			}),
		},
	},
	state: FindFileDataSchema,
});
