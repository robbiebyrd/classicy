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
import { classicyProgrammaticFocusOptions } from "@/Appearance/useClassicyAppearanceInput.internal";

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
 * The window's own menu bar (the `window` placement). A menu never has the
 * keyboard, so a focus a press on its titles or items left there does not
 * count as the window's: the window takes its keyboard focus back from it.
 */
const WINDOW_MENU_BAR_SELECTOR = '[data-classicy-part="window-menu-bar"]';

/**
 * Whether `el` is a contenteditable host (a rich-text editor's root), whose
 * insertion point lives in the document's selection, not in the element: a
 * `focus()` alone puts it at the start in Chromium, and back where the
 * browser last had it in Firefox, never where the user left it.
 */
const isEditableHost = (el: HTMLElement): boolean =>
	el.isContentEditable === true ||
	(el.getAttribute("contenteditable") ?? "false") !== "false";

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

/**
 * Whether `el` can take the focus now: in the page, not disabled, and not
 * in a part of it that is out of the page's flow (a tab panel the tabs
 * hide, an inert part), where a browser's `focus()` does nothing.
 */
const canTakeFocus = (el: HTMLElement): boolean =>
	el.isConnected &&
	!(el as HTMLElement & { disabled?: boolean }).disabled &&
	el.closest("[hidden], [inert]") === null;

const inWindowFrame = (el: Element): boolean =>
	el.closest(WINDOW_FRAME_SELECTOR) !== null;

/** Where a document's selection is: collapsed or not, and its two ends. */
type ClassicySelectionPlace = {
	collapsed: boolean;
	anchorNode: Node | null;
	anchorOffset: number;
	focusNode: Node | null;
	focusOffset: number;
};

const selectionPlaceOf = (
	selection: Selection | null,
): ClassicySelectionPlace | null =>
	selection && {
		collapsed: selection.isCollapsed,
		anchorNode: selection.anchorNode,
		anchorOffset: selection.anchorOffset,
		focusNode: selection.focusNode,
		focusOffset: selection.focusOffset,
	};

const isSameSelectionPlace = (
	a: ClassicySelectionPlace | null,
	b: ClassicySelectionPlace | null,
): boolean =>
	a !== null &&
	b !== null &&
	a.collapsed === b.collapsed &&
	a.anchorNode === b.anchorNode &&
	a.anchorOffset === b.anchorOffset &&
	a.focusNode === b.focusNode &&
	a.focusOffset === b.focusOffset;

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
	/** Where the focus goes when the window has none to give back (#270). */
	initialFocusRef?: RefObject<HTMLElement | null>;
};

/**
 * Keeps a window's keyboard focus with it. The window owns the keyboard
 * while it is `active`, collapsed or not (Mac OS 8.1: text typed into Note
 * Pad while it was collapsed was in it when it was expanded; the
 * window-core report):
 *
 * - it remembers the last element of its contents that had the DOM focus
 *   (not its title bar's boxes or its own menu bar), and, for a
 *   contenteditable host, where its insertion point was when it lost the
 *   focus;
 * - when it stops owning the keyboard while the focus is still inside it
 *   (another window came forward by its title bar, a switch by the palette
 *   or a chord, none of which moves the DOM focus), the focus is given up,
 *   so no key reaches a window that is not the active one;
 * - when it owns the keyboard again (a switch back, a click on its title
 *   bar, the window in front closing, its application shown) the
 *   remembered element takes the focus, with its insertion point, or, with
 *   none (the window's first activation, or its contents drawn anew),
 *   `initialFocusRef`, as before (#270);
 * - while it owns the keyboard, a press in it that lands on nothing that
 *   takes the focus (a label, blank contents: the browser gives the focus
 *   to the desktop or the page) gives the focus back when it is let go,
 *   unless the press selected text: in 8.1 only a click in another field
 *   moves the insertion point.
 *
 * The focus is never taken from something already inside the window (a
 * click on one of its fields focuses that field before the window is
 * active; a focus on its own menu bar's menus does not count, since a menu
 * never has the keyboard), nor while a modal window is up (its focus trap
 * has the keyboard). Returns `restoreKeyboardFocus`, the same take-back for
 * a press on the active window's own title bar, which is no transition.
 */
