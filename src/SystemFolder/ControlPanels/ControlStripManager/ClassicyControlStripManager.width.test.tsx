// Chrome round 5, finding 3: the Control Strip panel's window is sized by
// its contents under a package that lays them at a width of its own
// (Platinum's `controlPanel.controlStripWidth`, Mac OS 8.5's 307-pixel
// window: `useClassicyPackageLaysWidth`), and keeps its fixed 360 under any
// other (System 7), so reverting either size fails here. Its height is its
// own contents', 272 under Platinum (the owner's ruling of 2026-12-03: the
// panel stays 307 x 272, since 8.5's 276 holds controls Classicy has none
// of).
import "@classicy/appearance-platinum";
import "@classicy/appearance-system7";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { ClassicyControlStripManager } from "@/SystemFolder/ControlPanels/ControlStripManager/ClassicyControlStripManager";
import { CONTROL_STRIP_MANAGER_APP_ID } from "@/SystemFolder/ControlPanels/ControlStripManager/ClassicyControlStripManagerManifest";

const WINDOW_ID = "ControlStripManager_1";

const openUnder = (packageId: string) => {
	act(() => {
		dispatch({ type: "ClassicyDesktopChangeAppearancePackage", packageId });
	});
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: {
				id: CONTROL_STRIP_MANAGER_APP_ID,
				name: "Control Strip",
				icon: "",
			},
		});
	});
	render(<ClassicyControlStripManager />);
	return getAppWindow(
		useAppManager.getState().System.Manager.Applications.apps[
			CONTROL_STRIP_MANAGER_APP_ID
		],
		WINDOW_ID,
	);
};

beforeEach(() => {
	useAppManager.setState(structuredClone(DefaultAppManagerState), true);
});
afterEach(() => cleanup());

describe("the Control Strip panel's window width", () => {
	it("is its contents' under Platinum, which lays them at 8.5's width", () => {
		const record = openUnder("platinum");
		expect(record?.size?.[0]).toBe(0);
		expect(record?.minimumSize?.[0]).toBe(0);
	});

	it("stays 360 under System 7, which lays no width of its own", () => {
		const record = openUnder("system7");
		expect(record?.size?.[0]).toBe(360);
		expect(record?.minimumSize?.[0]).toBe(360);
	});
});
