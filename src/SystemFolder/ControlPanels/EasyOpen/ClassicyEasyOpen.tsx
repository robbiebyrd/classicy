import "./ClassicyEasyOpen.scss";
import { useState } from "react";
import { useClassicyAppIdentity } from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	EASY_OPEN_APP_ID,
	EASY_OPEN_APP_NAME,
} from "@/SystemFolder/ControlPanels/EasyOpen/ClassicyEasyOpenManifest";
import {
	classicyEasyOpenSettings,
	type FinderData,
} from "@/SystemFolder/Finder/FinderContext";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import {
	useClassicyAboutMenu,
	useClassicyEditMenu,
	useClassicyWindowClose,
} from "@/SystemFolder/SystemResources/App/ClassicyAppMenuHooks";
import {
	closeWindowMenuItemHelper,
	quitAppHelper,
	quitMenuItemHelper,
} from "@/SystemFolder/SystemResources/App/ClassicyAppUtils";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { ClassicyCheckbox } from "@/SystemFolder/SystemResources/Checkbox/ClassicyCheckbox";
import { ClassicyControlGroup } from "@/SystemFolder/SystemResources/ControlGroup/ClassicyControlGroup";
import { ClassicyRadioInput } from "@/SystemFolder/SystemResources/RadioInput/ClassicyRadioInput";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const APP_ID = EASY_OPEN_APP_ID;
const APP_NAME = EASY_OPEN_APP_NAME;
const WINDOW_ID = "EasyOpen_1";
/** Delete Preferences…'s caution alert. */
export const EASY_OPEN_DELETE_ALERT_ID = "EasyOpen_delete_preferences";

const EASY_OPEN_TRANSLATION_ON = "EasyOpen_translation_on";
const EASY_OPEN_TRANSLATION_OFF = "EasyOpen_translation_off";

/** Finder.app's data when its record holds none. */
const NO_FINDER_DATA: FinderData = Object.freeze({}) as FinderData;

/** Its version, as Mac OS 8.1's panel shows it. */
const EASY_OPEN_VERSION = "1.1.3";

/**
 * The Mac OS Easy Open control panel, as Mac OS 8.1 shows it (Infinite Mac;
 * `resources/screenshots/easy-open/81-easy-open-control-panel.png`; finder
 * round 3, finder 2). It edits the Finder's Easy Open settings, which
 * persist in Finder.app's data:
 *
 * - "Automatic document translation:" On / Off (On): Off, the Finder says a
 *   document no application opens could not be opened, in its own alert,
 *   instead of asking.
 * - "Always show dialog box" (off): ask even for a kind of document whose
 *   application Easy Open remembers, that application selected.
 * - "Auto pick if only 1 choice" (on): open a document at once in the one
 *   application that can.
 * - Delete Preferences…: after its caution alert (Cancel the default),
 *   forget the application chosen for every kind of document.
 *
 * Two of 8.1's options do not apply to Classicy and are drawn as 8.1 ships
 * them, checked, and dimmed: "Include applications on servers" (Classicy
 * has no file servers: every application it offers is on this computer)
 * and "Translate 'TEXT' documents" (Classicy has no translators, and a text
 * document always has SimpleText, its registered application, so Easy Open
 * never sees one).
 */
