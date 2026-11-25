import { act, fireEvent, render } from "@testing-library/react";
import { useMemo } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppleGuideTopic } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import "@/SystemFolder/Extensions/AppleGuide/AppleGuideKeyboardShortcuts";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { useClassicyEditMenu } from "@/SystemFolder/SystemResources/App/ClassicyAppMenuHooks";
import { ClassicyDesktopMenuBar } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar";
import {
	classicyAppMenusUnderModal,
	dimClassicyMenuItems,
} from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyModalMenus";
import { KEYBOARD_SHORTCUTS_TOPIC_ID } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyStandardHelpMenu";
import {
	ClassicyMenu,
	type ClassicyMenuItem,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyMenuProvider } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuProvider";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

// Found during the feature-review integration (integration F): while a modal
// alert or dialog was up the bar emptied the front app's menus, and the
// Keyboard Shortcuts topic said the app "has no keyboard equivalents". Mac OS
// keeps every title, dimmed, and a dimmed menu still pulls down (HIGOS7 1995
// p. 54); what stays usable follows HIGOS7 pp. 187 and 191 (Figures 6-11 and
// 6-15) and Mac OS 8.1 as observed on Infinite Mac: under the Finder's Empty
// Trash alert and Stickies' Standard File box (fixed) the Apple and
// Application menus are dimmed, Help keeps its title with About Help dimmed,
// and a box with a text field keeps Edit's Cut, Copy and Paste; under the
// Finder's View Options (movable) only About This Computer is dimmed beside
// the app's own menus.

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

const quit = vi.fn();

type Dialog =
	| "none"
	| "alert"
	| "movableAlert"
	| "textDialog"
	| "fixedTextDialog";

/** An app with a document window (File, Edit) and, on demand, a modal. */
const Calc = ({ dialog }: { dialog: Dialog }) => {
	const edit = useClassicyEditMenu("Calc");
	const appMenu = useMemo<ClassicyMenuItem[]>(
		() => [
			{
				id: "Calc_file",
				title: "File",
				menuChildren: [
					{
						id: "Calc_quit",
						title: "Quit",
						keyboardShortcut: "⌥Q",
						onClickFunc: quit,
					},
				],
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
				>
					<p>Stop.</p>
				</ClassicyWindow>
			)}
			{dialog === "movableAlert" && (
				<ClassicyAlert
					id="movable-alert"
					appId="Calc.app"
					movable={true}
					alertType="stop"
					label="The startup disk cannot be removed."
					playSound={false}
				/>
			)}
			{(dialog === "textDialog" || dialog === "fixedTextDialog") && (
				<ClassicyWindow
					id="ask"
					appId="Calc.app"
					title="Ask"
					modal={true}
					movable={dialog === "textDialog"}
					closable={false}
					initialSize={[200, 100]}
					initialPosition={[50, 80]}
				>
					<input aria-label="Name" />
				</ClassicyWindow>
			)}
		</ClassicyApp>
	);
};

const Desk = ({ dialog }: { dialog: Dialog }) => (
	<>
		<ClassicyDesktopMenuBar />
		<Calc dialog={dialog} />
	</>
);

const li = (id: string) => document.getElementById(id) as HTMLElement;
const dimmed = (id: string) => li(id)?.classList.contains("disabled");
const appMenuInStore = () =>
	useAppManager.getState().System.Manager.Desktop.appMenu;
const optionQ = () =>
	fireEvent.keyDown(document, { key: "q", code: "KeyQ", altKey: true });

/** Clicks a bar title and returns whether each of its items is dimmed. */
const openTitle = (id: string): Record<string, boolean> => {
	fireEvent.click(li(id).querySelector(":scope > p") as HTMLElement);
	const items = [
		...li(id).querySelectorAll(
			":scope > .classicyMenuWrapper > ul > li.classicyMenuItem",
		),
	];
	const out = Object.fromEntries(
		items.map((item) => [item.id, item.classList.contains("disabled")]),
	);
	fireEvent.mouseDown(document.body);
	return out;
};

const launch = (dialog: Dialog) => {
	const view = render(<Desk dialog="none" />);
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: "Calc.app", name: "Calc", icon: "" },
		});
		dispatch({ type: "ClassicyAppFocus", app: { id: "Calc.app" } });
	});
	const before = appMenuInStore();
	view.rerender(<Desk dialog={dialog} />);
	return { view, before };
};

