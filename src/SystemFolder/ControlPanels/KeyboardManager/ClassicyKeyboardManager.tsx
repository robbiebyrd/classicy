import "./ClassicyKeyboardManager.scss";
import { type FC as FunctionalComponent, useMemo } from "react";
import {
	classicyAppIdentityFrom,
	useClassicyAppIdentity,
	useClassicyAppIdentityOverrides,
} from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	KEYBOARD_MANAGER_APP_ID,
	KEYBOARD_MANAGER_APP_NAME,
} from "@/SystemFolder/ControlPanels/KeyboardManager/ClassicyKeyboardManagerManifest";
import {
	CLASSICY_BUNDLED_MENU_SHORTCUTS,
	CLASSICY_GLOBAL_MENU_SHORTCUTS,
	type ClassicyBundledMenuShortcut,
	type ClassicyGlobalMenuShortcut,
} from "@/SystemFolder/ControlPanels/KeyboardManager/ClassicyKeyboardShortcutCatalog";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import {
	useClassicyAboutMenu,
	useClassicyWindowClose,
} from "@/SystemFolder/SystemResources/App/ClassicyAppMenuHooks";
import {
	closeWindowMenuItemHelper,
	quitAppHelper,
} from "@/SystemFolder/SystemResources/App/ClassicyAppUtils";
import { useClassicyMountedApps } from "@/SystemFolder/SystemResources/App/ClassicyMountedApps";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { ClassicyControlGroup } from "@/SystemFolder/SystemResources/ControlGroup/ClassicyControlGroup";
import { useClassicyBundledAccessKeys } from "@/SystemFolder/SystemResources/Keyboard/ClassicyAccessKeys.internal";
import { ClassicyKeyboardEquivalentField } from "@/SystemFolder/SystemResources/KeyboardEquivalent/ClassicyKeyboardEquivalentField";
import type { ClassicyKeyboardEquivalentInUse } from "@/SystemFolder/SystemResources/KeyboardEquivalent/ClassicyKeyboardEquivalentRules";
import type { ClassicyShortcutOverrides } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuShortcutOverrides";
import {
	CLASSICY_GLOBAL_SHORTCUT_IDS,
	resolveClassicyMenuItemShortcut,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenuShortcutOverrides";
import { useClassicyMenuItemShortcuts } from "@/SystemFolder/SystemResources/Menu/useClassicyMenuItemShortcut";
import { ClassicyTabs } from "@/SystemFolder/SystemResources/Tabs/ClassicyTabs";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const APP_ID = KEYBOARD_MANAGER_APP_ID;
const APP_NAME = KEYBOARD_MANAGER_APP_NAME;
const WINDOW_ID = "KeyboardManager_1";

/**
 * The browser's own edits, which every text field answers to: no bundled
 * command may take one (a menu chord for it would be claimed before the
 * browser's edit), so each is refused naming the command it belongs to.
 */
export const CLASSICY_NATIVE_EDIT_SHORTCUTS: readonly ClassicyKeyboardEquivalentInUse[] =
	Object.freeze([
		{ shortcut: "⌘Z", name: "Undo" },
		{ shortcut: "⌘X", name: "Cut" },
		{ shortcut: "⌘C", name: "Copy" },
		{ shortcut: "⌘V", name: "Paste" },
	]);

/** A row of the Keyboard control panel: a global or an app's own command. */
export type ClassicyKeyboardShortcutEntry =
	| ClassicyBundledMenuShortcut
	| ClassicyGlobalMenuShortcut;

const isAppEntry = (
	entry: ClassicyKeyboardShortcutEntry,
): entry is ClassicyBundledMenuShortcut => "appId" in entry;

/**
 * The shortcuts `entry` may not take, at the chords they carry now: for a
 * global command, the other global commands and every app's own commands
 * (each named with its app); for an app's own command, the app's other
 * commands and the global commands; and always the browser's edits. Under
 * a package that gives Exit no shortcut (`noQuitShortcut`, `quitShortcut:
 * "none"`, Windows 98) Quit carries no chord — it is not even listed — so
 * it is left out of the conflict list; otherwise a chord that happens to
 * equal the (unused) Quit chord would be wrongly refused as "already used"
 * (#371).
 */
export const classicyKeyboardShortcutsInUse = (
	entry: ClassicyKeyboardShortcutEntry,
	overrides: ClassicyShortcutOverrides | undefined,
	noQuitShortcut = false,
): ClassicyKeyboardEquivalentInUse[] => {
	const at = (other: ClassicyKeyboardShortcutEntry) =>
		resolveClassicyMenuItemShortcut(overrides, other.id, other.shortcut);
	const globals = CLASSICY_GLOBAL_MENU_SHORTCUTS.filter(
		(other) =>
			other.id !== entry.id &&
			!(noQuitShortcut && other.id === CLASSICY_GLOBAL_SHORTCUT_IDS.quit),
	).map((other) => ({ shortcut: at(other), name: other.title }));
	const apps = CLASSICY_BUNDLED_MENU_SHORTCUTS.filter((other) =>
		isAppEntry(entry)
			? other.appId === entry.appId && other.id !== entry.id
			: true,
	).map((other) => ({
		shortcut: at(other),
		name: isAppEntry(entry) ? other.title : `${other.appName} ${other.title}`,
	}));
	return [...globals, ...apps, ...CLASSICY_NATIVE_EDIT_SHORTCUTS];
};

/**
 * The Keyboard control panel (WIG Ch.4 "Shortcut Keys" (p.27): "let the
 * user change shortcut assignments where possible"), mounted by
 * `ClassicyControlPanels` while the active package declares
 * `layout.keyboard.editableShortcuts` — Platinum, System 7 and Windows 98 all
 * do (#364), so each lists the panel in its Control Panels. Its Shortcuts page
 * lists first, under Global, the commands every app shares
 * (`CLASSICY_GLOBAL_MENU_SHORTCUTS`: Open, Save, Close Window, Info, Select
 * All, Quit; #402), each set once for every app, then, under each mounted
 * app's display name, the app's own commands that carry a shortcut
 * (`CLASSICY_BUNDLED_MENU_SHORTCUTS`), each edited with
 * `ClassicyKeyboardEquivalentField`: a combination another command in its way
 * or the browser's edits already use is refused naming it, and one
 * with neither the command key nor a function key is refused (WIG Ch.4 p.27;
 * the command key is Control under Windows 98). A change writes
 * `ClassicyDesktopSetShortcutOverride` at once, as a Windows 98 control
 * panel's change applies; Reset (`ClassicyDesktopResetShortcutOverrides`)
 * restores every app's own. Windows 98 had no such page: its programs'
 * shortcuts were fixed, so the panel's layout is Classicy's (recorded in
 * `docs/AGENT-REFERENCE.md` §8).
 */
export const ClassicyKeyboardManager: FunctionalComponent = () => {
	const appIcon = useClassicyAsset("icons", "controlPanels.keyboard.app") ?? "";
	const dispatch = useAppManagerDispatch();
	const identity = useClassicyAppIdentity(APP_ID, {
		name: APP_NAME,
		icon: appIcon,
	});
	const { aboutMenuItem, aboutWindow } = useClassicyAboutMenu(
		APP_ID,
		APP_NAME,
		appIcon,
	);
	const ak = useClassicyBundledAccessKeys();
	const shortcut = useClassicyMenuItemShortcuts();
	const windowClose = useClassicyWindowClose(APP_ID);
	const overrides = useAppManager(
		(s) => s.System?.Manager?.Desktop?.shortcutOverrides,
	) as ClassicyShortcutOverrides | undefined;
	const mountedApps = useClassicyMountedApps();
	const appIdentityOverrides = useClassicyAppIdentityOverrides();
	// A package that gives Exit no shortcut (`quitShortcut: "none"`, Windows 98)
	// has no Quit chord to edit, so the panel drops the Quit rows there (#371).
	const noQuitShortcut =
		useClassicyAppearanceLayout().menu?.quitShortcut === "none";

	// The global commands, then each mounted app's own, in the catalog's order.
	const groups = useMemo(() => {
		const global = {
			appId: "global",
			name: "Global",
			entries: CLASSICY_GLOBAL_MENU_SHORTCUTS.filter(
				(entry) =>
					!(noQuitShortcut && entry.id === CLASSICY_GLOBAL_SHORTCUT_IDS.quit),
			) as readonly ClassicyKeyboardShortcutEntry[],
		};
		const byApp = new Map<string, ClassicyBundledMenuShortcut[]>();
		for (const entry of CLASSICY_BUNDLED_MENU_SHORTCUTS) {
			if (!mountedApps.has(entry.appId)) continue;
			const list = byApp.get(entry.appId) ?? [];
			list.push(entry);
			byApp.set(entry.appId, list);
		}
		return [
			global,
			...[...byApp.entries()].map(([appId, entries]) => ({
				appId,
				name: classicyAppIdentityFrom(appIdentityOverrides, appId, {
					name: entries[0].appName,
					icon: "",
				}).name,
				entries: entries as readonly ClassicyKeyboardShortcutEntry[],
			})),
		];
	}, [mountedApps, appIdentityOverrides, noQuitShortcut]);

	const appMenu = [
		{
			id: `${APP_ID}_file`,
			title: "File",
			accessKey: ak("f"),
			menuChildren: [
				{ ...aboutMenuItem, title: `About ${APP_NAME}` },
				{
					...closeWindowMenuItemHelper(`${APP_ID}_close_window`, () =>
						windowClose(WINDOW_ID, quitAppHelper(APP_ID, APP_NAME, appIcon)),
					),
					accessKey: ak("c"),
					keyboardShortcut: shortcut(`${APP_ID}_close_window`, "⌥W"),
				},
			],
		},
	];

	const shortcutsPage = (
		<div className="classicyKeyboardManagerShortcuts">
			{groups.map((group) => (
				<ClassicyControlGroup key={group.appId} label={group.name}>
					{group.entries.map((entry) => {
						const value = resolveClassicyMenuItemShortcut(
							overrides,
							entry.id,
							entry.shortcut,
						);
						return (
							<ClassicyKeyboardEquivalentField
								key={entry.id}
								id={`KeyboardManager_${entry.id}`}
								appId={APP_ID}
								label={entry.title}
								buttonLabel="Change…"
								value={value}
								inUse={classicyKeyboardShortcutsInUse(
									entry,
									overrides,
									noQuitShortcut,
								)}
								onChange={(chosen) =>
									dispatch({
										type: "ClassicyDesktopSetShortcutOverride",
										itemId: entry.id,
										shortcut: chosen,
										defaultShortcut: entry.shortcut,
									})
								}
							/>
						);
					})}
				</ClassicyControlGroup>
			))}
		</div>
	);

	return (
		<ClassicyApp
			id={APP_ID}
			// Its File menu ends with the automatic Quit, ⌥Q in every package
			// (the Keyboard control panel edits it under Windows 98).
			quitMenuItem={{ keyboardShortcut: "⌥Q" }}
			name={APP_NAME}
			icon={appIcon}
			defaultWindow={WINDOW_ID}
			showDesktopIcon={false}
			showInApplicationsFolder={false}
			addSystemMenu={true}
		>
			<ClassicyWindow
				id={WINDOW_ID}
				title={identity.name}
				appId={APP_ID}
				icon={identity.icon}
				closable={true}
				resizable={false}
				zoomable={false}
				scrollable={true}
				collapsable={false}
				initialSize={[400, 360]}
				initialPosition={[320, 60]}
				modal={false}
				appMenu={appMenu}
			>
				<div className="classicyKeyboardManagerContent">
					<ClassicyTabs
						tabs={[{ title: "Shortcuts", children: shortcutsPage }]}
					/>
					<div className="classicyKeyboardManagerButtons">
						<ClassicyButton
							accessKey={ak("R")}
							disabled={!overrides}
							onClickFunc={() =>
								dispatch({ type: "ClassicyDesktopResetShortcutOverrides" })
							}
						>
							Reset
						</ClassicyButton>
					</div>
				</div>
			</ClassicyWindow>
			{aboutWindow}
		</ClassicyApp>
	);
};
