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
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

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
				mockRecord.realStore ? actual.dispatch : mockDispatch,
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

const windowOf = (props: WindowProps) => (
	<ClassicyWindow id="TestWindow" appId="TestApp" title="Test" {...props}>
		<p>content</p>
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
			return new DOMRect(0, 0, 0, 0);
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
		fireEvent.mouseUp(document.body, { clientX: 170, clientY: 590 });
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
	) => {
		registerLayout(layout);
		({ useAppManager: store } = await startRealStore());
		render(
			windowOf({ windowType: "popup", initialPosition, initialSize: SIZE }),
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

	it.each<[Corner, [number, number], [number, number]]>([
		["top-left", [-40, -30], [70, 110]],
		["top-right", [40, -30], [110, 110]],
	])("draws the grow image from the pressed corner (%s)", async (corner, by, position) => {
		await renderPopup(OUTLINE_LAYOUT);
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
		expect(drawnSize()).toEqual(["350px", "200px"]);
		fireEvent.mouseUp(document.body, at(corner, by));
		expect(stored()).toEqual({ position, size: [390, 230] });
		expect(root().style.top).toBe("auto");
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
