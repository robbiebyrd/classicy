import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, renderHook } from "@/__tests__/test-utils";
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
