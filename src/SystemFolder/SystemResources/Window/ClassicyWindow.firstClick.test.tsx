// The first click in a window that is not the active one only brings it
// forward (ClassicyWindowFirstClick.internal.ts; HIG7 p.139). Mac OS 8.1 and
// 8.5: Note Pad reading "abcdefghijklmnop", the Finder brought forward, one
// click in Note Pad's text after "abc": the window came forward with its
// insertion point still at the end, and "x" typed next went there
// ("abcdefghijklmnopx"). Against the real store and reducers, with
// user-event, which places no caret and moves no focus for a press whose
// default is prevented, as a browser does.
import { act } from "@testing-library/react";
import type React from "react";
import { type FC, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, userEvent, within } from "@/__tests__/test-utils";
import {
	registerClassicyAppearancePackage,
	unregisterClassicyAppearancePackage,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { Calculator } from "@/SystemFolder/Calculator/Calculator";
import { CALCULATOR_APP_ID } from "@/SystemFolder/Calculator/CalculatorManifest";
import { getTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { frontAppIdOf } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontAppId";
import { registerClassicySoundPack } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundPacks";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const NOTES = "Notes.app";
const apps = () => useAppManager.getState().System.Manager.Applications;
const notesWindow = (id = "notes") => getAppWindow(apps().apps[NOTES], id);

const pressed = vi.fn();
const palettePressed = vi.fn();
const iconPressed = vi.fn();

/** Notes: a document window with a text, a button, an icon and a palette. */
const Notes: FC = () => {
	const icon = useRef<HTMLButtonElement>(null);
	return (
		<ClassicyApp id={NOTES} name="Notes" icon="">
			<ClassicyWindow
				id="notes"
				appId={NOTES}
				title="Notes"
				appMenu={[{ id: "file", title: "File" }]}
				initialSize={[200, 200]}
				initialPosition={[400, 300]}
				clickThrough=".testIcon"
			>
				<textarea aria-label="Note" defaultValue="" />
				<button type="button" onClick={pressed}>
					Press
				</button>
				<button
					ref={icon}
					type="button"
					className="testIcon"
					onMouseDown={iconPressed}
				>
					Icon
				</button>
			</ClassicyWindow>
		</ClassicyApp>
	);
};

const TOOLS = "Tools.app";

/** An extension's floating palette (Apple Guide's kind of window). */
const Tools: FC = () => (
	<ClassicyApp id={TOOLS} name="Tools" icon="" extension>
		<ClassicyWindow
			id="palette"
			appId={TOOLS}
			title="Tools"
			windowType="utility"
			initialSize={[100, 100]}
			initialPosition={[100, 100]}
		>
			<button type="button" onClick={palettePressed}>
				Tool
			</button>
		</ClassicyWindow>
	</ClassicyApp>
);

/** Calculator, and Notes in front with "ab" typed into its text. */
const mount = async () => {
	const user = userEvent.setup();
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: CALCULATOR_APP_ID, name: "Calculator", icon: "" },
		});
	});
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: TOOLS, name: "Tools", icon: "" },
		});
	});
	const view = render(
		<>
			<Calculator />
			<Tools />
			<Notes />
		</>,
	);
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: NOTES, name: "Notes", icon: "" },
		});
	});
	const note = view.getByLabelText("Note") as HTMLTextAreaElement;
	// Notes' window in front (a press on its title bar brings it forward).
	fireEvent.mouseDown(
		notesRoot().querySelector(".classicyWindowTitle") as HTMLElement,
	);
	fireEvent.mouseUp(notesRoot());
	expect(notesWindow()?.focused).toBe(true);
	expect(frontAppIdOf(apps())).toBe(NOTES);
	await user.click(note);
	await user.keyboard("ab");
	expect(note.value).toBe("ab");
	expect(note.selectionStart).toBe(2);
	return { ...view, user, note };
};

/** Calculator comes forward: Notes' windows are inactive. */
const calculatorInFront = () =>
	act(() => {
		dispatch({ type: "ClassicyAppFocus", app: { id: CALCULATOR_APP_ID } });
	});

