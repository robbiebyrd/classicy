import {
	type FC as FunctionalComponent,
	memo,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	useClassicyAppIdentityOverrides,
	useClassicyDesktopIconOverrides,
} from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import type { ActionMessage } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	type ClassicyCreatableFileType,
	parseAppData,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	classicyClockOffsetHours,
	toLocalDate,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils";
import {
	buildDriveContextMenu,
	isDriveSyncConnected,
} from "@/SystemFolder/ControlPanels/DriveSetup/ClassicyDriveSetupUtils";
import { ClassicyFilePropertiesWindow } from "@/SystemFolder/Finder/ClassicyFilePropertiesWindow";
import {
	clearClassicyFinderWindowSelection,
	setClassicyFinderDesktopSelection,
	setClassicyFinderWindowSelection,
	touchClassicyFinderDesktopSelection,
	touchClassicyFinderWindowSelection,
} from "@/SystemFolder/Finder/ClassicyFinderSelection.internal";
import { ClassicyOpenWithDialog } from "@/SystemFolder/Finder/ClassicyOpenWithDialog";
import { FinderAboutThisComputer } from "@/SystemFolder/Finder/FinderAboutThisComputer";
import {
	classicyFinderOpensWithDialog,
	type FinderData,
	type FinderIconViewOptions,
	type FinderListViewOptions,
	resolveStandardViews,
} from "@/SystemFolder/Finder/FinderContext";
import { FinderOpenWith } from "@/SystemFolder/Finder/FinderOpenWith.internal";
import { FinderPreferences } from "@/SystemFolder/Finder/FinderPreferences";
import {
	CLASSICY_CONTROL_PANEL_FOLDER_NAME,
	CLASSICY_FINDER_CLOSE_SHELL_FOLDER_ACTION,
	classicyFinderShellFolderWindowId,
} from "@/SystemFolder/Finder/FinderShellFolderIds";
import {
	type ClassicyFinderShellFolderItem,
	classicyControlPanelFolderItems,
	classicyMyComputerItems,
} from "@/SystemFolder/Finder/FinderShellFolders";
import { FinderShellFolderWindow } from "@/SystemFolder/Finder/FinderShellFolderWindow";
import {
	CLASSICY_EXPLORER_STATUS_ZONE,
	classicyExplorerStatusObjects,
	classicyExplorerStatusSize,
	useClassicyExplorerStatusSize,
} from "@/SystemFolder/Finder/FinderStatusBar";
import { useFinderFolderSize } from "@/SystemFolder/Finder/useFinderFolderSize";
import { classicyFinderFindMenuItem } from "@/SystemFolder/FindFile/ClassicyFinderFindMenuItem.internal";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import {
	useClassicyAboutMenu,
	useClassicyWindowClose,
} from "@/SystemFolder/SystemResources/App/ClassicyAppMenuHooks";
import {
	closeAllWindowsMenuItemHelper,
	closeWindowMenuItemHelper,
} from "@/SystemFolder/SystemResources/App/ClassicyAppUtils";
import { useClassicyMountedApps } from "@/SystemFolder/SystemResources/App/ClassicyMountedApps";
import { startClassicyDesktopIconRename } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconRename.internal";
import type { ClassicyStoreSystemDesktopManagerIcon } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";
import { useClassicyShutdownCommands } from "@/SystemFolder/SystemResources/Desktop/ClassicyShutdownCommands";
import { classicySpecialMenuItems } from "@/SystemFolder/SystemResources/Desktop/ClassicySpecialMenu";
import {
	ClassicyFileBrowser,
	type ClassicyFileBrowserCommands,
	type ClassicyFileBrowserReveal,
} from "@/SystemFolder/SystemResources/File/ClassicyFileBrowser";
import { iconImageByType } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserUtils";
import type {
	ClassicyFileBrowserArrangeKey,
	ClassicyFileBrowserMoveItems,
} from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserViewIcons";
import { useClassicyFileClipboard } from "@/SystemFolder/SystemResources/File/ClassicyFileClipboard";
import {
	type ClassicyNewItemKind,
	classicyArrangeIconsMenuItem,
	classicyCanCopy,
	classicyCanCut,
	classicyCanMakeItemIn,
	classicyCanPaste,
	classicyCanRename,
	classicyCopyItems,
	classicyCopyMenuItem,
	classicyCreateShortcutMenuItem,
	classicyCreateShortcuts,
	classicyCutItems,
	classicyCutMenuItem,
	classicyDeleteConfirmation,
	classicyDeleteMenuItem,
	classicyLineUpIconsMenuItem,
	classicyNewItemPath,
	classicyNewMenuItem,
	classicyPasteItems,
	classicyPasteMenuItem,
	classicyPasteShortcutMenuItem,
	classicyPasteShortcuts,
	classicyRenameMenuItem,
	classicyVerbMenuItems,
	createClassicyDesktopShortcuts,
	makeClassicyNewItem,
	transferClassicyFileSystemItems,
	useClassicyCreatableFileTypes,
	useClassicyFileVerbs,
} from "@/SystemFolder/SystemResources/File/ClassicyFileCommands.internal";
import { CLASSICY_FILE_PATH_ATTRIBUTE } from "@/SystemFolder/SystemResources/File/ClassicyFileDrag";
import {
	activateClassicyDropWindow,
	CLASSICY_DESKTOP_ITEM_ICON_PREFIX,
	classicyDesktopDropLocation,
	classicyDesktopFolderPath,
	classicyDesktopItemIconAction,
	moveClassicyItemsToTrash,
	renameClassicyFileSystemItem,
	restoreClassicyTrashItems,
} from "@/SystemFolder/SystemResources/File/ClassicyFileMove";
import {
	CLASSICY_PROPERTIES_TITLE,
	classicyPropertiesOpenAction,
} from "@/SystemFolder/SystemResources/File/ClassicyFileProperties";
import {
	CLASSICY_SHORTCUT_DESKTOP_OFFER,
	CLASSICY_SHORTCUT_TITLE,
} from "@/SystemFolder/SystemResources/File/ClassicyFileShortcut";
import type { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { useClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemContext";
import { classicyCoreIcon } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemCoreIcon.internal";
import { classicyExtensionControlPanelId } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemExtensions";
import {
	type ClassicyFileSystemEntry,
	ClassicyFileSystemEntryFileType,
	type ClassicyFileSystemEntryMetadata,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { useClassicyVolumeNames } from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";
import {
	CLASSICY_TRASH_PATH,
	ensureClassicyTrash,
	isClassicyTrashItem,
	isInClassicyTrash,
	listClassicyTrashItems,
} from "@/SystemFolder/SystemResources/File/ClassicyTrash";
import {
	useClassicyStoredTrashIcon,
	useClassicyTrashIcon,
} from "@/SystemFolder/SystemResources/File/ClassicyTrashIcon.internal";
import { useClassicyTrashName } from "@/SystemFolder/SystemResources/File/ClassicyTrashName";
import { useClassicyBundledAccessKeys } from "@/SystemFolder/SystemResources/Keyboard/ClassicyAccessKeys.internal";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { useClassicyMenuItemShortcuts } from "@/SystemFolder/SystemResources/Menu/useClassicyMenuItemShortcut";
import type {
	ClassicyTableColumnLayout,
	ClassicyTableSelectionApi,
} from "@/SystemFolder/SystemResources/Table/ClassicyTable";
import {
	CLASSICY_START_MENU_CONTROL_PANEL_PREFIX,
	classicyControlPanelMenuItems,
} from "@/SystemFolder/SystemResources/Taskbar/ClassicyStartMenuItems.internal";
import { withClassicyLaunchZoom } from "@/SystemFolder/SystemResources/Window/ClassicyLaunchZoom";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import {
	type ClassicyZoomOrigin,
	classicyZoomOriginForPath,
	noteClassicyWindowZoomSource,
} from "@/SystemFolder/SystemResources/Window/ClassicyZoomRects";
import { skipClassicyWindowCloseZoom } from "@/SystemFolder/SystemResources/Window/ClassicyZoomSources.internal";

type FinderWindowProps = {
	appId: string;
	op: string;
	dir: ClassicyFileSystemEntry;
	idx: number;
	closeFolder: (path: string) => void;
	closeAllFolders: (from?: string) => void;
	closeWindow: (windowId: string, appCleanupAction: ActionMessage) => void;
	setFolderView: (path: string, viewType: "icons" | "list") => void;
	/** Makes the folder's window a pop-up window, or a document window again. */
	setFolderPopup: (path: string, popup: boolean) => void;
	openFolder: (path: string, origin?: ClassicyZoomOrigin) => void;
	openFile: (path: string, origin?: ClassicyZoomOrigin) => void;
	/** Opens every item given, as a double-click on each does. */
	openItems: (paths: string[]) => void;
	getHeaderString: (dir: ClassicyFileSystemEntryMetadata) => string;
	fs: ClassicyFileSystem;
	aboutMenuItem: ClassicyMenuItem;
	openPreferences: () => void;
	viewType: "icons" | "list";
	/** Whether the folder's window is a pop-up window. */
	popup: boolean;
	iconViewOptions: FinderIconViewOptions;
	listViewOptions: FinderListViewOptions;
	now: Date;
	onMoveItems: ClassicyFileBrowserMoveItems;
	trashItems: (paths: string[]) => void;
	restoreItems: (paths: string[]) => void;
	renameItem: (path: string, name: string) => string | undefined;
	itemContextMenu: (
		path: string,
		selectedPaths: string[],
		commands: ClassicyFileBrowserCommands | null,
	) => ClassicyMenuItem[] | undefined;
	/** The active package's Trash art, full or empty: the Trash window's icon. */
	trashIcon: string;
	/**
	 * Explorer's commands in the window's menus (`layout.finder.commands`
	 * "windows"): File ▸ Open, New ▸, Delete and Rename, View ▸ Large Icons,
	 * Details, Arrange Icons ▸ and Line Up Icons, and the white space's menu.
	 */
	windowsCommands: boolean;
	/** The document types File ▸ New lists (the mounted apps' `creates`). */
	creatableTypes: ClassicyCreatableFileType[];
	/**
	 * Makes a new folder or document in `folder` and begins editing its name
	 * in the window's browser (`commands`), its icon at the client point `at`
	 * (a white-space menu's) or the first free cell.
	 */
	newItem: (
		folder: string,
		what: ClassicyNewItemKind,
		commands: ClassicyFileBrowserCommands | null,
		at?: [number, number],
	) => void;
	/**
	 * Explorer's Create Shortcut on the items at `paths`: a shortcut beside
	 * each, placed and selected in the window's browser (`commands`), or the
	 * desktop offered where none may be made.
	 */
	createShortcuts: (
		paths: string[],
		commands: ClassicyFileBrowserCommands | null,
	) => void;
	/**
	 * Explorer's Properties on the items at `paths` (their property sheet,
	 * `ClassicyFilePropertiesWindow`): File ▸ Properties, Alt+Enter and an
	 * Alt double-click in the window, the window's folder when nothing is
	 * selected.
	 */
	showProperties: (paths: string[]) => void;
	/**
	 * Explorer's Cut and Copy of the items at `paths` (the file clipboard,
	 * `ClassicyFileClipboard.ts`): Edit ▸ Cut and Copy, Ctrl+X and Ctrl+C in
	 * the window.
	 */
	cutItems: (paths: string[]) => void;
	copyItems: (paths: string[]) => void;
	/**
	 * Explorer's Paste and Paste Shortcut into `folder`: the file
	 * clipboard's items moved (a Cut) or copied, or shortcuts to them made,
	 * placed (the first at the client point `at`, a white-space menu's) and
	 * selected in the window's browser (`commands`).
	 */
	pasteItems: (
		folder: string,
		commands: ClassicyFileBrowserCommands | null,
		at?: [number, number],
	) => void;
	pasteShortcuts: (
		folder: string,
		commands: ClassicyFileBrowserCommands | null,
		at?: [number, number],
	) => void;
	/** The item to select, when the Finder revealed one in this folder. */
	reveal?: ClassicyFileBrowserReveal;
};

// The icons of a Finder window's icon view (`ClassicyIcon` with its file's
// path), which select on the first click in an inactive window.
const FINDER_CLICK_THROUGH = `.classicyIcon[${CLASSICY_FILE_PATH_ATTRIBUTE}]`;

const FinderWindow: FunctionalComponent<FinderWindowProps> = ({
	appId,
	op,
	dir,
	idx,
	closeFolder,
	closeAllFolders,
	closeWindow,
	setFolderView,
	setFolderPopup,
	openFolder,
	openFile,
	openItems,
	getHeaderString,
	fs,
	aboutMenuItem,
	openPreferences,
	viewType,
	popup,
	iconViewOptions,
	listViewOptions,
	now,
	onMoveItems,
	trashItems,
	restoreItems,
	renameItem,
	itemContextMenu,
	trashIcon,
	windowsCommands,
	creatableTypes,
	newItem,
	createShortcuts,
	showProperties,
	cutItems,
	copyItems,
	pasteItems,
	pasteShortcuts,
	reveal,
}) => {
	const desktopEventDispatch = useAppManagerDispatch();
	// The list's columns as the user left them in this window (Mac OS 8.5;
	// the 8.5 audit's F6 and F8), kept in the Finder's data by folder.
	const folderColumns = useAppManager(
		(state) =>
			(
				state.System.Manager.Applications.apps[appId]?.data as
					| FinderData
					| undefined
			)?.folderColumns?.[op],
	);
	const keepFolderColumns = useCallback(
		(layout: ClassicyTableColumnLayout) =>
			desktopEventDispatch({
				type: "ClassicyAppFinderSetFolderColumns",
				path: op,
				order: layout.order,
				widths: layout.widths,
			}),
		[desktopEventDispatch, op],
	);
	// View ▸ Reset Column Positions asks first, as 8.5 does.
	const [confirmingColumnReset, setConfirmingColumnReset] = useState(false);
	// Once the browser has selected a revealed item (its effect, a child's,
	// runs first), the reveal is spent: this window never applies it again.
	const revealKey = reveal?.key;
	useEffect(() => {
		if (typeof revealKey !== "number") return;
		desktopEventDispatch({
			type: "ClassicyAppFinderRevealDone",
			seq: revealKey,
		});
	}, [revealKey, desktopEventDispatch]);
	// The bundled menus' access keys under a package that has them (WIG
	// Appendix B Table B.5: File F, Close C, Edit E, Select All A, View V,
	// Help H; Special S, its first letter).
	const ak = useClassicyBundledAccessKeys();
	// The user's own shortcuts (`keyboard.editableShortcuts`; WIG Ch.4
	// "Shortcut Keys", p.27), under the ids the desktop's menus share.
	const shortcut = useClassicyMenuItemShortcuts();
	// The Trash as the package names it (Windows 98's Recycle Bin, 1.15):
	// its window's title and the Special menu's Empty.
	const trashName = useClassicyTrashName();
	// And a drive by the name the package shows (the startup disk's own name,
	// else the package's default; `classicyDriveDisplayName`): its title.
	const volumeNames = useClassicyVolumeNames(fs);
	const windowName =
		op === CLASSICY_TRASH_PATH ? trashName : volumeNames.item(op);
	// The browser's selection, for File ▸ Move To Trash and Restore.
	const commandsRef = useRef<ClassicyFileBrowserCommands | null>(null);
	const inTrash = isInClassicyTrash(fs, op);
	// Special ▸ Empty Trash… is dimmed while the Trash holds nothing.
	const trashEmpty = listClassicyTrashItems(fs).length === 0;
	// Explorer's status bar in place of the header (`finder.commands`
	// "windows"): the objects, their size and the zone, following the
	// browser's selection.
	const [selectedPaths, setSelectedPaths] = useState<string[]>([]);
	// And for Find File's "in the Finder selection": published as it changes,
	// withdrawn when the window goes (session only); Explorer's status bar
	// follows it too.
	const publishSelection = useCallback(
		(paths: string[]) => {
			setClassicyFinderWindowSelection(op, paths);
			if (windowsCommands) setSelectedPaths(paths);
		},
		[op, windowsCommands],
	);
	// A click on the item already selected is an act in this window too
	// (8.1 had one selection: the place acted in last is the one searched).
	const touchSelection = useCallback(
		() => touchClassicyFinderWindowSelection(op),
		[op],
	);
	useEffect(() => () => clearClassicyFinderWindowSelection(op), [op]);
	const statusBytes = useClassicyExplorerStatusSize(
		fs,
		op,
		selectedPaths,
		windowsCommands,
	);
	const header = windowsCommands ? (
		<>
			<span className="classicyWindowStatusPart">
				{classicyExplorerStatusObjects(
					dir._count ?? 0,
					dir._countHidden ?? 0,
					selectedPaths.length,
				)}
			</span>
			<span className="classicyWindowStatusPart">
				{classicyExplorerStatusSize(statusBytes)}
			</span>
			<span className="classicyWindowStatusPart">
				{CLASSICY_EXPLORER_STATUS_ZONE}
			</span>
		</>
	) : (
		<span>{getHeaderString(dir)}</span>
	);
	// One handle per open folder window: a single shared ref would make every
	// window's Select All drive whichever table mounted last.
	const selectionApiRef = useRef<ClassicyTableSelectionApi | null>(null);
	// #270: likewise one keyboard target per window — the list view's list
	// box, or the icon view's icons' holder (story 0228-e9l). The window
	// focuses it whenever it becomes the focused window, so the arrow keys,
	// Tab, Return and Select All work without a click first.
	const focusTargetRef = useRef<HTMLDivElement | null>(null);
	const windowFocused = useAppManager(
		(state) =>
			!!getAppWindow(state.System.Manager.Applications.apps[appId], op)
				?.focused,
	);
	// The window made the active one (a click in it, its title bar, a
	// reveal): its selection, if any, is the Finder selection again.
	useEffect(() => {
		if (windowFocused) touchClassicyFinderWindowSelection(op);
	}, [windowFocused, op]);

	// Switching View as Icons/List swaps the browser's content but is no
	// window-focus transition, so ClassicyWindow won't refocus on its own.
	// Hand the freshly mounted list box focus when this window is the focused
	// one and focus isn't already on something else inside it.
	const prevViewTypeRef = useRef(viewType);
	useEffect(() => {
		if (prevViewTypeRef.current === viewType) return;
		prevViewTypeRef.current = viewType;
		if (!windowFocused) return;
		const target = focusTargetRef.current;
		if (!target) return;
		const active = document.activeElement;
		if (active && target.closest(".classicyWindow")?.contains(active)) return;
		target.focus({ preventScroll: true });
	}, [viewType, windowFocused]);

	// Explorer's commands (`layout.finder.commands` "windows"; Windows 98 SE
	// Explorer's menus, shell32.dll; WIG Ch.1 "Understanding Users", p.8):
	// File ▸ Open, New ▸, Delete, Rename and Close, View ▸ Large Icons and
	// Details, Arrange Icons ▸ and Line Up Icons, acting on the browser's
	// selection, and the same view commands, with New, on the white space.
	const canMakeHere = windowsCommands && classicyCanMakeItemIn(fs, op);
	// Paste and Paste Shortcut (5.28) dim while the file clipboard holds
	// nothing this folder takes (live: the menus follow a Cut or Copy).
	const clipboard = useClassicyFileClipboard();
	// Restart and Shut Down in the Special menu: the Mac packages (not
	// Explorer's menus), unless the host turns them off — and never under a
	// taskbar layout, which routes Shut Down through its own Start menu and
	// whose reducer rejects these requests, so offering them here would draw
	// commands that do nothing (gated as the desktop menu is).
	const shutdownCommands = useClassicyShutdownCommands();
	const hasTaskbar = useClassicyAppearanceLayout().taskbar !== undefined;
	const macShutdown = !windowsCommands && shutdownCommands && !hasTaskbar;
	// The View menu offers the pop-up window only where the package draws one;
	// elsewhere a pop-up folder's window is a document window.
	const drawsPopups = useClassicyAppearanceLayout().window.popup === true;
	const changePopup = useCallback(
		(next: boolean) => setFolderPopup(op, next),
		[setFolderPopup, op],
	);
	// The menu's two commands leave the window open, a rolled-up one or a
	// closed tab included. A drag does not go through here: ClassicyWindow
	// opens or closes the window it moved itself.
	const viewAsPopup = useCallback(
		(next: boolean) => {
			changePopup(next);
			desktopEventDispatch({
				type: "ClassicyWindowExpand",
				app: { id: appId },
				window: { id: op },
			});
		},
		[changePopup, desktopEventDispatch, appId, op],
	);
	const canPaste =
		windowsCommands && clipboard !== null && classicyCanPaste(fs, op);
	const canPasteShortcut =
		canPaste && classicyCanPaste(fs, op, { shortcut: true });
	const pasteMenuItems = useCallback(
		(idPrefix: string, at?: [number, number]): ClassicyMenuItem[] => [
			classicyPasteMenuItem(
				idPrefix,
				ak,
				() => pasteItems(op, commandsRef.current, at),
				{ disabled: !canPaste, shortcut: at === undefined },
			),
			classicyPasteShortcutMenuItem(
				idPrefix,
				ak,
				() => pasteShortcuts(op, commandsRef.current, at),
				{ disabled: !canPasteShortcut },
			),
		],
		[ak, op, pasteItems, pasteShortcuts, canPaste, canPasteShortcut],
	);
	const offeredArrangements: ClassicyFileBrowserArrangeKey[] =
		viewType === "icons"
			? ["name", "kind", "size", "modified"]
			: [
					"name",
					...(listViewOptions.columns.kind ? (["kind"] as const) : []),
					...(listViewOptions.columns.size ? (["size"] as const) : []),
					...(listViewOptions.columns.modified ? (["modified"] as const) : []),
				];
	const offeredArrangementsKey = offeredArrangements.join(",");
	const windowsViewItems = useCallback(
		(idPrefix: string): ClassicyMenuItem[] => [
			{
				id: `${idPrefix}_large_icons`,
				title: "Large Icons",
				...(ak("g") !== undefined ? { accessKey: ak("g") } : {}),
				checked: viewType === "icons",
				mark: "bullet" as const,
				onClickFunc: () => setFolderView(op, "icons"),
			},
			{
				id: `${idPrefix}_details`,
				title: "Details",
				...(ak("D") !== undefined ? { accessKey: ak("D") } : {}),
				checked: viewType === "list",
				mark: "bullet" as const,
				onClickFunc: () => setFolderView(op, "list"),
			},
		],
		[ak, viewType, setFolderView, op],
	);
	const windowsArrangeItems = useCallback(
		(idPrefix: string): ClassicyMenuItem[] => [
			classicyArrangeIconsMenuItem(
				idPrefix,
				ak,
				offeredArrangementsKey.split(",") as ClassicyFileBrowserArrangeKey[],
				(key) => commandsRef.current?.arrange(key),
			),
			// Windows 98 SE dims Line Up Icons in the details view.
			classicyLineUpIconsMenuItem(
				idPrefix,
				ak,
				() => commandsRef.current?.lineUp(),
				viewType === "list",
			),
		],
		[ak, offeredArrangementsKey, viewType],
	);
	const backgroundContextMenu = useCallback(
		(at: [number, number]): ClassicyMenuItem[] | undefined =>
			windowsCommands
				? [
						{
							id: `${appId}_${op}_ws_view`,
							title: "View",
							...(ak("V") !== undefined ? { accessKey: ak("V") } : {}),
							menuChildren: windowsViewItems(`${appId}_${op}_ws_view`),
						},
						{ id: "spacer" },
						...windowsArrangeItems(`${appId}_${op}_ws`),
						// Explorer's Paste and Paste Shortcut (5.28), into the
						// window's folder, the first item where the menu opened.
						{ id: "spacer" },
						...pasteMenuItems(`${appId}_${op}_ws`, at),
						...(canMakeHere
							? [
									{ id: "spacer" },
									classicyNewMenuItem(
										`${appId}_${op}_ws`,
										ak,
										creatableTypes,
										(what) => newItem(op, what, commandsRef.current, at),
									),
								]
							: []),
						// Explorer's Properties, last (2.2): the folder's sheet.
						{ id: "spacer" },
						{
							id: `${appId}_${op}_ws_properties`,
							title: CLASSICY_PROPERTIES_TITLE,
							...(ak("r") !== undefined ? { accessKey: ak("r") } : {}),
							onClickFunc: () => showProperties([op]),
						},
					]
				: undefined,
		[
			windowsCommands,
			appId,
			op,
			ak,
			windowsViewItems,
			windowsArrangeItems,
			canMakeHere,
			creatableTypes,
			newItem,
			pasteMenuItems,
			showProperties,
		],
	);
	const windowsItemContextMenu = useCallback(
		(path: string, selectedPaths: string[]) =>
			itemContextMenu(path, selectedPaths, commandsRef.current),
		[itemContextMenu],
	);

	const appMenu = useMemo(
		() => [
			{
				id: `${appId}_${op}_file`,
				title: "File",
				accessKey: ak("f"),
				menuChildren: windowsCommands
					? [
							{
								id: `${appId}_${op}_file_open`,
								title: "Open",
								...(ak("o") !== undefined ? { accessKey: ak("o") } : {}),
								keyboardShortcut: shortcut("finder_file_open", "⌘O"),
								onClickFunc: () =>
									openItems(commandsRef.current?.selectedPaths() ?? []),
							},
							{ id: "spacer" },
							...(inTrash
								? []
								: [
										classicyNewMenuItem(
											`${appId}_${op}_file`,
											ak,
											creatableTypes,
											(what) => newItem(op, what, commandsRef.current),
											!canMakeHere,
										),
										{ id: "spacer" },
										classicyCreateShortcutMenuItem(
											`${appId}_${op}_file`,
											ak,
											() =>
												createShortcuts(
													commandsRef.current?.selectedPaths() ?? [],
													commandsRef.current,
												),
										),
										classicyDeleteMenuItem(`${appId}_${op}_file`, ak, () =>
											trashItems(commandsRef.current?.selectedPaths() ?? []),
										),
										classicyRenameMenuItem(`${appId}_${op}_file`, ak, () => {
											const only = commandsRef.current?.selectedPaths() ?? [];
											if (only.length === 1 && classicyCanRename(fs, only[0]))
												commandsRef.current?.rename(only[0]);
										}),
									]),
							...(op === CLASSICY_TRASH_PATH
								? [
										{
											id: `${appId}_${op}_file_restore`,
											title: "Restore",
											...(ak("e") !== undefined ? { accessKey: ak("e") } : {}),
											onClickFunc: () =>
												restoreItems(
													commandsRef.current?.selectedPaths() ?? [],
												),
										},
									]
								: []),
							// Explorer's File ▸ Properties (WIG Ch.5 "Properties",
							// p.51): the selection's sheet, else the folder's.
							{
								id: `${appId}_${op}_file_properties`,
								title: CLASSICY_PROPERTIES_TITLE,
								...(ak("r") !== undefined ? { accessKey: ak("r") } : {}),
								onClickFunc: () => {
									const selected = commandsRef.current?.selectedPaths() ?? [];
									showProperties(selected.length > 0 ? selected : [op]);
								},
							},
							{ id: "spacer" },
							{
								id: `${appId}_${op}_file_closew`,
								title: "Close",
								...(ak("c") !== undefined ? { accessKey: ak("c") } : {}),
								onClickFunc: () =>
									closeWindow(op, {
										type: "ClassicyAppFinderCloseFolder",
										path: op,
									}),
							},
						]
					: [
							closeWindowMenuItemHelper(
								`${appId}_${op}_file_closew`,
								() =>
									closeWindow(op, {
										type: "ClassicyAppFinderCloseFolder",
										path: op,
									}),
								ak("c"),
							),
							closeAllWindowsMenuItemHelper(
								`${appId}_${op}_file_closews`,
								// From this window: it alone zooms back to its icon.
								() => closeAllFolders(op),
							),
							{ id: "spacer" },
							{
								id: `${appId}_${op}_file_move_to_trash`,
								title: "Move To Trash",
								keyboardShortcut: shortcut("finder_file_move_to_trash", "⌃⌫"),
								disabled: inTrash,
								onClickFunc: () =>
									trashItems(commandsRef.current?.selectedPaths() ?? []),
							},
							...(op === CLASSICY_TRASH_PATH
								? [
										{
											id: `${appId}_${op}_file_restore`,
											title: "Restore",
											onClickFunc: () =>
												restoreItems(
													commandsRef.current?.selectedPaths() ?? [],
												),
										},
									]
								: []),
							{ id: "spacer" },
							classicyFinderFindMenuItem(
								`${appId}_${op}`,
								desktopEventDispatch,
							),
						],
			},
			// Built inline rather than from useClassicyEditMenu: that hook's Select
			// All calls classicyEditCommands.selectAll, which acts on the focused
			// text field — correct for SimpleText, wrong for a file browser. Do
			// not consolidate the two.
			{
				id: `${appId}_${op}_edit`,
				title: "Edit",
				accessKey: ak("e"),
				menuChildren: [
					// Explorer's Edit menu (Windows 98 SE, shell32.dll; 5.28):
					// Cut Ctrl+X, Copy Ctrl+C, Paste Ctrl+V and Paste Shortcut on
					// the window's selection and folder, before Select All.
					...(windowsCommands
						? [
								classicyCutMenuItem(
									`${appId}_${op}_edit`,
									ak,
									() => cutItems(commandsRef.current?.selectedPaths() ?? []),
									{ shortcut: true },
								),
								classicyCopyMenuItem(
									`${appId}_${op}_edit`,
									ak,
									() => copyItems(commandsRef.current?.selectedPaths() ?? []),
									{ disabled: inTrash, shortcut: true },
								),
								...pasteMenuItems(`${appId}_${op}_edit`),
								{ id: "spacer" },
							]
						: []),
					{
						id: `${appId}_${op}_edit_select_all`,
						title: "Select All",
						accessKey: ak("a"),
						keyboardShortcut: shortcut("finder_edit_select_all", "⌘A"),
						// The browser's own key, as every editing command keeps
						// (`useClassicyEditMenu`): the app-wide dispatcher leaves
						// it alone, so a text field selects its text, and the
						// file browser with focus takes it for its icons or rows.
						nativeShortcut: true,
						// Either view: the icon view keeps one selection too.
						onClickFunc: () => selectionApiRef.current?.selectAll(),
					},
					{ id: "spacer" },
					{
						id: `${appId}_${op}_edit_preferences`,
						title: "Preferences…",
						onClickFunc: openPreferences,
					},
				],
			},
			{
				id: `${appId}_view`,
				title: "View",
				accessKey: ak("v"),
				// One view at a time: an option group marking the current one,
				// as Mac OS 8's View menu checks it (Platinum and System 7 draw
				// their check) and Windows draws the chosen option's bullet (WIG
				// Ch.7 "Types of Menu Items" (p.108), Figure 7.5 "Option Button").
				// Explorer's View menu holds its views, then Arrange Icons ▸ and
				// Line Up Icons.
				menuChildren: windowsCommands
					? [
							...windowsViewItems(`${appId}_${op}_view`),
							{ id: "spacer" },
							...windowsArrangeItems(`${appId}_${op}_view`),
						]
					: [
							{
								id: `${appId}_${op}_view_as_icons`,
								title: "View as Icons",
								checked: viewType === "icons",
								mark: "bullet" as const,
								onClickFunc: () => setFolderView(op, "icons"),
							},
							{
								id: `${appId}_${op}_view_as_list`,
								title: "View as List",
								checked: viewType === "list",
								mark: "bullet" as const,
								onClickFunc: () => setFolderView(op, "list"),
							},
							// The window's kind, a group of its own as in 8.5's menu
							// (platinum-85-view-menu.png).
							...(drawsPopups
								? [
										{ id: "spacer" },
										{
											id: `${appId}_${op}_view_as_window`,
											title: "View as Window",
											checked: !popup,
											mark: "bullet" as const,
											onClickFunc: () => viewAsPopup(false),
										},
										{
											id: `${appId}_${op}_view_as_popup`,
											title: "View as Pop-up Window",
											checked: popup,
											mark: "bullet" as const,
											onClickFunc: () => viewAsPopup(true),
										},
									]
								: []),
							{ id: "spacer" },
							// Mac OS 8.5's: always in the menu, dimmed in icon view
							// (the 8.5 audit's F8).
							{
								id: `${appId}_${op}_view_reset_columns`,
								title: "Reset Column Positions",
								disabled: viewType !== "list",
								onClickFunc: () => setConfirmingColumnReset(true),
							},
						],
			},
			{
				id: `${appId}_${op}_special`,
				title: "Special",
				accessKey: ak("s"),
				menuChildren: classicySpecialMenuItems(
					desktopEventDispatch,
					`${appId}_${op}`,
					{ trashEmpty, trashName, shutdown: macShutdown },
				),
			},
			{
				id: `${appId}_${op}_help`,
				title: "Help",
				accessKey: ak("h"),
				// No balloon toggle: the bar's standard Help menu owns Show/Hide
				// Balloons (Mac OS 8.1's Help menu), and the Windows shell has
				// none. About stays, which the Apple menu hoists.
				menuChildren: [aboutMenuItem],
			},
		],
		[
			appId,
			op,
			closeWindow,
			closeAllFolders,
			setFolderView,
			aboutMenuItem,
			openPreferences,
			viewType,
			popup,
			viewAsPopup,
			drawsPopups,
			inTrash,
			trashItems,
			restoreItems,
			desktopEventDispatch,
			ak,
			windowsCommands,
			openItems,
			creatableTypes,
			newItem,
			canMakeHere,
			fs,
			windowsViewItems,
			windowsArrangeItems,
			createShortcuts,
			showProperties,
			cutItems,
			copyItems,
			pasteMenuItems,
			shortcut,
			trashName,
			trashEmpty,
			macShutdown,
		],
	);

	return (
		<>
			<ClassicyWindow
				id={op}
				// The Trash's window is titled with its name as the package shows
				// it; its folder keeps its stored name.
				title={windowName}
				// The Trash draws the active package's art at render, as its desktop
				// icon does, not the `_icon` stored with the folder; with no Trash
				// art registered, that `_icon`, else the directory icon.
				// The proxy icon (Mac OS 8.5's: every Finder window represents its
				// folder, disk or Trash). The Trash draws the active package's art at
				// render, as its desktop icon does, not the `_icon` stored with the
				// folder; with no Trash art registered, that `_icon`, else the
				// directory icon, as for any folder or disk without one.
				icon={
					op === CLASSICY_TRASH_PATH
						? trashIcon || dir._icon || iconImageByType(dir._type)
						: dir._icon || iconImageByType(dir._type)
				}
				// 8.5 draws no proxy for an inactive disk window.
				iconVolume={dir._type === "drive"}
				appId={appId}
				windowType={popup ? "popup" : "document"}
				// A drag docks the window at the desktop's bottom edge, or takes
				// it off.
				onPopupChange={changePopup}
				defaultWindow={false}
				hidden={false}
				initialSize={[425, 300]}
				initialPosition={[50 + idx * 50, 50 + idx * 50]}
				header={header}
				headerVariant={windowsCommands ? "status" : undefined}
				// Closing zooms back to the folder's icon.
				zoomIconPath={op}
				onCloseFunc={closeFolder}
				appMenu={appMenu}
				initialFocusRef={focusTargetRef}
				// The first click on an icon in an inactive Finder window selects
				// it as it brings the window forward (Mac OS 8.1 and 8.5); any
				// other first click only brings it forward.
				clickThrough={FINDER_CLICK_THROUGH}
			>
				<ClassicyFileBrowser
					appId={appId}
					fs={fs}
					path={op}
					dirOnClickFunc={openFolder}
					fileOnClickFunc={openFile}
					// A double-click opens every selected item under Windows'
					// modifiers (WIG App. A Tables A.2 and A.3).
					openItemsFunc={openItems}
					display={viewType}
					iconViewOptions={iconViewOptions}
					listViewOptions={listViewOptions}
					now={now}
					selectionApiRef={selectionApiRef}
					focusTargetRef={focusTargetRef}
					onSelectionChange={publishSelection}
					onSelectionTouch={touchSelection}
					reveal={reveal}
					listColumnLayout={folderColumns}
					onListColumnLayoutChange={keepFolderColumns}
					onMoveItems={onMoveItems}
					// Invisible items (the Desktop Folder) stay out of Finder windows,
					// as in Mac OS 8; the header counts them as hidden.
					showInvisible={false}
					onDeleteItems={inTrash ? undefined : trashItems}
					itemContextMenu={windowsItemContextMenu}
					commandsRef={commandsRef}
					onRenameItem={renameItem}
					backgroundContextMenu={
						windowsCommands ? backgroundContextMenu : undefined
					}
					// Explorer's Alt+Enter and Alt double-click: the selection's
					// sheet, else the folder's.
					onPropertiesItems={
						windowsCommands
							? (paths) => showProperties(paths.length > 0 ? paths : [op])
							: undefined
					}
					// Explorer's Ctrl+X, Ctrl+C and Ctrl+V (5.28): the selection
					// cut or copied, the clipboard pasted into the window's folder.
					onClipboardCommand={
						windowsCommands
							? (command, paths) => {
									if (command === "cut") cutItems(paths);
									else if (command === "copy") {
										if (!inTrash) copyItems(paths);
									} else pasteItems(op, commandsRef.current);
								}
							: undefined
					}
				/>
			</ClassicyWindow>
			{confirmingColumnReset && (
				// 8.5's movable caution alert, Reset the default (the 8.5
				// audit's F8, 13-reset-cols.png).
				<ClassicyAlert
					id={`${op}_reset_columns`}
					appId={appId}
					alertType="caution"
					movable={true}
					label={`Are you sure you want to reset the column order and width settings of the window “${windowName}” to the original layout?`}
					buttons={[
						{ id: "cancel", label: "Cancel", role: "cancel" },
						{
							id: "reset",
							label: "Reset",
							role: "normal",
							onClick: () =>
								desktopEventDispatch({
									type: "ClassicyAppFinderResetFolderColumns",
									path: op,
								}),
						},
					]}
					defaultButtonId="reset"
					onClose={() => setConfirmingColumnReset(false)}
				/>
			)}
		</>
	);
};

const FinderWindowMemo = memo(FinderWindow);

/** No open shell folder, and the icons Control Panel reads while closed. */
const NO_SHELL_FOLDERS: readonly ("myComputer" | "controlPanel")[] = [];
const NO_DESKTOP_ICONS: readonly ClassicyStoreSystemDesktopManagerIcon[] = [];

type FinderFolderWindowProps = Omit<FinderWindowProps, "dir" | "op"> & {
	path: string;
};

const FinderFolderWindow: FunctionalComponent<FinderFolderWindowProps> = ({
	path,
	fs,
	...rest
}) => {
	const size = useFinderFolderSize(path, fs);
	const shell = fs.statDirShell(path);
	if (!shell) return null;

	return (
		<FinderWindowMemo
			{...rest}
			fs={fs}
			op={path}
			dir={{ ...shell, _size: size }}
		/>
	);
};

const FinderFolderWindowMemo = memo(FinderFolderWindow);

/**
 * Windows 98 SE's Delete confirmation (Explorer's commands; shell32.dll's
 * "Confirm File Delete", "Confirm Folder Delete" and "Confirm Multiple File
 * Delete" boxes, Yes and No): shown while Finder's data holds a pending
 * Delete. Yes moves the items still there to the Trash under the trust the
 * request arrived with; No, Escape or closing moves nothing.
 */
const FinderDeleteConfirmation: FunctionalComponent<{
	appId: string;
	fs: ClassicyFileSystem;
	paths: string[];
	trust: "trusted" | "untrusted";
}> = ({ appId, fs, paths, trust }) => {
	const desktopEventDispatch = useAppManagerDispatch();
	const trashName = useClassicyTrashName();
	const present = paths.filter((path) => fs.resolve(path));
	const { title, message } = classicyDeleteConfirmation(fs, present, trashName);
	return (
		<ClassicyAlert
			id={"finder_confirm_delete"}
			appId={appId}
			alertType={"caution"}
			movable={true}
			title={title}
			label={message}
			buttons={[
				{
					id: "yes",
					label: "Yes",
					role: "default",
					onClick: () => {
						if (present.length > 0)
							moveClassicyItemsToTrash(
								fs,
								present,
								(action) => desktopEventDispatch(action, trust),
								{ confirmed: true, trust },
							);
					},
				},
				{ id: "no", label: "No", role: "cancel" },
			]}
			onClose={() =>
				desktopEventDispatch({ type: "ClassicyAppFinderConfirmDeleteClose" })
			}
		/>
	);
};

/**
 * Windows 98 SE's offer when Create Shortcut's items lie where no shortcut
 * may be made (Explorer's commands; shell32.dll's "Windows cannot create a
 * shortcut here. Do you want the shortcut to be placed on the desktop
 * instead?", in its "Shortcut" box, Yes and No): shown while Finder's data
 * holds a pending offer. Yes makes a shortcut on the desktop to each item
 * still there; No, Escape or closing makes none.
 */
const FinderDesktopShortcutOffer: FunctionalComponent<{
	appId: string;
	fs: ClassicyFileSystem;
	paths: string[];
}> = ({ appId, fs, paths }) => {
	const desktopEventDispatch = useAppManagerDispatch();
	return (
		<ClassicyAlert
			id={"finder_desktop_shortcut_offer"}
			appId={appId}
			alertType={"caution"}
			movable={true}
			title={CLASSICY_SHORTCUT_TITLE}
			label={CLASSICY_SHORTCUT_DESKTOP_OFFER}
			buttons={[
				{
					id: "yes",
					label: "Yes",
					role: "default",
					onClick: () => {
						createClassicyDesktopShortcuts(
							fs,
							paths.filter((path) => fs.resolve(path)),
							desktopEventDispatch,
						);
					},
				},
				{ id: "no", label: "No", role: "cancel" },
			]}
			onClose={() =>
				desktopEventDispatch({
					type: "ClassicyAppFinderOfferDesktopShortcutClose",
				})
			}
		/>
	);
};

export const Finder = () => {
	// Two icons on purpose (K-R1). The record's icon, which the App Switcher
	// draws, is the Finder face, matching the store's default Finder record.
	// The About box has always drawn the compact Mac.
	const appIcon = useClassicyAsset("icons", "system.macos") ?? "";
	const aboutIcon = useClassicyAsset("icons", "system.mac") ?? "";
	const appName: string = "Finder";
	const appId: string = "Finder.app";
	const desktopEventDispatch = useAppManagerDispatch();
	// Explorer's commands in the item menus (`layout.finder.commands`
	// "windows": Windows 98); absent, Mac OS 8's Finder's.
	const windowsCommands =
		useClassicyAppearanceLayout().finder?.commands === "windows";
	// Open's access key in the item menus under a package that has them
	// (WIG Appendix B Table B.5: Open O; shell32.dll's "&Open").
	const ak = useClassicyBundledAccessKeys();
	const appState = useAppManager(
		(state) => state.System.Manager.Applications.apps[appId],
	);
	// Valid data is used as stored (its identity kept for memoized reads);
	// `parseAppData` only checks it against Finder's schema.
	const finderData: FinderData =
		parseAppData<FinderData>(appId, appState?.data ?? {}) !== undefined
			? (appState?.data as FinderData)
			: {};
	const dateAndTime = useAppManager((s) => s.System.Manager.DateAndTime);
	// Memoized on the primitive fields, not the DateAndTime object's identity —
	// a fresh Date or a new object every render would invalidate the memos the
	// icon/list views depend on for `now`.
	const now = useMemo(
		() =>
			toLocalDate(
				dateAndTime.dateTime,
				classicyClockOffsetHours(dateAndTime.timeZoneOffset),
			),
		[dateAndTime.dateTime, dateAndTime.timeZoneOffset],
	);

	const fs = useClassicyFileSystem();
	const closeWindow = useClassicyWindowClose(appId);
	// The desktop's selected icons' paths (disks, the Trash, Desktop Folder
	// items; an app shortcut is no item), for Find File's "in the Finder
	// selection", as one string so the selector's value is stable.
	const desktopSelectionKey = useAppManager((s) => {
		const { icons, selectedIcons } = s.System.Manager.Desktop;
		return (selectedIcons ?? [])
			.map((id) => icons.find((icon) => icon.appId === id)?.filePath)
			.filter((path): path is string => typeof path === "string")
			.join("\n");
	});
	useEffect(() => {
		setClassicyFinderDesktopSelection(
			desktopSelectionKey ? desktopSelectionKey.split("\n") : [],
		);
	}, [desktopSelectionKey]);
	// A click on the desktop itself or on one of its icons (the icon already
	// selected too, and the contextual click) is an act on the desktop: its
	// selection, if any, is the Finder selection again. Read from the click,
	// not inferred from the store, where "the Finder in front with no window
	// focused" is also a passing state (Find File opening a folder whose
	// window has not mounted yet). In the capture phase, before the icon's
	// own handlers: a click that changes the selection publishes it after.
	useEffect(() => {
		if (typeof document === "undefined") return;
		const onDesktopClick = (e: Event) => {
			const target = e.target instanceof Element ? e.target : null;
			if (!target) return;
			const onDesktop =
				target.id === "classicyDesktop" ||
				(target.closest(".classicyDesktopIcon") !== null &&
					target.closest(".classicyWindow") === null);
			if (onDesktop) touchClassicyFinderDesktopSelection();
		};
		document.addEventListener("click", onDesktopClick, true);
		document.addEventListener("contextmenu", onDesktopClick, true);
		return () => {
			document.removeEventListener("click", onDesktopClick, true);
			document.removeEventListener("contextmenu", onDesktopClick, true);
		};
	}, []);
	const { aboutMenuItem, aboutWindow } = useClassicyAboutMenu(
		appId,
		appName,
		aboutIcon,
	);

	const prevOpenPathsRef = useRef<string[] | null>(null);
	useEffect(() => {
		const raw = appState.data ?? {};
		const appData: FinderData =
			parseAppData<FinderData>(appId, raw) !== undefined
				? (raw as FinderData)
				: {};
		if (!appData.openPaths) {
			return;
		}
		const openPaths: string[] = appData.openPaths;
		const prev = prevOpenPathsRef.current;
		if (
			prev &&
			prev.length === openPaths.length &&
			prev.every((p, i) => p === openPaths[i])
		) {
			return;
		}
		prevOpenPathsRef.current = openPaths;
		desktopEventDispatch({
			type: "ClassicyAppFinderOpenFolders",
			paths: openPaths,
		});
	}, [desktopEventDispatch, appState.data]);

	const setFolderView = useCallback(
		(path: string, viewType: "icons" | "list") => {
			desktopEventDispatch({
				type: "ClassicyAppFinderSetFolderView",
				path,
				viewType,
			});
		},
		[desktopEventDispatch],
	);

	const setFolderPopup = useCallback(
		(path: string, popup: boolean) => {
			desktopEventDispatch({
				type: "ClassicyAppFinderSetFolderPopup",
				path,
				popup,
			});
		},
		[desktopEventDispatch],
	);

	// A pop-up folder deleted for good (the Trash emptied, a host's `rmDir`, a
	// tree an adapter put in place) takes its stored kind with it, or a later
	// folder at its path would have a pop-up window nobody asked for. Only a
	// folder that was in the tree and no longer is counts: a desktop state may
	// arrive before the files it speaks of. A moved folder's entry is at its
	// new path by the time this runs (`ClassicyAppFinderPathsMoved`, sent with
	// the move), and a generated folder (`_derived`) comes and goes by itself.
	const folderPopups = finderData.folderPopups;
	const presentPopupFoldersRef = useRef<ReadonlySet<string>>(new Set());
	useEffect(() => {
		const present = new Set<string>();
		for (const path of Object.keys(folderPopups ?? {})) {
			const entry = fs.resolve(path);
			if (entry) {
				if (entry._derived !== true) present.add(path);
			} else if (presentPopupFoldersRef.current.has(path)) {
				setFolderPopup(path, false);
			}
		}
		presentPopupFoldersRef.current = present;
	}, [fs, folderPopups, setFolderPopup]);

	// Depend on the window collection, not the whole app record, so the
	// callback (passed to every folder window) is stable across data changes.
	const finderWindows = appState.windows;
	const openFolder = useCallback(
		(path: string, origin?: ClassicyZoomOrigin) => {
			const ws = getAppWindow({ windows: finderWindows }, path);
			// Opened from an icon, a window that is not open yet zooms out of
			// it; an open one only comes to the front (7.5 drew no zoom).
			if (!ws || ws.closed) noteClassicyWindowZoomSource(appId, path, origin);
			desktopEventDispatch({
				type: "ClassicyAppFinderOpenFolder",
				path,
			});

			if (ws) {
				desktopEventDispatch({
					type: "ClassicyWindowOpen",
					app: {
						id: appId,
					},
					window: ws,
				});
				desktopEventDispatch({
					type: "ClassicyWindowFocus",
					app: {
						id: appId,
					},
					window: ws,
				});
			}
		},
		[desktopEventDispatch, finderWindows],
	);

	const openFile = useCallback(
		(path: string, origin?: ClassicyZoomOrigin) => {
			const file = fs.resolve(path);
			// An application this open starts zooms out of the item's icon.
			withClassicyLaunchZoom(origin, () =>
				desktopEventDispatch({
					type: "ClassicyAppFinderOpenFile",
					file,
					path,
				}),
			);
		},
		[fs, desktopEventDispatch],
	);

	const closeFolder = useCallback(
		(path: string) => {
			desktopEventDispatch({
				type: "ClassicyAppFinderCloseFolder",
				path,
			});
		},
		[desktopEventDispatch],
	);

	// Close All: every folder window goes at once and only the one it was
	// chosen from (else the focused one) zooms back to its icon, as Mac OS
	// 8.1's Option-click on a close box erased every window and zoomed the
	// clicked one alone (Infinite Mac, story 0230-n6c).
	const closeAllFolders = useCallback(
		(from?: string) => {
			const paths: string[] = finderData.openPaths ?? [];
			const zooming =
				from ??
				paths.find(
					(path) => getAppWindow({ windows: finderWindows }, path)?.focused,
				);
			paths.forEach((path) => {
				if (path !== zooming) skipClassicyWindowCloseZoom(appId, path);
				closeWindow(path, { type: "ClassicyAppFinderCloseFolder", path });
			});
		},
		[closeWindow, finderData.openPaths, finderWindows],
	);

	const openPreferences = useCallback(() => {
		desktopEventDispatch({ type: "ClassicyAppFinderPreferencesOpen" });
	}, [desktopEventDispatch]);

	// The drives (name and icon), so the icons below follow drives being added
	// or removed — not every change to the tree, which hands out a new `fs`.
	const drivesKey = JSON.stringify(
		Object.entries(fs.filterByType("", "drive")).map(([path, metadata]) => [
			path,
			metadata._icon,
		]),
	);

	// The drive icons this Finder added (not ones a saved desktop already
	// held): taken away when their drive goes, and when the Finder unmounts.
	// A run of the effect below for the same drives (the commands changed: a
	// package switch) refreshes each icon in place, its place and order kept,
	// rather than taking it away and adding it again, which laid the whole
	// desktop out afresh, over the places a package switch carried the icons
	// to (ClassicyDesktopIconGridFollow.internal.ts).
	const addedDriveNames = useRef(new Set<string>());

	useEffect(() => {
		const drives = JSON.parse(drivesKey) as [string, string | undefined][];
		const added = addedDriveNames.current;
		const present = new Set(drives.map(([path]) => path));
		for (const name of [...added]) {
			if (present.has(name)) continue;
			added.delete(name);
			desktopEventDispatch({
				type: "ClassicyDesktopIconRemove",
				app: { id: appId, name },
			});
		}

		drives.forEach(([path, driveIcon]) => {
			const alreadyExists = useAppManager
				.getState()
				.System.Manager.Desktop.icons.some(
					(i) => i.appId === appId && i.appName === path,
				);
			if (!alreadyExists) {
				added.add(path);
			}
			desktopEventDispatch({
				type: "ClassicyDesktopIconAdd",
				app: {
					id: appId,
					name: path,
					icon: driveIcon,
				},
				event: "ClassicyAppFinderOpenFolder",
				eventData: { path },
				kind: "drive",
				// Marks the drive icon as a drop target for Finder drags.
				filePath: path,
				contextMenu: buildDriveContextMenu(path, isDriveSyncConnected(), {
					// Explorer's drives lead with Open, the default (5.23).
					open: windowsCommands,
					openAccessKey: ak("o"),
					// And offer Create Shortcut, on the desktop (10.6).
					createShortcut: windowsCommands,
					createShortcutAccessKey: ak("S"),
					// And end with Properties, the drive's sheet (2.2).
					properties: windowsCommands,
					propertiesAccessKey: ak("r"),
				}),
			});
		});
	}, [drivesKey, desktopEventDispatch, windowsCommands, ak]);

	useEffect(() => {
		const added = addedDriveNames.current;
		return () => {
			for (const name of added) {
				desktopEventDispatch({
					type: "ClassicyDesktopIconRemove",
					app: { id: appId, name },
				});
			}
			added.clear();
		};
	}, [desktopEventDispatch]);

	// My Computer and its Control Panel (Windows 98 SE's shell folders,
	// `FinderShellFolders.ts`): only while the active package shows the
	// startup disk as My Computer (`desktopIcons.startupDisk`). Absent, none
	// of this draws anything.
	const startupDiskOverride = useClassicyDesktopIconOverrides().startupDisk;
	const shellFolders =
		startupDiskOverride !== undefined
			? (finderData.shellFolders ?? NO_SHELL_FOLDERS)
			: NO_SHELL_FOLDERS;
	const showsControlPanel = shellFolders.includes("controlPanel");
	// Read only while Control Panel is open, so Finder does not re-render on
	// every desktop icon change (a drag moves one) under any other package.
	const systemMenu = useAppManager((s) =>
		showsControlPanel ? s.System.Manager.Desktop.systemMenu : undefined,
	);
	const desktopIconRecords = useAppManager((s) =>
		showsControlPanel ? s.System.Manager.Desktop.icons : NO_DESKTOP_ICONS,
	);
	const mountedApps = useClassicyMountedApps();
	const appIdentityOverrides = useClassicyAppIdentityOverrides();
	// The startup disk's shown name keys My Computer's items too: a rename or
	// a package switch renames it there.
	const startupDiskName = useClassicyVolumeNames(fs).startupDisk;
	// biome-ignore lint/correctness/useExhaustiveDependencies: drivesKey and startupDiskName stand for the drives the items list; the tree is read through the accessor
	const myComputerItems = useMemo(
		() =>
			shellFolders.includes("myComputer")
				? classicyMyComputerItems(
						fs,
						classicyCoreIcon("system.folders.controlPanels"),
						iconImageByType,
					)
				: [],
		[drivesKey, startupDiskName, shellFolders.includes("myComputer")],
	);
	const controlPanelItems = useMemo(
		() =>
			showsControlPanel
				? classicyControlPanelFolderItems(
						classicyControlPanelMenuItems({
							systemMenu: systemMenu ?? [],
							icons: desktopIconRecords,
							mountedApps,
							overrides: appIdentityOverrides,
						}),
						CLASSICY_START_MENU_CONTROL_PANEL_PREFIX,
					)
				: [],
		[
			showsControlPanel,
			systemMenu,
			desktopIconRecords,
			mountedApps,
			appIdentityOverrides,
		],
	);
	const openShellFolderItem = useCallback(
		(item: ClassicyFinderShellFolderItem) => {
			if (item.kind === "drive" && item.path) openFolder(item.path);
			else desktopEventDispatch(item.open);
		},
		[openFolder, desktopEventDispatch],
	);
	const shellFolderItemMenu = useCallback(
		(item: ClassicyFinderShellFolderItem): ClassicyMenuItem[] =>
			item.kind === "drive" && item.path
				? buildDriveContextMenu(item.path, isDriveSyncConnected(), {
						open: windowsCommands,
						openAccessKey: ak("o"),
						createShortcut: windowsCommands,
						createShortcutAccessKey: ak("S"),
						properties: windowsCommands,
						propertiesAccessKey: ak("r"),
					})
				: [
						{
							id: `${appId}_${item.id}_open`,
							title: "Open",
							...(ak("o") !== undefined ? { accessKey: ak("o") } : {}),
							...(windowsCommands ? { isDefault: true } : {}),
							onClickFunc: () => openShellFolderItem(item),
						},
					],
		[windowsCommands, ak, openShellFolderItem],
	);
	const shellFolderHelpItems = useMemo<ClassicyMenuItem[]>(
		() => [aboutMenuItem],
		[aboutMenuItem],
	);

	// Finder drags: move dragged items into a folder, a drive or the desktop
	// (its Desktop Folder), with icons dropped on the desktop placed where
	// their outline was let go.
	// A drop that moved something into an inactive Finder window activates
	// it under `layout.transfer.activateDropWindow` (5.31; WIG Ch.5 "Direct
	// Manipulation Method", p.62). Under `layout.transfer`'s copy modifier
	// and transfer menu (Windows 98) the drop's `effect` copies the items or
	// makes shortcuts to them instead (5.33, 5.34).
	const onMoveItems = useCallback<ClassicyFileBrowserMoveItems>(
		(paths, destination, outlineTopLeft, target, effect = "move") => {
			const moves = transferClassicyFileSystemItems(
				fs,
				paths,
				destination,
				desktopEventDispatch,
				effect,
				{
					desktopLocation: classicyDesktopDropLocation(outlineTopLeft),
				},
			);
			if (moves.length > 0)
				activateClassicyDropWindow(target, desktopEventDispatch);
		},
		[fs, desktopEventDispatch],
	);

	// The Trash: a folder at the root of the tree, opened by the desktop's
	// Trash icon — which shows full while anything is in it. The desktop icon
	// and the Trash window draw the active package's art at render.
	const trashFull = listClassicyTrashItems(fs).length > 0;
	const trashIcon = useClassicyTrashIcon(trashFull);
	const trashName = useClassicyTrashName();
	// The folder stores the default package's art, never the active one's, so
	// a package switch writes nothing. Runs on every tree change (`fs` is
	// handed out afresh), so it must stay idempotent: it writes only to create
	// the Trash or to heal a stale stored `_icon` (an older build's art under
	// another package, or a file this build no longer ships), and again when
	// the default package registers its art after mount.
	const storedTrashIcon = useClassicyStoredTrashIcon();
	useEffect(() => {
		ensureClassicyTrash(fs, storedTrashIcon);
	}, [fs, storedTrashIcon]);
	useEffect(() => {
		desktopEventDispatch({
			type: "ClassicyDesktopIconAdd",
			app: {
				id: "Trash",
				name: "Trash",
				icon: trashIcon,
			},
			kind: "trash",
			filePath: CLASSICY_TRASH_PATH,
			noLaunch: true,
			event: "ClassicyAppFinderOpenFolder",
			eventData: { path: CLASSICY_TRASH_PATH },
			contextMenu: [
				{
					id: "finder_trash_open",
					title: "Open",
					...(ak("o") !== undefined ? { accessKey: ak("o") } : {}),
					// The command a double-click on the icon runs: the menu's
					// default item, which Windows draws bold (WIG Ch.7 "Types of
					// Menu Items" (pp.108–109), Figure 7.5 "Default Item").
					isDefault: true,
					// Opened from its icon, like a double-click: 8.1's contextual
					// Open zoomed from the icon (Infinite Mac, story 0230-n6c).
					onClickFunc: () => {
						const trash = getAppWindow(
							useAppManager.getState().System.Manager.Applications.apps[appId],
							CLASSICY_TRASH_PATH,
						);
						if (!trash || trash.closed) {
							noteClassicyWindowZoomSource(
								appId,
								CLASSICY_TRASH_PATH,
								typeof document === "undefined"
									? undefined
									: classicyZoomOriginForPath(document, CLASSICY_TRASH_PATH),
							);
						}
						desktopEventDispatch({
							type: "ClassicyAppFinderOpenFolder",
							path: CLASSICY_TRASH_PATH,
						});
					},
				},
				{
					id: "finder_trash_empty",
					// Named after the Trash as the package shows it: "Empty
					// Recycle Bin" under Windows 98 (1.15), its access key B
					// (shell32.dll's "Empty Recycle &Bin").
					title: `Empty ${trashName}`,
					...(ak("b") !== undefined && /b/i.test(trashName)
						? { accessKey: ak("b") }
						: {}),
					confirms: true,
					// Dimmed while the Trash holds nothing, as Special's is.
					disabled: !trashFull,
					onClickFunc: () =>
						desktopEventDispatch({
							type: "ClassicyDesktopShowSystemDialog",
							dialog: "emptyTrash",
						}),
				},
				// Explorer's Create Shortcut (Windows 98 SE's Recycle Bin menu,
				// shell32.dll): the Trash lies at the root of the tree, so its
				// shortcut is offered on the desktop.
				...(windowsCommands
					? [
							{ id: "spacer" },
							classicyCreateShortcutMenuItem("finder_trash", ak, () =>
								desktopEventDispatch({
									type: "ClassicyAppFinderOfferDesktopShortcut",
									paths: [CLASSICY_TRASH_PATH],
								}),
							),
							// Explorer's Properties, last (2.2): the Trash's sheet.
							{ id: "spacer" },
							{
								id: "finder_trash_properties",
								title: CLASSICY_PROPERTIES_TITLE,
								...(ak("r") !== undefined ? { accessKey: ak("r") } : {}),
								onClickFunc: () =>
									desktopEventDispatch(
										classicyPropertiesOpenAction({
											paths: [CLASSICY_TRASH_PATH],
										}),
									),
							},
						]
					: []),
			],
		});
	}, [
		trashIcon,
		trashFull,
		desktopEventDispatch,
		ak,
		windowsCommands,
		trashName,
	]);

	const trashItems = useCallback(
		(paths: string[]) => {
			// A list's remembered selection can name items moved away since.
			const present = paths.filter((path) => fs.resolve(path));
			if (present.length > 0) {
				moveClassicyItemsToTrash(fs, present, desktopEventDispatch);
			}
		},
		[fs, desktopEventDispatch],
	);
	const restoreItems = useCallback(
		(paths: string[]) => {
			const items = paths.filter((path) => isClassicyTrashItem(fs, path));
			if (items.length > 0) {
				restoreClassicyTrashItems(fs, items, desktopEventDispatch);
			}
		},
		[fs, desktopEventDispatch],
	);
	// Rename an item in place (a slow click on its name in an icon view):
	// windows open on it follow it, a refusal is told in an alert.
	const renameItem = useCallback(
		(path: string, name: string) =>
			renameClassicyFileSystemItem(fs, path, name, desktopEventDispatch),
		[fs, desktopEventDispatch],
	);
	// Open an item as a double-click on it does: a folder (or drive) in a
	// window, a file in its application.
	const openItem = useCallback(
		(path: string) => {
			const entry = fs.resolve(path);
			if (!entry) return;
			if (
				entry._type === ClassicyFileSystemEntryFileType.Directory ||
				entry._type === ClassicyFileSystemEntryFileType.Drive
			) {
				openFolder(path);
			} else {
				openFile(path);
			}
		},
		[fs, openFolder, openFile],
	);
	// Explorer's File ▸ New ▸ (5.40, 10.3): a folder, or a registered type
	// (the mounted apps' `creates`), named "New Folder", "New Folder (2)"…
	// (10.10), made in `folder`, its icon where the menu was opened (else
	// the first free cell), selected alone and its name edited at once.
	const creatableTypes = useClassicyCreatableFileTypes();
	const newItem = useCallback(
		(
			folder: string,
			what: ClassicyNewItemKind,
			commands: ClassicyFileBrowserCommands | null,
			at?: [number, number],
		) => {
			if (!classicyCanMakeItemIn(fs, folder)) return;
			const path = classicyNewItemPath(fs, folder, what);
			commands?.place(path, at);
			if (!makeClassicyNewItem(fs, path, what)) return;
			commands?.select([path]);
			commands?.rename(path);
		},
		[fs],
	);
	// Explorer's Create Shortcut (10.6; WIG Ch.10 p.210): a shortcut beside
	// each item, "Shortcut to <name>" ("Shortcut (2) to <name>" on a clash),
	// placed in the first free cell and selected in the window; on the
	// desktop when the item is a Desktop Folder item; for items whose folder
	// takes none (a drive, an item of a derived folder), Windows 98's offer
	// of the desktop instead.
	const createShortcuts = useCallback(
		(paths: string[], commands: ClassicyFileBrowserCommands | null) => {
			classicyCreateShortcuts(fs, paths, desktopEventDispatch, commands);
		},
		[fs, desktopEventDispatch],
	);
	// Explorer's Cut, Copy, Paste and Paste Shortcut of files (5.28; WIG
	// Ch.5 "Command Method", pp.59-61): the file clipboard
	// (`ClassicyFileClipboard.ts`) holds the items; a Paste into a folder
	// moves a Cut's (emptying it) or copies a Copy's (keeping it), the
	// pasted items placed and selected; Paste Shortcut makes shortcuts to a
	// Copy's.
	const cutItems = useCallback(
		(paths: string[]) => {
			classicyCutItems(fs, paths);
		},
		[fs],
	);
	const copyItems = useCallback(
		(paths: string[]) => {
			classicyCopyItems(fs, paths);
		},
		[fs],
	);
	const pasteItems = useCallback(
		(
			folder: string,
			commands: ClassicyFileBrowserCommands | null,
			at?: [number, number],
		) => {
			classicyPasteItems(
				fs,
				{ kind: "folder", path: folder },
				desktopEventDispatch,
				{ commands, at },
			);
		},
		[fs, desktopEventDispatch],
	);
	const pasteShortcuts = useCallback(
		(
			folder: string,
			commands: ClassicyFileBrowserCommands | null,
			at?: [number, number],
		) => {
			classicyPasteShortcuts(
				fs,
				{ kind: "folder", path: folder },
				desktopEventDispatch,
				{ commands, at },
			);
		},
		[fs, desktopEventDispatch],
	);
	// An item's Cut and Copy (Windows 98 SE's item menu, shell32.dll: after
	// Open and the verbs), on the items the menu acts on.
	const transferItems = useCallback(
		(targets: () => string[]): ClassicyMenuItem[] => [
			classicyCutMenuItem("finder_item", ak, () => cutItems(targets()), {
				disabled: !targets().some((target) => classicyCanCut(fs, target)),
			}),
			classicyCopyMenuItem("finder_item", ak, () => copyItems(targets()), {
				disabled: !targets().some((target) => classicyCanCopy(fs, target)),
			}),
		],
		[fs, ak, cutItems, copyItems],
	);
	// The item's handler's verbs, after Open (10.6; WIG Ch.10 "Registering
	// Commands", pp.200-201): those of the app that opens the item's type,
	// run on each target that app opens too.
	const fileVerbs = useClassicyFileVerbs();
	const verbItems = useCallback(
		(path: string, targets: () => string[]): ClassicyMenuItem[] => {
			const verbs = fileVerbs(fs.resolve(path)?._type);
			if (verbs.length === 0) return [];
			const handler = verbs[0].appId;
			return classicyVerbMenuItems(
				"finder_item",
				ak,
				verbs,
				() =>
					targets().filter(
						(target) =>
							fileVerbs(fs.resolve(target)?._type)[0]?.appId === handler,
					),
				desktopEventDispatch,
			);
		},
		[fs, fileVerbs, ak, desktopEventDispatch],
	);
	// Explorer's Properties (2.2; WIG Ch.5 "Properties", p.51): the items'
	// property sheet, or the open one brought forward.
	const showProperties = useCallback(
		(paths: string[]) => {
			if (paths.length > 0)
				desktopEventDispatch(classicyPropertiesOpenAction({ paths }));
		},
		[desktopEventDispatch],
	);
	const propertiesItem = useCallback(
		(targets: () => string[]): ClassicyMenuItem => ({
			id: "finder_item_properties_sheet",
			title: CLASSICY_PROPERTIES_TITLE,
			...(ak("r") !== undefined ? { accessKey: ak("r") } : {}),
			onClickFunc: () => showProperties(targets()),
		}),
		[ak, showProperties],
	);
	// The first command of an item's menu: Open, or "Open With…" for a file
	// whose type only the Finder opens under `layout.files.unregisteredOpen`
	// "openWith" (WIG Ch.10 "Registering File Extensions", p.192: Open With
	// is an unregistered type's default command; shell32.dll's "Open With...").
	const openTitle = useCallback(
		(path: string) =>
			classicyFinderOpensWithDialog(
				fs.resolve(path),
				useAppManager.getState().System.Manager.Applications,
			)
				? "Open With\u2026"
				: "Open",
		[fs],
	);
	// Every item of a selection a double-click opens (the list view, under
	// `layout.selection.modifiers` "windows"), each as openItem opens it.
	const openItems = useCallback(
		(paths: string[]) => {
			for (const path of paths) openItem(path);
		},
		[openItem],
	);
	// Right-click on an item: Restore in the Trash, Move To Trash elsewhere —
	// acting on the whole selection when the item is part of it. Under
	// Explorer's commands (`layout.finder.commands` "windows") Open comes
	// first, the menu's default item, the command a double-click runs, which
	// Windows draws bold (WIG Ch.7 "Icon Pop-up Menus", pp.102-103); Mac OS
	// 8's Finder sets no default item in a contextual menu (HIGOS8
	// "Contextual Menus", pp.94-95: "you should not set a default item"), so
	// its menus are as they were. Rename, Create Shortcut and Properties are
	// Windows' (Tables 7.1-7.2); the menus keep the commands Classicy has,
	// and it has no Make Alias or Get Info.
	const itemContextMenu = useCallback(
		(
			path: string,
			selectedPaths: string[],
			commands: ClassicyFileBrowserCommands | null,
		): ClassicyMenuItem[] | undefined => {
			const targets = selectedPaths.includes(path) ? selectedPaths : [path];
			// An Extension's menu leads with Properties, its default: the
			// control panel that sets it up (9.3; WIG Ch.9 p.176), which a
			// double-click opens too.
			const panelId = windowsCommands
				? classicyExtensionControlPanelId(fs.resolve(path))
				: undefined;
			const open: ClassicyMenuItem[] = !windowsCommands
				? []
				: panelId
					? [
							{
								id: "finder_item_properties",
								title: "Properties",
								accessKey: ak("r"),
								isDefault: true,
								onClickFunc: () => openItem(path),
							},
						]
					: [
							{
								id: "finder_item_open",
								title: openTitle(path),
								accessKey: ak("o"),
								isDefault: true,
								onClickFunc: () => openItem(path),
							},
						];
			// Explorer's Properties ends every item's menu (2.2), an
			// Extension's but its own (its Properties is its control panel).
			const properties: ClassicyMenuItem[] =
				windowsCommands && !panelId
					? [{ id: "spacer" }, propertiesItem(() => targets)]
					: [];
			if (isClassicyTrashItem(fs, path)) {
				return [
					...open,
					{
						id: "finder_item_restore",
						title: "Restore",
						...(ak("e") !== undefined ? { accessKey: ak("e") } : {}),
						onClickFunc: () => restoreItems(targets),
					},
					// Windows 98's Recycle Bin items take Cut (a Paste takes
					// them out), not Copy (5.28).
					...(windowsCommands
						? [{ id: "spacer" }, transferItems(() => targets)[0]]
						: []),
					...properties,
				];
			}
			if (isInClassicyTrash(fs, path))
				return open.length > 0 ? [...open, ...properties] : undefined;
			if (windowsCommands) {
				// Explorer's item menu (Windows 98 SE, shell32.dll): Open, the
				// handler's verbs, then Create Shortcut, Delete and Rename;
				// Rename only for one item that may be.
				return [
					...open,
					...verbItems(path, () => targets),
					{ id: "spacer" },
					// Explorer's Cut and Copy (5.28).
					...transferItems(() => targets),
					{ id: "spacer" },
					classicyCreateShortcutMenuItem("finder_item", ak, () =>
						createShortcuts(targets, commands),
					),
					classicyDeleteMenuItem("finder_item", ak, () => trashItems(targets)),
					classicyRenameMenuItem(
						"finder_item",
						ak,
						() => commands?.rename(path),
						targets.length !== 1 || !classicyCanRename(fs, path),
					),
					...properties,
				];
			}
			return [
				...open,
				{
					id: "finder_item_move_to_trash",
					title: "Move To Trash",
					onClickFunc: () => trashItems(targets),
				},
			];
		},
		[
			fs,
			windowsCommands,
			openItem,
			restoreItems,
			trashItems,
			ak,
			verbItems,
			createShortcuts,
			openTitle,
			propertiesItem,
			transferItems,
		],
	);
	// A desktop file or folder icon's menu under Explorer's commands
	// (`layout.finder.commands` "windows"), stored with the icon: the same as
	// the item's in a window (Open, then Move To Trash, for the desktop's
	// selected items when it is one of them). Open runs the latest openItem
	// (through a ref), so the menu need not be rebuilt each time Finder's
	// windows change. Mac OS 8's Finder stores none (null, below, clears one
	// a Windows session stored), as before.
	const openItemRef = useRef(openItem);
	useLayoutEffect(() => {
		openItemRef.current = openItem;
	}, [openItem]);
	const desktopItemContextMenu = useCallback(
		(path: string): ClassicyMenuItem[] => {
			const selectedDesktopPaths = () => {
				const desktop = useAppManager.getState().System.Manager.Desktop;
				const selected = new Set(desktop.selectedIcons ?? []);
				return desktop.icons.flatMap((icon) =>
					icon.filePath !== undefined &&
					icon.appId.startsWith(CLASSICY_DESKTOP_ITEM_ICON_PREFIX) &&
					selected.has(icon.appId)
						? [icon.filePath]
						: [],
				);
			};
			const targets = () => {
				const selectedPaths = selectedDesktopPaths();
				return selectedPaths.includes(path) ? selectedPaths : [path];
			};
			return [
				{
					id: "finder_item_open",
					title: openTitle(path),
					...(ak("o") !== undefined ? { accessKey: ak("o") } : {}),
					isDefault: true,
					onClickFunc: () => openItemRef.current(path),
				},
				...verbItems(path, targets),
				{ id: "spacer" },
				// Explorer's Cut and Copy (5.28), for the desktop's selected
				// items when this is one.
				...transferItems(targets),
				{ id: "spacer" },
				// Explorer's Create Shortcut, Delete and Rename (Windows 98 SE,
				// shell32.dll), for the desktop's selected items when this is
				// one.
				classicyCreateShortcutMenuItem("finder_item", ak, () =>
					createShortcuts(targets(), null),
				),
				classicyDeleteMenuItem("finder_item", ak, () => trashItems(targets())),
				classicyRenameMenuItem("finder_item", ak, () => {
					if (targets().length === 1 && classicyCanRename(fs, path))
						startClassicyDesktopIconRename(
							`${CLASSICY_DESKTOP_ITEM_ICON_PREFIX}${path}`,
						);
				}),
				// Explorer's Properties, last (2.2): the desktop's selected
				// items' sheet when this is one.
				{ id: "spacer" },
				propertiesItem(targets),
			];
		},
		[
			trashItems,
			ak,
			fs,
			verbItems,
			createShortcuts,
			openTitle,
			propertiesItem,
			transferItems,
		],
	);

	// Mirror the Desktop Folder onto the desktop: an icon for each item in it,
	// none for items that have left it. Runs again whenever the tree changes
	// (`fs` is handed out afresh on every change), so icons follow items
	// dragged in or out.
	useEffect(() => {
		const folder = classicyDesktopFolderPath(fs);
		const items = folder ? fs.filterByType(folder, undefined, false) : {};
		const paths = new Set(
			Object.keys(items).map((name) => `${folder}${fs.separator}${name}`),
		);
		for (const path of paths) {
			const action = classicyDesktopItemIconAction(fs, path);
			if (action) {
				desktopEventDispatch({
					...action,
					contextMenu: windowsCommands ? desktopItemContextMenu(path) : null,
				});
			}
		}
		for (const icon of useAppManager.getState().System.Manager.Desktop.icons) {
			if (
				icon.appId.startsWith(CLASSICY_DESKTOP_ITEM_ICON_PREFIX) &&
				!paths.has(icon.appId.slice(CLASSICY_DESKTOP_ITEM_ICON_PREFIX.length))
			) {
				desktopEventDispatch({
					type: "ClassicyDesktopIconRemove",
					app: { id: icon.appId },
				});
			}
		}
	}, [fs, desktopEventDispatch, windowsCommands, desktopItemContextMenu]);

	const getHeaderString = useCallback(
		(dir: ClassicyFileSystemEntryMetadata) => {
			const sizeText =
				dir._size === undefined
					? "Calculating…"
					: dir._size === -1
						? "—"
						: fs.formatSize(dir._size);
			return (
				dir._count +
				" items" +
				(dir._countHidden ? ` (${dir._countHidden} hidden)` : "") +
				", " +
				sizeText
			);
		},
		[fs],
	);

	const standardViews = useMemo(
		() => resolveStandardViews(finderData),
		[finderData],
	);

	// The item the Finder last revealed (Find File's Open Enclosing Folder),
	// for the window of the folder that holds it.
	const revealPath = finderData.reveal?.path;
	const revealSeq = finderData.reveal?.seq;
	const reveal = useMemo(
		() =>
			revealPath === undefined || revealSeq === undefined
				? undefined
				: {
						folder: revealPath.slice(0, revealPath.lastIndexOf(":")),
						value: { paths: [revealPath], key: revealSeq },
					},
		[revealPath, revealSeq],
	);

	return (
		<ClassicyApp
			id={appId}
			name={appName}
			icon={appIcon}
			showDesktopIcon={false}
			showInApplicationsFolder={false}
			// The desktop is Finder's own surface: clicking it, or an icon on it,
			// leaves Finder focused with no window active — don't raise one.
			restoreWindowFocus={false}
			// The Finder never quits on Mac OS (its File menu has no Quit),
			// so it gets no automatic Quit item.
			quitMenuItem={false}
			defaultWindow={
				finderData.openPaths?.length
					? finderData.openPaths.at(0)
					: "Macintosh HD"
			}
		>
			{finderData.openPaths && finderData.openPaths.length > 0
				? finderData.openPaths.map((p: string, idx: number) => (
						<FinderFolderWindowMemo
							key={`${appName}_${p}`}
							path={p}
							appId={appId}
							idx={idx}
							closeFolder={closeFolder}
							closeAllFolders={closeAllFolders}
							closeWindow={closeWindow}
							setFolderView={setFolderView}
							setFolderPopup={setFolderPopup}
							openFolder={openFolder}
							openFile={openFile}
							openItems={openItems}
							getHeaderString={getHeaderString}
							fs={fs}
							aboutMenuItem={aboutMenuItem}
							openPreferences={openPreferences}
							// A path absent from folderViews follows the standard views'
							// appearance but still opens in list — the standard-view
							// options configure how each view looks, not which view a
							// new window opens in. A default-view-type preference is an
							// explicit non-goal of this design.
							viewType={finderData.folderViews?.[p] ?? "list"}
							popup={finderData.folderPopups?.[p] === true}
							iconViewOptions={standardViews.icons}
							listViewOptions={standardViews.list}
							now={now}
							onMoveItems={onMoveItems}
							trashItems={trashItems}
							restoreItems={restoreItems}
							renameItem={renameItem}
							itemContextMenu={itemContextMenu}
							trashIcon={trashIcon}
							windowsCommands={windowsCommands}
							creatableTypes={creatableTypes}
							newItem={newItem}
							createShortcuts={createShortcuts}
							showProperties={showProperties}
							cutItems={cutItems}
							copyItems={copyItems}
							pasteItems={pasteItems}
							pasteShortcuts={pasteShortcuts}
							reveal={reveal?.folder === p ? reveal.value : undefined}
						/>
					))
				: null}
			{shellFolders.map((folder, index) => (
				<FinderShellFolderWindow
					key={`${appName}_shell_${folder}`}
					appId={appId}
					folder={folder}
					title={
						folder === "myComputer"
							? (startupDiskOverride?.name ??
								CLASSICY_CONTROL_PANEL_FOLDER_NAME)
							: CLASSICY_CONTROL_PANEL_FOLDER_NAME
					}
					icon={
						folder === "myComputer"
							? (startupDiskOverride?.icon ??
								iconImageByType(ClassicyFileSystemEntryFileType.Drive))
							: classicyCoreIcon("system.folders.controlPanels")
					}
					items={folder === "myComputer" ? myComputerItems : controlPanelItems}
					idx={(finderData.openPaths?.length ?? 0) + index}
					openItem={openShellFolderItem}
					itemContextMenu={shellFolderItemMenu}
					close={() =>
						closeWindow(classicyFinderShellFolderWindowId(folder), {
							type: CLASSICY_FINDER_CLOSE_SHELL_FOLDER_ACTION,
							folder,
						})
					}
					onClosed={() =>
						desktopEventDispatch({
							type: CLASSICY_FINDER_CLOSE_SHELL_FOLDER_ACTION,
							folder,
						})
					}
					windowsCommands={windowsCommands}
					helpItems={shellFolderHelpItems}
				/>
			))}
			{finderData.confirmDelete ? (
				<FinderDeleteConfirmation
					appId={appId}
					fs={fs}
					paths={finderData.confirmDelete.paths}
					trust={finderData.confirmDelete.trust}
				/>
			) : null}
			{finderData.desktopShortcutOffer ? (
				<FinderDesktopShortcutOffer
					appId={appId}
					fs={fs}
					paths={finderData.desktopShortcutOffer.paths}
				/>
			) : null}
			{/* Explorer's property sheets (2.2) and Open With (10.1). */}
			{(finderData.properties ?? []).map((sheet, index) => (
				<ClassicyFilePropertiesWindow
					key={sheet.key}
					appId={appId}
					fs={fs}
					paths={sheet.paths}
					targetAppId={sheet.appId}
					index={index}
					trashIcon={trashIcon}
				/>
			))}
			{/* A document no application opens: Windows' Open With
			    (`layout.files.unregisteredOpen` "openWith"), else Easy Open's
			    question (Mac OS 8.1). */}
			{finderData.openWith ? (
				finderData.openWith.trust !== undefined ? (
					<ClassicyOpenWithDialog
						appId={appId}
						fs={fs}
						path={finderData.openWith.path}
					/>
				) : (
					<FinderOpenWith
						key={finderData.openWith.path}
						path={finderData.openWith.path}
						selected={finderData.openWith.selected}
						finderAlert={finderData.openWith.finderAlert === true}
					/>
				)
			) : null}
			{aboutWindow}
			{appState.data?.showAboutThisComputer ? (
				<FinderAboutThisComputer />
			) : null}
			{finderData.showPreferences ? <FinderPreferences /> : null}
		</ClassicyApp>
	);
};
