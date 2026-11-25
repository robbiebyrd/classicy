import { useSyncExternalStore } from "react";

/**
 * What the menu bar needs to know about a modal window that is up beyond its
 * store record (which carries its kind, `fixedModal`): whether it holds an
 * editable text field, under which Mac OS keeps the Edit menu's clipboard
 * commands (HIGOS7 1995 pp. 187 and 191, Figures 6-11 and 6-15; Mac OS 8.1
 * observed on Infinite Mac).
 */
export type ClassicyModalWindowTraits = {
	/** It holds an editable text field (an enabled, writable text input,
	 *  text area or content-editable element). */
	editsText: boolean;
	/** It is a movable alert box (`ClassicyAlert`'s window with its red
	 *  title bar, `classicyAlertMovableWindow`), under which Mac OS 8.5
	 *  dims the Apple menu and Help's items as under a fixed modal but
	 *  leaves the Application menu enabled. Optional: absent is `false`. */
	alert?: boolean;
};

// Session-only, one entry per mounted, open modal window, written by the
// window itself (ClassicyWindow) and read by the menu bars.
const traits = new Map<string, ClassicyModalWindowTraits>();
const listeners = new Set<() => void>();

const keyOf = (appId: string, windowId: string) => `${appId}\u0000${windowId}`;

/**
 * Records (or, with `undefined`, forgets) a modal window's traits. Listeners
 * hear only a change.
 */
export function setClassicyModalWindowTraits(
	appId: string,
	windowId: string,
	next: ClassicyModalWindowTraits | undefined,
): void {
	const key = keyOf(appId, windowId);
	const prev = traits.get(key);
	if (next === undefined) {
		if (!prev) return;
		traits.delete(key);
	} else {
		const alert = next.alert === true;
		if (prev && prev.editsText === next.editsText && prev.alert === alert)
			return;
		traits.set(key, { editsText: next.editsText, alert });
	}
	for (const listener of listeners) listener();
}

/** A modal window's recorded traits, `undefined` when none are recorded. */
export function getClassicyModalWindowTraits(
	appId: string,
	windowId: string,
): ClassicyModalWindowTraits | undefined {
	return traits.get(keyOf(appId, windowId));
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

/** `getClassicyModalWindowTraits`, re-read when any modal's traits change. */
export function useClassicyModalWindowTraits(
	appId: string | undefined,
	windowId: string | undefined,
): ClassicyModalWindowTraits | undefined {
	return useSyncExternalStore(
		subscribe,
		() =>
			appId !== undefined && windowId !== undefined
				? traits.get(keyOf(appId, windowId))
				: undefined,
		() => undefined,
	);
}

const TEXT_INPUT_TYPES = new Set([
	"text",
	"search",
	"url",
	"tel",
	"email",
	"password",
	"number",
]);

/**
 * Whether `el` is an editable text field: an enabled, writable text input or
 * text area, or a content-editable element (or one inside it).
 */
export function classicyIsEditableTextField(el: Element | null): boolean {
	if (el instanceof HTMLInputElement)
		return TEXT_INPUT_TYPES.has(el.type) && !el.disabled && !el.readOnly;
	if (el instanceof HTMLTextAreaElement) return !el.disabled && !el.readOnly;
	if (!(el instanceof HTMLElement)) return false;
	if (el.isContentEditable) return true;
	// The nearest `contenteditable` around it decides (where a DOM, jsdom's,
	// has no `isContentEditable`).
	return isEditableValue(
		el.closest("[contenteditable]")?.getAttribute("contenteditable"),
	);
}

const isEditableValue = (value: string | null | undefined): boolean =>
	value === "" || value === "true" || value === "plaintext-only";

/**
 * Whether `root` holds an editable text field: an enabled, writable text
 * input or text area, or a content-editable element.
 */
export function classicyHoldsEditableText(root: ParentNode): boolean {
	for (const el of root.querySelectorAll(
		"input, textarea, [contenteditable]",
	)) {
		if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
			if (classicyIsEditableTextField(el)) return true;
		} else if (isEditableValue(el.getAttribute("contenteditable"))) {
			return true;
		}
	}
	return false;
}
