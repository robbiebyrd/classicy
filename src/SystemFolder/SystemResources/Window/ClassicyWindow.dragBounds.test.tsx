// A window drag against the REAL store, by Mac OS 8.1's rule (measured on
// Infinite Mac, `ClassicyWindowDrag.internal.ts`): the window goes wherever
// the pointer takes it, past any edge and under the menu bar, while the
// pointer is inside the drag's bounds (four pixels in from the desktop's
// edges and the menu bar's underside); with the pointer outside them it is
// back where the drag found it, and a release there moves nothing. The
// numbers are 8.1's: a 640 x 480 desktop, a menu bar 20 high, Note Pad's
// 232 x 298 window at (29, 29), pressed at (70, 39).
//
// jsdom runs no layout, so the desktop's and the window's boxes are modeled
// below from the styles the window sets.

import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createEvent, fireEvent, render } from "@/__tests__/test-utils";
import {
	type ClassicyStoreSystemApp,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	ClassicyWindow,
	holdClassicyWindowPosition,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const APP = "Drag.app";

// The moves a test marks as real ones with no button down (a scripted event
// is never trusted, so the predicate is told).
const missedReleases = vi.hoisted(() => new WeakSet<Event>());
vi.mock(
	"@/SystemFolder/SystemResources/Window/ClassicyWindowDrag.internal",
	async (importOriginal) => {
		const actual =
			await importOriginal<
				typeof import("@/SystemFolder/SystemResources/Window/ClassicyWindowDrag.internal")
			>();
		return {
			...actual,
			isClassicyPressReleaseMissed: (event: Event) =>
				missedReleases.has(event) ||
				actual.isClassicyPressReleaseMissed(
					event as unknown as { isTrusted: boolean; buttons: number },
				),
		};
	},
);
vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({ useSoundDispatch: () => () => {} }),
);
vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({ useClassicyAnalytics: () => ({ track: () => {}, page: () => {} }) }),
);
vi.mock(
	"@/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	() => ({}),
);

const SIZE: [number, number] = [232, 298];
const START: [number, number] = [29, 29];
// Where the desktop is in the page: at its corner, or embedded (below).
let desktopAt: [number, number] = [0, 0];
let DESKTOP_SIZE: [number, number] = [640, 480];

// jsdom has no ResizeObserver: one that records what it watches, so a test
// can say the desktop resized.
const resizeObservers = new Set<{
	targets: Set<Element>;
	callback: ResizeObserverCallback;
}>();
class TestResizeObserver {
	private entry: { targets: Set<Element>; callback: ResizeObserverCallback };
	constructor(callback: ResizeObserverCallback) {
		this.entry = { targets: new Set(), callback };
		resizeObservers.add(this.entry);
	}
	observe(el: Element) {
		this.entry.targets.add(el);
	}
	unobserve(el: Element) {
		this.entry.targets.delete(el);
	}
	disconnect() {
		this.entry.targets.clear();
		resizeObservers.delete(this.entry);
	}
}
const realResizeObserver = globalThis.ResizeObserver;
/** The desktop takes a new size, and its observers hear of it. */
const resizeDesktop = (width: number, height: number) => {
	DESKTOP_SIZE = [width, height];
	const desktop = document.getElementById("classicyDesktop") as HTMLElement;
	act(() => {
		for (const { targets, callback } of [...resizeObservers])
			if (targets.has(desktop))
				callback([], undefined as unknown as ResizeObserver);
	});
};

const storedWindow = () =>
	getAppWindow(
		useAppManager.getState().System.Manager.Applications.apps[APP],
		"win",
	);
const windowElement = () =>
	document.getElementById(`${APP}_win`) as HTMLElement;
const drawnAt = (): [number, number] => [
	Number.parseFloat(windowElement().style.left),
	Number.parseFloat(windowElement().style.top),
];

const box = (left: number, top: number, width: number, height: number) =>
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
let offsetWidth: PropertyDescriptor | undefined;
let offsetHeight: PropertyDescriptor | undefined;

