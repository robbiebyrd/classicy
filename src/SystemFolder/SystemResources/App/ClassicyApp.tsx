import {
	type FC as FunctionalComponent,
	type ReactNode,
	useCallback,
	useEffect,
	useMemo,
	useRef,
} from "react";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import { pickWindowToRestore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppHelpers";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	getAppWindow,
	listAppWindows,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { useFrontAppId } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontApp";
import { ClassicyAppIdContext } from "@/SystemFolder/SystemResources/App/ClassicyAppIdContext";
import {
	CLASSICY_APP_QUIT_SHORTCUT,
	type ClassicyAppQuitMenu,
	ClassicyAppQuitMenuContext,
	type ClassicyAppQuitMenuItemOptions,
	withClassicyAppQuitMenuItem,
} from "@/SystemFolder/SystemResources/App/ClassicyAppQuitMenu";
import { quitMenuItemHelper } from "@/SystemFolder/SystemResources/App/ClassicyAppUtils";
import { markClassicyAppMounted } from "@/SystemFolder/SystemResources/App/ClassicyMountedApps";
import { addClassicyQuickLaunchApp } from "@/SystemFolder/SystemResources/App/ClassicyQuickLaunchApps.internal";
import type { ClassicyIconBalloonHelp } from "@/SystemFolder/SystemResources/BalloonHelp/useClassicyBalloonHelp";
import { normalizeIconBalloonHelp } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconBalloons";
import type { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { useClassicyBundledAccessKeys } from "@/SystemFolder/SystemResources/Keyboard/ClassicyAccessKeys.internal";
import { canonicalChord } from "@/SystemFolder/SystemResources/Menu/ClassicyKeyboardShortcut";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { useClassicyMenuItemShortcuts } from "@/SystemFolder/SystemResources/Menu/useClassicyMenuItemShortcut";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

/** A keyboard chord an `extension` app registers app-wide (`globalShortcuts`). */
export type ClassicyGlobalShortcut = {
	/** The chord, in any `parseKeyboardShortcut` spelling (e.g. `"⌃⌘S"`). */
	shortcut: string;
	/**
	 * What the chord does, in a few words ("Toggle Screen Saver"). Optional:
	 * the Keyboard Shortcuts topic lists the chord under the extension's own
	 * name without it.
	 */
	title?: string;
	/** Action type dispatched when the chord fires. */
	event: string;
	/** Extra fields spread into the dispatched action. */
	eventData?: Record<string, unknown>;
};

export interface ClassicyAppProps {
	/** Unique app id; the `.app` suffix is convention (`"TV.app"`). Keys
	 *  `System.Manager.Applications.apps[id]`. */
	id: string;
	/** Internal name and default display name. Keys
	 *  `ClassicyApp${name}OpenFile`/`CloseFile`; an Appearance Package may show
	 *  another name (`apps`), never changing this one. */
	name: string;
	/** App icon (URL or data URI), used for the desktop icon and menus. */
	icon: string;
	/** Id of the window to focus when the app is focused and none of its
	 *  windows is, provided that window is open. */
	defaultWindow?: string;
	/** When the app is focused with none of its windows focused, raise the
	 *  most recent one (else `defaultWindow`). Defaults to true. Finder turns it
	 *  off: with no Finder window focused, its desktop is the active surface,
	 *  and clicking a desktop icon must not bring a window forward. */
	restoreWindowFocus?: boolean;
	/** Draw an icon for this app on the desktop. Defaults to true. Ignored for
	 *  `extension` apps, which are background-only. */
	showDesktopIcon?: boolean;
	/** List this app in the derived Applications folder. Defaults to true, and
	 *  is independent of `showDesktopIcon` — an app can appear on the desktop
	 *  but not in Applications, or the reverse. Ignored for `extension` apps. */
	showInApplicationsFolder?: boolean;
	/** Put a button for this app on the Windows shell's Quick Launch toolbar,
	 *  beside the taskbar's Start button, while the app is mounted. Defaults
	 *  to false. Read only by the taskbar, which only an Appearance Package
	 *  whose layout declares `taskbar` (Windows 98) mounts, so it changes
	 *  nothing under any other package, and nothing is stored. Ignored for
	 *  `extension` apps. */
	showInQuickLaunch?: boolean;
	/** Balloon help for this app's desktop icon: a string or
	 *  `{ title?, content, position?, delay? }`. A bare string (or an object
	 *  without a title) is titled with the app's name. When omitted, the app's
	 *  registered manifest description (`registerApp`) is used, so a registered
	 *  app's icon carries purpose copy with no extra wiring. */
	desktopIconBalloonHelp?: string | ClassicyIconBalloonHelp;
	/** Add the app to the Apple (system) menu. Ignored for `extension` apps. */
	addSystemMenu?: boolean;
	/** Background-only app (e.g. Apple Guide, Screen Saver): no desktop icon,
	 *  no Applications listing, no Apple-menu entry, never treated as the
	 *  focused app by the menu bar; it parades at startup and may register
	 *  `globalShortcuts`. */
	extension?: boolean;
	/** Global keyboard shortcuts, honored only for `extension` apps. Each is
	 *  registered into the shortcut registry on mount (first-registrant wins)
	 *  and unregistered on unmount; firing dispatches `event` (+ `eventData`). */
	globalShortcuts?: ClassicyGlobalShortcut[];
	/** Show an icon in the startup parade without being an extension.
	 *  `true` uses the app's own icon; a string (any icon URL, including
	 *  ClassicyIcons.* values) shows that icon instead. An `extension`
	 *  already parades: `true` and a string are ignored there, and `false`
	 *  keeps it out of the parade (Mac OS 8.5's Application Switcher shows
	 *  no icon there). */
	bootIcon?: boolean | string;
	/** File types Finder may open with this app. Opening one dispatches
	 *  `` `ClassicyApp${name}OpenFile` ``; unless the app handles that action
	 *  itself, the path is queued in `apps[id].data.openFiles`. */
	handlesFileTypes?: ClassicyFileSystemEntryFileType[];
	/** Render your own windows for queued `openFiles`. When `false`, the app
	 *  renders one plain window per queued path whose close dispatches
	 *  `` `ClassicyApp${name}CloseFile` ``. Defaults to `false`.
	 *
	 *  When `true`, give the window you draw for a queued path the id
	 *  `` `${id}_file_${path}` `` (`classicyDocumentWindowId`), as SimpleText
	 *  and PDF Viewer do: a document open then reopens and fronts that window
	 *  only, and launching the app for a document after a quit shows that
	 *  window only. And dispatch `` `ClassicyApp${name}CloseFile` `` (with
	 *  the path) when that window closes, so the path leaves the queue and a
	 *  later open queues it again. A window under an id of your own whose
	 *  path stays queued after it closes is reopened by the next open of its
	 *  document with every other window the app closed, as a plain open. */
	handlesOwnFiles?: boolean;
	/** App-level right-click menu: the fallback for any of this app's windows
	 *  without its own `contextMenu` (a `ClassicyContextualMenuTarget` inside a
	 *  window wins over both). Sent with `ClassicyAppLoad`, which does not
	 *  re-run when only this array changes. */
	contextMenu?: ClassicyMenuItem[];
	/** The menus shown while this app is the front application with **no open
	 *  window**, as on the Mac, where an application with every window closed
	 *  keeps its menu bar (File ▸ New, Open, Quit). Not `ClassicyWindow`'s
	 *  `appMenu`: an open document window of the app (About included) keeps
	 *  this out and its own `appMenu` is the bar's; a dialog, an alert or a
	 *  palette does not (it publishes no menus), so this is the bar's under
	 *  them, dimmed under a modal. Under
	 *  `menuBar.placement: "window"` there is no window to draw it in, so only
	 *  its chords act. Memoize it: a new array each render is re-sent. */
	windowlessMenu?: ClassicyMenuItem[];
	/** Called when the app, already running with **no open window**, is
	 *  opened again: a plain `ClassicyAppOpen` (its desktop icon, the Apple
	 *  menu, Recent Applications), as Finder 8 sends a running application
	 *  the reopen application Apple event (Apple Technote TN1102, "Mac OS 8",
	 *  https://developer.apple.com/library/archive/technotes/tn/tn1102.html).
	 *  Show a window, as on launch: SimpleText opens an untitled one. Never
	 *  called for a document open, during the app's launch, or while any
	 *  window of the app (a palette or dialog included) is open. Without it,
	 *  the app just comes to the front. */
	onReopen?: () => void;
	/** The Quit item the app's menus get: the last command of the File menu,
	 *  after a divider (a File menu holding only Quit leads the menus when
	 *  they have none), added to every non-modal window's `appMenu` and to
	 *  `windowlessMenu` unless they already hold a Quit item (an id ending
	 *  `_quit`, or titled "Quit"); an empty or omitted one stays as it is. Its id is `${id}_quit`; it quits through
	 *  `requestClassicyAppQuit`, so a quit guard
	 *  (`registerClassicyAppQuitGuard`) runs first. Its chord is the
	 *  package's: ⌥Q (Classicy's ⌘Q), none under `layout.menu.quitShortcut`
	 *  `"none"` (Windows 98, where the window's bar titles it Exit, access
	 *  key X). `{ keyboardShortcut }` names the app's own chord (`false`:
	 *  none), which applies in every package except one that drops the Quit
	 *  chord (`quitShortcut: "none"`), where even an app's own chord is
	 *  dropped so bundled apps match the host (#371). `false` adds none.
	 *  Defaults to `true`; `extension` apps never get one. */
	quitMenuItem?: boolean | ClassicyAppQuitMenuItemOptions;
	/** The app's windows (`ClassicyWindow`) and other UI. Rendered only while
	 *  the app is open. */
	children?: ReactNode;
}

/**
 * The container for one Classicy application — the desktop metaphor's
 * equivalent of a running program, with no HTML counterpart. On mount it loads
 * the app into the window manager (`ClassicyAppLoad`), registers its desktop
 * icon (an `app_shortcut`, drawn with the alias badge) and Applications-folder
 * entry, and optionally an Apple-menu item and a startup-parade icon. Its
 * children render only while the app is open, which a double-click on its icon
 * or a `ClassicyAppOpen` dispatch does.
 *
 * Every `ClassicyWindow` must render inside its app, with `appId` set to the
 * app's `id`. Clicking anywhere in the app activates it (`ClassicyAppActivate`).
 * Register a manifest with `registerApp` for custom state and actions; its
 * description also becomes the desktop icon's balloon help.
 *
 * ```tsx
 * <ClassicyApp id="TV.app" name="TV" icon={icon} defaultWindow="main"
 *   showDesktopIcon={false} desktopIconBalloonHelp="Double-click to watch TV.">
 *   <ClassicyWindow id="main" appId="TV.app" title="TV">…</ClassicyWindow>
 * </ClassicyApp>
 * ```
 */
export const ClassicyApp: FunctionalComponent<ClassicyAppProps> = ({
	id,
	icon,
	// The app's internal name: action types (`ClassicyApp${name}CloseFile`),
	// Finder's OpenFile routing and every store record use it; a package's
	// display name never replaces it.
	name,
	addSystemMenu,
	showDesktopIcon,
	showInApplicationsFolder,
	showInQuickLaunch = false,
	desktopIconBalloonHelp,
	extension,
	globalShortcuts,
	bootIcon,
	defaultWindow,
	restoreWindowFocus = true,
	handlesFileTypes,
	handlesOwnFiles = false,
	contextMenu,
	windowlessMenu,
	onReopen,
	quitMenuItem = true,
	children,
}) => {
	const appContext = useAppManager(
		(state) => state.System.Manager.Applications.apps[id],
	);

	const desktopEventDispatch = useAppManagerDispatch();

	const isAppOpen = () => {
		return appContext?.open;
	};

	const onFocus = () => {
		desktopEventDispatch({
			type: "ClassicyAppActivate",
			app: { id: id },
		});
	};

	// Both surfaces default to on; `extension` overrides both below.
	const drawDesktopIcon = showDesktopIcon ?? true;
	const listInApplications = showInApplicationsFolder ?? true;
	// Only an explicit prop is stored on the icon record, untitled unless the
	// app gave a title. The icon resolves the rest at render: the title from
	// the name it displays, and, with no prop, the registered manifest
	// description (or a package's `description` override). Stored copy would
	// stay frozen in a persisted record and could never follow a package.
	// Serialized so the effect's dependency list is stable across renders that
	// pass an inline object literal.
	const balloonHelpKey = JSON.stringify(
		normalizeIconBalloonHelp(desktopIconBalloonHelp, undefined) ?? null,
	);
	// Explorer's commands (`layout.finder.commands` "windows"; WIG Ch.5
	// "Default Operations and Shortcut Techniques", p.45): the app's desktop
	// icon's menu leads with Open, its default, the command a double-click
	// runs (shell32.dll's "&Open"). Mac OS 8's Finder sets no default item in
	// a contextual menu (HIGOS8 "Contextual Menus", pp.94-95), and its app
	// icons store none (null clears one a Windows session stored).
	const layout = useClassicyAppearanceLayout();
	const windowsCommands = layout.finder?.commands === "windows";
	const bundledAccessKey = useClassicyBundledAccessKeys();
	const openAccessKey = bundledAccessKey("o");
	// Properties' (shell32.dll's "P&roperties"), the menu's last command.
	const propertiesAccessKey = bundledAccessKey("r");

	// The automatic Quit item (`quitMenuItem`): Quit is unmarked (WIG
	// Appendix B Table B.5 names none; the window bar's Exit takes X), File F.
	const shortcut = useClassicyMenuItemShortcuts();
	const quitAccessKey = bundledAccessKey("");
	const fileAccessKey = bundledAccessKey("f");
	const ownQuitChord =
		typeof quitMenuItem === "object"
			? quitMenuItem.keyboardShortcut
			: undefined;
	// A package that drops the Quit chord (`quitShortcut: "none"`, Windows 98,
	// where Exit takes no shortcut) wins over an app's own chord, so bundled
	// apps match the host apps there (#371). An app may still opt out of the
	// chord itself (`keyboardShortcut: false`); otherwise its own chord, then
	// the package default, apply.
	const quitChord =
		layout.menu?.quitShortcut === "none" || ownQuitChord === false
			? undefined
			: (ownQuitChord ?? CLASSICY_APP_QUIT_SHORTCUT);
	const addsQuit = quitMenuItem !== false && extension !== true;
	const quitMenu = useMemo<ClassicyAppQuitMenu | null>(() => {
		if (!addsQuit) return null;
		const quitItem: ClassicyMenuItem = {
			...quitMenuItemHelper(id, name, icon, quitAccessKey),
			...(quitChord !== undefined
				? { keyboardShortcut: shortcut(`${id}_quit`, quitChord) }
				: {}),
		};
		const fileMenu: ClassicyMenuItem = {
			id: `${id}_file`,
			title: "File",
			...(fileAccessKey !== undefined ? { accessKey: fileAccessKey } : {}),
		};
		return {
			appId: id,
			finish: (menus) => withClassicyAppQuitMenuItem(menus, quitItem, fileMenu),
		};
	}, [
		addsQuit,
		id,
		name,
		icon,
		quitAccessKey,
		fileAccessKey,
		quitChord,
		shortcut,
	]);
	const shownWindowlessMenu = useMemo(
		() =>
			windowlessMenu && windowlessMenu.length > 0 && quitMenu
				? quitMenu.finish(windowlessMenu)
				: windowlessMenu,
		[windowlessMenu, quitMenu],
	);

	// biome-ignore lint/correctness/useExhaustiveDependencies: contextMenu is intentionally omitted to prevent re-firing with inline menu literals
	useEffect(() => {
		desktopEventDispatch({
			type: "ClassicyAppLoad",
			app: { id, name, icon },
			contextMenu,
			extension,
			...(extension && bootIcon === false ? { bootParade: false } : {}),
		});

		// Extensions are background-only: no Apple-menu entry and no desktop
		// icon (which also keeps them out of the derived Applications folder).
		if (addSystemMenu && !extension) {
			desktopEventDispatch({
				type: "ClassicyDesktopAppMenuAdd",
				app: {
					id: id,
					name: name,
					icon: icon,
				},
			});
		} else {
			desktopEventDispatch({
				type: "ClassicyDesktopAppMenuRemove",
				app: {
					id: id,
					name: name,
					icon: icon,
				},
			});
		}

		if (!extension) {
			const balloonHelp: ClassicyIconBalloonHelp | null =
				JSON.parse(balloonHelpKey);
			if (drawDesktopIcon || listInApplications) {
				desktopEventDispatch({
					type: "ClassicyDesktopIconAdd",
					app: {
						id: id,
						name: name,
						icon: icon,
					},
					...(windowsCommands
						? {
								contextMenu: [
									{
										id: `${id}_desktop_icon_open`,
										title: "Open",
										...(openAccessKey !== undefined
											? { accessKey: openAccessKey }
											: {}),
										isDefault: true,
										event: "ClassicyDesktopIconOpen",
										eventData: {
											iconId: `${id}.shortcut`,
											app: { id, name, icon },
										},
									},
									// Explorer's Properties, last (WIG Ch.5
									// "Properties", p.51): the application's sheet.
									{ id: "spacer" },
									{
										id: `${id}_desktop_icon_properties`,
										title: "Properties",
										...(propertiesAccessKey !== undefined
											? { accessKey: propertiesAccessKey }
											: {}),
										event: "ClassicyAppFinderPropertiesOpen",
										eventData: { appId: id },
									},
								],
							}
						: // A Windows session's stored Open (this menu, never one a
							// host stored), cleared, and only then, so the Mac
							// packages' re-add is as it was.
							useAppManager
									.getState?.()
									?.System?.Manager?.Desktop?.icons?.some(
										(i) =>
											i.appId === id &&
											i.contextMenu?.[0]?.id === `${id}_desktop_icon_open`,
									)
							? { contextMenu: null }
							: {}),
					kind: "app_shortcut",
					// A hidden icon still populates the derived Applications folder,
					// which is built from app-shortcut icon records.
					...(drawDesktopIcon ? {} : { hidden: true }),
					...(listInApplications ? {} : { inApplications: false }),
					...(balloonHelp ? { balloonHelp } : {}),
				});
			} else {
				// Icons persist to localStorage, so opting out of both surfaces has
				// to clear any record left by an earlier registration.
				desktopEventDispatch({
					type: "ClassicyDesktopIconRemove",
					app: {
						id: id,
						name: name,
					},
				});
			}
		}

		if (bootIcon && !extension) {
			desktopEventDispatch({
				type: "ClassicyBootParadeIconAdd",
				id,
				icon: typeof bootIcon === "string" ? bootIcon : icon,
				name,
				followsAppIcon: bootIcon === true,
			});
		}
	}, [
		addSystemMenu,
		drawDesktopIcon,
		listInApplications,
		balloonHelpKey,
		extension,
		bootIcon,
		desktopEventDispatch,
		id,
		name,
		icon,
		windowsCommands,
		openAccessKey,
		propertiesAccessKey,
	]);

	// Runtime presence, separate from the persisted app record: Control Strip
	// modules registered with this app's id show only while it is mounted.
	useEffect(() => markClassicyAppMounted(id), [id]);
	// A launch ends once the windows that mount with it have registered:
	// their effects run before this one, in the commit that opened the app.
	const launching = appContext?.open === true && appContext.launching === true;
	useEffect(() => {
		if (!launching) return;
		desktopEventDispatch({ type: "ClassicyAppLaunchSettled", app: { id } });
	}, [launching, desktopEventDispatch, id]);

	// Opened again with no window open (`apps[id].reopened`, counted by
	// `openApp`): the app's onReopen shows a window. Only a change seen
	// while mounted counts, so a remount never answers an old request. Every
	// value is recorded, `undefined` included: a quit clears the count, so
	// the next run counts from 1 again, and its first reopen must not be
	// taken for one answered in an earlier run.
	const reopened = appContext?.reopened;
	const onReopenRef = useRef(onReopen);
	onReopenRef.current = onReopen;
	const seenReopenRef = useRef(reopened);
	useEffect(() => {
		const seen = seenReopenRef.current;
		seenReopenRef.current = reopened;
		if (reopened === undefined || reopened === seen) return;
		onReopenRef.current?.();
	}, [reopened]);

	// The Windows shell's Quick Launch toolbar (runtime presence too, never
	// stored): a button for the app while it is mounted and marked.
	useEffect(
		() =>
			showInQuickLaunch && !extension
				? addClassicyQuickLaunchApp({ id, name, icon })
				: undefined,
		[showInQuickLaunch, extension, id, name, icon],
	);

	const handlesFileTypesKey = handlesFileTypes?.slice().sort().join(",") ?? "";
	useEffect(() => {
		if (handlesFileTypesKey) {
			desktopEventDispatch({
				type: "ClassicyAppRegisterFileTypes",
				app: { id },
				fileTypes: handlesFileTypesKey.split(","),
			});
		}
	}, [desktopEventDispatch, id, handlesFileTypesKey]);

	const globalShortcutsKey = JSON.stringify(
		extension ? (globalShortcuts ?? []) : [],
	);
	useEffect(() => {
		if (!extension) return;
		const list: ClassicyGlobalShortcut[] = JSON.parse(globalShortcutsKey);
		const registered: string[] = [];
		for (const gs of list) {
			const chord = canonicalChord(gs.shortcut);
			if (!chord) continue;
			registered.push(chord);
			desktopEventDispatch({
				type: "ClassicyShortcutRegister",
				scope: "global",
				appId: id,
				chord,
				shortcut: gs.shortcut,
				...(gs.title ? { title: gs.title } : {}),
				event: gs.event,
				eventData: gs.eventData,
			});
		}
		return () => {
			for (const chord of registered) {
				desktopEventDispatch({
					type: "ClassicyShortcutUnregister",
					scope: "global",
					appId: id,
					chord,
				});
			}
		};
	}, [extension, globalShortcutsKey, id, desktopEventDispatch]);

	// When the app holds focus but none of its open windows does, hand focus
	// to the window that had it most recently (falling back to defaultWindow).
	// Reads the live store rather than this render's snapshot: windows that
	// register or take focus in the same commit (a dialog opened by a click)
	// have already updated the store by the time this effect runs, and acting
	// on the stale snapshot would raise the old window over the new one.
	useEffect(() => {
		if (!defaultWindow || !restoreWindowFocus) return;
		const app =
			typeof useAppManager.getState === "function"
				? useAppManager.getState().System.Manager.Applications.apps[id]
				: appContext;
		if (!app?.focused) return;
		if (listAppWindows(app).some((w) => w.focused && !w.closed)) return;
		const defaultWin = getAppWindow(app, defaultWindow);
		const target =
			pickWindowToRestore(app) ??
			(defaultWin && !defaultWin.closed ? defaultWin : undefined);
		if (!target) return;
		desktopEventDispatch({
			type: "ClassicyWindowFocus",
			app: {
				id: id,
			},
			window: {
				id: target.id,
			},
		});
		// appContext is the re-run trigger (any change to this app's record);
		// the body reads the live store.
	}, [appContext, defaultWindow, restoreWindowFocus, desktopEventDispatch, id]);

	// The windowless menu bar: while this app is the front application and has
	// no open document window, no window publishes menus, so publish the
	// app's own. A dialog, an alert or a palette publishes none, so the app's
	// menus are the bar's under them too (dimmed under a modal).
	const frontAppId = useFrontAppId();
	const hasOpenWindow = appContext
		? listAppWindows(appContext).some(
				(w) => !w.closed && w.modal !== true && w.windowType !== "utility",
			)
		: false;
	const appIsOpen = appContext?.open === true;
	useEffect(() => {
		if (
			!shownWindowlessMenu ||
			!appIsOpen ||
			hasOpenWindow ||
			frontAppId !== id
		)
			return;
		desktopEventDispatch({
			type: "ClassicyWindowMenu",
			menuBar: shownWindowlessMenu,
			app: { id },
		});
	}, [
		shownWindowlessMenu,
		appIsOpen,
		hasOpenWindow,
		frontAppId,
		id,
		desktopEventDispatch,
	]);

	const rawOpenFiles = appContext?.data?.openFiles;
	const openFiles: string[] = Array.isArray(rawOpenFiles) ? rawOpenFiles : [];

	const closeFile = useCallback(
		(path: string) => {
			desktopEventDispatch({
				type: `ClassicyApp${name}CloseFile`,
				app: { id },
				path,
			});
		},
		[desktopEventDispatch, id, name],
	);

	return (
		<ClassicyAppIdContext.Provider value={id}>
			<ClassicyAppQuitMenuContext.Provider value={quitMenu}>
				{/* A hidden app (the Application menu's Hide commands, HIG7 p.127)
			    keeps its windows mounted, out of sight. */}
				{/* biome-ignore lint/a11y/useKeyWithClickEvents: application container captures focus for the app; keyboard users interact with child windows directly */}
				<div
					role="application"
					onClick={onFocus}
					hidden={appContext?.hidden === true}
				>
					{isAppOpen() && (
						<>
							{children}
							{!handlesOwnFiles &&
								openFiles.map((filePath: string, idx: number) => (
									<ClassicyWindow
										key={`${id}_file_${filePath}`}
										id={`${id}_file_${filePath}`}
										title={filePath.split(":").pop() || filePath}
										appId={id}
										initialSize={[400, 200]}
										initialPosition={[100 + idx * 30, 100 + idx * 30]}
										onCloseFunc={() => closeFile(filePath)}
									>
										<span>{filePath}</span>
									</ClassicyWindow>
								))}
						</>
					)}
				</div>
			</ClassicyAppQuitMenuContext.Provider>
		</ClassicyAppIdContext.Provider>
	);
};
