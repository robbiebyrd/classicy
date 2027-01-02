/** The kinds of window an app may ask for (`ClassicyWindow`'s `windowType`). */
export const CLASSICY_WINDOW_TYPES = ["document", "utility", "popup"] as const;

/**
 * A window's kind: a document window; a utility window, a palette that floats
 * above its app's other windows; or a pop-up window, which rests on the
 * desktop's bottom edge behind a tab.
 */
export type ClassicyWindowType = (typeof CLASSICY_WINDOW_TYPES)[number];

/** Whether `value` names a kind of window. */
export const isClassicyWindowType = (
	value: unknown,
): value is ClassicyWindowType =>
	(CLASSICY_WINDOW_TYPES as readonly unknown[]).includes(value);

/**
 * The kind a window is drawn as under a package's layout: a pop-up window
 * only where the package draws one (`layout.window.popup`), and a document
 * window otherwise.
 */
export function classicyWindowKind(
	windowType: ClassicyWindowType | undefined,
	layout: { window: { popup?: boolean } },
): ClassicyWindowType {
	if (windowType === "utility") return "utility";
	if (windowType === "popup" && layout.window.popup === true) return "popup";
	return "document";
}
