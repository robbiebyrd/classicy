import { useMemo, useRef, useState } from "react";
import {
	useClassicyAppIdentity,
	useClassicyAppIdentityOverrides,
} from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import { useClassicyPackageLaysWidth } from "@/SystemFolder/ControlPanels/AppearanceManager/useClassicyPackageLaysWidth.internal";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	CONTROL_STRIP_MANAGER_APP_ID,
	CONTROL_STRIP_MANAGER_APP_NAME,
} from "@/SystemFolder/ControlPanels/ControlStripManager/ClassicyControlStripManagerManifest";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import {
	useClassicyAboutMenu,
	useClassicyWindowClose,
} from "@/SystemFolder/SystemResources/App/ClassicyAppMenuHooks";
import {
	closeWindowMenuItemHelper,
	quitAppHelper,
	quitMenuItemHelper,
} from "@/SystemFolder/SystemResources/App/ClassicyAppUtils";
import { useClassicyMountedApps } from "@/SystemFolder/SystemResources/App/ClassicyMountedApps";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { ClassicyCheckbox } from "@/SystemFolder/SystemResources/Checkbox/ClassicyCheckbox";
import { ClassicyControlGroup } from "@/SystemFolder/SystemResources/ControlGroup/ClassicyControlGroup";
import {
	arrangeClassicyControlStripModules,
	type ClassicyControlStripModuleDefinition,
	classicyControlStripModuleLabel,
	useClassicyControlStripDisabledModules,
	useClassicyControlStripRegistrations,
} from "@/SystemFolder/SystemResources/ControlStrip/ClassicyControlStripRegistry";
import { useClassicyBundledAccessKeys } from "@/SystemFolder/SystemResources/Keyboard/ClassicyAccessKeys.internal";
import { ClassicyListBox } from "@/SystemFolder/SystemResources/ListBox/ClassicyListBox";
import { useClassicyMenuItemShortcuts } from "@/SystemFolder/SystemResources/Menu/useClassicyMenuItemShortcut";
import {
	ClassicyTaskbarProperties,
	classicyTaskbarPropertiesFocus,
} from "@/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarProperties.internal";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const APP_ID = CONTROL_STRIP_MANAGER_APP_ID;
const APP_NAME = CONTROL_STRIP_MANAGER_APP_NAME;
const WINDOW_ID = "ControlStripManager_1";
/** Its window under the Windows shell: Taskbar Properties (plan 0020-w98 E4). */
const TASKBAR_WINDOW_ID = "ControlStripManager_taskbar";

/** Taskbar Properties' title, Windows 98's. */
export const CLASSICY_TASKBAR_PROPERTIES_TITLE = "Taskbar Properties";
/**
 * The face the window's contents draw on (`.classicyWindowContents`'
 * background), so the group titles mask their frames on the face they sit on.
 */
const CONTENTS_FACE =
	"var(--classicy-window-contents-bg, var(--color-window-document))";

/**
 * The Control Strip control panel: show or hide the strip, and choose which
 * of the installed modules it shows and in what order. Modules the host
 * disabled (`controlStrip={{ disabledModules }}`) are not offered.
 *
 * Everything it edits lives in `System.Manager.Desktop.controlStrip` and
 * persists with the desktop.
 *
 * Under a layout that declares `taskbar` (the Windows shell, plan 0020-w98
 * E4) there is no Control Strip: the panel is Taskbar Properties
 * (`ClassicyTaskbarProperties`, its window "Taskbar Properties"), which the
 * taskbar's menu's Properties opens, and the Windows 98 package names the
 * panel "Taskbar & Start Menu" (its `apps` override), as Start ▸ Settings
 * lists it. Its options persist in `System.Manager.Desktop.taskbar`.
 */