const notesRoot = () =>
	document.getElementById(`${NOTES}_notes`) as HTMLElement;

describe("the first click in an inactive window", () => {
	beforeEach(() => {
		localStorage.clear();
		useAppManager.setState(DefaultAppManagerState, true);
		(document.activeElement as HTMLElement | null)?.blur?.();
		pressed.mockClear();
		palettePressed.mockClear();
		iconPressed.mockClear();
	});

	it("brings the window forward with its insertion point where it was, and the next key goes there", async () => {
		const { user, note } = await mount();
		calculatorInFront();
		expect(frontAppIdOf(apps())).toBe(CALCULATOR_APP_ID);
		expect(document.activeElement).not.toBe(note);

		// One click at the start of the text.
		await user.pointer({ keys: "[MouseLeft]", target: note, offset: 0 });

		expect(frontAppIdOf(apps())).toBe(NOTES);
		expect(notesWindow()?.focused).toBe(true);
		expect(document.activeElement).toBe(note);
		expect([note.selectionStart, note.selectionEnd]).toEqual([2, 2]);
		await user.keyboard("x");
		expect(note.value).toBe("abx");

		// The window active, the next click places the caret.
		await user.pointer({ keys: "[MouseLeft]", target: note, offset: 0 });
		await user.keyboard("y");
		expect(note.value).toBe("yabx");
	});

	it("presses no button: the window comes forward, and only the second click presses it", async () => {
		const view = await mount();
		calculatorInFront();

		await view.user.click(view.getByText("Press"));
		expect(pressed).not.toHaveBeenCalled();
		expect(notesWindow()?.focused).toBe(true);

		await view.user.click(view.getByText("Press"));
		expect(pressed).toHaveBeenCalledTimes(1);
	});

	it("comes forward at the press, before its release", async () => {
		const view = await mount();
		calculatorInFront();

		await view.user.pointer({
			keys: "[MouseLeft>]",
			target: view.getByText("Press"),
		});
		expect(frontAppIdOf(apps())).toBe(NOTES);
		expect(notesWindow()?.focused).toBe(true);
		await view.user.pointer({ keys: "[/MouseLeft]" });
		expect(pressed).not.toHaveBeenCalled();
	});

	it("is heard by the page as a press on the window itself, so a menu open elsewhere closes", async () => {
		const view = await mount();
		calculatorInFront();
		const heard: (EventTarget | null)[] = [];
		const listen = (event: MouseEvent) => heard.push(event.target);
		document.addEventListener("mousedown", listen);
		try {
			await view.user.click(view.getByText("Press"));
		} finally {
			document.removeEventListener("mousedown", listen);
		}
		expect(heard).toContain(notesRoot());
		expect(heard).not.toContain(view.getByText("Press"));
	});

	it("lets the title bar drag on the first press, the window forward at the press", async () => {
		const view = await mount();
		calculatorInFront();
		const title = notesRoot().querySelector(
			".classicyWindowTitle",
		) as HTMLElement;

		fireEvent.mouseDown(title, { clientX: 450, clientY: 305 });
		expect(notesWindow()?.focused).toBe(true);
		expect(frontAppIdOf(apps())).toBe(NOTES);
		fireEvent.mouseMove(document.body, { clientX: 470, clientY: 345 });
		fireEvent.mouseUp(document.body, { clientX: 470, clientY: 345 });
		// It moved (jsdom lays the window at the page's corner, so the
		// press's place in it is the pointer's: (20, 40) after the travel).
		expect(notesWindow()?.position).toEqual([20, 40]);
		expect(view.getByLabelText("Note")).toBeTruthy();
	});

	it("acts on what `clickThrough` selects as well (the Finder's icons)", async () => {
		const view = await mount();
		calculatorInFront();

		await view.user.click(view.getByText("Icon"));
		expect(iconPressed).toHaveBeenCalledTimes(1);
		expect(notesWindow()?.focused).toBe(true);
	});

	it("leaves a right press alone: the contextual-menu click", async () => {
		const view = await mount();
		calculatorInFront();
		const button = view.getByText("Press");
		const heard: number[] = [];
		button.addEventListener("mousedown", (event) => heard.push(event.button));
		await view.user.pointer({ keys: "[MouseRight]", target: button });
		expect(heard).toEqual([2]);
	});

	it("leaves a floating window's controls alone: they act on the first click", async () => {
		const view = await mount();
		calculatorInFront();

		await view.user.click(view.getByText("Tool"));
		expect(palettePressed).toHaveBeenCalledTimes(1);
	});

	it("leaves the active window alone", async () => {
		const view = await mount();
		await view.user.click(view.getByText("Press"));
		expect(pressed).toHaveBeenCalledTimes(1);
	});
});

