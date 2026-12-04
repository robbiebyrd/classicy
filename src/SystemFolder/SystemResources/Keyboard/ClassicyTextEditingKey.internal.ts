import { isClassicyMacPlatform } from "@/SystemFolder/SystemResources/Menu/ClassicyKeyboardShortcut";
import { classicyIsEditableTextField } from "@/SystemFolder/SystemResources/Window/ClassicyModalWindowTraits.internal";

// Keys a text field acts on with Control, Option or Command held: it deletes
// or moves the caret a word or a line at a time, or extends the selection
// (Ctrl+Backspace deletes a word in Chromium and Firefox off a Mac;
// Option-Delete and Command-arrows on a Mac, Apple's "Mac keyboard
// shortcuts", support.apple.com/102650, "Text-editing shortcuts").
const CARET_AND_DELETE_KEYS = new Set([
	"Backspace",
	"Delete",
	"ArrowLeft",
	"ArrowRight",
	"ArrowUp",
	"ArrowDown",
	"Home",
	"End",
	"PageUp",
	"PageDown",
]);

// Letters every platform's text field takes with Control (Command on a Mac):
// Select All, Undo, Redo, Cut, Copy and Paste.
const EDITING_LETTERS = new Set(["a", "z", "y", "x", "c", "v"]);

// The Control letters a Mac's text fields take (Apple's "Mac keyboard
// shortcuts", "Text-editing shortcuts": Control-A and -E, the line's start
// and end; -F, -B, -P and -N, a character or a line; -D and -H, delete; -K,
// cut to the paragraph's end, and -Y, paste it back; -O, a new line after;
// -T, swap; -L, center).
const MAC_CONTROL_LETTERS = new Set([
	"a",
	"b",
	"d",
	"e",
	"f",
	"h",
	"k",
	"l",
	"n",
	"o",
	"p",
	"t",
	"y",
]);

/**
 * Whether a keydown is text editing: its target is an editable text field
 * (an enabled, writable text input or text area, or content-editable) and
 * its key is one such a field acts on with the modifiers held: Backspace,
 * Delete, an arrow, Home, End or a page key, or a letter of Select All,
 * Undo, Redo, Cut, Copy or Paste with Control or Command, or, on a Mac, a
 * Control letter of the text system's bindings. The shortcut dispatcher
 * lets such a key through when the menu item claiming its chord is dimmed,
 * so the field keeps it (Ctrl+Backspace still deletes a word).
 */
export function isClassicyTextEditingKeyEvent(event: KeyboardEvent): boolean {
	const target = event.target instanceof Element ? event.target : null;
	if (!classicyIsEditableTextField(target)) return false;
	if (CARET_AND_DELETE_KEYS.has(event.key)) return true;
	const letter = event.key.length === 1 ? event.key.toLowerCase() : "";
	if (!letter || event.altKey) return false;
	if ((event.ctrlKey || event.metaKey) && EDITING_LETTERS.has(letter))
		return true;
	return (
		event.ctrlKey &&
		!event.metaKey &&
		isClassicyMacPlatform() &&
		MAC_CONTROL_LETTERS.has(letter)
	);
}
