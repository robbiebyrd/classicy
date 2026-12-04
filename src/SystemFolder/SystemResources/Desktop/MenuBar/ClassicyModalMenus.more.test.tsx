import { act, fireEvent, render } from "@testing-library/react";
import { produce } from "immer";
import { useMemo } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	type ClassicyStore,
	type ClassicyStoreSystemApp,
	type ClassicyStoreSystemAppWindow,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { frontAppIdOf } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontAppId";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { useClassicyEditMenu } from "@/SystemFolder/SystemResources/App/ClassicyAppMenuHooks";
import { ClassicyDesktopMenuBar } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar";
import { ClassicyMenuBarExtension } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyMenuBarExtension";
import {
	type ClassicyModalMenuState,
	useClassicyModalMenuState,
} from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyModalMenus";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { ClassicyWindowMenuBar } from "@/SystemFolder/SystemResources/Window/ClassicyWindowMenuBar";

// Fix round 1 of the feature-review integration's shell items: M-6 (a
// modal's kind and text field are known from the commit it opens in) and
// M-5 (window menu bars under a modal, a modal that brings another app
// forward, a modal with menus of its own, a text field that appears later).

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

const li = (id: string) => document.getElementById(id) as HTMLElement;
const dimmed = (id: string) => li(id)?.classList.contains("disabled");
const appMenuIds = () =>
	(useAppManager.getState().System.Manager.Desktop.appMenu ?? []).map(
		(m) => m.id,
	);

/** An app with a document window (File, Edit) and, on demand, a modal. */
const Calc = ({
	dialog,
	field,
	dialogMenu,
}: {
	dialog: "none" | "alert" | "text" | "fixedText" | "plain";
	field?: boolean;
	dialogMenu?: ClassicyMenuItem[];
}) => {
	const edit = useClassicyEditMenu("Calc");
	const appMenu = useMemo<ClassicyMenuItem[]>(
		() => [
			{
				id: "Calc_file",
				title: "File",
				menuChildren: [{ id: "Calc_quit", title: "Quit" }],
			},
			edit,
		],
		[edit],
	);
	return (
		<ClassicyApp id="Calc.app" name="Calc" icon="" addSystemMenu={false}>
			<ClassicyWindow
				id="doc"
				appId="Calc.app"
				title="Calc"
				appMenu={appMenu}
				initialSize={[200, 100]}
				initialPosition={[10, 40]}
			>
				<p>doc</p>
			</ClassicyWindow>
			{dialog === "alert" && (
				<ClassicyWindow
					id="alert"
					appId="Calc.app"
					modal={true}
					type="error"
					closable={false}
					initialSize={[200, 100]}
					initialPosition={[50, 80]}
					{...(dialogMenu ? { appMenu: dialogMenu } : {})}
				>
					<p>Stop.</p>
				</ClassicyWindow>
			)}
			{(dialog === "text" || dialog === "fixedText" || dialog === "plain") && (
				<ClassicyWindow
					id="ask"
					appId="Calc.app"
					title="Ask"
					modal={true}
					movable={dialog !== "fixedText"}
					closable={false}
					initialSize={[200, 100]}
					initialPosition={[50, 80]}
				>
					{dialog !== "plain" || field ? <input aria-label="Name" /> : null}
				</ClassicyWindow>
			)}
		</ClassicyApp>
	);
};

/** Logs the modal state every render, as each menu bar reads it. */
const probeLog: (ClassicyModalMenuState | undefined)[] = [];
const Probe = () => {
	probeLog.push(useClassicyModalMenuState());
	return null;
};

const launch = (dialog: Parameters<typeof Calc>[0]["dialog"]) => {
	const view = render(
		<>
			<ClassicyDesktopMenuBar />
			<Probe />
			<Calc dialog="none" />
		</>,
	);
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: "Calc.app", name: "Calc", icon: "" },
		});
		dispatch({ type: "ClassicyAppFocus", app: { id: "Calc.app" } });
	});
	probeLog.length = 0;
	view.rerender(
		<>
			<ClassicyDesktopMenuBar />
			<Probe />
			<Calc dialog={dialog} />
		</>,
	);
	return view;
};

describe("M-6: a modal's kind and text field from the commit it opens in", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("an alert is fixed in every render that sees it", () => {
		launch("alert");
		const seen = probeLog.filter((s) => s !== undefined);
		expect(seen.length).toBeGreaterThan(0);
		expect(seen.every((s) => s.fixed)).toBe(true);
		expect(dimmed("apple-menu")).toBe(true);
	});

	it("a fixed dialog with a text field is fixed and edits text in every render that sees it", () => {
		launch("fixedText");
		const seen = probeLog.filter((s) => s !== undefined);
		expect(seen.length).toBeGreaterThan(0);
		expect(seen.every((s) => s.fixed && s.editsText)).toBe(true);
	});

	it("a movable dialog with a text field edits text in every render that sees it", () => {
		launch("text");
		const seen = probeLog.filter((s) => s !== undefined);
		expect(seen.length).toBeGreaterThan(0);
		expect(seen.every((s) => !s.fixed && s.editsText)).toBe(true);
	});
});

