import { useLayoutEffect } from "react";

/**
 * The amount `length` (CSS pixels) falls short of the next whole CSS pixel,
 * and, when `ratio` (device pixels a CSS pixel) is a whole or half-whole
 * number (1x, 1.5x, 2x, 2.5x, 3x...), of the next length that is a whole
 * device pixel too: 0 when it already is one (within a thousandth of a
 * device pixel, so a length the browser has rounded to its own layout unit
 * is left alone). A whole device pixel alone is not enough: at 2x Firefox
 * rounds a box's inset shadows and its border apart on a half-CSS-pixel
 * edge, drawing the outer ring's bottom row one device row thin. At any
 * other ratio (a browser zoom of 90% or 110%, say) a one-CSS-pixel ring is
 * not a whole number of device rows wherever it lies, so the next whole CSS
 * pixel is enough: looking further for a whole device length would grow the
 * window by up to ten CSS pixels for nothing (the re-review's finding 4).
 */
export const classicyWholePixelShortfall = (
	length: number,
	ratio: number,
): number => {
	if (!Number.isFinite(length) || !(ratio > 0)) return 0;
	const start = Math.ceil(length - 0.001 / ratio);
	const halves = ratio * 2;
	if (Math.abs(halves - Math.round(halves)) < 0.001) {
		// A half-whole ratio meets a whole device pixel within two CSS pixels.
		for (let n = start; n < start + 2; n++) {
			const device = n * ratio;
			if (Math.abs(device - Math.round(device)) < 0.001)
				return n > length ? n - length : 0;
		}
	}
	return start > length ? start - length : 0;
};

/**
 * How far `offset` (a container's page offset, CSS pixels) lies from the
 * nearest whole device pixel at `ratio`, as the shift that puts it there:
 * a window laid at a whole CSS pixel inside a container at a half-pixel page
 * offset is drawn between device pixels, which Firefox blends.
 */
export const classicyDevicePixelSnap = (
	offset: number,
	ratio: number,
): number => {
	if (!Number.isFinite(offset) || !(ratio > 0)) return 0;
	const snap = Math.round(offset * ratio) / ratio - offset;
	return Math.abs(snap) < 0.0005 ? 0 : snap;
};

/**
 * A length rounded to the browsers' layout unit (a 64th of a CSS pixel in
 * Chromium and Firefox), so a sum that should be whole is not laid out a
 * unit short by a float's error.
 */
const classicyLayoutUnit = (length: number): number =>
	Math.round(length * 64) / 64;

/** The window's contents box, the one child whose height is set by its own. */
const contentsOf = (el: HTMLElement): HTMLElement | null =>
	el.querySelector<HTMLElement>(
		":scope > .classicyWindowContents, :scope > .classicyWindowContentsModal, :scope > .classicyWindowFrameBody",
	);

/** Drops the fraction a fit gave the contents, back to their own padding. */
const clearFit = (contents: HTMLElement): void => {
	contents.style.removeProperty("padding-bottom");
	contents.style.removeProperty("padding-right");
};

const ratioOf = (el: HTMLElement): number =>
	el.ownerDocument.defaultView?.devicePixelRatio || 1;

/**
 * Gives the contents of the window `el` the fraction each `contentSized` axis
 * lacks, `[width, height]`, as more of their right and bottom padding.
 */
export const fitClassicyWindowContents = (
	el: HTMLElement,
	[sizedX, sizedY]: readonly [boolean, boolean],
): void => {
	const contents = contentsOf(el);
	if (!contents) return;
	// The natural size first, without the last fit's padding, and an axis that
	// is no longer content sized (a resize or zoom gave it a size of its own)
	// loses its fraction for good, so its contents shrink with the window.
	clearFit(contents);
	if (!sizedX && !sizedY) return;
	const ratio = ratioOf(el);
	const box = el.getBoundingClientRect();
	const view = el.ownerDocument.defaultView;
	const style = view?.getComputedStyle(contents);
	const dy = sizedY ? classicyWholePixelShortfall(box.height, ratio) : 0;
	const dx = sizedX ? classicyWholePixelShortfall(box.width, ratio) : 0;
	// The contents' own padding on that side, as laid out, plus the fraction
	// the window lacks.
	const pad = (side: string, fraction: number) => {
		if (!(fraction > 0)) return;
		const own = Number.parseFloat(style?.getPropertyValue(side) ?? "") || 0;
		contents.style.setProperty(side, `${classicyLayoutUnit(own + fraction)}px`);
	};
	pad("padding-bottom", dy);
	pad("padding-right", dx);
};

