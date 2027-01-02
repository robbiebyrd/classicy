// ClassicyScrollArea draws its own bars beside a native scroll container.
// jsdom lays nothing out, so every extent the component reads is stubbed:
// the viewport's scroll and client sizes and offsets, and the bar parts'
// offsets, which follow the thumb's custom properties as a layout would.
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@/__tests__/test-utils";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import {
	CLASSICY_PART_ATTRIBUTE,
	CLASSICY_STATE,
} from "@/Appearance/vocabulary/ClassicyVocabulary";
// Registers Platinum's sound pack, which the default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { getTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { ClassicyWindowActiveContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowActiveContext";
import { ClassicyScrollArea } from "./ClassicyScrollArea";
import { useClassicyScrollAreaHead } from "./ClassicyScrollAreaHead.internal";
import { classicyScrollViewportOf } from "./ClassicyScrollViewportRegistry.internal";

type Box = {
	scrollWidth: number;
	scrollHeight: number;
	clientWidth: number;
	clientHeight: number;
};

// The viewport's extents, and the bar geometry: a 200 px vertical bar with
// 17 px arrows at either end (split), so a 166 px track 17 px down.
let viewportBox: Box;
const BAR = 17;
const LENGTH = 200;
const scroll = new WeakMap<Element, { top: number; left: number }>();
// How many times the viewport's content height has been read: each
// measurement (`update`) reads it, so this counts layout measurements.
let viewportReads = 0;

const px = (el: HTMLElement, name: string) =>
	Number.parseFloat(el.style.getPropertyValue(name)) || 0;

const has = (el: Element, cls: string) => el.classList.contains(cls);

const geometry: Record<string, (el: HTMLElement) => number> = {
	scrollWidth: (el) =>
		has(el, "classicyScrollAreaViewport") ? viewportBox.scrollWidth : 0,
	scrollHeight: (el) => {
		if (!has(el, "classicyScrollAreaViewport")) return 0;
		viewportReads += 1;
		return viewportBox.scrollHeight;
	},
	clientWidth: (el) =>
		has(el, "classicyScrollAreaViewport") ? viewportBox.clientWidth : 0,
	clientHeight: (el) =>
		has(el, "classicyScrollAreaViewport") ? viewportBox.clientHeight : 0,
	offsetWidth: (el) =>
		has(el, "classicyScrollBarVertical")
			? BAR
			: has(el, "classicyScrollBarHorizontal")
				? LENGTH
				: has(el, "classicyScrollBarTrack")
					? LENGTH - 2 * BAR
					: has(el, "classicyScrollBarThumb")
						? px(el, "--classicy-scroll-thumb-length")
						: 0,
	offsetHeight: (el) =>
		has(el, "classicyScrollBarVertical")
			? LENGTH
			: has(el, "classicyScrollBarHorizontal")
				? BAR
				: has(el, "classicyScrollBarTrack")
					? LENGTH - 2 * BAR
					: has(el, "classicyScrollBarThumb")
						? px(el, "--classicy-scroll-thumb-length")
						: 0,
	offsetTop: (el) =>
		has(el, "classicyScrollBarTrack")
			? BAR
			: has(el, "classicyScrollBarThumb")
				? px(el, "--classicy-scroll-thumb-offset")
				: 0,
	offsetLeft: (el) =>
		has(el, "classicyScrollBarTrack")
			? BAR
			: has(el, "classicyScrollBarThumb")
				? px(el, "--classicy-scroll-thumb-offset")
				: 0,
};

const originals = new Map<string, PropertyDescriptor | undefined>();
beforeEach(() => {
	viewportBox = {
		scrollWidth: 300,
		scrollHeight: 200,
		clientWidth: 300,
		clientHeight: 200,
	};
	for (const [key, get] of Object.entries(geometry)) {
		originals.set(
			key,
			Object.getOwnPropertyDescriptor(HTMLElement.prototype, key) ??
				Object.getOwnPropertyDescriptor(Element.prototype, key),
		);
		Object.defineProperty(HTMLElement.prototype, key, {
			configurable: true,
			get() {
				return get(this as HTMLElement);
			},
		});
	}
	for (const [key, axis] of [
		["scrollTop", "top"],
		["scrollLeft", "left"],
	] as const) {
		originals.set(key, Object.getOwnPropertyDescriptor(Element.prototype, key));
		Object.defineProperty(HTMLElement.prototype, key, {
			configurable: true,
			get() {
				return scroll.get(this as Element)?.[axis] ?? 0;
			},
			set(value: number) {
				const box = viewportBox;
				const max =
					axis === "top"
						? box.scrollHeight - box.clientHeight
						: box.scrollWidth - box.clientWidth;
				const current = scroll.get(this as Element) ?? { top: 0, left: 0 };
				scroll.set(this as Element, {
					...current,
					[axis]: Math.min(Math.max(value, 0), Math.max(max, 0)),
				});
			},
		});
	}
});

afterEach(() => {
	for (const [key, descriptor] of originals) {
		if (descriptor)
			Object.defineProperty(HTMLElement.prototype, key, descriptor);
		else
			delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key];
	}
	originals.clear();
	vi.useRealTimers();
});

const part = (container: HTMLElement, name: string, index = 0) =>
	container.querySelectorAll<HTMLElement>(`[data-classicy-part="${name}"]`)[
		index
	];

const viewportOf = (container: HTMLElement) =>
	container.querySelector(".classicyScrollAreaViewport") as HTMLElement;

const thumbStyle = (thumb: HTMLElement) => ({
	offset: thumb.style.getPropertyValue("--classicy-scroll-thumb-offset"),
	length: thumb.style.getPropertyValue("--classicy-scroll-thumb-length"),
});

// A tall document: 1000 px of content in a 200 px viewport.
const renderTall = (props: Parameters<typeof ClassicyScrollArea>[0] = {}) => {
	viewportBox = {
		scrollWidth: 300,
		scrollHeight: 1000,
		clientWidth: 300,
		clientHeight: 200,
	};
	const view = render(
		<ClassicyScrollArea {...props}>
			<p>Content</p>
		</ClassicyScrollArea>,
	);
	return { ...view, viewport: viewportOf(view.container) };
};

