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
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { setClassicyTaskbarBand } from "@/SystemFolder/SystemResources/Taskbar/ClassicyTaskbarBand.internal";
import {
	ClassicyWindow,
	holdClassicyWindowPosition,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { ClassicyWindowDragFeedbackContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowDragFeedback";
import { runClassicyWindowCommand } from "@/SystemFolder/SystemResources/Window/ClassicyWindowRegistry.internal";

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
// How wide a rolled-up window is laid out: as wide as it was, or a package's.
let collapsedWidth = SIZE[0];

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
	collapsedWidth = SIZE[0];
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
	// window reporting the window's box, but for the title bar, its boxes and
	// the grow box, which a test lays out where it needs them (below): a
	// title bar and a grow box each the whole window would leave it no room
	// to shrink (`classicyWindowSmallestSize`).
	vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
		function (this: Element) {
			if (this === desktop) return box(...desktopAt, ...DESKTOP_SIZE);
			const win = this.closest<HTMLElement>(".classicyWindow");
			if (!win) return box(0, 0, 0, 0);
			if (
				this.matches(
					".classicyWindowTitleBar, .classicyWindowResizer, [data-classicy-control]",
				)
			)
				return box(0, 0, 0, 0);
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
			if (!this.classList.contains("classicyWindow")) return 0;
			return this.classList.contains("collapsed") ? collapsedWidth : SIZE[0];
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
	act(() => setClassicyTaskbarBand(0));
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

const renderWindow = (props: Record<string, unknown> = {}) =>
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
				...props,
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

	// A package can roll a window up to a picture narrower than the part of it
	// that is past the edge.
	it("stays on the desktop when it rolls up narrower, and opens where it was", () => {
		collapsedWidth = 60;
		renderWindow();
		press(220, 39);
		moveTo(30, 203);
		release(30, 203);
		expect(drawnAt()).toEqual([-161, 193]);

		const collapse = () =>
			fireEvent.click(
				windowElement().querySelector(
					'[data-classicy-control="collapse"] [role="button"]',
				) as Element,
			);
		collapse();
		expect(windowElement().classList.contains("collapsed")).toBe(true);
		expect(drawnAt()[0]).toBe(0);

		collapse();
		expect(windowElement().classList.contains("collapsed")).toBe(false);
		expect(drawnAt()).toEqual([-161, 193]);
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

// A press and release with no travel is no move: the window's record keeps
// its own place. A window the desktop holds back while it is smaller is
// drawn somewhere else than it is stored, and a click in it stored the place
// it was drawn at, so it never went back when the desktop grew (the
// window-core review).
describe("a click in a window the desktop holds back", () => {
	const clickBody = () => {
		fireEvent.mouseDown(windowElement(), { clientX: 100, clientY: 60 });
		fireEvent.mouseUp(windowElement(), { clientX: 100, clientY: 60 });
		fireEvent.click(windowElement(), { clientX: 100, clientY: 60 });
	};
	const pressTitleInPlace = () => {
		const [left, top] = drawnAt();
		fireEvent.mouseDown(title(), { clientX: left + 41, clientY: top + 10 });
		fireEvent.mouseUp(title(), { clientX: left + 41, clientY: top + 10 });
		fireEvent.click(title(), { clientX: left + 41, clientY: top + 10 });
	};

	it.each([
		["in its contents", clickBody],
		["on its title bar, with no travel", pressTitleInPlace],
	])("keeps its stored place after a click %s, and returns there when the desktop grows", (_where, click) => {
		renderWindow();
		press(70, 39);
		moveTo(400, 300);
		release(400, 300);
		resizeDesktop(320, 240);
		expect(drawnAt()).toEqual([320 - 232, 20]);

		click();

		expect(storedWindow()?.position).toEqual([359, 290]);
		resizeDesktop(640, 480);
		expect(storedWindow()?.position).toEqual([359, 290]);
		expect(drawnAt()).toEqual([359, 290]);
	});

	it.each([
		["in its contents", clickBody],
		["on its title bar, with no travel", pressTitleInPlace],
	])("keeps the record a larger desktop saved after a click %s", (_where, click) => {
		act(() => {
			useAppManager.setState((state) => {
				const next = structuredClone(state);
				next.System.Manager.Applications.apps[APP].windows = {
					win: {
						id: "win",
						appId: APP,
						closed: false,
						collapsed: false,
						focused: true,
						dragging: false,
						moving: false,
						resizing: false,
						zoomed: false,
						size: SIZE,
						position: [900, 700],
						minimumSize: [0, 0],
					},
				} as ClassicyStoreSystemApp["windows"];
				return next;
			}, true);
		});
		renderWindow();
		expect(drawnAt()).toEqual([640 - 232, 480 - 298]);

		click();

		expect(storedWindow()?.position).toEqual([900, 700]);
	});
});

// A release on the window itself (the browser's usual path: the pointer is
// over the title bar it dragged) ends the move at the release's own point,
// by the drag's rule, not where the last move left it.
describe("a drag released on the window's own title bar", () => {
	it("ends at the release's point inside the bounds", () => {
		renderWindow();
		press(70, 39);
		moveTo(70, 300);
		fireEvent.mouseUp(title(), { clientX: 100, clientY: 350 });

		expect(storedWindow()?.position).toEqual([59, 340]);
		expect(storedWindow()?.moving).toBe(false);
		expect(drawnAt()).toEqual([59, 340]);
	});

	it("moves nothing for a release outside them", () => {
		renderWindow();
		press(70, 39);
		moveTo(70, 300);
		fireEvent.mouseUp(title(), { clientX: 70, clientY: 478 });

		expect(storedWindow()?.position).toEqual(START);
		expect(drawnAt()).toEqual(START);
	});
});

// The grow box. jsdom draws no frame, so the window's chrome is 0 and its
// size is the pointer's distance from the corner it keeps, plus the inset.
describe("a window's grow box", () => {
	const growBox = () =>
		windowElement().querySelector(".classicyWindowResizer") as HTMLElement;
	const drawnSize = (): [number, number] => [
		Number.parseFloat(windowElement().style.width),
		Number.parseFloat(windowElement().style.height),
	];
	const INSET = 5;
	beforeEach(() => {
		document
			.getElementById("classicyDesktop")
			?.style.setProperty("--window-resize-inset", `${INSET}px`);
	});

	// 8.1's pointer cannot leave its screen, so GrowWindow's grow box stops at
	// the screen's bottom-right corner. A page's pointer leaves the desktop,
	// so the point is held to the desktop's last pixel, read at the press.
	// And the size stops where the window's frame and shadow end the zoom
	// margin from the desktop's right and bottom edges, as a zoom's standard
	// state does: what the window's caps draw, so it is drawn as stored.
	it.each([
		["full-page", [0, 0], [640, 480]],
		["embedded", [120, 90], [1100, 760]],
	] as const)("stops at the desktop's bottom-right corner (%s)", (_name, at, viewport) => {
		desktopAt = [at[0], at[1]];
		setViewport(viewport[0], viewport[1]);
		document
			.getElementById("classicyDesktop")
			?.style.setProperty("--window-zoom-margin", "3px");
		renderWindow();
		windowElement().style.boxShadow = "rgb(0, 0, 0) 1px 1px 0px 0px";
		const [left, top] = [at[0] + START[0], at[1] + START[1]];
		fireEvent.mouseDown(growBox(), {
			clientX: left + SIZE[0] - 3,
			clientY: top + SIZE[1] - 3,
		});
		const corner: [number, number] = [at[0] + 639, at[1] + 479];
		const atCorner: [number, number] = [
			corner[0] - left + INSET,
			corner[1] - top + INSET,
		];
		// The desktop's edge, less the 1-px shadow and the 3-px margin.
		const fill: [number, number] = [
			at[0] + 640 - 1 - 3 - left,
			at[1] + 480 - 1 - 3 - top,
		];

		moveTo(corner[0] - 100, corner[1] - 100);
		expect(drawnSize()).toEqual([atCorner[0] - 100, atCorner[1] - 100]);
		moveTo(corner[0] + 250, corner[1] + 250);
		expect(drawnSize()).toEqual(fill);
		moveTo(corner[0] - 100, corner[1] + 400);
		expect(drawnSize()).toEqual([atCorner[0] - 100, fill[1]]);
		moveTo(corner[0] + 900, corner[1] + 900);
		release(corner[0] + 900, corner[1] + 900);

		expect(storedWindow()?.size).toEqual(fill);
		expect(storedWindow()?.position).toEqual(START);
		// Its frame and shadow end three pixels in from the desktop's edges.
		expect(START[0] + fill[0] + 1).toBe(640 - 3);
		expect(START[1] + fill[1] + 1).toBe(480 - 3);
	});

	it("does not move the window when its grow box is pressed on an embedded desktop", () => {
		desktopAt = [120, 90];
		setViewport(1100, 760);
		renderWindow();
		fireEvent.mouseDown(growBox(), { clientX: 120 + 258, clientY: 90 + 324 });

		expect(storedWindow()?.position).toEqual(START);
		expect(storedWindow()?.resizing).toBe(true);
		expect(drawnAt()).toEqual(START);
		release(120 + 258, 90 + 324);
		expect(storedWindow()?.position).toEqual(START);
	});

	it("ends a resize at a real move with no button down, the release it never heard", () => {
		renderWindow();
		fireEvent.mouseDown(growBox(), { clientX: 258, clientY: 324 });
		moveTo(300, 360);
		const grown = drawnSize();
		moveWithNoButton(0, -86);

		expect(storedWindow()?.resizing).toBe(false);
		expect(storedWindow()?.size).toEqual(grown);
		// The resize is over: the pointer coming back changes nothing.
		moveTo(500, 450);
		expect(drawnSize()).toEqual(grown);
		expect(storedWindow()?.size).toEqual(grown);
	});

	// HIG7 p.155: never leave a window where it cannot be used; 8.1's
	// GrowWindow keeps the outline at its sizeRect minimum. Taken past the
	// window's top-left corner, the grow box left a System 7 window 7 px
	// high (the fudge alone), its title bar a sliver and its grow box above
	// its top, out of reach (fix round 2, finding 3). The parts are laid out
	// as System 7 draws them: an 18-px title bar from 1 to 19, a 15-px grow
	// box 1 px in from the bottom-right corner, the close box at the left
	// and the zoom and collapse boxes at the right.
	describe("taken past the window's anchored corner", () => {
		// Content 61 x 35: the boxes side by side (21 + 40), the title bar's
		// 19 above the grow box's 16 (jsdom draws no frame).
		const SMALLEST: [number, number] = [61, 35];
		const layOutParts = () => {
			const measure = vi.mocked(Element.prototype.getBoundingClientRect);
			const laidOut = measure.getMockImplementation() as (
				this: Element,
			) => DOMRect;
			measure.mockImplementation(function (this: Element) {
				const win = this.closest(".classicyWindow");
				if (!win) return laidOut.call(this);
				// The window's own box; every part is placed in it.
				const r = laidOut.call(win);
				if (this === win) return r;
				if (this.classList.contains("classicyWindowTitleBar"))
					return box(r.left + 1, r.top + 1, r.width - 2, 18);
				if (this.classList.contains("classicyWindowResizer"))
					return box(r.right - 16, r.bottom - 16, 15, 15);
				const control = this.getAttribute("data-classicy-control");
				if (control === "close") return box(r.left + 8, r.top + 3, 13, 13);
				if (control === "zoom") return box(r.right - 40, r.top + 3, 13, 13);
				if (control === "collapse") return box(r.right - 22, r.top + 3, 13, 13);
				return laidOut.call(this);
			});
		};

		it("stops at the smallest size the window can be used at, and stores it", () => {
			layOutParts();
			renderWindow();
			const [left, top] = START;
			fireEvent.mouseDown(growBox(), {
				clientX: left + SIZE[0] - 8,
				clientY: top + SIZE[1] - 8,
			});
			// 60 px left of and 40 px above the window's top-left corner.
			moveTo(left - 60, top - 40);
			expect(drawnSize()).toEqual(SMALLEST);
			release(left - 60, top - 40);

			expect(storedWindow()?.size).toEqual(SMALLEST);
			expect(storedWindow()?.position).toEqual(START);
			// It is drawn at least that, its title bar whole above its grow box.
			expect(windowElement().style.minHeight).toBe(`${SMALLEST[1]}px`);
		});

		it("draws a window stored smaller than that at that size", () => {
			layOutParts();
			act(() => {
				useAppManager.setState((state) => {
					const next = structuredClone(state);
					next.System.Manager.Applications.apps[APP].windows = {
						win: {
							id: "win",
							appId: APP,
							closed: false,
							focused: true,
							collapsed: false,
							zoomed: false,
							dragging: false,
							resizing: false,
							moving: false,
							position: START,
							size: [5, 5],
							minimumSize: [0, 0],
							menuBar: [],
						},
					} as never;
					return next;
				}, true);
			});
			renderWindow({ minimumSize: [0, 0] });

			expect(windowElement().style.minWidth).toBe(`${SMALLEST[0]}px`);
			expect(windowElement().style.minHeight).toBe(`${SMALLEST[1]}px`);
		});

		// A package may draw a rolled-up window narrower than its open minimum
		// (an icon with its name), and no stylesheet beats an inline minimum.
		it("lets a package set the minimum of a rolled-up window", () => {
			layOutParts();
			const { container } = renderWindow({ minimumSize: [0, 0] });
			const box = container.querySelector(
				'[data-classicy-control="collapse"] [role="button"]',
			);
			fireEvent.click(box as Element);
			expect(windowElement().classList.contains("collapsed")).toBe(true);
			expect(windowElement().style.minWidth).toBe(
				`var(--window-collapsed-min-width, ${SMALLEST[0]}px)`,
			);
		});

		it("keeps no minimum for a window that cannot be resized", () => {
			layOutParts();
			renderWindow({ resizable: false, minimumSize: [0, 0] });
			expect(windowElement().style.minHeight).toBe("0px");
		});

		// Round 3, round 2's finding 6: the smallest size measured while the
		// window was resizable is kept in its state when it stops being
		// resizable at run time (the measuring effect returns early, it does
		// not reset it); the drawn minimum drops it all the same.
		it("drops the minimum when a resizable window stops being resizable", () => {
			layOutParts();
			const { rerender } = renderWindow({ minimumSize: [0, 0] });
			expect(windowElement().style.minHeight).toBe(`${SMALLEST[1]}px`);
			expect(windowElement().style.minWidth).toBe(`${SMALLEST[0]}px`);
			rerender(
				createElement(
					ClassicyWindow,
					{
						id: "win",
						appId: APP,
						title: "Note Pad",
						resizable: false,
						initialSize: SIZE,
						initialPosition: START,
						minimumSize: [0, 0],
					},
					createElement("p", null, "content"),
				),
			);
			expect(windowElement().style.minHeight).toBe("0px");
			expect(windowElement().style.minWidth).toBe("0px");
		});
	});

	describe("in another corner, on an embedded desktop", () => {
		const PACKAGE = "test-grow-top-left";
		beforeEach(async () => {
			const { registerClassicyAppearancePackage } = await import(
				"@/Appearance/ClassicyAppearancePackageRegistry"
			);
			const { getTheme } = await import(
				"@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance"
			);
			const { registerClassicySoundPack } = await import(
				"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundPacks"
			);
			registerClassicySoundPack({
				id: PACKAGE,
				name: "Grow",
				src: ["grow.ogg"],
				sprite: {},
			});
			const theme = getTheme("default");
			registerClassicyAppearancePackage({
				id: PACKAGE,
				name: "Grow top-left",
				css: "",
				defaults: {
					...theme,
					id: `${PACKAGE}-default`,
					package: PACKAGE,
					sound: { ...theme.sound, pack: PACKAGE },
				},
				layout: {
					window: { growBoxCorner: "top-left" },
					menuBar: { placement: "screen" },
					desktop: { iconGridOrigin: "top-right" },
				},
			});
			act(() => {
				useAppManager.setState((state) => {
					const next = structuredClone(state);
					next.System.Manager.Appearance.packageId = PACKAGE;
					return next;
				}, true);
			});
			desktopAt = [120, 90];
			setViewport(1100, 760);
		});
		afterEach(async () => {
			const { unregisterClassicyAppearancePackage } = await import(
				"@/Appearance/ClassicyAppearancePackageRegistry"
			);
			unregisterClassicyAppearancePackage(PACKAGE);
		});

		it("moves the left and top edges from the desktop's corner, and stops them at its floor", () => {
			renderWindow({ minimumSize: [50, 50] });
			// The grow box is at the window's top-left, (149, 119) of the page.
			fireEvent.mouseDown(growBox(), { clientX: 151, clientY: 121 });
			expect(drawnAt()).toEqual(START);

			moveTo(161, 141);
			// Its top-left corner follows the pointer, less the inset, counted
			// from the desktop's corner.
			expect(drawnAt()).toEqual([161 - INSET - 120, 141 - INSET - 90]);

			// Past the desktop's corner: the left edge stops at the desktop's
			// left edge and the top under the menu bar's band (20).
			moveTo(10, 10);
			expect(drawnAt()).toEqual([0, 20]);
			release(10, 10);
			expect(storedWindow()?.position).toEqual([0, 20]);
		});

		// The common release is over the window itself (the grow box under
		// the pointer): its own mouseup handler ends the resize, and stores
		// the left and top the resize moved, not the record's place, which
		// is what a plain click stores.
		it("stores the moved left and top when it is let go over the window", () => {
			renderWindow({ minimumSize: [50, 50] });
			fireEvent.mouseDown(growBox(), { clientX: 151, clientY: 121 });
			moveTo(161, 141);
			const moved: [number, number] = [161 - INSET - 120, 141 - INSET - 90];
			expect(drawnAt()).toEqual(moved);

			fireEvent.mouseUp(windowElement(), { clientX: 161, clientY: 141 });

			expect(storedWindow()?.resizing).toBe(false);
			expect(storedWindow()?.position).toEqual(moved);
			expect(drawnAt()).toEqual(moved);
		});

		// Under the outline feedback the window keeps its place while the
		// grow image takes the moved corner, and takes that place at the
		// release (the mirrored Storybook package's bottom-left box, here
		// the top-left).
		it("draws the grow image at the moved corner under the outline feedback, and stores that corner at the release", () => {
			render(
				createElement(
					ClassicyWindowDragFeedbackContext.Provider,
					{ value: "outline" },
					createElement(
						ClassicyWindow,
						{
							id: "win",
							appId: APP,
							title: "Note Pad",
							resizable: true,
							initialSize: SIZE,
							initialPosition: START,
							minimumSize: [50, 50],
						},
						createElement("p", null, "content"),
					),
				),
				{
					container: document.getElementById("classicyDesktop") as HTMLElement,
				},
			);
			fireEvent.mouseDown(growBox(), { clientX: 151, clientY: 121 });
			moveTo(161, 141);
			const moved: [number, number] = [161 - INSET - 120, 141 - INSET - 90];
			expect(drawnAt()).toEqual(START);
			const image = document.querySelector<HTMLElement>(
				'[data-classicy-part="grow-outline"]',
			);
			expect(
				[image?.style.left, image?.style.top].map((v) =>
					Number.parseFloat(v ?? ""),
				),
			).toEqual(moved);

			release(161, 141);
			expect(storedWindow()?.position).toEqual(moved);
			expect(drawnAt()).toEqual(moved);
		});
	});
});

// A one-way zoom keeps the window's other axis where it is drawn, counted
// from the desktop's corner, not the viewport's.
describe("a one-way zoom on an embedded desktop", () => {
	beforeEach(() => {
		desktopAt = [120, 90];
		setViewport(1100, 760);
		document
			.getElementById("classicyDesktop")
			?.style.setProperty("--window-zoom-margin", "4px");
	});
	const zoomBox = () =>
		windowElement().querySelector('[aria-label="Zoom"]') as HTMLElement;

	it("horizontal: keeps its top", () => {
		renderWindow({ zoomMode: "horizontal" });
		fireEvent.click(zoomBox());
		expect(storedWindow()?.zoomed).toBe(true);
		expect(storedWindow()?.position).toEqual([4, START[1]]);
	});

	it("vertical: keeps its left", () => {
		renderWindow({ zoomMode: "vertical" });
		fireEvent.click(zoomBox());
		expect(storedWindow()?.zoomed).toBe(true);
		expect(storedWindow()?.position).toEqual([START[0], 20 + 4]);
	});
});

// The bounds count from the bar the desktop draws, not the band: a window
// dragged up by its bottom frame edge until only that edge is left under the
// drawn bar's bounds stays there after the release, though it is above the
// band's. Only the drawn bar's bounds reach it.
describe("a window left where only the drawn bar's bounds reach it", () => {
	it("is drawn where it was let go", () => {
		const desktop = document.getElementById("classicyDesktop") as HTMLElement;
		desktop.style.setProperty("--menu-bar-height", "30px");
		renderWindow();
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
		const [left, top] = drawnAt();
		const bottomEdge = windowElement().querySelector(
			".classicyWindowFrameEdge-bottom",
		) as HTMLElement;
		const grabY = top + SIZE[1] - 1;

		fireEvent.mouseDown(bottomEdge, { clientX: left + 100, clientY: grabY });
		moveTo(left + 100, 200);
		moveTo(left + 100, 26);
		release(left + 100, 26);

		const leftAt: [number, number] = [left, top + (26 - grabY)];
		expect(storedWindow()?.position).toEqual(leftAt);
		// Drawn there after the release too: the hold judges reach by the
		// drawn bar's bounds (24), which its bottom row (at 26) is under.
		expect(drawnAt()).toEqual(leftAt);
	});
});

// Round 3 of the window-core track: under the outline feedback (Platinum's
// and System 7's `layout.window.dragFeedback`, here the host's choice) the
// window stays drawn where it is for the whole gesture, as Mac OS 8.1 and
// 8.5 draw it (8.1: Note Pad held at (70, 470) is still at (29, 29), its
// dotted outline at the pointer, c1-held-470; moved at the release,
// c2-released-470), and moves or takes its size at the release. The tests
// above are the live feedback's, which a package that declares nothing keeps.
describe("under the outline feedback (DragWindow's outline, GrowWindow's grow image)", () => {
	const renderOutlined = (props: Record<string, unknown> = {}) =>
		render(
			createElement(
				ClassicyWindowDragFeedbackContext.Provider,
				{ value: "outline" },
				createElement(
					ClassicyWindow,
					{
						id: "win",
						appId: APP,
						title: "Note Pad",
						resizable: true,
						initialSize: SIZE,
						initialPosition: START,
						...props,
					},
					createElement("p", null, "content"),
				),
			),
			{ container: document.getElementById("classicyDesktop") as HTMLElement },
		);
	const part = (name: string) =>
		document.querySelector<HTMLElement>(`[data-classicy-part="${name}"]`);
	const placed = (el: HTMLElement | null) =>
		el
			? [el.style.left, el.style.top, el.style.width, el.style.height].map(
					(v) => Number.parseFloat(v),
				)
			: null;

	it("keeps the window drawn where it is while its outline follows the pointer, and moves it at the release", () => {
		renderOutlined();
		press(70, 39);
		moveTo(70, 250);
		moveTo(70, 470);

		// The window has not moved, in the page or the store, and keeps its
		// look (no `dragging`, whose live rule hides its contents).
		expect(drawnAt()).toEqual(START);
		expect(storedWindow()?.position).toEqual(START);
		expect(storedWindow()?.moving).toBe(false);
		expect(windowElement().classList.contains("dragging")).toBe(false);
		// Its outline is at the pointer: the frame's 232 x 298 at (29, 460).
		const outline = part("drag-outline");
		expect(outline?.hidden).toBe(false);
		expect(placed(outline)).toEqual([29, 460, 232, 298]);

		release(70, 470);
		expect(part("drag-outline")).toBeNull();
		expect(storedWindow()?.position).toEqual([29, 460]);
		expect(drawnAt()).toEqual([29, 460]);
	});

	// 8.1 held at y 478, within four pixels of the bottom: "no outline is
	// drawn, and a release there moves nothing"; back inside, it returns
	// (d1-held-478, platinum-81-window-drag-outline-gone.png).
	it("draws no outline with the pointer outside the bounds, the window where it is, and a release there moves nothing", () => {
		renderOutlined();
		press(70, 39);
		moveTo(70, 300);
		moveTo(70, 478);
		expect(part("drag-outline")?.hidden).toBe(true);
		expect(drawnAt()).toEqual(START);
		expect(windowElement().classList.contains("dragging")).toBe(false);

		moveTo(70, 300);
		expect(part("drag-outline")?.hidden).toBe(false);
		expect(placed(part("drag-outline"))?.slice(0, 2)).toEqual([29, 290]);

		moveTo(70, 478);
		release(70, 478);
		expect(storedWindow()?.position).toEqual(START);
		expect(drawnAt()).toEqual(START);
		expect(part("drag-outline")).toBeNull();
	});

	it("ends where its outline last was when the pointer stream is lost, and erases it", () => {
		renderOutlined();
		press(70, 39);
		moveTo(70, 400);
		act(() => {
			window.dispatchEvent(new Event("blur"));
		});
		expect(part("drag-outline")).toBeNull();
		expect(storedWindow()?.position).toEqual([29, 390]);
	});

	it("takes a missed release as the release, there", () => {
		renderOutlined();
		press(70, 39);
		moveTo(70, 400);
		moveWithNoButton(120, 300);
		expect(part("drag-outline")).toBeNull();
		expect(storedWindow()?.position).toEqual([79, 290]);
	});

	it("keeps the window's size while the grow image follows the pointer, and resizes at the release", () => {
		renderOutlined();
		const [left, top] = START;
		const grow = windowElement().querySelector(
			".classicyWindowResizer",
		) as HTMLElement;
		document
			.getElementById("classicyDesktop")
			?.style.setProperty("--window-resize-inset", "5px");
		fireEvent.mouseDown(grow, {
			clientX: left + SIZE[0] - 8,
			clientY: top + SIZE[1] - 8,
		});
		moveTo(left + 300, top + 200);

		// Drawn at its size, with its contents (no live resizing look).
		expect(windowElement().style.width).toBe(`${SIZE[0]}px`);
		expect(windowElement().style.height).toBe(`${SIZE[1]}px`);
		expect(windowElement().classList.contains("classicyWindowResizing")).toBe(
			false,
		);
		// The grow image of the new size: the pointer 300 x 200 from the
		// corner the window keeps, and the 5-px inset (jsdom draws no frame).
		const image = part("grow-outline");
		expect(image?.hidden).toBe(false);
		expect(placed(image)).toEqual([left, top, 305, 205]);
		expect(part("grow-outline-content")?.parentElement).toBe(image);

		release(left + 300, top + 200);
		expect(part("grow-outline")).toBeNull();
		expect(storedWindow()?.size).toEqual([305, 205]);
		expect(windowElement().style.width).toBe("305px");
		expect(windowElement().style.height).toBe("205px");
		expect(storedWindow()?.position).toEqual(START);
	});

	// The common release is over the window itself: its own mouseup handler
	// ends the move, and erases the outline.
	it("erases the drag outline at a release over the window itself, and moves the window there", () => {
		renderOutlined();
		press(70, 39);
		moveTo(70, 300);
		expect(part("drag-outline")?.hidden).toBe(false);
		fireEvent.mouseUp(windowElement(), { clientX: 70, clientY: 300 });
		expect(document.querySelectorAll(".classicyWindowOutlines")).toHaveLength(
			0,
		);
		expect(storedWindow()?.position).toEqual([29, 290]);
		// The document hears the same release after the window: nothing more.
		release(70, 300);
		expect(storedWindow()?.position).toEqual([29, 290]);
	});

	it("draws the grow image no smaller than the window's minimum", () => {
		renderOutlined({ minimumSize: [150, 120] });
		document
			.getElementById("classicyDesktop")
			?.style.setProperty("--window-resize-inset", "5px");
		const [left, top] = START;
		const grow = windowElement().querySelector(
			".classicyWindowResizer",
		) as HTMLElement;
		fireEvent.mouseDown(grow, {
			clientX: left + SIZE[0] - 8,
			clientY: top + SIZE[1] - 8,
		});
		moveTo(left + 40, top + 40);
		// The window is drawn no smaller (its min-width and min-height), so
		// the image is not either.
		expect(placed(part("grow-outline"))).toEqual([left, top, 150, 120]);
		release(left + 40, top + 40);
		expect(windowElement().style.minWidth).toBe("150px");
		expect(windowElement().style.minHeight).toBe("120px");
	});

	it("takes its outline with it when it goes mid-gesture", () => {
		const desktop = document.getElementById("classicyDesktop") as HTMLElement;
		// Its own container in the desktop, so the outline layer (the
		// desktop's child) outlives the window's DOM unless the window
		// erases it.
		const host = document.createElement("div");
		desktop.append(host);
		const view = render(
			createElement(
				ClassicyWindowDragFeedbackContext.Provider,
				{ value: "outline" },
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
			),
			{ container: host },
		);
		press(70, 39);
		moveTo(70, 300);
		expect(desktop.querySelectorAll(".classicyWindowOutlines")).toHaveLength(1);
		view.unmount();
		expect(desktop.querySelectorAll(".classicyWindowOutlines")).toHaveLength(0);
		host.remove();
	});

	// Round 4: under the outline feedback the window stays put, so the
	// pointer crosses whatever lies below it, and a frame (a web view's
	// iframe) would take the moves and the release. A move or resize
	// captures the press's pointer, on the element pressed, so the press's
	// own events keep their target.
	describe("the press's pointer, captured", () => {
		const captured: [Element, number][] = [];
		beforeEach(() => {
			captured.length = 0;
			Object.defineProperty(Element.prototype, "setPointerCapture", {
				configurable: true,
				value(this: Element, id: number) {
					captured.push([this, id]);
				},
			});
		});
		afterEach(() => {
			delete (Element.prototype as { setPointerCapture?: unknown })
				.setPointerCapture;
		});
		const pressWithPointer = (el: Element, id: number) => {
			fireEvent.pointerDown(el, { pointerId: id, button: 0 });
			fireEvent.mouseDown(el, { clientX: 70, clientY: 39, button: 0 });
		};

		it("by a move from the title bar, on the element pressed", () => {
			renderOutlined();
			const text = windowElement().querySelector(
				".classicyWindowTitle",
			) as HTMLElement;
			pressWithPointer(text, 7);
			expect(captured).toEqual([[text, 7]]);
			release(70, 39);
		});

		it("by a move from a frame edge, and a resize from the grow box", () => {
			renderOutlined();
			const edge = windowElement().querySelector(
				".classicyWindowFrameEdge-left",
			) as HTMLElement;
			pressWithPointer(edge, 3);
			release(70, 39);
			const grow = windowElement().querySelector(
				".classicyWindowResizer",
			) as HTMLElement;
			pressWithPointer(grow, 4);
			release(70, 39);
			expect(captured).toEqual([
				[edge, 3],
				[grow, 4],
			]);
		});

		it("not by a press on a control box, nor by a press with no pointer of its own", () => {
			renderOutlined();
			const close = windowElement().querySelector(
				".classicyWindowCloseBox",
			) as HTMLElement | null;
			if (close) {
				fireEvent.pointerDown(close, { pointerId: 2, button: 0 });
				fireEvent.mouseDown(close, { button: 0 });
				fireEvent.mouseUp(close, { button: 0 });
			}
			// A script's mousedown (no pointerdown before it).
			press(70, 39);
			release(70, 39);
			expect(captured).toEqual([]);
		});
	});
});

// Round 4: the stylesheet caps a window's height (`--window-max-height-
// reserve`), which a zoom to three pixels from the bottom and a resize to
// the desktop's edge go past. The window's height may also reach as far
// from where it is as a resize can take it, so what they give is drawn as
// stored.
describe("a window's height cap", () => {
	const cap = () => windowElement().style.maxHeight;

	it("reaches as far down and right as fits from the window's place, with no floor", () => {
		renderWindow();
		// Its frame and shadow (none drawn in jsdom: 0) and the zoom margin
		// kept clear of the desktop's bottom and right, from the window's top
		// and left, whatever they are: no floor at the stylesheet's reserve or
		// a full zoom's width, so a window opened low, or left by a desktop
		// that shrank, keeps its frame and grow box on the desktop.
		expect(cap()).toBe(
			`calc(100% - ${START[1]}px - 0px - var(--window-zoom-margin))`,
		);
		expect(windowElement().style.maxWidth).toBe(
			`calc(100% - ${START[0]}px - 0px - var(--window-zoom-margin))`,
		);
	});

	it("counts from where a move began, so a move never squashes the window", () => {
		renderWindow();
		press(70, 39);
		moveTo(170, 139);
		release(170, 139);
		expect(storedWindow()?.position).toEqual([129, 129]);
		// Dragged down and right, it keeps the caps it had where the move
		// began (DragWindow never resizes a window).
		expect(cap()).toBe(
			`calc(100% - ${START[1]}px - 0px - var(--window-zoom-margin))`,
		);
		expect(windowElement().style.maxWidth).toBe(
			`calc(100% - ${START[0]}px - 0px - var(--window-zoom-margin))`,
		);
		// Dragged back above and left of that, they count from the highest
		// and leftmost place it has had, through a later move down too.
		press(170, 139);
		moveTo(60, 29);
		release(60, 29);
		const high = storedWindow()?.position as [number, number];
		expect(high[0]).toBeLessThan(START[0]);
		expect(high[1]).toBeLessThan(START[1]);
		press(60, 29);
		moveTo(260, 229);
		release(260, 229);
		expect(cap()).toBe(
			`calc(100% - ${high[1]}px - 0px - var(--window-zoom-margin))`,
		);
		expect(windowElement().style.maxWidth).toBe(
			`calc(100% - ${high[0]}px - 0px - var(--window-zoom-margin))`,
		);
	});

	// The caps as they count from `[left, top]` (jsdom draws no frame or
	// shadow, so the reach is 0).
	const capsFrom = (left: number, top: number) => [
		`calc(100% - ${top}px - 0px - var(--window-zoom-margin))`,
		`calc(100% - ${left}px - 0px - var(--window-zoom-margin))`,
	];
	const caps = () => [
		windowElement().style.maxHeight,
		windowElement().style.maxWidth,
	];

	it("counts from its place again when the desktop shrinks under a moved window", () => {
		renderWindow();
		press(70, 39);
		moveTo(170, 139);
		release(170, 139);
		expect(caps()).toEqual(capsFrom(...START));
		// The desktop grows: the move's origin is kept.
		resizeDesktop(700, 520);
		expect(caps()).toEqual(capsFrom(...START));
		// It shrinks on both axes: the window left over-tall and over-wide is
		// fitted from where it is.
		resizeDesktop(600, 440);
		expect(caps()).toEqual(capsFrom(129, 129));
	});

	it("counts from where the keyboard's Move began", () => {
		renderWindow();
		act(() => {
			expect(runClassicyWindowCommand(APP, "win", { type: "move" })).toBe(true);
		});
		for (let i = 0; i < 4; i++)
			fireEvent.keyDown(document.body, { key: "ArrowDown" });
		fireEvent.keyDown(document.body, { key: "ArrowRight" });
		fireEvent.keyDown(document.body, { key: "Enter" });
		const at = storedWindow()?.position as [number, number];
		expect(at[1]).toBeGreaterThan(START[1]);
		expect(at[0]).toBeGreaterThan(START[0]);
		expect(caps()).toEqual(capsFrom(...START));
	});

	it("counts from its place again once it closes and reopens", () => {
		renderWindow();
		press(70, 39);
		moveTo(170, 139);
		release(170, 139);
		expect(caps()).toEqual(capsFrom(...START));
		act(() => {
			dispatch({
				type: "ClassicyWindowClose",
				app: { id: APP },
				window: { id: "win" },
			});
		});
		act(() => {
			dispatch({
				type: "ClassicyWindowOpen",
				app: { id: APP },
				window: { id: "win", size: SIZE, minimumSize: [0, 0] },
			});
		});
		expect(storedWindow()?.closed).toBe(false);
		const at = storedWindow()?.position as [number, number];
		expect(caps()).toEqual(capsFrom(...at));
	});

	it("is lifted while the grow box sizes the window", () => {
		renderWindow();
		const grow = windowElement().querySelector(
			".classicyWindowResizer",
		) as HTMLElement;
		fireEvent.mouseDown(grow, { clientX: 255, clientY: 321 });
		fireEvent.mouseMove(document.body, { clientX: 265, clientY: 331 });
		expect(caps()).toEqual(["none", "none"]);
		release(265, 331);
		expect(caps()).toEqual(capsFrom(...START));
	});

	it("starts a resize from the size the caps draw, not the larger size stored", () => {
		renderWindow();
		// The caps draw it 40 px narrower and 30 px shorter than it stores.
		vi.spyOn(windowElement(), "getBoundingClientRect").mockImplementation(() =>
			box(...drawnAt(), SIZE[0] - 40, SIZE[1] - 30),
		);
		const grow = windowElement().querySelector(
			".classicyWindowResizer",
		) as HTMLElement;
		fireEvent.mouseDown(grow, { clientX: 250, clientY: 300 });
		expect(windowElement().style.width).toBe(`${SIZE[0] - 40}px`);
		expect(windowElement().style.height).toBe(`${SIZE[1] - 30}px`);
		release(250, 300);
	});

	it("opens a window wider than the desktop centered with the margin across", () => {
		DESKTOP_SIZE = [200, 480];
		setViewport(...DESKTOP_SIZE);
		renderWindow({ initialPosition: ["center", "center"] });
		// Fitted to the room less a 3-px margin each side, then centered.
		expect(drawnAt()[0]).toBe(3);
	});

	it("moves in a window at a numeric place whose measured frame passes the right edge", () => {
		// Its content estimate (200) fits at 437; its frame, measured as it
		// opens (232), does not, and is moved in by the margin.
		renderWindow({ initialSize: [200, 298], initialPosition: [600, 29] });
		expect(drawnAt()[0]).toBe(640 - 232 - 3);
	});

	it("clips a placed size to the caps at the new place", () => {
		renderWindow();
		act(() => {
			runClassicyWindowCommand(APP, "win", {
				type: "place",
				position: [100, 50],
				size: [2000, 2000],
			});
		});
		expect(storedWindow()?.size).toEqual([640 - 100 - 3, 480 - 50 - 3]);
	});

	it("scrolls a whenCapped window only while the caps draw it smaller", () => {
		renderWindow({
			scrollable: "whenCapped",
			resizable: false,
			minimumSize: [0, 0],
		});
		const viewport = () =>
			windowElement().querySelector(".classicyScrollAreaViewport");
		// At its size: drawn as a window that does not scroll.
		expect(windowElement().classList).toContain("classicyWindowNoScroll");
		expect(viewport()?.classList).toContain(
			"classicyScrollAreaViewportClipped",
		);
		// A desktop narrower than its place and width: it scrolls.
		const inner = () =>
			windowElement().querySelector(
				".classicyWindowContentsInner",
			) as HTMLElement;
		expect(inner().style.minWidth).toBe("");
		resizeDesktop(200, 480);
		expect(windowElement().classList).not.toContain("classicyWindowNoScroll");
		// Its contents keep the size they had at the window's size.
		expect(inner().style.minWidth).toBe(`${SIZE[0]}px`);
		expect(inner().style.minHeight).toBe(`${SIZE[1]}px`);
		expect(viewport()?.classList).not.toContain(
			"classicyScrollAreaViewportClipped",
		);
		// Room again: back as it was.
		resizeDesktop(640, 480);
		expect(windowElement().classList).toContain("classicyWindowNoScroll");
		expect(inner().style.minWidth).toBe("");
	});

	it("keeps no inner minimum once it stops being whenCapped", () => {
		const props = {
			resizable: false,
			minimumSize: [0, 0],
		};
		const { rerender } = renderWindow({ ...props, scrollable: "whenCapped" });
		const inner = () =>
			windowElement().querySelector(
				".classicyWindowContentsInner",
			) as HTMLElement;
		resizeDesktop(200, 480);
		expect(inner().style.minWidth).toBe(`${SIZE[0]}px`);
		const again = (scrollable: boolean | "whenCapped") =>
			rerender(
				createElement(
					ClassicyWindow,
					{
						id: "win",
						appId: APP,
						title: "Note Pad",
						initialSize: SIZE,
						initialPosition: START,
						...props,
						scrollable,
					} as Parameters<typeof ClassicyWindow>[0],
					createElement("p", null, "content"),
				),
			);
		// Scrolling: its layout follows its size again.
		act(() => {
			again(true);
		});
		expect(windowElement().classList).not.toContain("classicyWindowNoScroll");
		expect(inner().style.minWidth).toBe("");
		expect(inner().style.minHeight).toBe("");
		// Not scrolling: nothing holds its contents wider than it.
		act(() => {
			again(false);
		});
		expect(windowElement().classList).toContain("classicyWindowNoScroll");
		expect(inner().style.minWidth).toBe("");
		// whenCapped again, still capped: measured afresh.
		act(() => {
			again("whenCapped");
		});
		expect(windowElement().classList).not.toContain("classicyWindowNoScroll");
		expect(inner().style.minWidth).toBe(`${SIZE[0]}px`);
		resizeDesktop(640, 480);
		expect(windowElement().classList).toContain("classicyWindowNoScroll");
		expect(inner().style.minWidth).toBe("");
	});

	it("leaves a whenCapped window whose size the caps just give unscrolled", () => {
		renderWindow({
			scrollable: "whenCapped",
			resizable: false,
			minimumSize: [0, 0],
		});
		// The room from its left (29) less the margin (3) is its width exactly.
		resizeDesktop(START[0] + SIZE[0] + 3, 480);
		expect(windowElement().classList).toContain("classicyWindowNoScroll");
		// A pixel less: capped.
		resizeDesktop(START[0] + SIZE[0] + 2, 480);
		expect(windowElement().classList).not.toContain("classicyWindowNoScroll");
	});

	it("leaves a whenCapped window unscrolled when its minimum is past the caps", () => {
		// CSS draws a box at least its minimum, whatever its maximum: a window
		// whose minimum is its size is drawn at its size, never smaller.
		renderWindow({
			scrollable: "whenCapped",
			resizable: false,
			minimumSize: SIZE,
		});
		resizeDesktop(200, 480);
		expect(windowElement().style.minWidth).toBe(`${SIZE[0]}px`);
		expect(windowElement().classList).toContain("classicyWindowNoScroll");
		const inner = windowElement().querySelector(
			".classicyWindowContentsInner",
		) as HTMLElement;
		expect(inner.style.minWidth).toBe("");
	});

	it("does not scroll a whenCapped window while it is sized, its caps lifted", () => {
		renderWindow({ scrollable: "whenCapped", minimumSize: [0, 0] });
		resizeDesktop(200, 480);
		expect(windowElement().classList).not.toContain("classicyWindowNoScroll");
		const grow = windowElement().querySelector(
			".classicyWindowResizer",
		) as HTMLElement;
		// Pressed, the grow box lifts the caps and the window is drawn at its
		// size: nothing to scroll.
		fireEvent.mouseDown(grow, { clientX: 255, clientY: 321 });
		expect(caps()).toEqual(["none", "none"]);
		expect(storedWindow()?.size?.[0]).toBeGreaterThan(200 - START[0] - 3);
		expect(windowElement().classList).toContain("classicyWindowNoScroll");
		release(255, 321);
	});

	it("holds a capped whenCapped window's inner minimum through its re-renders", () => {
		// The layout a browser would run: the window drawn as its caps let it
		// (the room from its place less the margin), its inner box a gap
		// smaller than its content box but never below its inline minimum.
		const GAP: [number, number] = [10, 20];
		const desktop = document.getElementById("classicyDesktop");
		vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
			function (this: Element) {
				if (this === desktop) return box(0, 0, ...DESKTOP_SIZE);
				const win = this.closest<HTMLElement>(".classicyWindow");
				if (!win) return box(0, 0, 0, 0);
				if (
					this.matches(
						".classicyWindowTitleBar, .classicyWindowResizer, [data-classicy-control]",
					)
				)
					return box(0, 0, 0, 0);
				const left = Number.parseFloat(win.style.left) || 0;
				const top = Number.parseFloat(win.style.top) || 0;
				const drawn: [number, number] = [
					Math.min(SIZE[0], DESKTOP_SIZE[0] - left - 3),
					Math.min(SIZE[1], DESKTOP_SIZE[1] - top - 3),
				];
				if (this.classList.contains("classicyWindowContentsInner")) {
					const style = (this as HTMLElement).style;
					return box(
						left,
						top,
						Math.max(drawn[0] - GAP[0], Number.parseFloat(style.minWidth) || 0),
						Math.max(
							drawn[1] - GAP[1],
							Number.parseFloat(style.minHeight) || 0,
						),
					);
				}
				return box(left, top, ...drawn);
			},
		);
		const { rerender } = renderWindow({
			scrollable: "whenCapped",
			resizable: false,
			minimumSize: [0, 0],
		});
		const inner = () =>
			windowElement().querySelector(
				".classicyWindowContentsInner",
			) as HTMLElement;
		const held = [`${SIZE[0] - GAP[0]}px`, `${SIZE[1] - GAP[1]}px`];
		resizeDesktop(200, 480);
		expect([inner().style.minWidth, inner().style.minHeight]).toEqual(held);
		// Measured again while it scrolls, the inner box (now its minimum)
		// would read as the gap and grow the minimum each time.
		for (const title of ["Note Pad 2", "Note Pad 3"])
			act(() => {
				rerender(
					createElement(
						ClassicyWindow,
						{
							id: "win",
							appId: APP,
							title,
							initialSize: SIZE,
							initialPosition: START,
							resizable: false,
							minimumSize: [0, 0],
							scrollable: "whenCapped",
						} as Parameters<typeof ClassicyWindow>[0],
						createElement("p", null, "content"),
					),
				);
			});
		resizeDesktop(190, 470);
		expect([inner().style.minWidth, inner().style.minHeight]).toEqual(held);
	});

	describe("under a taskbar's band", () => {
		it("counts the bottom band out of the height cap, and the right band out of the width cap", () => {
			act(() => setClassicyTaskbarBand(28));
			renderWindow();
			expect(caps()).toEqual([
				`calc(100% - 28px - ${START[1]}px - 0px - var(--window-zoom-margin))`,
				`calc(100% - ${START[0]}px - 0px - var(--window-zoom-margin))`,
			]);
			act(() => setClassicyTaskbarBand(60, Symbol("right"), "right"));
			expect(caps()).toEqual([
				`calc(100% - 28px - ${START[1]}px - 0px - var(--window-zoom-margin))`,
				`calc(100% - 60px - ${START[0]}px - 0px - var(--window-zoom-margin))`,
			]);
		});

		it("follows a band that appears or changes after the window opens", () => {
			renderWindow();
			expect(caps()).toEqual(capsFrom(...START));
			act(() => setClassicyTaskbarBand(28));
			expect(cap()).toBe(
				`calc(100% - 28px - ${START[1]}px - 0px - var(--window-zoom-margin))`,
			);
			act(() => setClassicyTaskbarBand(56));
			expect(cap()).toBe(
				`calc(100% - 56px - ${START[1]}px - 0px - var(--window-zoom-margin))`,
			);
			act(() => setClassicyTaskbarBand(0));
			expect(caps()).toEqual(capsFrom(...START));
		});

		it("clips a placed size to the caps the band leaves at the new place", () => {
			act(() => setClassicyTaskbarBand(28));
			renderWindow();
			act(() => {
				runClassicyWindowCommand(APP, "win", {
					type: "place",
					position: [100, 50],
					size: [2000, 2000],
				});
			});
			expect(storedWindow()?.size).toEqual([640 - 100 - 3, 480 - 28 - 50 - 3]);
		});
	});

	it("is the stylesheet's own for a collapsed window", () => {
		renderWindow({ collapsable: true });
		const box = windowElement().querySelector(
			".classicyWindowCollapseBox",
		) as HTMLElement;
		fireEvent.click(box);
		expect(storedWindow()?.collapsed).toBe(true);
		expect(cap()).toBe("");
	});
});