// Each rule of the first click on its own (the window-core report, round 4):
// every test fails with its rule's code removed.
const EDIT = "Edit.app";
const GUIDE = "Guide.app";
const editWindow = (id: string) => getAppWindow(apps().apps[EDIT], id);
const editPressed = vi.fn();
const toolPressed = vi.fn();
const guidePressed = vi.fn();
const modalPressed = vi.fn();
const pointerHeard = vi.fn();
const controlHeard = vi.fn();

/**
 * Edit: an ordinary application's document window (a button, a slider-like
 * grip that listens for pointer presses, a checkbox) and its own utility
 * palette beside it, as HyperCard's tools palette is.
 */
const Edit: FC<{ withModal?: boolean }> = ({ withModal }) => (
	<ClassicyApp id={EDIT} name="Edit" icon="">
		<ClassicyWindow
			id="doc"
			appId={EDIT}
			title="Doc"
			appMenu={[
				{
					id: "edit_file",
					title: "File",
					menuChildren: [{ id: "edit_new", title: "New" }],
				},
			]}
			initialSize={[200, 200]}
			initialPosition={[400, 300]}
		>
			<button type="button" onClick={editPressed}>
				Press
			</button>
			<button
				type="button"
				onPointerDown={pointerHeard}
				onMouseDown={(event) => {
					if (event.ctrlKey) controlHeard();
				}}
			>
				Grip
			</button>
			<input type="checkbox" aria-label="Check" />
		</ClassicyWindow>
		<ClassicyWindow
			id="tools"
			appId={EDIT}
			title="Tools"
			windowType="utility"
			appMenu={[{ id: "edit_file", title: "File" }]}
			initialSize={[100, 100]}
			initialPosition={[100, 100]}
		>
			<button type="button" onClick={toolPressed}>
				Tool
			</button>
		</ClassicyWindow>
		{withModal && (
			<ClassicyWindow
				id="dialog"
				appId={EDIT}
				title="Dialog"
				modal
				initialSize={[150, 100]}
				initialPosition={[50, 50]}
			>
				<button type="button" onClick={modalPressed}>
					Confirm
				</button>
			</ClassicyWindow>
		)}
	</ClassicyApp>
);

/** An extension's floating document window: menuless, not a utility. */
const Guide: FC = () => (
	<ClassicyApp id={GUIDE} name="Guide" icon="" extension>
		<ClassicyWindow
			id="guide"
			appId={GUIDE}
			title="Guide"
			initialSize={[100, 100]}
			initialPosition={[300, 100]}
		>
			<button type="button" onClick={guidePressed}>
				Topic
			</button>
		</ClassicyWindow>
	</ClassicyApp>
);

const editRoot = (id = "doc") =>
	document.getElementById(`${EDIT}_${id}`) as HTMLElement;

/** Calculator, the Guide and Edit, Edit's document window in front. */
const mountEdit = async ({
	withModal = false,
	onContainerClick,
}: {
	withModal?: boolean;
	onContainerClick?: (event: React.MouseEvent) => void;
} = {}) => {
	const user = userEvent.setup();
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: CALCULATOR_APP_ID, name: "Calculator", icon: "" },
		});
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: GUIDE, name: "Guide", icon: "" },
		});
	});
	const view = render(
		// biome-ignore lint/a11y/useKeyWithClickEvents: a test's container
		// biome-ignore lint/a11y/noStaticElementInteractions: a test's container
		<div onClick={onContainerClick}>
			<Calculator />
			<Guide />
			<Edit withModal={withModal} />
		</div>,
	);
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: EDIT, name: "Edit", icon: "" },
		});
	});
	if (!withModal) {
		fireEvent.mouseDown(
			editRoot().querySelector(".classicyWindowTitle") as HTMLElement,
		);
		fireEvent.mouseUp(editRoot());
		expect(editWindow("doc")?.focused).toBe(true);
	}
	expect(frontAppIdOf(apps())).toBe(EDIT);
	return { ...view, user };
};

