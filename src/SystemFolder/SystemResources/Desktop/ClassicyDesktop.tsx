import { Calculator } from "@/SystemFolder/Calculator/Calculator";
import {
	getAllThemes,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { useFrontAppId } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontApp";
import { ClassicyControlPanels } from "@/SystemFolder/ControlPanels/ClassicyControlPanels";
import { AppleGuide } from "@/SystemFolder/Extensions/AppleGuide/AppleGuide";
import { ClassicyApplicationSwitcher } from "@/SystemFolder/Extensions/ApplicationSwitcher/ClassicyApplicationSwitcher";
import { ClassicyScreenSaver } from "@/SystemFolder/Extensions/ScreenSaver/ClassicyScreenSaver";
import { Finder } from "@/SystemFolder/Finder/Finder";
import { classicyFinderFindMenuItem } from "@/SystemFolder/FindFile/ClassicyFinderFindMenuItem.internal";
import { FindFile } from "@/SystemFolder/FindFile/FindFile";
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
import {
	isClassicyControlPress,
	openClassicyControlPressContextMenu,
} from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualPress.internal";
import { ClassicyCrashScreen } from "@/SystemFolder/SystemResources/CrashScreen/ClassicyCrashScreen";
import {
	ClassicyFloatingLayer,
	ClassicyFloatingLayerProvider,
} from "@/SystemFolder/SystemResources/Window/ClassicyFloatingLayer";
import { ClassicyWindowDragFeedbackContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowDragFeedback";
import type { ClassicyWindowDragFeedback } from "@/SystemFolder/SystemResources/Window/ClassicyWindowOutline";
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
import {
	resetClassicyPersistedState,
	resolveClassicyStateChoice,
	useClassicyStateMirrored,
	useClassicyStateSyncGate,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyStateSync.internal";
import { useSoundDispatch } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { getClassicyDefaultParadeIcons } from "@/SystemFolder/SystemResources/Boot/ClassicyDefaultParadeIcons";
import {
	ClassicyControlStrip,
	type ClassicyControlStripProps,
} from "@/SystemFolder/SystemResources/ControlStrip/ClassicyControlStrip";
import { useClassicyCursor } from "@/SystemFolder/SystemResources/Cursor/useClassicyCursor";
import {
	holdClassicyDesktopOrigin,
	useClassicyDesktopSizePublisher,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";
import { useClassicyDesktopCommands } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopCommands.internal";
import { ClassicyDesktopIcon } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIcon";
import { markClassicyDesktopIconKeyboardSelection } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconKeyboardSelection.internal";
import {
	type ArrowDirection,
	classicyDesktopKeyCommand,
	classicyDesktopListboxAttributes,
	iconForArrowKey,
	iconForTabKey,
	typeaheadMatch,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopKeyNav";
import { classicyDesktopSelectPress } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopSelectBox.internal";
import {
	classicyDisabledDefaultAppCleanup,
	classicyDisabledDefaultAppIds,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDisabledDefaultApps";
import { ClassicyEmptyTrashDialog } from "@/SystemFolder/SystemResources/Desktop/ClassicyEmptyTrashDialog.internal";
import { ClassicyNoAppearancePackage } from "@/SystemFolder/SystemResources/Desktop/ClassicyNoAppearancePackage";
import { ClassicyOpenUrlController } from "@/SystemFolder/SystemResources/Desktop/ClassicyOpenUrlController";
import {
	ClassicyShutdownCommandsContext,
	useClassicyShutdownCommands,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyShutdownCommands";
import { ClassicyShutdownController } from "@/SystemFolder/SystemResources/Desktop/ClassicyShutdownController";
import {
	classicySpecialMenuItems,
	SYSTEM_DIALOG_WINDOW_IDS,
} from "@/SystemFolder/SystemResources/Desktop/ClassicySpecialMenu";
import { useClassicyThemeLinkImport } from "@/SystemFolder/SystemResources/Desktop/ClassicyThemeLinkImport.internal";
import { classicyNormalizeUiScale } from "@/SystemFolder/SystemResources/Desktop/ClassicyUiScale";
import { ClassicyDesktopMenuBar } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar";
import { useClassicyClientRender } from "@/SystemFolder/SystemResources/Desktop/useClassicyClientRender.internal";
import { useClassicyDesktopIconRoster } from "@/SystemFolder/SystemResources/Desktop/useClassicyDesktopIconRoster.internal";
import { useClassicyDesktopIconsInView } from "@/SystemFolder/SystemResources/Desktop/useClassicyDesktopIconsInView.internal";
import { useClassicyDesktopMarquee } from "@/SystemFolder/SystemResources/Desktop/useClassicyDesktopMarquee.internal";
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
import { classicyDriveDisplayName } from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";
import {
	CLASSICY_TRASH_PATH,
	emptyClassicyTrash,
} from "@/SystemFolder/SystemResources/File/ClassicyTrash";
import { useClassicyDriveDisplayName } from "@/SystemFolder/SystemResources/File/useClassicyDriveDisplayName";
import { useClassicyTrashEmpty } from "@/SystemFolder/SystemResources/File/useClassicyTrashEmpty.internal";
import { moveClassicyFocusOutOf } from "@/SystemFolder/SystemResources/Keyboard/ClassicyTabbable.internal";
import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { useClassicyMenuItemShortcuts } from "@/SystemFolder/SystemResources/Menu/useClassicyMenuItemShortcut";
import { ClassicyNotificationController } from "@/SystemFolder/SystemResources/Notification/ClassicyNotificationController.internal";
import { useClassicyPatternOriginElements } from "@/SystemFolder/SystemResources/PatternOrigin/ClassicyPatternOrigin.internal";
import {
	classicyScrollArrowsChoice,
	resolveClassicyScrollArrows,
} from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows";
import { ClassicySessionElsewhere } from "@/SystemFolder/SystemResources/Session/ClassicySessionElsewhere";
import {
	getClassicySessionStatus,
	startClassicySessionLock,
	subscribeClassicySession,
} from "@/SystemFolder/SystemResources/Session/ClassicySessionLock";
import { ClassicyShellDialogs } from "@/SystemFolder/SystemResources/Taskbar/ClassicyShellDialogs.internal";
import { ClassicyTaskbar } from "@/SystemFolder/SystemResources/Taskbar/ClassicyTaskbar";
import { withClassicyLaunchZoom } from "@/SystemFolder/SystemResources/Window/ClassicyLaunchZoom";
import { ClassicyWindowModalOwnerContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowModality.internal";
import { classicyWindowRoom } from "@/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal";
import type { ClassicyZoomOrigin } from "@/SystemFolder/SystemResources/Window/ClassicyZoomRects";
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
	 * helpers. Still subject to the `startupScreen` gate. Call
	 * `useClassicyBootScreenActive(visible)` from it, so the desktop holds
	 * what must not open unseen behind it (a theme link's alerts, the
	 * Notification Manager's sounds and alerts) until it ends. Pass its real
	 * visibility: one that stays mounted, hidden, while passing `true` holds
	 * them for the whole session.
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
	 * Open the theme link in the page's address (`#classicy-theme=…`, which
	 * the Appearance Manager's Copy Theme Link makes), and offer Copy Theme
	 * Link. Off by default: the host decides whether its URLs import themes.
	 * A link is validated as a theme file is, the theme is added only when the
	 * user agrees in an alert (and in a second one before a remote desktop
	 * picture is used), and the link is then removed from the address.
	 */
	themeLinks?: boolean;
	/**
	 * How every window's move and resize show themselves while the button is
	 * down, whatever the package declares (`layout.window.dragFeedback`):
	 * `"outline"`, an outline follows the pointer and the window moves or
	 * takes its size at the release, as Mac OS does; `"live"`, the window
	 * follows the pointer. Omitted, the active package's choice (Platinum's
	 * and System 7's: `"outline"`; a package that declares none: `"live"`).
	 */
	windowDragFeedback?: ClassicyWindowDragFeedback;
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
	 * Whether the Finder's Special menu offers **Restart** and **Shut Down**
	 * under the Mac packages (Platinum and System 7). Default `true`. Both
	 * quit every running app through its quit guard, then Restart replays the
	 * startup screen and Shut Down shows a dark "safe to switch off" screen
	 * that a key or click powers back on from — so each reloads the page. An
	 * embedded desktop that must not reload can pass `false` to remove them.
	 * Windows 98 is unaffected: it shuts down and restarts from its Start
	 * menu, not the Special menu.
	 */
	shutdownCommands?: boolean;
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
	themeLinks = false,
	userName,
	onLogOff,
	className,
	style,
}) => {
	const themeLinkAlert = useClassicyThemeLinkImport(themeLinks);
	const macosIcon = useClassicyAsset("icons", "system.macos") ?? "";
	const [showAbout, setShowAbout] = useState(false);

	const { showContextMenu } = useClassicyContextualMenu();
	const desktopRef = useRef<HTMLDivElement>(null);
	// Its size, for the icon grid's reducer, which reads no DOM.
	useClassicyDesktopSizePublisher(desktopRef, classicyWindowRoom);
	// The selection rectangle a drag from the bare desktop draws.
	// The elements a package lays a pattern in from a fixed origin
	// (`layout.patternOrigin.elements`): those outside every window.
	useClassicyPatternOriginElements(desktopRef);
	useClassicyDesktopIconsInView(desktopRef);
	const typePrefixRef = useRef<string>("");
	const typePrefixTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const availableThemes = useAppManager(
		(s) => s.System.Manager.Appearance.availableThemes,
	);
	const appearancePackages = useClassicyAppearancePackages();
	const activeTheme = useAppManager(
		(s) => s.System.Manager.Appearance.activeTheme,
	);
	// The choice of one scroll arrow at each end (Appearance control panel),
	// which is Smart Scrolling off. It adds the split-arrows modifier class,
	// which cascades scrollbar styling to every scrollable surface below the
	// desktop root. Read as the Themes tab's menu reads it, so the two agree
	// for a state in which one of the stored fields is behind the other.
	const splitArrows = useAppManager(
		(s) => classicyScrollArrowsChoice(s.System.Manager.Appearance) === "single",
	);
	// The icons but not where they are: an icon dragged across the desktop
	// writes its place every frame, and the desktop (every application, the
	// menu bar) need not draw again for that. Where they are is read from the
	// store when a key moves among them (`placedDesktopIcons`).
	const allDesktopIcons = useClassicyDesktopIconRoster();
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
	// And a drive the name it shows (`classicyDriveDisplayName`): the startup
	// disk's, which a rename or a package switch changes, keys the list.
	const startupDiskName = useClassicyDriveDisplayName(
		useMemo(
			() => (drivePaths ? classicyStartupDisk(getFileSystem()) : undefined),
			[drivePaths, getFileSystem],
		),
	);
	// biome-ignore lint/correctness/useExhaustiveDependencies: desktopSystemIcon reads only startupDisk, listed; startupDiskName keys the drives' names, read through the accessor
	const typeaheadIcons = useMemo(
		() =>
			desktopIcons.map((i) => {
				if (i.label) return i;
				const fallback = {
					name:
						i.kind === "drive" && i.filePath !== undefined
							? classicyDriveDisplayName(getFileSystem(), i.filePath)
							: i.appName,
					icon: i.icon,
				};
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
				if (systemIcon === undefined)
					return fallback.name === i.appName
						? i
						: { ...i, label: fallback.name };
				const { name } = classicyDesktopIconIdentityFrom(
					desktopIconOverrides,
					systemIcon,
					fallback,
				);
				return name === i.appName ? i : { ...i, label: name };
			}),
		[
			desktopIcons,
			appIdentityOverrides,
			desktopIconOverrides,
			startupDisk,
			startupDiskName,
		],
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
	const focusedAppId = useFrontAppId();
	// The active package's arrangement (resolved from Appearance.packageId,
	// never activeTheme.package), as root attributes and variables beside the
	// theme's; getThemeVars only sees the theme. classicyLayoutThemeVars
	// overrides the theme variables the layout changes (window placement's
	// 0px `--menu-bar-height`), so it is spread after the theme's.
	const layout = useClassicyAppearanceLayout();
	// Whether a scroll bar has a pair of arrows at each end: the choice stored,
	// where the package draws it (`layout.scrollBar.arrows`).
	const doubleArrows = useAppManager(
		(s) =>
			resolveClassicyScrollArrows(s.System.Manager.Appearance, layout) ===
			"double",
	);
	// The Finder Special menu's Restart and Shut Down: the Mac packages (no
	// taskbar — Windows 98 uses its Start menu), unless the host opts out.
	const shutdownCommands = useClassicyShutdownCommands();
	const macShutdown = !layout.taskbar && shutdownCommands;
	const desktopMarquee = useClassicyDesktopMarquee(desktopRef, layout);
	// A Finder alert or dialog over the desktop (Empty Trash, Reset PRAM)
	// publishes no menus: the desktop's stay the bar's, dimmed under it.
	// Under `window.collapse: "minimize"` (the Windows shell) a minimized
	// Finder window (and a palette hidden with it) is off the screen, so it
	// leaves the bar to the desktop; under every other package any open
	// window holds it, a shaded one included.
	const windowsMinimize = layout.window.collapse === "minimize";
	const finderHasOpenWindow = useAppManager((s) => {
		const finder = s.System.Manager.Applications.apps["Finder.app"];
		return listAppWindows(finder).some(
			(w) =>
				w.modal !== true &&
				(windowsMinimize ? isClassicyWindowShown(finder, w) : !w.closed),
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

	// Special ▸ Reset PRAM: forget every saved setting and start over (a
	// desktop state adapter's copy too: ClassicyStateSync.internal.ts). Saving
	// stops first, so neither a pending save nor the reload's own flush
	// (`pagehide`) writes the desktop back; when the saved state cannot be
	// removed, nothing is reset: saving goes on and the page stays. The
	// wristwatch shows while the adapters take the reset (HIG7 p.270).
	const stateMirrored = useClassicyStateMirrored();
	const setCursor = useClassicyCursor();
	const resetPram = useCallback(() => {
		setCursor("watch");
		const resetting = resetClassicyPersistedState(() => {
			resetStartupScreenSession();
			window.location.reload();
		});
		if (!resetting) setCursor();
	}, [setCursor]);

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

	// Whether Special ▸ Empty Trash… is dimmed (it re-renders the desktop
	// only when the Trash fills or empties).
	const trashEmpty = useClassicyTrashEmpty();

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
			// The icons where they are now (`desktopIcons` may hold an old
			// place: useClassicyDesktopIconRoster).
			const placedDesktopIcons = () =>
				useAppManager
					.getState()
					.System.Manager.Desktop.icons.filter((i) => !i.hidden);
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
				icons: placedDesktopIcons(),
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
				// Mac OS 8.1's rules, with nothing selected too
				// (`iconForArrowKey`).
				e.preventDefault();
				const nextId = iconForArrowKey(
					placedDesktopIcons(),
					selectedIcons,
					e.key as ArrowDirection,
				);
				if (nextId) {
					selectIconFromKeyboard(nextId);
					document.getElementById(`${nextId}.shortcut`)?.focus();
				}
			} else if (
				e.key === "Tab" &&
				!e.altKey &&
				!e.ctrlKey &&
				!e.metaKey &&
				desktopIcons.length > 0
			) {
				// Tab and Shift-Tab select by name, as the 8.1 Finder's did
				// (`iconForTabKey`); past the last (first) name the keyboard
				// leaves the icons for the page's next (previous) stop, where
				// 8.1 wrapped (no keyboard trap, WCAG 2.2 SC 2.1.2).
				const nextId = iconForTabKey(typeaheadIcons, selectedIcons, e.shiftKey);
				if (nextId) {
					e.preventDefault();
					selectIconFromKeyboard(nextId);
					document.getElementById(`${nextId}.shortcut`)?.focus();
				} else if (
					moveClassicyFocusOutOf(
						Array.from(
							desktopRef.current?.querySelectorAll<HTMLElement>(
								":scope > .classicyDesktopIcon",
							) ?? [],
						),
						e.shiftKey,
					)
				)
					e.preventDefault();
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

	// A press on the empty desktop, by its button and the layout: button 1
	// (and, absent `layout.mouse`, the middle button) starts the rectangle;
	// any other button shows the desktop's menu at the press, or leaves it
	// to the `contextmenu` event (`contextMenu.openOn` "release"), or starts
	// the rectangle too (`selection.secondaryButton` "select"); under
	// `mouse` "windows" a third button does nothing. Absent every key, as
	// before: buttons 0 and 1 select, any other opens the menu.
	const startSelectBox = (e: MouseEvent<HTMLDivElement>) => {
		if (!("id" in e.target) || e.target.id !== "classicyDesktop") return;
		// The press's rules: the Mac's (a right-press or a Control-press is
		// the contextual-menu click, HIGOS8 p.93, which deselects too; Shift
		// keeps the selection for the rectangle to toggle against), or,
		// each behind its layout key, Windows' (`classicyDesktopSelectPress`:
		// button 2 selecting, Shift adding and Control toggling, the menu at
		// the release).
		const windowsMouse = layout.mouse === "windows";
		const press = classicyDesktopSelectPress(e, layout);
		if (press.action === "ignore") return;
		if (press.action === "menu") {
			if (!windowsMouse && e.button === 2) clearActives(e);
			if (!press.deferMenu) toggleDesktopContextMenu(e);
			return;
		}
		desktopRef.current?.focus();
		// A Control-press is the Mac's contextual-menu click (8.1): no
		// rectangle, the menu.
		const controlPress = !windowsMouse && isClassicyControlPress(e);
		// The rectangle first, so Escape can restore the selection the press
		// clears.
		if (!controlPress) desktopMarquee.start(e);
		// Shift keeps the selection on the Mac too (the rectangle toggles
		// against it, `useClassicyMarqueeSelection`).
		clearActives(e, press.keep !== "none" || (!windowsMouse && e.shiftKey));
		if (controlPress) openClassicyControlPressContextMenu(e.nativeEvent);
	};

	// `keep`: the press keeps the selection (Shift on the Mac; Shift or
	// Control under Windows' modifiers, `keepIconSelection`).
	const clearActives = (
		e: MouseEvent<HTMLDivElement>,
		keep: boolean = e.shiftKey,
	) => {
		if (!keep) clearSelectedIcons();
		desktopEventDispatch({
			type: "ClassicyDesktopFocus",
			e: e,
			menuBar: defaultMenuItems,
			keepSelection: keep,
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
						{ id: "spacer" },
						classicyFinderFindMenuItem("finder", desktopEventDispatch),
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
				menuChildren: classicySpecialMenuItems(desktopEventDispatch, "finder", {
					trashEmpty,
					shutdown: macShutdown,
				}),
			},
		],
		[
			desktopEventDispatch,
			trashSelectedDesktopItems,
			trashEmpty,
			macShutdown,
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
	// The resolved id, not the stored one: an id whose package is not (yet)
	// registered renders as the default package, else the first registered
	// one, so the CSS scope and the JS agree.
	const appearancePackageId = useActiveClassicyAppearancePackage().id;
	// Drawn by the active package: a theme of another package takes that
	// package's knobs (story 0235-xgi).
	// biome-ignore lint/correctness/useExhaustiveDependencies: wallpapers is the registry's change signal for getThemeVars' wallpaper lookup
	const currentTheme = useMemo(
		() => getThemeVars(activeTheme, appearancePackageId),
		[activeTheme, appearancePackageId, wallpapers],
	);
	const assetVars = useClassicyAssetVars();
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
	// The whole-interface scale (#365): the desktop root is drawn at this
	// `zoom`, so the menu bar, windows, controls, icons and text grow together.
	// 1 (life size) adds nothing. Also published as `--classicy-ui-scale` for
	// anything that must undo it or read it. Normalized on read, so a malformed
	// or out-of-range persisted value (0 included) never breaks the zoom.
	const uiScale = useAppManager((s) =>
		classicyNormalizeUiScale(s.System.Manager.Desktop?.uiScale),
	);
	const rootStyle = useMemo(
		() =>
			({
				...currentTheme,
				...layoutVars,
				...assetVars,
				"--classicy-ui-scale": String(uiScale),
				...(uiScale !== 1 ? { zoom: uiScale } : {}),
				...style,
			}) as CSSProperties,
		[currentTheme, layoutVars, assetVars, uiScale, style],
	);

	// The icon's zoom origin: a folder's window zooms out of it (the icon
	// left the source), an application a file starts zooms to the desktop.
	const openDesktopItem = useCallback(
		(path: string, origin?: ClassicyZoomOrigin) => {
			const entry = getFileSystem().resolve(path);
			if (!entry) return;
			if (
				entry._type === ClassicyFileSystemEntryFileType.Directory ||
				entry._type === ClassicyFileSystemEntryFileType.Drive
			) {
				desktopEventDispatch({ type: "ClassicyAppFinderOpenFolder", path });
			} else {
				withClassicyLaunchZoom(origin, () =>
					desktopEventDispatch({
						type: "ClassicyAppFinderOpenFile",
						file: entry,
						path,
					}),
				);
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
				{
					classicyDesktopSplitArrows: splitArrows,
					classicyDesktopDoubleArrows: doubleArrows,
				},
				className,
			)}
			onContextMenu={toggleDesktopContextMenu}
			onMouseDown={startSelectBox}
			onKeyDown={handleKeyDown}
			// The desktop never scrolls (ClassicyDesktop.scss).
			onScroll={holdClassicyDesktopOrigin}
			{...{ [CLASSICY_DROP_DESKTOP_ATTRIBUTE]: "" }}
		>
			{/* The one floating layer (extension windows float in it). */}
			<ClassicyFloatingLayer />
			{desktopMarquee.marquee}
			<ClassicyDesktopMenuBar />
			<Finder />
			{/* Mac OS 8.1's Find File, an Apple menu item; under a package
			    whose layout says find.window "filesOrFolders", Windows 98's
			    Find: All Files, from Start ▸ Find and F3. A Windows shell
			    without it has no Find (the Apple menu item would land in
			    Start ▸ Settings ▸ Control Panel). */}
			{(layout.taskbar === undefined ||
				layout.find?.window === "filesOrFolders") && <FindFile />}
			<AppleGuide />
			<ClassicyScreenSaver />
			<ClassicyApplicationSwitcher />
			{!disableSimpleText && <SimpleText />}
			{!disablePDFViewer && <PDFViewer />}
			{!disableHyperCard && <HyperCard />}
			{!disableMoviePlayer && <MoviePlayer />}
			{!disablePictureViewer && <QuickTimePictureViewer />}
			{!disableWebViewer && <WebViewer />}
			{!disableCalculator && <Calculator />}
			<ClassicyOpenUrlController />
			<ClassicyNotificationController />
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
					<ClassicyEmptyTrashDialog
						onEmpty={emptyTrash}
						onClose={closeSystemDialog}
					/>
				</ClassicyWindowModalOwnerContext.Provider>
			) : null}
			{systemDialog === "resetPram" ? (
				<ClassicyWindowModalOwnerContext.Provider value="system">
					<div className={"classicyDesktopDialogOverlay"}>
						<ClassicyAlert
							id={SYSTEM_DIALOG_WINDOW_IDS.resetPram}
							appId={"Finder.app"}
							// The Finder's own alerts open at its own place (8.1).
							position={"finderAlert"}
							alertType={"caution"}
							label={"Are you sure you want to reset PRAM?"}
							message={
								stateMirrored
									? "This clears all saved settings — windows, icons, appearance — on this computer and on every other computer that shares them, and restarts Classicy. Files on your disks are kept. This action cannot be undone."
									: "This clears all saved settings — windows, icons, appearance — and restarts Classicy. Files on your disks are kept. This action cannot be undone."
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
			{macShutdown ? <ClassicyShutdownController /> : null}
			{systemDialog === "syncChoice" ? (
				// A desktop state adapter answered with the account's saved
				// desktop while this computer holds work it never took (at boot,
				// on a retry, after a late registration): the user chooses
				// (ClassicyStateSync.internal.ts). Either answer loses something,
				// so neither is the default and no button takes the focus
				// (HIG7 p.206); copy per HIGOS8 p.61, HIG7 pp.206, 310-311.
				<ClassicyWindowModalOwnerContext.Provider value="system">
					<div className={"classicyDesktopDialogOverlay"}>
						<ClassicyAlert
							id={SYSTEM_DIALOG_WINDOW_IDS.syncChoice}
							appId={"Finder.app"}
							// The Finder's own alerts open at its own place (8.1).
							position={"finderAlert"}
							alertType={"caution"}
							label={"Use your saved settings on this computer?"}
							message={
								"This computer has changes that were never added to your saved settings. Using the saved settings replaces this computer's, and those changes are lost. Keeping the current settings replaces the saved ones on every computer that shares them."
							}
							defaultButtonId={null}
							buttons={[
								{
									id: "keepCurrent",
									label: "Keep Current",
									role: "normal",
									onClick: () => resolveClassicyStateChoice("keep"),
								},
								{
									id: "useSaved",
									label: "Use Saved",
									role: "normal",
									onClick: () => resolveClassicyStateChoice("adopt"),
								},
							]}
							onClose={closeSystemDialog}
						/>
					</div>
				</ClassicyWindowModalOwnerContext.Provider>
			) : null}
			{errorDialog ? (
				<ClassicyWindowModalOwnerContext.Provider value="system">
					<div className={"classicyDesktopDialogOverlay"}>
						<ClassicyAlert
							id={"error_dialog"}
							appId={"Finder.app"}
							// The Finder's own alerts open at its own place (8.1);
							// an application's or a host's, at the alert position.
							position={errorDialog.finder ? "finderAlert" : "alert"}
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
			{themeLinkAlert}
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
 * A server render draws only an empty `classicyDesktop` shell with the
 * `className` and `style`, and so does the client's hydration of it; the
 * desktop draws right after (`docs/AGENT-REFERENCE.md` §1, "Server
 * rendering").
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
	themeLinks,
	windowDragFeedback,
	userName,
	onLogOff,
	shutdownCommands = true,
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
	// A server render (and the client's hydration of it) draws an empty shell,
	// the desktop right after (useClassicyClientRender.internal.ts).
	const clientRender = useClassicyClientRender();
	// A desktop state adapter's boot reconcile draws the shell too, for at
	// most its timeout; an adopted state remounts the desktop, as a restart
	// (ClassicyStateSync.internal.ts).
	const stateSync = useClassicyStateSyncGate();
	if (!clientRender || !stateSync.ready)
		return (
			<div className={classNames("classicyDesktop", className)} style={style} />
		);
	if (packages.length === 0)
		return <ClassicyNoAppearancePackage className={className} style={style} />;
	// Another tab holds the desktop; or its answer is a moment away, while
	// nothing mounts (a desktop that would only unmount again plays its boot).
	if (sessionStatus === "elsewhere")
		return <ClassicySessionElsewhere className={className} style={style} />;
	if (sessionStatus === "pending")
		return <div className={className} style={style} />;
	return (
		<ClassicyCrashScreen key={stateSync.epoch}>
			<ClassicyContextualMenuProvider>
				<ClassicyFloatingLayerProvider>
					<ClassicyWindowDragFeedbackContext.Provider
						value={windowDragFeedback}
					>
						<ClassicyShutdownCommandsContext.Provider value={shutdownCommands}>
							<ClassicyDesktopInner
								startupScreen={startupScreen}
								startupDuration={startupDuration}
								preBootScreen={preBootScreen}
								startupLogo={startupLogo}
								startupWordmark={startupWordmark}
								bootScreen={bootScreen}
								controlStrip={controlStrip}
								themeLinks={themeLinks}
								userName={userName}
								onLogOff={onLogOff}
								className={className}
								style={style}
							>
								{children}
							</ClassicyDesktopInner>
						</ClassicyShutdownCommandsContext.Provider>
					</ClassicyWindowDragFeedbackContext.Provider>
				</ClassicyFloatingLayerProvider>
			</ClassicyContextualMenuProvider>
		</ClassicyCrashScreen>
	);
};
