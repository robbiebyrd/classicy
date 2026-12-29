// A pair of scroll arrows at each end of a bar (the arrow layout "double"):
// each arrow's twin is drawn at the other end, and scrolls, presses and dims
// with it. jsdom lays nothing out, so the extents the component reads are
// stubbed as in ClassicyScrollArea.test.tsx.
import path from "node:path";
import { compile } from "sass";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@/__tests__/test-utils";
import type { ClassicyScrollArrows } from "@/Appearance/ClassicyAppearanceDefaults";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { CLASSICY_STATE } from "@/Appearance/vocabulary/ClassicyVocabulary";
// Registers Platinum's sound pack, which the default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { getTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { CLASSICY_PRESS_REPEAT_INTERVAL_MS } from "@/SystemFolder/SystemResources/LittleArrows/useClassicyPressRepeat.internal";
import { ClassicyScrollArea } from "./ClassicyScrollArea";

type Box = {
	scrollWidth: number;
	scrollHeight: number;
	clientWidth: number;
	clientHeight: number;
};

// The viewport's extents, and the bar geometry: a 200 px vertical bar with
// 17 px arrows. A pair at each end leaves a 132 px track 34 px down, one at
// each end a 166 px track 17 px down.
let viewportBox: Box;
const BAR = 17;
const LENGTH = 200;
const scroll = new WeakMap<Element, { top: number; left: number }>();

const px = (el: HTMLElement, name: string) =>
	Number.parseFloat(el.style.getPropertyValue(name)) || 0;

const has = (el: Element, cls: string) => el.classList.contains(cls);

const arrowsLength = (track: Element) =>
	(track.parentElement?.querySelectorAll(".classicyScrollBarArrow").length ??
		0) * BAR;

// Half the arrows lie before the track, or none, where a package's sheet puts
// both at the bar's end (the arrow layout "together").
let arrowsAtEnd = false;
const trackStart = (track: Element) =>
	arrowsAtEnd ? 0 : arrowsLength(track) / 2;

const geometry: Record<string, (el: HTMLElement) => number> = {
	scrollWidth: (el) =>
		has(el, "classicyScrollAreaViewport") ? viewportBox.scrollWidth : 0,
	scrollHeight: (el) =>
		has(el, "classicyScrollAreaViewport") ? viewportBox.scrollHeight : 0,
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
					? LENGTH - arrowsLength(el)
					: has(el, "classicyScrollBarThumb")
						? px(el, "--classicy-scroll-thumb-length")
						: 0,
	offsetHeight: (el) =>
		has(el, "classicyScrollBarVertical")
			? LENGTH
			: has(el, "classicyScrollBarHorizontal")
				? BAR
				: has(el, "classicyScrollBarTrack")
					? LENGTH - arrowsLength(el)
					: has(el, "classicyScrollBarThumb")
						? px(el, "--classicy-scroll-thumb-length")
						: 0,
	offsetTop: (el) =>
		has(el, "classicyScrollBarTrack")
			? trackStart(el)
			: has(el, "classicyScrollBarThumb")
				? px(el, "--classicy-scroll-thumb-offset")
				: 0,
	offsetLeft: (el) =>
		has(el, "classicyScrollBarTrack")
			? trackStart(el)
			: has(el, "classicyScrollBarThumb")
				? px(el, "--classicy-scroll-thumb-offset")
				: 0,
};

