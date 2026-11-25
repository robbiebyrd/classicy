/**
 * A window's hold on the keyboard. In Mac OS only the active window has it:
 * a window that stops being active keeps its insertion point's place but not
 * the keys, and has them back when it is active again. Observed on Mac OS
 * 8.1 (Infinite Mac, Note Pad; captures in the window-core report): text
 * typed into Note Pad, the Finder brought forward from the Application menu
 * (a key typed then went to the Finder), Note Pad brought forward again from
 * the menu, or by a click on its title bar, and the next key typed went into
 * its text where the insertion point had been. 8.5 does the same after
 * Command-Tab.
 *
 * In a page the keys go to the element with the DOM focus, so the window
 * remembers the last element of its contents that had the focus, gives the
 * focus up when it stops being the active window, and takes it back when it
 * is active again.
 */

import { type RefObject, useCallback, useEffect, useRef } from "react";

/** The class of an open modal window's root (`ClassicyWindow`). */
const MODAL_WINDOW_SELECTOR = ".classicyWindowModal";

/**
 * The window's own frame, as against its contents: its title bar (the close,
 * zoom and collapse boxes take the focus for the keyboard's sake) and, where
 * the package puts the menus in the windows, its menu bar. Neither is where
 * a window's typing goes, so neither is what it remembers.
 */
const WINDOW_FRAME_SELECTOR =
	'.classicyWindowTitleBar, [data-classicy-part="window-menu-bar"]';

/**
 * Whether a modal window (a dialog or an alert) is up on the desktop `el` is
 * on. A hidden application's modal stays mounted with `display: none` and
 * does not count.
 */
export function isClassicyModalWindowUp(el: Element): boolean {
	const scope: ParentNode = el.closest(".classicyDesktop") ?? el.ownerDocument;
	return Array.from(
		scope.querySelectorAll<HTMLElement>(MODAL_WINDOW_SELECTOR),
	).some((modal) => modal.style.display !== "none");
}

/** Whether `el` can take the focus now: in the page and not disabled. */
const canTakeFocus = (el: HTMLElement): boolean =>
	el.isConnected && !(el as HTMLElement & { disabled?: boolean }).disabled;

const inWindowFrame = (el: Element): boolean =>
	el.closest(WINDOW_FRAME_SELECTOR) !== null;

// The take-back of each window that owns the keyboard now (one, on a
// desktop): what `restoreClassicyActiveWindowKeyboardFocus` calls.
const keyboardOwners = new Set<() => void>();

/**
 * Has the active window take its keyboard focus back, by its own rule (the
 * element it remembers, else its `initialFocusRef`; nothing while something
 * inside it has the focus or a modal window is up). For whatever takes the
 * DOM focus off a window that stays the active one: a menu, which in Mac OS
 * never has the keyboard (`useClassicyMenuKeyboardReturn`).
 */
export function restoreClassicyActiveWindowKeyboardFocus(): void {
	for (const restore of [...keyboardOwners]) restore();
}

export type ClassicyWindowKeyboardFocusOptions = {
	/** The window's root element. */
	windowRef: RefObject<HTMLElement | null>;
	/**
	 * The window's live root (state, so the listener follows a replaced node);
	 * `null` while the window is closed.
	 */
	windowNode: HTMLElement | null;
	/**
	 * Whether the window takes the focus at all here: not a modal, whose
	 * focus trap has it.
	 */
	enabled: boolean;
	/**
	 * Whether the window remembers its focus and gives it up: not a floating
	 * window (Apple Guide's, the Application Switcher's palette), which is
	 * active beside the front application's window and never has the
	 * keyboard to itself. It still hands the focus to `initialFocusRef` when
	 * it becomes the focused one.
	 */
	remembers: boolean;
	/**
	 * Whether the window is the active one, on screen: the store's focused
	 * window, open, its application shown.
	 */
	active: boolean;
	/** Whether the window is collapsed to its title bar. */
	collapsed: boolean;
	/** Where the focus goes when the window has none to give back (#270). */
	initialFocusRef?: RefObject<HTMLElement | null>;
};

