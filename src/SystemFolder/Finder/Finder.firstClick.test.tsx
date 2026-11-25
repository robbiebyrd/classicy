// The first click on an icon in an inactive Finder window selects it as it
// brings the window forward (Mac OS 8.1 and 8.5; Finder.tsx's
// `clickThrough`); any other first click there only brings it forward
// (ClassicyWindowFirstClick.internal.ts).

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
	act,
	cleanup,
	render,
	userEvent,
	waitFor,
} from "@/__tests__/test-utils";
import { Calculator } from "@/SystemFolder/Calculator/Calculator";
import { CALCULATOR_APP_ID } from "@/SystemFolder/Calculator/CalculatorManifest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { frontAppIdOf } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontAppId";
import { CLASSICY_FILE_PATH_ATTRIBUTE } from "@/SystemFolder/SystemResources/File/ClassicyFileDrag";
import { Finder } from "./Finder";

const FINDER = "Finder.app";
const DOCUMENTS_PATH = "Macintosh HD:Documents";
const apps = () => useAppManager.getState().System.Manager.Applications;
const folderWindow = () => getAppWindow(apps().apps[FINDER], DOCUMENTS_PATH);
const folderRoot = () =>
	document.getElementById(`${FINDER}_${DOCUMENTS_PATH}`) as HTMLElement;

describe("the first click in an inactive Finder window", () => {
	beforeEach(() => {
		localStorage.clear();
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
	afterEach(() => {
		cleanup();
	});

	it("selects the icon it lands on as it brings the window forward", async () => {
		const user = userEvent.setup();
		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: CALCULATOR_APP_ID, name: "Calculator", icon: "" },
			});
			dispatch({ type: "ClassicyAppFinderOpenFolder", path: DOCUMENTS_PATH });
			dispatch({
				type: "ClassicyAppFinderSetFolderView",
				path: DOCUMENTS_PATH,
				viewType: "icons",
			});
		});
		render(
			<>
				<Calculator />
				<Finder />
			</>,
		);
		await waitFor(() => {
			expect(
				folderRoot()?.querySelector(
					`.classicyIcon[${CLASSICY_FILE_PATH_ATTRIBUTE}]`,
				),
			).not.toBeNull();
		});
		act(() => {
			dispatch({ type: "ClassicyAppFocus", app: { id: CALCULATOR_APP_ID } });
		});
		expect(frontAppIdOf(apps())).toBe(CALCULATOR_APP_ID);
		const icon = folderRoot().querySelector(
			`.classicyIcon[${CLASSICY_FILE_PATH_ATTRIBUTE}]`,
		) as HTMLElement;
		expect(icon).not.toHaveClass("selected");

		await user.click(icon);

		expect(frontAppIdOf(apps())).toBe(FINDER);
		expect(folderWindow()?.focused).toBe(true);
		expect(icon).toHaveClass("selected");
	});
});
