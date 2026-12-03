import { Calculator } from "@/SystemFolder/Calculator/Calculator";
import {
	getAllThemes,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	startAppManagerPersistence,
	stopAppManagerPersistence,
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyControlPanels } from "@/SystemFolder/ControlPanels/ClassicyControlPanels";
import { AppleGuide } from "@/SystemFolder/Extensions/AppleGuide/AppleGuide";
import { ClassicyScreenSaver } from "@/SystemFolder/Extensions/ScreenSaver/ClassicyScreenSaver";
import { Finder } from "@/SystemFolder/Finder/Finder";
import { HyperCard } from "@/SystemFolder/HyperCard/HyperCard";
import { PDFViewer } from "@/SystemFolder/PDFViewer/PDFViewer";
import { MoviePlayer } from "@/SystemFolder/QuickTime/MoviePlayer/MoviePlayer";
import { QuickTimePictureViewer } from "@/SystemFolder/QuickTime/PictureViewer/PictureViewer";
import { SimpleText } from "@/SystemFolder/SimpleText/SimpleText";
import { getClassicyAboutWindow } from "@/SystemFolder/SystemResources/AboutWindow/ClassicyAboutWindowUtils";
import { ClassicyDefaultAppsContext } from "@/SystemFolder/SystemResources/App/ClassicyDefaultAppsContext";
import { isClassicyAppMounted } from "@/SystemFolder/SystemResources/App/ClassicyMountedApps";
import { ClassicyBootSequence } from "@/SystemFolder/SystemResources/Boot/ClassicyBootSequence";
import { resetStartupScreenSession } from "@/SystemFolder/SystemResources/Boot/ClassicyStartupScreenSession";
import {
	ClassicyContextualMenuProvider,
	useClassicyContextualMenu,
} from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualMenuProvider";
import { ClassicyCrashScreen } from "@/SystemFolder/SystemResources/CrashScreen/ClassicyCrashScreen";
// Static, never lazy: WebViewer.tsx registers the "ClassicyAppWebViewer" plugin
// handler as a module-graph side effect (it imports ./WebViewerContext), not a
// mount side effect. A static import means the handler exists even when
// disableWebViewer is set — matching disableMoviePlayer — whereas a lazy import
// would make the "classicy" disposition a silent no-op until something else
// happened to pull the module in.
import { WebViewer } from "@/SystemFolder/WebViewer/WebViewer";
import "./ClassicyDesktop.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	type KeyboardEvent,
	type MouseEvent,
	type ReactNode,
	startTransition,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID } from "@/Appearance/ClassicyAppearanceDefaults";