export function ClassicyControlStripManager() {
	const dispatch = useAppManagerDispatch();
	const taskbarRootRef = useRef<HTMLDivElement | null>(null);
	const taskbarFocusRef = useMemo(
		() => classicyTaskbarPropertiesFocus(taskbarRootRef),
		[],
	);
	const appIcon =
		useClassicyAsset("icons", "controlPanels.controlStripManager.app") ?? "";

	// Display only: the app's id, record, stored menus and Quit keep APP_NAME
	// and appIcon; the menu bars title the About item at render (K-R8).
	const identity = useClassicyAppIdentity(APP_ID, {
		name: APP_NAME,
		icon: appIcon,
	});

	// Mac OS 8 HIG control-panel menu bar (audit ch. 6 §35): Apple / File. No
	// Edit menu: the panel has no edit-text fields.
	const { aboutMenuItem, aboutWindow } = useClassicyAboutMenu(
		APP_ID,
		APP_NAME,
		appIcon,
	);
	// The menus' access keys under a package that has them (WIG Appendix B
	// Table B.5: File F, About A, Close C, Help H; Quit unmarked).
	const ak = useClassicyBundledAccessKeys();
	// The user's own Close and Quit keys under a package that lets them be
	// edited (`keyboard.editableShortcuts`; WIG Ch.4 "Shortcut Keys", p.27).
	const shortcut = useClassicyMenuItemShortcuts();
	const windowClose = useClassicyWindowClose(APP_ID);

	const stored = useAppManager((s) => s.System.Manager.Desktop.controlStrip);
	const registrations = useClassicyControlStripRegistrations();
	const mountedApps = useClassicyMountedApps();
	const disabledModules = useClassicyControlStripDisabledModules();
	// K-D7: a module an app owns is listed under the app's display name.
	const appIdentityOverrides = useClassicyAppIdentityOverrides();
	const moduleLabel = (module: ClassicyControlStripModuleDefinition) =>
		classicyControlStripModuleLabel(module, appIdentityOverrides);

	const visible = stored?.visible ?? true;
	const hiddenModules = stored?.hiddenModules ?? [];
	const modules = arrangeClassicyControlStripModules(registrations, {
		disabledModules,
		moduleOrder: stored?.moduleOrder,
		mountedApps,
	}).map((r) => r.definition);
	const ids = modules.map((m) => m.id);

	const [selectedId, setSelectedId] = useState<string | undefined>();
	const taskbar = useClassicyAppearanceLayout().taskbar !== undefined;
	const packageLaysWidth = useClassicyPackageLaysWidth(
		"controlPanel",
		"controlStripWidth",
	);
	const selected = modules.find((m) => m.id === selectedId) ?? modules[0];
	const index = selected ? ids.indexOf(selected.id) : -1;
	const selectedHidden = selected ? hiddenModules.includes(selected.id) : false;

	// Moving writes the whole arrangement, so the order is explicit for every
	// module installed now; one installed later joins at the end.
	const move = (delta: -1 | 1) => {
		if (!selected) return;
		const next = [...ids];
		const target = index + delta;
		if (target < 0 || target >= next.length) return;
		[next[index], next[target]] = [next[target], next[index]];
		dispatch({
			type: "ClassicyDesktopControlStripSetModuleOrder",
			moduleOrder: next,
		});
	};

	return (
		<ClassicyApp
			id={APP_ID}
			name={APP_NAME}
			icon={appIcon}
			defaultWindow={taskbar ? TASKBAR_WINDOW_ID : WINDOW_ID}
			showDesktopIcon={false}
			showInApplicationsFolder={false}
			addSystemMenu={true}
		>
			{taskbar ? (
				<ClassicyWindow
					id={TASKBAR_WINDOW_ID}
					title={CLASSICY_TASKBAR_PROPERTIES_TITLE}
					appId={APP_ID}
					icon={identity.icon}
					closable={true}
					resizable={false}
					zoomable={false}
					scrollable={false}
					collapsable={false}
					initialSize={[360, 0]}
					initialPosition={["center", "center"]}
					modal={false}
					backgroundColor="var(--color-system-03)"
					initialFocusRef={taskbarFocusRef}
					contextHelp={true}
				>
					<ClassicyTaskbarProperties
						rootRef={taskbarRootRef}
						onClose={() =>
							windowClose(
								TASKBAR_WINDOW_ID,
								quitAppHelper(APP_ID, APP_NAME, appIcon),
							)
						}
					/>
				</ClassicyWindow>
			) : (
				<ClassicyWindow
					id={WINDOW_ID}
					title={identity.name}
					appId={APP_ID}
					closable={true}
					resizable={false}
					zoomable={false}
					scrollable={false}
					collapsable={false}
					// 360 wide, unless the package lays the contents out at a
					// width of its own (Platinum's `controlPanel.controlStripWidth`,
					// Mac OS 8.5's panel, 307 wide): then as wide as its contents.
					initialSize={[packageLaysWidth ? 0 : 360, 0]}
					minimumSize={[packageLaysWidth ? 0 : 360, 0]}
					initialPosition={[340, 100]}
					modal={false}
					// Its contents on the window's document face (white under
					// Platinum and System 7), as Mac OS 8.5's Control Strip 2.0
					// draws them (the 8.5 audit's F13: #FFFFFF, where 8.1's control
					// panel was #EEEEEE). The group titles mask their frames on that
					// same face (CONTENTS_FACE), not the package's gray window face.
					appMenu={[
						{
							id: `${APP_ID}_file`,
							title: "File",
							accessKey: ak("f"),
							menuChildren: [
								{ ...aboutMenuItem, title: `About ${APP_NAME}` },
								{
									...closeWindowMenuItemHelper(`${APP_ID}_close_window`, () =>
										windowClose(
											WINDOW_ID,
											quitAppHelper(APP_ID, APP_NAME, appIcon),
										),
									),
									accessKey: ak("c"),
									keyboardShortcut: shortcut(`${APP_ID}_close_window`, "⌥W"),
								},
								{ id: "spacer" },
								{
									...quitMenuItemHelper(APP_ID, APP_NAME, appIcon),
									accessKey: ak(""),
									keyboardShortcut: shortcut(`${APP_ID}_quit`, "⌥Q"),
								},
							],
						},
					]}
				>
					<div
						className="classicyControlStripManager"
						style={{ padding: "var(--window-padding-size)" }}
					>
						<ClassicyControlGroup
							label="Control Strip"
							backgroundColor={CONTENTS_FACE}
						>
							<ClassicyCheckbox
								id="ControlStripManager_visible"
								label="Show Control Strip"
								checked={visible}
								onClickFunc={(checked) =>
									dispatch({
										type: "ClassicyDesktopControlStripSetVisible",
										visible: checked,
									})
								}
							/>
						</ClassicyControlGroup>
						<ClassicyControlGroup
							label="Modules"
							backgroundColor={CONTENTS_FACE}
						>
							{modules.length === 0 ? (
								<span>No Control Strip modules are installed.</span>
							) : (
								<>
									<ClassicyListBox
										id="ControlStripManager_modules"
										label="Installed modules"
										visibleRows={6}
										options={modules.map((m) => ({
											value: m.id,
											label: hiddenModules.includes(m.id)
												? `${moduleLabel(m)} (Hidden)`
												: moduleLabel(m),
											icon: typeof m.icon === "string" ? m.icon : m.fileIcon,
										}))}
										selected={selected ? [selected.id] : []}
										onChangeFunc={(values) => setSelectedId(values[0])}
									/>
									{selected && (
										<ClassicyCheckbox
											// Keyed per module so the checkbox re-reads its state
											// when the selection changes.
											key={selected.id}
											id="ControlStripManager_moduleShown"
											label={`Show “${moduleLabel(selected)}” in the Control Strip`}
											checked={!selectedHidden}
											onClickFunc={(checked) =>
												dispatch({
													type: "ClassicyDesktopControlStripSetModuleHidden",
													moduleId: selected.id,
													hidden: !checked,
												})
											}
										/>
									)}
									<ClassicyButton
										disabled={index <= 0}
										onClickFunc={() => move(-1)}
									>
										Move Left
									</ClassicyButton>
									<ClassicyButton
										disabled={index < 0 || index >= ids.length - 1}
										onClickFunc={() => move(1)}
									>
										Move Right
									</ClassicyButton>
									<ClassicyButton
										disabled={(stored?.moduleOrder ?? []).length === 0}
										onClickFunc={() =>
											dispatch({
												type: "ClassicyDesktopControlStripSetModuleOrder",
												moduleOrder: [],
											})
										}
									>
										Use Standard Order
									</ClassicyButton>
								</>
							)}
						</ClassicyControlGroup>
					</div>
				</ClassicyWindow>
			)}
			{aboutWindow}
		</ClassicyApp>
	);
}