/**
 * Keeps a window's keyboard focus with it. The window owns the keyboard
 * while it is `active` and not `collapsed`:
 *
 * - it remembers the last element of its contents that had the DOM focus
 *   (not its title bar's boxes or its own menu bar);
 * - when it stops owning the keyboard while the focus is still inside it
 *   (another window came forward by its title bar, a switch by the palette
 *   or a chord, a click on the desktop, none of which moves the DOM focus),
 *   the focus is given up, so no key reaches a window that is not the active
 *   one. A window that only collapsed keeps a focus on its title bar: the
 *   collapse box a key just pressed stays where the keyboard is;
 * - when it owns the keyboard again (a switch back, a click on its title
 *   bar, the window in front closing, its application shown, the window
 *   expanded) the remembered element takes the focus, or, with none (the
 *   window's first activation, or its contents drawn anew), `initialFocusRef`,
 *   as before (#270).
 *
 * The focus is never taken from something already inside the window (a
 * click on one of its fields focuses that field before the window is
 * active), nor while a modal window is up (its focus trap has the keyboard).
 * Returns `restoreKeyboardFocus`, the same take-back for a press on the
 * active window's own title bar, which is no transition.
 */
export function useClassicyWindowKeyboardFocus({
	windowRef,
	windowNode,
	enabled,
	remembers,
	active,
	collapsed,
	initialFocusRef,
}: ClassicyWindowKeyboardFocusOptions): { restoreKeyboardFocus: () => void } {
	const rememberedRef = useRef<HTMLElement | null>(null);

	useEffect(() => {
		if (!enabled || !remembers || !windowNode) {
			rememberedRef.current = null;
			return;
		}
		const remember = (event: FocusEvent) => {
			const target = event.target;
			if (
				target instanceof HTMLElement &&
				target !== windowNode &&
				!inWindowFrame(target)
			)
				rememberedRef.current = target;
		};
		windowNode.addEventListener("focusin", remember);
		return () => windowNode.removeEventListener("focusin", remember);
	}, [enabled, remembers, windowNode]);

	const restoreKeyboardFocus = useCallback(() => {
		const el = windowRef.current;
		if (!el) return;
		const focused = el.ownerDocument.activeElement;
		if (focused && focused !== el && el.contains(focused)) return;
		if (remembers && isClassicyModalWindowUp(el)) return;
		const remembered = rememberedRef.current;
		const target =
			remembered && el.contains(remembered) && canTakeFocus(remembered)
				? remembered
				: initialFocusRef?.current;
		if (!target) return;
		target.focus({ preventScroll: true });
	}, [windowRef, initialFocusRef, remembers]);

	// Only the TRANSITIONS of owning the keyboard move the DOM focus, never a
	// render and never the mount: of several windows restored together only
	// the one the store has focused ever gains it, and a window that mounts
	// without it has nothing to give up.
	const ownsKeyboard = active && !collapsed;
	const wasRef = useRef({ active: false, ownsKeyboard: false });
	useEffect(() => {
		const was = wasRef.current;
		wasRef.current = enabled
			? { active, ownsKeyboard }
			: { active: false, ownsKeyboard: false };
		if (!enabled) return;
		if (ownsKeyboard && !was.ownsKeyboard) {
			restoreKeyboardFocus();
			return;
		}
		if (!remembers) return;
		const stoppedBeingActive = was.active && !active;
		const collapsedInPlace = was.ownsKeyboard && !ownsKeyboard && active;
		if (!stoppedBeingActive && !collapsedInPlace) return;
		const el = windowRef.current;
		const focused = el?.ownerDocument.activeElement;
		if (!el || !(focused instanceof HTMLElement) || !el.contains(focused))
			return;
		// Collapsed and still the active window: its title bar is in use.
		if (collapsedInPlace && inWindowFrame(focused)) return;
		focused.blur();
	}, [
		enabled,
		remembers,
		active,
		ownsKeyboard,
		restoreKeyboardFocus,
		windowRef,
	]);

	// While it owns the keyboard, the window answers
	// `restoreClassicyActiveWindowKeyboardFocus`.
	useEffect(() => {
		if (!enabled || !remembers || !ownsKeyboard) return;
		keyboardOwners.add(restoreKeyboardFocus);
		return () => {
			keyboardOwners.delete(restoreKeyboardFocus);
		};
	}, [enabled, remembers, ownsKeyboard, restoreKeyboardFocus]);

	return { restoreKeyboardFocus };
}