import {
	useActiveClassicyAppearancePackage,
	useClassicyAppearancePackages,
} from "@/Appearance/ClassicyAppearancePackage";
import {
	type ClassicyDesktopSystemIcon,
	classicyAppIdentityFrom,
	classicyDesktopIconIdentityFrom,
	useClassicyAppIdentityOverrides,
	useClassicyDesktopIconOverrides,
} from "@/Appearance/ClassicyAppIdentity";
import {
	useClassicyAsset,
	useClassicyAssetTree,
	useClassicyAssetVars,
} from "@/Appearance/ClassicyAssetRegistry";
import {
	classicyLayoutThemeVars,
	classicyLayoutVars,
	useClassicyAppearanceLayout,
} from "@/Appearance/useClassicyAppearanceLayout";
import { isClassicyWindowShown } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import { listAppWindows } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { useSoundDispatch } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { getClassicyDefaultParadeIcons } from "@/SystemFolder/SystemResources/Boot/ClassicyDefaultParadeIcons";
import {
	ClassicyControlStrip,
	type ClassicyControlStripProps,
} from "@/SystemFolder/SystemResources/ControlStrip/ClassicyControlStrip";
import { useClassicyDesktopCommands } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopCommands.internal";
import { ClassicyDesktopIcon } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIcon";
import { markClassicyDesktopIconKeyboardSelection } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconKeyboardSelection.internal";
import {
	type ArrowDirection,
	classicyDesktopKeyCommand,
	classicyDesktopListboxAttributes,
	nearestIconInDirection,
	typeaheadMatch,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopKeyNav";
import {
	type ClassicyDesktopSelectPress,
	classicyDesktopBoxSelection,
	classicyDesktopSelectPress,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopSelectBox.internal";
import {
	classicyDisabledDefaultAppCleanup,
	classicyDisabledDefaultAppIds,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDisabledDefaultApps";
import { ClassicyNoAppearancePackage } from "@/SystemFolder/SystemResources/Desktop/ClassicyNoAppearancePackage";
import { ClassicyOpenUrlController } from "@/SystemFolder/SystemResources/Desktop/ClassicyOpenUrlController";
import {
	ClassicyEmptyTrashAlert,
	classicySpecialMenuItems,
	SYSTEM_DIALOG_WINDOW_IDS,
} from "@/SystemFolder/SystemResources/Desktop/ClassicySpecialMenu";
import { ClassicyDesktopMenuBar } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar";
import { transferClassicyFileSystemItems } from "@/SystemFolder/SystemResources/File/ClassicyFileCommands.internal";
import {
	CLASSICY_DROP_DESKTOP_ATTRIBUTE,
	type ClassicyFileDropDestination,
	type ClassicyFileDropEffect,
	type ClassicyFileDropTarget,
} from "@/SystemFolder/SystemResources/File/ClassicyFileDrag";
import {
	activateClassicyDropWindow,
	classicyStartupDisk,
	moveClassicyItemsToTrash,
} from "@/SystemFolder/SystemResources/File/ClassicyFileMove";
import { APP_SHORTCUT_ICON_KIND } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemApplications";
import { useClassicyFileSystemAccessor } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemContext";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { useClassicyPointerStreamLost } from "@/SystemFolder/SystemResources/File/ClassicyPointerStreamLost.internal";
import {
	CLASSICY_TRASH_PATH,
	emptyClassicyTrash,
	listClassicyTrashItems,
} from "@/SystemFolder/SystemResources/File/ClassicyTrash";
import { useClassicyEscapeCancel } from "@/SystemFolder/SystemResources/Keyboard/useClassicyEscapeCancel.internal";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { useClassicyMenuItemShortcuts } from "@/SystemFolder/SystemResources/Menu/useClassicyMenuItemShortcut";
import { useClassicyPatternOriginElements } from "@/SystemFolder/SystemResources/PatternOrigin/ClassicyPatternOrigin.internal";
import { ClassicySessionElsewhere } from "@/SystemFolder/SystemResources/Session/ClassicySessionElsewhere";
import {
	getClassicySessionStatus,
	startClassicySessionLock,
	subscribeClassicySession,
} from "@/SystemFolder/SystemResources/Session/ClassicySessionLock";
import { ClassicyShellDialogs } from "@/SystemFolder/SystemResources/Taskbar/ClassicyShellDialogs.internal";
import { ClassicyTaskbar } from "@/SystemFolder/SystemResources/Taskbar/ClassicyTaskbar";
import { ClassicyWindowModalOwnerContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowModality.internal";
import { useClassicyWindowShellKeys } from "@/SystemFolder/SystemResources/Window/useClassicyWindowShellKeys.internal";

import "../../../index.css";

// Stored package ids already reported as unregistered, once per page each.
const reportedUnregisteredPackageIds = new Set<string>();

export interface ClassicyDesktopProps {
	/** Your apps (`ClassicyApp`) and anything else to mount on the desktop. */
	children?: ReactNode;
	/**
	 * Show the startup screen (chime, progress bar and extension parade) once
	 * per browser-tab session. `false` skips it, along with a
	 * custom `bootScreen`. Defaults to `true`.
	 */
	startupScreen?: boolean;
	/** How long the default startup screen runs, in ms. Defaults to `4000`. */
	startupDuration?: number;
	/**
	 * Optional pre-boot "power on" screen shown before the startup sequence.
	 * Receives a `powerOn` callback — wire it to your button (e.g. POWER ON);
	 * calling it dismisses this screen and starts the boot chime + parade.
	 * Shown once per browser-tab session, like the startup screen.
	 */
	preBootScreen?: (powerOn: () => void) => ReactNode;
	/** Overrides the logo image on the default startup screen. Ignored when `bootScreen` is supplied. */
	startupLogo?: string;
	/** Overrides the wordmark text on the default startup screen. Ignored when `bootScreen` is supplied. */
	startupWordmark?: string;
	/**
	 * Replaces the default startup screen entirely. Rendered as-is in place of
	 * the built-in splash — it owns its own visuals, timing, and (if desired)
	 * session-once gating via the exported
	 * `hasShownStartupScreenThisSession`/`markStartupScreenShownThisSession`
	 * helpers. Still subject to the `startupScreen` gate.
	 */
	bootScreen?: ReactNode;
	/**
	 * The Control Strip (HIGOS8 Figure 6-15) along the bottom left of the
	 * desktop — home of the Sound control. Shown by default with every
	 * registered module (`registerClassicyControlStripModule`); pass its props
	 * to configure it (`disabledModules`, `defaultCollapsed`, `defaultWidth`),
	 * or `false` to hide it. Under an Appearance Package whose layout declares
	 * `taskbar` (Windows 98), a `ClassicyTaskbar` is drawn in its place: it
	 * takes `disabledModules`, and `false` keeps every module out of its
	 * status area.
	 */
	controlStrip?: boolean | ClassicyControlStripProps;
	/**
	 * The signed-in user's name, for the Windows shell's Start ▸ Log Off
	 * <name>… (plan 0020-w98 E2): under a package whose layout declares
	 * `taskbar`, the item shows only when this is set (not blank), as
	 * Windows 98 shows it for a logged-on user. Every other package ignores
	 * it.
	 */
	userName?: string;
	/**
	 * What Log Off does once its confirmation is answered Yes and the
	 * programs have closed: the host's own logon. Absent, the page reloads
	 * into a fresh session with every setting and file kept.
	 */
	onLogOff?: () => void;
	/**
	 * One tab at a time uses the desktop (default `true`): the first tab of
	 * the site to load holds it and is the only one that saves the desktop
	 * and its files, and another tab shows that it is open elsewhere, with
	 * "Use Here" to move it (`ClassicySessionLock`, the Web Locks API). Pass
	 * `false` to let every tab use and save it, the last save winning, as
	 * before 3.11 (Storybook does). Read once, when the desktop first mounts.
	 */
	sessionLock?: boolean;
	/** Extra class names, merged onto the `#classicyDesktop` surface (a style is merged after the theme custom properties) after the component's own. */
	className?: string;
	/** Inline style, merged onto the `#classicyDesktop` surface (a style is merged after the theme custom properties) after the component's own. */
	style?: CSSProperties;
}

const ClassicyDesktopInner: FunctionalComponent<ClassicyDesktopProps> = ({
	children,
	startupScreen = true,
	startupDuration = 4000,
	preBootScreen,
	startupLogo,
	startupWordmark,
	bootScreen,
	controlStrip = true,
	userName,
	onLogOff,
	className,
	style,
}) => {
	const macosIcon = useClassicyAsset("icons", "system.macos") ?? "";
	const [showAbout, setShowAbout] = useState(false);

	const [selectBoxStart, setSelectBoxStart] = useState([0, 0]);
	const [selectBoxSize, setSelectBoxSize] = useState([0, 0]);
	const [selectBox, setSelectBox] = useState(false);

	const { showContextMenu } = useClassicyContextualMenu();
	const rafIdRef = useRef<number | null>(null);
	const desktopRef = useRef<HTMLDivElement>(null);
	// The elements a package lays a pattern in from a fixed origin
	// (`layout.patternOrigin.elements`): those outside every window.
	useClassicyPatternOriginElements(desktopRef);
	const typePrefixRef = useRef<string>("");
	const typePrefixTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const availableThemes = useAppManager(
		(s) => s.System.Manager.Appearance.availableThemes,
	);
	const appearancePackages = useClassicyAppearancePackages();
	const activeTheme = useAppManager(
		(s) => s.System.Manager.Appearance.activeTheme,
	);
	// Mac OS 8 Smart Scrolling (Appearance control panel). Defaults to on when
	// unset (persisted stores from before this setting existed). Off adds the
	// split-arrows modifier class, which cascades scrollbar styling to every
	// scrollable surface below the desktop root.
	const smartScrolling = useAppManager(
		(s) => s.System.Manager.Appearance.smartScrolling,
	);
	const allDesktopIcons = useAppManager((s) => s.System.Manager.Desktop.icons);
	// Hidden icons exist only to populate the derived Applications folder; they
	// must never be drawn on, or navigable within, the desktop.
	const desktopIcons = useMemo(
		() => allDesktopIcons.filter((i) => !i.hidden),
		[allDesktopIcons],
	);
	// Desktop items (Desktop Folder files and folders) and the Trash are read
	// through the shared file system at the moment of the event — the desktop
	// itself doesn't re-render on file system changes.
	const getFileSystem = useClassicyFileSystemAccessor();
	// The desktop's own icons as the active package shows them (its
	// `desktopIcons`): the Trash, and the startup disk, which is looked up
	// only while the package shows it otherwise and a drive icon is on the
	// desktop (Finder adds them once it has the tree), again whenever the
	// drive icons change.
	const desktopIconOverrides = useClassicyDesktopIconOverrides();
	const relabelsStartupDisk = desktopIconOverrides.startupDisk !== undefined;
	const drivePaths = desktopIcons
		.filter((i) => i.kind === "drive" && i.filePath !== undefined)
		.map((i) => i.filePath)
		.join("\u0000");
	const startupDisk = useMemo(
		() =>
			relabelsStartupDisk && drivePaths
				? classicyStartupDisk(getFileSystem())
				: undefined,
		[relabelsStartupDisk, drivePaths, getFileSystem],
	);
	const desktopSystemIcon = (
		icon: (typeof desktopIcons)[number],
	): ClassicyDesktopSystemIcon | undefined =>
		icon.kind === "trash"
			? "trash"
			: icon.kind === "drive" &&
					startupDisk !== undefined &&
					icon.filePath === startupDisk
				? "startupDisk"
				: undefined;
	// Type-select matches the name each icon shows: an unlabeled app
	// shortcut shows the active package's display name for its app, and the
	// Trash and the startup disk the package's names for them.
	const appIdentityOverrides = useClassicyAppIdentityOverrides();
	// biome-ignore lint/correctness/useExhaustiveDependencies: desktopSystemIcon reads only startupDisk, listed
	const typeaheadIcons = useMemo(
		() =>
			desktopIcons.map((i) => {
				if (i.label) return i;
				const fallback = { name: i.appName, icon: i.icon };
				if (i.kind === APP_SHORTCUT_ICON_KIND)
					return {
						...i,
						label: classicyAppIdentityFrom(
							appIdentityOverrides,
							i.appId,
							fallback,
						).name,
					};
				const systemIcon = desktopSystemIcon(i);
				if (systemIcon === undefined) return i;
				const { name } = classicyDesktopIconIdentityFrom(
					desktopIconOverrides,
					systemIcon,
					fallback,
				);
				return name === i.appName ? i : { ...i, label: name };
			}),
		[desktopIcons, appIdentityOverrides, desktopIconOverrides, startupDisk],
	);
	const selectedIcons = useAppManager(
		(s) => s.System.Manager.Desktop.selectedIcons ?? [],
	);
	const errorDialog = useAppManager(
		(s) => s.System.Manager.Desktop.errorDialog,
	);
	const systemDialog = useAppManager(
		(s) => s.System.Manager.Desktop.systemDialog ?? null,
	);
	const focusedAppId = useAppManager(
		(s) => s.System.Manager.Applications.focusedAppId,
	);
	// The active package's arrangement (resolved from Appearance.packageId,
	// never activeTheme.package), as root attributes and variables beside the
	// theme's; getThemeVars only sees the theme. classicyLayoutThemeVars
	// overrides the theme variables the layout changes (window placement's
	// 0px `--menu-bar-height`), so it is spread after the theme's.
	const layout = useClassicyAppearanceLayout();
	// Under `window.collapse: "minimize"` (the Windows shell) a minimized
	// Finder window (and a palette hidden with it) is off the screen, so it
	// leaves the bar to the desktop; under every other package any open
	// window holds it, a shaded one included.
	const windowsMinimize = layout.window.collapse === "minimize";
	const finderHasOpenWindow = useAppManager((s) => {
		const finder = s.System.Manager.Applications.apps["Finder.app"];
		return listAppWindows(finder).some((w) =>
			windowsMinimize ? isClassicyWindowShown(finder, w) : !w.closed,
		);
	});
	const desktopEventDispatch = useAppManagerDispatch();
	const player = useSoundDispatch();
	// Explorer's desktop commands (WIG Ch.5 "Transfer Commands", p.45; Ch.10
	// p.206; Windows 98 SE's desktop menus), built by the Finder commands'
	// module: the bar's File, Edit and View and the white-space menu, both
	// undefined unless the layout declares `finder.commands: "windows"`.
	const desktopCommands = useClassicyDesktopCommands();
	// The user's own keys for the bundled items (`keyboard.editableShortcuts`);
	// without the key every item keeps its chord.
	const menuShortcut = useClassicyMenuItemShortcuts();

	const defaultApps = useContext(ClassicyDefaultAppsContext);
	const {
		disableSimpleText,
		disablePDFViewer,
		disableMoviePlayer,
		disablePictureViewer,
		disableHyperCard,
		disableWebViewer,
		disableCalculator,
	} = defaultApps;

	// A disabled default app never mounts, so nothing it saved in an earlier
	// visit (its Apple-menu entry, its Applications listing, an open record)
	// would otherwise go away. Runs after the children's effects, so an app
	// the host renders itself is already marked mounted and kept.
	const disabledAppsKey = classicyDisabledDefaultAppIds(defaultApps).join("|");
	useEffect(() => {
		if (!disabledAppsKey) return;
		for (const action of classicyDisabledDefaultAppCleanup(
			disabledAppsKey.split("|"),
			useAppManager.getState(),
			isClassicyAppMounted,
		))
			desktopEventDispatch(action);
	}, [disabledAppsKey, desktopEventDispatch]);

	// Special ▸ Reset PRAM: forget every saved setting and start over. Saving
	// stops first, so neither a pending save nor the reload's own flush
	// (`pagehide`) writes the desktop back.
	const resetPram = useCallback(() => {
		stopAppManagerPersistence();
		try {
			localStorage.removeItem("classicyDesktopState");
		} catch (error) {
			// Nothing was reset: keep saving, and stay on this page.
			startAppManagerPersistence();
			classicyLog(
				"error",
				"ClassicyDesktop",
				"Reset PRAM could not remove the saved desktop state.",
				error,
			);
			return;
		}
		resetStartupScreenSession();
		window.location.reload();
	}, []);

	const closeSystemDialog = useCallback(() => {
		desktopEventDispatch({
			type: "ClassicyDesktopShowSystemDialog",
			dialog: null,
		});
	}, [desktopEventDispatch]);

	// Focus the Special menu's alert when it opens
	useEffect(() => {
		if (systemDialog) {
			desktopEventDispatch({
				type: "ClassicyWindowFocus",
				app: { id: "Finder.app" },
				window: { id: SYSTEM_DIALOG_WINDOW_IDS[systemDialog] },
			});
		}
	}, [systemDialog, desktopEventDispatch]);

	// Special ▸ Empty Trash, once confirmed: remove the Trash's contents for
	// good, and close any Finder window open on a folder inside it. Something
	// removed plays `ClassicyTrashEmpty` (Windows 98's Empty Recycle Bin), an
	// optional sprite: a pack that does not define it (Platinum's, System 7's)
	// plays nothing and stops nothing, and no other pack stands in for it.
	// Interrupting, as Windows' PlaySound did, so the alert's own sound never
	// keeps it from playing.
	const emptyTrash = useCallback(() => {
		if (emptyClassicyTrash(getFileSystem()) > 0) {
			player({
				type: "ClassicySoundPlayInterrupt",
				sound: "ClassicyTrashEmpty",
			});
		}
		const finder =
			useAppManager.getState().System.Manager.Applications.apps["Finder.app"];
		const openPaths = (finder?.data as { openPaths?: unknown } | undefined)
			?.openPaths;
		for (const path of Array.isArray(openPaths) ? openPaths : []) {
			if (
				typeof path === "string" &&
				path.startsWith(`${CLASSICY_TRASH_PATH}:`)
			) {
				desktopEventDispatch({ type: "ClassicyAppFinderCloseFolder", path });
			}
		}
	}, [getFileSystem, desktopEventDispatch, player]);

	// File ▸ Move To Trash, ⌃⌫ or Delete on the desktop: trash the items of
	// the selected file and folder icons (not drives, apps or the Trash).
	const trashSelectedDesktopItems = useCallback(() => {
		const desktop = useAppManager.getState().System.Manager.Desktop;
		const selected = new Set(desktop.selectedIcons ?? []);
		const paths = desktop.icons.flatMap((i) =>
			selected.has(i.appId) &&
			i.filePath !== undefined &&
			i.kind !== "drive" &&
			i.kind !== "trash"
				? [i.filePath]
				: [],
		);
		if (paths.length === 0) return false;
		moveClassicyItemsToTrash(getFileSystem(), paths, desktopEventDispatch);
		return true;
	}, [getFileSystem, desktopEventDispatch]);

	// Register the classic extension icons in the boot parade on mount.
	// Adds dedup by id, so a remount never duplicates entries.
	useEffect(() => {
		for (const entry of getClassicyDefaultParadeIcons()) {
			desktopEventDispatch({ type: "ClassicyBootParadeIconAdd", ...entry });
		}
	}, [desktopEventDispatch]);

	// Load the registered packages' built-in themes on mount if not already
	// loaded. Not while no package is registered: getAllThemes() is then the
	// core default theme alone, which as a loaded theme would shadow the
	// default package's own "default"; the first registration loads them.
	useEffect(() => {
		if (
			appearancePackages.length > 0 &&
			availableThemes &&
			availableThemes.length <= 0
		) {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopLoadThemes",
					availableThemes: getAllThemes(),
				});
			});
		}
	}, [desktopEventDispatch, availableThemes, appearancePackages]);

	// Cancel any pending RAF on unmount to prevent state updates after teardown
	useEffect(() => {
		return () => {
			if (rafIdRef.current !== null) {
				cancelAnimationFrame(rafIdRef.current);
			}
		};
	}, []);

	// Cancel any pending typeahead timer on unmount
	useEffect(() => {
		return () => {
			if (typePrefixTimerRef.current !== null) {
				clearTimeout(typePrefixTimerRef.current);
			}
		};
	}, []);

	const handleKeyDown = useCallback(
		(e: KeyboardEvent<HTMLDivElement>) => {
			const target = e.target as HTMLElement;
			const isOnIcon = target.closest(".classicyDesktopIcon") !== null;
			const isOnDesktop = target === desktopRef.current;
			if (!isOnIcon && !isOnDesktop) return;

			const arrowKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
			// Selects `iconId` and, when that changes the selection, marks it
			// so the icon reports the change as a keyboard `select`.
			const selectIconFromKeyboard = (iconId: string) => {
				if (selectedIcons.length !== 1 || selectedIcons[0] !== iconId)
					markClassicyDesktopIconKeyboardSelection(iconId);
				desktopEventDispatch({
					type: "ClassicyDesktopIconFocus",
					iconId,
				});
			};

			// Windows' desktop keys (WIG Ch.5 Table 5.1, pp.35-36, "Keyboard
			// Selection", p.43; App. B Table B.1, p.357), each gated by its
			// layout key: the arrows, Home, End and the page keys move the
			// focus icon (`selection.iconNavigation` "roving"), Shift extends
			// from the anchor, Control (or ⌘, Option) moves the focus alone
			// and Space toggles it (`selection.keyboard` "windows"). Without
			// the keys the command is "none" and today's branches below run.
			const command = classicyDesktopKeyCommand(e, {
				icons: desktopIcons,
				selectedIds: selectedIcons,
				focusIconId: useAppManager.getState().System.Manager.Desktop.focusIcon,
				layout,
			});
			if (command.type !== "none") {
				e.preventDefault();
				if (command.type === "select") {
					selectIconFromKeyboard(command.iconId);
				} else if (command.type === "focus") {
					desktopEventDispatch({
						type: "ClassicyDesktopIconMoveFocus",
						iconId: command.iconId,
					});
				} else {
					desktopEventDispatch({
						type: "ClassicyDesktopIconSelect",
						iconId: command.iconId,
						mode: command.type,
					});
				}
				document.getElementById(`${command.iconId}.shortcut`)?.focus();
				return;
			}

			if (
				(e.key === "Backspace" || e.key === "Delete") &&
				!e.altKey &&
				!e.shiftKey
			) {
				// Delete, or ⌃⌫ (handled here so the menu bar doesn't run it twice).
				if (trashSelectedDesktopItems()) e.preventDefault();
			} else if (arrowKeys.includes(e.key)) {
				e.preventDefault();
				const currentId = selectedIcons[0];
				if (!currentId) return;
				const nextId = nearestIconInDirection(
					desktopIcons,
					currentId,
					e.key as ArrowDirection,
				);
				if (nextId) {
					selectIconFromKeyboard(nextId);
					document.getElementById(`${nextId}.shortcut`)?.focus();
				}
			} else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
				e.preventDefault();
				if (typePrefixTimerRef.current !== null) {
					clearTimeout(typePrefixTimerRef.current);
				}
				typePrefixRef.current += e.key;
				typePrefixTimerRef.current = setTimeout(() => {
					typePrefixRef.current = "";
					typePrefixTimerRef.current = null;
				}, 800);
				const matchId = typeaheadMatch(typeaheadIcons, typePrefixRef.current);
				if (matchId) {
					selectIconFromKeyboard(matchId);
					document.getElementById(`${matchId}.shortcut`)?.focus();
				}
			}
		},
		[
			desktopIcons,
			typeaheadIcons,
			selectedIcons,
			desktopEventDispatch,
			trashSelectedDesktopItems,
			layout,
		],
	);

	// The press that started the rectangle (`classicyDesktopSelectPress`),
	// the selection it found (kept by a Shift or Control press, and put back
	// by Escape) and, for a Control rectangle, whether the first icon it
	// covered was selected (WIG App. A Table A.3's note 4, p.356).
	const selectPressRef = useRef<ClassicyDesktopSelectPress | null>(null);
	const selectBaseRef = useRef<string[]>([]);
	const firstCoveredRef = useRef<boolean | undefined>(undefined);

	// A press on the empty desktop, by its button and the layout: button 1
	// (and, absent `layout.mouse`, the middle button) starts the rectangle;
	// any other button shows the desktop's menu at the press, or leaves it
	// to the `contextmenu` event (`contextMenu.openOn` "release"), or starts
	// the rectangle too (`selection.secondaryButton` "select"); under
	// `mouse` "windows" a third button does nothing. Absent every key, as
	// before: buttons 0 and 1 select, any other opens the menu.
	const startSelectBox = (e: MouseEvent<HTMLDivElement>) => {
		if (!("id" in e.target) || e.target.id !== "classicyDesktop") return;
		const press = classicyDesktopSelectPress(e, layout);
		if (press.action === "ignore") return;
		if (press.action === "menu") {
			if (!press.deferMenu) toggleDesktopContextMenu(e);
			return;
		}
		desktopRef.current?.focus();
		selectPressRef.current = press;
		firstCoveredRef.current = undefined;
		if (press.keep === "none") {
			selectBaseRef.current = [];
			clearActives(e);
		} else {
			// Shift or Control on white space keeps the selection and adds to
			// it or toggles in it (`selection.modifiers` "windows").
			selectBaseRef.current = [
				...(useAppManager.getState().System.Manager.Desktop.selectedIcons ??
					[]),
			];
			desktopEventDispatch({
				type: "ClassicyDesktopFocus",
				e: e,
				menuBar: defaultMenuItems,
				keepIconSelection: true,
			});
		}
		selectionIconElementsRef.current =
			document.querySelectorAll<HTMLDivElement>(".classicyDesktopIcon");
		setSelectBox(true);
		setSelectBoxStart([e.clientX, e.clientY]);
		setSelectBoxSize([0, 0]);
	};

	const getNormalizedSelectRect = (
		start: number[],
		size: number[],
	): DOMRect => {
		const x = size[0] < 0 ? start[0] + size[0] : start[0];
		const y = size[1] < 0 ? start[1] + size[1] : start[1];
		const w = Math.abs(size[0]);
		const h = Math.abs(size[1]);
		return new DOMRect(x, y, w, h);
	};

	const rectsIntersect = (a: DOMRect, b: DOMRect): boolean => {
		return (
			a.left < b.right &&
			a.right > b.left &&
			a.top < b.bottom &&
			a.bottom > b.top
		);
	};

	// Cache icon NodeList for the duration of a selection drag
	const selectionIconElementsRef = useRef<NodeListOf<HTMLDivElement> | null>(
		null,
	);

	const getIconsInSelectBox = (
		boxStart: number[],
		boxSize: number[],
	): string[] => {
		const selectRect = getNormalizedSelectRect(boxStart, boxSize);
		const selectedIds: string[] = [];
		const iconElements =
			selectionIconElementsRef.current ??
			document.querySelectorAll<HTMLDivElement>(".classicyDesktopIcon");
		iconElements.forEach((el) => {
			const iconRect = el.getBoundingClientRect();
			if (rectsIntersect(selectRect, iconRect)) {
				const iconId = el.id.replace(/\.shortcut$/, "");
				selectedIds.push(iconId);
			}
		});
		return selectedIds;
	};

	const resizeSelectBox = (e: MouseEvent<HTMLDivElement>) => {
		if (!selectBox) return;
		const x = e.clientX;
		const y = e.clientY;
		if (rafIdRef.current !== null) {
			cancelAnimationFrame(rafIdRef.current);
		}
		rafIdRef.current = requestAnimationFrame(() => {
			const newSize = [x - selectBoxStart[0], y - selectBoxStart[1]];
			setSelectBoxSize(newSize);

			const boxed = getIconsInSelectBox(selectBoxStart, newSize);
			const keep = selectPressRef.current?.keep ?? "none";
			if (
				keep === "toggle" &&
				firstCoveredRef.current === undefined &&
				boxed.length > 0
			)
				firstCoveredRef.current = selectBaseRef.current.includes(boxed[0]);
			desktopEventDispatch({
				type: "ClassicyDesktopIconSelectBox",
				iconIds: classicyDesktopBoxSelection(
					selectBaseRef.current,
					boxed,
					keep,
					firstCoveredRef.current,
				),
			});

			rafIdRef.current = null;
		});
	};

	const clearSelectBox = () => {
		selectionIconElementsRef.current = null;
		selectPressRef.current = null;
		setSelectBoxSize([0, 0]);
		setSelectBoxStart([0, 0]);
		setSelectBox(false);
	};

	// Escape takes the rectangle back (`input.escapeCancels`, WIG Ch.4
	// "Shortcut Keys", p.27): the selection the press found comes back (none
	// after a plain press, which cleared it) and the rectangle ends.
	useClassicyEscapeCancel(selectBox, () => {
		const base = selectBaseRef.current;
		// A frame still pending would select what the rectangle covered.
		if (rafIdRef.current !== null) {
			cancelAnimationFrame(rafIdRef.current);
			rafIdRef.current = null;
		}
		clearSelectBox();
		desktopEventDispatch({
			type: "ClassicyDesktopIconSelectBox",
			iconIds: [...base],
		});
	});

	// The pointer stream lost mid-selection (the window blurred, a
	// pointercancel, the page hidden): the rectangle ends where it is, as a
	// release would end it, keeping the icons it selected.
	useClassicyPointerStreamLost(selectBox, clearSelectBox);

	const clearActives = (e: MouseEvent<HTMLDivElement>) => {
		clearSelectedIcons();
		desktopEventDispatch({
			type: "ClassicyDesktopFocus",
			e: e,
			menuBar: defaultMenuItems,
		});
	};

	const clearSelectedIcons = () => {
		desktopEventDispatch({ type: "ClassicyDesktopIconClearFocus" });
	};

	const toggleDesktopContextMenu = (e: MouseEvent<HTMLDivElement>) => {
		if (e.defaultPrevented) return;
		// Always suppress the native browser menu over the desktop, but only
		// show the default menu when the click target IS the desktop itself
		// (e.target, not currentTarget — the handler lives on the desktop div,
		// so currentTarget is always the desktop).
		e.preventDefault();
		if ((e.target as HTMLElement).id === "classicyDesktop") {
			const at: [number, number] = [e.clientX, e.clientY];
			// Explorer's white-space menu (`finder.commands` "windows"), else
			// the desktop's menus.
			showContextMenu(
				desktopCommands.whiteSpaceMenu?.(at) ?? defaultMenuItems,
				at,
			);
		}
	};

	const defaultMenuItems: ClassicyMenuItem[] = useMemo(
		() => [
			// Explorer's File, Edit and View (`finder.commands` "windows"; the
			// same ids), else the desktop's own; Special follows either.
			...(desktopCommands.barMenu ?? [
				{
					id: "finder_file",
					title: "File",
					menuChildren: [
						{
							id: "finder_file_move_to_trash",
							title: "Move To Trash",
							keyboardShortcut: menuShortcut("finder_file_move_to_trash", "⌃⌫"),
							onClickFunc: () => {
								trashSelectedDesktopItems();
							},
						},
					],
				},
				{
					id: "finder_edit",
					title: "Edit",
					disabled: true,
				},
				{
					id: "finder_view",
					title: "View",
					menuChildren: [
						{
							id: "finder.app_CleanupDesktopIcons",
							title: "Clean up",
							onClickFunc: () => {
								desktopEventDispatch({
									type: "ClassicyDesktopIconCleanup",
								});
							},
						},
						{
							id: "finder.app_ArrangeDesktopIconsName",
							title: "Arrange By Name",
							onClickFunc: () => {
								desktopEventDispatch({
									type: "ClassicyDesktopIconSort",
									sortBy: "name",
								});
							},
						},
						{
							id: "finder.app_ArrangeDesktopIconsKind",
							title: "Arrange By Type",
							onClickFunc: () => {
								desktopEventDispatch({
									type: "ClassicyDesktopIconSort",
									sortBy: "kind",
								});
							},
						},
					],
				},
			]),
			{
				id: "finder_special",
				title: "Special",
				menuChildren: classicySpecialMenuItems(desktopEventDispatch, "finder"),
			},
		],
		[
			desktopEventDispatch,
			trashSelectedDesktopItems,
			desktopCommands,
			menuShortcut,
		],
	);

	// When focus settles on the desktop — Finder is the focused app (or nothing
	// is) and no Finder window is open — the bar must show the desktop's own menu
	// (File/Edit/View/Special). Desktop.appMenu is otherwise only rewritten when a
	// *window* gains focus, so an app quitting back to the desktop would strand the
	// dead app's menu on screen. Reinstall the desktop default here. Runs only when
	// the focus/menu inputs change, so it never loops on its own store write.
	useEffect(() => {
		const desktopOwnsBar =
			(focusedAppId === "Finder.app" || focusedAppId === undefined) &&
			!finderHasOpenWindow;
		if (desktopOwnsBar) {
			desktopEventDispatch({
				type: "ClassicyDesktopFocus",
				menuBar: defaultMenuItems,
			});
		}
	}, [
		focusedAppId,
		finderHasOpenWindow,
		defaultMenuItems,
		desktopEventDispatch,
	]);

	// The theme names its wallpaper by filename, resolved through the asset
	// registry: re-read when wallpapers register or the active package changes
	// (the tree's identity changes with both).
	const wallpapers = useClassicyAssetTree("wallpapers");
	// biome-ignore lint/correctness/useExhaustiveDependencies: wallpapers is the registry's change signal for getThemeVars' wallpaper lookup
	const currentTheme = useMemo(
		() => getThemeVars(activeTheme),
		[activeTheme, wallpapers],
	);
	const assetVars = useClassicyAssetVars();
	// The resolved id, not the stored one: an id whose package is not (yet)
	// registered renders as the default package, else the first registered
	// one, so the CSS scope and the JS agree.
	const appearancePackageId = useActiveClassicyAppearancePackage().id;
	const storedPackageId = useAppManager(
		(s) => s.System.Manager.Appearance.packageId,
	);
	// Say once per page which package a stored id that is not registered is
	// drawn as. Here, not in the resolver, which reducers and lookups call
	// before a host has registered its packages; the desktop mounts after.
	// Never for the default package's id: the default state seeds it, so a
	// host that registers only its own package stores it without choosing
	// it, and would be warned on every load.
	useEffect(() => {
		if (
			storedPackageId === undefined ||
			storedPackageId === CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID ||
			storedPackageId === appearancePackageId ||
			reportedUnregisteredPackageIds.has(storedPackageId)
		)
			return;
		reportedUnregisteredPackageIds.add(storedPackageId);
		classicyLog(
			"warn",
			"ClassicyAppearance",
			`Appearance Package "${storedPackageId}" is not registered; drawing "${appearancePackageId}" instead.`,
		);
	}, [storedPackageId, appearancePackageId]);
	// The Windows shell's window keys (WIG App. B, Table B.2, p.358):
	// ALT+SPACE opens the focused window's pop-up menu and ALT+F4 closes it,
	// only under a layout that gives windows the system menu; ALT+F6 and
	// ALT+SHIFT+F6 go to the focused app's next or previous window, only
	// under a layout with a taskbar; under every other package nothing is
	// bound.
	useClassicyWindowShellKeys(layout.window.systemMenu === true, {
		switchWindows: layout.taskbar !== undefined,
	});
	const layoutVars = useMemo(
		() => ({
			...classicyLayoutVars(layout),
			...classicyLayoutThemeVars(layout),
		}),
		[layout],
	);
	const rootStyle = useMemo(
		() =>
			({
				...currentTheme,
				...layoutVars,
				...assetVars,
				...style,
			}) as CSSProperties,
		[currentTheme, layoutVars, assetVars, style],
	);

	const openDesktopItem = useCallback(
		(path: string) => {
			const entry = getFileSystem().resolve(path);
			if (!entry) return;
			if (
				entry._type === ClassicyFileSystemEntryFileType.Directory ||
				entry._type === ClassicyFileSystemEntryFileType.Drive
			) {
				desktopEventDispatch({ type: "ClassicyAppFinderOpenFolder", path });
			} else {
				desktopEventDispatch({
					type: "ClassicyAppFinderOpenFile",
					file: entry,
					path,
				});
			}
		},
		[getFileSystem, desktopEventDispatch],
	);
	// A desktop file icon dropped on a folder: moved, copied (the copy
	// modifier, `transfer.copyModifier`) or linked (Create Shortcut(s) Here)
	// by the drop's effect, a move without one; once something went, the
	// Finder window the folder is drawn in comes forward when the layout
	// declares `transfer.activateDropWindow` (WIG Ch.5 p.52), else nothing
	// else happens, as before.
	const moveDesktopItems = useCallback(
		(
			paths: string[],
			destination: ClassicyFileDropDestination,
			target?: ClassicyFileDropTarget,
			effect?: ClassicyFileDropEffect,
		) => {
			const done = transferClassicyFileSystemItems(
				getFileSystem(),
				paths,
				destination,
				desktopEventDispatch,
				effect,
			);
			if (done.length > 0)
				activateClassicyDropWindow(target, desktopEventDispatch);
		},
		[getFileSystem, desktopEventDispatch],
	);

	return (
		<div
			role="application"
			// `role="listbox"` and `aria-multiselectable` under
			// `selection.keyboard` "windows"; nothing otherwise.
			{...classicyDesktopListboxAttributes(layout)}
			id={"classicyDesktop"}
			data-classicy-appearance={appearancePackageId}
			data-classicy-menu-bar={layout.menuBar.placement}
			data-classicy-grow-box={layout.window.growBoxCorner}
			ref={desktopRef}
			tabIndex={-1}
			style={rootStyle}
			className={classNames(
				"classicyDesktop",
				{ classicyDesktopSplitArrows: smartScrolling === false },
				className,
			)}
			onMouseMove={resizeSelectBox}
			onContextMenu={toggleDesktopContextMenu}
			onMouseUp={clearSelectBox}
			onMouseDown={startSelectBox}
			onKeyDown={handleKeyDown}
			{...{ [CLASSICY_DROP_DESKTOP_ATTRIBUTE]: "" }}
		>
			{selectBox && (
				<div
					className={classNames(
						"classicyDesktopSelect",
						selectBoxSize[0] === 0 &&
							selectBoxSize[1] === 0 &&
							"classicyDesktopSelectEmpty",
					)}
					style={{
						left: Math.min(
							selectBoxStart[0],
							selectBoxStart[0] + selectBoxSize[0],
						),
						top: Math.min(
							selectBoxStart[1],
							selectBoxStart[1] + selectBoxSize[1],
						),
						width: Math.abs(selectBoxSize[0]),
						height: Math.abs(selectBoxSize[1]),
					}}
				/>
			)}
			<ClassicyDesktopMenuBar />
			<Finder />
			<AppleGuide />
			<ClassicyScreenSaver />
			{!disableSimpleText && <SimpleText />}
			{!disablePDFViewer && <PDFViewer />}
			{!disableHyperCard && <HyperCard />}
			{!disableMoviePlayer && <MoviePlayer />}
			{!disablePictureViewer && <QuickTimePictureViewer />}
			{!disableWebViewer && <WebViewer />}
			{!disableCalculator && <Calculator />}
			<ClassicyOpenUrlController />
			<ClassicyControlPanels />
			{/* The Windows shell's taskbar takes the Control Strip's place, at
			    the same point among the desktop's children, only under a
			    layout that declares one; every other package draws the strip
			    exactly as before. */}
			{layout.taskbar ? (
				<ClassicyTaskbar
					disabledModules={
						typeof controlStrip === "object"
							? controlStrip.disabledModules
							: undefined
					}
					hideModules={controlStrip === false}
					userName={userName}
				/>
			) : (
				controlStrip !== false && (
					<ClassicyControlStrip
						{...(controlStrip === true ? {} : controlStrip)}
					/>
				)
			)}
			{showAbout
				? getClassicyAboutWindow({
						appId: "Finder.app",
						appName: "Finder",
						appIcon: macosIcon,
						hideFunc: () => setShowAbout(false),
					})
				: null}
			{desktopIcons.map((i) => (
				<ClassicyDesktopIcon
					appId={i.appId}
					appName={i.appName}
					icon={i.icon}
					label={i.label}
					kind={i.kind}
					key={i.appId}
					event={i.event}
					eventData={i.eventData}
					contextMenu={i.contextMenu}
					balloonHelp={i.balloonHelp}
					noLaunch={i.noLaunch ?? i.appId === "Trash"}
					filePath={i.filePath}
					startupDisk={desktopSystemIcon(i) === "startupDisk"}
					onMoveFilePaths={moveDesktopItems}
					onOpenFilePath={openDesktopItem}
				/>
			))}
			{systemDialog === "emptyTrash" ? (
				<ClassicyWindowModalOwnerContext.Provider value="system">
					<div className={"classicyDesktopDialogOverlay"}>
						<ClassicyEmptyTrashAlert
							itemCount={listClassicyTrashItems(getFileSystem()).length}
							onEmpty={emptyTrash}
							onClose={closeSystemDialog}
						/>
					</div>
				</ClassicyWindowModalOwnerContext.Provider>
			) : null}
			{systemDialog === "resetPram" ? (
				<ClassicyWindowModalOwnerContext.Provider value="system">
					<div className={"classicyDesktopDialogOverlay"}>
						<ClassicyAlert
							id={SYSTEM_DIALOG_WINDOW_IDS.resetPram}
							appId={"Finder.app"}
							alertType={"caution"}
							label={"Are you sure you want to reset PRAM?"}
							message={
								"This clears all saved settings — windows, icons, appearance — and restarts Classicy. Files on your disks are kept. This action cannot be undone."
							}
							defaultButtonId={"cancel"}
							buttons={[
								{ id: "cancel", label: "Cancel", role: "cancel" },
								{
									id: "reset",
									label: "Reset",
									role: "normal",
									onClick: resetPram,
								},
							]}
							onClose={closeSystemDialog}
						/>
					</div>
				</ClassicyWindowModalOwnerContext.Provider>
			) : null}
			{/* The Windows shell's own dialogs (Shut Down, Run, Log Off) and the
			    screens Stand by and Shut down leave, from its Start menu: only
			    under a layout that declares a taskbar. */}
			{layout.taskbar ? <ClassicyShellDialogs onLogOff={onLogOff} /> : null}
			{errorDialog ? (
				<ClassicyWindowModalOwnerContext.Provider value="system">
					<div className={"classicyDesktopDialogOverlay"}>
						<ClassicyAlert
							id={"error_dialog"}
							appId={"Finder.app"}
							alertType={"stop"}
							title={errorDialog.title}
							label={errorDialog.title ?? "Error"}
							message={errorDialog.message}
							buttons={[{ id: "ok", label: "OK", role: "default" }]}
							onClose={() =>
								desktopEventDispatch({
									type: "ClassicyDesktopCloseErrorDialog",
								})
							}
						/>
					</div>
				</ClassicyWindowModalOwnerContext.Provider>
			) : null}
			{children}
			<ClassicyBootSequence
				startupScreen={startupScreen}
				startupDuration={startupDuration}
				preBootScreen={preBootScreen}
				startupLogo={startupLogo}
				startupWordmark={startupWordmark}
				bootScreen={bootScreen}
			/>
		</div>
	);
};

