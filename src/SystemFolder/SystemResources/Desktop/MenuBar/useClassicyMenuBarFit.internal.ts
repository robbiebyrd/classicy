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
 * - `clockless`: then the clock gives its room to the menus. The clock is
 *   not the Menu Manager's: Date & Time draws it in the bar's free stretch,
 *   so the Menu Manager fits its menus to the whole screen's width and
 *   truncates them only when that is too narrow (the same Technote).
 * - `truncated`: then the application's longest titles cut short with an
 *   ellipsis, longest first, each to no less than its first character and
 *   the ellipsis (`classicyMenuBarTitleCaps`), so every menu stays readable
 *   and in reach.
 *
 * No stock 8.5 application crowded a 512-pixel bar past `icon`, so the
 * last three levels follow the Technote's words, not a capture.
 */
export const CLASSICY_MENU_BAR_FITS = [
	"full",
	"icon",
	"condensed",
	"clockless",
	"truncated",
] as const;

export type ClassicyMenuBarFit = (typeof CLASSICY_MENU_BAR_FITS)[number];

/** The attribute the bar's `<nav>` carries, read by its stylesheet. */
export const CLASSICY_MENU_BAR_FIT_ATTRIBUTE = "data-classicy-menu-bar-fit";

/**
 * The property each cut title carries (its border box's greatest width, in
 * px), read by the stylesheet under `truncated`.
 */
export const CLASSICY_MENU_BAR_TITLE_CAP_PROPERTY =
	"--classicy-menu-bar-title-max-width";

/** Marks the measuring span the fit adds to a title for a moment. */
const MEASURE_ATTRIBUTE = "data-classicy-menu-bar-measure";

const LIST_SELECTOR = ".classicyDesktopMenu";
const TITLE_SELECTOR = '[data-classicy-part="app"]';
const CLOCK_SELECTOR = '[data-classicy-part="clock"]';

/** How far the bar's titles run past its right end at the fit drawn now. */
function overflow(bar: HTMLElement): number {
	const list = bar.querySelector<HTMLElement>(LIST_SELECTOR);
	if (!list) return 0;
	return list.scrollWidth - list.clientWidth;
}

/**
 * The greatest width (px, border box) of each title for the titles to give
 * back `overflow` px: one cap for every title wider than it, as large as it
 * can be, so the longest are cut first and a short title is not cut at all;
 * never below a title's `floors` entry. `undefined` for a title left whole.
 * When even every title at its floor gives back too little, each long title
 * is at its floor.
 */
export function classicyMenuBarTitleCaps(
	widths: readonly number[],
	floors: readonly number[],
	overflow: number,
): (number | undefined)[] {
	const need = Math.ceil(overflow);
	const capped = (cap: number) =>
		widths.map((width, i) => {
			const floor = Math.ceil(floors[i] ?? 0);
			if (width <= cap || width <= floor) return undefined;
			return Math.max(cap, floor);
		});
	const given = (cap: number) =>
		capped(cap).reduce<number>(
			(sum, to, i) => sum + (to === undefined ? 0 : widths[i] - to),
			0,
		);
	if (need <= 0 || widths.length === 0) return widths.map(() => undefined);
	let low = 0;
	let high = Math.floor(Math.max(...widths));
	if (given(low) < need) return capped(low);
	// The largest whole cap that gives back enough.
	while (low < high) {
		const mid = Math.ceil((low + high) / 2);
		if (given(mid) >= need) low = mid;
		else high = mid - 1;
	}
	return capped(low);
}

/** The first character a reader sees (a grapheme, where segmenting exists). */
function firstCharacter(text: string): string {
	const trimmed = text.trim();
	if (!trimmed) return "";
	const Segmenter = (
		Intl as unknown as {
			Segmenter?: new () => {
				segment(text: string): Iterable<{ segment: string }>;
			};
		}
	).Segmenter;
	if (Segmenter)
		for (const { segment } of new Segmenter().segment(trimmed)) return segment;
	return Array.from(trimmed)[0] ?? "";
}

/**
 * The least border-box width at which `title` still shows its first
 * character and the ellipsis: its padding and border, and the two in its
 * own font (spans in its text, measured and taken out at once). The
 * ellipsis is measured without the title's letter spacing, as Firefox
 * draws it (Chromium spaces it, a pixel narrower, so it fits there too).
 */
function titleFloor(title: HTMLElement): number {
	const text = title.querySelector<HTMLElement>(":scope > p") ?? title;
	const style = getComputedStyle(title);
	const chrome = [
		style.paddingLeft,
		style.paddingRight,
		style.borderLeftWidth,
		style.borderRightWidth,
	].reduce((sum, value) => sum + (Number.parseFloat(value) || 0), 0);
	const measure = document.createElement("span");
	measure.setAttribute(MEASURE_ATTRIBUTE, "");
	measure.setAttribute("aria-hidden", "true");
	measure.style.position = "absolute";
	measure.style.visibility = "hidden";
	measure.style.whiteSpace = "nowrap";
	const first = document.createElement("span");
	first.textContent = firstCharacter(text.textContent ?? "");
	const ellipsis = document.createElement("span");
	ellipsis.style.letterSpacing = "normal";
	ellipsis.textContent = "\u2026";
	measure.append(first, ellipsis);
	text.append(measure);
	const glyphs = measure.getBoundingClientRect().width;
	measure.remove();
	return Math.ceil(chrome + glyphs);
}

