import { desktopParameters } from "@sb/helpers";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { APPLE_MENU_OPTIONS_APP_ID } from "@/SystemFolder/ControlPanels/AppleMenuOptions/ClassicyAppleMenuOptionsManifest";
import { useAppManagerDispatch } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { DATE_AND_TIME_MANAGER_APP_ID } from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerManifest";
import {
	EASY_OPEN_APP_ID,
	EASY_OPEN_APP_NAME,
} from "@/SystemFolder/ControlPanels/EasyOpen/ClassicyEasyOpenManifest";

/**
 * Three of the bundled control panels, each drawn as the original lays it out:
 * Easy Open, Date & Time and Apple Menu Options. Use these stories to check a
 * panel's layout against its reference.
 *
 * The control panels are apps, and the desktop mounts them for you.
 */
const meta = {
	title: "Desktop/Control Panels",
	// An object literal with a `docs` literal: Storybook writes the comment
	// above into `parameters.docs.description`, and a `parameters` or a
	// `docs` that is not a literal is replaced, not merged
	// (StoryMetaParameters.repo.test.ts).
	parameters: { ...desktopParameters, docs: { ...desktopParameters.docs } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opens a control panel the desktop mounts, as its Apple menu item does. */
const OpenPanel = ({ id, name }: { id: string; name: string }) => {
	const dispatch = useAppManagerDispatch();
	useEffect(() => {
		dispatch({ type: "ClassicyAppOpen", app: { id, name, icon: "" } });
	}, [dispatch, id, name]);
	return null;
};

/**
 * The Mac OS Easy Open control panel, as Mac OS 8.1 lays it out, its window
 * as wide as its contents, so neither "Translate 'TEXT' documents" nor
 * Delete Preferences… is cut at its edge (`bin/check-control-panel-geometry.ts`
 * measures it).
 */
export const EasyOpen: Story = {
	render: () => <OpenPanel id={EASY_OPEN_APP_ID} name={EASY_OPEN_APP_NAME} />,
};

/**
 * The Date & Time control panel, as Mac OS 8.5 lays it out; its buttons
 * open Date Formats, Time Formats, Set Time Zone, Server Options and Clock
 * Options (`bin/check-control-panel-geometry.ts` measures each).
 */
export const DateAndTime: Story = {
	render: () => (
		<OpenPanel id={DATE_AND_TIME_MANAGER_APP_ID} name="Date and Time Manager" />
	),
};

/**
 * The Apple Menu Options control panel, as Mac OS 8.5 draws it: one group
 * titled by its checkbox, "Remember recently used items:", its count
 * fields 38 x 22 on a 45-px pitch under Platinum.
 */
export const AppleMenuOptions: Story = {
	render: () => (
		<OpenPanel id={APPLE_MENU_OPTIONS_APP_ID} name="Apple Menu Options" />
	),
};
