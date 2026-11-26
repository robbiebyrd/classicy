// A window's keyboard focus against the REAL store and reducers: every way
// a window becomes the active one again (a switch, the window in front
// closing, its application shown, a dialog over it going) returns the
// keyboard to the text it had, as Mac OS 8.1 returns the insertion point
// (observed on Infinite Mac with Note Pad; the window-core report).
import { act } from "@testing-library/react";
import { type FC, useState } from "react";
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
			<span>Find items</span>
			<button type="button" disabled>
				Fewer Choices
			</button>
			<p>Some words to select</p>
			<div data-testid="blank" />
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

		// The collapse box's press keeps it too, and a collapsed window still
		// takes typing (Mac OS 8.1: "d" typed into Note Pad while collapsed
		// was in its text when it was expanded): its contents are clipped,
		// not hidden, so the text keeps the DOM focus.
		await user.click(box("Collapse"));
		expect(notesWindow()?.collapsed).toBe(true);
		expect(document.activeElement).toBe(note);
		await user.keyboard("d");
		expect(note.value).toBe("abcd");
		await user.click(box("Collapse"));
		expect(notesWindow()?.collapsed).toBe(false);
		expect(document.activeElement).toBe(note);
		await user.keyboard("e");
		expect(note.value).toBe("abcde");
	});

	it("takes no focus from a press on its close box: the box is a keyboard stop only", async () => {
		const { user, note, container } = await mount();
		const close = container.querySelector(
			`[id="${NOTES}_notes"] [aria-label="Close"]`,
		) as HTMLElement;

		// Pressed and let go off the box: no click, the window stays open.
		await user.pointer({ keys: "[MouseLeft>]", target: close });
		expect(document.activeElement).toBe(note);
		await user.pointer({ keys: "[/MouseLeft]", target: document.body });

		expect(notesWindow()?.closed).toBeFalsy();
		await user.keyboard("c");
		expect(note.value).toBe("abc");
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

	// Mac OS 8.1, Find File: "ab" typed into its name field, a click on its
	// blank contents, "c", a click on the "Find items" label, "d": the field
	// read "abcd". Only a click in another field moves the insertion point.
	// In a page such a press gives the focus to the desktop's root or the
	// page, so the window takes it back when the press is let go.
	it.each([
		[
			"a static label",
			(view: ReturnType<typeof render>) => view.getByText("Find items"),
		],
		[
			"its blank contents",
			(view: ReturnType<typeof render>) => view.getByTestId("blank"),
		],
		// A disabled control hears no mousedown or mouseup (Chromium and
		// Firefox send only the pointer's), and the press still moves the
		// focus.
		[
			"a disabled button",
			(view: ReturnType<typeof render>) => view.getByText("Fewer Choices"),
		],
	])("keeps the keyboard in the text after a click on %s", async (_what, target) => {
		const view = await mount();
		const { user, note } = view;

		await user.click(target(view));

		expect(notesWindow()?.focused).toBe(true);
		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it("keeps it after a click that gave the focus to the desktop's root", async () => {
		const desktop = document.createElement("div");
		desktop.id = "classicyDesktop";
		desktop.className = "classicyDesktop";
		desktop.tabIndex = -1;
		document.body.append(desktop);
		try {
			const user = userEvent.setup();
			act(() => {
				dispatch({
					type: "ClassicyAppOpen",
					app: { id: NOTES, name: "Notes", icon: "" },
				});
			});
			const view = render(<Notes />, { container: desktop });
			const note = view.getByLabelText("Note") as HTMLTextAreaElement;
			await user.click(note);
			await user.keyboard("ab");

			await user.pointer({
				keys: "[MouseLeft>]",
				target: view.getByText("Find items"),
			});
			// The press's default: the nearest element that takes the focus.
			expect(document.activeElement).toBe(desktop);
			await user.pointer({ keys: "[/MouseLeft]" });

			expect(document.activeElement).toBe(note);
			await user.keyboard("c");
			expect(note.value).toBe("abc");
		} finally {
			desktop.remove();
		}
	});

	it("leaves the focus where a press that selected text put it", async () => {
		const view = await mount();
		const { user } = view;
		const words = view.getByText("Some words to select");

		await user.pointer([
			{ keys: "[MouseLeft>]", target: words, offset: 0 },
			{ target: words, offset: 4 },
			{ keys: "[/MouseLeft]", target: words, offset: 4 },
		]);

		expect(document.getSelection()?.toString()).toBe("Some");
		expect(document.activeElement).toBe(document.body);
	});

	// A touch sends its mouse events after its `pointerup`, so its focus
	// change comes after the release: the check runs again at its click.
	it("takes it back at the click of a touch, whose focus change follows its release", async () => {
		const view = await mount();
		const { user, note } = view;

		await user.pointer({
			keys: "[TouchA]",
			target: view.getByText("Find items"),
		});

		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	// The check belongs to its press. A right or middle press sends no
	// `click`, and one that waited on handed the keyboard back to the window
	// at the next release anywhere: a press on the host page outside the
	// desktop, which leaves the focus on the body, put the next keys in the
	// text (fix round 2, finding 4). After a primary press's click, likewise,
	// nothing waits.
	it.each([
		["a right press", "[MouseRight]"],
		["a middle press", "[MouseMiddle]"],
		["a click", "[MouseLeft]"],
	])("stops waiting after %s in it: a later press on the host page leaves the focus there", async (_what, keys) => {
		const host = document.createElement("p");
		host.textContent = "The host's page";
		host.setAttribute("data-test-outside", "");
		document.body.append(host);
		try {
			const view = await mount();
			const { user, note } = view;

			await user.pointer({ keys, target: view.getByTestId("blank") });
			expect(document.activeElement).toBe(note);

			await user.pointer({ keys: "[MouseLeft]", target: host });

			expect(document.activeElement).toBe(document.body);
			await user.keyboard("x");
			expect(note.value).toBe("ab");
		} finally {
			host.remove();
		}
	});

	// Another pointer's release or click is not this press's (a pen, or a
	// second finger, let go while the press is held): only the press's own
	// release, and then its click, take the keyboard back. Dispatched by
	// hand: user-event gives a second touch no focus change to show it.
	it("takes nothing back at another pointer's release or click", async () => {
		const host = document.createElement("p");
		host.textContent = "The host's page";
		host.setAttribute("data-test-outside", "");
		document.body.append(host);
		try {
			const view = await mount();
			const { note } = view;
			const blank = view.getByTestId("blank");

			fireEvent.pointerDown(blank, { pointerId: 1, button: 0 });
			// The press's default: the focus leaves the text.
			note.blur();
			fireEvent.pointerUp(host, { pointerId: 2, button: 0 });
			fireEvent.click(host);
			expect(document.activeElement).toBe(document.body);

			fireEvent.pointerUp(blank, { pointerId: 1, button: 0 });
			expect(document.activeElement).toBe(note);
		} finally {
			host.remove();
		}
	});

	// A primary press whose click never comes (released, then a press
	// elsewhere first) waits no longer: the later press's click is not its.
	// A cancelled press (a touch the browser took for a scroll) likewise.
	// The first press is dispatched by hand: user-event clicks every primary
	// press it releases.
	it.each([
		["released with no click", "pointerUp"],
		["cancelled", "pointerCancel"],
	] as const)("stops waiting for a press %s: a later click on the host page leaves the focus there", async (_what, end) => {
		const host = document.createElement("p");
		host.textContent = "The host's page";
		host.setAttribute("data-test-outside", "");
		document.body.append(host);
		try {
			const view = await mount();
			const { user, note } = view;
			const blank = view.getByTestId("blank");

			fireEvent.pointerDown(blank, { pointerId: 1, button: 0 });
			fireEvent[end](blank, { pointerId: 1, button: 0 });
			expect(document.activeElement).toBe(note);
			// The focus leaves the text by another way (the host's script).
			note.blur();

			await user.click(host);

			expect(document.activeElement).toBe(document.body);
			await user.keyboard("x");
			expect(note.value).toBe("ab");
		} finally {
			host.remove();
		}
	});

	// After its click the press is over: a later click with no press (a
	// host script's `click()`) takes nothing back.
	it("takes nothing back at a click with no press after its own", async () => {
		const view = await mount();
		const { user, note } = view;

		await user.click(view.getByTestId("blank"));
		expect(document.activeElement).toBe(note);
		note.blur();
		fireEvent.click(view.getByText("Find items"));

		expect(document.activeElement).toBe(document.body);
	});

	// "The press selected text" is this press's doing only. A word left
	// selected in a rich-text document (this window's or one behind) is
	// still selected after a press on a label (window contents are
	// `user-select: none`), and the keys typed next were lost on the
	// desktop's root (fix round 2, finding 5). jsdom collapses the document's
	// selection on every focus(), so the selection a press finds is given.
	it("takes it back after a press that leaves a selection made before it as it was", async () => {
		const view = await mount();
		const { user, note } = view;
		const words = view.getByText("Some words to select").firstChild as Text;
		const before = {
			isCollapsed: false,
			anchorNode: words,
			anchorOffset: 5,
			focusNode: words,
			focusOffset: 10,
			rangeCount: 1,
			removeAllRanges: () => {},
			addRange: () => {},
			collapse: () => {},
			setBaseAndExtent: () => {},
			toString: () => "words",
		} as unknown as Selection;
		const getSelection = vi
			.spyOn(document, "getSelection")
			.mockReturnValue(before);
		try {
			await user.click(view.getByText("Find items"));
		} finally {
			getSelection.mockRestore();
		}

		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	// Round 3, round 2's findings 2 and 4 (a): a right or middle press has
	// no click to wait for, so it stops at its own release. One that waited
	// on, as a primary press does, took the keyboard back at a click that
	// was no press's (a host script's `el.click()` with the body focused).
	it.each([
		["a right press", "[MouseRight]"],
		["a middle press", "[MouseMiddle]"],
	])("stops at the release of %s: a click with no press of its own takes nothing back", async (_what, keys) => {
		const view = await mount();
		const { user, note } = view;

		await user.pointer({ keys, target: view.getByTestId("blank") });
		expect(document.activeElement).toBe(note);
		note.blur();
		fireEvent.click(view.getByText("Find items"));

		expect(document.activeElement).toBe(document.body);
	});

	// Round 2's finding 4 (b, c): a press that drags a new selection in the
	// same text node as one left from before made that selection: the
	// take-back is skipped, whether the new one starts elsewhere in the node
	// or shares its anchor and ends elsewhere. Compared by collapse state
	// only, or by nodes without offsets, both read as "the press selected
	// nothing" and the keyboard went back to the text, discarding the
	// selection. Dispatched by hand, the selection given at each step.
	it.each([
		["another place in the same node", 0, 4],
		["the same anchor and another focus", 5, 12],
	])("leaves the focus on a selection the press made at %s", async (_what, anchorOffset, focusOffset) => {
		const view = await mount();
		const { note } = view;
		const words = view.getByText("Some words to select").firstChild as Text;
		const selectionAt = (anchor: number, focus: number) =>
			({
				isCollapsed: false,
				anchorNode: words,
				anchorOffset: anchor,
				focusNode: words,
				focusOffset: focus,
				rangeCount: 1,
				removeAllRanges: () => {},
				addRange: () => {},
				collapse: () => {},
				setBaseAndExtent: () => {},
				toString: () => words.data.slice(anchor, focus),
			}) as unknown as Selection;
		const getSelection = vi
			.spyOn(document, "getSelection")
			.mockReturnValue(selectionAt(5, 10));
		try {
			const blank = view.getByTestId("blank");
			fireEvent.pointerDown(blank, { pointerId: 1, button: 0 });
			// The press's default: the focus leaves the text.
			note.blur();
			getSelection.mockReturnValue(selectionAt(anchorOffset, focusOffset));
			fireEvent.pointerUp(blank, { pointerId: 1, button: 0 });
			fireEvent.click(blank);
		} finally {
			getSelection.mockRestore();
		}

		expect(document.activeElement).toBe(document.body);
	});

	// Round 2's finding 4 (d): another pointer's cancel (a second finger
	// whose touch turned into a scroll) is not this press's: its own release
	// still takes the keyboard back.
	it("keeps waiting through another pointer's cancel", async () => {
		const view = await mount();
		const { note } = view;
		const blank = view.getByTestId("blank");

		fireEvent.pointerDown(blank, { pointerId: 1, button: 0 });
		note.blur();
		fireEvent.pointerCancel(blank, { pointerId: 2, button: 0 });
		fireEvent.pointerUp(blank, { pointerId: 1, button: 0 });

		expect(document.activeElement).toBe(note);
	});

	it("does not take the keyboard back for a window that stopped being the active one during the press", async () => {
		const view = await mount();
		const { user, note } = view;

		await user.pointer({
			keys: "[MouseLeft>]",
			target: view.getByTestId("blank"),
		});
		expect(document.activeElement).toBe(document.body);
		// Another application comes forward while the button is down (a
		// chord), and the press is let go outside the window.
		front(CALCULATOR_APP_ID);
		await user.pointer({ keys: "[/MouseLeft]", target: document.body });

		expect(notesWindow()?.focused).toBe(false);
		expect(document.activeElement).not.toBe(note);
	});
});
