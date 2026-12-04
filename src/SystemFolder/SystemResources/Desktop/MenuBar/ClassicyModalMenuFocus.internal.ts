import { type RefObject, useContext, useEffect } from "react";
import { ClassicyMenuContext } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuContext";

/**
 * The keyboard under a modal window or alert, as Mac OS 8.1 keeps it
 * (observed on Infinite Mac, Finder's Page Setup alert): the menus never take
 * it from the dialog. Pulling a dimmed menu down and letting it go leaves
 * Return and Escape answering the alert; while a menu is down they do
 * nothing, and the menu stays down.
 *
 * A press on a surface the modal's scrim does not cover (a menu bar, raised
 * over every modal, or the floating layer, Apple Guide's windows) would move
 * the browser's focus there, out of the modal, whose keyboard handlers
 * (`useKeyboardEquivalents`, `useFocusTrap`) listen on its own element. So,
 * while a modal is up, a mouse-down on `ref`'s element has its default action
 * (moving the focus) prevented; the press still opens a menu, chooses an
 * item, drags a window or pages a guide, since its `click` and the handlers
 * of the gesture still run. Keyboard users reach the bar's enabled items as
 * on Mac OS, by their keyboard equivalents, which the shortcut dispatcher
 * takes at the document whatever holds the focus.
 */
export const useClassicyPressKeepsModalFocus = (
	ref: RefObject<HTMLElement | null>,
	modalUp: boolean,
): void => {
	useEffect(() => {
		const el = ref.current;
		if (!modalUp || !el) return;
		const keepFocus = (event: MouseEvent) => event.preventDefault();
		// A native listener, not React's: a menu-bar extension portals into
		// the bar from elsewhere in the React tree, and its presses bubble
		// through the bar's element only in the DOM.
		el.addEventListener("mousedown", keepFocus);
		return () => el.removeEventListener("mousedown", keepFocus);
	}, [ref, modalUp]);
};

// The keys that are only modifiers: holding one down types nothing.
const MODIFIER_KEYS = new Set([
	"Alt",
	"AltGraph",
	"CapsLock",
	"Control",
	"Fn",
	"Meta",
	"OS",
	"Shift",
]);

/**
 * While a menu of the bar this runs in (its `ClassicyMenuProvider`) is down
 * over a modal, a key the modal would take does nothing, as 8.1's menus hold
 * the keyboard while they are down: Return and Escape leave the alert and the
 * menu as they are (observed on Infinite Mac). Keyboard equivalents (a chord
 * with Control, Option or Command) are left to the shortcut dispatcher.
 * Listens on `window` in the capture phase, before the modal's own handlers
 * and a focused button's activation.
 */
export const useClassicyMenuHoldsKeysOverModal = (modalUp: boolean): void => {
	const { menuBarActive } = useContext(ClassicyMenuContext);
	useEffect(() => {
		if (!modalUp || !menuBarActive) return;
		const hold = (event: KeyboardEvent) => {
			if (event.ctrlKey || event.altKey || event.metaKey) return;
			if (MODIFIER_KEYS.has(event.key)) return;
			event.preventDefault();
			event.stopPropagation();
		};
		window.addEventListener("keydown", hold, true);
		window.addEventListener("keypress", hold, true);
		return () => {
			window.removeEventListener("keydown", hold, true);
			window.removeEventListener("keypress", hold, true);
		};
	}, [modalUp, menuBarActive]);
};
