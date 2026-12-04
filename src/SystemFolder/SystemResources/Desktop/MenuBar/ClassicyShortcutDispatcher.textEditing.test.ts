import { createEvent, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

// RM-1 of the feature-review integration's shell items (re-review 1): the
// dispatcher consumes every claimed chord, a dimmed item's too (8.1 runs
// nothing for a dimmed item's equivalent), but typed in a text field a chord
// the field itself acts on is the field's: Ctrl+Backspace still deletes a
// word in an <input>, a <textarea> or a content-editable element when the
// Finder's Move To Trash (⌃⌫) is dimmed. Any other claimed chord is still
// consumed there, and an enabled item still runs.

const dispatch = vi.fn();
let store: unknown;
vi.mock(
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils",
	() => ({
		useAppManager: (sel: (s: unknown) => unknown) => sel(store),
		useAppManagerDispatch: () => dispatch,
	}),
);

import { useClassicyShortcutDispatcher } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyShortcutDispatcher";
import { collectMenuChords } from "@/SystemFolder/SystemResources/Menu/ClassicyKeyboardShortcut";

const trash = vi.fn();
const save = vi.fn();
const kill = vi.fn();
const finderMenu = (dimmed: boolean): ClassicyMenuItem[] => [
	{
		id: "file",
		title: "File",
		menuChildren: [
			{
				id: "trash",
				title: "Move To Trash",
				keyboardShortcut: "⌃⌫",
				disabled: dimmed,
				onClickFunc: trash,
			},
			{
				id: "save",
				title: "Save",
				keyboardShortcut: "⌃S",
				disabled: dimmed,
				onClickFunc: save,
			},
			{
				id: "kill",
				title: "Kill",
				keyboardShortcut: "⌃K",
				disabled: dimmed,
				onClickFunc: kill,
			},
		],
	},
];

const seed = (menu: ClassicyMenuItem[]) => {
	store = {
		System: {
			Manager: {
				Applications: { focusedAppId: "Finder.app", apps: {} },
				Keyboard: {
					app: { "Finder.app": collectMenuChords(menu) },
					system: [],
					global: {},
				},
			},
		},
	};
};

/** Whether a keydown on `target` had its default prevented. */
const prevented = (target: Element, init: KeyboardEventInit): boolean => {
	const event = createEvent.keyDown(target, init);
	fireEvent(target, event);
	return event.defaultPrevented;
};

const ctrlBackspace = { key: "Backspace", code: "Backspace", ctrlKey: true };

const field = (html: string): HTMLElement => {
	const host = document.createElement("div");
	host.innerHTML = html;
	document.body.appendChild(host);
	return host.firstElementChild as HTMLElement;
};

describe("RM-1: a dimmed item's chord in a text field", () => {
	afterEach(() => {
		document.body.innerHTML = "";
		vi.unstubAllGlobals();
		trash.mockClear();
		save.mockClear();
		kill.mockClear();
	});

	it.each([
		["an <input>", '<input type="text" />'],
		["a <textarea>", "<textarea></textarea>"],
		["a content-editable element", '<div contenteditable="true"></div>'],
	])("Ctrl+Backspace in %s keeps the field's word delete", (_, html) => {
		const menu = finderMenu(true);
		seed(menu);
		renderHook(() => useClassicyShortcutDispatcher(menu));
		const target = field(html);
		expect(prevented(target, ctrlBackspace)).toBe(false);
		expect(trash).not.toHaveBeenCalled();
		// Other caret and delete keys a field takes with Control pass too.
		expect(
			prevented(target, { key: "Delete", code: "Delete", ctrlKey: true }),
		).toBe(false);
	});

	it("consumes it outside a field, and in a field that cannot be edited", () => {
		const menu = finderMenu(true);
		seed(menu);
		renderHook(() => useClassicyShortcutDispatcher(menu));
		expect(prevented(document.body, ctrlBackspace)).toBe(true);
		expect(
			prevented(field('<input type="text" readonly />'), ctrlBackspace),
		).toBe(true);
		expect(prevented(field('<input type="checkbox" />'), ctrlBackspace)).toBe(
			true,
		);
		expect(trash).not.toHaveBeenCalled();
	});

	it("still consumes a dimmed chord a field does not act on (⌃S)", () => {
		const menu = finderMenu(true);
		seed(menu);
		renderHook(() => useClassicyShortcutDispatcher(menu));
		expect(
			prevented(field('<input type="text" />'), {
				key: "s",
				code: "KeyS",
				ctrlKey: true,
			}),
		).toBe(true);
		expect(save).not.toHaveBeenCalled();
	});

	it("runs an enabled item's chord in a field, as before", () => {
		const menu = finderMenu(false);
		seed(menu);
		renderHook(() => useClassicyShortcutDispatcher(menu));
		expect(prevented(field('<input type="text" />'), ctrlBackspace)).toBe(true);
		expect(trash).toHaveBeenCalledOnce();
	});

	it("leaves a Mac's Control text binding (⌃K) to the field only on a Mac", () => {
		const menu = finderMenu(true);
		seed(menu);
		renderHook(() => useClassicyShortcutDispatcher(menu));
		const ctrlK = { key: "k", code: "KeyK", ctrlKey: true };
		vi.stubGlobal("navigator", { platform: "Linux x86_64", userAgent: "" });
		expect(prevented(field("<textarea></textarea>"), ctrlK)).toBe(true);
		vi.stubGlobal("navigator", { platform: "MacIntel", userAgent: "" });
		expect(prevented(field("<textarea></textarea>"), ctrlK)).toBe(false);
		expect(kill).not.toHaveBeenCalled();
	});
});
