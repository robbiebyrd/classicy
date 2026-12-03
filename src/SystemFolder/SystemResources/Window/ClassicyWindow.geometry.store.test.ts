// Window geometry against the REAL store: a drag or resize dispatches
// ClassicyWindowMove/Resize on every mousemove, the record changes identity
// and the window re-renders, which is the hot path a theme-variable read must
// stay out of. (ClassicyWindow.geometry.test.ts mocks the store, so neither
// re-render nor `ws.resizing` ever happens there.)
// jsdom's getComputedStyle reports inline custom properties set with
// `style.setProperty`; no getComputedStyle stub is needed.

import { PLATINUM_APPEARANCE_PACKAGE_ID } from "@classicy/appearance-platinum";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@/__tests__/test-utils";
import {
	type ClassicyAppearanceLayout,
	getClassicyAppearancePackage,
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import {
	classicyLayoutThemeVars,
	classicyLayoutVars,
	useClassicyAppearanceLayout,
} from "@/Appearance/useClassicyAppearanceLayout";
import {
	getTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { readClassicyThemeVar } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetricReader";
import {
	type ClassicyStoreSystemApp,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const APP = "Geometry.app";

// Pass-through spy, so the tests can count reads per variable name.
vi.mock(
	"@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetricReader",
	async (importOriginal) => {
		const actual =
			await importOriginal<
				typeof import("@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetricReader")
			>();
		return {
			...actual,
			readClassicyThemeVar: vi.fn(actual.readClassicyThemeVar),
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

const app: ClassicyStoreSystemApp = {
	id: APP,
	name: "Geometry",
	icon: "",
	open: true,
	focused: true,
	windows: {},
};

const reads = (name: string) =>
	vi.mocked(readClassicyThemeVar).mock.calls.filter(([n]) => n === name).length;

const storedWindow = () =>
	getAppWindow(
		useAppManager.getState().System.Manager.Applications.apps[APP],
		"win",
	);

let rectSpy: ReturnType<typeof vi.spyOn>;
// Layout reads of the desktop's size (resolveSize's clientWidth/Height).
const desktopWidthRead = vi.fn(() => 1024);
const desktopHeightRead = vi.fn(() => 768);

beforeEach(() => {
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
	// jsdom runs no layout: every element reports the window's start rect.
	rectSpy = vi
		.spyOn(Element.prototype, "getBoundingClientRect")
		.mockReturnValue({
			width: 350,
			height: 200,
			top: 110,
			left: 110,
			right: 460,
			bottom: 310,
			x: 110,
			y: 110,
			toJSON: () => {},
		} as DOMRect);
	const desktop = document.createElement("div");
	desktop.id = "classicyDesktop";
	desktop.style.setProperty("--window-resize-inset", "7px");
	desktopWidthRead.mockClear();
	desktopHeightRead.mockClear();
	Object.defineProperty(desktop, "clientWidth", { get: desktopWidthRead });
	Object.defineProperty(desktop, "clientHeight", { get: desktopHeightRead });
	document.body.append(desktop);
});

afterEach(() => {
	rectSpy.mockRestore();
	document.getElementById("classicyDesktop")?.remove();
	vi.restoreAllMocks();
});

// Rendered inside the desktop: the window reads theme variables from its own
// element, which inherits them from the desktop root.
const renderWindow = () =>
	render(
		createElement(
			ClassicyWindow,
			{
				id: "win",
				appId: APP,
				title: "Geometry",
				resizable: true,
				initialPosition: [110, 110],
			},
			createElement("p", null, "content"),
		),
		{ container: document.getElementById("classicyDesktop") as HTMLElement },
	);

describe("ClassicyWindow geometry on the store-driven hot path", () => {
	it("a drag of many mousemoves reads no theme variable and no desktop size", () => {
		const { container } = renderWindow();
		const title = container.querySelector(
			".classicyWindowTitle",
		) as HTMLElement;
		vi.mocked(readClassicyThemeVar).mockClear();
		desktopWidthRead.mockClear();
		desktopHeightRead.mockClear();

		// The room the window is kept in is measured once, on the press.
		fireEvent.mouseDown(title, { clientX: 150, clientY: 120 });
		// The press reads the desktop's box once, for the bounds the drag
		// keeps the pointer's say in (ClassicyWindowDrag.internal.ts).
		expect(desktopWidthRead).toHaveBeenCalledTimes(1);
		expect(desktopHeightRead).toHaveBeenCalledTimes(1);
		desktopWidthRead.mockClear();
		desktopHeightRead.mockClear();
		const moves = 20;
		for (let i = 1; i <= moves; i++) {
			fireEvent.mouseMove(document.body, {
				clientX: 150 + i * 5,
				clientY: 120 + i * 5,
			});
		}
		// The drag really moved the stored record, so the window re-rendered
		// on every move: (250, 220) less the (40, 10) click offset.
		expect(storedWindow()?.position).toEqual([210, 210]);
		// The default initialSize/minimumSize are stable, so the resolveSize
		// memos never re-run, and no move reads the desktop's size: neither
		// for the drag's bounds nor for where the window is held.
		expect(reads("--menu-bar-height")).toBe(0);
		expect(desktopWidthRead).not.toHaveBeenCalled();
		expect(desktopHeightRead).not.toHaveBeenCalled();

		fireEvent.mouseUp(document.body, { clientX: 250, clientY: 220 });
		// The release stores the window where the pointer let it go, and the
		// render after it reads the desktop's box once more, to hold the
		// window within the pointer's reach.
		expect(storedWindow()?.position).toEqual([210, 210]);
		expect(reads("--menu-bar-height")).toBe(0);
		expect(desktopWidthRead).toHaveBeenCalledTimes(1);
		expect(desktopHeightRead).toHaveBeenCalledTimes(1);
	});

	// Review of fix round 4, finding 8: most apps pass inline arrays and
	// read their own app's record (SimpleText's `apps[appId]`, its
	// `initialPosition={[200 + idx * 30, …]}`), so a drag re-renders the
	// window's parent on every move with a new array. The opening estimate
	// then measured the room, the drawn bar and the frame's shadow during
	// every render: 20 desktop size reads, 20 of its rects and 120 computed
	// styles for 20 moves.
	it("a drag reads no layout while its parent re-renders with the store and passes inline arrays", () => {
		let hostRenders = 0;
		const Host = () => {
			hostRenders++;
			useAppManager((s) => s.System.Manager.Applications.apps[APP]);
			return createElement(
				ClassicyWindow,
				{
					id: "win",
					appId: APP,
					title: "Geometry",
					resizable: true,
					initialPosition: [110, 110],
					initialSize: [350, 0],
					minimumSize: [300, 0],
				},
				createElement("p", null, "content"),
			);
		};
		const { container } = render(createElement(Host), {
			container: document.getElementById("classicyDesktop") as HTMLElement,
		});
		const title = container.querySelector(
			".classicyWindowTitle",
		) as HTMLElement;
		fireEvent.mouseDown(title, { clientX: 150, clientY: 120 });
		desktopWidthRead.mockClear();
		desktopHeightRead.mockClear();
		const desktop = document.getElementById("classicyDesktop") as HTMLElement;
		const desktopRects = vi.fn();
		rectSpy.mockImplementation(function (this: Element) {
			if (this === desktop) desktopRects();
			return {
				width: 350,
				height: 200,
				top: 110,
				left: 110,
				right: 460,
				bottom: 310,
				x: 110,
				y: 110,
				toJSON: () => {},
			} as DOMRect;
		});
		const computedStyles = vi.spyOn(window, "getComputedStyle");
		const rendersBefore = hostRenders;
		for (let i = 1; i <= 20; i++) {
			fireEvent.mouseMove(document.body, {
				clientX: 150 + i * 5,
				clientY: 120 + i * 5,
			});
		}
		expect(storedWindow()?.position).toEqual([210, 210]);
		// The window was re-rendered from its parent on every move.
		expect(hostRenders - rendersBefore).toBeGreaterThanOrEqual(20);
		expect(desktopWidthRead).not.toHaveBeenCalled();
		expect(desktopHeightRead).not.toHaveBeenCalled();
		expect(desktopRects).not.toHaveBeenCalled();
		expect(computedStyles).not.toHaveBeenCalled();
		fireEvent.mouseUp(document.body, { clientX: 250, clientY: 220 });
	});

	it("registers a boot-render window against the active theme's menu bar", () => {
		// The boot render: the window renders inside the desktop's first commit,
		// so no #classicyDesktop carries the variables yet.
		document.getElementById("classicyDesktop")?.remove();
		act(() => {
			useAppManager.setState((state) => {
				const theme = state.System.Manager.Appearance.activeTheme;
				return {
					...state,
					System: {
						...state.System,
						Manager: {
							...state.System.Manager,
							Appearance: {
								...state.System.Manager.Appearance,
								// A band of 40 (Platinum's own is its bar's 20 rows,
								// `menuBar.bandHeight`).
								activeTheme: {
									...theme,
									measurements: {
										...theme.measurements,
										menuBar: { bandHeight: 40 },
									},
								},
							},
						},
					},
				};
			});
		});

		render(
			createElement(
				ClassicyWindow,
				{
					id: "win",
					appId: APP,
					title: "Geometry",
					initialPosition: ["left", "top"],
				},
				createElement("p", null, "content"),
			),
		);

		expect(storedWindow()?.position).toEqual([0, 40]);

		// Still no desktop after mount: the layout-effect re-read keeps the
		// active theme's 40 too, so a zoom lands at the 3-px margin (the
		// Window Manager's three-pixel border), under the 40.
		fireEvent.click(
			document.querySelector(".classicyWindowZoomBox") as HTMLElement,
		);
		expect(storedWindow()?.position).toEqual([3, 43]);
	});

	it("the React onMouseMove resize path adds the CSS inset once per gesture", () => {
		const { container } = renderWindow();
		const root = container.querySelector(".classicyWindow") as HTMLElement;
		const resizer = container.querySelector(
			".classicyWindowResizer",
		) as HTMLElement;
		vi.mocked(readClassicyThemeVar).mockClear();

		fireEvent.mouseDown(resizer, { clientX: 460, clientY: 310 });
		// The store now says resizing, so moves inside the window go through
		// changeWindow (the document handler skips targets inside the window).
		expect(storedWindow()?.resizing).toBe(true);
		fireEvent.mouseMove(root, { clientX: 480, clientY: 330 });
		fireEvent.mouseMove(root, { clientX: 505, clientY: 365 });

		// |110 − 505| + 7 and |110 − 365| + 7.
		expect(root.style.width).toBe("402px");
		expect(root.style.height).toBe("262px");
		expect(reads("--window-resize-inset")).toBe(1);
		fireEvent.mouseUp(root, { clientX: 505, clientY: 365 });
	});
});

// G17: under menuBar.placement "window" the screen bar is headless, so its
// band is 0 and windows, zoom and the resize floor may use the full height.
describe("ClassicyWindow geometry under the menu-bar placement (G17)", () => {
	const platinum = getClassicyAppearancePackage(PLATINUM_APPEARANCE_PACKAGE_ID);
	const placementPackage = (
		id: string,
		placement: ClassicyAppearanceLayout["menuBar"]["placement"],
	) => ({
		id,
		name: id,
		css: "",
		defaults: { ...getTheme("default"), id: `${id}-default`, package: id },
		layout: {
			window: { growBoxCorner: "bottom-right" as const },
			menuBar: { placement },
			desktop: { iconGridOrigin: "top-right" as const },
		},
	});

	// The desktop root's variable spread, as ClassicyDesktop builds it: the
	// theme's, then the layout's.
	function Desktop({ children }: { children: ReactNode }) {
		const theme = useAppManager(
			(state) => state.System.Manager.Appearance.activeTheme,
		);
		const layout = useClassicyAppearanceLayout();
		return createElement(
			"div",
			{
				id: "classicyDesktop",
				style: {
					...getThemeVars(theme),
					...classicyLayoutVars(layout),
					...classicyLayoutThemeVars(layout),
				},
			},
			children,
		);
	}

	const renderInDesktop = () =>
		render(
			createElement(
				Desktop,
				null,
				createElement(
					ClassicyWindow,
					{
						id: "win",
						appId: APP,
						title: "Geometry",
						resizable: true,
						initialPosition: [110, 110],
					},
					createElement("p", null, "content"),
				),
			),
		);

	const activate = (packageId: string) =>
		act(() =>
			dispatch({ type: "ClassicyDesktopChangeAppearancePackage", packageId }),
		);

	const clickZoom = () =>
		fireEvent.click(
			document.querySelector(".classicyWindowZoomBox") as HTMLElement,
		);

	beforeEach(() => {
		// The harness's bare desktop carries no theme; these tests mount their own.
		document.getElementById("classicyDesktop")?.remove();
	});

	afterEach(() => {
		// Unmount before the harness removes #classicyDesktop: here it is the
		// stand-in desktop React rendered.
		cleanup();
		resetClassicyAppearancePackagesForTests();
		if (platinum) registerClassicyAppearancePackage(platinum);
	});

	it("zooms to the screen's top after a switch to a window-placement package", () => {
		registerClassicyAppearancePackage(
			placementPackage("test-window", "window"),
		);
		renderInDesktop();
		activate("test-window");
		clickZoom();
		expect(storedWindow()?.position).toEqual([3, 3]);
	});

	it("follows a layout-only change of the placement", () => {
		registerClassicyAppearancePackage(
			placementPackage("test-window", "window"),
		);
		renderInDesktop();
		activate("test-window");
		clickZoom();
		expect(storedWindow()?.position).toEqual([3, 3]);
		clickZoom();
		// The same package re-registered with the screen bar: activeTheme does
		// not change, only the layout does.
		act(() =>
			registerClassicyAppearancePackage(
				placementPackage("test-window", "screen"),
			),
		);
		clickZoom();
		// 3 margin + Platinum's 20-row band.
		expect(storedWindow()?.position).toEqual([3, 23]);
	});

	it("registers a boot-render top-left window at [0, 0] under window placement", () => {
		registerClassicyAppearancePackage(
			placementPackage("test-window", "window"),
		);
		activate("test-window");
		// No desktop: the window seeds from the active theme and layout. [0, 0]
		// is the position it asked for, not "no position" (G18).
		render(
			createElement(
				ClassicyWindow,
				{
					id: "win",
					appId: APP,
					title: "Geometry",
					initialPosition: ["left", "top"],
				},
				createElement("p", null, "content"),
			),
		);
		expect(storedWindow()?.position).toEqual([0, 0]);
	});

	it("registers a boot-render window at the screen's top under window placement", () => {
		registerClassicyAppearancePackage(
			placementPackage("test-window", "window"),
		);
		activate("test-window");
		// No desktop: the window seeds from the active theme and layout.
		render(
			createElement(
				ClassicyWindow,
				{
					id: "win",
					appId: APP,
					title: "Geometry",
					initialPosition: [110, "top"],
				},
				createElement("p", null, "content"),
			),
		);
		expect(storedWindow()?.position).toEqual([110, 0]);
	});
});

// M4: on a page with several desktops (Storybook Docs), a window reads the
// theme variables of the desktop it is in, not the first #classicyDesktop.
describe("ClassicyWindow reads its own desktop's variables", () => {
	it("zooms by the margin and menu bar of the desktop it is in", () => {
		const other = document.getElementById("classicyDesktop") as HTMLElement;
		other.style.setProperty("--window-zoom-margin", "20px");
		other.style.setProperty("--menu-bar-height", "50px");
		const own = document.createElement("div");
		own.id = "classicyDesktop";
		own.style.setProperty("--window-zoom-margin", "4px");
		own.style.setProperty("--menu-bar-height", "12px");
		document.body.append(own);
		try {
			render(
				createElement(
					ClassicyWindow,
					{
						id: "win",
						appId: APP,
						title: "Geometry",
						initialPosition: [110, 110],
					},
					createElement("p", null, "content"),
				),
				{ container: own },
			);
			fireEvent.click(
				document.querySelector(".classicyWindowZoomBox") as HTMLElement,
			);
			expect(storedWindow()?.position).toEqual([4, 16]);
		} finally {
			own.remove();
		}
	});

	// Mac OS 8.5's Note Pad zoomed to the frame (3,23)-(635,475), its
	// shadow at x 636 and y 476: three pixels from every edge counting the
	// shadow, and three under the 20-row menu bar as it is drawn (the Window
	// Manager's default standard state, the gray region less a three-pixel
	// border; round 3 of the window-core track).
	it("zooms to the desktop under its drawn menu bar, three pixels in, its shadow counted", () => {
		const own = document.createElement("div");
		own.id = "classicyDesktop";
		own.className = "classicyDesktop";
		own.style.setProperty("--window-zoom-margin", "3px");
		// The band a window opens below, deeper than the bar is drawn.
		own.style.setProperty("--menu-bar-height", "30px");
		Object.defineProperty(own, "clientWidth", { value: 640 });
		Object.defineProperty(own, "clientHeight", { value: 480 });
		own.getBoundingClientRect = () =>
			({
				left: 0,
				top: 0,
				right: 640,
				bottom: 480,
				width: 640,
				height: 480,
			}) as DOMRect;
		const bar = document.createElement("div");
		bar.className = "classicyDesktopMenuBar";
		bar.getBoundingClientRect = () =>
			({
				left: 0,
				top: 0,
				right: 640,
				bottom: 20,
				width: 640,
				height: 20,
			}) as DOMRect;
		document.body.prepend(own);
		try {
			render(
				createElement(
					ClassicyWindow,
					{
						id: "win",
						appId: APP,
						title: "Geometry",
						initialPosition: [110, 110],
						// Larger than the desktop: the zoom fills its room.
						idealSize: [5000, 5000],
						style: { boxShadow: "1px 1px 0px 0px black" },
					},
					createElement("p", null, "content"),
				),
				{ container: own },
			);
			// The bar, beside the window (React's render takes the container
			// over, so it goes in after).
			own.append(bar);
			fireEvent.click(
				document.querySelector(".classicyWindowZoomBox") as HTMLElement,
			);
			expect(storedWindow()?.position).toEqual([3, 23]);
			// 640 less 3 on each side and the 1-px shadow; 480 less the bar's
			// 20 and 3, 3 at the bottom and the shadow (jsdom draws no frame).
			expect(storedWindow()?.size).toEqual([633, 453]);
		} finally {
			own.remove();
		}
	});

	// Another laid-out desktop earlier in the page (Storybook Docs): the room
	// is the window's own desktop's, not the page's first.
	it("zooms to the room of its own desktop, not the page's first", () => {
		const own = document.createElement("div");
		own.id = "classicyDesktop";
		own.className = "classicyDesktop";
		own.style.setProperty("--window-zoom-margin", "3px");
		// The band a window opens below, deeper than the bar is drawn.
		own.style.setProperty("--menu-bar-height", "30px");
		Object.defineProperty(own, "clientWidth", { value: 640 });
		Object.defineProperty(own, "clientHeight", { value: 480 });
		own.getBoundingClientRect = () =>
			({
				left: 0,
				top: 0,
				right: 640,
				bottom: 480,
				width: 640,
				height: 480,
			}) as DOMRect;
		const bar = document.createElement("div");
		bar.className = "classicyDesktopMenuBar";
		bar.getBoundingClientRect = () =>
			({
				left: 0,
				top: 0,
				right: 640,
				bottom: 20,
				width: 640,
				height: 20,
			}) as DOMRect;
		document.body.prepend(own);
		const first = document.createElement("div");
		first.id = "classicyDesktop";
		first.className = "classicyDesktop";
		Object.defineProperty(first, "clientWidth", { value: 1000 });
		Object.defineProperty(first, "clientHeight", { value: 700 });
		first.getBoundingClientRect = () =>
			({
				left: 0,
				top: 0,
				right: 1000,
				bottom: 700,
				width: 1000,
				height: 700,
			}) as DOMRect;
		document.body.prepend(first);
		expect(document.getElementById("classicyDesktop")).toBe(first);
		try {
			render(
				createElement(
					ClassicyWindow,
					{
						id: "win",
						appId: APP,
						title: "Geometry",
						initialPosition: [110, 110],
						// Larger than the desktop: the zoom fills its room.
						idealSize: [5000, 5000],
						style: { boxShadow: "1px 1px 0px 0px black" },
					},
					createElement("p", null, "content"),
				),
				{ container: own },
			);
			// The bar, beside the window (React's render takes the container
			// over, so it goes in after).
			own.append(bar);
			fireEvent.click(
				document.querySelector(".classicyWindowZoomBox") as HTMLElement,
			);
			expect(storedWindow()?.position).toEqual([3, 23]);
			// 640 less 3 on each side and the 1-px shadow; 480 less the bar's
			// 20 and 3, 3 at the bottom and the shadow (jsdom draws no frame).
			expect(storedWindow()?.size).toEqual([633, 453]);
		} finally {
			own.remove();
			first.remove();
		}
	});

	// ["100%", "100%"], SimpleText's standard state: the room of the window's
	// own desktop, not a percentage of the page's first.
	it("fills its own desktop's room with a 100% idealSize", () => {
		const own = document.createElement("div");
		own.id = "classicyDesktop";
		own.className = "classicyDesktop";
		own.style.setProperty("--window-zoom-margin", "3px");
		own.style.setProperty("--menu-bar-height", "30px");
		Object.defineProperty(own, "clientWidth", { value: 640 });
		Object.defineProperty(own, "clientHeight", { value: 480 });
		own.getBoundingClientRect = () =>
			({
				left: 0,
				top: 0,
				right: 640,
				bottom: 480,
				width: 640,
				height: 480,
			}) as DOMRect;
		const bar = document.createElement("div");
		bar.className = "classicyDesktopMenuBar";
		bar.getBoundingClientRect = () =>
			({
				left: 0,
				top: 0,
				right: 640,
				bottom: 20,
				width: 640,
				height: 20,
			}) as DOMRect;
		document.body.prepend(own);
		// A smaller desktop first in the page.
		const first = document.createElement("div");
		first.id = "classicyDesktop";
		first.className = "classicyDesktop";
		Object.defineProperty(first, "clientWidth", { value: 400 });
		Object.defineProperty(first, "clientHeight", { value: 300 });
		document.body.prepend(first);
		try {
			render(
				createElement(
					ClassicyWindow,
					{
						id: "win",
						appId: APP,
						title: "Geometry",
						initialPosition: [110, 110],
						idealSize: ["100%", "100%"],
						style: { boxShadow: "1px 1px 0px 0px black" },
					},
					createElement("p", null, "content"),
				),
				{ container: own },
			);
			own.append(bar);
			fireEvent.click(
				document.querySelector(".classicyWindowZoomBox") as HTMLElement,
			);
			expect(storedWindow()?.position).toEqual([3, 23]);
			expect(storedWindow()?.size).toEqual([633, 453]);
		} finally {
			own.remove();
			first.remove();
		}
	});

	// The size caps keep the window's frame and shadow inside the desktop,
	// measured off the window as drawn: 4-px padding and a 1-px border on
	// each side (10) and a 1-px shadow.
	it("caps its size by its measured frame and shadow", () => {
		render(
			createElement(
				ClassicyWindow,
				{
					id: "win",
					appId: APP,
					title: "Geometry",
					initialPosition: [110, 40],
					style: {
						padding: "4px",
						border: "1px solid black",
						boxShadow: "1px 1px 0px 0px black",
					},
				},
				createElement("p", null, "content"),
			),
		);
		const el = document.querySelector(".classicyWindow") as HTMLElement;
		expect(el.style.maxHeight).toBe(
			"calc(100% - 40px - 11px - var(--window-zoom-margin))",
		);
		expect(el.style.maxWidth).toBe(
			"calc(100% - 110px - 11px - var(--window-zoom-margin))",
		);
	});

	// The frame's reach is measured again whenever what draws the frame or
	// its shadow may change: the theme, the window's activation, its kind.
	it("measures its frame again when the theme, its activation or its kind changes", () => {
		const geometryWindow = (id: string, extra: Record<string, unknown> = {}) =>
			createElement(
				ClassicyWindow,
				{
					id,
					appId: APP,
					title: "Geometry",
					initialPosition: [110, 40],
					style: {
						padding: "4px",
						border: "1px solid black",
						boxShadow: "1px 1px 0px 0px black",
					},
					...extra,
				},
				createElement("p", null, "content"),
			);
		const { rerender } = render(
			createElement("div", null, geometryWindow("win"), null),
		);
		const el = document.getElementById(`${APP}_win`) as HTMLElement;
		const reachIn = () => el.style.maxHeight.match(/ - (\d+)px - var/)?.[1];
		expect(reachIn()).toBe("11");
		expect(el.style.maxWidth).toContain(" - 11px - ");
		// A theme change: the frame now has 6-px padding (12 + 2 + 1).
		el.style.padding = "6px";
		act(() =>
			useAppManager.setState((state) => ({
				System: {
					...state.System,
					Manager: {
						...state.System.Manager,
						Appearance: {
							...state.System.Manager.Appearance,
							activeTheme: { ...state.System.Manager.Appearance.activeTheme },
						},
					},
				},
			})),
		);
		expect(reachIn()).toBe("15");
		expect(el.style.maxWidth).toContain(" - 15px - ");
		// Its activation: another window opening takes the focus from it.
		el.style.padding = "2px";
		rerender(
			createElement(
				"div",
				null,
				geometryWindow("win"),
				geometryWindow("other", { initialPosition: [300, 300] }),
			),
		);
		expect(storedWindow()?.focused).toBe(false);
		expect(reachIn()).toBe("7");
		// Its kind.
		el.style.padding = "3px";
		rerender(
			createElement(
				"div",
				null,
				geometryWindow("win", { windowType: "utility" }),
				geometryWindow("other", { initialPosition: [300, 300] }),
			),
		);
		expect(reachIn()).toBe("9");
		// The package (its id alone: the layout and the theme stay).
		el.style.padding = "5px";
		act(() =>
			useAppManager.setState((state) => ({
				System: {
					...state.System,
					Manager: {
						...state.System.Manager,
						Appearance: {
							...state.System.Manager.Appearance,
							packageId: "geometry-other-package",
						},
					},
				},
			})),
		);
		expect(reachIn()).toBe("13");
		// Its modality (a modal's root is a new element, given the padding by
		// its style).
		rerender(
			createElement(
				"div",
				null,
				geometryWindow("win", {
					windowType: "utility",
					modal: true,
					style: {
						padding: "7px",
						border: "1px solid black",
						boxShadow: "1px 1px 0px 0px black",
					},
				}),
				geometryWindow("other", { initialPosition: [300, 300] }),
			),
		);
		const modalEl = document.getElementById(`${APP}_win`) as HTMLElement;
		expect(modalEl.style.maxHeight.match(/ - (\d+)px - var/)?.[1]).toBe("17");
	});

	it("adds the resize inset of the desktop it is in", () => {
		const own = document.createElement("div");
		own.id = "classicyDesktop";
		own.style.setProperty("--window-resize-inset", "3px");
		document.body.append(own);
		try {
			const { container } = render(
				createElement(
					ClassicyWindow,
					{
						id: "win",
						appId: APP,
						title: "Geometry",
						resizable: true,
						initialPosition: [110, 110],
					},
					createElement("p", null, "content"),
				),
				{ container: own },
			);
			const root = container.querySelector(".classicyWindow") as HTMLElement;
			fireEvent.mouseDown(
				container.querySelector(".classicyWindowResizer") as HTMLElement,
				{ clientX: 460, clientY: 310 },
			);
			fireEvent.mouseMove(root, { clientX: 505, clientY: 365 });
			// |110 − 505| + 3 and |110 − 365| + 3, not the first desktop's 7.
			expect(root.style.width).toBe("398px");
			expect(root.style.height).toBe("258px");
			fireEvent.mouseUp(root, { clientX: 505, clientY: 365 });
		} finally {
			own.remove();
		}
	});
});