describe("ClassicyScrollArea", () => {
	it("draws no bar while the content fits, and keeps scrolling native", () => {
		const { container } = render(
			<ClassicyScrollArea className="host" style={{ color: "red" }}>
				<p>Content</p>
			</ClassicyScrollArea>,
		);
		const root = container.firstElementChild as HTMLElement;
		expect(root.classList.contains("classicyScrollArea")).toBe(true);
		expect(root.classList.contains("host")).toBe(true);
		expect(root.style.color).toBe("red");
		expect(viewportOf(container).textContent).toBe("Content");
		expect(part(container, "scrollbar")).toBeUndefined();
	});

	it("draws a bar of parts when the content overflows, hidden from AT and focus", () => {
		const { container } = renderTall();
		const bars = container.querySelectorAll('[data-classicy-part="scrollbar"]');
		expect(bars).toHaveLength(1);
		const bar = bars[0] as HTMLElement;
		expect(bar.classList.contains("classicyScrollBarVertical")).toBe(true);
		expect(bar.getAttribute("aria-hidden")).toBe("true");
		for (const name of [
			"scroll-arrow-start",
			"scroll-track",
			"scroll-arrow-end",
			"scroll-thumb",
		]) {
			expect(part(container, name)).toBeDefined();
		}
		expect(bar.querySelector("[tabindex]")).toBeNull();
		expect(bar.hasAttribute("tabindex")).toBe(false);
		// No corner without a second bar.
		expect(part(container, "scroll-corner")).toBeUndefined();
	});

	it("keeps focus where it is on a press (a native bar takes none)", () => {
		const { container } = renderTall();
		const event = new MouseEvent("mousedown", {
			bubbles: true,
			cancelable: true,
		});
		part(container, "scroll-track").dispatchEvent(event);
		expect(event.defaultPrevented).toBe(true);
	});

	it("sizes and places the thumb from the content", () => {
		const { container } = renderTall();
		// 200 of 1000 in a 166 px track: 33 px, at the track's start (17).
		expect(thumbStyle(part(container, "scroll-thumb"))).toEqual({
			offset: "17px",
			length: "33px",
		});
		expect(part(container, "scroll-thumb").hidden).toBe(false);
	});

	// A package fixes the thumb's length with min- and max-height (System 7's
	// 16 px scroll box), and the thumb then travels the whole track: the
	// drawn box and the one the bar measures are the same.
	it("keeps the thumb within the package's maximum, and travels the whole track", () => {
		const sheet = document.createElement("style");
		sheet.textContent =
			".classicyScrollBarThumb { min-height: 16px; max-height: 16px; }";
		document.head.append(sheet);
		try {
			viewportBox = {
				scrollWidth: 300,
				scrollHeight: 300,
				clientWidth: 300,
				clientHeight: 200,
			};
			const { container } = render(
				<ClassicyScrollArea>
					<p>Content</p>
				</ClassicyScrollArea>,
			);
			const viewport = viewportOf(container);
			// 200 of 300 would be 111 px; the box is 16.
			expect(thumbStyle(part(container, "scroll-thumb"))).toEqual({
				offset: "17px",
				length: "16px",
			});
			act(() => {
				viewport.scrollTop = 100;
				fireEvent.scroll(viewport);
			});
			// 17 + 150 travel: the track's end.
			expect(thumbStyle(part(container, "scroll-thumb")).offset).toBe("167px");
			// Dragged, the 16 px box follows the pointer over that travel.
			act(() => {
				viewport.scrollTop = 0;
				fireEvent.scroll(viewport);
			});
			const thumb = part(container, "scroll-thumb");
			fireEvent.mouseDown(thumb, { button: 0, clientY: 30 });
			fireEvent.mouseMove(document, { clientY: 105 });
			// 75 of 150 px: half the 100 px range.
			expect(viewport.scrollTop).toBe(50);
			fireEvent.mouseUp(document);
		} finally {
			sheet.remove();
		}
	});

	// Only a pixel length is a limit: a percentage (or any other unit) is
	// relative to a box the bar does not measure, so it counts as unset.
	it("ignores thumb limits that are not pixel lengths", () => {
		const sheet = document.createElement("style");
		sheet.textContent =
			".classicyScrollBarThumb { min-height: 40%; max-height: 10%; }";
		document.head.append(sheet);
		try {
			const { container } = renderTall();
			// 200 of 1000 in a 166 px track: 33 px, neither 40 nor 10.
			expect(thumbStyle(part(container, "scroll-thumb")).length).toBe("33px");
		} finally {
			sheet.remove();
		}
	});

	it("moves the thumb when the content scrolls (wheel, keyboard, script)", () => {
		const { container, viewport } = renderTall();
		act(() => {
			viewport.scrollTop = 400;
			fireEvent.scroll(viewport);
		});
		// 17 + trunc(400 * 133 / 800) = 17 + 66.
		expect(thumbStyle(part(container, "scroll-thumb")).offset).toBe("83px");
	});

	// WIG Ch.6 "Scroll Arrows" (p.87): the arrow toward where the content
	// cannot scroll further is disabled. The state follows the scroll
	// position, from the same measurement that moves the thumb.
	it("disables the arrow at the end of its travel: the start arrow at 0, the end arrow at the maximum, neither between", () => {
		const { container, viewport } = renderTall();
		const disabled = () => ({
			start: part(container, "scroll-arrow-start").classList.contains(
				CLASSICY_STATE.disabled,
			),
			end: part(container, "scroll-arrow-end").classList.contains(
				CLASSICY_STATE.disabled,
			),
		});
		// At the top: the up arrow alone.
		expect(disabled()).toEqual({ start: true, end: false });
		act(() => {
			viewport.scrollTop = 400;
			fireEvent.scroll(viewport);
		});
		// Mid-way: neither.
		expect(disabled()).toEqual({ start: false, end: false });
		act(() => {
			viewport.scrollTop = 800;
			fireEvent.scroll(viewport);
		});
		// At the bottom (1000 - 200): the down arrow alone.
		expect(disabled()).toEqual({ start: false, end: true });
		act(() => {
			viewport.scrollTop = 0;
			fireEvent.scroll(viewport);
		});
		expect(disabled()).toEqual({ start: true, end: false });
		// The bar's other states are untouched by it.
		expect(
			part(container, "scrollbar").classList.contains(CLASSICY_STATE.fits),
		).toBe(false);
	});

	it("disables both arrows of a bar whose axis fits", () => {
		// Paired bars over content that is only too tall: the horizontal
		// axis is at both of its ends at once, the vertical at its start.
		viewportBox = {
			scrollWidth: 300,
			scrollHeight: 1000,
			clientWidth: 300,
			clientHeight: 200,
		};
		const { container } = render(
			<ClassicyScrollArea pairBars>
				<p>Content</p>
			</ClassicyScrollArea>,
		);
		const arrows = (bar: Element) =>
			Array.from(bar.querySelectorAll(".classicyScrollBarArrow")).map((a) =>
				a.classList.contains(CLASSICY_STATE.disabled),
			);
		const vertical = container.querySelector(
			".classicyScrollBarVertical",
		) as HTMLElement;
		const horizontal = container.querySelector(
			".classicyScrollBarHorizontal",
		) as HTMLElement;
		expect(horizontal.classList.contains(CLASSICY_STATE.fits)).toBe(true);
		expect(arrows(horizontal)).toEqual([true, true]);
		expect(arrows(vertical)).toEqual([true, false]);
	});

	it("follows the content's size as it changes", () => {
		const { container, rerender } = renderTall();
		viewportBox = { ...viewportBox, scrollHeight: 400 };
		rerender(
			<ClassicyScrollArea>
				<p>Shorter</p>
			</ClassicyScrollArea>,
		);
		// 200 of 400: half the track.
		expect(thumbStyle(part(container, "scroll-thumb")).length).toBe("83px");
	});

	it("scrolls a line per arrow press, repeating while held", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall({ lineStep: 10 });
		const end = part(container, "scroll-arrow-end");
		fireEvent.mouseDown(end, { button: 0 });
		expect(viewport.scrollTop).toBe(10);
		expect(end.classList.contains(CLASSICY_STATE.pressed)).toBe(true);
		act(() => {
			vi.advanceTimersByTime(120 * 3);
		});
		expect(viewport.scrollTop).toBe(40);
		// Released anywhere: the repeat stops.
		fireEvent.mouseUp(document.body);
		act(() => {
			vi.advanceTimersByTime(1000);
		});
		expect(viewport.scrollTop).toBe(40);
		expect(end.classList.contains(CLASSICY_STATE.pressed)).toBe(false);

		fireEvent.mouseDown(part(container, "scroll-arrow-start"), { button: 0 });
		expect(viewport.scrollTop).toBe(30);
		fireEvent.mouseUp(document.body);
	});

	it("stops repeating while the pointer is outside the arrow, resumes on re-entry", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall({ lineStep: 10 });
		const end = part(container, "scroll-arrow-end");
		fireEvent.mouseDown(end, { button: 0 });
		act(() => {
			vi.advanceTimersByTime(120);
		});
		expect(viewport.scrollTop).toBe(20);
		fireEvent.mouseLeave(end);
		expect(end.classList.contains(CLASSICY_STATE.pressed)).toBe(false);
		act(() => {
			vi.advanceTimersByTime(1000);
		});
		expect(viewport.scrollTop).toBe(20);
		// Back over the arrow, still held: it steps at once and repeats.
		fireEvent.mouseEnter(end);
		expect(viewport.scrollTop).toBe(30);
		expect(end.classList.contains(CLASSICY_STATE.pressed)).toBe(true);
		act(() => {
			vi.advanceTimersByTime(120);
		});
		expect(viewport.scrollTop).toBe(40);
		// Released (anywhere): re-entering no longer scrolls.
		fireEvent.mouseUp(document.body);
		fireEvent.mouseLeave(end);
		fireEvent.mouseEnter(end);
		act(() => {
			vi.advanceTimersByTime(1000);
		});
		expect(viewport.scrollTop).toBe(40);
		expect(end.classList.contains(CLASSICY_STATE.pressed)).toBe(false);
	});

	it("does not resume an arrow once the pointer stream is lost", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall({ lineStep: 10 });
		const end = part(container, "scroll-arrow-end");
		fireEvent.mouseDown(end, { button: 0 });
		fireEvent.mouseLeave(end);
		act(() => {
			window.dispatchEvent(new Event("blur"));
		});
		fireEvent.mouseEnter(end);
		act(() => {
			vi.advanceTimersByTime(1000);
		});
		expect(viewport.scrollTop).toBe(10);
	});

	it("stops paging while the pointer is outside the track, resumes toward it on re-entry", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall({ lineStep: 16 });
		const track = part(container, "scroll-track");
		fireEvent.mouseDown(track, { button: 0, clientY: 150 });
		expect(viewport.scrollTop).toBe(184);
		fireEvent.mouseLeave(track);
		expect(track.classList.contains(CLASSICY_STATE.pressed)).toBe(false);
		act(() => {
			vi.advanceTimersByTime(1000);
		});
		expect(viewport.scrollTop).toBe(184);
		// Back over the track lower down: pages on toward the new point.
		fireEvent.mouseMove(document, { clientY: 180 });
		fireEvent.mouseEnter(track, { clientY: 180 });
		expect(viewport.scrollTop).toBe(368);
		expect(track.classList.contains(CLASSICY_STATE.pressed)).toBe(true);
		act(() => {
			vi.advanceTimersByTime(120 * 10);
		});
		// 552, 736, then the thumb (139..172) still falls short of 180: 800.
		expect(viewport.scrollTop).toBe(800);
		fireEvent.mouseUp(document.body);
		// Re-entering after the release pages no more.
		fireEvent.mouseLeave(track);
		fireEvent.mouseMove(document, { clientY: 20 });
		fireEvent.mouseEnter(track, { clientY: 20 });
		expect(viewport.scrollTop).toBe(800);
	});

	it("lets a thumb press reach the ancestors' mousedown handlers", () => {
		viewportBox = { ...viewportBox, scrollHeight: 1000 };
		const onMouseDown = vi.fn();
		const { container } = render(
			// biome-ignore lint/a11y/noStaticElementInteractions: test fixture
			<div onMouseDown={onMouseDown}>
				<ClassicyScrollArea>
					<p>Content</p>
				</ClassicyScrollArea>
			</div>,
		);
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientY: 30,
		});
		expect(onMouseDown).toHaveBeenCalledTimes(1);
		fireEvent.mouseUp(document);
	});

	it("ignores a press with another button", () => {
		const { container, viewport } = renderTall();
		fireEvent.mouseDown(part(container, "scroll-arrow-end"), { button: 2 });
		expect(viewport.scrollTop).toBe(0);
	});

	it("pages toward the pointer while the track is held, stopping at the thumb", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall({ lineStep: 16 });
		const track = part(container, "scroll-track");
		// The bar's top is at 0, so the pointer is 150 px down the bar.
		fireEvent.mouseDown(track, { button: 0, clientY: 150 });
		// A page is the viewport less a line: 184.
		expect(viewport.scrollTop).toBe(184);
		expect(track.classList.contains(CLASSICY_STATE.pressed)).toBe(true);
		act(() => {
			vi.advanceTimersByTime(120 * 10);
		});
		// 184, 368, 552, 736: the thumb (139..172) then covers the pointer.
		expect(viewport.scrollTop).toBe(736);
		expect(track.classList.contains(CLASSICY_STATE.pressed)).toBe(false);
	});

	// The stretch of track being paged, for a package that draws that side
	// alone while the track is held (Windows inverted it): from the track's
	// start along the bar, as `--classicy-scroll-page-start` and
	// `--classicy-scroll-page-length` on the track, following the thumb as it
	// pages, gone once the thumb reaches the pointer or the button comes up.
	it("publishes the paged side of the track while it is held, and removes it", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall({ lineStep: 16 });
		const track = part(container, "scroll-track");
		const thumb = part(container, "scroll-thumb");
		const pageStart = () =>
			track.style.getPropertyValue("--classicy-scroll-page-start");
		const pageLength = () =>
			track.style.getPropertyValue("--classicy-scroll-page-length");
		expect(pageStart()).toBe("");
		expect(pageLength()).toBe("");
		// Below the thumb: the stretch from the thumb's end to the track's end
		// (the track starts 17 px down the bar; the thumb's offset is from
		// the bar's start).
		fireEvent.mouseDown(track, { button: 0, clientY: 150 });
		expect(viewport.scrollTop).toBe(184);
		const thumbEnd =
			px(thumb, "--classicy-scroll-thumb-offset") +
			px(thumb, "--classicy-scroll-thumb-length") -
			BAR;
		expect(pageStart()).toBe(`${Math.round(thumbEnd)}px`);
		expect(pageLength()).toBe(`${Math.round(LENGTH - 2 * BAR - thumbEnd)}px`);
		// Each page moves the thumb, and the stretch with it.
		act(() => {
			vi.advanceTimersByTime(120);
		});
		expect(viewport.scrollTop).toBe(368);
		const thumbEndAfter =
			px(thumb, "--classicy-scroll-thumb-offset") +
			px(thumb, "--classicy-scroll-thumb-length") -
			BAR;
		expect(thumbEndAfter).toBeGreaterThan(thumbEnd);
		expect(pageStart()).toBe(`${Math.round(thumbEndAfter)}px`);
		// The thumb reaches the pointer: the paging stops and the stretch goes.
		act(() => {
			vi.advanceTimersByTime(120 * 10);
		});
		expect(track.classList.contains(CLASSICY_STATE.pressed)).toBe(false);
		expect(pageStart()).toBe("");
		expect(pageLength()).toBe("");
		fireEvent.mouseUp(document.body);
		// Above the thumb: from the track's start to the thumb's start; the
		// release removes it mid-page.
		act(() => {
			viewport.scrollTop = 800;
			fireEvent.scroll(viewport);
		});
		fireEvent.mouseDown(track, { button: 0, clientY: 20 });
		expect(viewport.scrollTop).toBe(616);
		expect(pageStart()).toBe("0px");
		expect(pageLength()).toBe(
			`${Math.round(px(thumb, "--classicy-scroll-thumb-offset") - BAR)}px`,
		);
		fireEvent.mouseUp(document.body);
		expect(pageStart()).toBe("");
		expect(pageLength()).toBe("");
	});

	it("pages back up when pressed above the thumb", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall();
		act(() => {
			viewport.scrollTop = 800;
			fireEvent.scroll(viewport);
		});
		fireEvent.mouseDown(part(container, "scroll-track"), {
			button: 0,
			clientY: 20,
		});
		expect(viewport.scrollTop).toBe(616);
		fireEvent.mouseUp(document.body);
		act(() => {
			vi.advanceTimersByTime(1000);
		});
		expect(viewport.scrollTop).toBe(616);
	});

	it("scrolls in proportion while the thumb is dragged, until released", () => {
		const { container, viewport } = renderTall();
		const thumb = part(container, "scroll-thumb");
		fireEvent.mouseDown(thumb, { button: 0, clientY: 30 });
		expect(thumb.classList.contains(CLASSICY_STATE.dragging)).toBe(true);
		// 133 px of travel scroll 800: 66.5 px is halfway.
		fireEvent.mouseMove(document, { clientY: 96.5 });
		expect(viewport.scrollTop).toBe(400);
		expect(thumbStyle(thumb).offset).toBe("83px");
		fireEvent.mouseMove(document, { clientY: 1000 });
		expect(viewport.scrollTop).toBe(800);
		fireEvent.mouseUp(document);
		expect(thumb.classList.contains(CLASSICY_STATE.dragging)).toBe(false);
		fireEvent.mouseMove(document, { clientY: 30 });
		expect(viewport.scrollTop).toBe(800);
	});

	it("ends a thumb drag where it is when the pointer stream is lost", () => {
		const { container, viewport } = renderTall();
		const thumb = part(container, "scroll-thumb");
		fireEvent.mouseDown(thumb, { button: 0, clientY: 30 });
		fireEvent.mouseMove(document, { clientY: 96.5 });
		act(() => {
			window.dispatchEvent(new Event("blur"));
		});
		expect(thumb.classList.contains(CLASSICY_STATE.dragging)).toBe(false);
		fireEvent.mouseMove(document, { clientY: 200 });
		expect(viewport.scrollTop).toBe(400);
	});

	it("stops a held arrow when the pointer stream is lost", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall({ lineStep: 10 });
		fireEvent.mouseDown(part(container, "scroll-arrow-end"), { button: 0 });
		act(() => {
			document.dispatchEvent(new Event("pointercancel"));
			vi.advanceTimersByTime(1000);
		});
		expect(viewport.scrollTop).toBe(10);
	});

	it("marks a bar whose content fits: no thumb", () => {
		// Paired bars over content that is only too tall: the horizontal bar
		// is drawn empty.
		viewportBox = {
			scrollWidth: 300,
			scrollHeight: 1000,
			clientWidth: 300,
			clientHeight: 200,
		};
		const { container } = render(
			<ClassicyScrollArea pairBars>
				<p>Content</p>
			</ClassicyScrollArea>,
		);
		const vertical = container.querySelector(".classicyScrollBarVertical");
		const horizontal = container.querySelector(
			".classicyScrollBarHorizontal",
		) as HTMLElement;
		expect(vertical?.classList.contains(CLASSICY_STATE.fits)).toBe(false);
		expect(horizontal.classList.contains(CLASSICY_STATE.fits)).toBe(true);
		expect(
			(horizontal.querySelector(".classicyScrollBarThumb") as HTMLElement)
				.hidden,
		).toBe(true);
		// Both bars: the corner where they meet.
		expect(part(container, "scroll-corner")).toBeDefined();
	});

	it("draws `always` bars empty while nothing overflows", () => {
		const { container } = render(
			<ClassicyScrollArea vertical="always" horizontal="never">
				<p>Content</p>
			</ClassicyScrollArea>,
		);
		const bar = part(container, "scrollbar");
		expect(bar.classList.contains(CLASSICY_STATE.fits)).toBe(true);
		expect(
			container.querySelectorAll('[data-classicy-part="scrollbar"]'),
		).toHaveLength(1);
	});

	it("clips instead of scrolling when not scrollable", () => {
		const { container } = renderTall({ scrollable: false });
		expect(part(container, "scrollbar")).toBeUndefined();
		expect(
			viewportOf(container).classList.contains(
				"classicyScrollAreaViewportClipped",
			),
		).toBe(true);
	});

	it("is inactive with its window, or when told", () => {
		viewportBox = { ...viewportBox, scrollHeight: 1000 };
		const { container, rerender } = render(
			<ClassicyWindowActiveContext.Provider value={false}>
				<ClassicyScrollArea>
					<p>Content</p>
				</ClassicyScrollArea>
			</ClassicyWindowActiveContext.Provider>,
		);
		const root = container.firstElementChild as HTMLElement;
		expect(root.classList.contains(CLASSICY_STATE.inactive)).toBe(true);
		expect(
			part(container, "scrollbar").classList.contains(CLASSICY_STATE.inactive),
		).toBe(true);
		rerender(
			<ClassicyWindowActiveContext.Provider value={true}>
				<ClassicyScrollArea>
					<p>Content</p>
				</ClassicyScrollArea>
			</ClassicyWindowActiveContext.Provider>,
		);
		expect(root.classList.contains(CLASSICY_STATE.inactive)).toBe(false);
		expect(
			part(container, "scrollbar").classList.contains(CLASSICY_STATE.inactive),
		).toBe(false);
		rerender(
			<ClassicyWindowActiveContext.Provider value={true}>
				<ClassicyScrollArea inactive>
					<p>Content</p>
				</ClassicyScrollArea>
			</ClassicyWindowActiveContext.Provider>,
		);
		expect(root.classList.contains(CLASSICY_STATE.inactive)).toBe(true);
	});

	it("scrolls for a focused root's paging keys that its own handler leaves", () => {
		const onKeyDown = vi.fn(
			(e: { key: string; preventDefault: () => void }) => {
				if (e.key === "ArrowDown") e.preventDefault();
			},
		);
		const { container, viewport } = renderTall({
			tabIndex: 0,
			lineStep: 10,
			onKeyDown,
		});
		const root = container.firstElementChild as HTMLElement;
		fireEvent.keyDown(root, { key: "PageDown" });
		expect(viewport.scrollTop).toBe(190);
		// The caller's handler took the arrow: no scroll.
		fireEvent.keyDown(root, { key: "ArrowDown" });
		expect(viewport.scrollTop).toBe(190);
		expect(onKeyDown).toHaveBeenCalledTimes(2);
		fireEvent.keyDown(root, { key: "End" });
		expect(viewport.scrollTop).toBe(800);
		fireEvent.keyDown(root, { key: " ", shiftKey: true });
		expect(viewport.scrollTop).toBe(610);
		// A key from inside the viewport scrolls natively, not here.
		fireEvent.keyDown(viewport, { key: "PageDown" });
		expect(viewport.scrollTop).toBe(610);
	});

	it("takes a scroller of the caller's own as the viewport (a text area)", () => {
		viewportBox = { ...viewportBox, scrollHeight: 1000 };
		const { container } = render(
			<ClassicyScrollArea
				renderViewport={(viewport) => (
					<textarea
						ref={viewport.ref}
						className={viewport.className}
						onScroll={viewport.onScroll}
						defaultValue="text"
					/>
				)}
			/>,
		);
		const textarea = container.querySelector("textarea") as HTMLTextAreaElement;
		expect(textarea.classList.contains("classicyScrollAreaViewport")).toBe(
			true,
		);
		expect(part(container, "scrollbar")).toBeDefined();
		act(() => {
			textarea.scrollTop = 400;
			fireEvent.scroll(textarea);
		});
		expect(thumbStyle(part(container, "scroll-thumb")).offset).toBe("83px");
		// Typing changes no element: the bars still follow.
		viewportBox = { ...viewportBox, scrollHeight: 200 };
		act(() => {
			fireEvent.input(textarea);
		});
		expect(part(container, "scrollbar")).toBeUndefined();
	});

	it("passes the viewport ref and props through", () => {
		const ref = { current: null as HTMLDivElement | null };
		const { container } = render(
			<ClassicyScrollArea
				viewportRef={ref}
				viewportClassName="mine"
				viewportProps={{ role: "region", "aria-label": "Notes" }}
			>
				<p>Content</p>
			</ClassicyScrollArea>,
		);
		const viewport = viewportOf(container);
		expect(ref.current).toBe(viewport);
		expect(viewport.classList.contains("mine")).toBe(true);
		expect(viewport.getAttribute("role")).toBe("region");
	});
});