/**
 * Lays a window on whole device pixels, for an Appearance Package whose
 * `layout.window.centering` is `"wholePixel"` (`enabled`):
 *
 * - A window whose height or width is set by its contents (`contentSized`,
 *   an alert or dialog sized `[0, 0]`, a palette sized to its buttons) is
 *   given the shortfall to the next whole CSS and device pixel as more of
 *   its contents' bottom / right padding, so its border, rings and drop
 *   shadow end on whole device rows in every browser (Firefox drew a
 *   fractional bottom ring a device row thin at 2x on any fractional CSS
 *   edge, and blended the shadow at 1x). The contents grow by the fraction,
 *   never the frame; re-measured whenever the window's box changes, and
 *   dropped from an axis the moment it stops being content sized (a resize
 *   or a zoom). Padding, not a minimum: the fraction is added to the
 *   contents' own size, so contents that shrink (a tab with less in it)
 *   shrink the window, whose box change re-fits it; a `min-height` held the
 *   window at its tallest contents, since the window's box, the one thing
 *   observed, could not shrink under it.
 * - Every window is shifted by its container's page offset's distance from
 *   the device grid (`--classicy-window-snap-x` / `-y`, read as margins by
 *   the base sheet), so a desktop a host places at a half-pixel offset still
 *   draws its windows on whole device pixels. Re-measured on the window's
 *   resize, the browser window's resize, and every commit.
 *
 * `snap: false` leaves the place alone (`ClassicyWindowFrame`, laid out in
 * flow). Contained in this module so `ClassicyWindow` and the frame call it
 * once; it reads and writes only the window's own element and its contents
 * box, never the store.
 */
export function useClassicyWholePixelWindow(
	el: HTMLElement | null,
	enabled: boolean,
	contentSized: readonly [boolean, boolean],
	snap = true,
): void {
	const [sizedX, sizedY] = contentSized;

	useLayoutEffect(() => {
		if (!el) return;
		const contents = contentsOf(el);
		const clear = () => {
			if (contents) clearFit(contents);
			el.style.removeProperty("--classicy-window-snap-x");
			el.style.removeProperty("--classicy-window-snap-y");
		};
		if (!enabled) {
			clear();
			return;
		}

		const fitWindow = () => {
			const ratio = ratioOf(el);
			if (contents) fitClassicyWindowContents(el, [sizedX, sizedY]);
			if (!snap) return;
			const container = (el.offsetParent as HTMLElement | null) ?? null;
			const origin = container?.getBoundingClientRect();
			const snapX = origin
				? classicyDevicePixelSnap(
						origin.left + (container?.clientLeft ?? 0),
						ratio,
					)
				: 0;
			const snapY = origin
				? classicyDevicePixelSnap(
						origin.top + (container?.clientTop ?? 0),
						ratio,
					)
				: 0;
			if (snapX) el.style.setProperty("--classicy-window-snap-x", `${snapX}px`);
			else el.style.removeProperty("--classicy-window-snap-x");
			if (snapY) el.style.setProperty("--classicy-window-snap-y", `${snapY}px`);
			else el.style.removeProperty("--classicy-window-snap-y");
		};

		fitWindow();
		const view = el.ownerDocument.defaultView;
		view?.addEventListener("resize", fitWindow);
		const observer =
			typeof ResizeObserver === "undefined"
				? null
				: new ResizeObserver(fitWindow);
		observer?.observe(el);
		return () => {
			view?.removeEventListener("resize", fitWindow);
			observer?.disconnect();
		};
		// Keyed on what the fit depends on, never on every render: a window's
		// parent re-renders on every move of a drag (inline arrays, a store
		// selector), and a layout read per move is what the drag must not do
		// (the shell track's hot-path test). A change of size the window does
		// not make itself comes through its ResizeObserver and the page's
		// resize.
	}, [el, enabled, sizedX, sizedY, snap]);

	// Cleared when the window goes or the package changes its mind.
	useLayoutEffect(() => {
		if (!el || enabled) return;
		const contents = contentsOf(el);
		if (contents) clearFit(contents);
	}, [el, enabled]);
}
