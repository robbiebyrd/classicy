import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	act,
	fireEvent,
	render,
	screen,
	userEvent,
} from "@/__tests__/test-utils";
import {
	registerTestTaskbarPackage,
	TEST_DIALOG_CAPTION_LAYOUT,
	TEST_DIALOG_CAPTION_PACKAGE_ID,
} from "@/__tests__/testTaskbarPackage";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
	unregisterClassicyAppearancePackage,
} from "@/Appearance/ClassicyAppearancePackage";
// Registers Platinum's sound pack, which the default theme names (a test
// package's defaults must name a registered pack; the Windows-layout package
// below needs one too).
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import {
	ClassicyAlert,
	type ClassicyAlertButton,
} from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import {
	clampWindowPositionToViewport,
	resolvePosition,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import windows98 from "../../../../packages/appearance/windows98/src/windows98.json";

const mockDispatch = vi.hoisted(() => vi.fn());
const mockPlayer = vi.hoisted(() => vi.fn());

// Real ClassicyWindow + Button are used; only their external hooks are mocked so
// the modal renders (and portals to document.body) without a provider tree.
vi.mock(
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils",
	() => {
		const state = {
			System: {
				// The Desktop slice: the caption buttons' tooltips (a titled
				// dialog layout's) read balloon help's toggle from it.
				Manager: { Desktop: {}, Applications: { apps: {} } },
			},
		};
		// `getState` too: the window's view state (Windows 98's
		// `window.restoreViewState`) reads its record once as it mounts.
		const useAppManager = Object.assign(
			(selector: (s: unknown) => unknown) => selector(state),
			{ getState: () => state },
		);
		return { useAppManager, useAppManagerDispatch: () => mockDispatch };
	},
);

vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({
		useSoundDispatch: () => mockPlayer,
	}),
);

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

vi.mock("@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons", () => ({
	ClassicyIcons: {
		system: { files: { file: "file.png" } },
	},
}));

vi.mock("@/SystemFolder/SystemResources/Alert/ClassicyAlert.scss", () => ({}));
vi.mock(
	"@/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	() => ({}),
);
vi.mock(
	"@/SystemFolder/SystemResources/Button/ClassicyButton.scss",
	() => ({}),
);

