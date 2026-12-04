// The desktop's icons keep the places a package switch carries them to
// (ClassicyDesktopIconGridFollow.internal.ts) with the Finder mounted: the
// Finder puts its drive icons back when its commands change (Windows 98's
// Explorer commands), and putting one back must not lay the desktop out
// afresh.
import "@/__tests__/withPlatinum";
import "@classicy/appearance-windows98";
import { PLATINUM_APPEARANCE_PACKAGE_ID } from "@classicy/appearance-platinum";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { Finder } from "@/SystemFolder/Finder/Finder";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";

const switchPackage = (packageId: string) =>
	act(() => {
		dispatch({ type: "ClassicyDesktopChangeAppearancePackage", packageId });
	});

const icons = () => useAppManager.getState().System.Manager.Desktop.icons;
const drive = () => icons().find((i) => i.kind === "drive");

beforeEach(() => {
	localStorage.clear();
	useAppManager.setState(DefaultAppManagerState, true);
});

afterEach(() => {
	cleanup();
	switchPackage(PLATINUM_APPEARANCE_PACKAGE_ID);
});

describe("a package switch with the Finder mounted", () => {
	it("brings an off-grid drive icon back from Windows 98", async () => {
		render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop startupScreen={false}>
					<Finder />
				</ClassicyDesktop>
			</ClassicyAppManagerProvider>,
		);
		await waitFor(() => expect(drive()?.location).toBeDefined());
		const appId = drive()?.appId as string;
		act(() => {
			dispatch({
				type: "ClassicyDesktopIconMove",
				app: { id: appId },
				location: [301, 203],
			});
		});
		const order = icons().map((i) => i.appId + i.appName);
		switchPackage("windows98");
		await waitFor(() =>
			expect(
				document
					.querySelector("#classicyDesktop")
					?.getAttribute("data-classicy-appearance"),
			).toBe("windows98"),
		);
		// Mirrored onto Windows 98's grid, not laid out afresh.
		expect(drive()?.location?.[0]).not.toBe(8);
		switchPackage(PLATINUM_APPEARANCE_PACKAGE_ID);
		await waitFor(() =>
			expect(
				document
					.querySelector("#classicyDesktop")
					?.getAttribute("data-classicy-appearance"),
			).toBe(PLATINUM_APPEARANCE_PACKAGE_ID),
		);
		// Refreshed in place: the desktop's order is kept for the next Clean Up.
		expect(icons().map((i) => i.appId + i.appName)).toEqual(order);
		const [x, y] = drive()?.location as [number, number];
		expect(Math.abs(x - 301)).toBeLessThan(0.01);
		expect(Math.abs(y - 203)).toBeLessThan(0.01);
	});
});
