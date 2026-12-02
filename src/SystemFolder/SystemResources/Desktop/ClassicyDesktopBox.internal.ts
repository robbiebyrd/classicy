/**
 * The desktop's box, for whatever is placed on it. `.classicyDesktop` is
 * the containing block of its windows and icons and clips them
 * (ClassicyDesktop.scss), so a position on the desktop counts from this
 * box's corner, not the viewport's: the two agree for a full-page desktop
 * and differ for one a host embeds lower or further right in its page.
 */

import { type RefObject, useEffect, useLayoutEffect, useState } from "react";
import { classicyMenuInkBox } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuPlacement.internal";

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
 * `point` (viewport coordinates) held to the desktop's `box`, its last
 * pixel included: what a gesture that follows the pointer (a window's grow
 * box) reads, since a Mac's pointer cannot leave its screen and a page's
 * can leave the desktop. With no box, the point as it is.
 */
export function classicyPointWithinDesktop(
	point: readonly [number, number],
	box: ClassicyDesktopBox | null | undefined,
): [number, number] {
	if (!box) return [point[0], point[1]];
	const within = (value: number, start: number, length: number) =>
		Math.min(Math.max(value, start), start + Math.max(0, length - 1));
	return [
		within(point[0], box.left, box.width),
		within(point[1], box.top, box.height),
	];
}

/**
 * How far down from the top of the desktop `from` is on (as
 * `classicyDesktopBox` finds it) its screen menu bar is drawn: the bar's
 * painted underside, its outer `box-shadow` included (the base sheet draws
 * the bar's bottom line as one), less the desktop's top. This is the band a
 * window drag's bounds keep four pixels under: Mac OS 8.1's `DragWindow`
 * bounds start under the bar the screen shows (its menu bar 20 high, a
 * release at y 24 moved Note Pad and one at y 23 did not), which is not
 * always the theme's `--menu-bar-height`, the band a window opens and zooms
 * clear of (Platinum's is 30, its bar drawn 20 rows high, as 8.1's). `fallback` (that
 * band) stands in where the desktop draws no bar: none mounted, one not laid
 * out (a test's DOM), or none at all (the `window` placement, whose band is
 * 0).
 */