/**
 * The Mac OS 8 desktop: the root surface every Classicy app renders on, with
 * no HTML counterpart. Mount it once inside `ClassicyAppManagerProvider`, with
 * your `ClassicyApp`s as children, or mount `Classicy`, which is the two
 * in one tag.
 *
 * It mounts the whole shell for you: the menu bar (`ClassicyDesktopMenuBar`),
 * the Control Strip (or, under a package whose layout declares a taskbar,
 * `ClassicyTaskbar` in its place), Finder, the built-in apps and control
 * panels, the Trash
 * and the other desktop icons, the contextual-menu provider, a crash boundary
 * (`ClassicyCrashScreen`) and the startup sequence. The empty desktop supports
 * rubber-band icon selection, arrow-key and type-to-select icon navigation,
 * and a right-click menu (Clean Up, Arrange, Empty Trash…). It applies the
 * active theme as CSS variables on its root `#classicyDesktop` element, where
 * windows, menus and balloons portal.
 *
 * With no Appearance Package registered it draws none of that: it shows
 * `ClassicyNoAppearancePackage` (a plain message naming the missing package,
 * which takes `className` and `style`) until a package registers, and mounts
 * none of its children.
 *
 * ```tsx
 * <ClassicyAppManagerProvider>
 *   <ClassicyDesktop controlStrip={{ defaultCollapsed: true }}>
 *     <MyApp />
 *   </ClassicyDesktop>
 * </ClassicyAppManagerProvider>
 * ```
 */