/** A taken press on `target`, let go outside the window. */
const pressAndLetGoOutside = (target: HTMLElement) => {
	fireEvent.pointerDown(target, { button: 0 });
	fireEvent.mouseDown(target, { button: 0, detail: 1 });
	fireEvent.pointerUp(document.body, { button: 0 });
	fireEvent.mouseUp(document.body, { button: 0, detail: 1 });
	fireEvent.click(document.body, { button: 0, detail: 1 });
};

describe("the first click's rules, each alone", () => {
	beforeEach(() => {
		localStorage.clear();
		useAppManager.setState(DefaultAppManagerState, true);
		(document.activeElement as HTMLElement | null)?.blur?.();
		for (const fn of [
			editPressed,
			toolPressed,
			guidePressed,
			modalPressed,
			pointerHeard,
			controlHeard,
		])
			fn.mockClear();
	});

	it("lets an application's own utility palette act on the first click (HyperCard's tools)", async () => {
		const view = await mountEdit();
		expect(editWindow("tools")?.focused).toBeFalsy();
		await view.user.click(view.getByText("Tool"));
		expect(toolPressed).toHaveBeenCalledTimes(1);
	});

	it("lets a floating extension window that is no utility act on the first click", async () => {
		const view = await mountEdit();
		await view.user.click(view.getByText("Topic"));
		expect(guidePressed).toHaveBeenCalledTimes(1);
	});

	it("leaves a modal alone: its button acts on the first click", async () => {
		const view = await mountEdit({ withModal: true });
		calculatorInFront();
		await view.user.click(view.getByText("Confirm"));
		expect(modalPressed).toHaveBeenCalledTimes(1);
	});

	it("lets a Control press reach the contents (the contextual-menu click)", async () => {
		const view = await mountEdit();
		calculatorInFront();
		const grip = view.getByText("Grip");
		fireEvent.pointerDown(grip, { button: 0, ctrlKey: true });
		fireEvent.mouseDown(grip, { button: 0, ctrlKey: true });
		expect(controlHeard).toHaveBeenCalledTimes(1);
	});

	it("keeps the press's pointer events from the contents (a slider's)", async () => {
		const view = await mountEdit();
		calculatorInFront();
		await view.user.click(view.getByText("Grip"));
		expect(pointerHeard).not.toHaveBeenCalled();
		expect(editWindow("doc")?.focused).toBe(true);
	});

	it("is heard by the page as a click on the window's root, so the application's container takes it", async () => {
		const containerClick = vi.fn();
		const view = await mountEdit({ onContainerClick: containerClick });
		calculatorInFront();
		containerClick.mockClear();
		await view.user.click(view.getByText("Press"));
		expect(containerClick.mock.calls.map(([e]) => e.target)).toContain(
			editRoot(),
		);
		expect(editPressed).not.toHaveBeenCalled();
	});

	it("leaves a checkbox as it was: only the second click checks it", async () => {
		const view = await mountEdit();
		calculatorInFront();
		const box = view.getByLabelText("Check") as HTMLInputElement;
		await view.user.click(box);
		expect(box.checked).toBe(false);
		await view.user.click(box);
		expect(box.checked).toBe(true);
	});

	it("lets a frame edge drag on the first press", async () => {
		await mountEdit();
		calculatorInFront();
		const edge = editRoot().querySelector(
			".classicyWindowFrameEdge-left",
		) as HTMLElement;
		const before = editWindow("doc")?.position;
		fireEvent.mouseDown(edge, { button: 0, clientX: 2, clientY: 50 });
		fireEvent.mouseMove(document.body, { clientX: 22, clientY: 90 });
		fireEvent.mouseUp(document.body, { clientX: 22, clientY: 90 });
		expect(editWindow("doc")?.position).not.toEqual(before);
		expect(editWindow("doc")?.focused).toBe(true);
	});

	it("ends the take with the press: a press let go outside leaves the keyboard's next click acting", async () => {
		const view = await mountEdit();
		calculatorInFront();
		const button = view.getByText("Press");
		pressAndLetGoOutside(button);
		expect(editWindow("doc")?.focused).toBe(true);
		expect(frontAppIdOf(apps())).toBe(EDIT);
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 0));
		});
		button.focus();
		await view.user.keyboard(" ");
		expect(editPressed).toHaveBeenCalledTimes(1);
	});

	it("ends the take with the press: a press let go outside leaves the next release in the window heard (a drop)", async () => {
		const view = await mountEdit();
		calculatorInFront();
		const button = view.getByText("Press");
		pressAndLetGoOutside(button);
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 0));
		});
		const released = vi.fn();
		button.addEventListener("mouseup", released);
		// A press begun outside the window (an icon dragged from the
		// desktop), let go over the button.
		fireEvent.mouseDown(document.body, { button: 0, detail: 1 });
		fireEvent.mouseUp(button, { button: 0, detail: 1 });
		expect(released).toHaveBeenCalledTimes(1);
	});

	it("lets a script's click act at once, even while a press is being taken", async () => {
		const view = await mountEdit();
		calculatorInFront();
		const button = view.getByText("Press");
		pressAndLetGoOutside(button);
		// The same task as the release: no press's click.
		button.click();
		expect(editPressed).toHaveBeenCalledTimes(1);
	});

	it("ends the take at its pointer's pointercancel (a touch taken as a scroll)", async () => {
		const view = await mountEdit();
		calculatorInFront();
		const button = view.getByText("Press");
		fireEvent.pointerDown(button, { button: 0, pointerType: "touch" });
		fireEvent.pointerCancel(button, { pointerType: "touch" });
		// The window brought forward some other way, a press with no
		// pointerdown of its own (a script's) is judged as its own, never as
		// the cancelled one.
		act(() => {
			dispatch({
				type: "ClassicyWindowFocus",
				app: { id: EDIT },
				window: editWindow("doc"),
			});
		});
		expect(editWindow("doc")?.focused).toBe(true);
		expect(frontAppIdOf(apps())).toBe(EDIT);
		fireEvent.mouseDown(button, { button: 0, detail: 1 });
		fireEvent.mouseUp(button, { button: 0, detail: 1 });
		fireEvent.click(button, { button: 0, detail: 1 });
		expect(editPressed).toHaveBeenCalledTimes(1);
	});

	describe('with the menus in the window (menuBar.placement "window")', () => {
		const WINDOW_MENUS = "first-click-window-menus";
		beforeEach(() => {
			registerClassicySoundPack({
				id: WINDOW_MENUS,
				name: WINDOW_MENUS,
				src: ["menus.ogg"],
				sprite: {},
			});
			const theme = getTheme("default");
			registerClassicyAppearancePackage({
				id: WINDOW_MENUS,
				name: WINDOW_MENUS,
				css: "",
				defaults: {
					...theme,
					id: `${WINDOW_MENUS}-default`,
					package: WINDOW_MENUS,
					sound: { ...theme.sound, pack: WINDOW_MENUS },
				},
				layout: {
					...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
					menuBar: { placement: "window" },
				},
			});
			act(() => {
				useAppManager.setState((state) => {
					const next = structuredClone(state);
					next.System.Manager.Appearance.packageId = WINDOW_MENUS;
					return next;
				}, true);
			});
		});
		afterEach(() => {
			unregisterClassicyAppearancePackage(WINDOW_MENUS);
		});

		it("lets the window's own menu bar open its menu on the first press", async () => {
			const view = await mountEdit();
			calculatorInFront();
			const bar = editRoot().querySelector(
				'[data-classicy-part="window-menu-bar"]',
			) as HTMLElement;
			expect(bar).not.toBeNull();
			const title = within(bar).getByText("File");
			await view.user.click(title);
			expect(title.closest("li")).toHaveClass("open");
			expect(editWindow("doc")?.focused).toBe(true);
		});
	});
});
