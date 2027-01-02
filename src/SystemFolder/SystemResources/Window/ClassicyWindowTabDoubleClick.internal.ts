/**
 * The second press of a double click on a pop-up window's tab.
 *
 * The first click opens or closes the window at its release, which takes the
 * tab from under the pointer: what lies there next is the desktop, a window
 * behind, or the contents of the window just opened. A double click does no
 * more than its first click, so the rest of it is kept from the page: every
 * mouse event the browser counts as a second or later click (`detail`), from
 * its press to its `dblclick`, and that press's own pointer events.
 *
 * The browser decides what a double click is. It counts it on the mouse
 * events alone, and `pointerdown` comes before them, so that one is judged
 * here: soon after the click's press, and at the same place. Presses inside
 * an iframe are its own page's, which nothing here hears.
 *
 * Nothing listens until a tab is clicked, and the next press that is no part
 * of a double click ends it.
 */

/** How long after the first press the second may come (ms), as browsers have it. */
const DOUBLE_CLICK_TIME = 500;

/** How far from the click, across or down, that press may be. */
const DOUBLE_CLICK_REACH = 5;

const MOUSE_EVENTS = ["mousedown", "mouseup", "click", "dblclick"] as const;
const POINTER_EVENTS = ["pointerdown", "pointerup", "pointercancel"] as const;

let release: (() => void) | null = null;

/**
 * Takes the rest of a double click that began with the click `event` ended
 * (its `mouseup`), pressed at `pressedAt` (an event's `timeStamp`), wherever
 * in the page it lands.
 */
export function takeClassicyTabDoubleClick(
	event: Pick<MouseEvent, "clientX" | "clientY" | "view">,
	pressedAt: number,
): void {
	release?.();
	const view = event.view ?? window;
	const { clientX, clientY } = event;
	let takingPointer = false;

	const onPointer = (e: PointerEvent) => {
		if (e.type === "pointerdown")
			takingPointer =
				e.button === 0 &&
				e.timeStamp - pressedAt <= DOUBLE_CLICK_TIME &&
				Math.abs(e.clientX - clientX) <= DOUBLE_CLICK_REACH &&
				Math.abs(e.clientY - clientY) <= DOUBLE_CLICK_REACH;
		// Its default is left alone: preventing a `pointerdown`'s would take the
		// mouse events that say whether this is a double click.
		if (takingPointer) e.stopImmediatePropagation();
	};
	const onMouse = (e: MouseEvent) => {
		if (e.detail >= 2) {
			// No focus moves and no text is selected either.
			e.preventDefault();
			e.stopImmediatePropagation();
		} else if (e.type === "mousedown") {
			release?.();
		}
	};

	// Before any other listener of the page's.
	for (const type of POINTER_EVENTS)
		view.addEventListener(type, onPointer, true);
	for (const type of MOUSE_EVENTS) view.addEventListener(type, onMouse, true);
	release = () => {
		release = null;
		for (const type of POINTER_EVENTS)
			view.removeEventListener(type, onPointer, true);
		for (const type of MOUSE_EVENTS)
			view.removeEventListener(type, onMouse, true);
	};
}