export function useClassicyWindowKeyboardFocus({
	windowRef,
	windowNode,
	enabled,
	remembers,
	active,
	initialFocusRef,
}: ClassicyWindowKeyboardFocusOptions): { restoreKeyboardFocus: () => void } {
	const rememberedRef = useRef<HTMLElement | null>(null);
	// Where a contenteditable host's insertion point was when it lost the
	// focus (a live Range, so edits around it move it along).
	const caretRef = useRef<{ host: HTMLElement; range: Range } | null>(null);

	useEffect(() => {
		if (!enabled || !remembers || !windowNode) {
			rememberedRef.current = null;
			caretRef.current = null;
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
		const keepCaret = (event: FocusEvent) => {
			const host = event.target;
			if (!(host instanceof HTMLElement) || !isEditableHost(host)) return;
			const selection = host.ownerDocument.getSelection();
			if (!selection || selection.rangeCount === 0) return;
			const range = selection.getRangeAt(0);
			if (
				!host.contains(range.startContainer) ||
				!host.contains(range.endContainer)
			)
				return;
			caretRef.current = { host, range: range.cloneRange() };
		};
		windowNode.addEventListener("focusin", remember);
		windowNode.addEventListener("focusout", keepCaret);
		return () => {
			windowNode.removeEventListener("focusin", remember);
			windowNode.removeEventListener("focusout", keepCaret);
		};
	}, [enabled, remembers, windowNode]);

	const restoreKeyboardFocus = useCallback(() => {
		const el = windowRef.current;
		if (!el) return;
		const focused = el.ownerDocument.activeElement;
		if (
			focused &&
			focused !== el &&
			el.contains(focused) &&
			focused.closest(WINDOW_MENU_BAR_SELECTOR) === null
		)
			return;
		if (remembers && isClassicyModalWindowUp(el)) return;
		const remembered = rememberedRef.current;
		const initial = initialFocusRef?.current;
		const target =
			remembered && el.contains(remembered) && canTakeFocus(remembered)
				? remembered
				: initial && canTakeFocus(initial)
					? initial
					: null;
		if (!target) return;
		// The ring only after a keyboard gesture (the window-chrome track).
		target.focus(classicyProgrammaticFocusOptions({ preventScroll: true }));
		// The insertion point the host had, put back: its focus alone moves it.
		const caret = caretRef.current;
		if (
			caret &&
			caret.host === target &&
			target.contains(caret.range.startContainer) &&
			target.contains(caret.range.endContainer)
		) {
			const selection = target.ownerDocument.getSelection();
			selection?.removeAllRanges();
			selection?.addRange(caret.range);
		}
	}, [windowRef, initialFocusRef, remembers]);

	// Only the TRANSITIONS of owning the keyboard move the DOM focus, never a
	// render and never the mount: of several windows restored together only
	// the one the store has focused ever gains it, and a window that mounts
	// without it has nothing to give up. Collapsing is no transition: a
	// collapsed window keeps its focus (its contents are clipped, not hidden,
	// ClassicyWindow.scss), and the keys typed go into it.
	const ownsKeyboard = active;
	const wasRef = useRef(false);
	useEffect(() => {
		const was = wasRef.current;
		wasRef.current = enabled && ownsKeyboard;
		if (!enabled) return;
		if (ownsKeyboard && !was) {
			restoreKeyboardFocus();
			return;
		}
		if (!remembers || !was || ownsKeyboard) return;
		const el = windowRef.current;
		const focused = el?.ownerDocument.activeElement;
		if (!el || !(focused instanceof HTMLElement) || !el.contains(focused))
			return;
		focused.blur();
	}, [enabled, remembers, ownsKeyboard, restoreKeyboardFocus, windowRef]);

	// A press in the window that lands on nothing taking the focus (a label,
	// blank contents, a disabled control) gives the focus to whatever the
	// browser finds above it, the desktop's root (`tabIndex` -1) or the page,
	// and the keys typed next went nowhere. Let go, the window takes its
	// focus back, unless the press selected text (a drag across a PDF's text
	// layer). The press's default is never prevented, so selecting works.
	// Pointer events, since a press on a disabled control dispatches no
	// `mousedown` or `mouseup` (in Chromium and Firefox), only the pointer's,
	// and still moves the focus.
	//
	// The check belongs to that one press: it runs at the press's own
	// release (the same pointer), and, for a primary press, again at the
	// click that ends it, which a touch's focus change comes before (the
	// mouse events a touch sends follow its `pointerup`). Then it stops
	// waiting. A right or middle press sends no `click` (an `auxclick`, a
	// `contextmenu`), so it stops at its release: waiting on, the next
	// release anywhere, a press on the host page outside the desktop
	// included, handed the keyboard back to the window (fix round 2, finding
	// 4). Another pointer's release or click (a second finger) is not this
	// press's; a cancelled press stops at its `pointercancel`; and a primary
	// press released with no click yet stops at the next press anywhere,
	// since its click is not coming then.
	//
	// "The press selected text" is this press's doing only: the selection
	// as the press found it is kept, and the take-back is skipped only when
	// the release finds an uncollapsed selection the press made. A word left
	// selected in a rich-text document (this window's or one behind) is no
	// reason to leave the keyboard on the desktop: the press on a label
	// cannot change it (window contents are `user-select: none`), and the
	// keys typed next were lost (fix round 2, finding 5).
	const ownsKeyboardRef = useRef(ownsKeyboard);
	ownsKeyboardRef.current = ownsKeyboard;
	useEffect(() => {
		if (!enabled || !remembers || !ownsKeyboard || !windowNode) return;
		const doc = windowNode.ownerDocument;
		let press: {
			pointerId: number;
			primary: boolean;
			released: boolean;
			selection: ClassicySelectionPlace | null;
		} | null = null;
		const checkRelease = () => {
			if (!ownsKeyboardRef.current || !press) return;
			const focused = doc.activeElement;
			const onNothing =
				!focused ||
				focused === doc.body ||
				focused === doc.documentElement ||
				focused.classList.contains("classicyDesktop");
			if (!onNothing) return;
			const selection = doc.getSelection();
			if (
				selection &&
				!selection.isCollapsed &&
				!isSameSelectionPlace(selectionPlaceOf(selection), press.selection)
			)
				return;
			restoreKeyboardFocus();
		};
		const stopWaiting = () => {
			if (!press) return;
			press = null;
			doc.removeEventListener("pointerup", onRelease, true);
			doc.removeEventListener("pointercancel", onCancel, true);
			doc.removeEventListener("click", onClick, true);
			doc.removeEventListener("pointerdown", onAnyPress, true);
		};
		const onRelease = (event: PointerEvent) => {
			if (!press || press.released || event.pointerId !== press.pointerId)
				return;
			checkRelease();
			// No other press than a primary one has a click to wait for.
			if (!press.primary) {
				stopWaiting();
				return;
			}
			press.released = true;
			// Its click comes before any later press; one that does not ends
			// the wait (a press in this window arms again, after this, from
			// its own listener).
			doc.addEventListener("pointerdown", onAnyPress, true);
		};
		const onCancel = (event: PointerEvent) => {
			if (press && event.pointerId === press.pointerId) stopWaiting();
		};
		const onClick = () => {
			if (!press?.released) return;
			checkRelease();
			stopWaiting();
		};
		const onAnyPress = () => stopWaiting();
		const onPress = (event: PointerEvent) => {
			stopWaiting();
			press = {
				pointerId: event.pointerId,
				primary: event.button === 0,
				released: false,
				selection: selectionPlaceOf(doc.getSelection()),
			};
			doc.addEventListener("pointerup", onRelease, true);
			doc.addEventListener("pointercancel", onCancel, true);
			// Only a primary press has a click; any other stops at its release.
			doc.addEventListener("click", onClick, true);
		};
		windowNode.addEventListener("pointerdown", onPress);
		return () => {
			windowNode.removeEventListener("pointerdown", onPress);
			stopWaiting();
		};
	}, [enabled, remembers, ownsKeyboard, windowNode, restoreKeyboardFocus]);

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