describe("M-5: the bar under a modal, the remaining cases", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("a text field that appears in a dialog after it opened enables Edit's clipboard commands", async () => {
		const view = launch("plain");
		expect(dimmed("Calc_edit")).toBe(true);
		view.rerender(
			<>
				<ClassicyDesktopMenuBar />
				<Probe />
				<Calc dialog="plain" field={true} />
			</>,
		);
		// The window's MutationObserver reports on a microtask.
		await act(async () => {});
		expect(dimmed("Calc_edit")).toBe(false);
	});

	it("a modal that publishes menus of its own (Demo's alert) has them dimmed in the bar", () => {
		const ALERT_MENU: ClassicyMenuItem[] = [
			{
				id: "alert_file",
				title: "File",
				menuChildren: [{ id: "alert_quit", title: "Quit" }],
			},
		];
		render(
			<>
				<ClassicyDesktopMenuBar />
				<Calc dialog="none" />
			</>,
		).rerender(
			<>
				<ClassicyDesktopMenuBar />
				<Calc dialog="alert" dialogMenu={ALERT_MENU} />
			</>,
		);
		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: "Calc.app", name: "Calc", icon: "" },
			});
		});
		expect(appMenuIds()).toEqual(["alert_file"]);
		expect(dimmed("alert_file")).toBe(true);
	});

	it("a menuless modal that brings another app forward shows that app's latest window's menus, dimmed", () => {
		const X_MENU: ClassicyMenuItem[] = [
			{
				id: "x_file",
				title: "File",
				menuChildren: [{ id: "x_quit", title: "Quit" }],
			},
		];
		const XApp = ({ dialog }: { dialog: boolean }) => (
			<ClassicyApp id="X.app" name="X" icon="" addSystemMenu={false}>
				<ClassicyWindow
					id="x_doc"
					appId="X.app"
					title="X"
					appMenu={X_MENU}
					initialSize={[200, 100]}
					initialPosition={[30, 60]}
				>
					<p>x</p>
				</ClassicyWindow>
				{dialog && (
					<ClassicyWindow
						id="x_alert"
						appId="X.app"
						modal={true}
						type="error"
						closable={false}
						initialSize={[200, 100]}
						initialPosition={[50, 80]}
					>
						<p>X needs you.</p>
					</ClassicyWindow>
				)}
			</ClassicyApp>
		);
		const tree = (dialog: boolean) => (
			<>
				<ClassicyDesktopMenuBar />
				<Calc dialog="none" />
				<XApp dialog={dialog} />
			</>
		);
		const view = render(tree(false));
		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: "X.app", name: "X", icon: "" },
			});
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: "Calc.app", name: "Calc", icon: "" },
			});
		});
		// Both document windows have registered (each took the focus as it
		// opened); Calc comes to the front, X behind it.
		act(() => {
			dispatch({ type: "ClassicyAppFocus", app: { id: "Calc.app" } });
		});
		expect(
			frontAppIdOf(useAppManager.getState().System.Manager.Applications),
		).toBe("Calc.app");
		expect(appMenuIds()).toEqual(["Calc_file", "Calc_edit"]);
		view.rerender(tree(true));
		expect(
			frontAppIdOf(useAppManager.getState().System.Manager.Applications),
		).toBe("X.app");
		expect(appMenuIds()).toEqual(["x_file"]);
		expect(useAppManager.getState().System.Manager.Desktop.appMenuAppId).toBe(
			"X.app",
		);
		expect(dimmed("x_file")).toBe(true);
	});

	it("a window's own menu bar (window placement) dims its menus under a modal, Help keeping its balloon toggle under a fixed one", () => {
		const win = (
			id: string,
			extra: Partial<ClassicyStoreSystemAppWindow> = {},
		): ClassicyStoreSystemAppWindow => ({
			id,
			closed: false,
			size: [100, 100],
			position: [0, 0],
			minimumSize: [10, 10],
			...extra,
		});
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
		const MENU: ClassicyMenuItem[] = [
			{
				id: "w_file",
				title: "File",
				menuChildren: [{ id: "w_quit", title: "Quit" }],
			},
		];
		const set = (mutate: (d: ClassicyStore) => void) =>
			act(() => {
				useAppManager.setState(produce(DefaultAppManagerState, mutate), true);
			});
		set((d) => {
			d.System.Manager.Applications.apps = {
				"Finder.app": app("Finder.app"),
				"Calc.app": app("Calc.app", {
					focused: true,
					windows: { doc: win("doc", { zOrder: 1, menuBar: MENU }) },
				}),
			};
			d.System.Manager.Applications.focusedAppId = "Calc.app";
		});
		render(
			<ClassicyWindowMenuBar
				appId="Calc.app"
				windowId="doc"
				menuItems={MENU}
			/>,
		);
		const bar = () =>
			document.querySelector(
				'[data-classicy-part="window-menu-bar"] .classicyDesktopMenu',
			) as HTMLElement;
		const title = (t: string) =>
			[...bar().querySelectorAll(":scope > .classicyMenuItem")].find(
				(el) => el.querySelector(":scope > p")?.textContent?.trim() === t,
			) as HTMLElement;
		expect(title("File").classList.contains("disabled")).toBe(false);

		set((d) => {
			d.System.Manager.Applications.apps = {
				"Finder.app": app("Finder.app"),
				"Calc.app": app("Calc.app", {
					focused: true,
					windows: {
						doc: win("doc", { zOrder: 1, menuBar: MENU }),
						alert: win("alert", {
							zOrder: 2,
							modal: true,
							fixedModal: true,
							focused: true,
						}),
					},
				}),
			};
			d.System.Manager.Applications.focusedAppId = "Calc.app";
		});
		expect(title("File").classList.contains("disabled")).toBe(true);
		const help = title("Help");
		expect(help.classList.contains("disabled")).toBe(false);
		fireEvent.click(help.querySelector(":scope > p") as HTMLElement);
		const helpItems = [
			...help.querySelectorAll(
				":scope > .classicyMenuWrapper > ul > li.classicyMenuItem",
			),
		].map((el) => [
			el.id.replace(/^.*?help-/, "help-"),
			el.classList.contains("disabled"),
		]);
		expect(helpItems).toEqual([
			["help-about-balloon", true],
			["help-toggle-balloons", false],
			["help-keyboard-shortcuts", true],
		]);
	});
});