// Story 0216-1im F9: a head above the viewport and the vertical bar, the
// area's full width (a list's column titles under System 7, HIG p.218: the
// bar starts under them), scrolled sideways with the viewport.
describe("ClassicyScrollArea's head", () => {
	const headOf = (container: HTMLElement) =>
		container.querySelector<HTMLElement>(".classicyScrollAreaHead");

	it("draws no head unless one is given or asked for", () => {
		const { container } = renderTall();
		expect(headOf(container)).toBeNull();
	});

	it("draws a given head first, above the body, and says so", () => {
		const onHeadChange = vi.fn();
		const { container } = renderTall({
			head: <span>Titles</span>,
			onHeadChange,
		});
		const root = container.querySelector(".classicyScrollArea") as HTMLElement;
		const head = headOf(container) as HTMLElement;
		expect(root.firstElementChild).toBe(head);
		expect(
			head.nextElementSibling?.classList.contains("classicyScrollAreaBody"),
		).toBe(true);
		expect(head.textContent).toBe("Titles");
		expect(onHeadChange).toHaveBeenLastCalledWith(true);
	});

	it("scrolls the head sideways with the viewport", () => {
		viewportBox = {
			scrollWidth: 900,
			scrollHeight: 1000,
			clientWidth: 300,
			clientHeight: 200,
		};
		const { container } = render(
			<ClassicyScrollArea head={<span>Titles</span>}>
				<p>Content</p>
			</ClassicyScrollArea>,
		);
		const viewport = viewportOf(container);
		act(() => {
			viewport.scrollLeft = 120;
			fireEvent.scroll(viewport);
		});
		expect((headOf(container) as HTMLElement).scrollLeft).toBe(120);
	});

	it("lends its head to a descendant that asks for one, until it lets go", () => {
		const onHeadChange = vi.fn();
		const seen: (HTMLElement | null)[] = [];
		const Asker = ({ ask }: { ask: boolean }) => {
			seen.push(useClassicyScrollAreaHead(ask));
			return null;
		};
		const { container, rerender } = render(
			<ClassicyScrollArea onHeadChange={onHeadChange}>
				<Asker ask={true} />
			</ClassicyScrollArea>,
		);
		const head = headOf(container);
		expect(head).not.toBeNull();
		expect(seen.at(-1)).toBe(head);
		expect(onHeadChange).toHaveBeenLastCalledWith(true);
		rerender(
			<ClassicyScrollArea onHeadChange={onHeadChange}>
				<Asker ask={false} />
			</ClassicyScrollArea>,
		);
		expect(headOf(container)).toBeNull();
		expect(seen.at(-1)).toBeNull();
		expect(onHeadChange).toHaveBeenLastCalledWith(false);
	});

	// Review r0 issue 4: a window marks its header while its contents draw a
	// head, so an area unmounting with one says it is gone.
	it("says its head is gone when it unmounts with one", () => {
		const onHeadChange = vi.fn();
		const { rerender } = render(
			<div>
				<ClassicyScrollArea
					head={<span>Titles</span>}
					onHeadChange={onHeadChange}
				>
					<p>Content</p>
				</ClassicyScrollArea>
			</div>,
		);
		expect(onHeadChange).toHaveBeenLastCalledWith(true);
		rerender(<div />);
		expect(onHeadChange).toHaveBeenLastCalledWith(false);
		expect(onHeadChange.mock.calls).toEqual([[true], [false]]);
	});

	it("says nothing more when it unmounts with no head", () => {
		const onHeadChange = vi.fn();
		const { unmount } = render(
			<ClassicyScrollArea onHeadChange={onHeadChange}>
				<p>Content</p>
			</ClassicyScrollArea>,
		);
		unmount();
		expect(onHeadChange.mock.calls).toEqual([[false]]);
	});

	it("lends no head outside a scroll area", () => {
		let seen: HTMLElement | null | undefined;
		const Asker = () => {
			seen = useClassicyScrollAreaHead(true);
			return null;
		};
		render(<Asker />);
		expect(seen).toBeNull();
	});
});

