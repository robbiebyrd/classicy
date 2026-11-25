/**
 * The desktop's box, for whatever is placed on it. `.classicyDesktop` is
 * the containing block of its windows and icons and clips them
 * (ClassicyDesktop.scss), so a position on the desktop counts from this
 * box's corner, not the viewport's: the two agree for a full-page desktop
 * and differ for one a host embeds lower or further right in its page.
 */

/** A box in viewport coordinates (what `getBoundingClientRect` reports). */
export type ClassicyDesktopBox = {
	left: number;
	top: number;
	width: number;
	height: number;
};

const viewportBox = (): ClassicyDesktopBox => ({
	left: 0,
	top: 0,
	width: typeof window !== "undefined" ? window.innerWidth : 800,
	height: typeof window !== "undefined" ? window.innerHeight : 600,
});

/**
 * The box of the desktop `from` is on (its nearest `.classicyDesktop`), or,
 * with no `from`, of the page's desktop (`#classicyDesktop`): the desktop's
 * padding box, in viewport coordinates. With no desktop (a lone window in a
 * story), or one with no box (not laid out: a test's DOM, a hidden page),
 * the viewport stands in, as it is what such a window is placed in.
 */
export function classicyDesktopBox(from?: Element | null): ClassicyDesktopBox {
	if (typeof document === "undefined") return viewportBox();
	const desktop =
		from?.closest<HTMLElement>(".classicyDesktop") ??
		document.getElementById("classicyDesktop");
	if (!desktop) return viewportBox();
	const width = desktop.clientWidth;
	const height = desktop.clientHeight;
	if (!(width > 0) || !(height > 0)) return viewportBox();
	const rect = desktop.getBoundingClientRect();
	return {
		left: rect.left + desktop.clientLeft,
		top: rect.top + desktop.clientTop,
		width,
		height,
	};
}

/**
 * Where the containing block of `el` (an absolutely placed window) starts,
 * in viewport coordinates: what turns a pointer position or a bounding
 * rectangle into the `left`/`top` that would place `el` there. That block is
 * `el`'s offset parent's padding box (the desktop, or its floating layer);
 * with none (nothing laid out, or nothing positioned above `el`) it is the
 * page's own, the viewport less the page's scroll.
 */
export function classicyContainingBlockOrigin(
	el: HTMLElement | null | undefined,
): [number, number] {
	const parent = el?.offsetParent;
	if (!(parent instanceof HTMLElement)) return [0, 0];
	if (
		(parent === document.body || parent === document.documentElement) &&
		getComputedStyle(parent).position === "static"
	) {
		return [-window.scrollX, -window.scrollY];
	}
	const rect = parent.getBoundingClientRect();
	return [rect.left + parent.clientLeft, rect.top + parent.clientTop];
}

/**
 * Holds a desktop at its origin (its root's `onScroll`). The desktop never
 * scrolls: `overflow: clip` leaves nothing to scroll, and where a browser
 * lacks it the fallback `overflow: hidden` box can still be scrolled by a
 * script, a focus or a find, which would shift everything on the desktop
 * with no way back. A scroll of anything inside the desktop is not its own
 * (scroll events do not bubble, but a capture or delegated listener may hand
 * one on), so only the root's own is undone.
 */
export function holdClassicyDesktopOrigin(event: {
	target: EventTarget | null;
	currentTarget: EventTarget | null;
}): void {
	const root = event.currentTarget;
	if (!(root instanceof HTMLElement) || event.target !== root) return;
	if (root.scrollTop !== 0) root.scrollTop = 0;
	if (root.scrollLeft !== 0) root.scrollLeft = 0;
}
