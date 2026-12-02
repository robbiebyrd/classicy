import { type FC as FunctionalComponent, type ReactNode, useMemo } from "react";
import { useClassicyAppIdentityOverrides } from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { useFrontAppId } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontApp";
import { ClassicyCheckbox } from "@/SystemFolder/SystemResources/Checkbox/ClassicyCheckbox";
import { useClassicyStandardHelpMenu } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyStandardHelpMenu";
import { ClassicyKbd } from "@/SystemFolder/SystemResources/Kbd/ClassicyKbd";
import { ClassicyKeyboardEquivalentField } from "@/SystemFolder/SystemResources/KeyboardEquivalent/ClassicyKeyboardEquivalentField";
import {
	type ClassicyKeyboardEquivalentInUse,
	keyboardEquivalentsInUse,
} from "@/SystemFolder/SystemResources/KeyboardEquivalent/ClassicyKeyboardEquivalentRules";
import {
	classicyAppMenuEquivalentsInUse,
	classicyAppSwitcherChordConflicts,
} from "./ClassicyApplicationSwitcherChordConflicts";
import {
	APPLICATION_SWITCHER_APP_ID,
	APPLICATION_SWITCHER_SET_CYCLING,
	type ClassicyApplicationSwitcherData,
	classicyApplicationSwitcherSettings,
} from "./ClassicyApplicationSwitcherContext";
import {
	classicyAppSwitcherReverseShortcut,
	classicyAppSwitcherShortcutProblem,
} from "./ClassicyApplicationSwitcherCycle";

/** The id of the page's keyboard equivalent field (its button). */
export const CLASSICY_APP_SWITCHER_SHORTCUT_FIELD_ID =
	"classicy-app-switcher-shortcut";

/** Reads the chord and whether keyboard switching is on. */
const useCyclingSettings = () => {
	const data = useAppManager(
		(s) =>
			s.System.Manager.Applications.apps[APPLICATION_SWITCHER_APP_ID]?.data as
				| ClassicyApplicationSwitcherData
				| undefined,
	);
	return classicyApplicationSwitcherSettings(data);
};

/**
 * The Keyboard Shortcuts topic's first page on switching applications: the
 * chord for the next application and its Shift form.
 */
const ClassicyApplicationSwitcherChordPage: FunctionalComponent = () => {
	const { cyclingShortcut } = useCyclingSettings();
	return (
		<>
			<p className="appleGuideLine">
				<strong>Switching applications</strong>
			</p>
			<p>
				Press <ClassicyKbd shortcut={cyclingShortcut} /> to switch to the next
				application, and{" "}
				<ClassicyKbd
					shortcut={classicyAppSwitcherReverseShortcut(cyclingShortcut)}
				/>{" "}
				to the one before, in the Application menu&rsquo;s order. A hidden
				application shows again when you switch to it.
			</p>
		</>
	);
};

/** The page on tearing the Application menu off into the palette. */
const PALETTE_PAGE = (
	<p key="palette">
		To keep the open applications on the screen, drag past the bottom of the
		Application menu and let go: the Application Switcher appears. Click its
		zoom box to show or hide the names, Option-click it for large or small
		icons, and Option-Shift-click it to set the buttons across or down.
	</p>
);

/** The page that turns keyboard switching on or off. */
const ClassicyApplicationSwitcherKeyboardPage: FunctionalComponent = () => {
	const { keyboardCycling } = useCyclingSettings();
	const dispatch = useAppManagerDispatch();
	return (
		<div className="classicyApplicationSwitcherShortcutPageControl">
			<ClassicyCheckbox
				id="classicy-app-switcher-keyboard"
				label="Use a keyboard shortcut to switch applications"
				checked={keyboardCycling}
				onClickFunc={(checked) =>
					dispatch({ type: APPLICATION_SWITCHER_SET_CYCLING, enabled: checked })
				}
			/>
		</div>
	);
};

/**
 * The page that records another chord. `appId` owns the recording dialog:
 * the topic's own app (Apple Guide).
 */
