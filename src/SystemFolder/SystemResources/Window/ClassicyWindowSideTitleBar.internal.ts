/**
 * The root class of a utility window whose title bar runs down its left side
 * (`titleBarSide="left"` under a package with `layout.window.sideTitleBar`).
 * `ClassicyWindow.tsx` writes it as a literal, not by this name: the guard of
 * classes that occur together (`classicyClassCooccurrence.ts`) resolves a
 * name only within its own module. `ClassicyWindow.sideTitleBar.test.tsx`
 * holds the two equal.
 */
export const CLASSICY_WINDOW_SIDE_TITLE_BAR_CLASS = "classicyWindowUtilitySide";

/**
 * Whether the window `el` has its title bar down its left side: what each
 * measure of a drawn window that counts on a bar across the top asks first.
 */
export const hasClassicySideTitleBar = (el: Element): boolean =>
	el.classList.contains(CLASSICY_WINDOW_SIDE_TITLE_BAR_CLASS);
