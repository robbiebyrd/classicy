import "./ClassicyFileOpenDialog.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	type KeyboardEvent,
	type MouseEvent,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useClassicyAppIdentity } from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import { readClassicyThemeVar } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetricReader";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { toLocalDate } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { ClassicyBevelButton } from "@/SystemFolder/SystemResources/BevelButton/ClassicyBevelButton";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { classicyScreenMenuBarUnderside } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";
import {
	CLASSICY_WINDOWS_FILE_NAME_REFUSAL,
	classicyFirstFreeNameAmong,
	classicyWindowsFileNames,
	isClassicyValidFileName,
} from "@/SystemFolder/SystemResources/File/ClassicyFileNames";
import { ClassicyHelpButton } from "@/SystemFolder/SystemResources/HelpButton/ClassicyHelpButton";
import { ClassicyIconImage } from "@/SystemFolder/SystemResources/Icon/ClassicyIconImage.internal";
import { ClassicyInput } from "@/SystemFolder/SystemResources/Input/ClassicyInput";
import { ClassicyInputDialog } from "@/SystemFolder/SystemResources/InputDialog/ClassicyInputDialog";
import { useKeyboardEquivalents } from "@/SystemFolder/SystemResources/Keyboard/useKeyboardEquivalents";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyPixelArt } from "@/SystemFolder/SystemResources/PixelArt/ClassicyPixelArt";
import { ClassicyPopUpMenu } from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";
import { ClassicyScrollArea } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea";
import { useClassicyFitsBarPolicy } from "@/SystemFolder/SystemResources/ScrollArea/useClassicyFitsScrollBars";
import {
	ClassicyTree,
	type ClassicyTreeNode,
} from "@/SystemFolder/SystemResources/Tree/ClassicyTree";
import {
	ClassicyWindow,
	type ClassicyWindowPositionX,
	type ClassicyWindowPositionY,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { classicyWindowRoom } from "@/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal";
import { ClassicyWindowSelfPadding } from "@/SystemFolder/SystemResources/Window/ClassicyWindowSelfPadding";
import {
	type ClassicyFileDialogLocation,
	type ClassicyFileDialogSort,
	classicyFileDialogPlaceOf,
	classicyFileDialogRectShows,
	normalizeClassicyFileDialogs,
} from "./ClassicyFileDialogMemory.internal";
import {
	type ClassicyFileDialogEntry,
	type ClassicyFileDialogVolume,
	ClassicyFileExistsError,
} from "./ClassicyFileDialogVolume";
import {
	ClassicyNavigationBrowser,
	type ClassicyNavigationRow,
} from "./ClassicyNavigationBrowser.internal";
import "./ClassicyNavigationDialog.scss";
import { ClassicyFileDialogRemoveFavorite } from "./ClassicyFileDialogRemoveFavorite.internal";

/** One chosen file, as handed to `onOpenFunc`. */
export type ClassicyFileOpenSelection = {
	/** Id of the volume the file lives on. */
	volumeId: string;
	/** Folder names from the volume root to the file's parent folder. */
	path: string[];
	/** The file's listing entry, including any opaque `meta` the volume attached. */
	entry: ClassicyFileDialogEntry;
};

/** One choice in a save dialog's Format pop-up. */
export type ClassicyFileSaveFormat = {
	/** Shown in the Format pop-up, e.g. "HyperCard Stack". */
	label: string;
	/** Non-editable suffix auto-appended to the name, e.g. ".stack". */
	extension: string;
	/** ClassicyFileSystemEntryFileType value for the created entry. */
	fileType: string;
	/** Icon for the created entry; the volume falls back to iconImageByType. */
	icon?: string;
	/** Lazy content provider, called only when the user commits a save. */
	data: () => string | Promise<string>;
};

/** What was written, as handed to `onSaveFunc`. */
export type ClassicyFileSaveResult = {
	/** Id of the volume written to. */
	volumeId: string;
	/** Folder names from the volume root to the target folder (`[]` = root). */
	path: string[];
	/** The committed file name; includes the extension. */
	fileName: string;
	/** The format the user chose. */
	format: ClassicyFileSaveFormat;
};

type ClassicyFileDialogSharedProps = {
	/** Window id; must be unique per dialog. Also prefixes the ids of its controls. */
	id: string;
	/** Id of the owning app (the enclosing `ClassicyApp`). */
	appId: string;
	/**
	 * Shows the dialog when true; renders nothing when false. Each false → true
	 * transition starts a fresh session (selection, name and folder caches
	 * reset), shown at the volume and folder the app's dialog was last left
	 * at this session (`apps[appId].session.fileDialog`, Open and Save alike),
	 * else the first volume's top. The dialog never closes itself — set this
	 * false from your callbacks.
	 */
	open: boolean;
	/**
	 * Title-bar text (Navigation Services' `windowTitle`). Defaults to
	 * `"Open"` or `"Save"` by mode, or, where the package's file dialog is
	 * Navigation Services' (Platinum, Mac OS 8.5), `"Open: <app>"` or
	 * `"Save: <app>"`, the owning app's name as the package shows it
	 * (NavSvcs.22's `clientName`).
	 */
	title?: string;
	/**
	 * Volumes offered in the Volume pop-up; the first is shown on open. Build
	 * them with `desktopVolume(fs)` / `fileSystemVolume(fs, drive)` or implement
	 * `ClassicyFileDialogVolume`. Keep the array stable (e.g. `useMemo`).
	 */
	volumes: ClassicyFileDialogVolume[];
	/**
	 * Called when Cancel, Escape or Command-period fires, and, under a layout
	 * whose `dialog.caption` is `"titled"` (Windows 98), by the caption's
	 * Close box (drawn unavailable without it).
	 */
	onCancelFunc?: () => void;
	/**
	 * A line of instructions under the Name or Show row, in the small
	 * system font (Navigation Services' `message`, NavSvcs.22: Sherlock's
	 * "Save these search criteria"). Drawn only by a package whose file
	 * dialog is Navigation Services' (`layout.fileDialog.kind`).
	 */
	message?: string;
	/**
	 * Called when the Help button is clicked (Navigation Services' dialogs
	 * have one at their lower left; it is dimmed without this).
	 */
	onHelpFunc?: () => void;
	/** Extra class names, merged onto the dialog window after the component's own. */
	className?: string;
	/** Inline style, merged onto the dialog window after the component's own. */
	style?: CSSProperties;
};

export type ClassicyFileDialogOpenProps = ClassicyFileDialogSharedProps & {
	/** Selects open mode; set for you by `ClassicyFileOpenDialog`. */
	mode: "open";
	/**
	 * `"single"` picks one file; `"multi"` adds Command/Ctrl-click to toggle and
	 * Shift-click to extend within one folder. Defaults to `"single"`.
	 */
	selectionMode?: "single" | "multi";
	/**
	 * Entries for the Show pop-up (shown only when non-empty); the first is
	 * active on open. `types` lists the `fileType`s that stay selectable —
	 * `null` means all; other files are dimmed. Folders are never filtered.
	 */
	fileTypeFilters?: { label: string; types: string[] | null }[];
	/**
	 * Called with the chosen files when Open is clicked, Return is pressed or a
	 * file is double-clicked. Never called with an empty array.
	 */
	onOpenFunc: (selections: ClassicyFileOpenSelection[]) => void;
};

export type ClassicyFileDialogSaveProps = ClassicyFileDialogSharedProps & {
	/** Selects save mode; set for you by `ClassicyFileSaveDialog`. */
	mode: "save";
	/**
	 * At least one; the first is the default selection. The Format pop-up is
	 * shown only when there is more than one.
	 */
	formats: ClassicyFileSaveFormat[];
	/** Pre-filled name, extension NOT included. Defaults to `""`. */
	defaultFileName?: string;
	/** Called after the active volume's `write` succeeds. */
	onSaveFunc: (saved: ClassicyFileSaveResult) => void;
	/**
	 * Called with the thrown error when a save or New Folder fails; the dialog
	 * also shows its own stop alert.
	 */
	onErrorFunc?: (error: unknown) => void;
};

/** Props for `ClassicyFileDialog`: open or save mode, discriminated by `mode`. */
export type ClassicyFileDialogProps =
	| ClassicyFileDialogOpenProps
	| ClassicyFileDialogSaveProps;

const SEP = "\u0000";

// Module-level, so the window's position memos keep one identity. Where
// Mac OS opens the Standard File box (`resolvePosition`'s `"standardFile"`):
// centered across, a fifth of the screen's height beside it under the menu
// bar. Measured on Infinite Mac: Mac OS 8.1's box (Stickies' Export Text…,
// 223 px tall) at y 71 on 640×480 and 129 on 1024×768, System 7.5.3's
// (227 px, 360 wide) at (140, 71) on 640×480.
const STANDARD_FILE_POSITION: [
	ClassicyWindowPositionX,
	ClassicyWindowPositionY,
] = ["center", "standardFile"];
// Where Mac OS 8.5's Navigation Services opens a dialog with no place stored:
// centered under the menu bar, its shadow counted (`resolvePosition`'s
// `"navigation"`; Save at (105, 103), Open at (105, 106) on 640×480).
const NAVIGATION_POSITION: [ClassicyWindowPositionX, ClassicyWindowPositionY] =
	["center", "navigation"];

type FolderState = ClassicyFileDialogEntry[] | "loading" | "error";

const cacheKey = (volumeId: string, path: string[]) =>
	[volumeId, ...path].join(SEP);

/**
 * The standard Mac OS 8 file dialog, a movable modal window (HIGOS8 Ch.3
 * "Movable Modal Dialog Boxes", p.59: no close box) that browses the
 * Classicy file system — or any `ClassicyFileDialogVolume` — in open or save
 * mode. Prefer the `ClassicyFileOpenDialog` / `ClassicyFileSaveDialog`
 * wrappers, which fix `mode`.
 *
 * Folders load lazily as they are expanded. Escape / Command-period cancel.
 * The dialog is controlled by `open` and never closes itself.
 */

/**
 * The shown name of the folder at `path` (non-empty) in `volume`: the
 * volume's `displayName` (a drive's shown name), else its last segment.
 */
const classicyFileDialogFolderName = (
	volume: ClassicyFileDialogVolume,
	path: string[],
): string => volume.displayName?.(path) ?? path[path.length - 1] ?? "";

export const ClassicyFileDialog: FunctionalComponent<
	ClassicyFileDialogProps
> = (props) => {
	const {
		id,
		appId,
		open,
		volumes,
		onCancelFunc,
		className,
		style,
		message,
		onHelpFunc,
	} = props;
	const appManagerDispatch = useAppManagerDispatch();
	const dialogBodyRef = useRef<HTMLDivElement | null>(null);
	const mode = props.mode;
	const selectionMode =
		props.mode === "open" ? (props.selectionMode ?? "single") : "single";
	const fileTypeFilters =
		props.mode === "open" ? props.fileTypeFilters : undefined;
	const formats = props.mode === "save" ? props.formats : [];

	const [activeVolumeId, setActiveVolumeId] = useState(volumes[0]?.id);
	// The file list keeps its vertical bar while its items fit under a
	// package that keeps the bars (System 7's Standard File, HIG7 p.160).
	const wellVerticalPolicy = useClassicyFitsBarPolicy();
	const [folders, setFolders] = useState<Map<string, FolderState>>(new Map());
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const [filterIndex, setFilterIndex] = useState(0);
	// save-mode state
	const [fileName, setFileName] = useState("");
	const [formatIndex, setFormatIndex] = useState(0);
	const [saving, setSaving] = useState(false);
	// final file name (extension included) awaiting the Replace confirmation
	const [replacePrompt, setReplacePrompt] = useState<string | null>(null);
	const [newFolderOpen, setNewFolderOpen] = useState(false);
	const [errorPrompt, setErrorPrompt] = useState<
		"save" | "folder" | "folderCollision" | null
	>(null);
	// node id → selection payload, rebuilt whenever buildNodes actually runs
	const nodeIndex = useRef(new Map<string, ClassicyFileOpenSelection>());

	const activeVolume = volumes.find((v) => v.id === activeVolumeId);
	// System 7.5's Standard File box goes to the desktop with its Desktop
	// button (`*-755-dialog-standardfile-layout.png`): the volume
	// `desktopVolume(fs)` builds, when one is offered.
	const desktopVolumeOffered = volumes.find((v) => v.id === "desktop");
	// A fixed modal dialog box under a package whose layout says so (System
	// 7); else the movable modal window of HIGOS8 p.59.
	const appearanceLayout = useClassicyAppearanceLayout();
	const dialogLayout = appearanceLayout.fileDialog;
	// Windows' names (`layout.files.names` "windows"; WIG Ch.10 p.210): none
	// of `\ / : * ? " < > |`, and New Folder named "New Folder" (2)…
	const windowsNames = classicyWindowsFileNames(appearanceLayout);
	// Mac OS 8.5's Navigation Services dialogs (the package's
	// `fileDialog.kind: "navigation"`, Platinum): movable and resizable,
	// titled "Open: <app>" or "Save: <app>", Open browsing a tree and Save
	// one folder at a time, its name selected on open (NavSvcs.5-8, .22).
	const nav = dialogLayout?.kind === "navigation";
	const fixedFrame = !nav && dialogLayout?.frame === "fixed";
	// System 7.5's Standard File browses one folder at a time (the package's
	// `fileDialog.navigation: "flat"`): its contents only, a folder entered by
	// a double-click or Open, the pop-up listing the path upward. Else the
	// folders expand in place (Mac OS 8's tree). Navigation Services' Save
	// shows one folder; its Open, a tree (8.5 observed).
	const flat = nav ? mode === "save" : dialogLayout?.navigation === "flat";
	// Windows' common dialogs flow a flat list in columns (the list view's
	// List mode, WIG Ch.8 Figure 8.6), scrolling sideways; else one column.
	const columns = !nav && flat && dialogLayout?.listFlow === "columns";
	// System 7.5's Save box opens with its name field focused and the default
	// name selected (the package's `fileDialog.saveName: "selected"`,
	// `*-dialog-standardfile-save.png`), as Navigation Services' does (the
	// field ringed, its name selected); else the modal focuses its first
	// control.
	const selectsName =
		mode === "save" && (nav || dialogLayout?.saveName === "selected");
	// NavSvcs.22: `clientName` "identifies your application in the dialog box
	// window title"; the package's display name for the owning app.
	const internalName =
		useAppManager((s) => s.System.Manager.Applications?.apps?.[appId]?.name) ??
		appId;
	const appName = useClassicyAppIdentity(appId, {
		name: internalName,
		icon: "",
	}).name;
	const title =
		props.title ??
		(nav
			? `${mode === "open" ? "Open" : "Save"}: ${appName}`
			: mode === "open"
				? "Open"
				: "Save");
	// Navigation Services' list: its sort (NavSvcs.5), the folders disclosed
	// in Open's tree, the folders visited (Option-Left and Option-Right go
	// back and forward), and the folder whose first row Open selects once it
	// is listed (8.5: Open selects the first item whenever it shows a folder).
	const [sort, setSort] = useState<ClassicyFileDialogSort>({
		column: "name",
		descending: false,
	});
	const [expandedIds, setExpandedIds] = useState<string[]>([]);
	const visited = useRef<{
		back: { volumeId: string; path: string[] }[];
		forward: { volumeId: string; path: string[] }[];
	}>({ back: [], forward: [] });
	const selectFirstIn = useRef<string | null>(null);
	const selectAfterList = useRef<string | null>(null);
	const [removeFavoritesOpen, setRemoveFavoritesOpen] = useState(false);
	const navListRef = useRef<HTMLDivElement | null>(null);
	const fileDialogs = useAppManager(
		(s) => s.System.Manager.Desktop?.fileDialogs,
	);
	const dateAndTime = useAppManager((s) => s.System.Manager.DateAndTime);
	const now = useMemo(
		() =>
			dateAndTime
				? toLocalDate(
						dateAndTime.dateTime,
						Number.parseInt(dateAndTime.timeZoneOffset, 10),
					)
				: new Date(),
		[dateAndTime?.dateTime, dateAndTime?.timeZoneOffset, dateAndTime],
	);
	const nameInputRef = useRef<HTMLInputElement>(null);
	// The name to select, set when a Save box opens and cleared once it is
	// selected: the field shows the default name a commit or two after the
	// open resets it.
	const nameToSelect = useRef<string | null>(null);
	// The folder flat navigation shows, from the volume root.
	const [currentPath, setCurrentPath] = useState<string[]>([]);
	// Flat navigation's folder rows, by node id: selectable, entered on Open.
	const folderIndex = useRef(new Set<string>());
	// Flat rows each draw a small icon: an entry's own, else the generic
	// folder's or document's (read at render, never captured at load).
	const folderIcon = useClassicyAsset("icons", "system.folders.directory");
	// A flat list's folder rows: the package's own list folder when it
	// registers one (System 7.5's Standard File draws its small folder two
	// rows higher than the Finder's), else the folder.
	const listFolderIcon = useClassicyAsset("systemArt", "fileDialogFolderIcon");
	const fileIcon = useClassicyAsset("icons", "system.files.file");
	// Navigation Services' button art, the package's (Platinum: 8.5's).
	const shortcutsArt = useClassicyAsset("systemArt", "navShortcuts");
	const favoritesArt = useClassicyAsset("systemArt", "navFavorites");
	const recentArt = useClassicyAsset("systemArt", "navRecent");
	const recentDimmedArt = useClassicyAsset("systemArt", "navRecentDimmed");
	const networkArt = useClassicyAsset("systemArt", "navNetwork");
	const connectServerArt = useClassicyAsset("systemArt", "navConnectServer");
	const newFolderArt = useClassicyAsset("systemArt", "navNewFolder");
	// The pop-up's current level: the package's open folder when it registers
	// one (System 7.5's Standard File), else the folder.
	const openFolderIcon = useClassicyAsset("systemArt", "openFolderIcon");
	// The box's size: the theme's optional `fileDialog.width` / `height` for
	// Open and `fileDialog.saveWidth` / `saveHeight` for Save (System 7's
	// Standard File boxes), else Mac OS 8's 440 x 400. Read once per opening
	// and theme, never on every render.
	const themeId = useAppManager(
		(s) => s.System.Manager.Appearance?.activeTheme?.id,
	);
	// Navigation Services' Save with more than one format is a Format row
	// taller (NavSvcs.d, Figure 16): the list keeps its height.
	const formatRow = nav && mode === "save" && formats.length > 1;
	// biome-ignore lint/correctness/useExhaustiveDependencies: an opening and a theme change are when the size is read; the reader reads the DOM
	const dialogSize = useMemo(
		(): [number, number] =>
			mode === "save"
				? [
						readClassicyThemeVar("--file-dialog-save-width", 440),
						readClassicyThemeVar("--file-dialog-save-height", 400) +
							(formatRow
								? readClassicyThemeVar("--nav-dialog-format-row-height")
								: 0),
					]
				: [
						readClassicyThemeVar("--file-dialog-width", 440),
						readClassicyThemeVar("--file-dialog-height", 400),
					],
		[open, mode, themeId, formatRow],
	);
	const activeTypes = fileTypeFilters?.[filterIndex]?.types ?? null;
	const activeFormat: ClassicyFileSaveFormat | undefined = formats[formatIndex];

	const setFolder = (key: string, state: FolderState) =>
		setFolders((prev) => new Map(prev).set(key, state));

	const loadFolder = (
		volume: ClassicyFileDialogVolume,
		path: string[],
		onError?: () => void,
	) => {
		const key = cacheKey(volume.id, path);
		setFolder(key, "loading");
		volume
			.list(path)
			.then((entries) => setFolder(key, entries))
			.catch(() => {
				setFolder(key, "error");
				onError?.();
			});
	};

	// Where the app's dialog was last left this session (read on opening).
	const rememberedPlace = useAppManager(
		(s) => s.System?.Manager?.Applications?.apps?.[appId]?.session?.fileDialog,
	);
	// The tree navigation's restored folders: each ancestor of the folder
	// the dialog was last left at opens (`defaultOpen`), and the tree mounts
	// afresh (`treeEpoch`) once they have loaded, as it reads `defaultOpen`
	// on mount only.
	const [restoredOpen, setRestoredOpen] = useState<ReadonlySet<string>>(
		() => new Set(),
	);
	const [treeEpoch, setTreeEpoch] = useState(0);
	// Each opening's token: a restore still loading when the dialog closes
	// or opens again changes nothing.
	const sessionRef = useRef(0);
	// The tree's last expanded folder (open mode), for where the dialog was
	// left when no file is selected.
	const lastExpandedRef = useRef<string[]>([]);

	// A fresh dialog session: reset caches, then, for Navigation Services,
	// the folder this application's dialog of this kind was left in, its item
	// selected and its list sorted as it was (NavSvcs.5, NavSvcs.8; a folder
	// that can no longer be read gives way to the first volume's root); for
	// Standard File, the volume and folder the app's dialog was last left at
	// this session (WIG Ch.8 "Interaction
	// with Other Windows", p.146: the Open dialog's current directory; Mac
	// OS 8's Standard File reopened in the last folder too), else the first
	// volume's top. A folder gone since, or a volume no longer offered,
	// falls back to the top of the first.
	// biome-ignore lint/correctness/useExhaustiveDependencies: this effect must fire only on open transitions — volumes/loadFolder are read fresh from the current closure, not tracked as invalidation keys
	useEffect(() => {
		if (!open || volumes.length === 0) return;
		const session = ++sessionRef.current;
		setFolders(new Map());
		setSelectedIds([]);
		setFilterIndex(0);
		setFileName(props.mode === "save" ? (props.defaultFileName ?? "") : "");
		setFormatIndex(0);
		setSaving(false);
		setReplacePrompt(null);
		setNewFolderOpen(false);
		setErrorPrompt(null);
		setRestoredOpen(new Set());
		lastExpandedRef.current = [];
		setExpandedIds([]);
		setRemoveFavoritesOpen(false);
		visited.current = { back: [], forward: [] };
		if (nav) {
			const place = classicyFileDialogPlaceOf(
				useAppManager.getState().System.Manager.Desktop?.fileDialogs,
				appId,
				mode,
			);
			setSort(place?.sort ?? { column: "name", descending: false });
			const volume =
				volumes.find((v) => v.id === place?.volumeId) ?? volumes[0];
			const path = volume.id === place?.volumeId ? (place?.path ?? []) : [];
			setActiveVolumeId(volume.id);
			setCurrentPath(path);
			selectAfterList.current = place?.selected ?? null;
			selectFirstIn.current =
				mode === "open" || place?.selected ? cacheKey(volume.id, path) : null;
			nameToSelect.current = selectsName ? (props.defaultFileName ?? "") : null;
			loadFolder(volume, path, () => {
				if (path.length === 0) return;
				setCurrentPath([]);
				selectFirstIn.current =
					mode === "open" ? cacheKey(volume.id, []) : null;
				selectAfterList.current = null;
				loadFolder(volume, []);
			});
			return;
		}
		setSort({ column: "name", descending: false });
		selectAfterList.current = null;
		selectFirstIn.current = null;
		const remembered = rememberedPlace;
		const rememberedVolume = remembered
			? volumes.find((v) => v.id === remembered.volumeId)
			: undefined;
		const volume = rememberedVolume ?? volumes[0];
		const path = rememberedVolume && remembered ? remembered.path : [];
		setActiveVolumeId(volume.id);
		nameToSelect.current = selectsName ? (props.defaultFileName ?? "") : null;
		if (path.length === 0) {
			setCurrentPath([]);
			loadFolder(volume, []);
			return;
		}
		// The top and every folder down to the one left at, listed: a folder
		// is still there while its parent's listing holds it (a volume may
		// list a folder that is gone as empty).
		const levels = [...path.keys(), path.length].map((n) => path.slice(0, n));
		for (const level of levels)
			setFolder(cacheKey(volume.id, level), "loading");
		if (flat) setCurrentPath(path);
		else setCurrentPath([]);
		void Promise.all(
			levels.map((level) =>
				volume.list(level).then(
					(entries) => entries,
					() => null,
				),
			),
		).then((listed) => {
			if (sessionRef.current !== session) return;
			// How deep the place still goes: the levels whose folder its
			// parent lists.
			let depth = 0;
			while (
				depth < path.length &&
				listed[depth]?.some(
					(entry) => entry.kind === "folder" && entry.name === path[depth],
				) &&
				listed[depth + 1] !== null
			) {
				depth += 1;
			}
			// The levels still there take their listings; the rest leave the
			// cache, to be listed afresh if they come back.
			setFolders((prev) => {
				const next = new Map(prev);
				listed.forEach((entries, n) => {
					const key = cacheKey(volume.id, levels[n]);
					if (n <= depth) next.set(key, entries ?? "error");
					else next.delete(key);
				});
				return next;
			});
			if (flat) {
				// A folder gone since: the volume's top.
				if (depth < path.length) setCurrentPath([]);
				return;
			}
			// The tree: those folders opened, the deepest Save's target.
			const opened = new Set(
				levels.slice(1, depth + 1).map((level) => cacheKey(volume.id, level)),
			);
			setRestoredOpen(opened);
			setTreeEpoch((n) => n + 1);
			lastExpandedRef.current = path.slice(0, depth);
			if (mode === "save" && depth > 0) {
				setSelectedIds([cacheKey(volume.id, path.slice(0, depth))]);
			}
		});
	}, [open]);

	// Where the dialog is left: the folder shown (flat), the folder Save
	// saves into, else the selected file's folder or the folder last opened
	// (the tree). Remembered for the app, for the session, when the dialog
	// closes, however it closes.
	const appDispatch = useAppManagerDispatch();
	const placeRef = useRef<{ volumeId: string; path: string[] } | null>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: fires on open transitions only; the place is read from a ref kept current every render
	useEffect(() => {
		if (!open) return;
		return () => {
			const place = placeRef.current;
			if (!place) return;
			appDispatch({
				type: "ClassicyAppRememberFileDialogFolder",
				app: { id: appId },
				volumeId: place.volumeId,
				path: place.path,
			});
		};
	}, [open]);

	// Selects the Save box's default name once the field shows it, focusing
	// the field first (its selection is drawn only while it has focus).
	useEffect(() => {
		const name = nameToSelect.current;
		const input = nameInputRef.current;
		if (name === null || !input || input.value !== name) return;
		nameToSelect.current = null;
		input.focus({ preventScroll: true });
		input.select();
	});

	// Save mode dims every file: they give context, but only folders are targets.
	const isEntryDisabled = (entry: ClassicyFileDialogEntry) =>
		entry.kind === "file" &&
		(mode === "save" ||
			(activeTypes !== null && !activeTypes.includes(entry.fileType ?? "")));

	const buildNodes = (
		volume: ClassicyFileDialogVolume,
		path: string[],
	): ClassicyTreeNode[] => {
		const state = folders.get(cacheKey(volume.id, path));
		if (state === "loading" || state === undefined) {
			return [
				{
					id: `${cacheKey(volume.id, path)}${SEP}#loading`,
					label: "Loading…",
					disabled: true,
				},
			];
		}
		if (state === "error") {
			return [
				{
					id: `${cacheKey(volume.id, path)}${SEP}#error`,
					label: "Couldn't open this folder",
					selectable: false,
					buttons: [
						{ label: "Retry", onClickFunc: () => loadFolder(volume, path) },
					],
				},
			];
		}
		return state.map((entry) => {
			if (entry.kind === "folder") {
				// A folder node's id IS its children's cache key, so the toggle
				// handler can split it straight back into path names.
				const id = cacheKey(volume.id, [...path, entry.name]);
				return {
					id,
					label: entry.label ?? entry.name,
					leftIcon: entry.icon,
					defaultOpen: restoredOpen.has(id),
					children: buildNodes(volume, [...path, entry.name]),
					// Save mode's folder tree is a target picker (single click
					// selects); open mode leaves folders as pure navigation
					// (single click only expands/collapses).
					branchSelectable: mode === "save",
				};
			}
			const nodeId = `${cacheKey(volume.id, path)}${SEP}${entry.id}`;
			const disabled = isEntryDisabled(entry);
			// Filtered-out entries are excluded from the selection index so a
			// filter change that grays out a selected file also prunes it.
			if (!disabled) {
				nodeIndex.current.set(nodeId, { volumeId: volume.id, path, entry });
			}
			return {
				id: nodeId,
				label: entry.label ?? entry.name,
				leftIcon: entry.icon,
				disabled,
			};
		});
	};

	// Flat navigation's rows: the folder's own contents, no children, every
	// row with its small icon; a folder row is selectable (Open enters it).
	const buildFlatNodes = (
		volume: ClassicyFileDialogVolume,
		path: string[],
	): ClassicyTreeNode[] => {
		const state = folders.get(cacheKey(volume.id, path));
		if (!Array.isArray(state)) return buildNodes(volume, path);
		return state.map((entry) => {
			if (entry.kind === "folder") {
				const id = cacheKey(volume.id, [...path, entry.name]);
				folderIndex.current.add(id);
				return {
					id,
					label: entry.label ?? entry.name,
					leftIcon: entry.icon ?? listFolderIcon ?? folderIcon,
				};
			}
			const nodeId = `${cacheKey(volume.id, path)}${SEP}${entry.id}`;
			const disabled = isEntryDisabled(entry);
			if (!disabled) {
				nodeIndex.current.set(nodeId, { volumeId: volume.id, path, entry });
			}
			return {
				id: nodeId,
				label: entry.label ?? entry.name,
				leftIcon: entry.icon ?? fileIcon,
				disabled,
			};
		});
	};

	// Navigation Services' rows: the folder shown, sorted by the list's
	// column (names as the Finder compares them, dates oldest first, either
	// reversed), Open's disclosed folders' contents under them.
	const sortEntries = (entries: ClassicyFileDialogEntry[]) => {
		const time = (e: ClassicyFileDialogEntry) => {
			const t =
				e.modified === undefined ? Number.NaN : new Date(e.modified).getTime();
			return Number.isNaN(t) ? 0 : t;
		};
		const byName = (a: ClassicyFileDialogEntry, b: ClassicyFileDialogEntry) =>
			(a.label ?? a.name).localeCompare(b.label ?? b.name, undefined, {
				sensitivity: "base",
			});
		const sorted = [...entries].sort((a, b) =>
			sort.column === "modified"
				? time(a) - time(b) || byName(a, b)
				: byName(a, b),
		);
		return sort.descending ? sorted.reverse() : sorted;
	};
	const buildNavRows = (
		volume: ClassicyFileDialogVolume,
		path: string[],
		depth: number,
		out: ClassicyNavigationRow[],
	) => {
		const key = cacheKey(volume.id, path);
		const state = folders.get(key);
		if (!Array.isArray(state)) {
			out.push({
				id: `${key}${SEP}#${state === "error" ? "error" : "loading"}`,
				name: state === "error" ? "Couldn't open this folder" : "Loading…",
				folder: false,
				depth,
				placeholder: true,
			});
			return;
		}
		for (const entry of sortEntries(state)) {
			const modified =
				entry.modified === undefined ? undefined : new Date(entry.modified);
			const date =
				modified && !Number.isNaN(modified.getTime()) ? modified : undefined;
			if (entry.kind === "folder") {
				const rowId = cacheKey(volume.id, [...path, entry.name]);
				folderIndex.current.add(rowId);
				const expanded = !flat && expandedIds.includes(rowId);
				out.push({
					id: rowId,
					name: entry.label ?? entry.name,
					icon: entry.icon ?? folderIcon,
					folder: true,
					depth,
					expanded,
					modified: date,
				});
				if (expanded)
					buildNavRows(volume, [...path, entry.name], depth + 1, out);
				continue;
			}
			const nodeId = `${key}${SEP}${entry.id}`;
			const disabled = isEntryDisabled(entry);
			if (!disabled)
				nodeIndex.current.set(nodeId, { volumeId: volume.id, path, entry });
			out.push({
				id: nodeId,
				name: entry.label ?? entry.name,
				icon: entry.icon ?? fileIcon,
				folder: false,
				depth,
				disabled,
				modified: date,
			});
		}
	};

	// biome-ignore lint/correctness/useExhaustiveDependencies: buildNodes/isEntryDisabled are recreated each render and close over folders/activeTypes already; activeVolume/folders/filterIndex/currentPath/flat, the list's sort and disclosures and the row icons are the actual invalidation keys
	const { nodes, navRows } = useMemo(() => {
		// Only clear/repopulate the index when buildNodes actually runs for
		// these deps — resetting it unconditionally on every render would wipe
		// it out on renders that reuse the memoized node tree (e.g. a pure
		// selection change), breaking lookups for the next interaction.
		nodeIndex.current = new Map();
		folderIndex.current = new Set();
		if (!activeVolume) return { nodes: [], navRows: [] };
		if (nav) {
			const out: ClassicyNavigationRow[] = [];
			buildNavRows(activeVolume, currentPath, 0, out);
			return { nodes: [], navRows: out };
		}
		return {
			nodes: flat
				? buildFlatNodes(activeVolume, currentPath)
				: buildNodes(activeVolume, []),
			navRows: [],
		};
	}, [
		activeVolume,
		folders,
		filterIndex,
		currentPath,
		flat,
		nav,
		sort,
		expandedIds,
		folderIcon,
		listFolderIcon,
		fileIcon,
		restoredOpen,
	]);

	// A folder row a click selects alone and Open enters: a flat list's, and
	// every one of Navigation Services' lists.
	const isFlatFolder = (nodeId: string) =>
		(flat || nav) && folderIndex.current.has(nodeId);
	// Flat Save with a folder selected: its default button is Open, which
	// enters the folder (7.5's Standard File).
	const saveFolderSelected =
		mode === "save" &&
		selectedIds.length === 1 &&
		isFlatFolder(selectedIds[0] ?? "");

	// Shows a folder of the active volume (flat navigation and Navigation
	// Services): its contents, nothing disclosed; Navigation Services
	// remembers the folder left for Option-Left and, in Open, selects the
	// new folder's first row once it is listed (8.5), or `select`.
	const showFolder = (
		volume: ClassicyFileDialogVolume,
		pathNames: string[],
		options: { select?: string; keepForward?: boolean } = {},
	) => {
		if (nav && activeVolume) {
			visited.current.back.push({
				volumeId: activeVolume.id,
				path: currentPath,
			});
			if (!options.keepForward) visited.current.forward = [];
		}
		const key = cacheKey(volume.id, pathNames);
		if (volume.id !== activeVolumeId) setActiveVolumeId(volume.id);
		setCurrentPath(pathNames);
		setSelectedIds([]);
		setExpandedIds([]);
		selectAfterList.current = options.select ?? null;
		selectFirstIn.current =
			nav && (mode === "open" || options.select) ? key : null;
		if (!folders.has(key) || folders.get(key) === "error")
			loadFolder(volume, pathNames);
		else setFolders((prev) => new Map(prev));
	};

	// Flat navigation: shows a folder (by its node id, its cache key).
	const enterFolder = (nodeId: string) => {
		if (!activeVolume) return;
		const [, ...pathNames] = nodeId.split(SEP);
		if (nav) {
			showFolder(activeVolume, pathNames);
			return;
		}
		setCurrentPath(pathNames);
		setSelectedIds([]);
		if (!folders.has(nodeId)) loadFolder(activeVolume, pathNames);
	};

	// Open selects the first row of a folder it shows, or the item it was
	// left on (Mac OS 8.5); Save selects nothing unless asked to.
	useEffect(() => {
		if (!nav || !activeVolume || selectFirstIn.current === null) return;
		const key = cacheKey(activeVolume.id, currentPath);
		if (selectFirstIn.current !== key || !Array.isArray(folders.get(key)))
			return;
		selectFirstIn.current = null;
		const wanted = selectAfterList.current;
		selectAfterList.current = null;
		const rows = navRows.filter((r) => !r.placeholder && !r.disabled);
		const row =
			rows.find(
				(r) =>
					r.id === wanted ||
					r.name === wanted ||
					// A folder by its segment (a drive shown by another name).
					(wanted !== null &&
						r.id === cacheKey(activeVolume.id, [...currentPath, wanted])),
			) ?? (mode === "open" ? rows[0] : undefined);
		if (row) setSelectedIds([row.id]);
	}, [nav, activeVolume, currentPath, folders, navRows, mode]);

	// Open mode prunes selections the filter disabled or a reload removed; in
	// save mode the selection is a folder, which is never in the file index.
	const liveSelectedIds =
		mode === "save"
			? selectedIds
			: selectedIds.filter(
					(sid) => nodeIndex.current.has(sid) || isFlatFolder(sid),
				);

	// In save mode the single selected id is always a folder node (files are
	// disabled); its id is the cache key, i.e. volume id + path segments.
	// Flat navigation saves into the folder shown.
	const selectedFolderPath = flat
		? currentPath
		: mode === "save" && selectedIds[0]
			? selectedIds[0].split(SEP).slice(1)
			: [];

	const handleFolderToggle = (nodeId: string, isOpen: boolean) => {
		if (!activeVolume || !isOpen) return;
		if (nodeId.includes(`${SEP}#`)) return; // placeholder rows
		const [, ...pathNames] = nodeId.split(SEP);
		lastExpandedRef.current = pathNames;
		if (!folders.has(nodeId)) {
			loadFolder(activeVolume, pathNames);
		}
	};

	const handleSelect = (
		nodeId: string,
		_node: ClassicyTreeNode,
		e: unknown,
	) => {
		if (mode === "save" || isFlatFolder(nodeId)) {
			// Files are disabled in save mode and never fire selection, so any
			// id here is a folder (placeholder rows aside); a flat folder row is
			// picked alone.
			if (nodeId.includes(`${SEP}#`)) return;
			setSelectedIds([nodeId]);
			return;
		}
		if (!nodeIndex.current.has(nodeId)) return;
		if (selectionMode === "single") {
			setSelectedIds([nodeId]);
			return;
		}
		const ev = e as MouseEvent;
		if (ev?.metaKey || ev?.ctrlKey) {
			setSelectedIds((prev) =>
				prev.includes(nodeId)
					? prev.filter((x) => x !== nodeId)
					: [...prev, nodeId],
			);
		} else if (ev?.shiftKey && selectedIds.length > 0) {
			// range within the same parent folder
			const anchor = selectedIds[selectedIds.length - 1];
			const parentOf = (nid: string) => nid.slice(0, nid.lastIndexOf(SEP));
			if (parentOf(anchor) === parentOf(nodeId)) {
				const siblings = [...nodeIndex.current.keys()].filter(
					(nid) => parentOf(nid) === parentOf(nodeId),
				);
				const [a, b] = [siblings.indexOf(anchor), siblings.indexOf(nodeId)];
				const range = siblings.slice(Math.min(a, b), Math.max(a, b) + 1);
				setSelectedIds((prev) => [...new Set([...prev, ...range])]);
			} else {
				setSelectedIds([nodeId]);
			}
		} else {
			setSelectedIds([nodeId]);
		}
	};

	placeRef.current = activeVolume
		? {
				volumeId: activeVolume.id,
				path: flat
					? currentPath
					: mode === "save"
						? selectedFolderPath
						: (liveSelectedIds
								.map((sid) => nodeIndex.current.get(sid)?.path)
								.find((p) => p !== undefined) ?? lastExpandedRef.current),
			}
		: null;

	const commitOpen = (ids: string[]) => {
		if (props.mode !== "open") return;
		// Flat navigation: Open on a folder enters it.
		if (ids.length === 1 && isFlatFolder(ids[0])) {
			enterFolder(ids[0]);
			return;
		}
		const selections = ids
			.map((nid) => nodeIndex.current.get(nid))
			.filter((s): s is ClassicyFileOpenSelection => s !== undefined);
		if (selections.length > 0) {
			// Standard File's Open is a document use: Recent Documents
			// remembers each chosen file of the Classicy file system (Apple
			// Menu Options; a volume of the host's own keeps no path).
			for (const selection of selections) {
				const path = selection.entry.meta?.classicyPath;
				if (typeof path === "string")
					appManagerDispatch({
						type: "ClassicyDesktopRecentItemsRecordDocument",
						path,
					});
				// Navigation Services' Recent menu: each document opened.
				if (nav)
					rememberRecent({
						volumeId: selection.volumeId,
						path: selection.path,
						name: selection.entry.name,
						select: selection.entry.id,
					});
			}
			props.onOpenFunc(selections);
		}
	};

	// --- save mode -----------------------------------------------------------

	const trimmedName = fileName.trim();
	// Strip a user-typed copy of the extension once (case-insensitive) so the
	// committed name never doubles it, then re-append the canonical extension.
	const strippedBase =
		activeFormat &&
		trimmedName.toLowerCase().endsWith(activeFormat.extension.toLowerCase())
			? trimmedName.slice(0, trimmedName.length - activeFormat.extension.length)
			: trimmedName;
	const finalFileName = activeFormat
		? `${strippedBase}${activeFormat.extension}`
		: trimmedName;
	const canSave =
		mode === "save" &&
		strippedBase.trim().length > 0 &&
		isClassicyValidFileName(trimmedName) &&
		activeVolume?.write !== undefined &&
		activeFormat !== undefined &&
		!saving;

	// The listing may be missing when a folder was selected without ever being
	// expanded — fetch it on demand for the collision check.
	const ensureListing = async (
		volume: ClassicyFileDialogVolume,
		path: string[],
	): Promise<ClassicyFileDialogEntry[]> => {
		const cached = folders.get(cacheKey(volume.id, path));
		if (Array.isArray(cached)) return cached;
		const entries = await volume.list(path);
		setFolder(cacheKey(volume.id, path), entries);
		return entries;
	};

	const commitSave = async (confirmedName?: string) => {
		if (props.mode !== "save") return;
		// Flat navigation, a folder selected: Save is Open, and enters it
		// (System 7.5's Standard File).
		if (confirmedName === undefined && saveFolderSelected) {
			enterFolder(selectedIds[0]);
			return;
		}
		if (!activeVolume?.write || !activeFormat) return;
		if (confirmedName === undefined && !canSave) return;
		const targetName = confirmedName ?? finalFileName;
		const path = selectedFolderPath;
		setSaving(true);
		try {
			if (confirmedName === undefined) {
				const entries = await ensureListing(activeVolume, path);
				// Names differing only by case are one name (HFS and FAT both
				// compared them so; ClassicyFileSystem does): the exact spelling
				// first, then a case-only twin.
				const folded = targetName.toLowerCase();
				const collision =
					entries.find((e) => e.name === targetName) ??
					entries.find((e) => e.name.toLowerCase() === folded);
				// A folder collision is refused outright: the underlying write
				// would replace the directory subtree wholesale, destroying it.
				// Only a same-named file offers the existing Replace prompt.
				if (collision?.kind === "folder") {
					setErrorPrompt("folderCollision");
					return;
				}
				if (collision?.kind === "file") {
					setReplacePrompt(targetName);
					return;
				}
			}
			const data = await activeFormat.data();
			try {
				// overwrite only when the user already confirmed a replace. The
				// listing check above catches a collision that is already visible;
				// passing overwrite=false here makes the write itself reject (atomically,
				// inside the volume) a collision that appeared after that check — a
				// concurrent save to the same path — so it re-prompts instead of
				// silently clobbering.
				await activeVolume.write(
					path,
					targetName,
					{ data, fileType: activeFormat.fileType, icon: activeFormat.icon },
					{ overwrite: confirmedName !== undefined },
				);
			} catch (error) {
				if (error instanceof ClassicyFileExistsError) {
					if (error.entryKind === "folder") {
						setErrorPrompt("folderCollision");
					} else {
						setReplacePrompt(targetName);
					}
					return;
				}
				throw error;
			}
			loadFolder(activeVolume, path);
			// Navigation Services' Recent menu: the folder saved into.
			if (nav)
				rememberRecent({
					volumeId: activeVolume.id,
					path,
					name: path[path.length - 1] ?? activeVolume.label,
				});
			props.onSaveFunc({
				volumeId: activeVolume.id,
				path,
				fileName: targetName,
				format: activeFormat,
			});
		} catch (error) {
			setErrorPrompt("save");
			props.onErrorFunc?.(error);
		} finally {
			setSaving(false);
		}
	};

	// The names already in the folder New Folder makes its folder in (the
	// listing loaded for it; none while it loads).
	const newFolderTakenNames = (): string[] => {
		if (!activeVolume) return [];
		const listing = folders.get(cacheKey(activeVolume.id, selectedFolderPath));
		return Array.isArray(listing) ? listing.map((entry) => entry.name) : [];
	};

	const handleCreateFolder = async (rawName: string) => {
		if (props.mode !== "save") return;
		if (!activeVolume?.mkDir) return;
		const name = rawName.trim();
		if (name.length === 0 || !isClassicyValidFileName(name)) return;
		const path = selectedFolderPath;
		try {
			await activeVolume.mkDir(path, name);
			loadFolder(activeVolume, path);
			if (flat) enterFolder(cacheKey(activeVolume.id, [...path, name]));
			else setSelectedIds([cacheKey(activeVolume.id, [...path, name])]);
			setNewFolderOpen(false);
		} catch (error) {
			setErrorPrompt("folder");
			props.onErrorFunc?.(error);
		}
	};

	const switchVolume = (volumeId: string) => {
		const nextVolume = volumes.find((v) => v.id === volumeId);
		if (nav) {
			if (nextVolume) showFolder(nextVolume, []);
			return;
		}
		setActiveVolumeId(volumeId);
		setCurrentPath([]);
		setSelectedIds([]);
		if (nextVolume && !folders.has(cacheKey(nextVolume.id, []))) {
			loadFolder(nextVolume, []);
		}
	};

	// --- Navigation Services ---------------------------------------------------

	// New Folder takes the keyboard while it is up; when it closes, created
	// or cancelled, the keyboard goes back to what held it in the file
	// dialog (else its name field, else its list), so the dialog's Return,
	// Escape and Command-period answer again (8.5: the field or the list
	// keeps its ring under New Folder and takes the keys back).
	const newFolderReturn = useRef<HTMLElement | null>(null);
	const openNewFolder = () => {
		const active = document.activeElement;
		newFolderReturn.current =
			active instanceof HTMLElement && dialogBodyRef.current?.contains(active)
				? active
				: null;
		setNewFolderOpen(true);
	};
	const newFolderWasOpen = useRef(false);
	useEffect(() => {
		if (newFolderOpen) {
			newFolderWasOpen.current = true;
			return;
		}
		if (!newFolderWasOpen.current) return;
		newFolderWasOpen.current = false;
		const back = [
			newFolderReturn.current,
			nameInputRef.current,
			navListRef.current,
		].find(
			(el): el is HTMLElement =>
				el instanceof HTMLElement &&
				el.isConnected &&
				!(el as HTMLButtonElement).disabled,
		);
		newFolderReturn.current = null;
		back?.focus({ preventScroll: true });
	}, [newFolderOpen]);

	const rememberRecent = (location: ClassicyFileDialogLocation) =>
		appManagerDispatch({ type: "ClassicyDesktopFileDialogRecent", location });

	// A location to go to (Favorites, Recent): its volume, if the dialog
	// offers it, its folder, and the item there to select.
	const goTo = (location: ClassicyFileDialogLocation) => {
		const volume = volumes.find((v) => v.id === location.volumeId);
		if (volume) showFolder(volume, location.path, { select: location.select });
	};

	// The item to add to Favorites: the row selected (a folder, or a
	// document by its folder and itself), else the folder shown.
	const favoriteToAdd = (): ClassicyFileDialogLocation | undefined => {
		if (!activeVolume) return undefined;
		const selected = selectedIds[0];
		if (selected && folderIndex.current.has(selected)) {
			const [, ...pathNames] = selected.split(SEP);
			return {
				volumeId: activeVolume.id,
				path: pathNames,
				name: pathNames[pathNames.length - 1] ?? activeVolume.label,
			};
		}
		const file = selected ? nodeIndex.current.get(selected) : undefined;
		if (file)
			return {
				volumeId: file.volumeId,
				path: file.path,
				name: file.entry.name,
				select: file.entry.id,
			};
		return {
			volumeId: activeVolume.id,
			path: currentPath,
			name: currentPath[currentPath.length - 1] ?? activeVolume.label,
		};
	};

	// Read through the normalizer too: state merged or replaced at run
	// time reaches the dialog without a load.
	const storedDialogs = normalizeClassicyFileDialogs(fileDialogs);
	const favorites = (storedDialogs?.favorites ?? []).filter((f) =>
		volumes.some((v) => v.id === f.volumeId),
	);
	const recent = (storedDialogs?.recent ?? []).filter((r) =>
		volumes.some((v) => v.id === r.volumeId),
	);

	const goToParent = () => {
		if (!activeVolume) return;
		if (currentPath.length > 0)
			showFolder(activeVolume, currentPath.slice(0, -1), {
				select: currentPath[currentPath.length - 1],
			});
		else if (
			desktopVolumeOffered &&
			activeVolume.id !== desktopVolumeOffered.id
		)
			showFolder(desktopVolumeOffered, []);
	};

	const goBack = (forward: boolean) => {
		const from = forward ? visited.current.forward : visited.current.back;
		const to = from.pop();
		if (!to || !activeVolume) return;
		const volume = volumes.find((v) => v.id === to.volumeId);
		if (!volume) return;
		const here = { volumeId: activeVolume.id, path: currentPath };
		if (forward) {
			showFolder(volume, to.path, { keepForward: true });
		} else {
			// Going back is not a visit: the folder left goes on the
			// forward list instead of the back one.
			visited.current.forward.push(here);
			const back = [...visited.current.back];
			showFolder(volume, to.path, { keepForward: true });
			visited.current.back = back;
		}
	};

	const toggleRow = (rowId: string, isOpen: boolean) => {
		if (!activeVolume || rowId.includes(`${SEP}#`)) return;
		setExpandedIds((prev) =>
			isOpen ? [...new Set([...prev, rowId])] : prev.filter((x) => x !== rowId),
		);
		if (isOpen && !folders.has(rowId)) {
			const [, ...pathNames] = rowId.split(SEP);
			loadFolder(activeVolume, pathNames);
		}
	};

	// Navigation Services' keys (NavSvcs.7; Mac OS 8.5 observed), each
	// Command chord on Control or Option, as Classicy's keys are (the
	// browser keeps Command): Control-Up the enclosing folder, Control-Down
	// into the selected folder (Open; 8.5's Save did nothing), Control-D the
	// desktop, Option-N a new folder (Save), Option-Left and Option-Right
	// back and forward through the folders visited. `true` when handled.
	const handleNavKey = (e: KeyboardEvent<Element>): boolean => {
		if (!nav) return false;
		const inField = e.target instanceof HTMLInputElement;
		const chord = (key: string, mod: "ctrl" | "alt") =>
			e.key === key &&
			!e.metaKey &&
			!e.shiftKey &&
			(mod === "ctrl" ? e.ctrlKey && !e.altKey : e.altKey && !e.ctrlKey);
		const run = (f: () => void) => {
			e.preventDefault();
			e.stopPropagation();
			f();
			return true;
		};
		// Tab and Shift-Tab move the keyboard between the dialog's two focus
		// items, as 8.5's do (NavSvcs.7 "Moves to the next keyboard focus
		// item"; Mac OS 8.5 observed, task D13): Save's name field and its
		// list, Open's list and its Show pop-up. Its buttons answer Return,
		// Escape and their chords, never Tab, as 8.5's do. From anywhere else
		// in the dialog, Tab goes to the first item, Shift-Tab to the last.
		if (e.key === "Tab" && !e.ctrlKey && !e.altKey && !e.metaKey) {
			const body = dialogBodyRef.current;
			// While one of the dialog's menus is down (Shortcuts, Favorites,
			// Recent, or a pop-up's list) the Menu Manager has the keyboard:
			// Tab moves nothing, so no menu is left open over another item.
			// (A disclosed folder's row is expanded too, but opens no menu.)
			if (body?.querySelector('[aria-haspopup][aria-expanded="true"]'))
				return run(() => {});
			const showButton = body?.querySelector<HTMLElement>(
				".classicyNavDialogShow button:not([disabled])",
			);
			const stops = (
				mode === "save"
					? [nameInputRef.current, navListRef.current]
					: [navListRef.current, showButton]
			).filter((el): el is HTMLElement => el instanceof HTMLElement);
			if (stops.length === 0) return false;
			const at = stops.findIndex(
				(el) =>
					el === e.target ||
					(e.target instanceof Node && el.contains(e.target)),
			);
			const next =
				at < 0
					? e.shiftKey
						? stops[stops.length - 1]
						: stops[0]
					: stops[(at + (e.shiftKey ? stops.length - 1 : 1)) % stops.length];
			return run(() => {
				next.focus({ preventScroll: true });
				if (next instanceof HTMLInputElement) next.select();
			});
		}
		if (chord("ArrowUp", "ctrl")) return run(goToParent);
		// Shift-Command-Up Arrow is Desktop too (NavSvcs.7).
		if (
			e.key === "ArrowUp" &&
			e.ctrlKey &&
			e.shiftKey &&
			!e.altKey &&
			!e.metaKey &&
			desktopVolumeOffered
		)
			return run(() => showFolder(desktopVolumeOffered, []));
		// Command-A selects every item the list shows, when multiple
		// selection is on (NavSvcs.7); a text field keeps its own.
		if (
			!inField &&
			mode === "open" &&
			selectionMode === "multi" &&
			(chord("a", "ctrl") || chord("A", "ctrl"))
		)
			return run(() =>
				setSelectedIds(
					navRows
						.filter(
							(r) =>
								!r.placeholder && !r.disabled && nodeIndex.current.has(r.id),
						)
						.map((r) => r.id),
				),
			);
		// Command-O opens the selection, Command-S saves (NavSvcs.7).
		if ((chord("o", "ctrl") || chord("O", "ctrl")) && mode === "open")
			return run(() => {
				if (liveSelectedIds.length > 0) commitOpen(liveSelectedIds);
			});
		if ((chord("s", "ctrl") || chord("S", "ctrl")) && mode === "save")
			return run(() => {
				if (canSave || saveFolderSelected) void commitSave();
			});
		if (chord("ArrowDown", "ctrl") && mode === "open") {
			const sel = selectedIds[0];
			return run(() => {
				if (sel && isFlatFolder(sel)) enterFolder(sel);
			});
		}
		if ((chord("d", "ctrl") || chord("D", "ctrl")) && desktopVolumeOffered)
			return run(() => showFolder(desktopVolumeOffered, []));
		if (
			!inField &&
			mode === "save" &&
			(chord("n", "alt") ||
				chord("N", "alt") ||
				(e.code === "KeyN" && e.altKey && !e.ctrlKey && !e.metaKey)) &&
			activeVolume?.mkDir
		)
			return run(openNewFolder);
		if (!inField && chord("ArrowLeft", "alt")) return run(() => goBack(false));
		if (!inField && chord("ArrowRight", "alt")) return run(() => goBack(true));
		return false;
	};

	// What a Navigation Services dialog remembers, written when it closes
	// (NavSvcs.5, .8): its rect, from its window's record (the record is
	// destroyed after this, in the window's passive cleanup), the folder,
	// the selected row and the sort.
	const memory = useRef({ activeVolumeId, currentPath, selectedIds, sort });
	memory.current = { activeVolumeId, currentPath, selectedIds, sort };
	useLayoutEffect(() => {
		if (!open || !nav) return;
		return () => {
			const state = useAppManager.getState();
			const app = state.System.Manager.Applications?.apps?.[appId];
			const win = app ? getAppWindow(app, id) : undefined;
			const m = memory.current;
			appManagerDispatch({
				type: "ClassicyDesktopFileDialogRemember",
				appId,
				mode,
				place: {
					...(win
						? {
								rect: [
									win.position[0],
									win.position[1],
									win.size[0],
									win.size[1],
								],
							}
						: {}),
					volumeId: m.activeVolumeId,
					path: m.currentPath,
					...(m.selectedIds[0] ? { selected: m.selectedIds[0] } : {}),
					sort: m.sort,
				},
			});
		};
	}, [open, nav, appId, id, mode, appManagerDispatch]);

	// Where a Navigation Services dialog opens: where this application's
	// dialog of this kind was left, at its size, if that rect shows whole on
	// the desktop; else centered under the menu bar at its default size
	// (NavSvcs.8, .22). Read once per opening.
	// biome-ignore lint/correctness/useExhaustiveDependencies: read once per opening
	const navPlacement = useMemo((): {
		position: [ClassicyWindowPositionX, ClassicyWindowPositionY];
		size: [number, number];
	} => {
		const fallback = {
			position: NAVIGATION_POSITION,
			size: dialogSize,
		};
		if (!nav || !open) return fallback;
		const rect = classicyFileDialogPlaceOf(
			useAppManager.getState().System.Manager.Desktop?.fileDialogs,
			appId,
			mode,
		)?.rect;
		if (!rect || rect[2] < dialogSize[0] || rect[3] < dialogSize[1])
			return fallback;
		const bar = classicyScreenMenuBarUnderside(
			undefined,
			readClassicyThemeVar("--menu-bar-height"),
		);
		return classicyFileDialogRectShows(rect, classicyWindowRoom(), bar)
			? { position: [rect[0], rect[1]], size: [rect[2], rect[3]] }
			: fallback;
	}, [open, nav, dialogSize]);

	// The columns' geometry, measured from the rows: as many rows to a
	// column as the list's height holds, each column as wide as the widest
	// row (comctl32's list mode, one width for every column). Remeasured
	// when the rows change and when the list is resized.
	const wellRef = useRef<HTMLDivElement>(null);
	const [listGrid, setListGrid] = useState<{
		rows: number;
		width: number;
	} | null>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: `nodes` is the trigger (new rows to measure); the measurement reads the DOM
	useLayoutEffect(() => {
		if (!columns || !open) {
			setListGrid(null);
			return;
		}
		const viewport = wellRef.current?.querySelector<HTMLElement>(
			".classicyFileOpenDialogWellViewport",
		);
		if (!viewport) return;
		const measure = () => {
			const rows = Array.from(
				viewport.querySelectorAll<HTMLElement>(
					".classicyTree > .classicyTreeNode",
				),
			);
			const rowHeight = rows[0]?.getBoundingClientRect().height ?? 0;
			const perColumn =
				rowHeight > 0
					? Math.max(1, Math.floor(viewport.clientHeight / rowHeight))
					: Math.max(1, rows.length);
			const width = Math.ceil(
				Math.max(0, ...rows.map((row) => row.getBoundingClientRect().width)),
			);
			setListGrid((prev) =>
				prev && prev.rows === perColumn && prev.width === width
					? prev
					: { rows: perColumn, width },
			);
		};
		measure();
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(measure);
		observer.observe(viewport);
		return () => observer.disconnect();
	}, [columns, open, nodes]);

	// Left and Right move a column, as the list mode's arrows do (Wine's
	// LISTVIEW_GetNextItem: the item a column's rows away, or none); Up and
	// Down, Home and End stay the list's, which runs down each column.
	const handleColumnKeys = (e: KeyboardEvent<HTMLDivElement>) => {
		if (!columns || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
		if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
		const tree = wellRef.current?.querySelector(".classicyTree");
		const target = e.target as HTMLElement;
		if (!tree?.contains(target)) return;
		const rows = Array.from(
			tree.querySelectorAll<HTMLElement>(
				":scope > .classicyTreeNode > .classicyTreeNodeRow > [tabindex]",
			),
		);
		const at = rows.findIndex((row) => row === target || row.contains(target));
		if (at < 0) return;
		e.preventDefault();
		e.stopPropagation();
		const step = listGrid?.rows ?? rows.length;
		const next = at + (e.key === "ArrowRight" ? step : -step);
		rows[next]?.focus();
	};

	const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		if (handleNavKey(e)) return;
		if (mode === "open" && e.key === "Enter" && liveSelectedIds.length > 0) {
			e.preventDefault();
			commitOpen(liveSelectedIds);
			return;
		}
		// Save with a folder selected: Enter opens it, as the Open button
		// does; the name field's own Enter reaches commitSave, which does too.
		if (
			mode === "save" &&
			e.key === "Enter" &&
			saveFolderSelected &&
			!(e.target instanceof HTMLInputElement)
		) {
			e.preventDefault();
			enterFolder(selectedIds[0]);
		}
	};

	// Escape / Command-period cancel the dialog. Because this is a movable modal
	// with no close box (HIG Ch.3 p.59), the window's own onModalCancel would
	// just beep, so cancel is handled here: this inner listener is a descendant
	// of the window's, so it fires first and preventDefaults the beep. Scoped to
	// the dialog body and gated on `open` so a closed dialog binds nothing.
	useKeyboardEquivalents({
		enabled: open,
		onCancel: () => onCancelFunc?.(),
		targetRef: dialogBodyRef,
	});

	// The dialog window's rect on its desktop, from its record.
	const dialogRect = (): [number, number, number, number] | undefined => {
		const app =
			useAppManager.getState().System.Manager.Applications?.apps?.[appId];
		const win = app ? getAppWindow(app, id) : undefined;
		return win
			? [win.position[0], win.position[1], win.size[0], win.size[1]]
			: undefined;
	};

	// Mac OS 8.5's New Folder dialog: `navDialog.newFolderWidth` by
	// `newFolderHeight` (251 × 124), centered on the file dialog both ways
	// (over 8.5's Save at (105, 103): (194, 187)).
	const newFolderPlacement = ():
		| {
				initialPosition: [number, number];
				initialSize: [number, number];
				minimumSize: [number, number];
		  }
		| Record<string, never> => {
		const rect = dialogRect();
		if (!rect) return {};
		const w = readClassicyThemeVar("--nav-dialog-new-folder-width", 251);
		const h = readClassicyThemeVar("--nav-dialog-new-folder-height", 124);
		// The window's record holds its size inside its 1 px frame line.
		const frame = readClassicyThemeVar("--window-border-size", 1);
		return {
			initialPosition: [
				rect[0] + Math.floor((rect[2] + 2 * frame - w) / 2),
				rect[1] + Math.floor((rect[3] + 2 * frame - h) / 2),
			],
			initialSize: [w - 2 * frame, h - 2 * frame],
			// Its size holds: the input dialog's own least width (300) would
			// make it 302 across and push it off center.
			minimumSize: [w - 2 * frame, h - 2 * frame],
		};
	};

	// The Location pop-up (Mac OS 8.5, unlabeled): the folder shown, checked,
	// then each folder enclosing it up to its volume, then the Desktop, each
	// by its small icon (8.5's from Apple Extras: Apple Extras, Macintosh HD,
	// Desktop).
	const locationOptions = activeVolume
		? [
				...[...currentPath.keys(), currentPath.length]
					.reverse()
					.map((depth) => ({
						value: `${SEP}level${SEP}${depth}`,
						label:
							depth === 0
								? activeVolume.label
								: classicyFileDialogFolderName(
										activeVolume,
										currentPath.slice(0, depth),
									),
						icon: depth === 0 ? (activeVolume.icon ?? folderIcon) : folderIcon,
					})),
				...(desktopVolumeOffered && activeVolume.id !== desktopVolumeOffered.id
					? [
							{
								value: `${SEP}desktop`,
								label: desktopVolumeOffered.label,
								icon: desktopVolumeOffered.icon ?? folderIcon,
							},
						]
					: []),
			]
		: [];

	// The Shortcuts menu (8.5, `platinum-85-nav-shortcuts.png`: Desktop ⌘D,
	// Network, Connect to Server…, a divider, the volumes, a divider, Eject
	// Disk dimmed). Desktop's key is Control-D here. Classicy's volumes have
	// no network to browse or server to connect to, so Network and Connect
	// to Server… are drawn dimmed, as Eject Disk is.
	const shortcutItems: ClassicyMenuItem[] = [
		{
			id: `${id}-shortcut-desktop`,
			title: "Desktop",
			icon: desktopVolumeOffered?.icon,
			keyboardShortcut: "⌃D",
			disabled: desktopVolumeOffered === undefined,
			onClickFunc: () =>
				desktopVolumeOffered && showFolder(desktopVolumeOffered, []),
		},
		{
			id: `${id}-shortcut-network`,
			title: "Network",
			icon: networkArt || undefined,
			disabled: true,
		},
		{
			id: `${id}-shortcut-connect`,
			title: "Connect to Server…",
			icon: connectServerArt || undefined,
			disabled: true,
		},
		{ id: "spacer" },
		...volumes
			.filter((v) => v.id !== desktopVolumeOffered?.id)
			.map((v) => ({
				id: `${id}-shortcut-${v.id}`,
				title: v.label,
				icon: v.icon,
				onClickFunc: () => showFolder(v, []),
			})),
		{ id: "spacer" },
		{ id: `${id}-shortcut-eject`, title: "Eject Disk", disabled: true },
	];

	// The Favorites menu (8.5: Add to Favorites, Remove From Favorites…, then
	// each favorite).
	const favoriteItems: ClassicyMenuItem[] = [
		{
			id: `${id}-favorites-add`,
			title: "Add to Favorites",
			disabled: activeVolume === undefined,
			onClickFunc: () => {
				const location = favoriteToAdd();
				if (location)
					appManagerDispatch({
						type: "ClassicyDesktopFileDialogFavorites",
						location,
					});
			},
		},
		{
			id: `${id}-favorites-remove`,
			title: "Remove From Favorites…",
			disabled: favorites.length === 0,
			onClickFunc: () => setRemoveFavoritesOpen(true),
		},
		...(favorites.length > 0 ? [{ id: "spacer" }] : []),
		...favorites.map((f, i) => ({
			id: `${id}-favorite-${i}`,
			title: shownLocationName(f),
			onClickFunc: () => goTo(f),
		})),
	];

	// A folder location's name as shown now (a drive's shown name follows a
	// rename or a package switch); a document's is its own.
	function shownLocationName(location: ClassicyFileDialogLocation): string {
		if (location.select !== undefined || location.path.length === 0)
			return location.name;
		const volume = volumes.find((v) => v.id === location.volumeId);
		return volume
			? classicyFileDialogFolderName(volume, location.path)
			: location.name;
	}

	// The Recent menu (8.5: dimmed while empty): the documents opened and
	// folders saved into through any Navigation Services dialog, in two
	// sections, the documents first, then the folders and volumes
	// (NavSvcs.6, Figure 7), each newest first.
	const recentItem = (r: ClassicyFileDialogLocation, i: number) => ({
		id: `${id}-recent-${i}`,
		title: shownLocationName(r),
		onClickFunc: () => goTo(r),
	});
	const recentDocuments = recent.filter((r) => r.select !== undefined);
	const recentFolders = recent.filter((r) => r.select === undefined);
	const recentItems: ClassicyMenuItem[] = [
		...recentDocuments.map(recentItem),
		...(recentDocuments.length > 0 && recentFolders.length > 0
			? [{ id: "spacer" }]
			: []),
		...recentFolders.map((r, i) => recentItem(r, recentDocuments.length + i)),
	];

	const navBody = () => (
		// Pads its own root (its parts are placed in the content box), so its
		// window is marked self-padded.
		<ClassicyWindowSelfPadding rootRef={dialogBodyRef}>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: dialog-level keyboard shortcuts (Escape to cancel, Enter to open, Navigation Services' chords) */}
			<div
				ref={dialogBodyRef}
				className={classNames(
					"classicyFileOpenDialogBody",
					"classicyNavDialogBody",
					mode === "save" ? "classicyNavDialogSave" : "classicyNavDialogOpen",
					mode === "save" && "classicyFileDialogSaveBody",
					mode === "save" && formats.length > 1 && "classicyNavDialogHasFormat",
					message && "classicyNavDialogHasMessage",
				)}
				onKeyDown={handleKeyDown}
			>
				<div className={"classicyNavDialogLocation"}>
					<ClassicyPopUpMenu
						id={`${id}-location`}
						options={locationOptions}
						selected={`${SEP}level${SEP}${currentPath.length}`}
						onChangeFunc={(e) => {
							const value = e.target.value;
							if (value === `${SEP}desktop`) {
								if (desktopVolumeOffered) showFolder(desktopVolumeOffered, []);
								return;
							}
							const depth = Number(value.split(SEP)[2]);
							if (activeVolume && depth !== currentPath.length)
								showFolder(activeVolume, currentPath.slice(0, depth), {
									select: currentPath[depth],
								});
						}}
					/>
				</div>
				<div className={"classicyNavDialogShortcuts"}>
					<ClassicyBevelButton
						className={"classicyNavDialogShortcutsButton"}
						mode={"popup"}
						icon={shortcutsArt}
						iconAlt={"Shortcuts"}
						popupArrow={"small"}
						menuItems={shortcutItems}
					/>
					<ClassicyBevelButton
						className={"classicyNavDialogFavoritesButton"}
						mode={"popup"}
						icon={favoritesArt}
						iconAlt={"Favorites"}
						popupArrow={"small"}
						menuItems={favoriteItems}
					/>
					<ClassicyBevelButton
						className={"classicyNavDialogRecentButton"}
						mode={"popup"}
						// 8.5's clock in color while Recent holds an item, gray
						// while it is empty.
						icon={recentItems.length === 0 ? recentDimmedArt : recentArt}
						iconAlt={"Recent"}
						popupArrow={"small"}
						disabled={recentItems.length === 0}
						menuItems={recentItems}
					/>
				</div>
				<div className={"classicyNavDialogList"}>
					<ClassicyNavigationBrowser
						id={id}
						rows={navRows}
						tree={!flat}
						sort={sort}
						onSort={(column) =>
							setSort((prev) =>
								prev.column === column ? prev : { column, descending: false },
							)
						}
						onReverse={() =>
							setSort((prev) => ({ ...prev, descending: !prev.descending }))
						}
						selectedIds={liveSelectedIds}
						onSelect={(rowId, e) =>
							handleSelect(rowId, { id: rowId, label: "" }, e)
						}
						onActivate={(rowId) => {
							if (isFlatFolder(rowId)) enterFolder(rowId);
							else if (mode === "open") commitOpen([rowId]);
						}}
						onToggle={toggleRow}
						now={now}
						onDialogKey={handleNavKey}
						focusRef={navListRef}
						onRetry={(rowId) => {
							if (!activeVolume) return;
							const key = rowId.slice(0, rowId.lastIndexOf(SEP));
							const [, ...pathNames] = key.split(SEP);
							loadFolder(activeVolume, pathNames);
						}}
					/>
				</div>
				{mode === "save" && activeFormat && (
					<div className={"classicyFileDialogNameRow classicyNavDialogNameRow"}>
						<ClassicyInput
							ref={nameInputRef}
							id={`${id}-name`}
							labelTitle={"Name:"}
							labelPosition={"left"}
							prefillValue={fileName}
							onFocusFunc={() => {
								if (selectedIds.length > 0) setSelectedIds([]);
							}}
							onChangeFunc={(e) => {
								setFileName(e.target.value);
								if (selectedIds.length > 0) setSelectedIds([]);
							}}
							onEnterFunc={() => void commitSave()}
						/>
						<span className={"classicyFileDialogExtension"}>
							{activeFormat.extension}
						</span>
					</div>
				)}
				{mode === "save" && (
					<ClassicyButton
						className={"classicyNavDialogNew"}
						aria-label={"New Folder"}
						disabled={activeVolume?.mkDir === undefined}
						onClickFunc={openNewFolder}
					>
						New
						{newFolderArt && (
							<img
								className={"classicyNavDialogNewGlyph"}
								src={newFolderArt}
								alt={""}
								aria-hidden={true}
							/>
						)}
					</ClassicyButton>
				)}
				{mode === "save" && formats.length > 1 && (
					<div className={"classicyNavDialogFormat"}>
						<ClassicyPopUpMenu
							id={`${id}-format`}
							label={"Format:"}
							labelPosition={"left"}
							options={formats.map((f, i) => ({
								value: String(i),
								label: f.label,
							}))}
							selected={String(formatIndex)}
							onChangeFunc={(e) => setFormatIndex(Number(e.target.value))}
						/>
					</div>
				)}
				{mode === "open" && fileTypeFilters && fileTypeFilters.length > 0 && (
					<div className={"classicyNavDialogShow"}>
						<ClassicyPopUpMenu
							id={`${id}-filter`}
							label={"Show:"}
							labelPosition={"left"}
							options={fileTypeFilters.map((f, i) => ({
								value: String(i),
								label: f.label,
							}))}
							selected={String(filterIndex)}
							onChangeFunc={(e) => setFilterIndex(Number(e.target.value))}
						/>
					</div>
				)}
				{message && <p className={"classicyNavDialogMessage"}>{message}</p>}
				<hr className={"classicyNavDialogDivider"} />
				<ClassicyHelpButton
					className={"classicyNavDialogHelp"}
					disabled={onHelpFunc === undefined}
					onClickFunc={() => onHelpFunc?.()}
				/>
				<ClassicyButton
					className={"classicyNavDialogCancel"}
					onClickFunc={() => onCancelFunc?.()}
				>
					Cancel
				</ClassicyButton>
				{mode === "open" ? (
					<ClassicyButton
						className={"classicyNavDialogDefault"}
						isDefault={true}
						disabled={liveSelectedIds.length === 0}
						onClickFunc={() => commitOpen(liveSelectedIds)}
					>
						Open
					</ClassicyButton>
				) : (
					<ClassicyButton
						className={"classicyNavDialogDefault"}
						isDefault={true}
						disabled={!canSave && !saveFolderSelected}
						onClickFunc={() => void commitSave()}
					>
						{saveFolderSelected ? "Open" : "Save"}
					</ClassicyButton>
				)}
			</div>
		</ClassicyWindowSelfPadding>
	);

	if (!open) {
		return null;
	}

	return (
		<>
			<ClassicyWindow
				id={id}
				className={classNames(nav && "classicyNavDialogWindow", className)}
				style={style}
				appId={appId}
				title={title}
				modal={true}
				// HIGOS8 Ch.3 "Movable Modal Dialog Boxes" (p.59): a movable modal
				// dialog has no close box (nor zoom box). The standard file dialog is
				// dismissed only via its Cancel button or Escape / Command-period
				// (handled by the dialog-body useKeyboardEquivalents above).
				closable={false}
				// Under a titled caption (Windows 98: Open and Save As have a
				// Close box, WIG Ch.8, Figures 8.6 and 8.7) the box is Cancel.
				onCaptionClose={onCancelFunc}
				zoomable={false}
				collapsable={false}
				// Navigation Services' dialogs have a size box (Mac OS 8.5: its
				// grip, three diagonal lines in the face) and never shrink below
				// their default size; Standard File's box has none.
				resizable={nav}
				minimumSize={nav ? dialogSize : undefined}
				hideIcon={nav}
				scrollable={false}
				movable={!fixedFrame}
				initialFocusRef={selectsName ? nameInputRef : undefined}
				initialSize={nav ? navPlacement.size : dialogSize}
				// Where Mac OS 8.1 and System 7.5.3 open the Standard File box,
				// whichever frame the package draws it in: a movable one opens
				// there too and can be dragged away. Navigation Services' opens
				// where it was left, else centered under the menu bar.
				initialPosition={nav ? navPlacement.position : STANDARD_FILE_POSITION}
				analyticsExclude
			>
				{nav ? (
					navBody()
				) : (
					<>
						{/* biome-ignore lint/a11y/noStaticElementInteractions: dialog-level keyboard shortcuts (Escape to cancel, Enter to open) */}
						<div
							ref={dialogBodyRef}
							className={classNames(
								"classicyFileOpenDialogBody",
								mode === "save" && "classicyFileDialogSaveBody",
							)}
							onKeyDown={handleKeyDown}
							onKeyDownCapture={handleColumnKeys}
						>
							{flat && activeVolume ? (
								// The folder pop-up (System 7.5's Standard File): the folder
								// shown, then each level up to the volume, each by its small
								// icon, then the other volumes. Its name is the button's
								// `aria-label`, whether or not a package shows the label.
								<ClassicyPopUpMenu
									id={`${id}-volume`}
									label={"Folder"}
									labelPosition={"left"}
									options={[
										...[...currentPath.keys(), currentPath.length]
											.reverse()
											.map((depth) => ({
												value: `${SEP}level${SEP}${depth}`,
												label:
													depth === 0
														? activeVolume.label
														: classicyFileDialogFolderName(
																activeVolume,
																currentPath.slice(0, depth),
															),
												icon:
													depth === 0
														? (activeVolume.icon ?? folderIcon)
														: depth === currentPath.length
															? (openFolderIcon ?? folderIcon)
															: folderIcon,
											})),
										...volumes
											.filter((v) => v.id !== activeVolume.id)
											.map((v) => ({
												value: v.id,
												label: v.label,
												icon: v.icon ?? folderIcon,
											})),
									]}
									selected={`${SEP}level${SEP}${currentPath.length}`}
									onChangeFunc={(e) => {
										const value = e.target.value;
										if (!value.startsWith(`${SEP}level${SEP}`)) {
											switchVolume(value);
											return;
										}
										const depth = Number(value.split(SEP)[2]);
										const path = currentPath.slice(0, depth);
										setCurrentPath(path);
										setSelectedIds([]);
										if (!folders.has(cacheKey(activeVolume.id, path)))
											loadFolder(activeVolume, path);
									}}
								/>
							) : (
								<ClassicyPopUpMenu
									id={`${id}-volume`}
									label={"Volume"}
									labelPosition={"left"}
									options={volumes.map((v) => ({
										value: v.id,
										label: v.label,
									}))}
									selected={activeVolumeId}
									onChangeFunc={(e) => switchVolume(e.target.value)}
								/>
							)}
							{/* The volume shown, by its small icon and name: System 7.5's
							    disk name at the top right. The base sheet hides it. */}
							<div className={"classicyFileOpenDialogVolume"}>
								{activeVolume?.icon && (
									<ClassicyIconImage
										src={activeVolume.icon}
										drawnAt={16}
										width={16}
										alt={""}
									/>
								)}
								<span>{activeVolume?.label}</span>
							</div>
							<ClassicyScrollArea
								ref={wellRef}
								className={classNames(
									"classicyFileOpenDialogWell",
									columns && "classicyFileOpenDialogWellColumns",
								)}
								viewportClassName={"classicyFileOpenDialogWellViewport"}
								vertical={columns ? "never" : wellVerticalPolicy}
								horizontal={columns ? wellVerticalPolicy : "auto"}
								style={
									columns && listGrid
										? ({
												"--classicy-file-dialog-list-rows": listGrid.rows,
												...(listGrid.width > 0
													? {
															"--classicy-file-dialog-list-column-width": `${listGrid.width}px`,
														}
													: {}),
											} as CSSProperties)
										: undefined
								}
							>
								<ClassicyTree
									key={flat ? "flat" : `tree-${treeEpoch}`}
									nodes={nodes}
									selectionMode={selectionMode === "multi" ? "multi" : "single"}
									selectedIds={liveSelectedIds}
									onSelectNode={handleSelect}
									onActivateNode={
										flat
											? (nodeId) =>
													isFlatFolder(nodeId)
														? enterFolder(nodeId)
														: mode === "open" && commitOpen([nodeId])
											: mode === "open"
												? (nodeId) => commitOpen([nodeId])
												: undefined
									}
									onToggleNode={handleFolderToggle}
								/>
							</ClassicyScrollArea>
							{mode === "save" && activeFormat && (
								<div className={"classicyFileDialogNameRow"}>
									<ClassicyInput
										ref={nameInputRef}
										id={`${id}-name`}
										labelTitle={"Save As:"}
										labelPosition={"left"}
										prefillValue={fileName}
										// Flat navigation: the name field takes the default
										// button back, as 7.5's does. Focusing it or typing
										// deselects the list (a selected folder made the
										// button Open), so Enter saves into the folder shown.
										onFocusFunc={() => {
											if (flat && selectedIds.length > 0) setSelectedIds([]);
										}}
										onChangeFunc={(e) => {
											setFileName(e.target.value);
											if (flat && selectedIds.length > 0) setSelectedIds([]);
										}}
										onEnterFunc={() => void commitSave()}
									/>
									<span className={"classicyFileDialogExtension"}>
										{activeFormat.extension}
									</span>
								</div>
							)}
							<div className={"classicyFileOpenDialogFooter"}>
								{mode === "open" &&
									fileTypeFilters &&
									fileTypeFilters.length > 0 && (
										<ClassicyPopUpMenu
											id={`${id}-filter`}
											label={"Show"}
											labelPosition={"left"}
											options={fileTypeFilters.map((f, i) => ({
												value: String(i),
												label: f.label,
											}))}
											selected={String(filterIndex)}
											onChangeFunc={(e) =>
												setFilterIndex(Number(e.target.value))
											}
										/>
									)}
								{mode === "save" && formats.length > 1 && (
									<ClassicyPopUpMenu
										id={`${id}-format`}
										label={"Format"}
										labelPosition={"left"}
										options={formats.map((f, i) => ({
											value: String(i),
											label: f.label,
										}))}
										selected={String(formatIndex)}
										onChangeFunc={(e) => setFormatIndex(Number(e.target.value))}
									/>
								)}
								<div className={"classicyFileOpenDialogActions"}>
									{/* System 7.5's Eject and Desktop buttons and the line
									    under them; the base sheet hides them. Eject is dimmed:
									    no volume here can be ejected. */}
									<ClassicyButton
										className={"classicyFileOpenDialogEject"}
										disabled
									>
										Eject
									</ClassicyButton>
									<ClassicyButton
										className={"classicyFileOpenDialogDesktop"}
										disabled={
											desktopVolumeOffered === undefined ||
											activeVolumeId === desktopVolumeOffered.id
										}
										onClickFunc={() =>
											desktopVolumeOffered &&
											switchVolume(desktopVolumeOffered.id)
										}
									>
										Desktop
									</ClassicyButton>
									<hr className={"classicyFileOpenDialogDivider"} />
									{mode === "save" && (
										<ClassicyButton
											aria-label={"New Folder"}
											disabled={activeVolume?.mkDir === undefined}
											onClickFunc={() => setNewFolderOpen(true)}
										>
											{/* "New", the noun and a folder glyph, the glyph a part the
											    base sheet hides: a package may draw "New" and a folder
											    instead, as System 7.5's Standard File does. */}
											New
											<span className={"classicyFileDialogNewNoun"}>
												{" "}
												Folder
											</span>
											<span
												className={"classicyFileDialogNewGlyph"}
												aria-hidden={true}
											>
												<ClassicyPixelArt art={"newFolderGlyph"} />
											</span>
										</ClassicyButton>
									)}
									<ClassicyButton onClickFunc={() => onCancelFunc?.()}>
										Cancel
									</ClassicyButton>
									{mode === "open" ? (
										<ClassicyButton
											isDefault={true}
											disabled={liveSelectedIds.length === 0}
											onClickFunc={() => commitOpen(liveSelectedIds)}
										>
											Open
										</ClassicyButton>
									) : (
										<ClassicyButton
											isDefault={true}
											disabled={!canSave && !saveFolderSelected}
											onClickFunc={() => void commitSave()}
										>
											{saveFolderSelected ? "Open" : "Save"}
										</ClassicyButton>
									)}
								</div>
							</div>
						</div>
					</>
				)}
			</ClassicyWindow>
			{replacePrompt !== null && (
				<ClassicyAlert
					id={`${id}-replace`}
					appId={appId}
					alertType={"caution"}
					movable={true}
					title={"Save"}
					label={`Replace “${replacePrompt}”?`}
					message={
						"An item with this name already exists in this location. Replacing it will overwrite its contents."
					}
					buttons={[
						{ id: "cancel", label: "Cancel", role: "cancel" },
						{
							id: "replace",
							label: "Replace",
							onClick: () => void commitSave(replacePrompt),
						},
					]}
					defaultButtonId={"cancel"}
					onClose={() => setReplacePrompt(null)}
				/>
			)}
			{newFolderOpen && (
				// A name prompt is a dialog, not an alert (HIG Ch.3: alerts hold only
				// icon/text/buttons). The reusable movable-modal input dialog owns the
				// field and hands back the final name on confirm.
				// Mac OS 8.1 and 8.5 both fill in "untitled folder", selected;
				// 8.5's is a movable modal dialog centered on the file dialog.
				<ClassicyInputDialog
					id={`${id}-new-folder`}
					appId={appId}
					title={"New Folder"}
					// Under Windows' names a refused character turns the prompt
					// into Windows 98's message (shell32.dll), and the name
					// offered is the folder's first free "New Folder", selected
					// (WIG Ch.10 p.210; Windows 98's "New Folder (2)"); else
					// "untitled folder".
					prompt={(name) =>
						windowsNames && !isClassicyValidFileName(name)
							? CLASSICY_WINDOWS_FILE_NAME_REFUSAL
							: "Name of new folder:"
					}
					initialValue={
						windowsNames
							? classicyFirstFreeNameAmong(newFolderTakenNames(), "New Folder")
							: "untitled folder"
					}
					confirmLabel={"Create"}
					className={nav ? "classicyNavDialogNewFolder" : undefined}
					{...(nav ? newFolderPlacement() : {})}
					validate={(name) =>
						name.trim().length > 0 && isClassicyValidFileName(name)
					}
					onConfirm={(name) => void handleCreateFolder(name)}
					onCancel={() => setNewFolderOpen(false)}
				/>
			)}
			{removeFavoritesOpen && (
				<ClassicyFileDialogRemoveFavorite
					id={`${id}-remove-favorite`}
					appId={appId}
					favorites={favorites}
					onRemove={(location) =>
						appManagerDispatch({
							type: "ClassicyDesktopFileDialogFavorites",
							location,
							remove: true,
						})
					}
					onClose={() => setRemoveFavoritesOpen(false)}
				/>
			)}
			{errorPrompt !== null && (
				<ClassicyAlert
					id={`${id}-error`}
					appId={appId}
					alertType={"stop"}
					label={
						errorPrompt === "save"
							? "The document could not be saved."
							: errorPrompt === "folderCollision"
								? "A folder with this name already exists in this location."
								: "The folder could not be created."
					}
					buttons={[{ id: "ok", label: "OK", role: "default" }]}
					onClose={() => setErrorPrompt(null)}
				/>
			)}
		</>
	);
};
