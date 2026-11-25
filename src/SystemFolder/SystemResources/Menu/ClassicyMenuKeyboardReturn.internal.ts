/**
 * A menu never has the keyboard in Mac OS: with a menu pulled down, and
 * after a command is chosen or the menu let go, the insertion point is still
 * in the active window, and the next key goes there (Mac OS 8.1, Note Pad;
 * the window-core report). In a page the press on a menu title moves the
 * DOM focus off the window's text, to the title (it takes the focus from a
 * press) or the page, so when a menu bar's menus close (a command chosen,
 * the open title pressed again, a press elsewhere) the active window takes
 * its keyboard focus back (`restoreClassicyActiveWindowKeyboardFocus`: the
 * element it remembers, else its `initialFocusRef`).
 *
 * Only for menus the pointer opened: a title opened with Return while it
 * has the focus keeps the focus, as before. And a focus that ended anywhere
 * but on the bar or the page (a command that put it in a field, a dialog's
 * trap) is left alone.
 */

import { type MouseEvent, type RefObject, useEffect, useRef } from "react";
import { withClassicyAppearanceInput } from "@/Appearance/useClassicyAppearanceInput.internal";
import { restoreClassicyActiveWindowKeyboardFocus } from "@/SystemFolder/SystemResources/Window/ClassicyWindowKeyboardFocus.internal";

/**
 * Returns the keyboard to the active window when the menus of `barRef`'s
 * menu bar close: `open` is whether one of its titles has its menu down.
 */
export function useClassicyMenuKeyboardReturn(
	open: boolean,
	barRef: RefObject<HTMLElement | null>,
): void {
	// How the menus now down were opened; null with none down.
	const openedWithRef = useRef<"pointer" | "keyboard" | null>(null);
	useEffect(() => {
		if (open) {
			// Moving from title to title keeps the first press's reading.
			openedWithRef.current ??= withClassicyAppearanceInput().input;
			return;
		}
		const openedWith = openedWithRef.current;
		openedWithRef.current = null;
		if (openedWith !== "pointer") return;
		const focused = document.activeElement;
		if (
			focused &&
			focused !== document.body &&
			!barRef.current?.contains(focused)
		)
			return;
		restoreClassicyActiveWindowKeyboardFocus();
	}, [open, barRef]);
}

/**
 * Whether a press on `target` may take the DOM focus: a menu title or item
 * (its menus give the keyboard back when they close, above) or a field a
 * host's widget holds. Anything else on a menu bar or the Control Strip (the
 * clock, the bar's empty stretch, an extension's button, a module, the
 * strip's tab, arrows and collapse box) never has the keyboard in Mac OS:
 * 8.1's Note Pad kept its insertion point after a click on the clock and
 * after a Control Strip module was held and let go.
 */
const takesFocusFromPress = (target: EventTarget | null): boolean =>
	target instanceof Element &&
	target.closest(
		'[role="menuitem"], [role="menuitemcheckbox"], input, textarea, select, [contenteditable]:not([contenteditable="false"])',
	) !== null;

/**
 * A `mousedown` handler for a menu bar or the Control Strip: a press there
 * that is not on a menu title or item moves no DOM focus (its default is
 * prevented), so the active window keeps the keyboard; its click still
 * reaches whatever was pressed. Only presses on `root`'s own elements, not
 * on a pop-up a component inside it portals elsewhere (React hands their
 * events up its tree).
 */
export function keepClassicyKeyboardOnPress(
	event: MouseEvent<HTMLElement>,
): void {
	const target = event.target;
	if (!(target instanceof Node) || !event.currentTarget.contains(target))
		return;
	if (takesFocusFromPress(target)) return;
	event.preventDefault();
}
