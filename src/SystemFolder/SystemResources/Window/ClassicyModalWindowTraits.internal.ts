import { useSyncExternalStore } from "react";

/**
 * What the menu bar needs to know about a modal window that is up, beyond
 * its store record: whether it is a fixed modal (an alert, or a dialog the
 * user cannot move) and whether it holds an editable text field. Mac OS
 * keeps different menus available under each (HIGOS7 1995 pp. 187 and 191,
 * Figures 6-11 and 6-15; Mac OS 8.1 observed on Infinite Mac).
 */
export type ClassicyModalWindowTraits = {
	/** An alert or a modal dialog box the user cannot move. */
	fixed: boolean;
	/** It holds an editable text field (an enabled, writable text input,
	 *  text area or content-editable element). */
	editsText: boolean;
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
		if (prev && prev.fixed === next.fixed && prev.editsText === next.editsText)
			return;
		traits.set(key, { fixed: next.fixed, editsText: next.editsText });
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
 * Whether `root` holds an editable text field: an enabled, writable text
 * input or text area, or a content-editable element.
 */
export function classicyHoldsEditableText(root: ParentNode): boolean {
	for (const el of root.querySelectorAll(
		"input, textarea, [contenteditable]",
	)) {
		if (el instanceof HTMLInputElement) {
			if (TEXT_INPUT_TYPES.has(el.type) && !el.disabled && !el.readOnly)
				return true;
		} else if (el instanceof HTMLTextAreaElement) {
			if (!el.disabled && !el.readOnly) return true;
		} else {
			const editable = el.getAttribute("contenteditable");
			if (
				editable === "" ||
				editable === "true" ||
				editable === "plaintext-only"
			)
				return true;
		}
	}
	return false;
}