const ClassicyApplicationSwitcherShortcutFieldPage: FunctionalComponent<{
	appId: string;
}> = ({ appId }) => {
	const { keyboardCycling, cyclingShortcut } = useCyclingSettings();
	const dispatch = useAppManagerDispatch();
	const systemMenu = useAppManager((s) => s.System.Manager.Desktop.systemMenu);
	const global = useAppManager((s) => s.System.Manager.Keyboard.global);
	const apps = useAppManager((s) => s.System.Manager.Applications.apps);
	const frontMenu = useAppManager((s) => s.System.Manager.Desktop.appMenu);
	const appChords = useAppManager((s) => s.System.Manager.Keyboard.app);
	const frontAppId = useFrontAppId();
	const overrides = useClassicyAppIdentityOverrides();
	const { helpItem } = useClassicyStandardHelpMenu({
		appMenu: undefined,
		appId: undefined,
	});
	const inUse = useMemo<ClassicyKeyboardEquivalentInUse[]>(
		() =>
			classicyAppSwitcherChordConflicts([
				...keyboardEquivalentsInUse(systemMenu ?? []),
				...keyboardEquivalentsInUse([helpItem]),
				...Object.entries(global)
					.filter(([, g]) => g.appId !== APPLICATION_SWITCHER_APP_ID)
					.map(([chord, g]) => ({
						shortcut: g.shortcut ?? chord,
						name: g.title ?? g.appId,
					})),
				...classicyAppMenuEquivalentsInUse({
					apps,
					frontAppId,
					frontMenu,
					appChords,
					overrides,
				}),
			]),
		[
			systemMenu,
			helpItem,
			global,
			apps,
			frontAppId,
			frontMenu,
			appChords,
			overrides,
		],
	);
	return (
		<>
			<p className="appleGuideLine">Switch to the next application:</p>
			<ClassicyKeyboardEquivalentField
				id={CLASSICY_APP_SWITCHER_SHORTCUT_FIELD_ID}
				appId={appId}
				label="Switch to the next application"
				groupBox={false}
				className="classicyApplicationSwitcherShortcutPageControl"
				value={cyclingShortcut}
				disabled={!keyboardCycling}
				requireCommandKey={false}
				validate={classicyAppSwitcherShortcutProblem}
				inUse={inUse}
				description="Shift added switches to the previous application."
				onChange={(shortcut) =>
					dispatch({ type: APPLICATION_SWITCHER_SET_CYCLING, shortcut })
				}
			/>
		</>
	);
};

/**
 * The Keyboard Shortcuts topic's pages on switching applications, the
 * counterpart of Mac OS 8.5's Mac OS Help page "Switching between open
 * programs" and its "Help me modify the keyboard shortcuts" script, which
 * asked whether to use a shortcut at all, then for a modifier and a key
 * (`resources/screenshots/mac-os-8.5/platinum-85-help-shortcut-*.png`),
 * each written to fit the guide's six lines (`appleGuidePanelLines`; the
 * last with "- End -" under it), as 8.1's panels are: the chord and its
 * Shift form; under a package that tears the Application menu off, the
 * palette; a checkbox that turns keyboard switching on or off; and a
 * keyboard equivalent field that records the chord for the next
 * application (Shift added goes to the previous one). The chord must hold
 * Control, Option or Command and no Shift, and may not be one the system
 * menus, the Help menu, another extension or any open application's menus
 * already use, with or without Shift, Control and Command counted as one
 * (the chord is read ahead of every menu, and a ⌘ menu command answers to
 * Control too): `classicyAppSwitcherChordConflicts`.
 *
 * `appId` owns the recording dialog: the topic's own app (Apple Guide).
 * `tearsOff` is the active package's `applicationSwitcher.palette` other
 * than `"none"`; the topic's static pages, read with no package, leave the
 * palette's page out.
 */
export function classicyApplicationSwitcherShortcutPages(
	appId: string,
	tearsOff: boolean,
): ReactNode[] {
	return [
		<ClassicyApplicationSwitcherChordPage key="chord" />,
		...(tearsOff ? [PALETTE_PAGE] : []),
		<ClassicyApplicationSwitcherKeyboardPage key="keyboard" />,
		<ClassicyApplicationSwitcherShortcutFieldPage key="field" appId={appId} />,
	];
}

/** Whether the active package tears the Application menu off. */
export function useClassicyApplicationSwitcherTearsOff(): boolean {
	return useClassicyAppearanceLayout().applicationSwitcher?.palette !== "none";
}
