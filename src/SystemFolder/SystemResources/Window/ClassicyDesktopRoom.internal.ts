// The room a window is placed in: the desktop it opens in, not the browser
// window. A desktop embedded in a page (800 × 500 at (100, 60) of a
// 1100 × 760 page, say) is smaller than the viewport and windows are
// positioned inside it, so every symbolic position (`"center"`, `"alert"`,
// `"bottom"`, …), the clamp that keeps a window on screen and Apple Guide's
// corner are measured against it.

const desktopRoot = (): HTMLElement | null =>
	typeof document === "undefined"
		? null
		: document.getElementById("classicyDesktop");

// The last measurement. The clamp runs on every render of a window being
// dragged, and reading an element's size there would force a layout per
// mouse move, so a measurement is kept while it holds: for the same desktop
// element, under the same viewport, until the element's box changes (a
// `ResizeObserver` on it, where there is one).
let measured:
	| {
			desktop: HTMLElement;
			viewport: [number, number];
			size: [number, number];
	  }
	| undefined;
let watcher: ResizeObserver | undefined;

const forget = () => {
	measured = undefined;
	watcher?.disconnect();
	watcher = undefined;
};

/**
 * The desktop's size, in px: `#classicyDesktop`'s own box (the element
 * windows portal into and are positioned in) when it is laid out, else the
 * viewport's (no desktop mounted yet, or one with no box: jsdom, a hidden
 * desktop), else 800 × 600 (no window at all). Never more than the
 * viewport's on either axis: a desktop larger than the browser window keeps
 * its windows in the part that shows, as before.
 */
export function classicyDesktopRoomSize(): [number, number] {
	if (typeof window === "undefined") return [800, 600];
	const viewport: [number, number] = [window.innerWidth, window.innerHeight];
	const desktop = desktopRoot();
	if (!desktop) {
		forget();
		return viewport;
	}
	if (
		measured?.desktop === desktop &&
		measured.viewport[0] === viewport[0] &&
		measured.viewport[1] === viewport[1]
	) {
		return measured.size;
	}
	forget();
	const width = desktop.clientWidth;
	const height = desktop.clientHeight;
	// No box (jsdom lays nothing out; a hidden desktop): the viewport's, and
	// nothing is kept, so a desktop laid out later is measured then.
	if (!(width > 0 && height > 0)) {
		return [width || viewport[0], height || viewport[1]];
	}
	measured = {
		desktop,
		viewport,
		size: [Math.min(width, viewport[0]), Math.min(height, viewport[1])],
	};
	if (typeof ResizeObserver !== "undefined") {
		// The observer reports once on observe, then on every change: the
		// measurement is dropped when the box no longer has the size measured
		// (so a change that lands before that first report is not missed).
		watcher = new ResizeObserver(() => {
			if (desktop.clientWidth !== width || desktop.clientHeight !== height) {
				forget();
			}
		});
		watcher.observe(desktop);
	}
	return measured.size;
}

/**
 * The height of the screen menu bar as it is drawn: the box of the
 * desktop's own `nav.classicyDesktopMenuBar`. `fallback` (the theme's
 * `--menu-bar-height`) when no bar is drawn or laid out: under window
 * placement, where the screen bar is headless and the band is 0, before the
 * desktop mounts, and in jsdom.
 *
 * The alert position counts this, not `--menu-bar-height`: that variable is
 * the band windows keep clear of, which under Platinum (30 px, two and a
 * half control sizes) is taller than the bar it draws (19 px), where Mac OS
 * 8.1 counts the bar itself.
 */
export function classicyScreenMenuBarHeight(fallback: number): number {
	const bar = desktopRoot()?.querySelector<HTMLElement>(
		"nav.classicyDesktopMenuBar",
	);
	// Layout pixels (`offsetHeight`), as the desktop's size is: a host's
	// transform on the desktop scales neither.
	const height = bar?.offsetHeight ?? 0;
	return height > 0 ? height : fallback;
}
