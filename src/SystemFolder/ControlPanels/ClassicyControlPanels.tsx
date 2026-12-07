import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import { ClassicyAppearanceManager } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager";
import { ClassicyAppleMenuOptions } from "@/SystemFolder/ControlPanels/AppleMenuOptions/ClassicyAppleMenuOptions";
import { ClassicyControlStripManager } from "@/SystemFolder/ControlPanels/ControlStripManager/ClassicyControlStripManager";
import { ClassicyDateAndTimeManager } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManager";
import { ClassicyDriveSetup } from "@/SystemFolder/ControlPanels/DriveSetup/ClassicyDriveSetup";
import { ClassicyEasyOpen } from "@/SystemFolder/ControlPanels/EasyOpen/ClassicyEasyOpen";
import { ClassicyKeyboardManager } from "@/SystemFolder/ControlPanels/KeyboardManager/ClassicyKeyboardManager";
import { ClassicyScreenSaverManager } from "@/SystemFolder/ControlPanels/ScreenSaverManager/ClassicyScreenSaverManager";
import { ClassicySoundManager } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManager";
import { classicyEditableShortcuts } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuShortcutOverrides";

export function ClassicyControlPanels() {
	// The Keyboard panel edits the bundled apps' menu shortcuts, which a
	// package that lets the user change them declares (`keyboard.editableShortcuts`;
	// WIG Ch.4 "Shortcut Keys", p.27). Platinum, System 7 and Windows 98 all
	// declare it (#364), so the Apple menu, the Control Panels folder and the
	// Start menu list the panel; a package without the key lists none.
	const layout = useClassicyAppearanceLayout();
	const editableShortcuts = classicyEditableShortcuts(layout);
	// Mac OS 8.1's Apple Menu Options configures the Apple menu, which the
	// Windows shell (`layout.taskbar`) has none of; Mac OS Easy Open answers
	// a document no application opens, which Windows' Open With answers
	// there instead (`files.unregisteredOpen` "openWith"). Neither is
	// mounted under the shell, so the Start menu's Control Panel never lists
	// a Mac panel (the Finder's Easy Open dialog itself needs neither).
	const appleMenu = layout.taskbar === undefined;
	const easyOpen = appleMenu && layout.files?.unregisteredOpen !== "openWith";
	return (
		<>
			<ClassicyAppearanceManager />
			<ClassicySoundManager />
			<ClassicyDateAndTimeManager />
			<ClassicyDriveSetup />
			<ClassicyScreenSaverManager />
			<ClassicyControlStripManager />
			{appleMenu && <ClassicyAppleMenuOptions />}
			{easyOpen && <ClassicyEasyOpen />}
			{editableShortcuts && <ClassicyKeyboardManager />}
		</>
	);
}