describe("the menu bar under a modal", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
		quit.mockClear();
	});

	it("keeps the front app's menus, dimmed, under an alert, and its chords do nothing", () => {
		const { view, before } = launch("alert");
		expect(before?.map((m) => m.id)).toEqual(["Calc_file", "Calc_edit"]);
		// The store keeps the app's menus: the alert publishes none of its own.
		expect(appMenuInStore()).toBe(before);
		expect(dimmed("Calc_file")).toBe(true);
		expect(dimmed("Calc_edit")).toBe(true);
		optionQ();
		expect(quit).not.toHaveBeenCalled();

		// Gone, the alert leaves the bar as it was.
		view.rerender(<Desk dialog="none" />);
		expect(dimmed("Calc_file")).toBe(false);
		expect(dimmed("Calc_edit")).toBe(false);
		optionQ();
		expect(quit).toHaveBeenCalledTimes(1);
	});

	// Fix round 1, M-2: the chord is consumed, so the browser's own binding
	// for the keys never runs (8.1's ⌘N did nothing under an alert).
	it("consumes a dimmed item's chord under an alert: nothing runs, the browser's binding included", () => {
		launch("alert");
		const keydown = new KeyboardEvent("keydown", {
			key: "q",
			code: "KeyQ",
			altKey: true,
			bubbles: true,
			cancelable: true,
		});
		document.dispatchEvent(keydown);
		expect(keydown.defaultPrevented).toBe(true);
		expect(quit).not.toHaveBeenCalled();
	});

	it("pulls down a dimmed title to show its dimmed items", () => {
		launch("textDialog");
		expect(openTitle("Calc_file")).toEqual({ Calc_quit: true });
	});

	it("under an alert dims the Apple and Application menus, and leaves Help's title with only the balloon toggle", () => {
		launch("alert");
		expect(dimmed("apple-menu")).toBe(true);
		expect(dimmed("app-switcher")).toBe(true);
		expect(dimmed("help-menu")).toBe(false);
		expect(openTitle("help-menu")).toEqual({
			"help-about-balloon": true,
			"help-toggle-balloons": false,
			"help-keyboard-shortcuts": true,
		});
	});

	// Mac OS 8.5 under the Finder's movable alert (Page Setup's "no
	// printer", Infinite Mac): the Apple title and every Apple item dimmed,
	// the app's menus dimmed, the Application menu enabled, Help keeping its
	// balloon toggle alone; the fixed-modal rule but for the Application
	// menu.
	it("under a movable alert box dims the Apple menu and Help's items but the balloon toggle, and leaves the Application menu enabled", () => {
		launch("movableAlert");
		expect(dimmed("Calc_file")).toBe(true);
		expect(dimmed("Calc_edit")).toBe(true);
		expect(dimmed("apple-menu")).toBe(true);
		expect(Object.values(openTitle("apple-menu")).every(Boolean)).toBe(true);
		expect(dimmed("app-switcher")).toBe(false);
		expect(dimmed("help-menu")).toBe(false);
		expect(openTitle("help-menu")).toEqual({
			"help-about-balloon": true,
			"help-toggle-balloons": false,
			"help-keyboard-shortcuts": true,
		});
	});

	it("under a movable dialog with a text field keeps Edit's Cut, Copy and Paste, the Apple menu but its About, the Application and Help menus", () => {
		const { view } = launch("none");
		const appleBefore = Object.entries(openTitle("apple-menu"));
		view.rerender(<Desk dialog="textDialog" />);
		expect(dimmed("Calc_file")).toBe(true);
		expect(dimmed("Calc_edit")).toBe(false);
		expect(openTitle("Calc_edit")).toEqual({
			Calc_undo: true,
			Calc_cut: false,
			Calc_copy: false,
			Calc_paste: false,
			Calc_clear: true,
			Calc_select_all: true,
		});
		expect(dimmed("apple-menu")).toBe(false);
		// The About item dimmed, every other item as it was with no modal.
		const apple = Object.entries(openTitle("apple-menu"));
		expect(apple[0]).toEqual([appleBefore[0][0], true]);
		expect(apple.slice(1)).toEqual(appleBefore.slice(1));
		expect(dimmed("app-switcher")).toBe(false);
		expect(openTitle("help-menu")["help-about-balloon"]).toBe(false);
	});

	it("under a fixed dialog with a text field keeps Edit's clipboard but dims the Apple and Application menus", () => {
		launch("fixedTextDialog");
		expect(dimmed("Calc_file")).toBe(true);
		expect(dimmed("Calc_edit")).toBe(false);
		expect(dimmed("apple-menu")).toBe(true);
		expect(dimmed("app-switcher")).toBe(true);
	});

	it("keeps the front app's menus under an extension's menuless dialog", () => {
		const { before } = launch("none");
		const ext = render(
			<ClassicyApp id="Ext.app" name="Ext" icon="" extension={true}>
				<ClassicyWindow
					id="ext_dialog"
					appId="Ext.app"
					modal={true}
					type="error"
					closable={false}
					initialSize={[200, 100]}
					initialPosition={[50, 80]}
				>
					<p>Extension says.</p>
				</ClassicyWindow>
			</ClassicyApp>,
		);
		expect(appMenuInStore()).toBe(before);
		expect(dimmed("Calc_file")).toBe(true);
		ext.unmount();
		expect(dimmed("Calc_file")).toBe(false);
	});

	it("the Keyboard Shortcuts topic keeps listing the front app's equivalents under a modal", () => {
		launch("alert");
		const topic = getAppleGuideTopic(KEYBOARD_SHORTCUTS_TOPIC_ID);
		// The topic's live pages (`usePages`): three on why, then the front
		// application's, on as many panels as its list needs, then the
		// system's ("In every application:").
		const usePages = topic?.usePages;
		if (!usePages) throw new Error("the topic has no live pages");
		const AllPages = () => (
			<div>
				{usePages().map((body, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: positional pages
					<section key={index}>{body}</section>
				))}
			</div>
		);
		const { container } = render(<AllPages />);
		const sections = [...container.querySelectorAll("section")];
		const system = sections.findIndex((s) =>
			s.textContent?.startsWith("In every application:"),
		);
		const front = sections
			.slice(3, system)
			.map((s) => s.textContent)
			.join("\n");
		expect(front).toContain("Quit");
		expect(front).not.toContain("has no keyboard equivalents");
	});
});

