import { cleanup, createEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, renderHook } from "@/__tests__/test-utils";
import { activateTestWindowsKeysPackage } from "@/__tests__/testWindowsKeysPackage";
import {
	useFocusTrap,
	useKeyboardEquivalents,
} from "@/SystemFolder/SystemResources/Keyboard/useKeyboardEquivalents";

describe("useKeyboardEquivalents", () => {
	it("fires onDefault for Enter", () => {
		const onDefault = vi.fn();
		renderHook(() => useKeyboardEquivalents({ onDefault }));
		fireEvent.keyDown(document, { key: "Enter" });
		expect(onDefault).toHaveBeenCalledTimes(1);
	});

	it("fires onCancel for Escape", () => {
		const onCancel = vi.fn();
		renderHook(() => useKeyboardEquivalents({ onCancel }));
		fireEvent.keyDown(document, { key: "Escape" });
		expect(onCancel).toHaveBeenCalledTimes(1);
	});

	it("fires onCancel for Command-period", () => {
		const onCancel = vi.fn();
		renderHook(() => useKeyboardEquivalents({ onCancel }));
		fireEvent.keyDown(document, { key: ".", metaKey: true });
		expect(onCancel).toHaveBeenCalledTimes(1);
	});

	it("fires onCancel for Control-period too by default (Platinum)", () => {
		const onCancel = vi.fn();
		renderHook(() => useKeyboardEquivalents({ onCancel }));
		fireEvent.keyDown(document, { key: ".", ctrlKey: true });
		expect(onCancel).toHaveBeenCalledTimes(1);
	});

	// The remaining chapters' audit's 4.19 (WIG Ch.4 "Shortcut Keys", p.28;
	// App. B Table B.3): Win+period cancels nothing under Windows' rule.
	it("takes Control-period alone under layout.keyboard.command ctrl", () => {
		const restore = activateTestWindowsKeysPackage({
			keyboard: { contextMenuKey: true, command: "ctrl" },
		});
		try {
			const onCancel = vi.fn();
			renderHook(() => useKeyboardEquivalents({ onCancel }));
			fireEvent.keyDown(document, { key: ".", metaKey: true });
			fireEvent.keyDown(document, { key: ".", metaKey: true, ctrlKey: true });
			expect(onCancel).not.toHaveBeenCalled();
			fireEvent.keyDown(document, { key: ".", ctrlKey: true });
			expect(onCancel).toHaveBeenCalledTimes(1);
			fireEvent.keyDown(document, { key: "Escape" });
			expect(onCancel).toHaveBeenCalledTimes(2);
		} finally {
			restore();
		}
	});

	// The remaining chapters' audit's 10.20 (WIG Ch.10 "Message
	// Notification", p.212): under `layout.dialog.flushInput` a dialog takes
	// no key pressed before it showed. A keydown that went down before the
	// hook mounted (stamped earlier than any event since) and every
	// auto-repeat are ignored, until a key comes up or a new key goes down.
	const enterBeforeMount = () => {
		const e = new KeyboardEvent("keydown", { key: "Enter", bubbles: true });
		Object.defineProperty(e, "timeStamp", { value: -1 });
		return e;
	};

	it("ignores a held Return from before the dialog under layout.dialog.flushInput, until a key comes up", () => {
		const restore = activateTestWindowsKeysPackage({
			dialog: { flushInput: true },
		});
		try {
			const onDefault = vi.fn();
			renderHook(() => useKeyboardEquivalents({ onDefault }));
			document.dispatchEvent(enterBeforeMount());
			fireEvent.keyDown(document, { key: "Enter", repeat: true });
			fireEvent.keyDown(document, { key: "Enter", repeat: true });
			expect(onDefault).not.toHaveBeenCalled();
			fireEvent.keyUp(document, { key: "Enter" });
			// Armed: a fresh press counts, its repeats never do.
			fireEvent.keyDown(document, { key: "Enter" });
			expect(onDefault).toHaveBeenCalledTimes(1);
			fireEvent.keyDown(document, { key: "Enter", repeat: true });
			expect(onDefault).toHaveBeenCalledTimes(1);
		} finally {
			restore();
		}
	});

	it("takes a new press after the dialog mounted at once under layout.dialog.flushInput", () => {
		const restore = activateTestWindowsKeysPackage({
			dialog: { flushInput: true },
		});
		try {
			const onCancel = vi.fn();
			renderHook(() => useKeyboardEquivalents({ onCancel }));
			fireEvent.keyDown(document, { key: "Escape" });
			expect(onCancel).toHaveBeenCalledTimes(1);
		} finally {
			restore();
		}
	});

	it("takes every Return, repeats and earlier presses included, without the flag", () => {
		const onDefault = vi.fn();
		renderHook(() => useKeyboardEquivalents({ onDefault }));
		document.dispatchEvent(enterBeforeMount());
		fireEvent.keyDown(document, { key: "Enter", repeat: true });
		expect(onDefault).toHaveBeenCalledTimes(2);
	});

	it("does not fire onDefault when a button has focus", () => {
		const onDefault = vi.fn();
		const button = document.createElement("button");
		document.body.appendChild(button);
		button.focus();
		renderHook(() => useKeyboardEquivalents({ onDefault }));
		fireEvent.keyDown(button, { key: "Enter" });
		expect(onDefault).not.toHaveBeenCalled();
		button.remove();
	});

	it("does not fire when disabled", () => {
		const onDefault = vi.fn();
		const onCancel = vi.fn();
		renderHook(() =>
			useKeyboardEquivalents({ onDefault, onCancel, enabled: false }),
		);
		fireEvent.keyDown(document, { key: "Enter" });
		fireEvent.keyDown(document, { key: "Escape" });
		expect(onDefault).not.toHaveBeenCalled();
		expect(onCancel).not.toHaveBeenCalled();
	});
});

