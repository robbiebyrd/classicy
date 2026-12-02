import { z } from "zod";
import {
	hasFinderFile,
	hasPath,
	hasPaths,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates";
import {
	type ClassicyActionTrust,
	checkClassicyActionTrust,
	classicyActionTrustOf,
	isActionTrustPermitted,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust";
import {
	focusWindow,
	markAppFocused,
	openApp,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import type {
	ActionMessage,
	ClassicyStore,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { dispatchToPlugin } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	parseAppData,
	registerApp,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import {
	classicyGenericOpenFileType,
	resolveClassicyAppOpenFileType,
	routeClassicyAppOpenFile,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppOpenFileRouting";
import {
	getAppWindow,
	removeAppWindow,
	setAppWindow,
	updateAppWindow,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { MoviePlayerAppInfo } from "@/SystemFolder/QuickTime/MoviePlayer/MoviePlayerUtils";
import { isClassicyAppMounted } from "@/SystemFolder/SystemResources/App/ClassicyMountedApps";
import { classicyDesktopEventHandler } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";
import { CLASSICY_DESKTOP_ITEM_ICON_PREFIX } from "@/SystemFolder/SystemResources/File/ClassicyFileMove";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import { followClassicyRecentDocumentMoves } from "@/SystemFolder/SystemResources/RecentItems/ClassicyRecentItems";
import { isValidHttpUrl } from "@/SystemFolder/SystemResources/Utils/urlValidation";

export const FinderViewTypeSchema = z.enum(["icons", "list"]);
export const FinderIconSizeSchema = z.enum(["small", "medium", "large"]);
export const FinderArrangementSchema = z.enum(["none", "grid", "sorted"]);
export const FinderSortKeySchema = z.enum([
	"name",
	"modified",
	"created",
	"size",
	"kind",
	"label",
]);

export const FinderIconViewOptionsSchema = z.object({
	arrangement: FinderArrangementSchema.default("none"),
	keepArrangedBy: FinderSortKeySchema.default("name"),
	iconSize: FinderIconSizeSchema.default("large"),
});

export const FinderListColumnsSchema = z.object({
	modified: z.boolean().default(true),
	created: z.boolean().default(false),
	size: z.boolean().default(true),
	kind: z.boolean().default(true),
	label: z.boolean().default(false),
	comments: z.boolean().default(false),
	version: z.boolean().default(false),
});

export const FinderListViewOptionsSchema = z.object({
	useRelativeDate: z.boolean().default(true),
	calculateFolderSizes: z.boolean().default(false),
	iconSize: FinderIconSizeSchema.default("medium"),
	// Precomputed (not `.default({})`): under Zod 4, a `.default()` value is
	// substituted verbatim when the key is absent from the input, without
	// being re-parsed — so a bare `{}` would skip FinderListColumnsSchema's
	// own per-column defaults instead of filling them in.
	columns: FinderListColumnsSchema.default(FinderListColumnsSchema.parse({})),
});

export const FinderStandardViewsSchema = z.object({
	// Same reasoning as `columns` above, one level up.
	icons: FinderIconViewOptionsSchema.default(
		FinderIconViewOptionsSchema.parse({}),
	),
	list: FinderListViewOptionsSchema.default(
		FinderListViewOptionsSchema.parse({}),
	),
});

/**
 * A folder window's list columns, as the user left them (Mac OS 8.5 keeps
 * them per window; the 8.5 audit's F6 and F8): their order by column id and
 * their widths in px. View ▸ Reset Column Positions forgets them.
 */
export const FinderFolderColumnsSchema = z.object({
	order: z
		.array(z.string())
		.max(32)
		.optional()
		.describe("The list's columns by id, left to right."),
	widths: z
		.record(z.string(), z.number().finite().min(1).max(4096))
		.optional()
		.describe("Each column's width in px, by id."),
});
export type FinderFolderColumns = z.infer<typeof FinderFolderColumnsSchema>;

export type FinderViewType = z.infer<typeof FinderViewTypeSchema>;
export type FinderIconSize = z.infer<typeof FinderIconSizeSchema>;
export type FinderArrangement = z.infer<typeof FinderArrangementSchema>;
export type FinderSortKey = z.infer<typeof FinderSortKeySchema>;
export type FinderIconViewOptions = z.infer<typeof FinderIconViewOptionsSchema>;
export type FinderListViewOptions = z.infer<typeof FinderListViewOptionsSchema>;
export type FinderStandardViews = z.infer<typeof FinderStandardViewsSchema>;

export const FINDER_PREFERENCES_WINDOW_ID = "finder_preferences";

/**
 * Standard-view options with every default filled in. Parsing rather than
 * spreading means a partially-written or hand-edited persisted value still
 * yields a complete, valid object instead of `undefined` holes reaching the
 * view components.
 */
export const resolveStandardViews = (data: FinderData): FinderStandardViews => {
	const parsed = FinderStandardViewsSchema.safeParse(data.standardViews ?? {});
	return parsed.success ? parsed.data : FinderStandardViewsSchema.parse({});
};

export const FinderDataSchema = z.looseObject({
	openPaths: z
		.array(z.string())
		.optional()
		.describe("Folder paths with an open Finder window, in open order."),
	showAboutThisComputer: z
		.boolean()
		.optional()
		.describe("Whether the About This Computer window is open."),
	showPreferences: z
		.boolean()
		.optional()
		.describe("Whether the Finder Preferences window is open."),
	standardViews: FinderStandardViewsSchema.optional().describe(
		"Default view options applied to folders using standard views.",
	),
	folderViews: z
		.record(z.string(), FinderViewTypeSchema)
		.optional()
		.describe(
			"Explicit per-folder view type. A path absent from this map follows the standard views.",
		),
	folderColumns: z
		.record(z.string(), FinderFolderColumnsSchema)
		.optional()
		.describe(
			"Each folder window's list columns as the user left them (Mac OS 8.5): their order and widths. A folder absent from it shows the default layout.",
		),
	reveal: z
		.object({ path: z.string(), seq: z.number() })
		.optional()
		.describe(
			"Session only: the item the Finder last revealed (Find File's Open Enclosing Folder). Its folder's window selects it whenever `seq` changes.",
		),
	openWith: z
		.object({
			path: z.string(),
			kind: z
				.string()
				.optional()
				.describe(
					"The document's kind, `<type>|<creator>`: the choice made is remembered under it.",
				),
			selected: z
				.string()
				.optional()
				.describe(
					"The application remembered for that kind, still offered: the dialog opens with it selected.",
				),
			finderAlert: z
				.boolean()
				.optional()
				.describe(
					"Automatic document translation is off: the Finder's own stop alert, not Easy Open's dialog.",
				),
		})
		.optional()
		.describe(
			"Session only: a document no application opens, for which the Finder asks which application to open it with (Mac OS 8.1's Easy Open dialog), until the user opens it or cancels.",
		),
	openWithChoices: z
		.record(z.string(), z.string())
		.optional()
		.describe(
			"Mac OS Easy Open's preferences: the application chosen in its dialog for each kind of document, by `<type>|<creator>`. The next document of that kind opens in it without asking while it is offered. Delete Preferences… forgets them.",
		),
	openWithAlwaysAsk: z
		.boolean()
		.optional()
		.describe(
			"Mac OS Easy Open's 'Always show dialog box' (default false): ask even for a kind with a remembered application, which the dialog then selects.",
		),
	openWithAutoPick: z
		.boolean()
		.optional()
		.describe(
			"Mac OS Easy Open's 'Auto pick if only 1 choice' (default true): open a document at once in the one application that can open it.",
		),
	openWithTranslation: z
		.boolean()
		.optional()
		.describe(
			"Mac OS Easy Open's 'Automatic document translation' (default true, On). Off, the Finder says a document no application opens could not be opened, in its own stop alert, as Mac OS 8.1 does with Easy Open off.",
		),
});

export type FinderData = z.infer<typeof FinderDataSchema>;

export const FINDER_ABOUT_THIS_COMPUTER_WINDOW_ID =
	"finder_about_this_computer";

/** @deprecated Use `parseAppData<FinderData>("Finder.app", d)` — kept for existing consumers and tests. */
export function isFinderData(d: Record<string, unknown>): d is FinderData {
	return FinderDataSchema.safeParse(d).success;
}

/** The `{ from, to }` pairs of a `ClassicyAppFinderPathsMoved`, validated. */
const readPathMoves = (
	action: ActionMessage,
): { from: string; to: string }[] =>
	Array.isArray(action.moves)
		? action.moves.filter(
				(m): m is { from: string; to: string } =>
					typeof m === "object" &&
					m !== null &&
					typeof (m as { from?: unknown }).from === "string" &&
					typeof (m as { to?: unknown }).to === "string" &&
					(m as { from: string }).from !== "",
			)
		: [];

/**
 * Whether the Finder can hand a document to `appId` through its open-with
 * routing (`routeClassicyAppOpenFile`): an application other than the Finder
 * whose manifest declares its own `<prefix>OpenFile`, or that registered the
 * file types it opens (`handlesFileTypes`, SimpleText's way: its opens reach
 * the generic queue, which it draws). Those are the choices of the Easy Open
 * dialog (`data.openWith`).
 */
export const classicyFinderCanOpenWith = (
	ds: ClassicyStore,
	appId: string,
): boolean => {
	if (appId === "Finder.app") return false;
	const app = ds.System.Manager.Applications.apps[appId];
	if (!app) return false;
	return (
		resolveClassicyAppOpenFileType(appId) !== undefined ||
		(app.handlesFileTypes?.length ?? 0) > 0
	);
};

/**
 * The applications Easy Open offers for a document, by id: every mounted
 * one (`isClassicyAppMounted`) the Finder can hand a document
 * (`classicyFinderCanOpenWith`), in the store's order. Its dialog lists them
 * by display name.
 */
export const classicyFinderOpenWithOffered = (ds: ClassicyStore): string[] =>
	Object.keys(ds.System.Manager.Applications.apps).filter(
		(id) => isClassicyAppMounted(id) && classicyFinderCanOpenWith(ds, id),
	);

/**
 * A document's kind, as Mac OS Easy Open remembers a choice: its type and
 * creator, `<type>|<creator>` (an empty creator when it has none), so a copy
 * of a document is the same kind (Mac OS 8.1: a duplicate went straight to
 * the application chosen for the original).
 */
export const classicyEasyOpenKind = (file: {
	_type?: unknown;
	_creator?: unknown;
}): string =>
	`${typeof file._type === "string" ? file._type : ""}|${typeof file._creator === "string" ? file._creator : ""}`;

/** Mac OS Easy Open's settings, its control panel's, with Mac OS 8.1's defaults. */
export interface ClassicyEasyOpenSettings {
	/** Automatic document translation (On). */
	translation: boolean;
	/** Always show dialog box (off). */
	alwaysAsk: boolean;
	/** Auto pick if only 1 choice (on). */
	autoPick: boolean;
	/** The application chosen for each kind of document. */
	choices: Record<string, string>;
}

/** The Finder's Easy Open settings, each absent one at its 8.1 default. */
export const classicyEasyOpenSettings = (
	data: FinderData,
): ClassicyEasyOpenSettings => ({
	translation: data.openWithTranslation !== false,
	alwaysAsk: data.openWithAlwaysAsk === true,
	autoPick: data.openWithAutoPick !== false,
	choices: data.openWithChoices ?? {},
});

/** The Easy Open settings a `ClassicyAppFinderSetEasyOpenOption` may set. */
const EASY_OPEN_OPTIONS = {
	translation: "openWithTranslation",
	alwaysAsk: "openWithAlwaysAsk",
	autoPick: "openWithAutoPick",
} as const;

/**
 * Whether an open under `trust` may reach `appId` without the user: its
 * routed OpenFile type is permitted (always, trusted). An untrusted open
 * the routing would refuse asks instead, so nothing opens without the user.
 */
const openWithPermitted = (
	ds: ClassicyStore,
	appId: string,
	trust: ClassicyActionTrust,
): boolean => {
	const app = ds.System.Manager.Applications.apps[appId];
	if (!app) return false;
	const type =
		resolveClassicyAppOpenFileType(appId) ??
		classicyGenericOpenFileType(app.name);
	return isActionTrustPermitted(classicyActionTrustOf(trust), type);
};

/** Whether the Finder window for `path` is open (its record not closed). */
const isFinderWindowOpen = (ds: ClassicyStore, path: string): boolean => {
	const win = getAppWindow(
		ds.System.Manager.Applications.apps["Finder.app"],
		path,
	);
	return !!win && !win.closed;
};

/**
 * Put the Finder in front with `path`'s window focused: at once when the
 * window is open, expanded if it was collapsed (Mac OS 8.1 opens a collapsed
 * window's folder expanded); otherwise the window mounts (or reopens as it
 * mounts) in the front app with none of its windows focused, so it takes
 * the focus.
 */
const bringFinderWindowForward = (ds: ClassicyStore, path: string) => {
	const appId = "Finder.app";
	const app = ds.System.Manager.Applications.apps[appId];
	if (isFinderWindowOpen(ds, path)) {
		if (getAppWindow(app, path)?.collapsed) {
			updateAppWindow(app, path, { collapsed: false });
		}
		focusWindow(ds, appId, path);
	} else {
		markAppFocused(ds, appId);
	}
};

export const classicyFinderEventHandler = (
	ds: ClassicyStore,
	action: ActionMessage,
	trust: ClassicyActionTrust,
) => {
	const appId = "Finder.app";
	if (!ds.System.Manager.Applications.apps[appId]) return ds;
	const raw = ds.System.Manager.Applications.apps[appId].data ?? {};
	let appData: FinderData = parseAppData<FinderData>(appId, raw) ?? { ...raw };

	switch (action.type) {
		case "ClassicyAppFinderOpenFolder": {
			if (!hasPath(action)) break;
			appData = {
				...appData,
				openPaths: Array.from(
					new Set([...(appData.openPaths ?? []), action.path]),
				),
			};
			// Opening a folder whose window is open brings that window to the
			// front, expanded, as Mac OS 8.1's Finder does from its icon
			// (Infinite Mac; found during the feature-review integration);
			// `focus` brings the Finder forward for a window not open yet too.
			if (action.focus === true || isFinderWindowOpen(ds, action.path))
				bringFinderWindowForward(ds, action.path);
			break;
		}
		case "ClassicyAppFinderOpenFolders": {
			if (!hasPaths(action)) break;
			const existing = appData.openPaths ?? [];
			appData = {
				...appData,
				openPaths: Array.from(
					new Set([...existing, ...(action.paths as string[])]),
				),
			};
			break;
		}
		case "ClassicyAppFinderCloseFolder": {
			if (!hasPath(action)) break;
			const existing = appData.openPaths ?? [];
			appData = {
				...appData,
				openPaths: existing.filter((p: string) => p !== action.path),
			};
			// A reveal belongs to the window it was shown in: reopened later
			// by hand, the folder selects nothing.
			const revealed = appData.reveal?.path;
			if (
				revealed !== undefined &&
				revealed.slice(0, revealed.lastIndexOf(":")) === action.path
			) {
				const { reveal: _gone, ...rest } = appData;
				appData = rest;
			}

			// Sync the window closed state so the desktop icon doesn't show as open
			updateAppWindow(ds.System.Manager.Applications.apps[appId], action.path, {
				closed: true,
				focused: false,
			});
			break;
		}
		case "ClassicyAppFinderAboutThisComputerOpen": {
			appData = { ...appData, showAboutThisComputer: true };
			// Focus explicitly: the ClassicyWindowOpen handler only focuses
			// brand-new windows, and this window persists as closed after its
			// first open. On first open (no entry yet) this focuses Finder and
			// the window registration focuses the window itself.
			ds = focusWindow(ds, appId, FINDER_ABOUT_THIS_COMPUTER_WINDOW_ID);
			break;
		}
		case "ClassicyAppFinderAboutThisComputerClose": {
			appData = { ...appData, showAboutThisComputer: false };
			break;
		}
		case "ClassicyAppFinderPreferencesOpen": {
			appData = { ...appData, showPreferences: true };
			// Same reason as AboutThisComputer above: this window persists as
			// closed after its first open, so ClassicyWindowOpen will not focus
			// it again and it would render behind its siblings forever.
			ds = focusWindow(ds, appId, FINDER_PREFERENCES_WINDOW_ID);
			break;
		}
		case "ClassicyAppFinderPreferencesClose": {
			appData = { ...appData, showPreferences: false };
			break;
		}
		case "ClassicyAppFinderSetStandardViewOption": {
			const { view, option, value } = action as {
				view?: unknown;
				option?: unknown;
				value?: unknown;
			};
			if (view !== "icons" && view !== "list") break;
			if (typeof option !== "string") break;

			const parts = option.split(".");
			// One level of nesting only — `columns.created`, never deeper.
			if (parts.length > 2) break;

			const current = resolveStandardViews(appData);
			const viewOptions = current[view] as Record<string, unknown>;

			let nextViewOptions: Record<string, unknown>;
			if (parts.length === 1) {
				nextViewOptions = { ...viewOptions, [parts[0]]: value };
			} else {
				const nested = viewOptions[parts[0]];
				if (typeof nested !== "object" || nested === null) break;
				nextViewOptions = {
					...viewOptions,
					[parts[0]]: {
						...(nested as Record<string, unknown>),
						[parts[1]]: value,
					},
				};
			}

			// Validate the merged result, so a bad path or value is rejected
			// rather than written and then read back as garbage.
			const candidate = { ...current, [view]: nextViewOptions };
			const parsed = FinderStandardViewsSchema.safeParse(candidate);
			if (!parsed.success) break;
			appData = { ...appData, standardViews: parsed.data };
			break;
		}
		case "ClassicyAppFinderSetFolderView": {
			if (!hasPath(action)) break;
			const viewType = (action as { viewType?: unknown }).viewType;
			if (viewType !== "icons" && viewType !== "list") break;
			appData = {
				...appData,
				folderViews: {
					...(appData.folderViews ?? {}),
					[action.path]: viewType,
				},
			};
			break;
		}
		case "ClassicyAppFinderSetFolderColumns": {
			// A folder window's list columns resized or moved (Mac OS 8.5).
			if (!hasPath(action)) break;
			const parsed = FinderFolderColumnsSchema.safeParse({
				order: (action as { order?: unknown }).order,
				widths: (action as { widths?: unknown }).widths,
			});
			if (!parsed.success) break;
			appData = {
				...appData,
				folderColumns: {
					...(appData.folderColumns ?? {}),
					[action.path]: parsed.data,
				},
			};
			break;
		}
		case "ClassicyAppFinderResetFolderColumns": {
			// View ▸ Reset Column Positions: the default order and widths.
			if (!hasPath(action) || !appData.folderColumns) break;
			const { [action.path]: _forgotten, ...rest } = appData.folderColumns;
			appData = { ...appData, folderColumns: rest };
			break;
		}
		case "ClassicyAppFinderPathsMoved": {
			// Items were dragged to a new folder. A moved folder that has a window
			// open (or contains folders that do) keeps its window: the open path,
			// the remembered view type and the window record — position, size,
			// zoom — all follow it to the new path.
			const moves = readPathMoves(action);
			if (moves.length === 0) break;
			// Recent Documents follows them, as the Mac's aliases did.
			ds = followClassicyRecentDocumentMoves(ds, moves);
			const rename = (p: string): string => {
				for (const { from, to } of moves) {
					if (p === from) return to;
					if (p.startsWith(`${from}:`)) return to + p.slice(from.length);
				}
				return p;
			};
			const app = ds.System.Manager.Applications.apps[appId];
			for (const oldPath of appData.openPaths ?? []) {
				const newPath = rename(oldPath);
				if (newPath === oldPath) continue;
				const record = getAppWindow(app, oldPath);
				if (record) {
					removeAppWindow(app, oldPath);
					setAppWindow(app, { ...record, id: newPath });
				}
			}
			appData = {
				...appData,
				...(appData.openPaths
					? { openPaths: appData.openPaths.map(rename) }
					: {}),
				...(appData.folderViews
					? {
							folderViews: Object.fromEntries(
								Object.entries(appData.folderViews).map(([p, view]) => [
									rename(p),
									view,
								]),
							),
						}
					: {}),
				...(appData.folderColumns
					? {
							folderColumns: Object.fromEntries(
								Object.entries(appData.folderColumns).map(([p, columns]) => [
									rename(p),
									columns,
								]),
							),
						}
					: {}),
			};
			break;
		}
		case "ClassicyAppFinderRevealItem": {
			// Find File's Open Enclosing Folder: the item's folder opens in a
			// Finder window, in front, with the item selected (Mac OS 8.1).
			if (!hasPath(action)) break;
			const iconId = `${CLASSICY_DESKTOP_ITEM_ICON_PREFIX}${action.path}`;
			if (ds.System.Manager.Desktop.icons.some((i) => i.appId === iconId)) {
				// An item on the desktop: the Finder comes forward with its
				// desktop icon selected, and no window opens (8.1).
				markAppFocused(ds, appId);
				ds.System.Manager.Desktop.selectedIcons = [iconId];
				break;
			}
			const cut = action.path.lastIndexOf(":");
			if (cut <= 0) break;
			const folder = action.path.slice(0, cut);
			appData = {
				...appData,
				openPaths: Array.from(new Set([...(appData.openPaths ?? []), folder])),
				reveal: { path: action.path, seq: (appData.reveal?.seq ?? 0) + 1 },
			};
			bringFinderWindowForward(ds, folder);
			break;
		}
		case "ClassicyAppFinderRevealDone": {
			// The folder's window has selected the item: the reveal is spent,
			// so a window mounting again (or reopened) never applies it twice.
			if (
				appData.reveal !== undefined &&
				typeof action.seq === "number" &&
				appData.reveal.seq === action.seq
			) {
				const { reveal: _gone, ...rest } = appData;
				appData = rest;
			}
			break;
		}
		case "ClassicyAppFinderOpenWith": {
			// The Easy Open dialog's Open: the document opens in the chosen
			// application, through the open-with routing, under this action's
			// trust (the dialog dispatches it trusted, a user's choice).
			if (!hasPath(action)) break;
			const asked =
				appData.openWith?.path === action.path ? appData.openWith : undefined;
			if (asked !== undefined) {
				const { openWith: _answered, ...rest } = appData;
				appData = rest;
			}
			const chosenId =
				typeof action.app === "object" &&
				action.app !== null &&
				typeof (action.app as { id?: unknown }).id === "string"
					? (action.app as { id: string }).id
					: undefined;
			if (chosenId === undefined || !classicyFinderCanOpenWith(ds, chosenId)) {
				classicyLog(
					"warn",
					"ClassicyFinder",
					"open with: not an application that opens documents",
					{ app: chosenId, path: action.path },
				);
				break;
			}
			// Easy Open remembers the choice for the document's kind (Mac OS
			// 8.1: the next open of that kind went straight to it).
			if (asked?.kind !== undefined) {
				appData = {
					...appData,
					openWithChoices: {
						...(appData.openWithChoices ?? {}),
						[asked.kind]: chosenId,
					},
				};
			}
			ds.System.Manager.Applications.apps[appId].data = { ...appData };
			return routeClassicyAppOpenFile(
				ds,
				ds.System.Manager.Applications.apps[chosenId],
				action.path,
				trust,
			);
		}
		case "ClassicyAppFinderOpenWithCancel": {
			// The Easy Open dialog's Cancel: nothing opens, the Finder stays
			// in front (8.1).
			if (appData.openWith !== undefined) {
				const { openWith: _canceled, ...rest } = appData;
				appData = rest;
			}
			break;
		}
		case "ClassicyAppFinderSetEasyOpenOption": {
			// Mac OS Easy Open's control panel: Automatic document
			// translation, Always show dialog box, Auto pick if only 1 choice.
			const option = action.option;
			if (
				typeof option !== "string" ||
				!Object.hasOwn(EASY_OPEN_OPTIONS, option) ||
				typeof action.value !== "boolean"
			)
				break;
			appData = {
				...appData,
				[EASY_OPEN_OPTIONS[option as keyof typeof EASY_OPEN_OPTIONS]]:
					action.value,
			};
			break;
		}
		case "ClassicyAppFinderDeleteEasyOpenPreferences": {
			// Its Delete Preferences…: every remembered choice is forgotten,
			// so each kind asks again (Mac OS 8.1).
			if (appData.openWithChoices !== undefined) {
				const { openWithChoices: _forgotten, ...rest } = appData;
				appData = rest;
			}
			break;
		}
		case "ClassicyAppFinderEmptyTrash": {
			// TODO: What will this do?
			break;
		}
		case "ClassicyAppFinderOpenFile": {
			const file = hasFinderFile(action) ? action.file : undefined;
			// A folder or a disk (the Trash too, a `_system` folder) opens in
			// its Finder window, in front, as `ClassicyAppFinderOpenFolder`
			// opens it; the system-file alert below is for files (finding 28,
			// C7: the real Trash entry got the alert).
			if (
				file &&
				hasPath(action) &&
				(file._type === ClassicyFileSystemEntryFileType.Directory ||
					file._type === ClassicyFileSystemEntryFileType.Drive)
			) {
				ds.System.Manager.Applications.apps[appId].data = {
					...appData,
					openPaths: Array.from(
						new Set([...(appData.openPaths ?? []), action.path]),
					),
				};
				bringFinderWindowForward(ds, action.path);
				return ds;
			}
			if (file?._system) {
				ds.System.Manager.Desktop.errorDialog = {
					message:
						"This file is used by the system software. It cannot be opened.",
					finder: true,
				};
				return ds;
			}
			if (file?._type === ClassicyFileSystemEntryFileType.Extension) {
				// Mac OS 8 behavior: extensions add functionality at boot and are
				// not openable documents or applications.
				ds.System.Manager.Desktop.errorDialog = {
					title: "Library",
					message:
						"This file adds functionality to your computer. It cannot be opened.",
					finder: true,
				};
				return ds;
			}
			// Legacy QuickTime _creator-based routing
			if (file && file._creator === "QuickTime") {
				let document: unknown;
				try {
					document =
						typeof file._data === "string"
							? JSON.parse(file._data)
							: file._data;
				} catch (error: unknown) {
					classicyLog(
						"warn",
						"ClassicyFinder",
						"failed to parse QuickTime file data",
						{
							error,
							file,
						},
					);
				}
				if (
					typeof document === "object" &&
					document !== null &&
					"url" in document &&
					typeof (document as { url: unknown }).url === "string" &&
					isValidHttpUrl((document as { url: string }).url)
				) {
					// The document hand-off must clear the gate a dispatch of it
					// would, or the app is not opened either. (ClassicyAppOpen is
					// always allowlisted.)
					if (
						!checkClassicyActionTrust(
							trust,
							"ClassicyAppMoviePlayerOpenDocument",
						)
					) {
						return ds;
					}
					// A document open: Movie Player comes forward with only the
					// movie's window, and Recent Documents remembers the file
					// (the movie it names is a URL).
					openApp(
						ds,
						MoviePlayerAppInfo.id,
						MoviePlayerAppInfo.name,
						MoviePlayerAppInfo.icon,
						hasPath(action) ? { document: action.path } : { windows: [] },
					);
					ds = dispatchToPlugin(ds, "ClassicyAppMoviePlayer", {
						type: "ClassicyAppMoviePlayerOpenDocument",
						document: document as { url: string },
					});
				}
			} else if (
				file &&
				file._type === ClassicyFileSystemEntryFileType.AppShortcut
			) {
				// App shortcuts (e.g. the derived Applications folder) open or
				// focus the app named by _creator — same semantics as
				// double-clicking the app's desktop icon.
				const targetAppId =
					typeof file._creator === "string" ? file._creator : undefined;
				const targetApp = targetAppId
					? ds.System.Manager.Applications.apps[targetAppId]
					: undefined;
				if (targetApp) {
					openApp(ds, targetApp.id, targetApp.name, targetApp.icon);
				} else {
					ds.System.Manager.Desktop.errorDialog = {
						message:
							"The application that created this item could not be found.",
						finder: true,
					};
				}
			} else if (
				file &&
				file._type === ClassicyFileSystemEntryFileType.Shortcut
			) {
				// A URL shortcut. Routed explicitly rather than through
				// fileTypeHandlers so the entry's own _openIn decides where it
				// opens — the generic fallback would ignore it.
				if (typeof file._url !== "string" || file._url === "") {
					ds.System.Manager.Desktop.errorDialog = {
						message: "The original item for this shortcut could not be found.",
						finder: true,
					};
					return ds;
				}
				// ClassicyDesktop* is the guarded floor: an untrusted open never
				// reaches it, in any disposition.
				if (!checkClassicyActionTrust(trust, "ClassicyDesktopOpenUrl")) {
					return ds;
				}
				const name = hasPath(action)
					? (action.path.split(":").pop() ?? action.path)
					: file._url;
				ds = classicyDesktopEventHandler(ds, {
					type: "ClassicyDesktopOpenUrl",
					url: file._url,
					disposition: file._openIn,
					title: typeof file._label === "string" ? file._label : name,
				});
			} else if (file && hasPath(action)) {
				const fileType = file._type as ClassicyFileSystemEntryFileType;
				// Route to the default app registered for this file type
				const targetAppId =
					ds.System.Manager.Applications.fileTypeHandlers[fileType];
				const targetApp = targetAppId
					? ds.System.Manager.Applications.apps[targetAppId]
					: undefined;
				if (targetApp && targetApp.id !== appId) {
					// Reduced by the kernel: the app's own OpenFile case
					// when its manifest declares one, else the generic handler;
					// under the trust this open arrived with.
					ds = routeClassicyAppOpenFile(ds, targetApp, action.path, trust);
				} else {
					// No application opens it (the Finder is every type's
					// handler until an application registers one): Mac OS
					// Easy Open answers, as in Mac OS 8.1 (Infinite Mac;
					// finder round 3, finder 2):
					// 1. the application remembered for the document's kind,
					//    while it is offered, unless 'Always show dialog box';
					// 2. else the one application offered, with 'Auto pick if
					//    only 1 choice';
					// 3. else the Finder comes forward and asks, the
					//    remembered application selected. With 'Automatic
					//    document translation' off, the Finder's own alert.
					// An untrusted open that may not reach the application
					// asks too: nothing opens without the user.
					const kind = classicyEasyOpenKind(file);
					const settings = classicyEasyOpenSettings(appData);
					const offered = settings.translation
						? classicyFinderOpenWithOffered(ds)
						: [];
					const remembered = Object.hasOwn(settings.choices, kind)
						? settings.choices[kind]
						: undefined;
					const rememberedOffered =
						remembered !== undefined && offered.includes(remembered);
					const direct =
						rememberedOffered && !settings.alwaysAsk
							? remembered
							: settings.autoPick && offered.length === 1
								? offered[0]
								: undefined;
					if (direct !== undefined && openWithPermitted(ds, direct, trust)) {
						return routeClassicyAppOpenFile(
							ds,
							ds.System.Manager.Applications.apps[direct],
							action.path,
							trust,
						);
					}
					markAppFocused(ds, appId);
					ds.System.Manager.Applications.apps[appId].data = {
						...appData,
						openWith: settings.translation
							? {
									path: action.path,
									kind,
									...(rememberedOffered ? { selected: remembered } : {}),
								}
							: { path: action.path, finderAlert: true },
					};
				}
			}
			// Skip the default data write below — this action does not mutate Finder's appData
			return ds;
		}
	}
	ds.System.Manager.Applications.apps[appId].data = { ...appData };
	return ds;
};

// Self-register so the kernel router can dispatch ClassicyAppFinder* events
// without a hard-wired import. registerApp also records the manifest: action
// and state shapes with written commentary, consumed by balloon help,
// HyperCard discovery, and dev-mode kernel state validation.
registerApp({
	id: "Finder.app",
	description: "The system file browser: desktop, folders, and the Trash.",
	prefix: "ClassicyAppFinder",
	handler: classicyFinderEventHandler,
	actions: {
		ClassicyAppFinderOpenFolder: {
			description:
				"Open a Finder window at the given folder path, or bring it to the front, expanded, when it is open.",
			params: z.object({
				path: z.string().describe("Absolute path of the folder to open."),
				focus: z
					.boolean()
					.optional()
					.describe(
						"Also bring the Finder to the front for a window not open yet, as an open from another application does (a window already open always comes to the front).",
					),
			}),
		},
		ClassicyAppFinderOpenFolders: {
			description: "Open Finder windows for several folder paths at once.",
			params: z.object({
				paths: z
					.array(z.string())
					.describe("Absolute paths of the folders to open."),
			}),
		},
		ClassicyAppFinderCloseFolder: {
			description: "Close the Finder window showing the given folder path.",
			params: z.object({
				path: z.string().describe("Absolute path of the folder to close."),
			}),
		},
		ClassicyAppFinderAboutThisComputerOpen: {
			description: "Open the About This Computer window.",
		},
		ClassicyAppFinderAboutThisComputerClose: {
			description: "Close the About This Computer window.",
		},
		ClassicyAppFinderPreferencesOpen: {
			description: "Open the Finder Preferences window.",
		},
		ClassicyAppFinderPreferencesClose: {
			description: "Close the Finder Preferences window.",
		},
		ClassicyAppFinderSetStandardViewOption: {
			description:
				"Set one standard-view option for the icon or list view. `option` is a dotted path at most one level deep, e.g. `columns.created`.",
			params: z.object({
				view: FinderViewTypeSchema.describe("Which view's options to change."),
				option: z
					.string()
					.describe("Dotted option path within that view, max one level deep."),
				value: z.unknown().describe("New value; validated against the schema."),
			}),
		},
		ClassicyAppFinderSetFolderView: {
			description:
				"Remember an explicit view type for one folder, overriding the standard views.",
			params: z.object({
				path: z.string().describe("Absolute path of the folder."),
				viewType: FinderViewTypeSchema.describe("The view to use for it."),
			}),
		},
		ClassicyAppFinderSetFolderColumns: {
			description:
				"Keep a folder window's list columns as the user left them, Mac OS 8.5's per-window order and widths.",
			params: z.object({
				path: z.string().describe("Absolute path of the folder."),
				order: z
					.array(z.string())
					.optional()
					.describe("The columns by id, left to right."),
				widths: z
					.record(z.string(), z.number())
					.optional()
					.describe("Each column's width in px, by id."),
			}),
		},
		ClassicyAppFinderResetFolderColumns: {
			description:
				"View ▸ Reset Column Positions: forget a folder window's column order and widths, so it shows the default layout.",
			params: z.object({
				path: z.string().describe("Absolute path of the folder."),
			}),
		},
		ClassicyAppFinderPathsMoved: {
			description:
				"Items were moved to another folder (a Finder drag): open windows on moved folders, and their remembered view types, follow them to the new paths. Sent after the move; it does not move anything itself.",
			params: z.object({
				moves: z
					.array(
						z.object({
							from: z.string().describe("Path before the move."),
							to: z.string().describe("Path after the move."),
						}),
					)
					.describe("Each moved item's old and new path."),
			}),
		},
		ClassicyAppFinderRevealItem: {
			description:
				"Open the folder that holds an item in a Finder window, in front, with the item selected (Find File's Open Enclosing Folder).",
			params: z.object({
				path: z.string().describe("Absolute path of the item to reveal."),
			}),
		},
		ClassicyAppFinderRevealDone: {
			description:
				"The folder's window has selected the item a reveal named: forget the reveal (sent by the Finder window).",
			params: z.object({
				seq: z
					.number()
					.describe("The reveal's `seq`, as `data.reveal` holds it."),
			}),
		},
		ClassicyAppFinderOpenWith: {
			description:
				"Open a document no application opens with the application chosen in the Finder's Easy Open dialog, through the open-with routing, and close the dialog; the choice is remembered for the document's kind (`openWithChoices`).",
			params: z.object({
				path: z.string().describe("Absolute path of the document."),
				app: z
					.object({ id: z.string() })
					.describe(
						"The application to open it with: one whose manifest declares its own OpenFile, or that registered the file types it opens.",
					),
			}),
		},
		ClassicyAppFinderOpenWithCancel: {
			description:
				"Close the Finder's Easy Open dialog without opening anything.",
		},
		ClassicyAppFinderSetEasyOpenOption: {
			description:
				"Set one of Mac OS Easy Open's options (its control panel): `translation` (Automatic document translation), `alwaysAsk` (Always show dialog box) or `autoPick` (Auto pick if only 1 choice).",
			params: z.object({
				option: z
					.enum(["translation", "alwaysAsk", "autoPick"])
					.describe("Which option."),
				value: z.boolean().describe("On or off."),
			}),
		},
		ClassicyAppFinderDeleteEasyOpenPreferences: {
			description:
				"Mac OS Easy Open's Delete Preferences…: forget the application chosen for every kind of document, so each asks again.",
		},
		ClassicyAppFinderEmptyTrash: {
			description:
				"Empty the Trash. Guarded route: never reachable by untrusted dispatch.",
		},
		ClassicyAppFinderOpenFile: {
			description:
				"Open a file with its default app, resolved by the entry's file type; a folder or a disk in its Finder window. A document no application opens goes to Mac OS Easy Open: the application remembered for its kind, else the one application offered, else the Finder comes forward with its Easy Open dialog (`data.openWith`).",
			params: z.object({
				file: z
					.looseObject({})
					.describe("The ClassicyFileSystem entry being opened."),
				path: z
					.string()
					.optional()
					.describe("Filesystem path of the entry, when known."),
			}),
		},
	},
	state: FinderDataSchema,
});
