import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// Registers Platinum's sound pack, which the core default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { act, fireEvent, render } from "@/__tests__/test-utils";
import { windowsRecord } from "@/__tests__/windowsRecord";
import {
	type ClassicyAppearanceLayout,
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import {
	type ClassicyStoreSystemApp,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import type * as AppManagerUtils from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { ClassicyBalloonHelp } from "@/SystemFolder/SystemResources/BalloonHelp/ClassicyBalloonHelp";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { ClassicyWindowDragFeedbackContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowDragFeedback";
import { runClassicyWindowCommand } from "@/SystemFolder/SystemResources/Window/ClassicyWindowRegistry.internal";

const mockDispatch = vi.hoisted(() => vi.fn());
// The stored record's fields a test sets; the store is mocked, so a dispatch
// changes none of them.
const mockRecord = vi.hoisted(() => ({
	value: {} as {
		closed?: boolean;
		windowType?: string;
		position?: [number, number];
		size?: [number, number];
		collapsed?: boolean;
		focused?: boolean;
		resizing?: boolean;
		dragging?: boolean;
	},
	// Whether the window has a record: without one it has yet to register.
	exists: true,
	// Whether its app is in front.
	appFocused: true,
	// Whether its app is an extension, whose windows without menus float.
	appExtension: false,
	// Whether the window reads the real store, for the test that needs it.
	realStore: false,
}));

vi.mock(
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils",
	async (importOriginal) => {
		const actual = await importOriginal<typeof AppManagerUtils>();
		const mockState = () => ({
			System: {
				Manager: {
					Desktop: { doubleClickTitleToCollapse: true },
					Applications: {
						apps: {
							TestApp: {
								id: "TestApp",
								focused: mockRecord.appFocused,
								extension: mockRecord.appExtension,
								windows: mockRecord.exists
									? windowsRecord({
											id: "TestWindow",
											appId: "TestApp",
											collapsed: false,
											focused: false,
											dragging: false,
											moving: false,
											resizing: false,
											zoomed: false,
											closed: false,
											size: [350, 200] as [number, number],
											position: [110, 110] as [number, number],
											minimumSize: [0, 0] as [number, number],
											menuBar: [] as unknown[],
											default: false,
											...mockRecord.value,
										})
									: {},
							},
						},
					},
				},
			},
		});
		const mockStore = (selector: (state: unknown) => unknown) =>
			selector(mockState());
		// The real store's dispatch, noted as the mock's are.
		const realDispatch: typeof actual.dispatch = (action) => {
			mockDispatch(action);
			return actual.dispatch(action);
		};
		const useAppManager = (selector: (state: unknown) => unknown) => {
			const read = mockRecord.realStore ? actual.useAppManager : mockStore;
			return read(selector);
		};
		return {
			// Loading the real module makes the active package come from the
			// real store, which is asked for it by `getState`.
			useAppManager: Object.assign(useAppManager, {
				getState: actual.useAppManager.getState,
			}),
			useAppManagerDispatch: () =>
				mockRecord.realStore ? realDispatch : mockDispatch,
		};
	},
);

vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({ useSoundDispatch: () => vi.fn() }),
);

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

vi.mock("@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons", () => ({
	ClassicyIcons: { system: { files: { file: "file.png" } } },
}));

vi.mock(
	"@/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	() => ({}),
);

/** Registers a package drawn by `layout` as the active one. */
const registerLayout = (layout: ClassicyAppearanceLayout) => {
	resetClassicyAppearancePackagesForTests();
	registerClassicyAppearancePackage({
		id: "test-popup",
		name: "Pop-up",
		css: "",
		defaults: {
			...CLASSICY_CORE_DEFAULT_THEME,
			id: "test-popup-default",
			package: "test-popup",
		},
		layout,
	});
};

const POPUP_LAYOUT: ClassicyAppearanceLayout = {
	...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
	window: { ...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.window, popup: true },
};

type WindowProps = Partial<Parameters<typeof ClassicyWindow>[0]>;

const windowOf = ({ children, ...props }: WindowProps) => (
	<ClassicyWindow id="TestWindow" appId="TestApp" title="Test" {...props}>
		{children ?? <p>content</p>}
	</ClassicyWindow>
);

const renderWindow = (props: WindowProps = {}) => {
	const { rerender } = render(windowOf(props));
	return {
		// A modal is drawn in a portal, outside the render's container.
		root: () => document.querySelector(".classicyWindow") as HTMLElement,
		again: (next: WindowProps) => rerender(windowOf(next)),
	};
};

/** The kinds the window has sent with `ClassicyWindowOpen`, in order. */
const kindsSent = () =>
	mockDispatch.mock.calls
		.map(([action]) => action)
		.filter((action) => action.type === "ClassicyWindowOpen")
		.map((action) => action.window.windowType);

/** Has the window read the real store, with its app open and in front. */
const startRealStore = async () => {
	const { dispatch, useAppManager } = await vi.importActual<
		typeof AppManagerUtils
	>("@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils");
	mockRecord.realStore = true;
	const app: ClassicyStoreSystemApp = {
		id: "TestApp",
		name: "Test",
		icon: "",
		open: true,
		focused: true,
		windows: {},
	};
	useAppManager.setState(DefaultAppManagerState, true);
	useAppManager.setState((state) => {
		const manager = state.System.Manager;
		const apps = { ...manager.Applications.apps, TestApp: app };
		return {
			...state,
			System: {
				...state.System,
				Manager: {
					...manager,
					Applications: { ...manager.Applications, apps },
				},
			},
		};
	});
	act(() =>
		dispatch({
			type: "ClassicyDesktopChangeAppearancePackage",
			packageId: "test-popup",
		}),
	);
	return { dispatch, useAppManager };
};

beforeEach(() => {
	mockDispatch.mockClear();
	mockRecord.value = {};
	mockRecord.exists = true;
	mockRecord.appFocused = true;
	mockRecord.appExtension = false;
	mockRecord.realStore = false;
});
afterEach(() => resetClassicyAppearancePackagesForTests());

describe("ClassicyWindow's pop-up kind", () => {
	it("is a document window under a package without the key", () => {
		registerLayout(CLASSICY_DEFAULT_APPEARANCE_LAYOUT);
		const { root } = renderWindow({ windowType: "popup" });
		expect(root().classList.contains("classicyWindowDocument")).toBe(true);
		expect(root().classList.contains("classicyWindowPopup")).toBe(false);
		expect(kindsSent()).toEqual(["document"]);
	});

	it("has the pop-up class under a package with the key", () => {
		registerLayout(POPUP_LAYOUT);
		const { root } = renderWindow({ windowType: "popup" });
		expect(root().classList.contains("classicyWindowPopup")).toBe(true);
		expect(root().classList.contains("classicyWindowDocument")).toBe(false);
		expect(kindsSent()).toEqual(["popup"]);
	});

	it("ignores the pop-up kind on a modal window", () => {
		registerLayout(POPUP_LAYOUT);
		const { root } = renderWindow({ windowType: "popup", modal: true });
		expect(root().classList.contains("classicyWindowPopup")).toBe(false);
		expect(root().classList.contains("classicyWindowDocument")).toBe(true);
		expect(kindsSent()).toEqual(["document"]);
	});

	it("registers again when its kind changes", () => {
		registerLayout(POPUP_LAYOUT);
		mockRecord.value = { windowType: "popup" };
		const { again } = renderWindow({ windowType: "popup" });
		expect(kindsSent()).toEqual(["popup"]);
		again({ windowType: "document" });
		expect(kindsSent()).toEqual(["popup", "document"]);
		again({ windowType: "document" });
		expect(kindsSent()).toEqual(["popup", "document"]);
	});

	it("does not reopen a closed window when its kind changes", () => {
		registerLayout(POPUP_LAYOUT);
		mockRecord.value = { windowType: "popup", closed: true };
		const { again } = renderWindow({ windowType: "popup" });
		mockDispatch.mockClear();
		again({ windowType: "document" });
		expect(kindsSent()).toEqual([]);
		mockRecord.value = { windowType: "popup", closed: false };
		again({ windowType: "document" });
		expect(kindsSent()).toEqual(["document"]);
	});
});

// jsdom runs no layout: the desktop's box is stubbed as
// `ClassicyWindow.dragBounds.test.tsx` stubs it, 800 by 600 with a menu bar 20
// high, and each window's box is what `boxOf` gives.
const MENU_BAR_HEIGHT = 20;

let desktopSize: [number, number];
let desktop: HTMLElement;
let offsetParent: PropertyDescriptor | undefined;

/** Puts a desktop in the page, its corner at `at`. */
const stubDesktop = (
	boxOf: (win: HTMLElement) => DOMRect,
	at: [number, number] = [0, 0],
	// The box of a part of a window, where a test needs one.
	partOf?: (part: Element, win: HTMLElement) => DOMRect | undefined,
) => {
	desktopSize = [800, 600];
	desktop = document.createElement("div");
	desktop.id = "classicyDesktop";
	desktop.className = "classicyDesktop";
	desktop.style.setProperty("--menu-bar-height", `${MENU_BAR_HEIGHT}px`);
	Object.defineProperty(desktop, "clientWidth", {
		get: () => desktopSize[0],
	});
	Object.defineProperty(desktop, "clientHeight", {
		get: () => desktopSize[1],
	});
	document.body.append(desktop);
	vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
		function (this: Element) {
			if (this === desktop) return new DOMRect(...at, ...desktopSize);
			if (this.classList.contains("classicyWindow"))
				return boxOf(this as HTMLElement);
			const win = this.closest<HTMLElement>(".classicyWindow");
			return (win && partOf?.(this, win)) ?? new DOMRect(0, 0, 0, 0);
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
};
const removeDesktop = () => {
	if (offsetParent)
		Object.defineProperty(HTMLElement.prototype, "offsetParent", offsetParent);
	desktop.remove();
	vi.restoreAllMocks();
};

describe("a pop-up window's place", () => {
	beforeEach(() => {
		registerLayout(POPUP_LAYOUT);
		stubDesktop(() => new DOMRect(110, 110, 350, 200));
	});
	afterEach(removeDesktop);

	const renderPopup = (props: WindowProps = {}) => {
		const element = (next: WindowProps) =>
			windowOf({ windowType: "popup", ...next });
		const { rerender } = render(element(props), { container: desktop });
		return {
			root: () => desktop.querySelector(".classicyWindow") as HTMLElement,
			again: (next: WindowProps = props) => rerender(element(next)),
		};
	};

	it("rests on the desktop's bottom edge", () => {
		const { style } = renderPopup().root();
		expect(style.bottom).toBe("0px");
		expect(style.top).toBe("auto");
		expect(style.left).toBe("110px");
	});

	it.each([
		["at the right edge", 700, 800, "450px"],
		["at the left edge", -40, 800, "0px"],
		["at the left edge of a narrower desktop", 110, 300, "0px"],
	])("is held inside the desktop's width (%s)", (_, left, width, drawn) => {
		desktopSize = [width, 600];
		mockRecord.value = { position: [left, 110] };
		expect(renderPopup().root().style.left).toBe(drawn);
	});

	// jsdom adds up the lengths of a `calc()`, so the menu bar and the frame's
	// reach (0 where no sheet gives the window a frame) are one length here.
	it("keeps its top under the menu bar", () => {
		const { style } = renderPopup().root();
		expect(style.maxHeight).toBe(`calc(100% - ${MENU_BAR_HEIGHT}px)`);
		expect(style.maxWidth).toBe("none");
	});

	it("takes its frame off the height under the menu bar", () => {
		const { style } = renderPopup({ style: { padding: "4px" } }).root();
		expect(style.maxHeight).toBe(`calc(100% - ${MENU_BAR_HEIGHT + 8}px)`);
	});

	it("keeps its caps while it is resized", () => {
		// In front: a press on a window behind only brings it forward.
		mockRecord.value = { focused: true };
		const { root, again } = renderPopup();
		fireEvent.mouseDown(
			root().querySelector(".classicyWindowResizer") as HTMLElement,
		);
		mockRecord.value = { focused: true, resizing: true };
		again();
		expect(root().style.maxHeight).toBe(`calc(100% - ${MENU_BAR_HEIGHT}px)`);
		expect(root().style.maxWidth).toBe("none");
	});

	it("drops its height while it is closed", () => {
		mockRecord.value = { collapsed: true };
		const { style } = renderPopup().root();
		expect(style.height).toBe("");
		expect(style.bottom).toBe("0px");
		expect(style.top).toBe("auto");
	});

	it("counts the room for capped contents from the menu bar, not its stored top", () => {
		// 200 high at a stored top of 500: a document window is capped there.
		mockRecord.value = { position: [110, 500] };
		const noScroll = "classicyWindowNoScroll";
		const low = renderPopup({ scrollable: "whenCapped" });
		expect(low.root().classList.contains(noScroll)).toBe(true);
		low.again({ scrollable: "whenCapped", windowType: "document" });
		expect(low.root().classList.contains(noScroll)).toBe(false);
	});

	it("scrolls capped contents when it is higher than the room", () => {
		mockRecord.value = { size: [350, 590] };
		const { root } = renderPopup({ scrollable: "whenCapped" });
		expect(root().classList.contains("classicyWindowNoScroll")).toBe(false);
	});

	it("has no frame edge to drag", () => {
		const { root } = renderPopup();
		expect(root().querySelector(".classicyWindowFrameEdge")).toBeNull();
	});

	it("has no sizing border under a package whose frame sizes", () => {
		registerLayout({
			...POPUP_LAYOUT,
			window: { ...POPUP_LAYOUT.window, frameEdges: "resize" },
		});
		const { root, again } = renderPopup();
		const corners = () =>
			root().querySelectorAll(".classicyWindowFrameCorner").length;
		expect(corners()).toBe(0);
		expect(root().classList.contains("classicyWindowSizingBorder")).toBe(false);
		again({ windowType: "document" });
		expect(corners()).toBe(8);
		expect(root().classList.contains("classicyWindowSizingBorder")).toBe(true);
	});

	// The sheet says which parts of a pop-up window take presses.
	it("leaves its presses to the sheet in an extension's floating window", () => {
		mockRecord.appExtension = true;
		const { root, again } = renderPopup();
		expect(root().style.zIndex).toBe("1");
		expect(root().style.pointerEvents).toBe("");
		again({ windowType: "document" });
		expect(root().style.pointerEvents).toBe("auto");
	});

	it("stays on the bottom edge after it is placed", () => {
		mockRecord.exists = false;
		const { root } = renderPopup({ initialPosition: ["center", "center"] });
		// Placed by its laid-out frame: 350 wide, centered on 800.
		expect(root().style.left).toBe("225px");
		expect(root().style.top).toBe("auto");
		expect(root().style.bottom).toBe("0px");
	});

	it("draws no box in its bar", () => {
		const bar = renderPopup()
			.root()
			.querySelector(".classicyWindowTitleBar") as HTMLElement;
		expect(bar.querySelector("[data-classicy-control]")).toBeNull();
	});

	// Under such a package a document window draws the box it lacks too,
	// unavailable, and a "?" box over described content.
	it.each<[string, WindowProps, string]>([
		["Zoom", { zoomable: false }, "zoom"],
		["Collapse", { collapsable: false }, "collapse"],
		[
			"Help",
			{
				contextHelp: true,
				children: (
					<ClassicyBalloonHelp content="Names the file.">
						<span>Name</span>
					</ClassicyBalloonHelp>
				),
			},
			"help",
		],
	])("draws no unavailable or extra box (%s)", (_, props, box) => {
		registerLayout({
			...POPUP_LAYOUT,
			window: { ...POPUP_LAYOUT.window, zoom: "maximize" },
			balloonHelp: { contextHelp: "whatsThis" },
		});
		const { root, again } = renderPopup(props);
		expect(root().querySelector("[data-classicy-control]")).toBeNull();
		again({ ...props, windowType: "document" });
		expect(
			root().querySelector(`[data-classicy-control="${box}"]`),
		).not.toBeNull();
	});

	it("places a document window as before", () => {
		const { style } = renderPopup({ windowType: "document" }).root();
		expect(style.top).toBe("110px");
		expect(style.bottom).toBe("");
	});
});

describe("opening and closing a pop-up window", () => {
	beforeEach(() => registerLayout(POPUP_LAYOUT));

	/** The windows opened and closed to their tabs so far, in order. */
	const toggles = () =>
		mockDispatch.mock.calls
			.map(([action]) => action)
			.filter((action) =>
				["ClassicyWindowCollapse", "ClassicyWindowExpand"].includes(
					action.type,
				),
			)
			.map((action) => [action.type, action.window.id]);
	const OPENED = ["ClassicyWindowExpand", "TestWindow"];
	const CLOSED = ["ClassicyWindowCollapse", "TestWindow"];

	/** A pop-up window whose record holds `record`, and its tab. */
	const renderPopup = (
		record: typeof mockRecord.value,
		props: WindowProps = {},
	) => {
		mockRecord.value = record;
		const rendered = renderWindow({ windowType: "popup", ...props });
		return {
			again: (next: WindowProps = {}) =>
				rendered.again({ windowType: "popup", ...props, ...next }),
			tab: rendered.root().querySelector(".classicyWindowTitle") as HTMLElement,
		};
	};
	const press = (tab: HTMLElement, init: MouseEventInit = {}) => {
		fireEvent.mouseDown(tab, init);
		fireEvent.mouseUp(tab, init);
	};

	it("opens a closed pop-up window at a click on its tab", () => {
		press(renderPopup({ collapsed: true }).tab);
		expect(toggles()).toEqual([OPENED]);
	});

	it("closes an open one at a click on its tab", () => {
		press(renderPopup({ collapsed: false, focused: true }).tab);
		expect(toggles()).toEqual([CLOSED]);
	});

	it.each([
		["opens", { collapsed: true }, OPENED],
		["closes", { collapsed: false, focused: true }, CLOSED],
	])("opens and closes whatever collapsable says (%s)", (_, record, expected) => {
		press(renderPopup(record, { collapsable: false }).tab);
		expect(toggles()).toEqual([expected]);
	});

	it("does not toggle after a drag of the tab", () => {
		const { tab } = renderPopup({ collapsed: true });
		fireEvent.mouseDown(tab, { clientX: 150, clientY: 590 });
		fireEvent.mouseMove(tab, { clientX: 170, clientY: 590, buttons: 1 });
		fireEvent.mouseUp(tab, { clientX: 170, clientY: 590 });
		expect(toggles()).toEqual([]);
	});

	it("does not toggle at a press of another button", () => {
		const { tab } = renderPopup({ collapsed: true });
		press(tab, { button: 2 });
		press(tab, { ctrlKey: true });
		expect(toggles()).toEqual([]);
	});

	it("does not toggle at a press that ends off the tab", () => {
		const { tab } = renderPopup({ collapsed: false, focused: true });
		fireEvent.mouseDown(tab);
		fireEvent.mouseUp(
			document.querySelector(".classicyWindowContents") as HTMLElement,
		);
		// Nor does the next release on it, which has no press of its own.
		fireEvent.mouseUp(tab);
		expect(toggles()).toEqual([]);
	});

	it("does not toggle at a press let go outside the window", () => {
		const { tab } = renderPopup({ collapsed: true });
		fireEvent.mouseDown(tab);
		fireEvent.mouseUp(document.body);
		fireEvent.mouseUp(tab);
		expect(toggles()).toEqual([]);
	});

	it("does not toggle at the release of a press Escape canceled", () => {
		registerLayout({ ...POPUP_LAYOUT, input: { escapeCancels: true } });
		const { tab } = renderPopup({ collapsed: true });
		fireEvent.mouseDown(tab);
		fireEvent.keyDown(document.body, { key: "Escape" });
		fireEvent.mouseUp(tab);
		expect(toggles()).toEqual([]);
	});

	it("does nothing more at a double click", () => {
		const { tab } = renderPopup({ collapsed: true });
		fireEvent.dblClick(tab);
		expect(toggles()).toEqual([]);
	});

	it.each([
		["opens", { collapsed: true }],
		["closes", { collapsed: false, focused: true }],
	])("keeps a double click's second press from what its first click uncovers (%s)", (_, record) => {
		const { tab } = renderPopup(record);
		const uncovered = document.createElement("div");
		document.body.append(uncovered);
		const heard: string[] = [];
		const types = ["pointerdown", "mousedown", "mouseup", "click", "dblclick"];
		for (const type of types)
			uncovered.addEventListener(type, () => heard.push(type));
		const at = { clientX: 150, clientY: 590 };
		press(tab, { ...at, detail: 1 });
		for (const type of types)
			fireEvent(
				uncovered,
				new MouseEvent(type, { ...at, detail: 2, bubbles: true }),
			);
		expect(heard).toEqual([]);
		// The next press is the page's again.
		fireEvent.mouseDown(uncovered, { ...at, detail: 1 });
		fireEvent.mouseDown(uncovered, { ...at, detail: 2 });
		uncovered.remove();
		expect(heard).toEqual(["mousedown", "mousedown"]);
		expect(toggles()).toHaveLength(1);
	});

	it("does not toggle a document window at a click on its title", () => {
		press(
			renderPopup(
				{ collapsed: false, focused: true },
				{ windowType: "document" },
			).tab,
		);
		expect(toggles()).toEqual([]);
	});

	it.each([
		[
			"another window in front",
			() => {
				mockRecord.value = { collapsed: false, focused: false };
			},
		],
		[
			"another app in front",
			() => {
				mockRecord.appFocused = false;
			},
		],
	])("closes when it is no longer in front (%s)", (_, leaveFront) => {
		const { again } = renderPopup({ collapsed: false, focused: true });
		expect(toggles()).toEqual([]);
		leaveFront();
		again();
		expect(toggles()).toEqual([CLOSED]);
	});

	it("closes one found open and not in front", () => {
		renderPopup({ collapsed: false, focused: false });
		expect(toggles()).toEqual([CLOSED]);
	});

	it("does not close a window that has no record yet", () => {
		mockRecord.exists = false;
		renderPopup({});
		expect(kindsSent()).toEqual(["popup"]);
		expect(toggles()).toEqual([]);
	});

	it("does not close a window that is closed", () => {
		// Rendered bare: a closed window draws no tab.
		mockRecord.value = { closed: true, collapsed: false, focused: false };
		renderWindow({ windowType: "popup" });
		expect(kindsSent()).toEqual(["popup"]);
		expect(toggles()).toEqual([]);
	});

	it("waits for the end of a move to close", () => {
		const { tab, again } = renderPopup({ collapsed: false, focused: true });
		fireEvent.mouseDown(tab, { clientX: 150, clientY: 590 });
		fireEvent.mouseMove(tab, { clientX: 170, clientY: 590, buttons: 1 });
		mockRecord.value = { collapsed: false, focused: false, dragging: true };
		again();
		expect(toggles()).toEqual([]);
		// The pointer is lost: the move ends and does nothing itself (let go,
		// a tab dragged across closes its window).
		fireEvent.blur(window);
		mockRecord.value = { collapsed: false, focused: false, dragging: false };
		again();
		expect(toggles()).toEqual([CLOSED]);
	});

	it("stays open while it is in front", () => {
		const { again } = renderPopup({ collapsed: false, focused: true });
		again();
		expect(toggles()).toEqual([]);
	});

	it("leaves a document window open when it loses the front", () => {
		const { again } = renderPopup(
			{ collapsed: false, focused: true },
			{ windowType: "document" },
		);
		mockRecord.value = { collapsed: false, focused: false };
		again();
		expect(toggles()).toEqual([]);
	});

	it("opens a new pop-up window open", async () => {
		const { useAppManager } = await startRealStore();
		const { root } = renderWindow({ windowType: "popup" });
		const record = getAppWindow(
			useAppManager.getState().System.Manager.Applications.apps.TestApp,
			"TestWindow",
		);
		expect(root().classList.contains("classicyWindowPopup")).toBe(true);
		expect(record?.focused).toBe(true);
		expect(record?.collapsed).toBe(false);
	});
});

describe("resizing a pop-up window", () => {
	// The record the window opens with, and where its desktop is in the page.
	const PLACE: [number, number] = [110, 110];
	const SIZE: [number, number] = [350, 200];
	const DESKTOP: [number, number] = [120, 90];
	const OUTLINE_LAYOUT: ClassicyAppearanceLayout = {
		...POPUP_LAYOUT,
		window: { ...POPUP_LAYOUT.window, dragFeedback: "outline" },
	};
	type Corner = "top-left" | "top-right";
	// Where each grow box is drawn, counted from the desktop's corner: below
	// the bar (20 high), at the window's sides. The window's top is 400.
	const GRIP: Record<Corner, [number, number]> = {
		"top-left": [118, 428],
		"top-right": [452, 428],
	};
	let store: Awaited<ReturnType<typeof startRealStore>>["useAppManager"];

	beforeEach(() => {
		registerLayout(POPUP_LAYOUT);
		// Each window's box, by its inline style: a pop-up window's bottom edge
		// is the desktop's.
		stubDesktop(({ classList, style }) => {
			const [left, top, width, height] = [
				style.left,
				style.top,
				style.width,
				style.height,
			].map((v) => Number.parseFloat(v) || 0);
			return new DOMRect(
				DESKTOP[0] + left,
				DESKTOP[1] +
					(classList.contains("classicyWindowPopup")
						? desktopSize[1] - height
						: top),
				width,
				height,
			);
		}, DESKTOP);
	});
	afterEach(removeDesktop);

	const root = () => desktop.querySelector(".classicyWindow") as HTMLElement;
	const growBoxes = () => [
		...root().querySelectorAll<HTMLElement>(".classicyWindowResizer"),
	];
	const growBox = (corner: Corner) =>
		growBoxes().find((el) => el.dataset.classicyCorner === corner) as Element;
	const renderPopup = async (
		layout: ClassicyAppearanceLayout = POPUP_LAYOUT,
		initialPosition = PLACE,
		props: WindowProps = {},
	) => {
		registerLayout(layout);
		({ useAppManager: store } = await startRealStore());
		render(
			windowOf({
				windowType: "popup",
				initialPosition,
				initialSize: SIZE,
				...props,
			}),
			{ container: desktop },
		);
	};
	const stored = () => {
		const record = getAppWindow(
			store.getState().System.Manager.Applications.apps.TestApp,
			"TestWindow",
		);
		return { position: record?.position, size: record?.size };
	};
	const drawnSize = () => [root().style.width, root().style.height];
	/** The pointer at a grip's middle, `by` from it. */
	const at = (corner: Corner, by: [number, number] = [0, 0]) => ({
		clientX: DESKTOP[0] + GRIP[corner][0] + by[0],
		clientY: DESKTOP[1] + GRIP[corner][1] + by[1],
	});
	const press = (corner: Corner) =>
		fireEvent.mouseDown(growBox(corner), at(corner));
	const drag = (corner: Corner, by: [number, number]) => {
		press(corner);
		fireEvent.mouseMove(document.body, at(corner, by));
		fireEvent.mouseUp(document.body, at(corner, by));
	};

	it("has a grow box in each top corner", () => {
		const boxes = [
			...renderWindow({ windowType: "popup" })
				.root()
				.querySelectorAll<HTMLElement>(".classicyWindowResizer"),
		];
		expect(boxes.map((el) => el.getAttribute("data-classicy-corner"))).toEqual([
			"top-left",
			"top-right",
		]);
	});

	it("has none while closed", () => {
		mockRecord.value = { collapsed: true };
		const { root: closed } = renderWindow({ windowType: "popup" });
		expect(closed().querySelector(".classicyWindowResizer")).toBeNull();
	});

	it("has none when it cannot be resized", () => {
		const { root: fixed } = renderWindow({
			windowType: "popup",
			resizable: false,
		});
		expect(fixed().querySelector(".classicyWindowResizer")).toBeNull();
	});

	it("grows from the top right corner", async () => {
		await renderPopup();
		expect(stored()).toEqual({ position: PLACE, size: SIZE });
		drag("top-right", [40, -30]);
		expect(stored()).toEqual({ position: [110, 110], size: [390, 230] });
	});

	it("grows from the top left corner", async () => {
		await renderPopup();
		drag("top-left", [-40, -30]);
		expect(stored()).toEqual({ position: [70, 110], size: [390, 230] });
		expect(root().style.left).toBe("70px");
	});

	// A converted scheme sets `resizeOffset: "grab"`: the offset is the
	// pressed corner's, not the layout's grow box corner's.
	it.each<[Corner, [number, number], [number, number]]>([
		["top-left", [-40, -30], [70, 110]],
		["top-right", [40, -30], [110, 110]],
	])("grows from the %s corner under resizeOffset grab", async (corner, by, position) => {
		await renderPopup({
			...POPUP_LAYOUT,
			window: { ...POPUP_LAYOUT.window, resizeOffset: "grab" },
		});
		press(corner);
		fireEvent.mouseMove(document.body, at(corner));
		expect(drawnSize()).toEqual(["350px", "200px"]);
		fireEvent.mouseMove(document.body, at(corner, by));
		fireEvent.mouseUp(document.body, at(corner, by));
		expect(stored()).toEqual({ position, size: [390, 230] });
	});

	// Let go over the window, the release is the window's own handler's.
	it("stores the same when it is let go over the window", async () => {
		await renderPopup();
		press("top-left");
		fireEvent.mouseMove(document.body, at("top-left", [-40, -30]));
		fireEvent.mouseUp(growBox("top-left"), at("top-left", [-40, -30]));
		expect(stored()).toEqual({ position: [70, 110], size: [390, 230] });
	});

	it("keeps the stored top from the press on", async () => {
		await renderPopup();
		press("top-left");
		expect(stored().position).toEqual([110, 110]);
	});

	it.each<Corner>([
		"top-left",
		"top-right",
	])("does not jump at the first move (%s)", async (corner) => {
		await renderPopup();
		press(corner);
		fireEvent.mouseMove(document.body, at(corner));
		expect(drawnSize()).toEqual(["350px", "200px"]);
		expect(root().style.left).toBe("110px");
	});

	it("stays on the bottom edge while it is resized", async () => {
		await renderPopup();
		press("top-left");
		fireEvent.mouseMove(document.body, at("top-left", [-40, -30]));
		expect(drawnSize()).toEqual(["390px", "230px"]);
		expect(root().style.top).toBe("auto");
		fireEvent.mouseUp(document.body, at("top-left", [-40, -30]));
		expect(root().style.top).toBe("auto");
	});

	it("stays on the bottom edge while the keyboard sizes it", async () => {
		await renderPopup();
		let started = false;
		act(() => {
			started = runClassicyWindowCommand("TestApp", "TestWindow", {
				type: "size",
			});
		});
		expect(started).toBe(true);
		// The first arrow picks the edge, the second moves it by 8.
		fireEvent.keyDown(document.body, { key: "ArrowRight" });
		fireEvent.keyDown(document.body, { key: "ArrowRight" });
		expect(drawnSize()).toEqual(["358px", "200px"]);
		expect(root().style.top).toBe("auto");
		fireEvent.keyDown(document.body, { key: "Enter" });
		expect(root().style.top).toBe("auto");
		expect(stored()).toEqual({ position: [110, 110], size: [358, 200] });
	});

	it.each<[Corner, [number, number], [number, number], string]>([
		["top-left", [-40, -30], [70, 110], "0px"],
		["top-right", [40, -30], [110, 110], "369px"],
	])("draws the grow image from the pressed corner (%s)", async (corner, by, position, boxLeft) => {
		await renderPopup(OUTLINE_LAYOUT);
		// The window is 350 by 200 at (110, 400), its contents under a bar 20
		// high, its grow boxes 21 square.
		const contents = root().querySelector(".classicyWindowContents") as Element;
		contents.getBoundingClientRect = () =>
			new DOMRect(DESKTOP[0] + 110, DESKTOP[1] + 420, 350, 180);
		for (const box of growBoxes())
			box.getBoundingClientRect = () =>
				new DOMRect(
					DESKTOP[0] + (box === growBox("top-left") ? 110 : 439),
					DESKTOP[1] + 420,
					21,
					21,
				);
		press(corner);
		fireEvent.mouseMove(document.body, at(corner, by));
		const image = desktop.querySelector<HTMLElement>(
			'[data-classicy-part="grow-outline"]',
		);
		const { left, top, width, height } = image?.style ?? {};
		// The window's bottom edge stays at 600: its top is 370.
		expect([left, top, width, height]).toEqual([
			`${position[0]}px`,
			"370px",
			"390px",
			"230px",
		]);
		// Its grow box is in the pressed corner of its content region.
		const box = image?.querySelector<HTMLElement>(
			'[data-classicy-part="grow-outline-grow-box"]',
		)?.style;
		expect([box?.left, box?.top, box?.width, box?.height]).toEqual([
			boxLeft,
			"20px",
			"21px",
			"21px",
		]);
		expect(drawnSize()).toEqual(["350px", "200px"]);
		fireEvent.mouseUp(document.body, at(corner, by));
		expect(stored()).toEqual({ position, size: [390, 230] });
		expect(root().style.top).toBe("auto");
	});

	// The shadow under the frame is under the desktop's edge, so it takes
	// nothing off the height: the resize stores what the cap draws.
	it.each([
		["live", POPUP_LAYOUT],
		["outline", OUTLINE_LAYOUT],
	])("stores the height its cap draws at the menu bar (%s feedback)", async (_, layout) => {
		await renderPopup(layout, PLACE, {
			scrollable: "whenCapped",
			style: { padding: "4px", boxShadow: "1px 1px 0 black" },
		});
		drag("top-right", [0, -1000]);
		// 600 less the menu bar's 20 and the frame's 8.
		expect(stored().size?.[1]).toBe(572);
		expect(root().style.maxHeight).toBe("calc(100% - 28px)");
		expect(root().classList.contains("classicyWindowNoScroll")).toBe(true);
	});

	// Under the outline feedback the window is drawn at its old width until
	// the release, and its left is held by the width it is drawn at.
	it("takes its new left when it shrinks at the desktop's right edge", async () => {
		vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
			function (this: HTMLElement) {
				return Number.parseFloat(this.style.width) || 0;
			},
		);
		await renderPopup(OUTLINE_LAYOUT, [440, 110]);
		expect(root().style.left).toBe("440px");
		fireEvent.mouseDown(growBox("top-left"), at("top-left", [330, 0]));
		fireEvent.mouseMove(document.body, at("top-left", [370, 0]));
		fireEvent.mouseUp(document.body, at("top-left", [370, 0]));
		expect(stored()).toEqual({ position: [480, 110], size: [310, 200] });
		expect(drawnSize()).toEqual(["310px", "200px"]);
		expect(root().style.left).toBe("480px");
	});

	it("keeps a document window's one grow box", () => {
		const { root: document_ } = renderWindow({ windowType: "document" });
		const boxes = document_().querySelectorAll(".classicyWindowResizer");
		expect(boxes).toHaveLength(1);
		expect(boxes[0].hasAttribute("data-classicy-corner")).toBe(false);
	});
});

describe("dragging a pop-up window's tab", () => {
	// Closed, its tab on the desktop's bottom edge; open, 200 high above it.
	const CLOSED = { collapsed: true };
	const OUTLINE_LAYOUT: ClassicyAppearanceLayout = {
		...POPUP_LAYOUT,
		window: { ...POPUP_LAYOUT.window, dragFeedback: "outline" },
	};
	// The parts of a window's bar, each with its left in the window and its
	// width: a pop-up window's tab, and a document window's title area, which
	// is as wide as the bar, with an icon and a title that span 120.
	const PARTS: Record<"popup" | "document", [string, number, number][]> = {
		popup: [["classicyWindowTitle", 20, 120]],
		document: [
			["classicyWindowTitle", 2, 196],
			["classicyWindowIcon", 40, 16],
			["classicyWindowTitleText", 60, 100],
		],
	};
	let store: Awaited<ReturnType<typeof startRealStore>>["useAppManager"];

	// Where the desktop is in the page, and how large it is drawn.
	let view: { at: [number, number]; scale: number };
	const inPage = (box: DOMRect) =>
		new DOMRect(
			view.at[0] + box.left * view.scale,
			view.at[1] + box.top * view.scale,
			box.width * view.scale,
			box.height * view.scale,
		);

	// A window's box by its inline style: at its own top when it has one, else
	// on the desktop's bottom edge. One without a height of its own is 200 high
	// and its header; an open pop-up window's is held by its smallest and
	// greatest heights.
	const HEADER_HEIGHT = 22;
	const boxOf = (win: HTMLElement) => {
		const { classList, style } = win;
		const header = win.querySelector<HTMLElement>(
			":scope > .classicyWindowHeader",
		);
		const headerHeight =
			header && header.style.display !== "none" ? HEADER_HEIGHT : 0;
		let height = classList.contains("collapsed")
			? 19
			: Number.parseFloat(style.height) || 200 + headerHeight;
		if (
			classList.contains("classicyWindowPopup") &&
			!classList.contains("collapsed")
		) {
			const reserve = /^calc\(100% - ([\d.]+)px\)$/.exec(style.maxHeight);
			height = Math.max(
				Number.parseFloat(style.minHeight) || 0,
				Math.min(height, desktopSize[1] - Number(reserve?.[1] ?? 0)),
			);
		}
		const top = Number.parseFloat(style.top);
		return new DOMRect(
			Number.parseFloat(style.left) || 0,
			Number.isNaN(top) ? desktopSize[1] - height : top,
			200,
			height,
		);
	};
	beforeEach(() => {
		view = { at: [0, 0], scale: 1 };
		stubDesktop(
			(win) => inPage(boxOf(win)),
			[0, 0],
			(part, win) => {
				const { left, top } = boxOf(win);
				const across = PARTS[
					win.classList.contains("classicyWindowPopup") ? "popup" : "document"
				].find(([name]) => part.classList.contains(name));
				if (!across) return undefined;
				const [, inset, width] = across;
				return inPage(new DOMRect(left + inset, top, width, 19));
			},
		);
		vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(200);
	});
	afterEach(removeDesktop);

	const root = () => desktop.querySelector(".classicyWindow") as HTMLElement;
	const tab = () => root().querySelector(".classicyWindowTitle") as HTMLElement;
	const drawn = () => {
		const { left, top, width, height } = root().getBoundingClientRect();
		return [left, top, width, height];
	};
	const record = () =>
		getAppWindow(
			store.getState().System.Manager.Applications.apps.TestApp,
			"TestWindow",
		);

	/** A pop-up window 200 by 200 stored at (110, 110), closed or open. */
	const renderPopup = async (
		{ collapsed }: { collapsed: boolean },
		props: WindowProps = {},
		layout: ClassicyAppearanceLayout = POPUP_LAYOUT,
	) => {
		registerLayout(layout);
		const real = await startRealStore();
		store = real.useAppManager;
		render(
			<ClassicyWindowDragFeedbackContext.Provider
				value={layout.window.dragFeedback}
			>
				{windowOf({
					windowType: "popup",
					initialSize: [200, 200],
					minimumSize: [0, 150],
					...props,
				})}
			</ClassicyWindowDragFeedbackContext.Provider>,
			{ container: desktop },
		);
		if (collapsed)
			act(() => {
				real.dispatch({
					type: "ClassicyWindowCollapse",
					app: { id: "TestApp" },
					window: { id: "TestWindow" },
				});
			});
		mockDispatch.mockClear();
	};
	const press = (x: number, y: number) =>
		fireEvent.mouseDown(tab(), { clientX: x, clientY: y });
	const moveTo = (x: number, y: number) =>
		fireEvent.mouseMove(document.body, { clientX: x, clientY: y, buttons: 1 });
	const release = (x: number, y: number) =>
		fireEvent.mouseUp(document.body, { clientX: x, clientY: y });
	const drag = (from: [number, number], to: [number, number]) => {
		press(...from);
		moveTo(...to);
		release(...to);
	};
	const click = () => {
		fireEvent.mouseDown(tab());
		fireEvent.mouseUp(tab());
	};

	const sent = (type: string) =>
		mockDispatch.mock.calls
			.map(([action]) => action)
			.filter((action) => action.type === type);
	/** What the gesture opened and closed, in order. */
	const toggles = () =>
		mockDispatch.mock.calls
			.map(([action]) => action.type)
			.filter((type) =>
				["ClassicyWindowCollapse", "ClassicyWindowExpand"].includes(type),
			);
	/** The place of the `ClassicyWindowMove` that ended the gesture. */
	const endedAt = () => {
		const last = sent("ClassicyWindowMove").at(-1);
		expect(last?.moving).toBe(false);
		return last?.position;
	};
	const OPENED = "ClassicyWindowExpand";
	const COLLAPSED = "ClassicyWindowCollapse";
	const part = (name: string) => {
		const el = desktop.querySelector<HTMLElement>(
			`[data-classicy-part="${name}"]`,
		);
		if (!el || el.hidden) return null;
		const { left, top, width, height } = el.style;
		return [left, top, width, height].map((v) => Number.parseFloat(v));
	};
	const outline = () => [part("drag-outline"), part("drag-outline-tab")];

	it("slides a closed tab along the edge", async () => {
		const onPopupChange = vi.fn();
		await renderPopup(CLOSED, { onPopupChange });
		expect(drawn()).toEqual([110, 581, 200, 19]);
		drag([150, 590], [250, 585]);
		expect(endedAt()).toEqual([210, 110]);
		expect(toggles()).toEqual([]);
		expect(onPopupChange).not.toHaveBeenCalled();
		expect(drawn()).toEqual([210, 581, 200, 19]);
	});

	it("holds a slid tab on the desktop", async () => {
		await renderPopup(CLOSED);
		drag([150, 590], [790, 590]);
		expect(endedAt()).toEqual([656, 110]);
		// Closed, it is held by its tab; open, by its whole width.
		expect(tab().getBoundingClientRect().right).toBe(796);
		click();
		expect(drawn()).toEqual([600, 400, 200, 200]);
		expect(record()?.position).toEqual([656, 110]);
	});

	it("opens a lifted tab at the height it was lifted to", async () => {
		await renderPopup(CLOSED);
		drag([150, 590], [150, 500]);
		expect(endedAt()).toEqual([110, 110]);
		expect(toggles()).toEqual([OPENED]);
		expect(root().style.height).toBe("109px");
		// Under the window's own minimum, which is for its full height.
		expect(root().style.minHeight).toBe("0px");
		expect(tab().getBoundingClientRect().top).toBe(491);
		expect(record()?.size).toEqual([200, 200]);
	});

	it("opens at its full height again after it closes", async () => {
		await renderPopup(CLOSED);
		drag([150, 590], [150, 500]);
		click();
		expect(record()?.collapsed).toBe(true);
		click();
		expect(record()?.collapsed).toBe(false);
		expect(root().style.height).toBe("200px");
		expect(root().style.minHeight).toBe("150px");
	});

	it("drops its docked height when it is resized", async () => {
		await renderPopup({ collapsed: false });
		drag([150, 410], [150, 440]);
		expect(root().style.height).toBe("170px");
		fireEvent.mouseDown(
			root().querySelector(".classicyWindowResizer") as HTMLElement,
			{ clientX: 120, clientY: 455 },
		);
		moveTo(120, 445);
		release(120, 445);
		expect(record()?.size).toEqual([200, 180]);
		expect(root().style.height).toBe("180px");
		expect(root().style.minHeight).toBe("150px");
	});

	it.each([
		1, 1.5,
	])("stays lowered at a press on a corner that does not move (scale %f)", async (scale) => {
		await renderPopup({ collapsed: false });
		act(() => {
			store.setState((state) => {
				const next = structuredClone(state);
				next.System.Manager.Desktop.uiScale = scale;
				return next;
			});
		});
		view = { at: [0, 0], scale };
		const onScreen = ([x, y]: [number, number]): [number, number] => [
			x * scale,
			y * scale,
		];
		drag(onScreen([150, 410]), onScreen([150, 440]));
		expect(root().style.height).toBe("170px");
		const [clientX, clientY] = onScreen([120, 455]);
		fireEvent.mouseDown(
			root().querySelector(".classicyWindowResizer") as HTMLElement,
			{ clientX, clientY },
		);
		release(clientX, clientY);
		expect(record()?.size).toEqual([200, 170]);
		expect(root().style.height).toBe("170px");
	});

	it("drops its docked height when its kind changes", async () => {
		await renderPopup({ collapsed: false });
		drag([150, 410], [150, 440]);
		act(() => {
			registerLayout(CLASSICY_DEFAULT_APPEARANCE_LAYOUT);
		});
		expect(root().classList.contains("classicyWindowDocument")).toBe(true);
		expect(root().style.height).toBe("200px");
		act(() => {
			registerLayout(POPUP_LAYOUT);
		});
		expect(root().classList.contains("classicyWindowPopup")).toBe(true);
		expect(root().style.height).toBe("200px");
	});

	it.each([
		[500, "110px"],
		[590, "20px"],
	])("lowers an open window (let go at %i)", async (y, height) => {
		const onPopupChange = vi.fn();
		await renderPopup({ collapsed: false }, { onPopupChange });
		drag([150, 410], [150, y]);
		expect(root().style.height).toBe(height);
		expect(toggles()).toEqual([]);
		expect(endedAt()).toEqual([110, 110]);
		expect(onPopupChange).not.toHaveBeenCalled();
	});

	it("closes an open window lowered to its closed place", async () => {
		await renderPopup({ collapsed: false });
		drag([150, 410], [150, 591]);
		expect(toggles()).toEqual([COLLAPSED]);
		expect(endedAt()).toEqual([110, 110]);
	});

	it("closes an open window whose tab is dragged across", async () => {
		await renderPopup({ collapsed: false });
		drag([150, 410], [220, 410]);
		expect(endedAt()).toEqual([110, 110]);
		expect(toggles()).toEqual([COLLAPSED]);
	});

	it("comes off at its full height when its app allows it", async () => {
		const onPopupChange = vi.fn();
		await renderPopup(CLOSED, { onPopupChange });
		drag([150, 590], [250, 250]);
		expect(onPopupChange.mock.calls).toEqual([[false]]);
		expect(toggles()).toEqual([OPENED]);
		expect(endedAt()).toEqual([210, 241]);
		expect(root().style.height).toBe("200px");
	});

	it("comes off an open window at the first pixel up", async () => {
		const onPopupChange = vi.fn();
		await renderPopup({ collapsed: false }, { onPopupChange });
		drag([150, 410], [150, 409]);
		expect(onPopupChange.mock.calls).toEqual([[false]]);
		expect(toggles()).toEqual([]);
		expect(endedAt()).toEqual([110, 399]);
	});

	it("comes off a lowered window at its full height, not the lowered one", async () => {
		const onPopupChange = vi.fn();
		await renderPopup({ collapsed: false }, { onPopupChange });
		drag([150, 410], [150, 460]);
		expect(root().style.height).toBe("150px");
		drag([150, 460], [150, 411]);
		expect(onPopupChange).not.toHaveBeenCalled();
		expect(root().style.height).toBe("199px");
		drag([150, 411], [150, 410]);
		expect(onPopupChange.mock.calls).toEqual([[false]]);
		expect(endedAt()).toEqual([110, 400]);
	});

	it("is a document window at its full size once its app changes the kind", async () => {
		const Host = () => {
			const [popup, setPopup] = useState(true);
			return windowOf({
				windowType: popup ? "popup" : "document",
				initialSize: [200, 200],
				onPopupChange: setPopup,
			});
		};
		registerLayout(POPUP_LAYOUT);
		({ useAppManager: store } = await startRealStore());
		render(<Host />, { container: desktop });
		drag([150, 410], [250, 300]);
		expect(root().classList.contains("classicyWindowDocument")).toBe(true);
		expect(drawn()).toEqual([210, 290, 200, 200]);
		// Its size is capped from the desktop's top left, not from its place.
		expect(root().style.maxHeight).toMatch(/^calc\(100% - 20px - 0px - /);
		expect(record()).toMatchObject({
			position: [210, 290],
			windowType: "document",
			collapsed: false,
		});
	});

	it("stops at its full height without the handler", async () => {
		await renderPopup(CLOSED);
		drag([150, 590], [250, 250]);
		expect(endedAt()).toEqual([110, 110]);
		expect(toggles()).toEqual([OPENED]);
		expect(root().style.height).toBe("200px");
		expect(root().style.minHeight).toBe("150px");
	});

	it("docks again when it comes back to the band", async () => {
		const onPopupChange = vi.fn();
		await renderPopup({ collapsed: false }, { onPopupChange });
		press(150, 410);
		moveTo(150, 300);
		moveTo(250, 580);
		release(250, 580);
		expect(onPopupChange).not.toHaveBeenCalled();
		expect(endedAt()).toEqual([210, 110]);
		expect(root().style.height).toBe("30px");
	});

	it.each([
		["opens a closed tab", true, 590, OPENED],
		["closes an open window", false, 410, COLLAPSED],
	])("counts a release outside the bounds as a click (%s)", async (_, collapsed, y, toggled) => {
		const onPopupChange = vi.fn();
		await renderPopup({ collapsed }, { onPopupChange });
		drag([150, y], [798, 300]);
		expect(toggles()).toEqual([toggled]);
		expect(endedAt()).toEqual([110, 110]);
		expect(onPopupChange).not.toHaveBeenCalled();
	});

	it("keeps its place when the pointer is lost", async () => {
		const onPopupChange = vi.fn();
		await renderPopup(CLOSED, { onPopupChange });
		press(150, 590);
		moveTo(250, 250);
		fireEvent.blur(window);
		expect(toggles()).toEqual([]);
		expect(onPopupChange).not.toHaveBeenCalled();
		expect(endedAt()).toEqual([110, 110]);
		expect(drawn()).toEqual([110, 581, 200, 19]);
	});

	it.each([
		["live", POPUP_LAYOUT],
		["outline", OUTLINE_LAYOUT],
	])("is back as it was after Escape (%s feedback)", async (_, layout) => {
		await renderPopup(
			{ collapsed: false },
			{},
			{
				...layout,
				input: { escapeCancels: true },
			},
		);
		press(150, 410);
		moveTo(150, 500);
		fireEvent.keyDown(document.body, { key: "Escape" });
		expect(root().style.height).toBe("200px");
		expect(endedAt()).toEqual([110, 110]);
		expect(desktop.querySelector(".classicyWindowOutlines")).toBeNull();
		release(150, 500);
		expect(root().style.height).toBe("200px");
		expect(toggles()).toEqual([]);
	});

	it("stores its own left, not the one it is held at", async () => {
		await renderPopup({ collapsed: false }, { initialPosition: [110, 110] });
		act(() => {
			store.setState((state) => {
				const next = structuredClone(state);
				const win = getAppWindow(
					next.System.Manager.Applications.apps.TestApp,
					"TestWindow",
				);
				if (win) win.position = [656, 110];
				return next;
			});
		});
		expect(root().style.left).toBe("600px");
		drag([640, 410], [640, 500]);
		expect(endedAt()).toEqual([656, 110]);
		expect(root().style.left).toBe("600px");
	});

	it("does not move its tab by another button", async () => {
		await renderPopup({ collapsed: false });
		for (const init of [{ button: 2 }, { ctrlKey: true }]) {
			fireEvent.mouseDown(tab(), { clientX: 150, clientY: 410, ...init });
			moveTo(150, 500);
			release(150, 500);
		}
		expect(root().style.height).toBe("200px");
		expect(toggles()).toEqual([]);
	});

	it("leaves the window as it is at the press", async () => {
		await renderPopup(CLOSED);
		const before = [root().className, root().style.cssText];
		press(150, 590);
		expect([root().className, root().style.cssText]).toEqual(before);
	});

	it("puts back what the measurement at the press scrolls", async () => {
		await renderPopup({ collapsed: false });
		drag([150, 410], [150, 500]);
		const scrolled = root().querySelector("p") as HTMLElement;
		scrolled.scrollTop = 30;
		scrolled.scrollLeft = 7;
		// At its full height the window's contents have nowhere to scroll.
		let fullHeights = 0;
		vi.spyOn(root(), "getBoundingClientRect").mockImplementation(() => {
			const box = boxOf(root());
			if (box.height === 200) {
				fullHeights++;
				scrolled.scrollTop = 0;
				scrolled.scrollLeft = 0;
			}
			return box;
		});
		press(150, 500);
		expect(fullHeights).toBeGreaterThan(0);
		expect([scrolled.scrollTop, scrolled.scrollLeft]).toEqual([30, 7]);
	});

	it("counts in the desktop's own pixels", async () => {
		const onPopupChange = vi.fn();
		await renderPopup(CLOSED, { onPopupChange });
		// The desktop is embedded at (120, 90) and drawn half as large again.
		act(() => {
			store.setState((state) => {
				const next = structuredClone(state);
				next.System.Manager.Desktop.uiScale = 1.5;
				return next;
			});
		});
		view = { at: [120, 90], scale: 1.5 };
		const inView = (x: number, y: number): [number, number] => [
			120 + x * 1.5,
			90 + y * 1.5,
		];
		drag(inView(150, 590), inView(150, 500));
		expect(root().style.height).toBe("109px");
		drag(inView(150, 500), inView(260, 400));
		expect(onPopupChange.mock.calls).toEqual([[false]]);
		expect(endedAt()).toEqual([220, 391]);
	});

	describe("the outline", () => {
		it("draws the outline of the tab, the pop-up window and the window", async () => {
			await renderPopup(CLOSED, { onPopupChange: vi.fn() }, OUTLINE_LAYOUT);
			press(150, 590);
			// A slide: the tab alone, on the edge.
			moveTo(160, 590);
			expect(outline()).toEqual([[140, 581, 120, 19], null]);
			moveTo(250, 300);
			expect(outline()).toEqual([[230, 581, 120, 19], null]);
			// The hold is the release's.
			moveTo(790, 590);
			expect(outline()).toEqual([[676, 581, 120, 19], null]);
			release(250, 590);
			expect(outline()).toEqual([null, null]);
		});

		it("draws a lift, a freed window and nothing outside the bounds", async () => {
			await renderPopup(CLOSED, { onPopupChange: vi.fn() }, OUTLINE_LAYOUT);
			press(150, 590);
			moveTo(170, 500);
			// The tab from 491, the body under it down to the edge.
			expect(outline()).toEqual([
				[110, 510, 200, 90],
				[130, 491, 120, 19],
			]);
			// At its closed place there is no body to draw.
			moveTo(150, 595);
			expect(outline()).toEqual([[130, 586, 120, 19], null]);
			// Free: the window at its full size, the grab kept.
			moveTo(250, 250);
			expect(outline()).toEqual([[210, 241, 200, 200], null]);
			// Outside the bounds, and back.
			moveTo(798, 300);
			expect(outline()).toEqual([null, null]);
			moveTo(250, 579);
			expect(outline()).toEqual([[210, 570, 200, 200], null]);
			// In the band it is a pop-up window's again, moved across too.
			moveTo(250, 580);
			expect(outline()).toEqual([
				[210, 590, 200, 10],
				[230, 571, 120, 19],
			]);
			// The window itself has not moved.
			expect(drawn()).toEqual([110, 581, 200, 19]);
			release(798, 300);
			expect(outline()).toEqual([null, null]);
		});

		// A closed window draws no header, which is part of the height of one
		// with no height of its own: open it is 222 high, its tab's top at 378.
		it.each<[string, WindowProps]>([
			["above its contents", {}],
			["as a status bar", { headerVariant: "status" }],
		])("counts the header in the full height (%s)", async (_, props) => {
			await renderPopup(
				CLOSED,
				{
					initialSize: [200, 0],
					header: <span>5 items</span>,
					onPopupChange: vi.fn(),
					...props,
				},
				OUTLINE_LAYOUT,
			);
			const header = () =>
				root().querySelector<HTMLElement>(".classicyWindowHeader");
			expect(header()?.style.display).toBe("none");
			press(150, 590);
			expect(header()?.style.display).toBe("none");
			moveTo(150, 388);
			expect(outline()).toEqual([
				[110, 398, 200, 202],
				[130, 379, 120, 19],
			]);
			moveTo(150, 387);
			expect(outline()).toEqual([[110, 378, 200, 222], null]);
			release(150, 387);
			expect(header()?.style.display).toBe("");
			expect(drawn()).toEqual([110, 378, 200, 222]);
		});

		it.each<[string, [number, number], number]>([
			["under the menu bar", [200, 590], 580],
			["at its smallest height", [200, 100], 150],
		])("measures the full height %s", async (_, initialSize, height) => {
			await renderPopup(
				CLOSED,
				{ initialSize, onPopupChange: vi.fn() },
				OUTLINE_LAYOUT,
			);
			press(150, 590);
			// The pointer that has the tab's top at its full-height place.
			const y = 609 - height;
			moveTo(150, y + 1);
			expect(outline()[1]).toEqual([130, 601 - height, 120, 19]);
			moveTo(150, y);
			expect(outline()).toEqual([[110, 600 - height, 200, height], null]);
		});

		it("draws a lift where the window opens", async () => {
			await renderPopup(CLOSED, {}, OUTLINE_LAYOUT);
			drag([150, 590], [790, 590]);
			expect(drawn()).toEqual([656, 581, 200, 19]);
			press(700, 590);
			moveTo(700, 500);
			// Open, the whole window is held on the desktop.
			expect(outline()).toEqual([
				[600, 510, 200, 90],
				[620, 491, 120, 19],
			]);
			expect(drawn()).toEqual([656, 581, 200, 19]);
			release(700, 500);
			expect(drawn()).toEqual([600, 491, 200, 109]);
		});

		it("leaves an open window where it is held during a move", async () => {
			await renderPopup(CLOSED, {}, OUTLINE_LAYOUT);
			drag([150, 590], [790, 590]);
			click();
			expect(drawn()).toEqual([600, 400, 200, 200]);
			press(640, 410);
			moveTo(640, 500);
			expect(record()?.dragging).toBe(true);
			expect(drawn()).toEqual([600, 400, 200, 200]);
		});

		it("stops the tab at the desktop's foot", async () => {
			await renderPopup(CLOSED, {}, OUTLINE_LAYOUT);
			press(150, 590);
			moveTo(150, 900);
			expect(outline()).toEqual([[130, 586, 120, 19], null]);
		});

		it("has no tab for a document window", async () => {
			await renderPopup(
				{ collapsed: false },
				{ windowType: "document" },
				OUTLINE_LAYOUT,
			);
			press(150, 120);
			moveTo(170, 150);
			expect(part("drag-outline")).toEqual([130, 140, 200, 200]);
			expect(
				desktop.querySelector('[data-classicy-part="drag-outline-tab"]'),
			).toBeNull();
		});
	});

	it("follows the pointer under live feedback", async () => {
		await renderPopup(CLOSED, { onPopupChange: vi.fn() });
		press(150, 590);
		// Lifted, it is drawn open at that height.
		moveTo(150, 500);
		expect(drawn()).toEqual([110, 491, 200, 109]);
		expect(root().classList.contains("collapsed")).toBe(false);
		// Free, it is at the pointer.
		moveTo(250, 250);
		expect(drawn()).toEqual([210, 241, 200, 200]);
		expect(root().style.bottom).toBe("auto");
		// Outside the bounds, it is where the press found it.
		moveTo(798, 250);
		expect(drawn()).toEqual([110, 581, 200, 19]);
		// In the band, on the edge again.
		moveTo(250, 580);
		expect(drawn()).toEqual([210, 571, 200, 29]);
		expect(root().style.bottom).toBe("0px");
		expect(root().style.top).toBe("auto");
		expect(toggles()).toEqual([]);
		release(250, 580);
		expect(root().style.height).toBe("29px");
	});

	it("slides under live feedback", async () => {
		await renderPopup(CLOSED);
		press(150, 590);
		moveTo(250, 590);
		expect(drawn()).toEqual([210, 581, 200, 19]);
		// A slide for the rest of the gesture, however high the pointer is.
		moveTo(250, 300);
		expect(drawn()).toEqual([210, 581, 200, 19]);
		moveTo(790, 590);
		expect(drawn()).toEqual([656, 581, 200, 19]);
	});

	it("scrolls capped contents when it is lowered", async () => {
		// Its smallest height, here its own, does not hold a lowered window.
		await renderPopup(
			{ collapsed: false },
			{ scrollable: "whenCapped", minimumSize: [0, 200] },
		);
		expect(root().classList.contains("classicyWindowNoScroll")).toBe(true);
		drag([150, 410], [150, 500]);
		expect(root().classList.contains("classicyWindowNoScroll")).toBe(false);
	});

	// A document window 200 by 200 at (110, 110) on a desktop 600 high: the
	// band in which it docks starts at 580.
	describe("docking a document window", () => {
		const DOCUMENT: WindowProps = {
			windowType: "document",
			icon: "folder.png",
			title: "Folder",
		};
		const renderDocument = async (
			props: WindowProps = {},
			layout: ClassicyAppearanceLayout = POPUP_LAYOUT,
			collapsed = false,
		) => {
			const onPopupChange = vi.fn();
			await renderPopup(
				{ collapsed },
				{ ...DOCUMENT, onPopupChange, ...props },
				layout,
			);
			return onPopupChange;
		};
		/** Renders one whose app changes the kind, as the Finder does. */
		const renderHosted = async (layout = POPUP_LAYOUT) => {
			const Host = () => {
				const [popup, setPopup] = useState(false);
				return windowOf({
					...DOCUMENT,
					windowType: popup ? "popup" : "document",
					initialSize: [200, 200],
					onPopupChange: setPopup,
				});
			};
			registerLayout(layout);
			({ useAppManager: store } = await startRealStore());
			render(<Host />, { container: desktop });
		};

		it.each([
			585, 700,
		])("docks a window let go near the bottom edge (at %i)", async (y) => {
			const onPopupChange = await renderDocument();
			drag([150, 120], [400, y]);
			expect(onPopupChange.mock.calls).toEqual([[true]]);
			expect(endedAt()).toEqual([300, 110]);
			expect(toggles()).toEqual([COLLAPSED]);
		});

		it("docks 20 pixels from the edge and no higher", async () => {
			const onPopupChange = await renderDocument();
			drag([150, 120], [400, 579]);
			expect(endedAt()).toEqual([360, 569]);
			expect(onPopupChange).not.toHaveBeenCalled();
			expect(toggles()).toEqual([]);
			// Far enough to be a drag.
			drag([380, 579], [400, 580]);
			expect(endedAt()).toEqual([300, 569]);
			expect(onPopupChange.mock.calls).toEqual([[true]]);
			expect(toggles()).toEqual([COLLAPSED]);
		});

		it.each([
			798, 2,
		])("does not dock past the desktop's sides (at %i)", async (x) => {
			const onPopupChange = await renderDocument();
			drag([150, 120], [x, 590]);
			expect(endedAt()).toEqual([110, 110]);
			expect(onPopupChange).not.toHaveBeenCalled();
			expect(toggles()).toEqual([]);
		});

		it("lands by the pointer, not by the grab", async () => {
			await renderDocument();
			drag([290, 125], [400, 585]);
			expect(endedAt()).toEqual([300, 110]);
		});

		it("lands on a whole pixel", async () => {
			await renderDocument();
			drag([150, 120], [400.25, 585]);
			expect(endedAt()).toEqual([300, 110]);
		});

		it.each([
			["left", 10, -22, -2],
			["right", 794, 656, 676],
		])("holds the docked tab on the desktop (at its %s)", async (_, x, left, tabLeft) => {
			await renderHosted();
			drag([150, 120], [x, 590]);
			expect(record()).toMatchObject({
				position: [left, 110],
				windowType: "popup",
				collapsed: true,
			});
			expect(drawn()).toEqual([left, 581, 200, 19]);
			expect(tab().getBoundingClientRect().left).toBe(tabLeft);
		});

		it("is a pop-up window, closed, once its app changes the kind", async () => {
			await renderHosted();
			drag([150, 120], [400, 585]);
			expect(root().classList.contains("classicyWindowPopup")).toBe(true);
			expect(drawn()).toEqual([300, 581, 200, 19]);
			// Opened, it has the size it had.
			click();
			expect(drawn()).toEqual([300, 400, 200, 200]);
			// It comes off again as the document window it was.
			drag([400, 410], [400, 300]);
			expect(root().classList.contains("classicyWindowDocument")).toBe(true);
			expect(drawn()).toEqual([300, 290, 200, 200]);
		});

		it("clears the zoom of a window that docks", async () => {
			await renderDocument();
			act(() => {
				store.setState((state) => {
					const next = structuredClone(state);
					const win = getAppWindow(
						next.System.Manager.Applications.apps.TestApp,
						"TestWindow",
					);
					if (win) win.zoomed = true;
					return next;
				});
			});
			drag([150, 120], [400, 585]);
			const cleared = mockDispatch.mock.calls
				.map(([action]) => action)
				.filter(
					({ type }) => type === "ClassicyWindowZoom" || type === COLLAPSED,
				)
				.map(({ type, zoomed }) => [type, zoomed]);
			expect(cleared).toEqual([
				["ClassicyWindowZoom", false],
				[COLLAPSED, undefined],
			]);
		});

		it("does not collapse a window that is collapsed already", async () => {
			const onPopupChange = await renderDocument({}, POPUP_LAYOUT, true);
			drag([150, 120], [400, 585]);
			expect(onPopupChange.mock.calls).toEqual([[true]]);
			expect(endedAt()).toEqual([300, 110]);
			expect(toggles()).toEqual([]);
		});

		/** The drags that dock a window, of one that may not. */
		const expectNoDock = () => {
			drag([150, 120], [400, 598]);
			expect(endedAt()).toEqual([110, 110]);
			drag([150, 120], [400, 585]);
			expect(endedAt()).toEqual([360, 575]);
			expect(toggles()).toEqual([]);
		};

		it("does not dock without the handler", async () => {
			await renderDocument({ onPopupChange: undefined });
			expectNoDock();
		});

		it("does not dock under a package without the key", async () => {
			const onPopupChange = await renderDocument(
				{},
				CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
			);
			expectNoDock();
			expect(onPopupChange).not.toHaveBeenCalled();
		});

		it("does not dock a modal window", async () => {
			const onPopupChange = await renderDocument({ modal: true });
			expectNoDock();
			expect(onPopupChange).not.toHaveBeenCalled();
		});

		it("does not dock a palette", async () => {
			const onPopupChange = await renderDocument({ windowType: "utility" });
			expectNoDock();
			expect(onPopupChange).not.toHaveBeenCalled();
		});

		it("draws the pop-up window's outline in the band", async () => {
			await renderDocument({}, OUTLINE_LAYOUT);
			press(150, 120);
			moveTo(400, 585);
			expect(outline()).toEqual([
				[360, 594, 200, 6],
				[340, 575, 120, 19],
			]);
			// The tab's top is 588: no height is left for the body.
			moveTo(400, 598);
			expect(outline()).toEqual([[340, 588, 120, 19], null]);
			moveTo(400, 300);
			expect(outline()).toEqual([[360, 290, 200, 200], null]);
			// The window itself has not moved.
			expect(drawn()).toEqual([110, 110, 200, 200]);
			release(400, 300);
			expect(outline()).toEqual([null, null]);
		});

		it("keeps the outline in sight with the pointer under the desktop", async () => {
			await renderDocument({}, OUTLINE_LAYOUT);
			press(150, 120);
			moveTo(400, 700);
			// As with the pointer on the desktop's last row, 599.
			expect(outline()).toEqual([[340, 589, 120, 19], null]);
		});

		it("draws a tab of the title alone for a window without an icon", async () => {
			await renderDocument({ icon: undefined }, OUTLINE_LAYOUT);
			press(150, 120);
			moveTo(400, 585);
			expect(part("drag-outline-tab")).toEqual([350, 575, 100, 19]);
		});

		it("follows the pointer into the band under live feedback", async () => {
			const onPopupChange = await renderDocument();
			press(150, 120);
			moveTo(400, 585);
			expect(drawn()).toEqual([360, 575, 200, 200]);
			moveTo(400, 598);
			expect(drawn()).toEqual([360, 588, 200, 200]);
			expect(onPopupChange).not.toHaveBeenCalled();
			release(400, 598);
			expect(onPopupChange.mock.calls).toEqual([[true]]);
			expect(endedAt()).toEqual([300, 110]);
		});

		it("does not dock when the pointer is lost", async () => {
			const onPopupChange = await renderDocument({}, OUTLINE_LAYOUT);
			press(150, 120);
			moveTo(400, 585);
			fireEvent.blur(window);
			expect(onPopupChange).not.toHaveBeenCalled();
			expect(toggles()).toEqual([]);
			expect(outline()).toEqual([null, null]);
		});

		it("counts in the desktop's own pixels", async () => {
			const onPopupChange = await renderDocument({}, OUTLINE_LAYOUT);
			act(() => {
				store.setState((state) => {
					const next = structuredClone(state);
					next.System.Manager.Desktop.uiScale = 1.5;
					return next;
				});
			});
			// The desktop is embedded at (120, 90) and drawn half as large again.
			view = { at: [120, 90], scale: 1.5 };
			desktop.getBoundingClientRect = () => new DOMRect(120, 90, 1200, 900);
			const inView = (x: number, y: number): [number, number] => [
				120 + x * 1.5,
				90 + y * 1.5,
			];
			press(...inView(150, 120));
			moveTo(...inView(400, 580));
			expect(outline()).toEqual([
				[360, 589, 200, 11],
				[340, 570, 120, 19],
			]);
			release(...inView(400, 580));
			expect(onPopupChange.mock.calls).toEqual([[true]]);
			expect(endedAt()).toEqual([300, 110]);
		});
	});
});
