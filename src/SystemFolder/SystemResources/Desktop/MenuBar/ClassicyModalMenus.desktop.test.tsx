import "@/__tests__/withPlatinum";
import { act, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { frontAppIdOf } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontAppId";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

// Fix round 1, I-1: a Finder system alert (Empty Trash) that brings the
// Finder forward while another app is in front and no Finder window is open
// shows the desktop's menus, dimmed, as Mac OS 8.1 dims the Finder's under
// its Empty Trash alert; never the other app's, never none.

const CALC_MENU: ClassicyMenuItem[] = [
	{
		id: "calc_file",
		title: "File",
		menuChildren: [{ id: "calc_quit", title: "Quit", keyboardShortcut: "⌥Q" }],
	},
];

const Calc = () => (
	<ClassicyApp id="Calc.app" name="Calc" icon="" addSystemMenu={false}>
		<ClassicyWindow
			id="calc_main"
			appId="Calc.app"
			title="Calc"
			appMenu={CALC_MENU}
			initialSize={[200, 100]}
			initialPosition={[10, 40]}
		>
			<p>calc</p>
		</ClassicyWindow>
	</ClassicyApp>
);

const appTitles = () =>
	[
		...document.querySelectorAll(
			'nav .classicyDesktopMenu > .classicyMenuItem[data-classicy-part="app"]',
		),
	].map((li) => `${li.id}:${li.classList.contains("disabled") ? "dim" : "on"}`);

describe("a Finder system alert over another app", () => {
	afterEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("shows the desktop's menus, dimmed, under it, never the other app's or none", async () => {
		// Something to empty: with the Trash empty there is no alert (8.1 dims
		// the command).
		new ClassicyFileSystem().writeFile("Trash:Old Plan.txt", "x");
		render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop controlStrip={false}>
					<Calc />
				</ClassicyDesktop>
			</ClassicyAppManagerProvider>,
		);
		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: "Calc.app", name: "Calc", icon: "" },
			});
		});
		expect(
			frontAppIdOf(useAppManager.getState().System.Manager.Applications),
		).toBe("Calc.app");
		expect(appTitles()).toEqual(["calc_file:on"]);

		act(() => {
			dispatch({
				type: "ClassicyDesktopShowSystemDialog",
				dialog: "emptyTrash",
			});
		});
		// The alert opens once the Trash's size is known.
		await waitFor(() =>
			expect(document.getElementById("Finder.app_empty_trash")).not.toBeNull(),
		);
		const apps = useAppManager.getState().System.Manager.Applications;
		expect(frontAppIdOf(apps)).toBe("Finder.app");
		const titles = appTitles();
		expect(titles.length).toBeGreaterThan(0);
		expect(
			titles.every((t) => t.startsWith("finder_") && t.endsWith(":dim")),
		).toBe(true);
		expect(useAppManager.getState().System.Manager.Desktop.appMenuAppId).toBe(
			"Finder.app",
		);
	});
});