export function ClassicyEasyOpen() {
	const dispatch = useAppManagerDispatch();
	const appIcon = useClassicyAsset("icons", "controlPanels.easyOpen.app") ?? "";
	// Display only: the app's id, record, stored menus and Quit keep APP_NAME
	// and appIcon.
	const identity = useClassicyAppIdentity(APP_ID, {
		name: APP_NAME,
		icon: appIcon,
	});
	const { aboutMenuItem, aboutWindow } = useClassicyAboutMenu(
		APP_ID,
		APP_NAME,
		appIcon,
	);
	const editMenu = useClassicyEditMenu(APP_ID);
	const windowClose = useClassicyWindowClose(APP_ID);
	const systemMenuCaption =
		useClassicyAppearanceLayout().window.systemMenu === true;

	// The selector returns the stored object itself (never a new one), so
	// a Finder record with no data cannot loop the store's snapshot (round
	// 3's finding 9).
	const finderData = useAppManager(
		(s) =>
			s.System.Manager.Applications.apps["Finder.app"]?.data as
				| FinderData
				| null
				| undefined,
	);
	const settings = classicyEasyOpenSettings(finderData ?? NO_FINDER_DATA);
	const [confirmingDelete, setConfirmingDelete] = useState(false);

	const setOption = (
		option: "translation" | "alwaysAsk" | "autoPick",
		value: boolean,
	) => dispatch({ type: "ClassicyAppFinderSetEasyOpenOption", option, value });

	return (
		<ClassicyApp
			id={APP_ID}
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
				// No proxy icon: a control panel's window stands for no item, and
				// 8.1's Easy Open draws none (81-easy-open-control-panel.png). A
				// Windows caption (`window.systemMenu`) keeps the panel's icon.
				icon={systemMenuCaption ? identity.icon : undefined}
				closable={true}
				resizable={false}
				zoomable={false}
				scrollable={false}
				collapsable={true}
				// Sized by its contents (round 3's finding 1): Classicy's small
				// type is wider than 8.1's Geneva 9, so a fixed 8.1 width
				// clipped the right column under Platinum.
				initialSize={[0, 0]}
				initialPosition={[95, 39]}
				modal={false}
				backgroundColor="var(--color-white)"
				appMenu={[
					{
						id: `${APP_ID}_file`,
						title: "File",
						menuChildren: [
							{ ...aboutMenuItem, title: `About ${APP_NAME}` },
							{
								...closeWindowMenuItemHelper(`${APP_ID}_close_window`, () =>
									windowClose(
										WINDOW_ID,
										quitAppHelper(APP_ID, APP_NAME, appIcon),
									),
								),
								keyboardShortcut: "⌥W",
							},
							{ id: "spacer" },
							{
								...quitMenuItemHelper(APP_ID, APP_NAME, appIcon),
								keyboardShortcut: "⌥Q",
							},
						],
					},
					editMenu,
				]}
			>
				<div className="classicyEasyOpen">
					<div className="classicyEasyOpenTranslation">
						<span
							id="EasyOpen_translation_label"
							className="classicyEasyOpenLabel"
						>
							Automatic document translation:
						</span>
						<ClassicyRadioInput
							name="EasyOpen_translation"
							labelSize="small"
							inputs={[
								// Ids of the panel's own: a radio's id is its <input>'s
								// DOM id, which another panel's On / Off would share
								// (round 3's finding 2).
								{
									id: EASY_OPEN_TRANSLATION_ON,
									label: "On",
									checked: settings.translation,
								},
								{
									id: EASY_OPEN_TRANSLATION_OFF,
									label: "Off",
									checked: !settings.translation,
								},
							]}
							onClickFunc={(id) =>
								setOption("translation", id === EASY_OPEN_TRANSLATION_ON)
							}
						/>
					</div>
					<div className="classicyEasyOpenColumns">
						<ClassicyControlGroup
							label="Translation Choices Dialog box"
							className="classicyEasyOpenChoices"
							// The panel is white, as 8.1's is: the title masks the
							// frame in white.
							backgroundColor="var(--color-white)"
						>
							<ClassicyCheckbox
								labelSize="small"
								id="EasyOpen_always_ask"
								label="Always show dialog box"
								checked={settings.alwaysAsk}
								onClickFunc={(checked) => setOption("alwaysAsk", checked)}
							/>
							<ClassicyCheckbox
								labelSize="small"
								id="EasyOpen_servers"
								label="Include applications on servers"
								checked={true}
								disabled={true}
							/>
							<ClassicyCheckbox
								labelSize="small"
								id="EasyOpen_auto_pick"
								label="Auto pick if only 1 choice"
								checked={settings.autoPick}
								onClickFunc={(checked) => setOption("autoPick", checked)}
							/>
						</ClassicyControlGroup>
						<div className="classicyEasyOpenRight">
							<ClassicyCheckbox
								labelSize="small"
								id="EasyOpen_translate_text"
								label="Translate 'TEXT' documents"
								checked={true}
								disabled={true}
							/>
							<ClassicyButton onClickFunc={() => setConfirmingDelete(true)}>
								Delete Preferences…
							</ClassicyButton>
						</div>
					</div>
					<div className="classicyEasyOpenVersion">{EASY_OPEN_VERSION}</div>
				</div>
			</ClassicyWindow>
			{confirmingDelete && (
				// 8.1's words; Cancel is the default, since Delete forgets the
				// user's choices (HIGOS8: the safe choice is the default for an
				// action that loses data).
				<ClassicyAlert
					id={EASY_OPEN_DELETE_ALERT_ID}
					appId={APP_ID}
					alertType="caution"
					label="The system keeps a record of all preferences you’ve indicated. Are you sure you want to delete these and select new preferences for your translations?"
					buttons={[
						{ id: "cancel", label: "Cancel", role: "cancel" },
						{
							id: "delete",
							label: "Delete",
							role: "normal",
							onClick: () =>
								dispatch({
									type: "ClassicyAppFinderDeleteEasyOpenPreferences",
								}),
						},
					]}
					defaultButtonId="cancel"
					onClose={() => setConfirmingDelete(false)}
				/>
			)}
			{aboutWindow}
		</ClassicyApp>
	);
}
