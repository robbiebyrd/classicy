import { cleanup, createEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, renderHook } from "@/__tests__/test-utils";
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
