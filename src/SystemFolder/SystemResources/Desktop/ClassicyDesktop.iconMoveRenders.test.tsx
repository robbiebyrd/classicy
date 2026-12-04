import "@/__tests__/withPlatinum";
import { act, render } from "@testing-library/react";
import { produce } from "immer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";

// The desktop draws every bundled application and the menu bar: one of them
// stands in, counting its renders.
const calculatorRenders = vi.hoisted(() => ({ count: 0 }));
vi.mock("@/SystemFolder/Calculator/Calculator", () => ({
	Calculator: () => {
		calculatorRenders.count++;
		return null;
	},
}));

import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";

// The owner's report: an icon dragged across a Finder window staggered. Each
// move wrote the icon's place, and the desktop, subscribed to the whole icon
// list, drew itself again with every application in it, Finder's file
// browser and the menu bar included, on every move.
describe("the desktop while an icon moves", () => {
	afterEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("draws its applications again only when the icons change, not when one moves", () => {
		useAppManager.setState(
			produce(DefaultAppManagerState, (draft) => {
				draft.System.Manager.Desktop.icons = [
					{
						appId: "TestApp",
						appName: "Test Application",
						icon: "/icons/test.png",
						kind: "app_shortcut",
						location: [100, 200],
					},
				];
			}),
			true,
		);
		render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop controlStrip={false} />
			</ClassicyAppManagerProvider>,
		);
		const icon = document.getElementById("TestApp.shortcut") as HTMLElement;
		expect(icon).not.toBeNull();
		const before = calculatorRenders.count;
		for (let x = 110; x <= 150; x += 10)
			act(() =>
				dispatch({
					type: "ClassicyDesktopIconMove",
					app: { id: "TestApp" },
					location: [x, 200],
				}),
			);
		expect(icon.style.left).toBe("150px");
		expect(calculatorRenders.count).toBe(before);
		// A change of the icons themselves still draws the desktop again.
		act(() =>
			useAppManager.setState(
				produce(useAppManager.getState(), (draft) => {
					draft.System.Manager.Desktop.icons[0].label = "Renamed";
				}),
			),
		);
		expect(calculatorRenders.count).toBeGreaterThan(before);
	});
});
