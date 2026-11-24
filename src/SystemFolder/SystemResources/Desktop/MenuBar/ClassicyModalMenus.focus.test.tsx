import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useMemo } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { AppleGuide } from "@/SystemFolder/Extensions/AppleGuide/AppleGuide";
import {
	APPLE_GUIDE_APP_ID,
	APPLE_GUIDE_SHOW_TOPIC_EVENT,
} from "@/SystemFolder/Extensions/AppleGuide/AppleGuideContext";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { ClassicyDesktopMenuBar } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar";
import { KEYBOARD_SHORTCUTS_TOPIC_ID } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyStandardHelpMenu";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import {
	ClassicyFloatingLayer,
	ClassicyFloatingLayerProvider,
} from "@/SystemFolder/SystemResources/Window/ClassicyFloatingLayer";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { ClassicyWindowMenuBar } from "@/SystemFolder/SystemResources/Window/ClassicyWindowMenuBar";

// RI-1 of the feature-review integration's shell items (re-review 1): once a
// dimmed title of the bar, raised over an alert, was pressed open and shut,
// the title held the browser's focus, so Return and Escape no longer reached
// the alert's own handlers. Mac OS 8.1 (observed on Infinite Mac, the
// Finder's Page Setup alert): the menus never take the keyboard from a
// dialog; with a menu down, Return and Escape do nothing and the menu stays
// down; once it is shut, Return answers the alert. user-event moves the
// focus on a mouse-down as a browser does, unless the mouse-down's default
// is prevented.

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

const ok = vi.fn();
const cancel = vi.fn();
const pick = vi.fn();

type Modal = "alert" | "movable";

const fileMenu: ClassicyMenuItem[] = [
	{
		id: "Calc_file",
		title: "File",
		menuChildren: [{ id: "Calc_new", title: "New", onClickFunc: pick }],
	},
];

const Calc = ({ modal }: { modal?: Modal }) => {
	const appMenu = useMemo(() => fileMenu, []);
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
			{modal && (
				<ClassicyAlert
					id="ask"
					appId="Calc.app"
					alertType="caution"
					label="Go on?"
					movable={modal === "movable"}
					buttons={[
						{ id: "cancel", label: "Cancel", role: "cancel", onClick: cancel },
						{ id: "ok", label: "OK", role: "default", onClick: ok },
					]}
				/>
			)}
		</ClassicyApp>
	);
};

const Desk = ({ modal }: { modal?: Modal }) => (
	<ClassicyFloatingLayerProvider>
		<ClassicyDesktopMenuBar />
		<Calc modal={modal} />
		<AppleGuide />
		<ClassicyFloatingLayer />
	</ClassicyFloatingLayerProvider>
);

const title = (id: string) =>
	(document.getElementById(id) as HTMLElement).querySelector(
		":scope > p",
	) as HTMLElement;
const isOpen = (id: string) =>
	(document.getElementById(id) as HTMLElement).classList.contains("open");
const okButton = () =>
	[
		...document.querySelectorAll<HTMLButtonElement>(".classicyAlert button"),
	].find((b) => b.textContent === "OK") as HTMLButtonElement;

const launch = () =>
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: "Calc.app", name: "Calc", icon: "" },
		});
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: APPLE_GUIDE_APP_ID, name: "Apple Guide", icon: "" },
		});
	});