describe("ClassicyModalMenus helpers", () => {
	const menus: ClassicyMenuItem[] = [
		{
			id: "f",
			title: "File",
			menuChildren: [
				{ id: "open", title: "Open", keyboardShortcut: "⌥O", icon: "/i.png" },
				{ id: "spacer" },
				{
					id: "sub",
					title: "Recent",
					menuChildren: [{ id: "r1", title: "One" }],
				},
			],
		},
		{
			id: "e",
			title: "Edit",
			menuChildren: [
				{ id: "cut", title: "Cut", keyboardShortcut: "⌘X" },
				{ id: "paste", title: "Paste", disabled: true },
				{ id: "prefs", title: "Preferences…" },
			],
		},
	];

	it("dims every item at every depth and leaves dividers alone", () => {
		const [file] = dimClassicyMenuItems(menus);
		expect(file.disabled).toBe(true);
		expect(file.menuChildren?.[0].disabled).toBe(true);
		// Its icon is drawn dimmed by the package's rule; a title without
		// an image or icon gets no such flag.
		expect(file.menuChildren?.[0].imageDimmed).toBe(true);
		expect(file.imageDimmed).toBeUndefined();
		expect(file.menuChildren?.[1]).toEqual({ id: "spacer" });
		expect(file.menuChildren?.[2].menuChildren?.[0].disabled).toBe(true);
	});

	it("keeps Edit's clipboard commands as the app set them only with a text field", () => {
		const [, edit] = classicyAppMenusUnderModal(menus, {
			fixed: true,
			editsText: true,
		});
		expect(edit.disabled).toBeUndefined();
		expect(edit.menuChildren?.map((c) => c.disabled)).toEqual([
			undefined,
			true,
			true,
		]);
		const [, editNoText] = classicyAppMenusUnderModal(menus, {
			fixed: false,
			editsText: false,
		});
		expect(editNoText.disabled).toBe(true);
	});
});

describe("ClassicyMenu menuBar", () => {
	const items: ClassicyMenuItem[] = [
		{
			id: "t",
			title: "Title",
			disabled: true,
			menuChildren: [{ id: "t_item", title: "Item", disabled: true }],
		},
	];

	it("a dimmed title pulls down its menu; a dimmed item of another list does not open", () => {
		const titles = render(
			<ClassicyMenuProvider>
				<ClassicyMenu name="bar" menuItems={items} menuBar />
			</ClassicyMenuProvider>,
		);
		fireEvent.click(li("t").querySelector(":scope > p") as HTMLElement);
		expect(li("t").classList.contains("open")).toBe(true);
		titles.unmount();

		render(
			<ClassicyMenuProvider>
				<ClassicyMenu name="list" menuItems={items} />
			</ClassicyMenuProvider>,
		);
		fireEvent.click(li("t").querySelector(":scope > p") as HTMLElement);
		expect(li("t").classList.contains("open")).toBe(false);
	});
});