// The page is the desktop's size, as a full-page desktop's is.
const VIEWPORT: [number, number] = [window.innerWidth, window.innerHeight];
const setViewport = (width: number, height: number) => {
	Object.defineProperty(window, "innerWidth", {
		configurable: true,
		writable: true,
		value: width,
	});
	Object.defineProperty(window, "innerHeight", {
		configurable: true,
		writable: true,
		value: height,
	});
};

beforeEach(() => {
	desktopAt = [0, 0];
	DESKTOP_SIZE = [640, 480];
	setViewport(...DESKTOP_SIZE);
	resizeObservers.clear();
	globalThis.ResizeObserver =
		TestResizeObserver as unknown as typeof ResizeObserver;
	const app: ClassicyStoreSystemApp = {
		id: APP,
		name: "Drag",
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
	// The layout jsdom does not run: the desktop where it is, each window
	// where its own left/top put it in the desktop, and everything inside a
	// window reporting the window's box.
	vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
		function (this: Element) {
			if (this === desktop) return box(...desktopAt, ...DESKTOP_SIZE);
			const win = this.closest<HTMLElement>(".classicyWindow");
			if (!win) return box(0, 0, 0, 0);
			return box(
				desktopAt[0] + (Number.parseFloat(win.style.left) || 0),
				desktopAt[1] + (Number.parseFloat(win.style.top) || 0),
				...SIZE,
			);
		},
	);
	// The window's containing block is the desktop.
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
	// And its frame is laid out at its size, whatever its record stores.
	offsetWidth = Object.getOwnPropertyDescriptor(
		HTMLElement.prototype,
		"offsetWidth",
	);
	offsetHeight = Object.getOwnPropertyDescriptor(
		HTMLElement.prototype,
		"offsetHeight",
	);
	Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
		configurable: true,
		get(this: HTMLElement) {
			return this.classList.contains("classicyWindow") ? SIZE[0] : 0;
		},
	});
	Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
		configurable: true,
		get(this: HTMLElement) {
			return this.classList.contains("classicyWindow") ? SIZE[1] : 0;
		},
	});
});

afterEach(() => {
	if (offsetParent)
		Object.defineProperty(HTMLElement.prototype, "offsetParent", offsetParent);
	if (offsetWidth)
		Object.defineProperty(HTMLElement.prototype, "offsetWidth", offsetWidth);
	if (offsetHeight)
		Object.defineProperty(HTMLElement.prototype, "offsetHeight", offsetHeight);
	document.getElementById("classicyDesktop")?.remove();
	setViewport(...VIEWPORT);
	globalThis.ResizeObserver = realResizeObserver;
	vi.restoreAllMocks();
});

const renderWindow = () =>
	render(
		createElement(
			ClassicyWindow,
			{
				id: "win",
				appId: APP,
				title: "Note Pad",
				resizable: true,
				initialSize: SIZE,
				initialPosition: START,
			},
			createElement("p", null, "content"),
		),
		{ container: document.getElementById("classicyDesktop") as HTMLElement },
	);

const title = () =>
	windowElement().querySelector(".classicyWindowTitle") as HTMLElement;
const press = (x: number, y: number) =>
	fireEvent.mouseDown(title(), { clientX: x, clientY: y });
const moveTo = (x: number, y: number) =>
	fireEvent.mouseMove(document.body, { clientX: x, clientY: y });
const release = (x: number, y: number) =>
	fireEvent.mouseUp(document.body, { clientX: x, clientY: y });
/** A real move with no button down: the release was missed. */
const moveWithNoButton = (x: number, y: number) => {
	const event = createEvent.mouseMove(document.body, {
		clientX: x,
		clientY: y,
	});
	missedReleases.add(event);
	fireEvent(document.body, event);
};