function titles(bar: HTMLElement): HTMLElement[] {
	const list = bar.querySelector(LIST_SELECTOR);
	return list
		? Array.from(list.querySelectorAll<HTMLElement>(TITLE_SELECTOR))
		: [];
}

/** Cuts the application's long titles until the bar holds them. */
function truncateTitles(bar: HTMLElement): void {
	const cut = titles(bar);
	for (const title of cut)
		title.style.removeProperty(CLASSICY_MENU_BAR_TITLE_CAP_PROPERTY);
	const over = overflow(bar);
	if (over <= 0) return;
	const widths = cut.map((title) => title.getBoundingClientRect().width);
	const floors = cut.map(titleFloor);
	const apply = (need: number) => {
		const caps = classicyMenuBarTitleCaps(widths, floors, need);
		cut.forEach((title, i) => {
			const cap = caps[i];
			if (cap === undefined)
				title.style.removeProperty(CLASSICY_MENU_BAR_TITLE_CAP_PROPERTY);
			// Spelled out: the theme-variable coverage test reads sets by name.
			else
				title.style.setProperty(
					"--classicy-menu-bar-title-max-width",
					`${cap}px`,
				);
		});
	};
	// The titles' widths are fractional and the list's overflow whole
	// pixels, so a cut that gives back exactly the overflow can leave a
	// pixel over: asked again for what is left, a pixel at a time.
	let need = over;
	for (let pass = 0; pass < 3; pass++) {
		apply(need);
		const left = overflow(bar);
		if (left <= 0) return;
		need += left;
	}
}

/**
 * The loosest fit at which the bar's titles fit it, drawn on `bar` (its
 * `data-classicy-menu-bar-fit`): tried from `full` on, each a layout read;
 * at `truncated`, the cut titles' caps set too.
 */
export function fitClassicyMenuBar(bar: HTMLElement): ClassicyMenuBarFit {
	for (const fit of CLASSICY_MENU_BAR_FITS) {
		bar.setAttribute(CLASSICY_MENU_BAR_FIT_ATTRIBUTE, fit);
		if (fit === "truncated") {
			truncateTitles(bar);
			return fit;
		}
		if (overflow(bar) <= 0) {
			for (const title of titles(bar))
				title.style.removeProperty(CLASSICY_MENU_BAR_TITLE_CAP_PROPERTY);
			return fit;
		}
	}
	return "truncated";
}

/**
 * The fit at which a tick of the hidden clock can change the fit: at
 * `clockless` the clock is hidden (the bar's stylesheet), and a narrower
 * time may let `condensed` hold it again. `truncated` hides it too, but is
 * drawn only where `clockless` overflows; `condensed` is `clockless` with the
 * clock drawn, so it overflows by more whatever the time, and a tick there
 * can never loosen the fit.
 */
const CLOCK_TICK_FIT: ClassicyMenuBarFit = "clockless";

/**
 * Whether a change the bar's MutationObserver saw can change a title's or a
 * cluster's width beyond what its ResizeObserver reports: a title or
 * cluster added or removed, or a title's text. The clock's ticks count only
 * at `CLOCK_TICK_FIT` (`clockTicks`): drawn, the clock's own box is watched
 * for size, so a tick never refits the bar; hidden at `clockless`, its box
 * is 0 × 0 and reports nothing, so a tick that narrows its text must refit
 * the bar to find whether the clock fits again; hidden at `truncated`, no
 * time can bring it back, so a tick refits nothing. The fit's measuring
 * span never counts.
 */
function changesTitles(record: MutationRecord, clockTicks: boolean): boolean {
	const target =
		record.target instanceof Element
			? record.target
			: record.target.parentElement;
	if (target?.closest(CLOCK_SELECTOR)) return clockTicks;
	if (record.type !== "childList") return true;
	const nodes = [...record.addedNodes, ...record.removedNodes];
	return !nodes.every(
		(node) => node instanceof Element && node.hasAttribute(MEASURE_ATTRIBUTE),
	);
}

/**
 * Keeps the bar `barRef` names at the loosest fit that holds its titles:
 * again whenever the bar or any of its titles or clusters changes size (the
 * screen, the clock's text), its titles change, a title's text changes, or,
 * at `clockless`, the clock's text changes.
 * `drawn` is what decides whether the bar's element exists (the menu bar's
 * placement): the fit attaches to the element drawn after it changes.
 */
export function useClassicyMenuBarFit(
	barRef: RefObject<HTMLElement | null>,
	drawn?: unknown,
): void {
	// biome-ignore lint/correctness/useExhaustiveDependencies: `drawn` changes which element the ref holds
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
		const observer =
			typeof ResizeObserver === "function"
				? new ResizeObserver(refit)
				: undefined;
		const watch = () => {
			if (!observer) return;
			observer.disconnect();
			observer.observe(bar);
			const list = bar.querySelector(LIST_SELECTOR);
			if (list) for (const child of list.children) observer.observe(child);
		};
		watch();
		const mutations =
			typeof MutationObserver === "function"
				? new MutationObserver((records) => {
						const clockTicks =
							bar.getAttribute(CLASSICY_MENU_BAR_FIT_ATTRIBUTE) ===
							CLOCK_TICK_FIT;
						if (!records.some((record) => changesTitles(record, clockTicks)))
							return;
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
			observer?.disconnect();
			mutations?.disconnect();
		};
	}, [barRef, drawn]);
}