const originals = new Map<string, PropertyDescriptor | undefined>();
beforeEach(() => {
	arrowsAtEnd = false;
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

const PACKAGE = "test-double-arrows";
const registerArrows = (arrows?: ClassicyScrollArrows[]) => {
	resetClassicyAppearancePackagesForTests();
	registerClassicyAppearancePackage({
		id: PACKAGE,
		name: "Double Arrows",
		css: "",
		defaults: {
			...getTheme("default"),
			id: `${PACKAGE}-default`,
			package: PACKAGE,
		},
		layout: {
			...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
			...(arrows && { scrollBar: { arrows } }),
		},
	});
};

// Both fields, as the action writes them.
const store = (scrollArrows: ClassicyScrollArrows) =>
	useAppManager.setState((s) => ({
		System: {
			...s.System,
			Manager: {
				...s.System.Manager,
				Appearance: {
					...s.System.Manager.Appearance,
					scrollArrows,
					smartScrolling: scrollArrows !== "single",
				},
			},
		},
	}));

const scrollTo = (viewport: HTMLElement, top: number) =>
	act(() => {
		viewport.scrollTop = top;
		fireEvent.scroll(viewport);
	});

const ARROWS = [
	"scroll-arrow-start",
	"scroll-arrow-end-twin",
	"scroll-arrow-start-twin",
	"scroll-arrow-end",
];

// The arrows that have a state, in the document's order.
const arrowsWith = (container: HTMLElement, state: string) =>
	ARROWS.filter((name) => part(container, name).classList.contains(state));

describe("ClassicyScrollArea with a pair of arrows at each end", () => {
	beforeEach(() => {
		registerArrows(["single", "double"]);
		store("double");
	});
	afterEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
		resetClassicyAppearancePackagesForTests();
	});

	it("draws four arrows on a bar", () => {
		const { container } = renderTall();
		const bar = part(container, "scrollbar");
		expect(
			[...bar.children].map((el) => el.getAttribute("data-classicy-part")),
		).toEqual([
			"scroll-arrow-start",
			"scroll-arrow-end-twin",
			"scroll-track",
			"scroll-arrow-start-twin",
			"scroll-arrow-end",
			"scroll-thumb",
		]);
		// At the top of the travel the start arrow is disabled, and its twin.
		expect([...part(container, "scroll-arrow-start-twin").classList]).toEqual([
			"classicyScrollBarArrow",
			"classicyScrollBarArrowStartTwin",
			CLASSICY_STATE.disabled,
		]);
		expect([...part(container, "scroll-arrow-end-twin").classList]).toEqual([
			"classicyScrollBarArrow",
			"classicyScrollBarArrowEndTwin",
		]);
	});

	it("draws two under the other layouts", () => {
		const twins = '[data-classicy-part$="-twin"]';
		store("single");
		const single = renderTall();
		expect(part(single.container, "scroll-arrow-start")).toBeDefined();
		expect(single.container.querySelectorAll(twins)).toHaveLength(0);
		single.unmount();

		// Stored, but the package's layout has no `scrollBar.arrows`.
		registerArrows();
		store("double");
		const without = renderTall();
		expect(part(without.container, "scroll-arrow-start")).toBeDefined();
		expect(without.container.querySelectorAll(twins)).toHaveLength(0);
	});

	// The twins shorten the track, and nothing but the bar is drawn again.
	it("fits the thumb to the track when the choice changes", () => {
		store("single");
		const { container } = renderTall();
		const thumb = () => {
			const { style } = part(container, "scroll-thumb");
			return [
				style.getPropertyValue("--classicy-scroll-thumb-offset"),
				style.getPropertyValue("--classicy-scroll-thumb-length"),
			];
		};
		// 200 of 1000 in a 166 px track, at its start.
		expect(thumb()).toEqual(["17px", "33px"]);
		act(() => store("double"));
		// In a 132 px track.
		expect(thumb()).toEqual(["34px", "26px"]);
		act(() => store("single"));
		expect(thumb()).toEqual(["17px", "33px"]);
	});

	// The same two arrows, moved by the package's sheet alone.
	it("moves the thumb with the track between one arrow at each end and both at one", () => {
		registerArrows(["together", "single"]);
		store("single");
		const { container } = renderTall();
		const offset = () =>
			part(container, "scroll-thumb").style.getPropertyValue(
				"--classicy-scroll-thumb-offset",
			);
		expect(offset()).toBe("17px");
		arrowsAtEnd = true;
		act(() => store("together"));
		expect(offset()).toBe("0px");
		arrowsAtEnd = false;
		act(() => store("single"));
		expect(offset()).toBe("17px");
	});

	it("scrolls back with the start arrow's twin", () => {
		const { container, viewport } = renderTall();
		scrollTo(viewport, 400);
		fireEvent.mouseDown(part(container, "scroll-arrow-start-twin"), {
			button: 0,
		});
		expect(viewport.scrollTop).toBe(384);
		fireEvent.mouseUp(document.body);

		scrollTo(viewport, 400);
		fireEvent.mouseDown(part(container, "scroll-arrow-end-twin"), {
			button: 0,
		});
		expect(viewport.scrollTop).toBe(416);
		fireEvent.mouseUp(document.body);
	});

	it("presses a twin with its arrow", () => {
		const { container, viewport } = renderTall();
		scrollTo(viewport, 400);
		const pressed = () => arrowsWith(container, CLASSICY_STATE.pressed);
		fireEvent.mouseDown(part(container, "scroll-arrow-start"), { button: 0 });
		expect(pressed()).toEqual([
			"scroll-arrow-start",
			"scroll-arrow-start-twin",
		]);
		fireEvent.mouseUp(document.body);
		expect(pressed()).toEqual([]);

		// And an arrow with its twin.
		fireEvent.mouseDown(part(container, "scroll-arrow-end-twin"), {
			button: 0,
		});
		expect(pressed()).toEqual(["scroll-arrow-end-twin", "scroll-arrow-end"]);
		fireEvent.mouseUp(document.body);
	});

	it("dims a twin with its arrow", () => {
		const { container, viewport } = renderTall();
		const disabled = () => arrowsWith(container, CLASSICY_STATE.disabled);
		expect(disabled()).toEqual([
			"scroll-arrow-start",
			"scroll-arrow-start-twin",
		]);
		scrollTo(viewport, 400);
		expect(disabled()).toEqual([]);
		scrollTo(viewport, 800);
		expect(disabled()).toEqual(["scroll-arrow-end-twin", "scroll-arrow-end"]);
	});

	it("repeats while a twin is held", () => {
		vi.useFakeTimers();
		const { container, viewport } = renderTall();
		fireEvent.mouseDown(part(container, "scroll-arrow-end-twin"), {
			button: 0,
		});
		expect(viewport.scrollTop).toBe(16);
		act(() => {
			vi.advanceTimersByTime(CLASSICY_PRESS_REPEAT_INTERVAL_MS);
		});
		expect(viewport.scrollTop).toBe(32);
		// Released anywhere: the repeat stops.
		fireEvent.mouseUp(document.body);
		act(() => {
			vi.advanceTimersByTime(1000);
		});
		expect(viewport.scrollTop).toBe(32);
	});

	it("orders the twins between the arrows and the track", () => {
		const { css } = compile(path.join(__dirname, "ClassicyScrollArea.scss"));
		const order = (name: string) =>
			new RegExp(
				`(?:^|\\n)\\[data-classicy-part="?${name}"?\\] \\{\\s*order: (\\d+);`,
			).exec(css)?.[1];
		expect(order("scroll-arrow-end-twin")).toBe("12");
		expect(order("scroll-arrow-start-twin")).toBe("28");
	});
});
