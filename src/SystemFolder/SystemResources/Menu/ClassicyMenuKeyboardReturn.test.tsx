// A menu never has the keyboard in Mac OS: after a menu is used, the next
// key still goes to the active window's insertion point (Mac OS 8.1, Note
// Pad). The press on a menu title moves the DOM focus off the window's
// text, so when the pointer's menus close the active window takes its
// keyboard focus back (`ClassicyMenuKeyboardReturn.internal.ts`).
import { type FC, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@/__tests__/test-utils";
import { windowsRecord } from "@/__tests__/windowsRecord";
import {
	installClassicyAppearanceInput,
	resetClassicyAppearanceInputForTests,
} from "@/Appearance/useClassicyAppearanceInput.internal";
import { useClassicyMenuKeyboardReturn } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuKeyboardReturn.internal";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const mockWindow = vi.hoisted(() => ({ focused: true }));

vi.mock(
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils",
	() => ({
		useAppManager: (selector: (state: unknown) => unknown) =>
			selector({
				System: {
					Manager: {
						Applications: {
							focusedAppId: "TestApp",
							apps: {
								TestApp: {
									id: "TestApp",
									open: true,
									focused: mockWindow.focused,
									windows: windowsRecord({
										id: "TestWindow",
										appId: "TestApp",
										collapsed: false,
										focused: mockWindow.focused,
										dragging: false,
										moving: false,
										resizing: false,
										zoomed: false,
										closed: false,
										size: [350, 200] as [number, number],
										position: [110, 110] as [number, number],
										minimumSize: [0, 0] as [number, number],
										menuBar: [] as unknown[],
										default: false,
									}),
								},
							},
						},
					},
				},
			}),
		useAppManagerDispatch: () => vi.fn(),
	}),
);
vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({ useSoundDispatch: () => () => {} }),
);
vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({ useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }) }),
);
vi.mock("@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons", () => ({
	ClassicyIcons: { system: { files: { file: "file.png" } } },
}));
vi.mock(
	"@/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	() => ({}),
);

// A menu bar with one title, and the active window with a text field.
const Desk: FC<{ open: boolean }> = ({ open }) => {
	const barRef = useRef<HTMLElement | null>(null);
	useClassicyMenuKeyboardReturn(open, barRef);
	return (
		<>
			<nav ref={barRef}>
				<button type="button">Edit</button>
			</nav>
			<input aria-label="Elsewhere" />
			<ClassicyWindow
				id="TestWindow"
				appId="TestApp"
				title="Test"
				appMenu={[{ id: "edit", title: "Edit" }]}
			>
				<textarea aria-label="Text" />
			</ClassicyWindow>
		</>
	);
};

const text = () => screen.getByLabelText("Text");
const title = () => screen.getByText("Edit");

beforeEach(() => {
	mockWindow.focused = true;
	installClassicyAppearanceInput();
	resetClassicyAppearanceInputForTests();
	(document.activeElement as HTMLElement | null)?.blur?.();
});

afterEach(() => {
	vi.restoreAllMocks();
});

/** The pointer presses the title: the focus leaves the text for the title. */
const pressTitle = () => {
	fireEvent.mouseDown(title());
	title().focus();
	fireEvent.mouseUp(title());
};

describe("the keyboard returns to the active window when the pointer's menus close", () => {
	it("after a menu opened by a press closes, the text has the focus again", () => {
		const { rerender } = render(<Desk open={false} />);
		text().focus();

		pressTitle();
		rerender(<Desk open />);
		expect(document.activeElement).toBe(title());
		rerender(<Desk open={false} />);

		expect(document.activeElement).toBe(text());
	});

	it("returns it when the press left the focus on the page", () => {
		const { rerender } = render(<Desk open={false} />);
		text().focus();

		fireEvent.mouseDown(title());
		text().blur();
		rerender(<Desk open />);
		// A key pressed while the menu is down changes nothing: the pointer
		// opened it.
		fireEvent.keyDown(document.body, { key: "ArrowDown" });
		rerender(<Desk open={false} />);

		expect(document.activeElement).toBe(text());
	});

	it("keeps the focus on the title for a menu Return opened", () => {
		const { rerender } = render(<Desk open={false} />);
		text().focus();

		title().focus();
		fireEvent.keyDown(title(), { key: "Enter" });
		rerender(<Desk open />);
		fireEvent.keyDown(title(), { key: "Enter" });
		rerender(<Desk open={false} />);

		expect(document.activeElement).toBe(title());
	});

	it("leaves a focus that ended somewhere else than the bar or the page", () => {
		const { rerender } = render(<Desk open={false} />);
		text().focus();

		pressTitle();
		rerender(<Desk open />);
		// The command chosen put the focus in a field.
		const elsewhere = screen.getByLabelText("Elsewhere");
		elsewhere.focus();
		rerender(<Desk open={false} />);

		expect(document.activeElement).toBe(elsewhere);
	});

	it("takes nothing when no window is the active one", () => {
		mockWindow.focused = false;
		const { rerender } = render(<Desk open={false} />);

		pressTitle();
		rerender(<Desk open />);
		rerender(<Desk open={false} />);

		expect(document.activeElement).toBe(title());
	});
});
