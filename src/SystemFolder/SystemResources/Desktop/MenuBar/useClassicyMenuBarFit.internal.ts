import { type RefObject, useLayoutEffect } from "react";

/**
 * How the screen's menu bar fits a narrow screen, tightest last (Mac OS 8.5,
 * story W19 of the shell track's 8.5 audit):
 *
 * - `full`: every title as drawn.
 * - `icon`: the Application menu's title is its icon alone, its name dropped
 *   where the bar has no room for it, every other title at its place
 *   (observed: Graphing Calculator at 512 × 384,
 *   `platinum-85-menu-bar-crowded-512x384.png`; SimpleText's shorter name
 *   fits beside its seven titles, `…-simpletext-512x384.png`).
 * - `condensed`: then the titles in condensed-style text, each glyph a pixel
 *   closer to the next (QuickDraw's condense style; Technote 1142, Mac OS
 *   8.5, Menu Manager: "The menu bar is now drawn in condensed-style text,
 *   and long menu titles are truncated if the screen is too narrow to
 *   display the entire menu bar contents").
 * - `truncated`: then the long titles cut short with an ellipsis (the same
 *   Technote), the longest first, by the bar's flex shrinking.
 *
 * No stock 8.5 application crowded a 512-pixel bar past `icon`, so the two
 * last levels follow the Technote's words, not a capture.
 */
export const CLASSICY_MENU_BAR_FITS = [
	"full",
	"icon",
	"condensed",
	"truncated",
] as const;

export type ClassicyMenuBarFit = (typeof CLASSICY_MENU_BAR_FITS)[number];

/** The attribute the bar's `<nav>` carries, read by its stylesheet. */
export const CLASSICY_MENU_BAR_FIT_ATTRIBUTE = "data-classicy-menu-bar-fit";

/** Whether the bar's titles overflow it at the fit drawn now. */
function overflows(bar: HTMLElement): boolean {
	const list = bar.querySelector<HTMLElement>(".classicyDesktopMenu");
	if (!list) return false;
	return list.scrollWidth > list.clientWidth;
}

/**
 * The loosest fit at which the bar's titles fit it, drawn on `bar` (its
 * `data-classicy-menu-bar-fit`): tried from `full` on, each a layout read.
 */
export function fitClassicyMenuBar(bar: HTMLElement): ClassicyMenuBarFit {
	for (const fit of CLASSICY_MENU_BAR_FITS) {
		bar.setAttribute(CLASSICY_MENU_BAR_FIT_ATTRIBUTE, fit);
		if (!overflows(bar)) return fit;
	}
	return "truncated";
}

/**
 * Keeps the bar `barRef` names at the loosest fit that holds its titles:
 * again whenever the bar or any of its titles changes size (a title
 * renamed, the clock's text, an app's menus, the screen) and whenever its
 * titles change.
 */
export function useClassicyMenuBarFit(
	barRef: RefObject<HTMLElement | null>,
): void {
	useLayoutEffect(() => {
		const bar = barRef.current;
		if (!bar) return;
		let fitting = false;
		const refit = () => {
			if (fitting) return;
			fitting = true;
			try {
				fitClassicyMenuBar(bar);
			} finally {
				fitting = false;
			}
		};
		refit();
		if (typeof ResizeObserver !== "function") return;
		const observer = new ResizeObserver(refit);
		const watch = () => {
			observer.disconnect();
			observer.observe(bar);
			const list = bar.querySelector(".classicyDesktopMenu");
			if (list) for (const child of list.children) observer.observe(child);
		};
		watch();
		const mutations =
			typeof MutationObserver === "function"
				? new MutationObserver(() => {
						watch();
						refit();
					})
				: undefined;
		mutations?.observe(bar, {
			childList: true,
			subtree: true,
			characterData: true,
		});
		return () => {
			observer.disconnect();
			mutations?.disconnect();
		};
	}, [barRef]);
}