describe("a window dragged past the desktop's edges (Mac OS 8.1's DragWindow)", () => {
	it("stays where it is let go past the bottom edge, its title bar the only part on the desktop", () => {
		renderWindow();
		expect(drawnAt()).toEqual(START);

		press(70, 39);
		moveTo(70, 250);
		moveTo(70, 470);
		expect(storedWindow()?.position).toEqual([29, 460]);
		expect(drawnAt()).toEqual([29, 460]);
		release(70, 470);

		// 8.1: Note Pad's top at 460 after this release.
		expect(storedWindow()?.position).toEqual([29, 460]);
		expect(storedWindow()?.moving).toBe(false);
		expect(drawnAt()).toEqual([29, 460]);
	});

	it("hangs past the left and right edges and slides under the menu bar", () => {
		renderWindow();

		press(70, 39);
		moveTo(4, 203);
		release(4, 203);
		expect(drawnAt()).toEqual([-37, 193]);

		press(-37 + 41, 203);
		moveTo(300, 203);
		moveTo(635, 203);
		release(635, 203);
		expect(drawnAt()).toEqual([594, 193]);

		// 8.1: pressed 10 down the title bar and let go at y 24, the window's
		// top was at 14, six rows of it under the menu bar.
		press(594 + 41, 203);
		moveTo(300, 24);
		release(300, 24);
		expect(storedWindow()?.position).toEqual([259, 14]);
		expect(drawnAt()).toEqual([259, 14]);
	});

	it("is back where the drag found it while the pointer is outside the bounds, and follows again inside", () => {
		renderWindow();

		press(70, 39);
		moveTo(70, 300);
		expect(drawnAt()).toEqual([29, 290]);
		// Within four pixels of the bottom edge: 8.1's outline is gone.
		moveTo(70, 476);
		expect(storedWindow()?.position).toEqual(START);
		expect(drawnAt()).toEqual(START);
		// Off the desktop altogether, as a Mac's pointer never is.
		moveTo(70, 5000);
		expect(drawnAt()).toEqual(START);
		moveTo(-300, 100);
		expect(drawnAt()).toEqual(START);
		// In the menu bar.
		moveTo(300, 10);
		expect(drawnAt()).toEqual(START);
		// Back inside, the window is under the pointer again.
		moveTo(200, 300);
		expect(drawnAt()).toEqual([159, 290]);
		release(200, 300);
		expect(storedWindow()?.position).toEqual([159, 290]);
	});

	it.each([
		["past the bottom edge", 70, 476],
		["far past the bottom edge", 70, 939],
		["past the left edge", 3, 203],
		["past the right edge", 636, 203],
		["in the menu bar", 300, 23],
	])("is not moved by a release %s", (_where, x, y) => {
		renderWindow();

		press(70, 39);
		moveTo(70, 200);
		moveTo(x, y);
		release(x, y);

		expect(storedWindow()?.position).toEqual(START);
		expect(storedWindow()?.moving).toBe(false);
		expect(storedWindow()?.dragging).toBe(false);
		expect(drawnAt()).toEqual(START);
	});

	it("takes a real move with no button down as the release it never heard: no move from outside the bounds", () => {
		renderWindow();

		press(70, 39);
		moveTo(70, 400);
		expect(drawnAt()).toEqual([29, 390]);
		// What Firefox reports for a pointer past the viewport's bottom: a
		// move at (0, -86) with no button, and no mouseup.
		moveWithNoButton(0, -86);

		expect(storedWindow()?.position).toEqual(START);
		expect(storedWindow()?.moving).toBe(false);
		expect(storedWindow()?.dragging).toBe(false);
		expect(drawnAt()).toEqual(START);
		// The drag is over: the pointer coming back carries nothing.
		moveTo(200, 200);
		moveTo(300, 300);
		expect(storedWindow()?.position).toEqual(START);
		expect(drawnAt()).toEqual(START);
	});

	it("takes a real move with no button down inside the bounds as a release there", () => {
		renderWindow();

		press(70, 39);
		moveTo(70, 400);
		moveWithNoButton(120, 300);

		expect(storedWindow()?.position).toEqual([79, 290]);
		expect(storedWindow()?.moving).toBe(false);
		moveTo(400, 400);
		expect(drawnAt()).toEqual([79, 290]);
	});

	it("ends where the move last put it when the pointer stream is lost", () => {
		renderWindow();

		press(70, 39);
		moveTo(70, 470);
		act(() => {
			window.dispatchEvent(new Event("blur"));
		});
		expect(storedWindow()?.position).toEqual([29, 460]);
		expect(storedWindow()?.moving).toBe(false);

		press(70, 470);
		moveTo(70, 300);
		moveTo(70, 478);
		act(() => {
			window.dispatchEvent(new Event("blur"));
		});
		// Lost outside the bounds, where the window is back where it was.
		expect(storedWindow()?.position).toEqual([29, 460]);
	});
});