export function classicyScreenMenuBarUnderside(
	from: Element | null | undefined,
	fallback: number,
): number {
	if (typeof document === "undefined") return fallback;
	const desktop =
		from?.closest<HTMLElement>(".classicyDesktop") ??
		document.getElementById("classicyDesktop");
	// The screen's bar is the desktop's own child; a window's menu bar shares
	// its menu class (`classicyDesktopMenu`) but not this one.
	const bar = desktop?.querySelector<HTMLElement>(
		":scope > .classicyDesktopMenuBar",
	);
	if (!desktop || !bar || !(bar.getBoundingClientRect().height > 0))
		return fallback;
	const ink = classicyMenuInkBox(
		bar,
		bar.querySelector(".classicyDesktopMenu"),
	);
	if (!ink) return fallback;
	return Math.max(0, ink.bottom - classicyDesktopBox(desktop).top);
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

// One ResizeObserver per desktop, shared by whatever is placed on it.
type DesktopWatch = {
	listeners: Set<() => void>;
	observer: ResizeObserver;
	size: string;
};
const desktopWatches = new WeakMap<HTMLElement, DesktopWatch>();
const sizeOf = (desktop: HTMLElement) =>
	`${desktop.clientWidth}x${desktop.clientHeight}`;

/**
 * Calls `listener` whenever `desktop`'s box changes size (the browser's
 * window resized, a host resizing its container); never for the size it has
 * when the watch starts. Returns the function that stops watching. Without
 * `ResizeObserver` nothing is watched.
 */
export function onClassicyDesktopResize(
	desktop: HTMLElement,
	listener: () => void,
): () => void {
	if (typeof ResizeObserver === "undefined") return () => {};
	let watch = desktopWatches.get(desktop);
	if (!watch) {
		const started: DesktopWatch = {
			listeners: new Set(),
			size: sizeOf(desktop),
			observer: new ResizeObserver(() => {
				const size = sizeOf(desktop);
				if (size === started.size) return;
				started.size = size;
				for (const each of [...started.listeners]) each();
			}),
		};
		started.observer.observe(desktop);
		desktopWatches.set(desktop, started);
		watch = started;
	}
	const watching = watch;
	watching.listeners.add(listener);
	return () => {
		watching.listeners.delete(listener);
		if (watching.listeners.size > 0) return;
		watching.observer.disconnect();
		if (desktopWatches.get(desktop) === watching)
			desktopWatches.delete(desktop);
	};
}

// The page's desktop's size, as its desktop last published it, and the room
// on it (the part the user can bring into view, `classicyWindowRoom`): what
// a reducer reads (it may not read the DOM: inside the store's `set()` a
// read of the desktop's box forced a style recalc). One desktop per page.
let published: {
	desktop: HTMLElement;
	width: number;
	height: number;
	room: [number, number];
} | null = null;

/**
 * Publishes `desktop`'s size now for `classicyPublishedDesktopSize` (`null`
 * withdraws it), and the room on it for `classicyPublishedDesktopRoom`:
 * what `measureRoom` reads of it (the window track's `classicyWindowRoom`,
 * which `ClassicyDesktop` passes; this module may not import it, since it
 * imports this one), else the whole desktop. `useClassicyDesktopSizePublisher`
 * calls it.
 */
export function publishClassicyDesktopSize(
	desktop: HTMLElement | null,
	measureRoom?: (desktop: HTMLElement) => [number, number],
): void {
	const width = desktop?.clientWidth ?? 0;
	const height = desktop?.clientHeight ?? 0;
	// Not laid out (a test's DOM, a hidden page): the viewport stands in.
	published =
		desktop && width > 0 && height > 0
			? {
					desktop,
					width,
					height,
					room: measureRoom ? measureRoom(desktop) : [width, height],
				}
			: null;
}

/**
 * The size of the page's desktop for code that may not read the DOM (the
 * icon grid's reducer, `createGrid` and `classicyDesktopIconGridPosition`):
 * what its `ClassicyDesktop` published when it mounted and whenever it
 * resized since (`useClassicyDesktopSizePublisher`), else the viewport's,
 * as `classicyDesktopBox` falls back to it.
 */
export function classicyPublishedDesktopSize(): {
	width: number;
	height: number;
} {
	if (published) return { width: published.width, height: published.height };
	const { width, height } = viewportBox();
	return { width, height };
}

/**
 * The room on the page's desktop, `[width, height]`, as its desktop last
 * published it (`publishClassicyDesktopSize`): the part of the desktop the
 * user can bring into view, which desktop icons are laid out in, for code
 * that may not read the DOM; else the published size, else the viewport's.
 */
export function classicyPublishedDesktopRoom(): [number, number] {
	if (published) return [published.room[0], published.room[1]];
	const { width, height } = viewportBox();
	return [width, height];
}

/**
 * Publishes the size of the desktop `desktopRef` holds for
 * `classicyPublishedDesktopSize`, and its room, by `measureRoom`, for
 * `classicyPublishedDesktopRoom`: in a layout effect when it mounts (before
 * the passive effects of what it contains, which add their desktop icons),
 * again whenever it resizes (`onClassicyDesktopResize`), and withdrawn when
 * it unmounts. `ClassicyDesktop` calls it on its root.
 */
export function useClassicyDesktopSizePublisher(
	desktopRef: RefObject<HTMLElement | null>,
	measureRoom?: (desktop: HTMLElement) => [number, number],
): void {
	useLayoutEffect(() => {
		const desktop = desktopRef.current;
		if (!desktop) return;
		publishClassicyDesktopSize(desktop, measureRoom);
		const stop = onClassicyDesktopResize(desktop, () =>
			publishClassicyDesktopSize(desktop, measureRoom),
		);
		return () => {
			stop();
			if (published?.desktop === desktop) published = null;
		};
	}, [desktopRef, measureRoom]);
}

/**
 * A number that changes whenever the desktop `anchor`'s element is on
 * changes size: a trigger for whatever holds its place by the desktop's box
 * (a window or an icon the desktop shrank away from is brought back into
 * view at once, as a Mac's are when its screen gets smaller). No layout is
 * read while rendering; `anchor` is a ref, or the element itself.
 */
export function useClassicyDesktopResizeEpoch(
	anchor: RefObject<HTMLElement | null> | HTMLElement | null,
): number {
	const [epoch, setEpoch] = useState(0);
	useEffect(() => {
		const el = anchor instanceof HTMLElement ? anchor : anchor?.current;
		const desktop = el?.closest<HTMLElement>(".classicyDesktop");
		if (!desktop) return;
		return onClassicyDesktopResize(desktop, () => setEpoch((n) => n + 1));
	}, [anchor]);
	return epoch;
}

/**
 * Where a desktop icon stored at `location` (`[x, y]`) is drawn: where it is
 * stored while any of it shows on its desktop, and at the nearest place
 * wholly inside the desktop when none of it does (the desktop shrank, or a
 * larger one placed it), so no icon is left where it cannot be reached. It
 * changes only where the icon is drawn, never its stored location: it holds
 * an icon from the moment the desktop shrinks until
 * `ClassicyDesktopIconBringIntoView` (`ClassicyDesktopIconReach.internal.ts`,
 * dispatched on every desktop resize) moves the stored location into the
 * desktop's grid, where the icon then stays when the desktop grows back.
 * `el` is the icon's element; not laid out, it is drawn as stored.
 */
export function holdClassicyDesktopIconLocation(
	location: readonly [number, number],
	el: HTMLElement | null,
): [number, number] {
	const [x, y] = location;
	const width = el?.offsetWidth ?? 0;
	const height = el?.offsetHeight ?? 0;
	if (!el || !(width > 0) || !(height > 0)) return [x, y];
	const desktop = classicyDesktopBox(el);
	const shows =
		x < desktop.width && x + width > 0 && y < desktop.height && y + height > 0;
	if (shows) return [x, y];
	const within = (value: number, room: number) =>
		Math.min(Math.max(value, 0), Math.max(0, room));
	return [within(x, desktop.width - width), within(y, desktop.height - height)];
}

/**
 * Holds a desktop at its origin (its root's `onScroll`). The desktop never
 * scrolls: its `overflow: hidden` box has no scroll bar and takes no wheel,
 * but a script, a focus or Tab into a control it cuts off, a
 * `scrollIntoView` or a find still scrolls it (it is a scroll container on
 * purpose, so that scroll stops here instead of reaching the host's page),
 * which would shift everything on the desktop with no way back. The scroll
 * event comes before the next paint, so the shift is never drawn. A scroll
 * of anything inside the desktop is not its own (scroll events do not
 * bubble, but a capture or delegated listener may hand one on), so only the
 * root's own is undone.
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