describe("RI-1: the keyboard stays the modal's while the bar is used", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
		ok.mockClear();
		cancel.mockClear();
		pick.mockClear();
	});

	it.each<Modal>([
		"alert",
		"movable",
	])("under %s, a dimmed title pressed open and shut leaves Return answering the default button", async (modal) => {
		const user = userEvent.setup();
		launch();
		render(<Desk modal={modal} />);
		expect(document.activeElement).toBe(okButton());
		await user.click(title("Calc_file"));
		expect(isOpen("Calc_file")).toBe(true);
		expect(document.activeElement).toBe(okButton());
		await user.click(title("Calc_file"));
		expect(isOpen("Calc_file")).toBe(false);
		expect(document.activeElement).toBe(okButton());
		await user.keyboard("{Enter}");
		expect(ok).toHaveBeenCalledTimes(1);
		expect(cancel).not.toHaveBeenCalled();
	});

	it.each<Modal>([
		"alert",
		"movable",
	])("under %s, a dimmed title pressed open and shut leaves Escape answering the cancel button", async (modal) => {
		const user = userEvent.setup();
		launch();
		render(<Desk modal={modal} />);
		await user.click(title("Calc_file"));
		await user.click(title("Calc_file"));
		await user.keyboard("{Escape}");
		expect(cancel).toHaveBeenCalledTimes(1);
		expect(ok).not.toHaveBeenCalled();
	});

	it("with a menu down over the alert, Return and Escape do nothing and the menu stays down, as 8.1's", async () => {
		const user = userEvent.setup();
		launch();
		render(<Desk modal="alert" />);
		await user.click(title("Calc_file"));
		await user.keyboard("{Enter}");
		await user.keyboard("{Escape}");
		await user.keyboard(" ");
		expect(ok).not.toHaveBeenCalled();
		expect(cancel).not.toHaveBeenCalled();
		expect(isOpen("Calc_file")).toBe(true);
		// Shut, the keys are the alert's again.
		await user.click(title("Calc_file"));
		await user.keyboard("{Enter}");
		expect(ok).toHaveBeenCalledTimes(1);
	});

	it("with no modal up, a press on a title still takes the focus as before", async () => {
		const user = userEvent.setup();
		launch();
		render(<Desk />);
		await user.click(title("Calc_file"));
		expect(document.activeElement).toBe(document.getElementById("Calc_file"));
	});

	it("a press on Apple Guide's window over an alert pages the guide and leaves Return answering the alert", async () => {
		const user = userEvent.setup();
		launch();
		const view = render(<Desk />);
		act(() => {
			dispatch({
				type: APPLE_GUIDE_SHOW_TOPIC_EVENT,
				app: { id: APPLE_GUIDE_APP_ID },
				topicId: KEYBOARD_SHORTCUTS_TOPIC_ID,
			});
		});
		view.rerender(<Desk modal="alert" />);
		expect(document.activeElement).toBe(okButton());
		const guide = document.getElementById(
			`${APPLE_GUIDE_APP_ID}_apple_guide_${KEYBOARD_SHORTCUTS_TOPIC_ID}`,
		) as HTMLElement;
		const pageOf = () =>
			(
				useAppManager.getState().System.Manager.Applications.apps[
					APPLE_GUIDE_APP_ID
				].data as { pages?: Record<string, number> }
			).pages?.[KEYBOARD_SHORTCUTS_TOPIC_ID];
		expect(pageOf()).toBe(0);
		const next = [...guide.querySelectorAll<HTMLButtonElement>("button")].find(
			(b) => !b.disabled && /next/i.test(b.getAttribute("aria-label") ?? ""),
		) as HTMLButtonElement;
		await user.click(next);
		expect(pageOf()).toBe(1);
		expect(document.activeElement).toBe(okButton());
		await user.keyboard("{Enter}");
		expect(ok).toHaveBeenCalledTimes(1);
	});

	it("a window's own bar drawn outside its window (a host's) leaves the keyboard in the modal too", async () => {
		const user = userEvent.setup();
		launch();
		render(
			<>
				<ClassicyWindowMenuBar
					appId="Calc.app"
					windowId="doc"
					menuItems={fileMenu}
				/>
				<Calc modal="alert" />
			</>,
		);
		const own = document.querySelector(
			".classicyWindowMenuBar #Calc_file > p",
		) as HTMLElement;
		await user.click(own);
		await user.click(own);
		expect(document.activeElement).toBe(okButton());
		await user.keyboard("{Enter}");
		expect(ok).toHaveBeenCalledTimes(1);
	});
});