// The MutationObserver's callback (a microtask), then the animation frame a
// content change is measured in.
const nextFrame = () =>
	new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

// Plan 0018-dbd task 1.5's deferred items (story 0208-m1n).
describe("ClassicyScrollArea internals", () => {
	// The reads one measurement makes, from a scroll that changes nothing
	// (no state change, so no render follows).
	const readsPerMeasure = (viewport: HTMLElement) => {
		viewportReads = 0;
		act(() => {
			fireEvent.scroll(viewport);
		});
		return viewportReads;
	};

	it("measures once per scroll, not again on the render the scroll causes", () => {
		const { container, viewport } = renderTall();
		const once = readsPerMeasure(viewport);
		expect(once).toBeGreaterThan(0);
		viewportReads = 0;
		act(() => {
			viewport.scrollTop = 400;
			fireEvent.scroll(viewport);
		});
		// The thumb moved (a render), measured once.
		expect(thumbStyle(part(container, "scroll-thumb")).offset).toBe("83px");
		expect(viewportReads).toBe(once);
	});

	it("still measures on a render it did not cause (a policy change)", () => {
		const { container, rerender } = renderTall();
		expect(part(container, "scrollbar")).toBeDefined();
		rerender(
			<ClassicyScrollArea vertical="never">
				<p>Content</p>
			</ClassicyScrollArea>,
		);
		expect(part(container, "scrollbar")).toBeUndefined();
	});

	it("measures for attribute changes that can move the content, not for the others", async () => {
		const { viewport } = renderTall();
		const once = readsPerMeasure(viewport);
		const p = viewport.querySelector("p") as HTMLElement;
		const mutate = async (change: () => void) => {
			viewportReads = 0;
			await act(async () => {
				change();
				await nextFrame();
			});
			return viewportReads;
		};
		expect(await mutate(() => p.setAttribute("aria-selected", "true"))).toBe(0);
		expect(await mutate(() => p.setAttribute("tabindex", "0"))).toBe(0);
		expect(await mutate(() => p.setAttribute("data-x", "1"))).toBe(0);
		expect(await mutate(() => p.setAttribute("class", "wide"))).toBe(once);
		expect(await mutate(() => p.setAttribute("style", "height: 9px"))).toBe(
			once,
		);
		expect(await mutate(() => p.setAttribute("hidden", ""))).toBe(once);
		// A style write on an element marked as repainting itself alone (the
		// progress bar's stripes, every frame) moves no content.
		p.removeAttribute("hidden");
		await act(async () => {
			p.setAttribute("data-classicy-paint-only-style", "");
			await nextFrame();
		});
		expect(await mutate(() => p.style.setProperty("--slide-var", "4px"))).toBe(
			0,
		);
		expect(await mutate(() => p.append(document.createElement("span")))).toBe(
			once,
		);
	});

	it("measures a text change inside a child that does not resize, even with a ResizeObserver", async () => {
		const observed: Element[] = [];
		vi.stubGlobal(
			"ResizeObserver",
			class {
				observe(el: Element) {
					observed.push(el);
				}
				disconnect() {}
				unobserve() {}
			},
		);
		try {
			const { viewport } = renderTall();
			// The viewport and its children are watched for size.
			expect(observed).toContain(viewport);
			expect(observed).toContain(viewport.querySelector("p"));
			const once = readsPerMeasure(viewport);
			// The stub reports no resize: only the text change can tell.
			const text = viewport.querySelector("p")?.firstChild as Text;
			viewportReads = 0;
			await act(async () => {
				text.data = "Longer content";
				await nextFrame();
			});
			expect(viewportReads).toBe(once);
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it("measures many content changes in one frame once", async () => {
		const { viewport } = renderTall();
		const once = readsPerMeasure(viewport);
		const p = viewport.querySelector("p") as HTMLElement;
		viewportReads = 0;
		await act(async () => {
			p.textContent = "One";
			await Promise.resolve();
			p.setAttribute("class", "two");
			await Promise.resolve();
			p.append(document.createElement("span"));
			await nextFrame();
		});
		expect(viewportReads).toBe(once);
	});

	it("measures a render its parent causes right after one of its own", () => {
		const { container, viewport, rerender } = renderTall();
		act(() => {
			viewport.scrollTop = 400;
			fireEvent.scroll(viewport);
		});
		expect(thumbStyle(part(container, "scroll-thumb")).offset).toBe("83px");
		// The content shrinks with no element changing; the parent renders.
		viewportBox = { ...viewportBox, scrollHeight: 400 };
		rerender(
			<ClassicyScrollArea>
				<p>Content</p>
			</ClassicyScrollArea>,
		);
		expect(thumbStyle(part(container, "scroll-thumb")).length).toBe("83px");
	});

	it("reports whether the content overflows, past a pixel, when it changes", () => {
		const onOverflowChange = vi.fn();
		viewportBox = {
			scrollWidth: 300,
			scrollHeight: 201,
			clientWidth: 300,
			clientHeight: 200,
		};
		const { rerender } = render(
			<ClassicyScrollArea onOverflowChange={onOverflowChange}>
				<p>Content</p>
			</ClassicyScrollArea>,
		);
		// A pixel over is sub-pixel rounding, not overflow.
		expect(onOverflowChange).toHaveBeenCalledTimes(1);
		expect(onOverflowChange).toHaveBeenLastCalledWith({
			vertical: false,
			horizontal: false,
		});
		viewportBox = { ...viewportBox, scrollHeight: 900 };
		rerender(
			<ClassicyScrollArea onOverflowChange={onOverflowChange}>
				<p>Taller</p>
			</ClassicyScrollArea>,
		);
		expect(onOverflowChange).toHaveBeenLastCalledWith({
			vertical: true,
			horizontal: false,
		});
		const calls = onOverflowChange.mock.calls.length;
		rerender(
			<ClassicyScrollArea onOverflowChange={onOverflowChange}>
				<p>Still taller</p>
			</ClassicyScrollArea>,
		);
		expect(onOverflowChange).toHaveBeenCalledTimes(calls);
	});

	it("lets go of a caller's scroller that is removed", () => {
		const area = (show: boolean) => (
			<ClassicyScrollArea
				renderViewport={(viewport) =>
					show ? (
						<textarea
							ref={viewport.ref}
							className={viewport.className}
							onScroll={viewport.onScroll}
						/>
					) : null
				}
			/>
		);
		const { container, rerender } = render(area(true));
		const textarea = container.querySelector("textarea") as HTMLTextAreaElement;
		const removed = vi.spyOn(textarea, "removeEventListener");
		rerender(area(false));
		expect(container.querySelector("textarea")).toBeNull();
		expect(removed).toHaveBeenCalledWith("input", expect.any(Function));
	});

	it("follows a caller's scroller that is replaced by another", () => {
		viewportBox = { ...viewportBox, scrollHeight: 1000 };
		const area = (key: string) => (
			<ClassicyScrollArea
				renderViewport={(viewport) => (
					<textarea
						key={key}
						ref={viewport.ref}
						className={viewport.className}
						onScroll={viewport.onScroll}
						defaultValue={key}
					/>
				)}
			/>
		);
		const { container, rerender } = render(area("first"));
		rerender(area("second"));
		const textarea = container.querySelector("textarea") as HTMLTextAreaElement;
		expect(textarea.defaultValue).toBe("second");
		expect(part(container, "scrollbar")).toBeDefined();
		// Typing in the new one (no render, no element change) still updates
		// the bars: its listeners moved with it.
		viewportBox = { ...viewportBox, scrollHeight: 200 };
		act(() => {
			fireEvent.input(textarea);
		});
		expect(part(container, "scrollbar")).toBeUndefined();
	});

	it("hands a caller's text area to its viewport ref", () => {
		const ref = { current: null as HTMLTextAreaElement | null };
		const { container } = render(
			<ClassicyScrollArea
				viewportRef={ref}
				renderViewport={(viewport) => (
					<textarea
						ref={viewport.ref}
						className={viewport.className}
						onScroll={viewport.onScroll}
					/>
				)}
			/>,
		);
		expect(ref.current).toBe(container.querySelector("textarea"));
	});

	it("pages toward where the pointer comes back over the track", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall({ lineStep: 16 });
		const track = part(container, "scroll-track");
		fireEvent.mouseDown(track, { button: 0, clientY: 150 });
		expect(viewport.scrollTop).toBe(184);
		fireEvent.mouseLeave(track);
		// Back over the track above the thumb, with no move reported first.
		fireEvent.mouseEnter(track, { clientY: 20 });
		expect(viewport.scrollTop).toBe(0);
		fireEvent.mouseUp(document.body);
	});

	it("stops paging the track when the pointer stream is lost", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall({ lineStep: 16 });
		const track = part(container, "scroll-track");
		fireEvent.mouseDown(track, { button: 0, clientY: 180 });
		expect(viewport.scrollTop).toBe(184);
		act(() => {
			window.dispatchEvent(new Event("blur"));
		});
		expect(track.classList.contains(CLASSICY_STATE.pressed)).toBe(false);
		act(() => {
			vi.advanceTimersByTime(1000);
		});
		expect(viewport.scrollTop).toBe(184);
		// Nor does coming back over the track resume it.
		fireEvent.mouseLeave(track);
		fireEvent.mouseEnter(track, { clientY: 180 });
		act(() => {
			vi.advanceTimersByTime(1000);
		});
		expect(viewport.scrollTop).toBe(184);
	});
});

// A package that declares `layout.scrollBar.thumbDrag: "onRelease"`
// (System 7, HIG p.165): the box stays put while a drag outline follows the
// pointer, and the content scrolls on release.
const ON_RELEASE_PACKAGE = "test-on-release";
const registerOnReleasePackage = () =>
	registerClassicyAppearancePackage({
		id: ON_RELEASE_PACKAGE,
		name: "On Release",
		css: "",
		defaults: {
			...getTheme("default"),
			id: "test-on-release-default",
			package: ON_RELEASE_PACKAGE,
		},
		layout: {
			...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
			scrollBar: { thumbDrag: "onRelease" },
		},
	});

// The vertical bar's box on screen: 17 px wide at x 100, 200 px tall at y 0.
const placeBar = (container: HTMLElement) => {
	const bar = part(container, "scrollbar");
	vi.spyOn(bar, "getBoundingClientRect").mockReturnValue(
		DOMRect.fromRect({ x: 100, y: 0, width: BAR, height: LENGTH }),
	);
	return bar;
};

const outlineStyle = (outline: HTMLElement) => ({
	offset: outline.style.getPropertyValue("--classicy-scroll-outline-offset"),
	length: outline.style.getPropertyValue("--classicy-scroll-outline-length"),
});

describe("ClassicyScrollArea thumb drag on release", () => {
	let sheet: HTMLStyleElement;
	beforeEach(() => {
		resetClassicyAppearancePackagesForTests();
		registerOnReleasePackage();
		// The package's snap-back distance, a theme variable (System 7's
		// `scrollBar.snapBack` knob).
		sheet = document.createElement("style");
		sheet.textContent = ".classicyScrollBar { --scroll-bar-snap-back: 20px; }";
		document.head.append(sheet);
	});
	afterEach(() => {
		sheet.remove();
		resetClassicyAppearancePackagesForTests();
	});

	it("leaves the thumb in place while a drag outline follows the pointer, and scrolls on release", () => {
		const { container, viewport } = renderTall();
		placeBar(container);
		const thumb = part(container, "scroll-thumb");
		expect(part(container, "scroll-drag-outline")).toBeUndefined();
		fireEvent.mouseDown(thumb, { button: 0, clientX: 108, clientY: 30 });
		expect(thumb.classList.contains(CLASSICY_STATE.dragging)).toBe(true);
		const outline = part(container, "scroll-drag-outline");
		expect(outline.getAttribute("aria-hidden")).toBe("true");
		expect(outline.classList.contains("classicyScrollBarDragOutline")).toBe(
			true,
		);
		// Over the box at the press.
		expect(outlineStyle(outline)).toEqual({ offset: "17px", length: "33px" });
		fireEvent.mouseMove(document, { clientX: 108, clientY: 96.5 });
		// The content and the box stay put; the outline is 66.5 px down,
		// drawn on a whole pixel.
		expect(viewport.scrollTop).toBe(0);
		expect(thumbStyle(thumb).offset).toBe("17px");
		expect(outlineStyle(outline).offset).toBe("84px");
		// It stops at the track's end, as the box would (15 px below the bar
		// is near enough to follow).
		fireEvent.mouseMove(document, { clientX: 108, clientY: 215 });
		expect(outlineStyle(outline).offset).toBe("150px");
		fireEvent.mouseMove(document, { clientX: 108, clientY: 96.5 });
		fireEvent.mouseUp(document, { clientX: 108, clientY: 96.5 });
		// Released halfway along the 133 px travel: half the 800 px range,
		// as a live drag to the same point scrolls.
		expect(viewport.scrollTop).toBe(400);
		expect(thumbStyle(thumb).offset).toBe("83px");
		expect(thumb.classList.contains(CLASSICY_STATE.dragging)).toBe(false);
		expect(part(container, "scroll-drag-outline")).toBeUndefined();
		fireEvent.mouseMove(document, { clientX: 108, clientY: 30 });
		expect(viewport.scrollTop).toBe(400);
	});

	it("scrolls nothing when released where it was pressed", () => {
		const { container, viewport } = renderTall();
		placeBar(container);
		act(() => {
			viewport.scrollTop = 37;
			fireEvent.scroll(viewport);
		});
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientX: 108,
			clientY: 30,
		});
		fireEvent.mouseUp(document, { clientX: 108, clientY: 30 });
		expect(viewport.scrollTop).toBe(37);
	});

	it("snaps the outline back past the package's distance from the bar, and scrolls nothing released there", () => {
		const { container, viewport } = renderTall();
		placeBar(container);
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientX: 108,
			clientY: 30,
		});
		const outline = part(container, "scroll-drag-outline");
		// 20 px right of the bar's last column (116; its box's right edge is
		// 117) still follows, as QuickDraw's PtInRect counts a rect's right
		// and bottom edges out.
		fireEvent.mouseMove(document, { clientX: 136, clientY: 96.5 });
		expect(outlineStyle(outline).offset).toBe("84px");
		// One more pixel out: back over the box.
		fireEvent.mouseMove(document, { clientX: 137, clientY: 96.5 });
		expect(outlineStyle(outline).offset).toBe("17px");
		fireEvent.mouseUp(document, { clientX: 137, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(0);
		expect(part(container, "scroll-drag-outline")).toBeUndefined();
	});

	it("snaps back on every side of the bar", () => {
		const { container } = renderTall();
		placeBar(container);
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientX: 108,
			clientY: 30,
		});
		const outline = part(container, "scroll-drag-outline");
		for (const [clientX, clientY, offset] of [
			[80, 96.5, "84px"],
			[79, 96.5, "17px"],
			[108, -20, "17px"],
			[108, -21, "17px"],
			// 20 px below the bar's last row (199) follows, as 20 px left
			// of its first column does.
			[108, 219, "150px"],
			[108, 220, "17px"],
			[136, 96.5, "84px"],
			[137, 96.5, "17px"],
		] as const) {
			fireEvent.mouseMove(document, { clientX, clientY });
			expect(outlineStyle(outline).offset, `${clientX},${clientY}`).toBe(
				offset,
			);
		}
		fireEvent.mouseUp(document, { clientX: 108, clientY: 220 });
	});

	it("scrolls to where the button comes up, not to the last move", () => {
		const { container, viewport } = renderTall();
		placeBar(container);
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientX: 108,
			clientY: 30,
		});
		fireEvent.mouseMove(document, { clientX: 108, clientY: 60 });
		// Released lower down, with no move there first.
		fireEvent.mouseUp(document, { clientX: 108, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(400);
		// And released far from the bar: nothing.
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientX: 108,
			clientY: 96.5,
		});
		fireEvent.mouseMove(document, { clientX: 108, clientY: 30 });
		fireEvent.mouseUp(document, { clientX: 300, clientY: 30 });
		expect(viewport.scrollTop).toBe(400);
	});

	it("follows the pointer again once it comes back near the bar", () => {
		const { container, viewport } = renderTall();
		placeBar(container);
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientX: 108,
			clientY: 30,
		});
		fireEvent.mouseMove(document, { clientX: 300, clientY: 96.5 });
		fireEvent.mouseMove(document, { clientX: 110, clientY: 96.5 });
		expect(outlineStyle(part(container, "scroll-drag-outline")).offset).toBe(
			"84px",
		);
		fireEvent.mouseUp(document, { clientX: 110, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(400);
	});

	it("cancels the drag when the pointer stream is lost, scrolling nothing", () => {
		const { container, viewport } = renderTall();
		placeBar(container);
		const thumb = part(container, "scroll-thumb");
		fireEvent.mouseDown(thumb, { button: 0, clientX: 108, clientY: 30 });
		fireEvent.mouseMove(document, { clientX: 108, clientY: 96.5 });
		act(() => {
			window.dispatchEvent(new Event("blur"));
		});
		expect(viewport.scrollTop).toBe(0);
		expect(thumb.classList.contains(CLASSICY_STATE.dragging)).toBe(false);
		expect(part(container, "scroll-drag-outline")).toBeUndefined();
		fireEvent.mouseUp(document, { clientX: 108, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(0);
	});

	it("snaps back past the bar's own thickness when the package sets no distance", () => {
		sheet.textContent = "";
		const { container, viewport } = renderTall();
		placeBar(container);
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientX: 108,
			clientY: 30,
		});
		const outline = part(container, "scroll-drag-outline");
		// The bar is 17 wide ("the width of the scroll box", HIG p.165):
		// 17 px right of its last column (116) still follows, 18 does not.
		fireEvent.mouseMove(document, { clientX: 133, clientY: 96.5 });
		expect(outlineStyle(outline).offset).toBe("84px");
		fireEvent.mouseMove(document, { clientX: 134, clientY: 96.5 });
		expect(outlineStyle(outline).offset).toBe("17px");
		fireEvent.mouseUp(document, { clientX: 134, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(0);
	});

	it("cancels on Escape, scrolling nothing", () => {
		const { container, viewport } = renderTall();
		placeBar(container);
		const thumb = part(container, "scroll-thumb");
		fireEvent.mouseDown(thumb, { button: 0, clientX: 108, clientY: 30 });
		fireEvent.mouseMove(document, { clientX: 108, clientY: 96.5 });
		const pressed = fireEvent.keyDown(viewport, { key: "Escape" });
		expect(pressed).toBe(false);
		expect(part(container, "scroll-drag-outline")).toBeUndefined();
		expect(thumb.classList.contains(CLASSICY_STATE.dragging)).toBe(false);
		fireEvent.mouseUp(document, { clientX: 108, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(0);
	});

	it("holds the content still under the outline: the keys and the wheel wait", () => {
		const { container, viewport } = renderTall({ tabIndex: 0 });
		placeBar(container);
		const root = container.querySelector(".classicyScrollArea") as HTMLElement;
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientX: 108,
			clientY: 30,
		});
		// A paging key the focused root would act on, and the wheel.
		expect(fireEvent.keyDown(root, { key: "PageDown" })).toBe(false);
		expect(viewport.scrollTop).toBe(0);
		expect(fireEvent.wheel(viewport, { deltaY: 100 })).toBe(false);
		// The drag goes on, and lands where the outline was let go.
		fireEvent.mouseMove(document, { clientX: 108, clientY: 96.5 });
		fireEvent.mouseUp(document, { clientX: 108, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(400);
		// Afterwards the keys and the wheel are the area's again.
		fireEvent.keyDown(root, { key: "PageDown" });
		expect(viewport.scrollTop).toBe(584);
		expect(fireEvent.wheel(viewport, { deltaY: 100 })).toBe(true);
	});

	it("leaves the arrows and the track as they are", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall({ lineStep: 10 });
		fireEvent.mouseDown(part(container, "scroll-arrow-end"), { button: 0 });
		expect(viewport.scrollTop).toBe(10);
		fireEvent.mouseUp(document);
		fireEvent.mouseDown(part(container, "scroll-track"), {
			button: 0,
			clientY: 150,
		});
		expect(viewport.scrollTop).toBe(200);
		fireEvent.mouseUp(document);
	});
});

describe("ClassicyScrollArea live thumb drag (no declaration)", () => {
	it("draws no drag outline", () => {
		const { container, viewport } = renderTall();
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientY: 30,
		});
		fireEvent.mouseMove(document, { clientY: 96.5 });
		expect(viewport.scrollTop).toBe(400);
		expect(part(container, "scroll-drag-outline")).toBeUndefined();
		fireEvent.mouseUp(document);
	});

	it("follows the pointer however far it strays from the bar (Mac OS 8)", () => {
		const { container, viewport } = renderTall();
		placeBar(container);
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientX: 108,
			clientY: 30,
		});
		for (const [clientX, clientY] of [
			[2000, 96.5],
			[-2000, 96.5],
			[108, 96.5],
		] as const) {
			fireEvent.mouseMove(document, { clientX, clientY });
			expect(viewport.scrollTop, `${clientX}`).toBe(400);
		}
		// Far below the bar: the thumb's end of travel.
		fireEvent.mouseMove(document, { clientX: 108, clientY: 2000 });
		expect(viewport.scrollTop).toBe(800);
		fireEvent.mouseUp(document, { clientX: 108, clientY: 2000 });
		expect(viewport.scrollTop).toBe(800);
	});
});

