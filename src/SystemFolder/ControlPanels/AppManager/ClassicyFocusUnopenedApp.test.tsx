import { act, render } from "@testing-library/react";
import { produce } from "immer";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	type ClassicyStore,
	type ClassicyStoreSystemApp,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { frontAppIdOf } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontAppId";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { ClassicyDesktopMenuBar } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

// Found during the feature-review integration: the example's Demo focuses
// its error dialog in a mount effect whether or not Demo is open, and the
// focus marked Demo the front application, so the Application menu read
// "Demo" at boot over the Finder's menus. In Mac OS an application that is
// not running has no windows and never comes to the front; one that is
// running in the background "should not take control from the user by
// placing an alert box on the screen when the user hasn't activated the
// application" (HIGOS7 1995, Appendix C, p. 352).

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

const FINDER_MENU: ClassicyMenuItem[] = [
	{
		id: "finder_file",
		title: "File",
		menuChildren: [{ id: "f_new", title: "New Folder" }],
	},
];

const DEMO_MENU: ClassicyMenuItem[] = [
	{
		id: "demo_file",
		title: "File",
		menuChildren: [{ id: "d_quit", title: "Quit" }],
	},
];

/** The example's Demo, reduced: a mount effect focuses its error dialog. */
const Demo = () => {
	const desktopDispatch = useAppManagerDispatch();
	useEffect(() => {
		desktopDispatch({
			type: "ClassicyWindowFocus",
			app: { id: "Demo.app" },
			window: { id: "demo_error_modal" },
		});
	}, [desktopDispatch]);
	return (
		<ClassicyApp id="Demo.app" name="Demo" icon="" addSystemMenu={false}>
			<ClassicyWindow
				id="demo_error_modal"
				appId="Demo.app"
				modal={true}
				type="error"
				closable={false}
				initialSize={[200, 100]}
				initialPosition={[100, 100]}
				appMenu={DEMO_MENU}
			>
				<p>This is an error modal dialog.</p>
			</ClassicyWindow>
		</ClassicyApp>
	);
};

/** The Application menu's title as drawn (its hidden width samples left out). */
const switcherTitle = () => {
	const title = document.querySelector("#app-switcher > p")?.cloneNode(true);
	if (!(title instanceof Element)) return undefined;
	for (const s of title.querySelectorAll(".classicyMenuItemTitleSample"))
		s.remove();
	return title.textContent?.trim();
};

describe("focus never makes an app that is not open the front app", () => {
	beforeEach(() => {
		set((d) => {
			d.System.Manager.Applications.apps = {
				"Finder.app": app("Finder.app", { focused: true, lastFocusedAt: 1 }),
				"Demo.app": app("Demo.app", { open: false }),
			};
			d.System.Manager.Applications.focusedAppId = "Finder.app";
			d.System.Manager.Desktop.appMenu = FINDER_MENU;
		});
	});

	it("ClassicyWindowFocus for a window of an app that is not open changes nothing", () => {
		act(() => {
			dispatch({
				type: "ClassicyWindowFocus",
				app: { id: "Demo.app" },
				window: { id: "demo_error_modal" },
			});
		});
		const apps = applications();
		expect(apps.focusedAppId).toBe("Finder.app");
		expect(apps.apps["Demo.app"].focused).not.toBe(true);
		expect(apps.apps["Finder.app"].focused).toBe(true);
		expect(frontAppIdOf(apps)).toBe("Finder.app");
		expect(useAppManager.getState().System.Manager.Desktop.appMenu).toBe(
			FINDER_MENU,
		);
	});

	it("frontAppIdOf passes over a focused app that is not open (a state saved with the old focus)", () => {
		set((d) => {
			d.System.Manager.Applications.apps = {
				"Finder.app": app("Finder.app", { lastFocusedAt: 1 }),
				"Calculator.app": app("Calculator.app", { lastFocusedAt: 3 }),
				"Demo.app": app("Demo.app", {
					open: false,
					focused: true,
					lastFocusedAt: 9,
				}),
			};
			d.System.Manager.Applications.focusedAppId = "Demo.app";
		});
		expect(frontAppIdOf(applications())).toBe("Calculator.app");
	});

	it("the Application menu reads Finder at boot while Demo, not open, focuses its dialog; opening Demo brings the dialog up in front", () => {
		render(
			<>
				<ClassicyDesktopMenuBar />
				<Demo />
			</>,
		);
		expect(applications().focusedAppId).toBe("Finder.app");
		expect(switcherTitle()).toBe("Finder");
		expect(document.querySelector("[id$='demo_error_modal']")).toBeNull();

		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: "Demo.app", name: "Demo", icon: "" },
			});
		});
		// Launched, Demo's dialog mounts and takes the focus as any new window.
		const apps = applications();
		expect(apps.focusedAppId).toBe("Demo.app");
		expect(apps.apps["Demo.app"].windows.demo_error_modal?.focused).toBe(true);
		expect(frontAppIdOf(apps)).toBe("Demo.app");
		expect(switcherTitle()).toBe("Demo");
	});
});
