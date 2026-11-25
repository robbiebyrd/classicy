// The first click in a window that is not the active one only brings it
// forward (ClassicyWindowFirstClick.internal.ts; HIG7 p.139). Mac OS 8.1 and
// 8.5: Note Pad reading "abcdefghijklmnop", the Finder brought forward, one
// click in Note Pad's text after "abc": the window came forward with its
// insertion point still at the end, and "x" typed next went there
// ("abcdefghijklmnopx"). Against the real store and reducers, with
// user-event, which places no caret and moves no focus for a press whose
// default is prevented, as a browser does.
import { act } from "@testing-library/react";
import { type FC, useRef } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, userEvent } from "@/__tests__/test-utils";
import { Calculator } from "@/SystemFolder/Calculator/Calculator";
import { CALCULATOR_APP_ID } from "@/SystemFolder/Calculator/CalculatorManifest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { frontAppIdOf } from "@/SystemFolder/ControlPanels/AppManager/ClassicyFrontAppId";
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