// Finding 8's ruling: no ring when a dialog opens after a click, the
// keyboard's ring once the keyboard moves (WCAG 2.4.7). A wrap onto the item
// that holds the focus moves nothing, so it gives the focus up and takes it
// again as the keyboard's.
describe("useFocusTrap's Tab", () => {
	const Trap = ({ buttons }: { buttons: string[] }) => {
		const ref = useRef<HTMLDivElement>(null);
		useFocusTrap({ ref });
		return (
			<div ref={ref} data-testid="trap">
				{buttons.map((name) => (
					<button key={name} type="button">
						{name}
					</button>
				))}
			</div>
		);
	};

	// jsdom lays nothing out (every offsetParent null); the trap counts only
	// items that are laid out.
	beforeEach(() => {
		vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockReturnValue(
			document.body,
		);
	});
	afterEach(() => vi.restoreAllMocks());

	it("takes the focus again as the keyboard's in a one-button alert", () => {
		const { getByTestId, getByText } = render(<Trap buttons={["OK"]} />);
		const ok = getByText("OK");
		expect(document.activeElement).toBe(ok);
		const blur = vi.spyOn(ok, "blur");
		const focus = vi.spyOn(ok, "focus");
		fireEvent.keyDown(getByTestId("trap"), { key: "Tab" });
		expect(blur).toHaveBeenCalledTimes(1);
		expect(focus).toHaveBeenCalledWith({ focusVisible: true });
		expect(document.activeElement).toBe(ok);
	});

	it("wraps to the first item as the keyboard's, with no blur", () => {
		const { getByTestId, getByText } = render(
			<Trap buttons={["Cancel", "OK"]} />,
		);
		const ok = getByText("OK");
		ok.focus();
		const blur = vi.spyOn(ok, "blur");
		const cancel = getByText("Cancel");
		const focus = vi.spyOn(cancel, "focus");
		const tab = fireEvent.keyDown(getByTestId("trap"), { key: "Tab" });
		expect(tab).toBe(false);
		expect(blur).not.toHaveBeenCalled();
		expect(focus).toHaveBeenCalledWith({ focusVisible: true });
		expect(document.activeElement).toBe(cancel);
	});
});

// A dimmed control is never in the trap, however it is marked: a disabled
// ClassicyButton or ClassicyCheckbox keeps tabIndex 0, and a trap ending on
// a dimmed Open let Tab past Cancel out of the dialog and sent Shift-Tab to a
// control that takes no focus (the finder fix round's findings 5 and 25,
// C4).
describe("useFocusTrap with dimmed controls", () => {
	const Trap = () => {
		const ref = useRef<HTMLDivElement>(null);
		useFocusTrap({ ref, autoFocus: false });
		return (
			<div ref={ref}>
				<div role="option" aria-selected={false} tabIndex={0}>
					row
				</div>
				<input type="checkbox" tabIndex={0} disabled aria-label="check" />
				<button type="button">Cancel</button>
				<div
					role="option"
					aria-selected={false}
					tabIndex={0}
					aria-disabled="true"
				>
					Dimmed
				</div>
				<button type="button" tabIndex={0} disabled>
					Open
				</button>
			</div>
		);
	};
	// jsdom lays nothing out; a browser gives every shown element an
	// offsetParent, which the trap reads.
	const offsetParent = Object.getOwnPropertyDescriptor(
		HTMLElement.prototype,
		"offsetParent",
	);
	beforeEach(() => {
		Object.defineProperty(HTMLElement.prototype, "offsetParent", {
			configurable: true,
			get() {
				return this.parentNode;
			},
		});
	});
	afterEach(() => {
		if (offsetParent)
			Object.defineProperty(
				HTMLElement.prototype,
				"offsetParent",
				offsetParent,
			);
		cleanup();
	});

	it("wraps Tab from the last control a browser can focus", () => {
		render(<Trap />);
		const cancel = screen.getByRole("button", { name: "Cancel" });
		cancel.focus();
		const event = createEvent.keyDown(cancel, { key: "Tab" });
		fireEvent(cancel, event);
		expect(event.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(
			screen.getByRole("option", { name: "row" }),
		);
	});

	it("sends Shift-Tab from the first to the last control a browser can focus", () => {
		render(<Trap />);
		const row = screen.getByRole("option", { name: "row" });
		row.focus();
		const event = createEvent.keyDown(row, { key: "Tab", shiftKey: true });
		fireEvent(row, event);
		expect(event.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(
			screen.getByRole("button", { name: "Cancel" }),
		);
	});
});
