import { act, render } from "@testing-library/react";
import { produce } from "immer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	type ClassicyStore,
	type ClassicyStoreSystemApp,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { frontAppIdOf } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontAppId";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { ClassicyDesktopMenuBar } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

// Fix round 1, I-1 (found by the review of the feature-review integration):
// an app launched straight into an alert or dialog with no menus of its own
// showed the previously front app's menus under it, and left them live once
// it closed (the Finder's commands enabled, their chords registered, while
// another app was in front). The bar now records whose menus it holds
// (`Desktop.appMenuAppId`) and keeps them under a modal only when they are
// the front app's.

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

const app = (
	id: string,
	extra: Partial<ClassicyStoreSystemApp> = {},
): ClassicyStoreSystemApp => ({
	id,
	name: id.replace(".app", ""),
	icon: "",
	windows: {},
	open: true,
	focused: false,
	data: {},
	...extra,
});

const set = (mutate: (d: ClassicyStore) => void) =>
	act(() => {
		useAppManager.setState(produce(DefaultAppManagerState, mutate), true);
	});
const applications = () => useAppManager.getState().System.Manager.Applications;
const appMenuIds = () =>
	(useAppManager.getState().System.Manager.Desktop.appMenu ?? []).map(
		(m) => m.id,
	);
/** The bar's own app titles as drawn: `id:dim|on`. */
const appTitles = () =>
	[
		...document.querySelectorAll(
			'.classicyDesktopMenu > .classicyMenuItem[data-classicy-part="app"]',
		),
	].map((li) => `${li.id}:${li.classList.contains("disabled") ? "dim" : "on"}`);

const FINDER_MENU: ClassicyMenuItem[] = [
	{
		id: "finder_file",
		title: "File",
		menuChildren: [{ id: "f_new", title: "New Folder" }],
	},
];
const X_WINDOWLESS: ClassicyMenuItem[] = [
	{
		id: "x_file",
		title: "File",
		menuChildren: [{ id: "x_new", title: "New" }],
	},
];

/** App X, whose launch puts up a menuless alert and nothing else. */
const Launcher = ({ windowless }: { windowless?: boolean }) => (
	<ClassicyApp
		id="X.app"
		name="X"
		icon=""
		addSystemMenu={false}
		{...(windowless ? { windowlessMenu: X_WINDOWLESS } : {})}
	>
		<ClassicyWindow
			id="x_alert"
			appId="X.app"
			modal={true}
			type="error"
			closable={false}
			initialSize={[200, 100]}
			initialPosition={[100, 100]}
		>
			<p>Launch alert</p>
		</ClassicyWindow>
	</ClassicyApp>
);

const launchX = (windowless?: boolean) => {
	set((d) => {
		d.System.Manager.Applications.apps = {
			"Finder.app": app("Finder.app", { focused: true, lastFocusedAt: 1 }),
			"X.app": app("X.app", { open: false }),
		};
		d.System.Manager.Applications.focusedAppId = "Finder.app";
		d.System.Manager.Desktop.appMenu = FINDER_MENU;
		d.System.Manager.Desktop.appMenuAppId = "Finder.app";
	});
	render(
		<>
			<ClassicyDesktopMenuBar />
			<Launcher windowless={windowless} />
		</>,
	);
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: "X.app", name: "X", icon: "" },
		});
	});
};

describe("a menuless modal that comes up with an app's launch", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("never shows the previous app's menus, under the alert or after it", () => {
		launchX();
		expect(frontAppIdOf(applications())).toBe("X.app");
		expect(applications().apps["X.app"].windows.x_alert?.focused).toBe(true);
		// X publishes no menus: the bar holds none of the Finder's.
		expect(appMenuIds()).toEqual([]);
		expect(appTitles()).toEqual([]);

		act(() => {
			dispatch({
				type: "ClassicyWindowClose",
				app: { id: "X.app" },
				window: { id: "x_alert" },
			});
		});
		expect(frontAppIdOf(applications())).toBe("X.app");
		expect(appMenuIds()).toEqual([]);
		expect(appTitles()).toEqual([]);
		// And X's app scope claims none of the Finder's chords.
		expect(
			useAppManager.getState().System.Manager.Keyboard.app["X.app"] ?? [],
		).toEqual([]);
	});

	it("shows the app's own windowless menus, dimmed, under its launch dialog", () => {
		launchX(true);
		expect(appMenuIds()).toEqual(["x_file"]);
		expect(useAppManager.getState().System.Manager.Desktop.appMenuAppId).toBe(
			"X.app",
		);
		expect(appTitles()).toEqual(["x_file:dim"]);
		act(() => {
			dispatch({
				type: "ClassicyWindowClose",
				app: { id: "X.app" },
				window: { id: "x_alert" },
			});
		});
		expect(appTitles()).toEqual(["x_file:on"]);
	});
});
