import { z } from "zod";
import { getClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import {
	hasFinderFile,
	hasPath,
	hasPaths,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionPredicates";
import {
	type ClassicyActionTrust,
	checkClassicyActionTrust,
	classicyActionTrustOf,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust";
import {
	focusWindow,
	openApp,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import type {
	ActionMessage,
	ClassicyStore,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	classicyAppEventHandler,
	dispatchToPlugin,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	parseAppData,
	registerApp,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import {
	classicyGenericOpenFileType,
	routeClassicyAppOpenFile,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppOpenFileRouting";
import {
	getAppWindow,
	removeAppWindow,
	setAppWindow,
	updateAppWindow,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { focusClassicyReopenedWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyDocumentReopen";
import {
	CLASSICY_FINDER_CLOSE_SHELL_FOLDER_ACTION,
	CLASSICY_FINDER_OPEN_SHELL_FOLDER_ACTION,
	classicyFinderShellFolderWindowId,
	isClassicyFinderShellFolder,
} from "@/SystemFolder/Finder/FinderShellFolderIds";
import { classicyFinderShowsMyComputer } from "@/SystemFolder/Finder/FinderShellFolders";
import { MoviePlayerAppInfo } from "@/SystemFolder/QuickTime/MoviePlayer/MoviePlayerUtils";
import { classicyDesktopEventHandler } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";
import {
	type ClassicyPropertiesTarget,
	classicyPropertiesKey,
	classicyPropertiesWindowId,
} from "@/SystemFolder/SystemResources/File/ClassicyFileProperties";
import {
	classicyShortcutProblem,
	resolveClassicyFileShortcut,
} from "@/SystemFolder/SystemResources/File/ClassicyFileShortcut";
import { getClassicySharedFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { classicyExtensionControlPanelId } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemExtensions";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import {
	noteClassicyRecentDocument,
	renameClassicyRecentDocuments,
} from "@/SystemFolder/SystemResources/File/ClassicyRecentDocuments.internal";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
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
	confirmDelete: z
		.object({
			paths: z.array(z.string()),
			trust: z.enum(["trusted", "untrusted"]),
		})
		.optional()
		.describe(
			"A Delete waiting for its confirmation (Explorer's commands, `layout.finder.commands` \"windows\"): the items' paths and the trust the request arrived with. Session-only: never persisted.",
		),
	desktopShortcutOffer: z
		.object({ paths: z.array(z.string()) })
		.optional()
		.describe(
			"A Create Shortcut waiting for its answer (Explorer's commands): items whose folder takes no shortcut, which Windows 98 offers to make on the desktop instead. Session-only: never persisted.",
		),
	hideFileExtensions: z
		.boolean()
		.optional()
		.describe(
			'Finder Preferences\' "Hide file extensions for known file types" (Windows 98\'s Folder Options, offered under `layout.files.extensions` "hideRegistered"): on unless false.',
		),
	properties: z
		.array(
			z.object({
				key: z.string(),
				paths: z.array(z.string()).optional(),
				appId: z.string().optional(),
			}),
		)
		.optional()
		.describe(
			"The open property sheets (Explorer's Properties, `layout.finder.commands` \"windows\"), in open order: each its key (one path, several sorted paths joined by ::, or : and an app id) and the items' paths or the application's id. Session-only: never persisted.",
		),
	shellFolders: z
		.array(z.enum(["myComputer", "controlPanel"]))
		.optional()
		.describe(
			"The open shell folder windows, My Computer and its Control Panel, in open order (only while the active package shows the startup disk as My Computer, `desktopIcons.startupDisk`). Session-only: never persisted.",
		),
	openWith: z
		.object({
			path: z.string(),
			trust: z.enum(["trusted", "untrusted"]),
		})
		.optional()
		.describe(
			'An open waiting in the Open With dialog (`layout.files.unregisteredOpen` "openWith"): the file\'s path and the trust the open arrived with. Session-only: never persisted.',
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
 * Records a document Finder opened for Start ▸ Documents
 * (`ClassicyRecentDocuments.internal.ts`, plan 0020-w98 E2), as Windows'
 * shell adds a document opened from the Explorer to its Recent folder. Only a
 * trusted open: an untrusted one (a stack script's) may have been refused
 * past this point, and never lists a document the user did not open.
 */
const noteRecentDocument = (path: string, trust: ClassicyActionTrust): void => {
	if (classicyActionTrustOf(trust) === "trusted")
		noteClassicyRecentDocument(path);
};

/**
 * Queue `path` on Finder's own record through the generic OpenFile handler,
 * by its record name, checked like any generic open: the type is not
 * necessarily the `ClassicyAppFinderOpenFile` that reached Finder.
 */
const openInFinder = (
	ds: ClassicyStore,
	name: string,
	path: string,
	trust: ClassicyActionTrust,
): ClassicyStore => {
	const type = classicyGenericOpenFileType(name);
	if (!checkClassicyActionTrust(trust, type)) return ds;
	return classicyAppEventHandler(ds, {
		type,
		app: { id: "Finder.app" },
		path,
	});
};

/** The types Finder's open routes itself, never to an application. */
const ROUTED_BY_FINDER: ReadonlySet<string> = new Set([
	ClassicyFileSystemEntryFileType.Extension,
	ClassicyFileSystemEntryFileType.FileShortcut,
	ClassicyFileSystemEntryFileType.AppShortcut,
	ClassicyFileSystemEntryFileType.Shortcut,
	ClassicyFileSystemEntryFileType.Directory,
	ClassicyFileSystemEntryFileType.Drive,
]);

/**
 * Whether opening `file` would show the Open With dialog (Finder's
 * `ClassicyAppFinderOpenFile`, under `packageId`'s layout, the active
 * package's when omitted, saying `files.unregisteredOpen: "openWith"`): a
 * file Finder does not route itself (no system file, Extension, shortcut,
 * folder, drive or legacy QuickTime document) whose type has no loaded
 * application but the Finder in `applications.fileTypeHandlers`. Its
 * item's menu then titles Open "Open With…". Store-free and pure.
 */
export const classicyFinderOpensWithDialog = (
	file: Record<string, unknown> | undefined,
	applications: {
		fileTypeHandlers: Readonly<Partial<Record<string, string>>>;
		apps: Readonly<Record<string, unknown>>;
	},
	packageId?: string,
): boolean => {
	if (
		getClassicyAppearanceLayout(packageId).files?.unregisteredOpen !==
		"openWith"
	)
		return false;
	if (!file || file._system === true || file._creator === "QuickTime")
		return false;
	const type = file._type;
	if (typeof type !== "string" || ROUTED_BY_FINDER.has(type)) return false;
	const handler = Object.hasOwn(applications.fileTypeHandlers, type)
		? applications.fileTypeHandlers[type]
		: undefined;
	return !(
		typeof handler === "string" &&
		handler !== "Finder.app" &&
		Object.hasOwn(applications.apps, handler)
	);
};

export const classicyFinderEventHandler = (
	ds: ClassicyStore,
	action: ActionMessage,
	trust: ClassicyActionTrust,
): ClassicyStore => {
	const appId = "Finder.app";
	if (!ds.System.Manager.Applications.apps[appId]) return ds;
	const raw = ds.System.Manager.Applications.apps[appId].data ?? {};
	let appData: FinderData = parseAppData<FinderData>(appId, raw) ?? { ...raw };

	switch (action.type) {
		case "ClassicyAppFinderOpenFolder": {
			if (!hasPath(action)) break;
			if (!appData.openPaths) {
				appData = { ...appData, openPaths: [action.path] };
				break;
			}
			// Under `document.reopenActivates`, an open folder's window (keyed
			// by its path) comes forward, from the desktop's icons too.
			focusClassicyReopenedWindow(
				ds,
				appId,
				action.path,
				appData.openPaths.includes(action.path),
			);

			appData = {
				...appData,
				openPaths: Array.from(new Set([...appData.openPaths, action.path])),
			};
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
		case "ClassicyAppFinderPathsMoved": {
			// Items were dragged to a new folder. A moved folder that has a window
			// open (or contains folders that do) keeps its window: the open path,
			// the remembered view type and the window record — position, size,
			// zoom — all follow it to the new path.
			const moves = readPathMoves(action);
			if (moves.length === 0) break;
			// Start ▸ Documents follows a moved document, as Windows' shortcuts
			// follow their target.
			renameClassicyRecentDocuments(moves);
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
			// An open property sheet follows its items too (a rename through
			// its own name field included), its window record with it.
			const sheets = appData.properties?.map((sheet) => {
				if (!sheet.paths) return sheet;
				const paths = sheet.paths.map(rename);
				if (paths.every((p, i) => p === sheet.paths?.[i])) return sheet;
				const key = classicyPropertiesKey({ paths });
				const record = getAppWindow(app, classicyPropertiesWindowId(sheet.key));
				if (record) {
					removeAppWindow(app, classicyPropertiesWindowId(sheet.key));
					setAppWindow(app, { ...record, id: classicyPropertiesWindowId(key) });
				}
				return { key, paths };
			});
			appData = {
				...appData,
				...(sheets ? { properties: sheets } : {}),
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
			};
			break;
		}
		case "ClassicyAppFinderConfirmDelete": {
			// A Delete under Explorer's commands asks first (the trash
			// wrapper's `classicyDeleteConfirms`): Finder shows Windows 98
			// SE's "Confirm File Delete" box over these paths, and its Yes
			// moves them under the trust the request arrived with.
			if (!hasPaths(action)) break;
			const paths = (action.paths as string[]).filter(
				(p) => typeof p === "string" && p !== "",
			);
			if (paths.length === 0) break;
			appData = {
				...appData,
				confirmDelete: { paths, trust: classicyActionTrustOf(trust) },
			};
			break;
		}
		case "ClassicyAppFinderConfirmDeleteClose": {
			const { confirmDelete: _answered, ...rest } = appData;
			appData = rest;
			break;
		}
		case "ClassicyAppFinderOfferDesktopShortcut": {
			// Create Shortcut on an item whose folder takes no shortcut (a
			// drive, an item of a derived folder): Finder asks Windows 98 SE's
			// "Windows cannot create a shortcut here." and its Yes makes the
			// shortcuts on the desktop.
			if (!hasPaths(action)) break;
			const paths = (action.paths as string[]).filter(
				(p) => typeof p === "string" && p !== "",
			);
			if (paths.length === 0) break;
			appData = { ...appData, desktopShortcutOffer: { paths } };
			break;
		}
		case "ClassicyAppFinderOfferDesktopShortcutClose": {
			const { desktopShortcutOffer: _answered, ...rest } = appData;
			appData = rest;
			break;
		}
		case "ClassicyAppFinderPropertiesOpen": {
			// Explorer's Properties (WIG Ch.2 pp.12-13; Ch.5 "Properties",
			// p.51): a sheet for the items or the application, or the open
			// one focused, as choosing Properties again activates it.
			const { paths: rawPaths, appId: rawAppId } = action as {
				paths?: unknown;
				appId?: unknown;
			};
			const paths = Array.isArray(rawPaths)
				? rawPaths.filter((p): p is string => typeof p === "string" && p !== "")
				: [];
			const target: ClassicyPropertiesTarget | undefined =
				paths.length > 0
					? { paths }
					: typeof rawAppId === "string" && rawAppId !== ""
						? { appId: rawAppId }
						: undefined;
			if (!target) break;
			const key = classicyPropertiesKey(target);
			const open = appData.properties ?? [];
			if (!open.some((sheet) => sheet.key === key)) {
				appData = {
					...appData,
					properties: [
						...open,
						"appId" in target
							? { key, appId: target.appId }
							: { key, paths: [...target.paths] },
					],
				};
			}
			ds = focusWindow(ds, appId, classicyPropertiesWindowId(key));
			break;
		}
		case "ClassicyAppFinderPropertiesClose": {
			const key = (action as { key?: unknown }).key;
			if (typeof key !== "string") break;
			appData = {
				...appData,
				properties: (appData.properties ?? []).filter(
					(sheet) => sheet.key !== key,
				),
			};
			// A sheet keeps no place: the next opens where Windows opens one.
			removeAppWindow(
				ds.System.Manager.Applications.apps[appId],
				classicyPropertiesWindowId(key),
			);
			break;
		}
		case CLASSICY_FINDER_OPEN_SHELL_FOLDER_ACTION: {
			// My Computer and its Control Panel (Windows 98 SE's shell
			// folders): only while the active package shows the startup disk
			// as My Computer; absent, the action changes nothing. Opening one
			// already open brings its window forward, as Explorer does.
			const folder = (action as { folder?: unknown }).folder;
			if (!isClassicyFinderShellFolder(folder)) break;
			if (
				!classicyFinderShowsMyComputer(ds.System.Manager.Appearance?.packageId)
			)
				break;
			const open = appData.shellFolders ?? [];
			if (!open.includes(folder)) {
				appData = { ...appData, shellFolders: [...open, folder] };
			}
			ds = focusWindow(ds, appId, classicyFinderShellFolderWindowId(folder));
			break;
		}
		case CLASSICY_FINDER_CLOSE_SHELL_FOLDER_ACTION: {
			const folder = (action as { folder?: unknown }).folder;
			if (!isClassicyFinderShellFolder(folder) || !appData.shellFolders) break;
			const rest = appData.shellFolders.filter((f) => f !== folder);
			if (rest.length > 0) appData = { ...appData, shellFolders: rest };
			else {
				const { shellFolders: _closed, ...others } = appData;
				appData = others;
			}
			updateAppWindow(
				ds.System.Manager.Applications.apps[appId],
				classicyFinderShellFolderWindowId(folder),
				{ closed: true, focused: false },
			);
			break;
		}
		case "ClassicyAppFinderSetHideFileExtensions": {
			const hide = (action as { hide?: unknown }).hide;
			if (typeof hide !== "boolean") break;
			appData = { ...appData, hideFileExtensions: hide };
			break;
		}
		case "ClassicyAppFinderOpenWithChoose": {
			// The Open With dialog's OK: the file opens in the application
			// chosen, under the trust its open arrived with (or this
			// action's, should it be the lesser).
			const pending = appData.openWith;
			const { openWith: _answered, ...rest } = appData;
			appData = rest;
			const chosen = (action as { appId?: unknown }).appId;
			const app =
				typeof chosen === "string" && chosen !== appId
					? ds.System.Manager.Applications.apps[chosen]
					: undefined;
			if (!pending || !app) break;
			ds.System.Manager.Applications.apps[appId].data = { ...appData };
			const level =
				classicyActionTrustOf(trust) === "untrusted" ||
				pending.trust === "untrusted"
					? "untrusted"
					: "trusted";
			return routeClassicyAppOpenFile(ds, app, pending.path, level);
		}
		case "ClassicyAppFinderOpenWithClose": {
			const { openWith: _answered, ...rest } = appData;
			appData = rest;
			break;
		}
		case "ClassicyAppFinderEmptyTrash": {
			// TODO: What will this do?
			break;
		}
		case "ClassicyAppFinderOpenFile": {
			const file = hasFinderFile(action) ? action.file : undefined;
			if (file?._system) {
				ds.System.Manager.Desktop.errorDialog = {
					message:
						"This file is used by the system software. It cannot be opened.",
				};
				return ds;
			}
			if (file?._type === ClassicyFileSystemEntryFileType.Extension) {
				// Explorer's commands (`layout.finder.commands` "windows"; WIG
				// Ch.9 p.176): a double-click runs the entry's Properties,
				// the control panel that sets it up, when one does.
				const panelId = classicyExtensionControlPanelId(file);
				const panel = panelId
					? ds.System.Manager.Applications.apps[panelId]
					: undefined;
				if (
					panel &&
					getClassicyAppearanceLayout(ds.System.Manager.Appearance.packageId)
						.finder?.commands === "windows"
				) {
					if (!checkClassicyActionTrust(trust, "ClassicyAppOpen")) return ds;
					openApp(ds, panel.id, panel.name, panel.icon);
					return ds;
				}
				// Mac OS 8 behavior: extensions add functionality at boot and are
				// not openable documents or applications.
				ds.System.Manager.Desktop.errorDialog = {
					title: "Library",
					message:
						"This file adds functionality to your computer. It cannot be opened.",
				};
				return ds;
			}
			if (file?._type === ClassicyFileSystemEntryFileType.FileShortcut) {
				// A file shortcut (Explorer's Create Shortcut; WIG Ch.10
				// "Registering Commands", pp.200-201) opens its target, read
				// from the live tree, as a double-click on the target would and
				// under the trust this open arrived with: a folder or drive in a
				// window, anything else through this same case.
				const fs = getClassicySharedFileSystem();
				const target = fs ? resolveClassicyFileShortcut(fs, file) : undefined;
				if (target?.found) {
					const opensFolder =
						target.entry._type === ClassicyFileSystemEntryFileType.Directory ||
						target.entry._type === ClassicyFileSystemEntryFileType.Drive;
					const next: ActionMessage = opensFolder
						? { type: "ClassicyAppFinderOpenFolder", path: target.path }
						: {
								type: "ClassicyAppFinderOpenFile",
								file: target.entry,
								path: target.path,
							};
					if (!checkClassicyActionTrust(trust, next.type)) return ds;
					return classicyFinderEventHandler(ds, next, trust);
				}
				// An application's shortcut still opens its application once
				// the derived Applications folder names the entry otherwise.
				const creator =
					typeof file._creator === "string"
						? ds.System.Manager.Applications.apps[file._creator]
						: undefined;
				if (creator) {
					if (!checkClassicyActionTrust(trust, "ClassicyAppOpen")) return ds;
					openApp(ds, creator.id, creator.name, creator.icon);
					return ds;
				}
				// Windows 98 SE's "Problem with Shortcut" (its search for the
				// nearest match has no Classicy counterpart).
				ds.System.Manager.Desktop.errorDialog = classicyShortcutProblem(
					target?.path ||
						(typeof file._targetPath === "string" ? file._targetPath : ""),
					ds.System.Manager.Appearance.packageId,
				);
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
					ds = classicyAppEventHandler(ds, {
						type: "ClassicyAppOpen",
						app: MoviePlayerAppInfo,
					});
					ds = dispatchToPlugin(ds, "ClassicyAppMoviePlayer", {
						type: "ClassicyAppMoviePlayerOpenDocument",
						document: document as { url: string },
					});
					if (hasPath(action)) noteRecentDocument(action.path, trust);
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
				// Route to the default app registered for this file type
				const fileType = file._type as ClassicyFileSystemEntryFileType;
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
					// A document opened (Start ▸ Documents, plan 0020-w98 E2).
					noteRecentDocument(action.path, trust);
				} else if (
					getClassicyAppearanceLayout(ds.System.Manager.Appearance.packageId)
						.files?.unregisteredOpen === "openWith"
				) {
					// A type no application but the Finder opens: Windows' Open
					// With (WIG Ch.10 "Registering File Extensions", p.192),
					// which Finder shows, keeping the trust this open arrived
					// with for the open it chooses.
					ds.System.Manager.Applications.apps[appId].data = {
						...appData,
						openWith: {
							path: action.path,
							trust: classicyActionTrustOf(trust),
						},
					};
				} else if (targetApp) {
					// Finder's own OpenFile case is this dispatcher (it takes a
					// `file`), so a file Finder opens itself is queued generically.
					ds = openInFinder(ds, targetApp.name, action.path, trust);
					noteRecentDocument(action.path, trust);
				} else {
					// Fall back to Finder if it can handle the requested type
					const finder = ds.System.Manager.Applications.apps[appId];
					if (finder?.handlesFileTypes?.includes(fileType)) {
						ds = openInFinder(ds, finder.name, action.path, trust);
						noteRecentDocument(action.path, trust);
					} else {
						ds.System.Manager.Desktop.errorDialog = {
							message: "Finder cannot open the file type you requested.",
						};
					}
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
			description: "Open a Finder window at the given folder path.",
			params: z.object({
				path: z.string().describe("Absolute path of the folder to open."),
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
		ClassicyAppFinderConfirmDelete: {
			description:
				"Ask before moving items to the Trash (Explorer's commands: Windows 98 SE's Confirm File Delete box). Its Yes moves them under the trust this arrived with; it moves nothing itself.",
			params: z.object({
				paths: z
					.array(z.string())
					.describe("Absolute paths of the items to move to the Trash."),
			}),
		},
		ClassicyAppFinderConfirmDeleteClose: {
			description:
				"Dismiss a pending Delete confirmation (its Yes or No was chosen).",
		},
		ClassicyAppFinderOfferDesktopShortcut: {
			description:
				"Offer to make on the desktop the shortcuts Create Shortcut cannot make beside their items (Explorer's commands: Windows 98 SE's \"Windows cannot create a shortcut here.\"). Its Yes makes them; it makes nothing itself.",
			params: z.object({
				paths: z
					.array(z.string())
					.describe("Absolute paths of the items the shortcuts are to."),
			}),
		},
		ClassicyAppFinderOfferDesktopShortcutClose: {
			description:
				"Dismiss a pending desktop-shortcut offer (its Yes or No was chosen).",
		},
		ClassicyAppFinderPropertiesOpen: {
			description:
				"Open the property sheet of items, or of an application (Explorer's Properties: its General page), or focus it when it is open.",
			params: z.object({
				paths: z
					.array(z.string())
					.optional()
					.describe("Absolute paths of the items the sheet describes."),
				appId: z
					.string()
					.optional()
					.describe("An application's id, for its desktop icon's sheet."),
			}),
		},
		ClassicyAppFinderPropertiesClose: {
			description: "Close a property sheet (its OK, Cancel or close box).",
			params: z.object({
				key: z.string().describe("The sheet's key, as its open recorded it."),
			}),
		},
		ClassicyAppFinderOpenShellFolder: {
			description:
				"Open My Computer or its Control Panel (Windows 98 SE's shell folders), or bring its window forward; only while the active package shows the startup disk as My Computer (`desktopIcons.startupDisk`).",
			params: z.object({
				folder: z
					.enum(["myComputer", "controlPanel"])
					.describe("The shell folder to open."),
			}),
		},
		ClassicyAppFinderCloseShellFolder: {
			description: "Close My Computer's or Control Panel's window.",
			params: z.object({
				folder: z
					.enum(["myComputer", "controlPanel"])
					.describe("The shell folder to close."),
			}),
		},
		ClassicyAppFinderSetHideFileExtensions: {
			description:
				'Set Finder Preferences\' "Hide file extensions for known file types" (under `layout.files.extensions` "hideRegistered").',
			params: z.object({
				hide: z
					.boolean()
					.describe("Whether registered types' extensions are hidden."),
			}),
		},
		ClassicyAppFinderOpenWithChoose: {
			description:
				"The Open With dialog's OK: open the waiting file in the application chosen, under the trust its open arrived with.",
			params: z.object({
				appId: z.string().describe("The id of the application to open it in."),
			}),
		},
		ClassicyAppFinderOpenWithClose: {
			description: "Dismiss the Open With dialog without opening the file.",
		},
		ClassicyAppFinderEmptyTrash: {
			description:
				"Empty the Trash. Guarded route: never reachable by untrusted dispatch.",
		},
		ClassicyAppFinderOpenFile: {
			description:
				"Open a file with its default app, resolved by the entry's file type.",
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