describe("a window on a desktop embedded in its page", () => {
	beforeEach(() => {
		desktopAt = [120, 90];
		setViewport(1100, 760);
	});

	it("moves by as much as the pointer does", () => {
		renderWindow();
		expect(drawnAt()).toEqual(START);

		// The window is drawn at (149, 119) of the page.
		press(190, 129);
		moveTo(200, 140);
		moveTo(240, 169);
		expect(drawnAt()).toEqual([79, 69]);
		release(240, 169);

		expect(storedWindow()?.position).toEqual([79, 69]);
		expect(drawnAt()).toEqual([79, 69]);
	});

	it("is not moved by a click in it", () => {
		renderWindow();

		for (let i = 0; i < 3; i++) {
			fireEvent.mouseDown(windowElement(), { clientX: 200, clientY: 200 });
			fireEvent.mouseUp(windowElement(), { clientX: 200, clientY: 200 });
			fireEvent.click(windowElement(), { clientX: 200, clientY: 200 });
		}

		expect(storedWindow()?.position).toEqual(START);
		expect(drawnAt()).toEqual(START);
	});

	it("keeps the drag's bounds at the desktop's edges, not the viewport's", () => {
		renderWindow();

		press(190, 129);
		// Inside the viewport, but within four pixels of the desktop's right
		// edge (at 760 of the page).
		moveTo(757, 300);
		expect(drawnAt()).toEqual(START);
		moveTo(755, 300);
		expect(drawnAt()).toEqual([755 - 120 - 41, 300 - 90 - 10]);
		release(755, 300);
		expect(storedWindow()?.position).toEqual([594, 200]);
	});
});

describe("where a stored position is drawn", () => {
	const DESKTOP = [640, 480] as const;

	it("is as stored wherever a drag could have left the window", () => {
		for (const position of [
			[29, 460],
			[-37, 193],
			[594, 193],
			[259, 14],
		] as [number, number][]) {
			expect(holdClassicyWindowPosition(position, SIZE, 20, DESKTOP)).toEqual(
				position,
			);
		}
	});

	it("is brought wholly into view from out of the pointer's reach", () => {
		// Saved by a larger desktop: #248's clamp.
		expect(holdClassicyWindowPosition([700, 700], SIZE, 20, DESKTOP)).toEqual([
			640 - 232,
			480 - 298,
		]);
		expect(holdClassicyWindowPosition([-900, 50], SIZE, 20, DESKTOP)).toEqual([
			0, 50,
		]);
		expect(holdClassicyWindowPosition([100, -900], SIZE, 20, DESKTOP)).toEqual([
			100, 20,
		]);
	});

	const restore = (position: [number, number], size: [number, number]) => {
		act(() => {
			useAppManager.setState((state) => {
				const next = structuredClone(state);
				next.System.Manager.Applications.apps[APP].windows = {
					win: {
						id: "win",
						appId: APP,
						closed: false,
						collapsed: false,
						focused: false,
						dragging: false,
						moving: false,
						resizing: false,
						zoomed: false,
						size,
						position,
						minimumSize: [0, 0],
					},
				} as ClassicyStoreSystemApp["windows"];
				return next;
			}, true);
		});
		renderWindow();
	};

	it("draws a restored window past an edge where its record has it", () => {
		restore([594, 460], SIZE);

		expect(drawnAt()).toEqual([594, 460]);
	});

	it("brings a restored window back when the desktop has shrunk under it", () => {
		restore([900, 700], SIZE);

		expect(drawnAt()).toEqual([640 - 232, 480 - 298]);
	});

	it("brings a window back at once when the desktop shrinks away from it, and lets it return", () => {
		renderWindow();
		press(70, 39);
		moveTo(400, 300);
		release(400, 300);
		expect(drawnAt()).toEqual([359, 290]);

		// The browser's window is made smaller: the window is past both far
		// edges, out of the pointer's reach.
		resizeDesktop(320, 240);
		expect(drawnAt()).toEqual([320 - 232, 20]);
		// Its record keeps where the user left it.
		expect(storedWindow()?.position).toEqual([359, 290]);

		resizeDesktop(640, 480);
		expect(drawnAt()).toEqual([359, 290]);
	});

	it("leaves a window alone on a resize that keeps it within reach", () => {
		renderWindow();
		press(70, 39);
		moveTo(400, 300);
		release(400, 300);

		// Cut by the new edges, but its title bar can still be pressed.
		resizeDesktop(500, 400);

		expect(drawnAt()).toEqual([359, 290]);
	});

	it("brings back a window whose height is its content's by the frame it is laid out with", () => {
		// An auto height is stored as 0: clamped by that, the window's top
		// would sit on the desktop's bottom edge, all of it out of sight (what
		// a Calculator dragged past the bottom did before).
		restore([29, 700], [SIZE[0], 0]);

		expect(drawnAt()).toEqual([29, 480 - 298]);
	});
});

