import { type RefObject, useEffect } from "react";
import { classicyProgrammaticFocusOptions } from "@/Appearance/useClassicyAppearanceInput.internal";

/**
 * HIG keyboard-equivalent engine (Mac OS 8 HIG, Ch. 3 "Keyboard Navigation and
 * Focus" / Ch. 2 "Default Buttons").
 *
 * Wires the two dialog-wide keyboard equivalents the HIG requires:
 *   - Return / Enter  -> the default action (the dialog's default button)
 *   - Escape / Cmd-.  -> the Cancel action
 *
 * The default action deliberately does NOT fire when focus is on another button
 * or inside a multi-line text area, so those elements keep their own behavior
 * (activating the focused button, inserting a newline). Any handler that calls
 * `preventDefault()` upstream also suppresses it.
 *
 * Scope defaults to the whole document; pass `targetRef` to bind within a single
 * dialog so nested/stacked dialogs don't cross-fire.
 */
export type UseKeyboardEquivalentsOptions = {
	/** Fired on Return / Enter (the default button's action). */
	onDefault?: () => void;
	/** Fired on Escape or Command-period (the Cancel action). */
	onCancel?: () => void;
	/** When false the listener is not attached. Defaults to true. */
	enabled?: boolean;
	/** Element to scope the listener to. Defaults to `document`. */
	targetRef?: RefObject<HTMLElement | null>;
};

const isTextEntry = (el: EventTarget | null): boolean => {
	if (!(el instanceof HTMLElement)) return false;
	const tag = el.tagName;
	return tag === "TEXTAREA" || el.isContentEditable;
};

const isActivatable = (el: EventTarget | null): boolean => {
	if (!(el instanceof HTMLElement)) return false;
	return (
		el.tagName === "BUTTON" ||
		el.getAttribute("role") === "button" ||
		el.tagName === "A"
	);
};

export const useKeyboardEquivalents = ({
	onDefault,
	onCancel,
	enabled = true,
	targetRef,
}: UseKeyboardEquivalentsOptions): void => {
	useEffect(() => {
		if (!enabled) return;
		const node: HTMLElement | Document = targetRef?.current ?? document;

		const handler = (event: Event) => {
			const e = event as KeyboardEvent;
			if (e.defaultPrevented) return;

			// Cancel: Escape, or Command/Ctrl + "."
			if (
				onCancel &&
				(e.key === "Escape" || ((e.metaKey || e.ctrlKey) && e.key === "."))
			) {
				e.preventDefault();
				onCancel();
				return;
			}

			// Default action: Return / Enter, unless a text area or another
			// activatable element should handle it.
			if (
				onDefault &&
				(e.key === "Enter" || e.key === "Return") &&
				!e.metaKey &&
				!e.ctrlKey &&
				!isTextEntry(e.target) &&
				!isActivatable(e.target)
			) {
				e.preventDefault();
				onDefault();
			}
		};

		node.addEventListener("keydown", handler);
		return () => node.removeEventListener("keydown", handler);
	}, [enabled, onDefault, onCancel, targetRef]);
};

/**
 * Trap Tab focus within a container (for modal dialogs). Tab cycles forward
 * through focusable descendants, Shift-Tab backward, wrapping at the ends so
 * focus never leaves the dialog. Optionally focuses the first field on mount.
 */
export type UseFocusTrapOptions = {
	ref: RefObject<HTMLElement | null>;
	enabled?: boolean;
	/** Focus the first focusable element (or the container) on activation. */
	autoFocus?: boolean;
	/**
	 * Element to focus on activation instead of the first focusable one. Use it
	 * to give initial focus to a dialog's default button (HIG Ch.3 "Keyboard
	 * Navigation and Focus"): the default button should be focused so Return
	 * activates it and focus coincides with the default ring. Falls back to the
	 * first focusable element when the ref is empty.
	 */
	initialFocusRef?: RefObject<HTMLElement | null>;
};

// A dimmed control is never in the trap, however it is marked: a disabled
// `ClassicyButton` or `ClassicyCheckbox` keeps its `tabindex`, and a trap
// ending on one let Tab past it out of the dialog and sent Shift-Tab to a
// control that takes no focus (findings 5 and 25, C4).
const FOCUSABLE =
	'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]):not([disabled]):not([aria-disabled="true"])';

export const useFocusTrap = ({
	ref,
	enabled = true,
	autoFocus = true,
	initialFocusRef,
}: UseFocusTrapOptions): void => {
	useEffect(() => {
		if (!enabled) return;
		const container = ref.current;
		if (!container) return;

		const focusable = () =>
			Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
				(el) => el.offsetParent !== null || el === document.activeElement,
			);

		if (autoFocus) {
			const preferred = initialFocusRef?.current;
			(preferred ?? focusable()[0] ?? container).focus?.(
				classicyProgrammaticFocusOptions(),
			);
		}

		const handler = (e: KeyboardEvent) => {
			if (e.key !== "Tab") return;
			const items = focusable();
			if (items.length === 0) return;
			const first = items[0];
			const last = items[items.length - 1];
			const active = document.activeElement as HTMLElement | null;
			// The container itself holds the focus (an alert with no default
			// button): Shift-Tab wraps to the last item, not out of it.
			const target =
				e.shiftKey &&
				(active === first ||
					active === container ||
					!container.contains(active))
					? last
					: !e.shiftKey && active === last
						? first
						: null;
			if (!target) return;
			e.preventDefault();
			// A wrap onto the item that already holds the focus (a one-button
			// alert opened by the mouse, which drew no ring) moves nothing, so
			// the browser keeps `:focus-visible` off: given up and taken
			// again as the keyboard's, the item shows the keyboard's ring
			// (WCAG 2.4.7; Chromium and Firefox both need the blur).
			if (target === active) active.blur();
			target.focus({ focusVisible: true } as FocusOptions);
		};

		container.addEventListener("keydown", handler);
		return () => container.removeEventListener("keydown", handler);
	}, [ref, enabled, autoFocus, initialFocusRef]);
};
