// About This Computer scrolls only while the desktop is too small for it
// (`scrollable="whenCapped"`): at its size it is drawn as a window that does
// not scroll, its contents clipped to it, so its bitmaps are drawn as they
// always were; on a desktop narrower than it, its window scrolls its
// unchanged layout.
//
// jsdom runs no layout: the desktop is the window's containing block, at a
// size the test sets, and every box inside the window reports the window's
// size.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@/__tests__/test-utils";
import {
	type ClassicyStoreSystemApp,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { FinderAboutThisComputer } from "@/SystemFolder/Finder/FinderAboutThisComputer";
import { FINDER_ABOUT_THIS_COMPUTER_WINDOW_ID } from "@/SystemFolder/Finder/FinderContext";

vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({ useSoundDispatch: () => () => {} }),
);
vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({ useClassicyAnalytics: () => ({ track: () => {}, page: () => {} }) }),
);

const APP = "Finder.app";
const SIZE: [number, number] = [520, 290];
let DESKTOP_SIZE: [number, number] = [640, 480];

// jsdom has no ResizeObserver: one that records what it watches, so the test
// can say the desktop resized.
const observers = new Set<{
	targets: Set<Element>;
	callback: ResizeObserverCallback;
}>();
class TestResizeObserver {
	private entry: { targets: Set<Element>; callback: ResizeObserverCallback };
	constructor(callback: ResizeObserverCallback) {
		this.entry = { targets: new Set(), callback };
		observers.add(this.entry);
	}
	observe(el: Element) {
		this.entry.targets.add(el);
	}
	unobserve(el: Element) {
		this.entry.targets.delete(el);
	}
	disconnect() {
		this.entry.targets.clear();
		observers.delete(this.entry);
	}
}
const realResizeObserver = globalThis.ResizeObserver;
const resizeDesktop = (width: number, height: number) => {
	DESKTOP_SIZE = [width, height];
	const desktop = document.getElementById("classicyDesktop") as HTMLElement;
	act(() => {
		for (const { targets, callback } of [...observers])
			if (targets.has(desktop))
				callback([], undefined as unknown as ResizeObserver);
	});
};

const rect = (left: number, top: number, width: number, height: number) =>
	({
		left,
		top,
		width,
		height,
		right: left + width,
		bottom: top + height,
		x: left,
		y: top,
		toJSON: () => {},
	}) as DOMRect;

let offsetParent: PropertyDescriptor | undefined;

beforeEach(() => {
	DESKTOP_SIZE = [640, 480];
	observers.clear();
	globalThis.ResizeObserver =
		TestResizeObserver as unknown as typeof ResizeObserver;
	const app: ClassicyStoreSystemApp = {
		id: APP,
		name: "Finder",
		icon: "",
		open: true,
		focused: true,
		windows: {},
	};
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
		useAppManager.setState((state) => ({
			...state,
			System: {
				...state.System,
				Manager: {
					...state.System.Manager,
					Applications: {
						...state.System.Manager.Applications,
						apps: { ...state.System.Manager.Applications.apps, [APP]: app },
					},
				},
			},
		}));
	});
	const desktop = document.createElement("div");
	desktop.id = "classicyDesktop";
	desktop.className = "classicyDesktop";
	desktop.style.setProperty("--menu-bar-height", "20px");
	Object.defineProperty(desktop, "clientWidth", { get: () => DESKTOP_SIZE[0] });
	Object.defineProperty(desktop, "clientHeight", {
		get: () => DESKTOP_SIZE[1],
	});
	document.body.append(desktop);
	vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
		function (this: Element) {
			if (this === desktop) return rect(0, 0, ...DESKTOP_SIZE);
			const win = this.closest<HTMLElement>(".classicyWindow");
			if (!win) return rect(0, 0, 0, 0);
			if (
				this.matches(
					".classicyWindowTitleBar, .classicyWindowResizer, [data-classicy-control]",
				)
			)
				return rect(0, 0, 0, 0);
			return rect(
				Number.parseFloat(win.style.left) || 0,
				Number.parseFloat(win.style.top) || 0,
				...SIZE,
			);
		},
	);
	offsetParent = Object.getOwnPropertyDescriptor(
		HTMLElement.prototype,
		"offsetParent",
	);
	Object.defineProperty(HTMLElement.prototype, "offsetParent", {
		configurable: true,
		get(this: HTMLElement) {
			return this.classList.contains("classicyWindow") ? desktop : null;
		},
	});
});

afterEach(() => {
	if (offsetParent)
		Object.defineProperty(HTMLElement.prototype, "offsetParent", offsetParent);
	document.getElementById("classicyDesktop")?.remove();
	globalThis.ResizeObserver = realResizeObserver;
	vi.restoreAllMocks();
});

const aboutWindow = () =>
	document.getElementById(
		`${APP}_${FINDER_ABOUT_THIS_COMPUTER_WINDOW_ID}`,
	) as HTMLElement;
// The window's own scroll area (its contents'), the first in the window: the
// usage list's is inside it.
const windowContents = () =>
	aboutWindow().querySelector(".classicyWindowContents") as HTMLElement;
const windowViewport = () =>
	windowContents().querySelector(".classicyScrollAreaViewport") as HTMLElement;
const windowInner = () =>
	windowContents().querySelector(".classicyWindowContentsInner") as HTMLElement;

describe("About This Computer's window", () => {
	it("is drawn as a window that does not scroll at its size, its contents clipped to it", () => {
		render(<FinderAboutThisComputer />, {
			container: document.getElementById("classicyDesktop") as HTMLElement,
		});
		expect(aboutWindow()).not.toBeNull();
		expect(aboutWindow().classList).toContain("classicyWindowNoScroll");
		expect(windowContents().classList).toContain("classicyWindowNoScroll");
		expect(windowViewport().classList).toContain(
			"classicyScrollAreaViewportClipped",
		);
		expect(
			aboutWindow().querySelector(
				".classicyWindowContents [data-classicy-part='scrollbar']",
			),
		).toBeNull();
		expect(windowInner().getAttribute("style")).toBeNull();
	});

	it("scrolls its layout, held at its size, on a desktop too small for it", () => {
		render(<FinderAboutThisComputer />, {
			container: document.getElementById("classicyDesktop") as HTMLElement,
		});
		resizeDesktop(400, 480);
		expect(aboutWindow().classList).not.toContain("classicyWindowNoScroll");
		expect(windowViewport().classList).not.toContain(
			"classicyScrollAreaViewportClipped",
		);
		expect(windowInner().style.minWidth).toBe(`${SIZE[0]}px`);
		// Room again: as it was.
		resizeDesktop(640, 480);
		expect(aboutWindow().classList).toContain("classicyWindowNoScroll");
		// React leaves the emptied attribute: no declaration in it.
		expect(windowInner().style.length).toBe(0);
	});
});
