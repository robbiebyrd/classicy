// A window's keyboard focus against the REAL store and reducers: every way
// a window becomes the active one again (a switch, the window in front
// closing, its application shown, a dialog over it going) returns the
// keyboard to the text it had, as Mac OS 8.1 returns the insertion point
// (observed on Infinite Mac with Note Pad; the window-core report).
import { act } from "@testing-library/react";
import { type FC, useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { render, userEvent } from "@/__tests__/test-utils";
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
const display = () =>
	document.getElementById("classicy-calculator-display")?.textContent;

/** Notes: a document window with a text field, and what a test adds. */
const Notes: FC<{ second?: boolean; dialog?: boolean }> = ({
	second = false,
	dialog = false,
}) => (
	<ClassicyApp id={NOTES} name="Notes" icon="">
		<ClassicyWindow
			id="notes"
			appId={NOTES}
			title="Notes"
			appMenu={[{ id: "file", title: "File" }]}
			initialSize={[200, 200]}
			initialPosition={[400, 300]}
		>
			<textarea aria-label="Note" />
		</ClassicyWindow>
		{second && (
			<ClassicyWindow
				id="other"
				appId={NOTES}
				title="Other"
				appMenu={[{ id: "file", title: "File" }]}
				initialSize={[200, 200]}
				initialPosition={[100, 100]}
			>
				<p>Another window</p>
			</ClassicyWindow>
		)}
		{dialog && (
			<ClassicyWindow
				id="ask"
				appId={NOTES}
				title="Ask"
				modal
				initialSize={[200, 100]}
				initialPosition={[300, 300]}
			>
				<button type="button">OK</button>
			</ClassicyWindow>
		)}
	</ClassicyApp>
);

/** Calculator behind, Notes in front with its text focused and "ab" typed. */
const mount = async (ui = <Notes />) => {
	const user = userEvent.setup();
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: CALCULATOR_APP_ID, name: "Calculator", icon: "" },
		});
	});
	const view = render(
		<>
			<Calculator />
			{ui}
		</>,
	);
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: NOTES, name: "Notes", icon: "" },
		});
	});
	const note = view.getByLabelText("Note") as HTMLTextAreaElement;
	await user.click(note);
	await user.keyboard("ab");
	expect(frontAppIdOf(apps())).toBe(NOTES);
	expect(notesWindow()?.focused).toBe(true);
	expect(note.value).toBe("ab");
	return { ...view, user, note };
};

const front = (id: string) =>
	act(() => {
		dispatch({ type: "ClassicyAppFocus", app: { id } });
	});

describe("a window keeps the keyboard focus it had when it comes forward again", () => {
	beforeEach(() => {
		localStorage.clear();
		useAppManager.setState(DefaultAppManagerState, true);
		(document.activeElement as HTMLElement | null)?.blur?.();
	});

	it("after a switch to another application and back, typing goes into the text again", async () => {
		const { user, note } = await mount();

		// The Application menu, the palette and the chord all switch this way.
		front(CALCULATOR_APP_ID);
		expect(frontAppIdOf(apps())).toBe(CALCULATOR_APP_ID);
		// The window left behind has given the keyboard up: these keys are
		// Calculator's.
		expect(document.activeElement).not.toBe(note);
		await user.keyboard("7+2{Enter}");
		expect(display()).toBe("9");
		expect(note.value).toBe("ab");

		front(NOTES);
		expect(notesWindow()?.focused).toBe(true);
		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it("after a click on its title bar from behind another application", async () => {
		const { user, note, container } = await mount();
		front(CALCULATOR_APP_ID);

		await user.click(
			container.querySelector(
				`[id="${NOTES}_notes"] .classicyWindowTitle`,
			) as HTMLElement,
		);

		expect(notesWindow()?.focused).toBe(true);
		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it("when the window in front of it closes", async () => {
		const Both: FC = () => {
			const [second, setSecond] = useState(false);
			return (
				<>
					<button type="button" onClick={() => setSecond(true)}>
						Open other
					</button>
					<Notes second={second} />
				</>
			);
		};
		const { user, note, getByText } = await mount(<Both />);
		// A second window of the same application opens in front.
		await user.click(getByText("Open other"));
		expect(notesWindow("other")?.focused).toBe(true);
		expect(notesWindow()?.focused).toBe(false);
		expect(document.activeElement).not.toBe(note);

		act(() => {
			dispatch({
				type: "ClassicyWindowClose",
				app: { id: NOTES },
				window: { id: "other" },
			});
		});

		expect(notesWindow()?.focused).toBe(true);
		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it("after a click on its zoom box, as after one on its title bar: a box takes no focus from the pointer", async () => {
		// Mac OS 8.1: a click on Note Pad's zoom box left the insertion point
		// in its text, and "c" typed next went there (the window-core report).
		const { user, note, container } = await mount();
		const box = (name: string) =>
			container.querySelector(
				`[id="${NOTES}_notes"] [aria-label="${name}"]`,
			) as HTMLElement;

		await user.click(box("Zoom"));
		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");

		// The collapse box's press keeps it too; while collapsed the window's
		// contents are out of sight and the browser gives their focus up,
		// and expanded it has the text back.
		await user.click(box("Collapse"));
		expect(notesWindow()?.collapsed).toBe(true);
		await user.click(box("Collapse"));
		expect(notesWindow()?.collapsed).toBe(false);
		expect(document.activeElement).toBe(note);
		await user.keyboard("d");
		expect(note.value).toBe("abcd");
	});

	it("when its application is hidden and shown again", async () => {
		const { user, note } = await mount();

		act(() => {
			dispatch({ type: "ClassicyAppHide", app: { id: NOTES } });
		});
		expect(apps().apps[NOTES].hidden).toBe(true);
		expect(document.activeElement).not.toBe(note);

		front(NOTES);
		expect(apps().apps[NOTES].hidden).toBeFalsy();
		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it("when a dialog over it goes: the dialog has the keyboard while it is up", async () => {
		const WithDialog: FC = () => {
			const [dialog, setDialog] = useState(false);
			return (
				<>
					<button type="button" onClick={() => setDialog((d) => !d)}>
						Toggle dialog
					</button>
					<Notes dialog={dialog} />
				</>
			);
		};
		const { user, note, getByText } = await mount(<WithDialog />);
		// The toggle is pressed without the pointer, so the focus stays put.
		act(() => getByText("Toggle dialog").click());
		expect(notesWindow()?.focused).toBe(false);
		// The window under the dialog has given the keyboard up, and the
		// dialog's focus trap takes it (jsdom lays nothing out, so the trap
		// finds no button to focus: the test does what a browser's does).
		expect(document.activeElement).not.toBe(note);
		const ok = getByText("OK");
		act(() => ok.focus());
		await user.keyboard("x");
		expect(note.value).toBe("ab");

		act(() => getByText("Toggle dialog").click());

		expect(notesWindow()?.focused).toBe(true);
		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});
});
