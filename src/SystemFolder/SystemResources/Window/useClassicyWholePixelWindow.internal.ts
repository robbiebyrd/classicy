import { useLayoutEffect } from "react";

/**
 * The amount `length` (CSS pixels) falls short of the next whole device
 * pixel at `ratio` device pixels a CSS pixel: 0 when it already lies on one
 * (within a thousandth of a device pixel, so a length the browser has
 * rounded to its own layout unit is left alone).
 */
export const classicyWholeDevicePixelShortfall = (
	length: number,
	ratio: number,
): number => {
	if (!Number.isFinite(length) || !(ratio > 0)) return 0;
	const device = length * ratio;
	const whole = Math.ceil(device - 0.001);
	return whole > device ? (whole - device) / ratio : 0;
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

const ratioOf = (el: HTMLElement): number =>
	el.ownerDocument.defaultView?.devicePixelRatio || 1;

/**
 * Lays a window on whole device pixels, for an Appearance Package whose
 * `layout.window.centering` is `"wholePixel"` (`enabled`):
 *
 * - A window whose height or width is set by its contents (`contentSized`,
 *   an alert or dialog sized `[0, 0]`, a palette sized to its buttons) is
 *   given the shortfall to the next whole device pixel as its contents'
 *   `min-height` / `min-width`, so its border, rings and drop shadow end on
 *   whole device rows in every browser (Firefox drew a fractional bottom
 *   ring a device row thin at 2x, and blended the shadow at 1x). The
 *   contents grow by the fraction, never the frame; re-measured whenever the
 *   window's box changes.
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
			if (contents) {
				contents.style.removeProperty("min-height");
				contents.style.removeProperty("min-width");
			}
			el.style.removeProperty("--classicy-window-snap-x");
			el.style.removeProperty("--classicy-window-snap-y");
		};
		if (!enabled) {
			clear();
			return;
		}

		const fitWindow = () => {
			const ratio = ratioOf(el);
			if (contents && (sizedX || sizedY)) {
				// The natural size first, without the last fit's minimum.
				contents.style.removeProperty("min-height");
				contents.style.removeProperty("min-width");
				const box = el.getBoundingClientRect();
				const view = el.ownerDocument.defaultView;
				const style = view?.getComputedStyle(contents);
				const dy = sizedY
					? classicyWholeDevicePixelShortfall(box.height, ratio)
					: 0;
				const dx = sizedX
					? classicyWholeDevicePixelShortfall(box.width, ratio)
					: 0;
				// The contents' box as laid out (a rect, not the computed style,
				// whose serialized length is rounded), less its border and
				// padding unless `min-*` sizes its border box.
				const inner = contents.getBoundingClientRect();
				const edges = (a: string, b: string, c: string, d: string) =>
					style?.boxSizing === "border-box"
						? 0
						: [a, b, c, d].reduce(
								(sum, side) =>
									sum +
									(Number.parseFloat(style?.getPropertyValue(side) ?? "") || 0),
								0,
							);
				const height =
					inner.height -
					edges(
						"padding-top",
						"padding-bottom",
						"border-top-width",
						"border-bottom-width",
					);
				const width =
					inner.width -
					edges(
						"padding-left",
						"padding-right",
						"border-left-width",
						"border-right-width",
					);
				if (dy > 0 && Number.isFinite(height))
					contents.style.setProperty(
						"min-height",
						`${classicyLayoutUnit(height + dy)}px`,
					);
				if (dx > 0 && Number.isFinite(width))
					contents.style.setProperty(
						"min-width",
						`${classicyLayoutUnit(width + dx)}px`,
					);
			}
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
	});

	// Cleared when the window goes or the package changes its mind.
	useLayoutEffect(() => {
		if (!el || enabled) return;
		const contents = contentsOf(el);
		contents?.style.removeProperty("min-height");
		contents?.style.removeProperty("min-width");
	}, [el, enabled]);
}