// The bounds start four pixels under the menu bar the screen shows, which is
// not always the theme's `--menu-bar-height`: Platinum's band is 30 px (2.5
// times its control size), its bar drawn 21 rows high, and 8.1's bounds are
// four pixels under its 20-row bar. Here a band of 30 over 8.1's bar: a box
// 19 high and its one-pixel bottom line, drawn as a shadow (the base sheet's
// `.classicyDesktopMenu` box-shadow).
describe("the drag's bounds under the menu bar as it is drawn", () => {
	const drawMenuBar = () => {
		const desktop = document.getElementById("classicyDesktop") as HTMLElement;
		const bar = document.createElement("nav");
		bar.className = "classicyDesktopMenuBar";
		const list = document.createElement("ul");
		list.className = "classicyDesktopMenu";
		list.style.boxShadow = "rgb(0, 0, 0) 1px 1px 0px 0px";
		bar.append(list);
		desktop.append(bar);
		const measure = vi.mocked(Element.prototype.getBoundingClientRect);
		const modeled = measure.getMockImplementation() as (
			this: Element,
		) => DOMRect;
		measure.mockImplementation(function (this: Element) {
			if (this === bar || this === list)
				return box(desktopAt[0], desktopAt[1], DESKTOP_SIZE[0], 19);
			return modeled.call(this);
		});
	};
	beforeEach(() => {
		document
			.getElementById("classicyDesktop")
			?.style.setProperty("--menu-bar-height", "30px");
	});

	it("moves a window let go four pixels under the drawn bar, inside the band", () => {
		renderWindow();
		drawMenuBar();
		// Opened clear of the band: its top at 30.
		expect(drawnAt()).toEqual([29, 30]);

		// Pressed 10 down its title bar and let go at y 24 (8.1: its top at 14).
		press(70, 40);
		moveTo(300, 200);
		moveTo(300, 24);
		release(300, 24);

		expect(storedWindow()?.position).toEqual([259, 14]);
		expect(drawnAt()).toEqual([259, 14]);
	});

	it("does not move a window let go three pixels under the drawn bar", () => {
		renderWindow();
		drawMenuBar();

		press(70, 40);
		moveTo(300, 200);
		moveTo(300, 23);
		release(300, 23);

		expect(drawnAt()).toEqual([29, 30]);
	});

	it("keeps the band's bounds where no bar is drawn (the window placement, a page without a bar)", () => {
		renderWindow();

		press(70, 40);
		moveTo(300, 200);
		moveTo(300, 24);
		release(300, 24);

		expect(drawnAt()).toEqual([29, 30]);
	});

	it("holds a stored window that only the drawn bar's bounds can reach", () => {
		// Its frame's bottom row at y 25, under the drawn bar's bounds (24) and
		// above the band's (34).
		const position: [number, number] = [29, 25 - SIZE[1] + 1];

		expect(
			holdClassicyWindowPosition(position, SIZE, 30, DESKTOP_SIZE, 20),
		).toEqual(position);
		expect(
			holdClassicyWindowPosition(position, SIZE, 30, DESKTOP_SIZE),
		).toEqual([29, 30]);
	});
});