describe("ClassicyAlert", () => {
	beforeEach(() => {
		mockDispatch.mockClear();
		mockPlayer.mockClear();
	});

	it("renders the two-tier label and message text", () => {
		render(
			<ClassicyAlert
				alertType="note"
				label="Heading"
				message="Narrative body text."
			/>,
		);
		expect(screen.getByText("Heading")).toBeInTheDocument();
		expect(screen.getByText("Narrative body text.")).toBeInTheDocument();
	});

	it("shows the matching severity icon per alertType", () => {
		const { rerender } = render(<ClassicyAlert alertType="note" label="n" />);
		expect(screen.getByRole("img", { name: "Info" })).toBeInTheDocument();

		rerender(<ClassicyAlert alertType="caution" label="c" />);
		expect(screen.getByRole("img", { name: "Caution" })).toBeInTheDocument();

		rerender(<ClassicyAlert alertType="stop" label="s" />);
		expect(screen.getByRole("img", { name: "Error" })).toBeInTheDocument();
	});

	it("generates a single default OK button for note alerts", () => {
		render(<ClassicyAlert alertType="note" label="n" />);
		const buttons = screen.getAllByRole("button");
		expect(buttons).toHaveLength(1);
		expect(buttons[0]).toHaveTextContent("OK");
		expect(buttons[0]).toHaveClass("default");
	});

	it("generates Cancel + default Continue for caution alerts", () => {
		render(<ClassicyAlert alertType="caution" label="c" />);
		expect(screen.getByRole("button", { name: "Cancel" })).not.toHaveClass(
			"default",
		);
		expect(screen.getByRole("button", { name: "Continue" })).toHaveClass(
			"default",
		);
	});

	it("fires the button's onClick and onClose when a button is clicked", async () => {
		const user = userEvent.setup();
		const onOk = vi.fn();
		const onClose = vi.fn();
		render(
			<ClassicyAlert
				alertType="note"
				label="n"
				buttons={[{ id: "ok", label: "OK", role: "default", onClick: onOk }]}
				onClose={onClose}
			/>,
		);
		await user.click(screen.getByRole("button", { name: "OK" }));
		expect(onOk).toHaveBeenCalledTimes(1);
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it("triggers the default button on Return (from a non-button focus)", () => {
		const onDefault = vi.fn();
		render(
			<ClassicyAlert
				alertType="caution"
				label="c"
				buttons={[
					{ id: "cancel", label: "Cancel", role: "cancel" },
					{ id: "ok", label: "OK", role: "default", onClick: onDefault },
				]}
			/>,
		);
		// Return fired while focus is NOT on a button routes to the dialog's
		// default action (a focused button keeps its own native activation).
		fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Enter" });
		expect(onDefault).toHaveBeenCalledTimes(1);
	});

	it("gives initial focus to the default button, not the first (Cancel) button", () => {
		// HIGOS8 Ch.3 "Keyboard Navigation and Focus": focus must coincide with
		// the default ring so Return activates the default. In a caution alert the
		// default is Continue even though Cancel comes first in the DOM.
		render(<ClassicyAlert alertType="caution" label="c" />);
		expect(screen.getByRole("button", { name: "Continue" })).toHaveFocus();
		expect(screen.getByRole("button", { name: "Cancel" })).not.toHaveFocus();
	});

	it("triggers the Cancel button on Escape", () => {
		const onCancel = vi.fn();
		render(
			<ClassicyAlert
				alertType="caution"
				label="c"
				buttons={[
					{ id: "cancel", label: "Cancel", role: "cancel", onClick: onCancel },
					{ id: "ok", label: "OK", role: "default" },
				]}
			/>,
		);
		fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
		expect(onCancel).toHaveBeenCalledTimes(1);
	});

	it("honors defaultButtonId to move the default to the safe choice", () => {
		render(
			<ClassicyAlert
				alertType="caution"
				label="c"
				defaultButtonId="cancel"
				buttons={[
					{ id: "cancel", label: "Cancel", role: "cancel" },
					{ id: "discard", label: "Discard" },
				]}
			/>,
		);
		expect(screen.getByRole("button", { name: "Cancel" })).toHaveClass(
			"default",
		);
		expect(screen.getByRole("button", { name: "Discard" })).not.toHaveClass(
			"default",
		);
	});

	it("caps the button set at four", () => {
		render(
			<ClassicyAlert
				alertType="caution"
				label="c"
				buttons={[
					{ id: "a", label: "A" },
					{ id: "b", label: "B" },
					{ id: "c", label: "C" },
					{ id: "d", label: "D" },
					{ id: "e", label: "E" },
				]}
			/>,
		);
		expect(screen.getAllByRole("button")).toHaveLength(4);
		expect(screen.queryByRole("button", { name: "E" })).not.toBeInTheDocument();
	});

	it("draws the help role as the HIG Help button, first in the row", async () => {
		// HIGOS8 p.86: alert boxes put the 20 × 21 bevel Help button lower left
		// automatically — the glyph button, not a push button reading "?".
		const onHelp = vi.fn();
		render(
			<ClassicyAlert
				alertType="caution"
				label="c"
				buttons={[
					{ id: "cancel", label: "Cancel", role: "cancel" },
					{ id: "ok", label: "OK", role: "default" },
					{ id: "help", label: "?", role: "help", onClick: onHelp },
				]}
			/>,
		);
		const help = screen.getByRole("button", { name: "Help" });
		expect(help).toHaveClass("classicyHelpButton", "classicyAlertHelpButton");
		expect(help).toHaveTextContent("");
		await userEvent.setup().click(help);
		expect(onHelp).toHaveBeenCalledTimes(1);
	});

	// The fixed alert beeps through its error window, the movable one itself;
	// `playSound={false}` silences both (a notification's alert, story
	// 0225-ci7: its sound is the request's own).
	it("plays the alert sound on open unless playSound is false", () => {
		const beeps = () =>
			mockPlayer.mock.calls.filter(
				([action]) => action?.type === "ClassicySoundPlayError",
			).length;
		const { unmount } = render(<ClassicyAlert id="a" label="Fixed" />);
		expect(beeps()).toBe(1);
		unmount();
		const movable = render(<ClassicyAlert id="b" label="Moves" movable />);
		expect(beeps()).toBe(2);
		movable.unmount();
		render(<ClassicyAlert id="c" label="Quiet" playSound={false} />);
		render(
			<ClassicyAlert id="d" label="Quiet too" movable playSound={false} />,
		);
		expect(beeps()).toBe(2);
	});

	// ClassicyAlert is always modal={true} — ClassicyWindow's cleanup effect
	// must dispatch ClassicyWindowDestroy for it on unmount (#222/#223). A real
	// in-repo caller passes a real app id (not the "ClassicyAlert" default), so
	// this pins that shape too.
	it("dispatches ClassicyWindowDestroy for itself on unmount", () => {
		const { unmount } = render(
			<ClassicyAlert
				id="confirm-delete"
				appId="Finder.app"
				alertType="caution"
				label="Delete this file?"
			/>,
		);
		const destroyCallsBeforeUnmount = mockDispatch.mock.calls.filter(
			(c) => (c[0] as { type: string }).type === "ClassicyWindowDestroy",
		);
		expect(destroyCallsBeforeUnmount).toHaveLength(0);

		unmount();

		const destroyCalls = mockDispatch.mock.calls.filter(
			(c) => (c[0] as { type: string }).type === "ClassicyWindowDestroy",
		);
		expect(destroyCalls).toHaveLength(1);
		expect(destroyCalls[0][0]).toMatchObject({
			type: "ClassicyWindowDestroy",
			app: { id: "Finder.app" },
			window: { id: "confirm-delete" },
		});
	});

	// #248: an alert auto-sizes ([0, 0] handed to ClassicyWindow) and centers
	// against that phantom box at mount. Async content growth -- an <img> in
	// the message finishing load -- must re-run centering against the real,
	// current size and re-clamp to the viewport, not leave the box pinned
	// near the pre-image midpoint.
	// The error sound an alert plays on opening carries its type, which a
	// sound pack may give its own sound (`alertTypeSounds`: Windows 98's
	// message box icon events); a pack without one plays its alert, as before.
	describe("its opening sound", () => {
		const errorSounds = () =>
			mockPlayer.mock.calls
				.map((call) => call[0] as { type: string })
				.filter((action) => action.type === "ClassicySoundPlayError");

		it("sends a fixed alert's type with its window's error sound, once", () => {
			render(<ClassicyAlert alertType="stop" label="s" />);
			expect(errorSounds()).toEqual([
				{ type: "ClassicySoundPlayError", alertType: "stop" },
			]);
		});

		it("sends a movable alert's type with its own error sound, once", () => {
			render(<ClassicyAlert alertType="caution" label="c" movable />);
			expect(errorSounds()).toEqual([
				{ type: "ClassicySoundPlayError", alertType: "caution" },
			]);
		});

		it("sends note for an alert with no alertType", () => {
			render(<ClassicyAlert label="n" />);
			expect(errorSounds()).toEqual([
				{ type: "ClassicySoundPlayError", alertType: "note" },
			]);
		});

		it("never sounds again when the type changes while open", () => {
			const { rerender } = render(<ClassicyAlert alertType="note" label="n" />);
			rerender(<ClassicyAlert alertType="stop" label="n" />);
			const movable = render(
				<ClassicyAlert id="m" alertType="note" label="m" movable />,
			);
			movable.rerender(
				<ClassicyAlert id="m" alertType="caution" label="m" movable />,
			);
			expect(errorSounds()).toEqual([
				{ type: "ClassicySoundPlayError", alertType: "note" },
				{ type: "ClassicySoundPlayError", alertType: "note" },
			]);
		});
	});

	describe("re-centers when the message grows after mount (#248)", () => {
		// jsdom has no ResizeObserver; this captures the callback ClassicyWindow
		// registers so the test can invoke it manually once the image "loads" --
		// the standard workaround given jsdom can't itself report a layout change.
		class MockResizeObserver {
			static instances: MockResizeObserver[] = [];
			callback: () => void;
			constructor(callback: () => void) {
				this.callback = callback;
				MockResizeObserver.instances.push(this);
			}
			observe = vi.fn();
			unobserve = vi.fn();
			disconnect = vi.fn();
		}

		const originalWidth = window.innerWidth;
		const originalHeight = window.innerHeight;

		beforeEach(() => {
			MockResizeObserver.instances = [];
			vi.stubGlobal("ResizeObserver", MockResizeObserver);
			Object.defineProperty(window, "innerWidth", {
				configurable: true,
				value: 1000,
			});
			Object.defineProperty(window, "innerHeight", {
				configurable: true,
				value: 800,
			});
		});

		afterEach(() => {
			vi.unstubAllGlobals();
			Object.defineProperty(window, "innerWidth", {
				configurable: true,
				value: originalWidth,
			});
			Object.defineProperty(window, "innerHeight", {
				configurable: true,
				value: originalHeight,
			});
		});

		it("dispatches a re-centered, re-clamped position once the image finishes loading", () => {
			render(
				<ClassicyAlert
					id="img-alert"
					appId="Finder.app"
					alertType="note"
					label="Loading"
					message={<img src="pic.png" alt="pic" />}
				/>,
			);

			expect(MockResizeObserver.instances).toHaveLength(1);

			// The alert's window id is `${appId}_${id}`; getElementById sidesteps
			// escaping the "." in "Finder.app" for a CSS selector.
			const windowEl = document.getElementById(
				"Finder.app_img-alert",
			) as HTMLElement;
			expect(windowEl).toBeTruthy();

			const img = screen.getByAltText("pic");
			fireEvent.load(img);

			// Simulate the box having actually grown to a real measured size (in
			// place of the [0, 0] it was centered against at mount) -- what a real
			// browser's ResizeObserver would report once the image lays out.
			vi.spyOn(windowEl, "getBoundingClientRect").mockReturnValue({
				width: 500,
				height: 400,
				top: 0,
				left: 0,
				right: 500,
				bottom: 400,
				x: 0,
				y: 0,
				toJSON: () => ({}),
			} as DOMRect);

			mockDispatch.mockClear();
			MockResizeObserver.instances[0].callback();

			const moves = mockDispatch.mock.calls
				.map(
					(call) =>
						call[0] as {
							type: string;
							moving?: boolean;
							position?: [number, number];
						},
				)
				.filter((action) => action.type === "ClassicyWindowMove");
			expect(moves).toHaveLength(1);

			// At the alert position, the box's real size measured: centered
			// across (250 of the 1000), a fifth of the free height above it
			// (HIGOS7 p. 150): the menu bar's 30, then floor((800 - 30 - 400) / 5).
			// Pinned as numbers: the middle of the screen, where the alert
			// re-centered before it took the alert position, is (250, 200).
			expect(moves[0]?.position).toEqual([250, 104]);
			expect(moves[0]?.position).toEqual(
				clampWindowPositionToViewport(
					resolvePosition(["center", "alert"], [500, 400]),
					[500, 400],
				),
			);
		});

		it("a Finder alert is put back at the Finder's place, not the alert position, under a package whose Finder has one", () => {
			registerClassicyAppearancePackage({
				id: "test-finder-alerts",
				name: "Finder alerts",
				css: "",
				defaults: {
					...CLASSICY_CORE_DEFAULT_THEME,
					id: "test-finder-alerts-default",
					package: "test-finder-alerts",
				},
				layout: {
					...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
					window: {
						...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.window,
						finderAlerts: "finderPosition",
					},
				},
			});
			// Unregistered however the test ends (finding 21: a failure left it
			// registered for the rest of the file).
			try {
				render(
					<ClassicyAlert
						id="finder-alert"
						appId="Finder.app"
						alertType="note"
						label="The Trash is empty."
						position="finderAlert"
					/>,
				);
				const windowEl = document.getElementById(
					"Finder.app_finder-alert",
				) as HTMLElement;
				vi.spyOn(windowEl, "getBoundingClientRect").mockReturnValue({
					width: 374,
					height: 104,
					top: 0,
					left: 0,
					right: 374,
					bottom: 104,
					x: 0,
					y: 0,
					toJSON: () => ({}),
				} as DOMRect);
				mockDispatch.mockClear();
				MockResizeObserver.instances[0].callback();
				const moves = mockDispatch.mock.calls
					.map((call) => call[0] as { type: string; position?: number[] })
					.filter((action) => action.type === "ClassicyWindowMove");
				// floor((800 - 104 - 28) / 4), centered across on a whole pixel.
				expect(moves[0]?.position).toEqual([313, 167]);
			} finally {
				resetClassicyAppearancePackagesForTests();
			}
		});
	});
});

// HIG7 (1995) p.206: "Don't use a default button if the most likely action
// is dangerous ... When there is no default button, pressing Return or Enter
// has no effect; the user must explicitly click a button."
describe("ClassicyAlert with no default button (defaultButtonId={null})", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	const renderNoDefault = (onKeep = vi.fn(), onUse = vi.fn()) => {
		render(
			<>
				<textarea data-testid="field" />
				<ClassicyAlert
					alertType="caution"
					label="Choose"
					defaultButtonId={null}
					buttons={[
						{ id: "keep", label: "Keep", role: "normal", onClick: onKeep },
						{ id: "use", label: "Use", role: "default", onClick: onUse },
					]}
				/>
			</>,
		);
		return { onKeep, onUse };
	};

	it("draws no default ring, even on a button whose role is default", () => {
		renderNoDefault();
		for (const name of ["Keep", "Use"]) {
			const button = screen.getByRole("button", { name });
			expect(button).not.toHaveClass("default");
			expect(button).toHaveAttribute("data-classicy-role", "other");
		}
	});

	it("puts the keyboard focus on the alert itself, never on a button", () => {
		// As laid out in a browser: the buttons are focusable candidates.
		vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockReturnValue(
			document.body,
		);
		renderNoDefault();
		expect(document.activeElement).toBe(screen.getByRole("alertdialog"));
	});

	it("does nothing on Return, Enter or Space, or on typing", async () => {
		const { onKeep, onUse } = renderNoDefault();
		const user = userEvent.setup();
		await user.keyboard("{Enter} x{Enter}");
		fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Enter" });
		expect(onKeep).not.toHaveBeenCalled();
		expect(onUse).not.toHaveBeenCalled();
		expect((screen.getByTestId("field") as HTMLTextAreaElement).value).toBe("");
	});

	it("keeps Tab inside the alert, both ways", async () => {
		// jsdom lays nothing out: every element would count as hidden.
		vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockReturnValue(
			document.body,
		);
		renderNoDefault();
		const user = userEvent.setup();
		await user.tab();
		expect(document.activeElement).toBe(
			screen.getByRole("button", { name: "Keep" }),
		);
		screen.getByRole("alertdialog").focus();
		await user.tab({ shift: true });
		expect(document.activeElement).toBe(
			screen.getByRole("button", { name: "Use" }),
		);
	});

	it("still answers a click", async () => {
		const { onUse } = renderNoDefault();
		await userEvent.setup().click(screen.getByRole("button", { name: "Use" }));
		expect(onUse).toHaveBeenCalledTimes(1);
	});
});

// WAI-ARIA 1.2, alertdialog: "Authors SHOULD use aria-describedby on an
// alertdialog to reference the alert message element in the dialog."
describe("ClassicyAlert's accessible name and description", () => {
	it("is named by its label and described by its message", () => {
		render(
			<ClassicyAlert
				alertType="caution"
				label="Empty the Trash?"
				message="It holds 3 items. This cannot be undone."
			/>,
		);
		const dialog = screen.getByRole("alertdialog");
		expect(dialog).toHaveAccessibleName("Empty the Trash?");
		expect(dialog).toHaveAccessibleDescription(
			"It holds 3 items. This cannot be undone.",
		);
		const labelId = dialog.getAttribute("aria-labelledby") ?? "";
		const messageId = dialog.getAttribute("aria-describedby") ?? "";
		expect(document.getElementById(labelId)).toHaveClass("classicyAlertLabel");
		expect(document.getElementById(messageId)).toHaveClass(
			"classicyAlertMessage",
		);
		expect(dialog).not.toHaveAttribute("aria-label");
	});

	it("is described by a message that is markup too", () => {
		render(
			<ClassicyAlert
				label="Replace “Notes”?"
				message={
					<>
						An item named <b>Notes</b> already exists.
					</>
				}
			/>,
		);
		expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(
			"An item named Notes already exists.",
		);
	});

	it("has no description without a message", () => {
		render(<ClassicyAlert label="Done." />);
		const dialog = screen.getByRole("alertdialog");
		expect(dialog).toHaveAccessibleName("Done.");
		expect(dialog).not.toHaveAttribute("aria-describedby");
	});

	it("gives two alerts their own ids", () => {
		render(
			<>
				<ClassicyAlert id="one" label="One?" message="First." />
				<ClassicyAlert id="two" label="Two?" message="Second." />
			</>,
		);
		const [one, two] = screen.getAllByRole("alertdialog");
		expect(one).toHaveAccessibleDescription("First.");
		expect(two).toHaveAccessibleDescription("Second.");
		expect(one.getAttribute("aria-describedby")).not.toBe(
			two.getAttribute("aria-describedby"),
		);
	});
});

// Plan 0020-w98 §6: under a layout whose `dialog.caption` is `"titled"`
// (Windows 98) every message box has a titled caption with a Close box (WIG
// Ch.8 "Message Box Types", p.166, Figure 8.17). The box presses the cancel
// button, else the only button, as MessageBox maps Close to IDCANCEL, else,
// with OK alone, to IDOK (ReactOS's `MessageBoxProc`), and is drawn
// unavailable with neither (a Yes/No question), as MessageBox removes Close
// there. Under every other layout the alert draws no Close box.
describe("ClassicyAlert's caption Close box", () => {
	const closeBox = () =>
		document.querySelector<HTMLElement>(
			".classicyWindow > .classicyWindowTitleBar .classicyWindowCloseBox",
		);
	const yesNo = (onYes = vi.fn(), onNo = vi.fn()): ClassicyAlertButton[] => [
		{ id: "yes", label: "Yes", role: "default", onClick: onYes },
		{ id: "no", label: "No", onClick: onNo },
	];

	beforeEach(() => {
		mockDispatch.mockClear();
		mockPlayer.mockClear();
	});

	afterEach(() => {
		unregisterClassicyAppearancePackage(TEST_DIALOG_CAPTION_PACKAGE_ID);
	});

	it("draws none under a layout without titled captions", () => {
		render(<ClassicyAlert alertType="caution" label="c" />);
		expect(closeBox()).toBeNull();
		expect(document.querySelector(".classicyWindowTitleText")).toBeNull();
	});

	describe('under dialog.caption: "titled"', () => {
		beforeEach(() => {
			registerTestTaskbarPackage(
				TEST_DIALOG_CAPTION_LAYOUT,
				TEST_DIALOG_CAPTION_PACKAGE_ID,
			);
		});

		it("presses the cancel button", () => {
			const onCancel = vi.fn();
			const onContinue = vi.fn();
			const onClose = vi.fn();
			render(
				<ClassicyAlert
					alertType="caution"
					label="c"
					buttons={[
						{
							id: "cancel",
							label: "Cancel",
							role: "cancel",
							onClick: onCancel,
						},
						{
							id: "go",
							label: "Continue",
							role: "default",
							onClick: onContinue,
						},
					]}
					onClose={onClose}
				/>,
			);
			const box = closeBox() as HTMLElement;
			expect(box).not.toHaveAttribute("aria-disabled");
			fireEvent.click(box);
			expect(onCancel).toHaveBeenCalledTimes(1);
			expect(onContinue).not.toHaveBeenCalled();
			expect(onClose).toHaveBeenCalledTimes(1);
		});

		it("presses the only button when there is no cancel button, a help button aside", () => {
			const onOk = vi.fn();
			const onHelp = vi.fn();
			const { unmount } = render(
				<ClassicyAlert
					alertType="note"
					label="n"
					buttons={[
						{ id: "ok", label: "OK", role: "default", onClick: onOk },
						{ id: "help", label: "Help", role: "help", onClick: onHelp },
					]}
				/>,
			);
			fireEvent.click(closeBox() as HTMLElement);
			expect(onOk).toHaveBeenCalledTimes(1);
			expect(onHelp).not.toHaveBeenCalled();
			unmount();
			// The generated OK of a note alert too.
			const onClose = vi.fn();
			render(<ClassicyAlert alertType="note" label="n" onClose={onClose} />);
			fireEvent.click(closeBox() as HTMLElement);
			expect(onClose).toHaveBeenCalledTimes(1);
		});

		it("is unavailable on a Yes/No question, and presses nothing", () => {
			const onYes = vi.fn();
			const onNo = vi.fn();
			const onClose = vi.fn();
			render(
				<ClassicyAlert
					alertType="caution"
					label="Save changes?"
					buttons={yesNo(onYes, onNo)}
					onClose={onClose}
				/>,
			);
			const box = closeBox() as HTMLElement;
			expect(box).toHaveClass("disabled");
			expect(box).toHaveAttribute("aria-disabled", "true");
			fireEvent.click(box);
			fireEvent.keyDown(box, { key: "Enter" });
			expect(onYes).not.toHaveBeenCalled();
			expect(onNo).not.toHaveBeenCalled();
			expect(onClose).not.toHaveBeenCalled();
		});

		it("is unavailable while the button it would press is disabled", () => {
			const onCancel = vi.fn();
			render(
				<ClassicyAlert
					alertType="caution"
					label="c"
					buttons={[
						{
							id: "cancel",
							label: "Cancel",
							role: "cancel",
							disabled: true,
							onClick: onCancel,
						},
						{ id: "go", label: "Continue", role: "default" },
					]}
				/>,
			);
			const box = closeBox() as HTMLElement;
			expect(box).toHaveAttribute("aria-disabled", "true");
			fireEvent.click(box);
			expect(onCancel).not.toHaveBeenCalled();
		});

		it("titles the alert with its app's name and lets it move", () => {
			render(<ClassicyAlert appId="Finder.app" alertType="stop" label="s" />);
			expect(
				document.querySelector(".classicyWindowTitleText p"),
			).toHaveTextContent("Finder");
			const root = document.querySelector(".classicyWindow") as HTMLElement;
			// A fixed alert (`type="error"`) still, its red band kept, but
			// not fixed in place.
			expect(root).toHaveClass("classicyWindowRed");
			expect(root).not.toHaveClass("classicyWindowModalFixed");
		});
	});
});

// The remaining chapters' audit's 4.12 (WIG Appendix B Table B.5, p.360;
// user.exe's "&Yes", "&No", "&Retry", "&Abort", "&Ignore", read from the
// Windows 98 SE CD): a message box's own buttons take Windows' keys under a
// package with access keys, OK and Cancel none; under Platinum, none.
describe("ClassicyAlert — access keys", () => {
	afterEach(() => resetClassicyAppearancePackagesForTests());
	const useWindowsLayout = () =>
		registerClassicyAppearancePackage({
			id: "windows-alerts",
			name: "Windows alerts",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: "windows-alerts-default",
				package: "windows-alerts",
			},
			layout: windows98.layout as never,
		});
	const keyOf = (name: string) =>
		screen
			.getByRole("button", { name })
			.querySelector("[data-classicy-part='access-key']")?.textContent ?? null;
	const buttons = (yes: () => void) => [
		{ id: "abort", label: "Abort" },
		{ id: "retry", label: "Retry" },
		{ id: "ignore", label: "Ignore" },
		{ id: "yes", label: "Yes", onClick: yes },
	];

	it("gives a message box's buttons Windows' keys, OK and Cancel none, under the Windows layout", () => {
		useWindowsLayout();
		const yes = vi.fn();
		const onClose = vi.fn();
		const { unmount } = render(
			<ClassicyAlert label="Save?" buttons={buttons(yes)} onClose={onClose} />,
		);
		expect(["Abort", "Retry", "Ignore", "Yes"].map(keyOf)).toEqual([
			"A",
			"R",
			"I",
			"Y",
		]);
		const retry = screen.getByRole("button", { name: "Retry" });
		retry.focus();
		fireEvent.keyDown(retry, { key: "y", code: "KeyY", altKey: true });
		expect(yes).toHaveBeenCalledTimes(1);
		expect(onClose).toHaveBeenCalledTimes(1);
		unmount();
		render(
			<ClassicyAlert
				label="Delete?"
				buttons={[
					{ id: "no", label: "No" },
					{ id: "cancel", label: "Cancel", role: "cancel" },
					{ id: "ok", label: "OK", role: "default" },
					{ id: "other", label: "Keep Both", accessKey: "b" },
				]}
			/>,
		);
		expect(keyOf("No")).toBe("N");
		expect(keyOf("Cancel")).toBeNull();
		expect(keyOf("OK")).toBeNull();
		expect(keyOf("Keep Both")).toBe("B");
	});

	it("gives none by default (Platinum)", () => {
		render(<ClassicyAlert label="Save?" buttons={buttons(vi.fn())} />);
		for (const name of ["Abort", "Retry", "Ignore", "Yes"]) {
			expect(keyOf(name), name).toBeNull();
			expect(screen.getByRole("button", { name })).not.toHaveAttribute(
				"accesskey",
			);
		}
	});
});