// A package that declares `layout.scrollBar.liveSnapBack` (Windows, WIG
// Ch.6 "Scroll Box", p.89): a live drag snaps back past the distance.
const LIVE_SNAP_PACKAGE = "test-live-snap-back";
const registerLiveSnapPackage = (
	scrollBar: (typeof CLASSICY_DEFAULT_APPEARANCE_LAYOUT)["scrollBar"],
) =>
	registerClassicyAppearancePackage({
		id: LIVE_SNAP_PACKAGE,
		name: "Live Snap Back",
		css: "",
		defaults: {
			...getTheme("default"),
			id: "test-live-snap-back-default",
			package: LIVE_SNAP_PACKAGE,
		},
		layout: { ...CLASSICY_DEFAULT_APPEARANCE_LAYOUT, scrollBar },
	});

describe("ClassicyScrollArea live thumb drag that snaps back", () => {
	beforeEach(() => {
		resetClassicyAppearancePackagesForTests();
	});
	afterEach(() => {
		resetClassicyAppearancePackagesForTests();
	});

	const pressThumb = (container: HTMLElement) =>
		fireEvent.mouseDown(part(container, "scroll-thumb"), {
			button: 0,
			clientX: 108,
			clientY: 30,
		});

	it("scrolls back to where the drag started past Windows' rectangle, and follows again on return", () => {
		// Windows 98's declaration: 8 bars across, 2 along.
		registerLiveSnapPackage({
			liveSnapBack: true,
			snapBackScale: { across: 8, along: 2 },
		});
		const { container, viewport } = renderTall();
		placeBar(container);
		act(() => {
			viewport.scrollTop = 37;
			fireEvent.scroll(viewport);
		});
		pressThumb(container);
		// No outline: the drag is live.
		fireEvent.mouseMove(document, { clientX: 108, clientY: 96.5 });
		expect(part(container, "scroll-drag-outline")).toBeUndefined();
		const followed = viewport.scrollTop;
		expect(followed).toBeGreaterThan(37);
		// The bar is 17 x 200 at (100, 0): grown by 136 across and 34
		// along, its right and bottom edges counted out (Wine's
		// point_in_scroll_rect, PtInRect).
		for (const [clientX, clientY, top] of [
			[252, 96.5, followed],
			[253, 96.5, 37],
			[-36, 96.5, followed],
			[-37, 96.5, 37],
			[108, -34, 0],
			[108, -35, 37],
			[108, 233, 800],
			[108, 234, 37],
			[110, 96.5, followed],
		] as const) {
			fireEvent.mouseMove(document, { clientX, clientY });
			expect(viewport.scrollTop, `${clientX},${clientY}`).toBe(top);
		}
		// Snapped back, the thumb is drawn where the content is again.
		const thumbAtStart = thumbStyle(part(container, "scroll-thumb")).offset;
		fireEvent.mouseMove(document, { clientX: 400, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(37);
		expect(thumbStyle(part(container, "scroll-thumb")).offset).not.toBe(
			thumbAtStart,
		);
		// Released out there: the content stays where the drag found it.
		fireEvent.mouseUp(document, { clientX: 400, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(37);
		fireEvent.mouseMove(document, { clientX: 108, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(37);
	});

	it("snaps back past the bar's own thickness each way without a scale", () => {
		registerLiveSnapPackage({ liveSnapBack: true });
		const { container, viewport } = renderTall();
		placeBar(container);
		pressThumb(container);
		fireEvent.mouseMove(document, { clientX: 133, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(400);
		fireEvent.mouseMove(document, { clientX: 134, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(0);
		fireEvent.mouseMove(document, { clientX: 108, clientY: 216 });
		expect(viewport.scrollTop).toBe(800);
		fireEvent.mouseMove(document, { clientX: 108, clientY: 217 });
		expect(viewport.scrollTop).toBe(0);
		fireEvent.mouseUp(document, { clientX: 108, clientY: 217 });
	});

	it("takes the theme's own distance on every side over the scale", () => {
		registerLiveSnapPackage({
			liveSnapBack: true,
			snapBackScale: { across: 8, along: 2 },
		});
		const sheet = document.createElement("style");
		sheet.textContent = ".classicyScrollBar { --scroll-bar-snap-back: 20px; }";
		document.head.append(sheet);
		try {
			const { container, viewport } = renderTall();
			placeBar(container);
			pressThumb(container);
			fireEvent.mouseMove(document, { clientX: 136, clientY: 96.5 });
			expect(viewport.scrollTop).toBe(400);
			fireEvent.mouseMove(document, { clientX: 137, clientY: 96.5 });
			expect(viewport.scrollTop).toBe(0);
			fireEvent.mouseUp(document, { clientX: 137, clientY: 96.5 });
		} finally {
			sheet.remove();
		}
	});

	it("follows anywhere when the package declares a scale but no live snap-back", () => {
		registerLiveSnapPackage({ snapBackScale: { across: 1, along: 1 } });
		const { container, viewport } = renderTall();
		placeBar(container);
		pressThumb(container);
		fireEvent.mouseMove(document, { clientX: 2000, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(400);
		fireEvent.mouseUp(document, { clientX: 2000, clientY: 96.5 });
		expect(viewport.scrollTop).toBe(400);
	});

	it("scales an on-release drag's distance too, where the theme sets none", () => {
		registerLiveSnapPackage({
			thumbDrag: "onRelease",
			snapBackScale: { across: 2, along: 1 },
		});
		const { container } = renderTall();
		placeBar(container);
		pressThumb(container);
		const outline = part(container, "scroll-drag-outline");
		// 34 px right of the bar's last column follows, 35 does not.
		fireEvent.mouseMove(document, { clientX: 150, clientY: 96.5 });
		expect(outlineStyle(outline).offset).toBe("84px");
		fireEvent.mouseMove(document, { clientX: 151, clientY: 96.5 });
		expect(outlineStyle(outline).offset).toBe("17px");
		fireEvent.mouseUp(document, { clientX: 151, clientY: 96.5 });
	});
});

describe("ClassicyScrollArea bar accessories", () => {
	const kids = (bar: Element) =>
		Array.from(bar.children).map(
			(el) => el.getAttribute("data-classicy-part") ?? el.className,
		);

	it("draws a control before the start arrow and after the end arrow of its bar", () => {
		const { container } = renderTall({
			barAccessories: {
				vertical: {
					start: <span id="split-box" />,
					end: <span id="end-box" />,
				},
			},
		});
		const bar = part(container, "scrollbar");
		expect(kids(bar).slice(0, 4)).toEqual([
			"scroll-accessory-start",
			"scroll-accessory-end",
			"scroll-arrow-start",
			"scroll-track",
		]);
		const start = part(container, "scroll-accessory-start");
		expect(start).toHaveClass(
			"classicyScrollBarAccessory",
			"classicyScrollBarAccessoryStart",
		);
		expect(start.querySelector("#split-box")).not.toBeNull();
		const end = part(container, "scroll-accessory-end");
		expect(end).toHaveClass(
			"classicyScrollBarAccessory",
			"classicyScrollBarAccessoryEnd",
		);
		expect(end.querySelector("#end-box")).not.toBeNull();
		// Inside the bar, which assistive technology skips.
		expect(bar.getAttribute("aria-hidden")).toBe("true");
	});

	it("draws nothing for an end given no control, or a bar not drawn", () => {
		const { container } = renderTall({
			barAccessories: {
				vertical: { start: null, end: false },
				horizontal: { start: <span id="never" /> },
			},
		});
		expect(part(container, "scrollbar")).toBeDefined();
		expect(part(container, "scroll-accessory-start")).toBeUndefined();
		expect(part(container, "scroll-accessory-end")).toBeUndefined();
		// The content fits sideways: no horizontal bar, no accessory.
		expect(container.querySelector("#never")).toBeNull();
	});

	it("draws no accessory part without the prop", () => {
		const { container } = renderTall();
		expect(container.querySelector(".classicyScrollBarAccessory")).toBeNull();
	});

	it("puts the accessory parts ahead of the start arrow and past the end one", () => {
		const base = readFileSync(
			path.join(__dirname, "ClassicyScrollArea.scss"),
			"utf8",
		);
		const order = (name: string) =>
			Number(
				new RegExp(
					`\\[data-classicy-part="${name}"\\] \\{\\s*order: (\\d+);`,
				).exec(base)?.[1],
			);
		expect(order("scroll-accessory-start")).toBeLessThan(
			order("scroll-arrow-start"),
		);
		expect(order("scroll-accessory-end")).toBeGreaterThan(
			order("scroll-arrow-end"),
		);
		expect(base).toMatch(
			/\.classicyScrollBarAccessory \{\s*display: flex;\s*flex: none;\s*flex-direction: inherit;/,
		);
	});
});

describe("ClassicyScrollArea's viewport registration", () => {
	it("registers its viewport, scrolling by a line step and redrawing the bars", () => {
		const { container, viewport, unmount } = renderTall({ lineStep: 24 });
		const inner = viewport.querySelector("p") as HTMLElement;
		const found = classicyScrollViewportOf(inner);
		expect(found?.element).toBe(viewport);
		expect(found?.entry.lineStep()).toBe(24);
		act(() => {
			found?.entry.scrollBy(0, 400);
		});
		expect(viewport.scrollTop).toBe(400);
		expect(thumbStyle(part(container, "scroll-thumb")).offset).toBe("83px");
		unmount();
		expect(classicyScrollViewportOf(viewport)).toBeNull();
	});

	it("registers no viewport that clips instead of scrolling", () => {
		const { viewport } = renderTall({ scrollable: false });
		expect(classicyScrollViewportOf(viewport)).toBeNull();
	});
});

// A window's view state (the WIG audit's 2.1; WIG Ch.2 "Persistence",
// p.12): the offsets put back when the area mounts, and reported once a
// scroll settles. Without either prop the area starts at the top left and
// reports nothing, as before.
describe("ClassicyScrollArea view state", () => {
	it("starts at the top left without initialScroll", () => {
		const { viewport } = renderTall();
		expect(viewport.scrollTop).toBe(0);
		expect(viewport.scrollLeft).toBe(0);
	});

	it("starts at initialScroll, and draws the thumb there", () => {
		const { viewport, container } = renderTall({ initialScroll: [0, 400] });
		expect(viewport.scrollTop).toBe(400);
		const thumb = part(container, "scroll-thumb");
		expect(px(thumb, "--classicy-scroll-thumb-offset")).toBeGreaterThan(BAR);
	});

	it("ignores an initialScroll that is not finite or is negative", () => {
		for (const initialScroll of [
			[Number.NaN, 300],
			[0, Number.POSITIVE_INFINITY],
			[-5, 300],
		] as [number, number][]) {
			const { viewport, unmount } = renderTall({ initialScroll });
			expect(viewport.scrollTop).toBe(0);
			unmount();
		}
	});

	it("keeps trying while the content is too short to reach it, then stops once reached", () => {
		viewportBox = {
			scrollWidth: 300,
			scrollHeight: 200,
			clientWidth: 300,
			clientHeight: 200,
		};
		const { container, rerender } = render(
			<ClassicyScrollArea initialScroll={[0, 500]}>
				<p>Short</p>
			</ClassicyScrollArea>,
		);
		const viewport = viewportOf(container);
		expect(viewport.scrollTop).toBe(0);
		// The list fills in: the next measurement reaches the offset.
		viewportBox = { ...viewportBox, scrollHeight: 1000 };
		rerender(
			<ClassicyScrollArea initialScroll={[0, 500]}>
				<p>Long</p>
			</ClassicyScrollArea>,
		);
		expect(viewport.scrollTop).toBe(500);
		// Reached: a later scroll by the user stays where it is.
		viewport.scrollTop = 100;
		fireEvent.scroll(viewport);
		expect(viewport.scrollTop).toBe(100);
	});

	it("gives a pending restore up when the user presses in the area", () => {
		viewportBox = {
			scrollWidth: 300,
			scrollHeight: 200,
			clientWidth: 300,
			clientHeight: 200,
		};
		const { container, rerender } = render(
			<ClassicyScrollArea initialScroll={[0, 500]}>
				<p>Short</p>
			</ClassicyScrollArea>,
		);
		const viewport = viewportOf(container);
		fireEvent.pointerDown(viewport);
		viewportBox = { ...viewportBox, scrollHeight: 1000 };
		rerender(
			<ClassicyScrollArea initialScroll={[0, 500]}>
				<p>Long</p>
			</ClassicyScrollArea>,
		);
		expect(viewport.scrollTop).toBe(0);
	});

	it("gives a pending restore up after two seconds", () => {
		vi.useFakeTimers();
		viewportBox = {
			scrollWidth: 300,
			scrollHeight: 200,
			clientWidth: 300,
			clientHeight: 200,
		};
		const { container, rerender } = render(
			<ClassicyScrollArea initialScroll={[0, 500]}>
				<p>Short</p>
			</ClassicyScrollArea>,
		);
		const viewport = viewportOf(container);
		act(() => {
			vi.advanceTimersByTime(2500);
		});
		viewportBox = { ...viewportBox, scrollHeight: 1000 };
		rerender(
			<ClassicyScrollArea initialScroll={[0, 500]}>
				<p>Long</p>
			</ClassicyScrollArea>,
		);
		expect(viewport.scrollTop).toBe(0);
	});

	it("reports the offsets once scrolling settles, only when they change", () => {
		vi.useFakeTimers();
		const onScrollSettled = vi.fn();
		const { viewport } = renderTall({ onScrollSettled });
		viewport.scrollTop = 100;
		fireEvent.scroll(viewport);
		act(() => {
			vi.advanceTimersByTime(100);
		});
		viewport.scrollTop = 250;
		fireEvent.scroll(viewport);
		act(() => {
			vi.advanceTimersByTime(150);
		});
		expect(onScrollSettled).not.toHaveBeenCalled();
		act(() => {
			vi.advanceTimersByTime(100);
		});
		expect(onScrollSettled).toHaveBeenCalledTimes(1);
		expect(onScrollSettled).toHaveBeenLastCalledWith([0, 250]);
		// The same offsets again report nothing.
		fireEvent.scroll(viewport);
		act(() => {
			vi.advanceTimersByTime(300);
		});
		expect(onScrollSettled).toHaveBeenCalledTimes(1);
	});

	it("never reports the offsets it put back, and reports a change from them", () => {
		vi.useFakeTimers();
		const onScrollSettled = vi.fn();
		const { viewport } = renderTall({
			initialScroll: [0, 400],
			onScrollSettled,
		});
		fireEvent.scroll(viewport);
		act(() => {
			vi.advanceTimersByTime(300);
		});
		expect(onScrollSettled).not.toHaveBeenCalled();
		viewport.scrollTop = 0;
		fireEvent.scroll(viewport);
		act(() => {
			vi.advanceTimersByTime(300);
		});
		expect(onScrollSettled).toHaveBeenCalledWith([0, 0]);
	});

	it("makes a report still due when it unmounts", () => {
		vi.useFakeTimers();
		const onScrollSettled = vi.fn();
		const { viewport, unmount } = renderTall({ onScrollSettled });
		viewport.scrollTop = 300;
		fireEvent.scroll(viewport);
		unmount();
		expect(onScrollSettled).toHaveBeenCalledWith([0, 300]);
	});

	it("puts a textarea viewport (renderViewport) back too", () => {
		viewportBox = {
			scrollWidth: 300,
			scrollHeight: 1000,
			clientWidth: 300,
			clientHeight: 200,
		};
		const { container } = render(
			<ClassicyScrollArea
				initialScroll={[0, 600]}
				renderViewport={(v) => (
					<textarea ref={v.ref} className={v.className} onScroll={v.onScroll} />
				)}
			/>,
		);
		expect(viewportOf(container).scrollTop).toBe(600);
	});
});

describe("ClassicyScrollArea vocabulary and stylesheet", () => {
	it("declares its parts and the fits and disabled states", () => {
		expect(CLASSICY_STATE.fits).toBe("fits");
		expect(CLASSICY_STATE.disabled).toBe("disabled");
		expect(CLASSICY_PART_ATTRIBUTE.part).toBe("data-classicy-part");
		const vocabulary = JSON.parse(
			readFileSync(
				path.join(
					__dirname,
					"../../../Appearance/vocabulary/ClassicyVocabulary.json",
				),
				"utf8",
			),
		);
		const parts: string[] = vocabulary.attributes["data-classicy-part"];
		for (const name of [
			"scrollbar",
			"scroll-arrow-start",
			"scroll-track",
			"scroll-arrow-end",
			"scroll-arrow-start-twin",
			"scroll-arrow-end-twin",
			"scroll-thumb",
			"scroll-corner",
			"scroll-drag-outline",
			"scroll-accessory-start",
			"scroll-accessory-end",
		]) {
			expect(parts).toContain(name);
		}
	});

	it("lays the drag outline over the track like the thumb, never taking the pointer", () => {
		const base = readFileSync(
			path.join(__dirname, "ClassicyScrollArea.scss"),
			"utf8",
		);
		const rule = (selector: string) => {
			const start = base.indexOf(`${selector} {`);
			expect(start, selector).toBeGreaterThanOrEqual(0);
			return base.slice(start, base.indexOf("}", start));
		};
		expect(rule(".classicyScrollBarDragOutline")).toMatch(
			/position: absolute;[\s\S]*pointer-events: none;/,
		);
		expect(
			rule(".classicyScrollBarVertical .classicyScrollBarDragOutline"),
		).toMatch(
			/top: var\(--classicy-scroll-outline-offset\);[\s\S]*height: var\(--classicy-scroll-outline-length\);/,
		);
		expect(
			rule(".classicyScrollBarHorizontal .classicyScrollBarDragOutline"),
		).toMatch(
			/left: var\(--classicy-scroll-outline-offset\);[\s\S]*width: var\(--classicy-scroll-outline-length\);/,
		);
	});

	it("hides the browser's own bar on the viewport, in every engine", () => {
		const base = readFileSync(
			path.join(__dirname, "ClassicyScrollArea.scss"),
			"utf8",
		);
		const viewport = base.slice(
			base.indexOf(".classicyScrollAreaViewport {"),
			base.indexOf(".classicyScrollAreaViewportClipped"),
		);
		expect(viewport).toMatch(/scrollbar-width:\s*none/);
		expect(viewport).toMatch(/&::-webkit-scrollbar\s*{\s*display:\s*none/);
	});
});