// Fix round 1, M-3: as Mac OS 8.1 has them (observed on Infinite Mac), the
// clock stays live under every modal (a click shows the date, under the
// Empty Trash alert and under View Options alike); a menu-bar extension is
// dimmed under a fixed modal, as the Apple and Application menus are, and
// stays under a movable one, as the Keyboard menu does (HIGOS7 1995 p. 187).
describe("M-3: menu-bar extensions and the clock under a modal", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});

	const Ext = ({ onClick }: { onClick: () => void }) => (
		<ClassicyMenuBarExtension
			id="ext"
			title="Ext"
			icon="/ext.png"
			onClick={onClick}
		/>
	);
	const tree = (
		dialog: Parameters<typeof Calc>[0]["dialog"],
		onClick: () => void,
	) => (
		<>
			<ClassicyDesktopMenuBar />
			<Ext onClick={onClick} />
			<Calc dialog={dialog} />
		</>
	);
	const setUp = (dialog: Parameters<typeof Calc>[0]["dialog"]) => {
		const onClick = vi.fn();
		const view = render(tree("none", onClick));
		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: "Calc.app", name: "Calc", icon: "" },
			});
		});
		view.rerender(tree(dialog, onClick));
		const item = document.querySelector(
			".classicyDesktopMenuExtension",
		) as HTMLElement;
		const button = item.querySelector("button") as HTMLButtonElement;
		return { item, button, onClick };
	};
	const clock = () =>
		document.querySelector('[data-classicy-part="clock"]') as HTMLElement;
	const dateAndTimeOpen = () =>
		useAppManager.getState().System.Manager.Applications.apps[
			"DateAndTimeManager.app"
		]?.open === true;

	it("under an alert an extension is dimmed and does nothing; the clock still shows the date but opens nothing", () => {
		const { item, button, onClick } = setUp("alert");
		expect(item.classList.contains("disabled")).toBe(true);
		expect(button.disabled).toBe(true);
		fireEvent.click(button);
		expect(onClick).not.toHaveBeenCalled();

		const before = clock().textContent;
		fireEvent.click(clock());
		expect(clock().textContent).not.toBe(before);
		// A double-click is its second click (`detail` 2: the finder track).
		fireEvent.click(clock(), { detail: 2 });
		expect(dateAndTimeOpen()).toBe(false);
	});

	it("under a movable dialog an extension and the clock work as they do with none", () => {
		const { item, button, onClick } = setUp("text");
		expect(item.classList.contains("disabled")).toBe(false);
		expect(button.disabled).toBe(false);
		fireEvent.click(button);
		expect(onClick).toHaveBeenCalledTimes(1);
		// A double-click is its second click (`detail` 2: the finder track).
		fireEvent.click(clock(), { detail: 2 });
		expect(dateAndTimeOpen()).toBe(true);
	});
});