// Windows 98 draws the message box's Help as a push button reading "Help"
// (12.14, _Alert.scss), so the ToolTip an icon-only button gets under
// `layout.balloonHelp.unlabeledTips` (12.9) would repeat its own text: the
// alert's Help button takes none (the WIG audit's review).
describe("ClassicyAlert — the Help button's ToolTip", () => {
	afterEach(() => {
		resetClassicyAppearancePackagesForTests();
		vi.useRealTimers();
	});
	const helpButtons = [
		{ id: "ok", label: "OK", role: "default" as const },
		{ id: "help", label: "Help", role: "help" as const },
	];
	const hoverHelp = () => {
		fireEvent.mouseEnter(screen.getByRole("button", { name: "Help" }), {
			clientX: 10,
			clientY: 10,
		});
		act(() => {
			vi.advanceTimersByTime(1000);
		});
	};

	it("shows no ToolTip on the alert's Help button under the Windows layout", () => {
		vi.useFakeTimers();
		registerClassicyAppearancePackage({
			id: "windows-alert-tips",
			name: "Windows alert tips",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: "windows-alert-tips-default",
				package: "windows-alert-tips",
			},
			layout: windows98.layout as never,
		});
		render(<ClassicyAlert label="c" buttons={helpButtons} />);
		hoverHelp();
		expect(document.querySelector(".classicyBalloonHelp")).toBeNull();
		expect(screen.getByRole("button", { name: "Help" })).not.toHaveAttribute(
			"aria-describedby",
		);
	});

	it("shows none under a Mac layout either", () => {
		vi.useFakeTimers();
		render(<ClassicyAlert label="c" buttons={helpButtons} />);
		hoverHelp();
		expect(document.querySelector(".classicyBalloonHelp")).toBeNull();
	});
});
