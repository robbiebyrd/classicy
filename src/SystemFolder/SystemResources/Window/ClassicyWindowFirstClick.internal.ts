/**
 * The first click in a window that is not the active one only brings it
 * forward (HIG7 p.139: "the click activates the window, but makes no other
 * changes. To make a selection in an application window, the user must
 * click again. This behavior protects the user from losing an existing
 * selection … reinstate the window just the way it was"). Mac OS 8.1 and
 * 8.5 both: Note Pad reading "abcdefghijklmnop", the Finder brought forward,
 * one click in Note Pad's text after "abc" brought the window forward with
 * its insertion point still at the end, and the key typed next went there
 * ("abcdefghijklmnopx"); 8.5's Appearance window came forward from a click
 * on a tab without switching tabs (the window-core report, round 3).
 *
 * So a primary press in the contents of a document window that is not the
 * active one (it is not focused, or its application is not in front) is
 * taken as the window's own: none of its contents hears the press, its
 * release or its click (no caret placed, no button pressed, no drag or
 * selection started), the press's default is prevented (no focus moves, so
 * the window's keyboard focus comes back where it was,
 * `useClassicyWindowKeyboardFocus`), and the window comes forward at the
 * press. The page around the window still hears it, as a press on the
 * window's root: the mouse events are dispatched again there (a copy, so a
 * menu open elsewhere closes on it, the application's container takes its
 * click), and the pointer events stop at the root.
 *
 * Left alone: the window's own chrome (its title bar, which drags on the
 * first press, its frame edges and its own menu bar), the elements
 * `clickThrough` selects (the Finder's icons: the first click on an icon in
 * an inactive Finder window selects it too, 8.1 and 8.5), a right, middle or
 * Control press (the contextual-menu click, which focuses the window
 * first), and floating and modal windows, which have their own rules.
 */

import { type RefObject, useEffect } from "react";

/** A window's own chrome, which a first press may use. */
const WINDOW_CHROME_SELECTOR = [
	".classicyWindowTitleBar",
	".classicyWindowFrameEdge",
	'[data-classicy-part="window-menu-bar"]',
].join(", ");

/** What a window's first click needs to know, read when a press comes. */
export type ClassicyWindowFirstClickState = {
	/** The window is a document window that is not the active one. */
	inactive: boolean;
	/** Brings the window forward. */
	activate: () => void;
	/** Elements whose first click acts as well (a CSS selector). */
	clickThrough?: string;
};

const MOUSE_EVENTS = ["mousedown", "mouseup", "click"] as const;
const POINTER_EVENTS = ["pointerdown", "pointerup", "pointercancel"] as const;

/**
 * Takes the first click in `windowNode`'s contents while
 * `state.current.inactive` (above). `state` is read at each press.
 */
export function useClassicyWindowFirstClick(
	windowNode: HTMLElement | null,
	state: RefObject<ClassicyWindowFirstClickState>,
): void {
	useEffect(() => {
		if (!windowNode) return;
		// The press being taken: from its pointerdown (or its mousedown, for
		// a press with none) to its click, or to the next press. A pointer's
		// decision waits for its mousedown (a touch sends it after its
		// pointerup).
		let taking = false;
		let pointerDecided: boolean | null = null;

		const isFirstClick = (event: MouseEvent): boolean => {
			const current = state.current;
			if (!current?.inactive) return false;
			if (event.button !== 0 || event.ctrlKey) return false;
			const target = event.target;
			if (!(target instanceof Element) || target === windowNode) return false;
			if (!windowNode.contains(target)) return false;
			const chrome = target.closest(WINDOW_CHROME_SELECTOR);
			if (chrome && chrome.closest(".classicyWindow") === windowNode)
				return false;
			if (current.clickThrough) {
				try {
					if (target.closest(current.clickThrough)) return false;
				} catch {
					// A selector the browser cannot read selects nothing.
				}
			}
			return true;
		};

		// The page hears the press as one on the window itself.
		const again = (event: MouseEvent) => {
			const Copy = event.constructor as typeof MouseEvent;
			windowNode.dispatchEvent(new Copy(event.type, event));
		};

		const onPointer = (event: PointerEvent) => {
			if (event.target === windowNode) return;
			if (event.type === "pointerdown") {
				taking = isFirstClick(event);
				pointerDecided = taking;
			}
			if (taking) event.stopPropagation();
		};

		const onMouse = (event: MouseEvent) => {
			if (event.target === windowNode) return;
			if (event.type === "mousedown") {
				// A press with no pointerdown of its own (a script's) is
				// judged here.
				taking = pointerDecided ?? isFirstClick(event);
				pointerDecided = null;
				if (!taking) return;
				event.preventDefault();
				event.stopPropagation();
				state.current?.activate();
				again(event);
				return;
			}
			if (!taking) return;
			event.preventDefault();
			event.stopPropagation();
			if (event.type === "click") taking = false;
			again(event);
		};

		for (const type of POINTER_EVENTS)
			windowNode.addEventListener(type, onPointer, true);
		for (const type of MOUSE_EVENTS)
			windowNode.addEventListener(type, onMouse, true);
		return () => {
			for (const type of POINTER_EVENTS)
				windowNode.removeEventListener(type, onPointer, true);
			for (const type of MOUSE_EVENTS)
				windowNode.removeEventListener(type, onMouse, true);
		};
	}, [windowNode, state]);
}