export const ClassicyDesktop: FunctionalComponent<ClassicyDesktopProps> = ({
	children,
	startupScreen,
	startupDuration,
	preBootScreen,
	startupLogo,
	startupWordmark,
	bootScreen,
	controlStrip,
	userName,
	onLogOff,
	sessionLock = true,
	className,
	style,
}) => {
	// One tab uses the desktop: ask for it before anything below mounts
	// (idempotent, once per page; a no-op without the Web Locks API).
	useState(() => {
		if (sessionLock) startClassicySessionLock();
	});
	const sessionStatus = useSyncExternalStore(
		subscribeClassicySession,
		getClassicySessionStatus,
		getClassicySessionStatus,
	);
	// No package, no desktop: nothing below can draw without one.
	const packages = useClassicyAppearancePackages();
	if (packages.length === 0)
		return <ClassicyNoAppearancePackage className={className} style={style} />;
	// Another tab holds the desktop; or its answer is a moment away, while
	// nothing mounts (a desktop that would only unmount again plays its boot).
	if (sessionStatus === "elsewhere")
		return <ClassicySessionElsewhere className={className} style={style} />;
	if (sessionStatus === "pending")
		return <div className={className} style={style} />;
	return (
		<ClassicyCrashScreen>
			<ClassicyContextualMenuProvider>
				<ClassicyDesktopInner
					startupScreen={startupScreen}
					startupDuration={startupDuration}
					preBootScreen={preBootScreen}
					startupLogo={startupLogo}
					startupWordmark={startupWordmark}
					bootScreen={bootScreen}
					controlStrip={controlStrip}
					userName={userName}
					onLogOff={onLogOff}
					className={className}
					style={style}
				>
					{children}
				</ClassicyDesktopInner>
			</ClassicyContextualMenuProvider>
		</ClassicyCrashScreen>
	);
};
