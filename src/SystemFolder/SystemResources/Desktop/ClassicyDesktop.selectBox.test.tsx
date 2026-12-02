// The core registers no Appearance Package: these tests draw Platinum.
import "@/__tests__/withPlatinum";
import { produce } from "immer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	losePointerStream,
	POINTER_STREAM_LOSSES,
	trackPointerStreamListeners,
} from "@/__tests__/losePointerStream";
import { act, cleanup, fireEvent, render } from "@/__tests__/test-utils";
import { activateTestWindowsKeysPackage } from "@/__tests__/testWindowsKeysPackage";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";

// The desktop's selection rectangle follows the pointer from a press on the
// bare desktop. When the pointer stream is lost (the window blurs, a
// pointercancel, the page is hidden) it ends where it is: the rectangle goes
// away, and the icons it had selected stay selected.

// jsdom plays no audio, so the full desktop's sound manager would log a
// "Failed to load audio sprite" error for every Howl it builds.
vi.mock("howler", () => ({
	Howl: class {
		play = vi.fn();
		stop = vi.fn();
		volume = vi.fn();
		unload = vi.fn();
		playing = vi.fn().mockReturnValue(false);
	},
}));

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	async (importOriginal) => ({
		...(await importOriginal<object>()),
		useClassicyAnalytics: () => ({ track: () => {}, page: () => {} }),
	}),
);

beforeEach(() => {
	localStorage.clear();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

afterEach(() => {
	vi.restoreAllMocks();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop controlStrip={false} />
		</ClassicyAppManagerProvider>,
	);

const desktop = () => document.getElementById("classicyDesktop") as HTMLElement;
const selectBox = () => document.querySelector(".classicyDesktopSelect");

describe("ClassicyDesktop selection rectangle when the pointer stream is lost", () => {
	it.each(POINTER_STREAM_LOSSES)("ends on a %s", (loss) => {
		renderDesktop();
		fireEvent.mouseDown(desktop(), { button: 0, clientX: 10, clientY: 10 });
		// Drawn once the pointer has traveled past the threshold.
		fireEvent.mouseMove(desktop(), { clientX: 40, clientY: 40 });
		expect(selectBox()).not.toBeNull();
		losePointerStream(loss);
		expect(selectBox()).toBeNull();
		// The pointer coming back does not draw it again.
		fireEvent.mouseMove(desktop(), { clientX: 200, clientY: 200 });
		expect(selectBox()).toBeNull();
	});

	it("watches the pointer stream only while the rectangle is drawn", () => {
		const live = trackPointerStreamListeners();
		const { unmount } = renderDesktop();
		const before = live.size;
		fireEvent.mouseDown(desktop(), { button: 0, clientX: 10, clientY: 10 });
		expect(live.size).toBe(before + 3);
		fireEvent.mouseUp(desktop());
		expect(live.size).toBe(before);
		fireEvent.mouseDown(desktop(), { button: 0, clientX: 10, clientY: 10 });
		expect(live.size).toBe(before + 3);
		unmount();
		expect(live.size).toBe(0);
	});
});

// Hand-offs C2 and C3 (the remaining chapters' audit's 5.6, 5.7, 4.10, 5.11,
// A.7, 5.13, 1.18, 4.16, 5.16, 5.17, 5.18, B.2): the desktop's press rules
// (`classicyDesktopSelectPress`), its rectangle against the selection the
// press found (`classicyDesktopBoxSelection`), Escape's take-back
// (`input.escapeCancels`) and its keys (`classicyDesktopKeyCommand`), each
// by its Windows layout key; Platinum keeps today's rules.
describe("ClassicyDesktop's Windows selection rules (C2, C3)", () => {
	const WINDOWS_SELECTION = {
		mouse: "windows",
		contextMenu: { openOn: "release" },
		input: { escapeCancels: true },
		selection: {
			secondaryButton: "select",
			modifiers: "windows",
			keyboard: "windows",
			iconNavigation: "roving",
		},
	} as const;
	let restore: (() => void) | null = null;
	// Three app icons in a row, 40 px square, 100 px apart; the Trash out of
	// the way.
	const ICONS: Record<string, [number, number]> = {
		"A.app": [100, 100],
		"B.app": [200, 100],
		"C.app": [300, 100],
	};
	const seedIcons = () => {
		for (const [id, location] of Object.entries(ICONS))
			act(() =>
				dispatch({
					type: "ClassicyDesktopIconAdd",
					app: { id, name: id.replace(".app", ""), icon: "" },
					kind: "app_shortcut",
					location,
				}),
			);
	};
	const selected = () =>
		useAppManager.getState().System.Manager.Desktop.selectedIcons ?? [];
	const select = (ids: string[]) =>
		act(() => {
			useAppManager.setState(
				produce(useAppManager.getState(), (draft) => {
					draft.System.Manager.Desktop.selectedIcons = ids;
				}),
			);
		});
	const press = (init: Record<string, unknown>) =>
		fireEvent.mouseDown(desktop(), { clientX: 90, clientY: 90, ...init });
	const moveTo = (clientX: number, clientY: number) =>
		fireEvent.mouseMove(desktop(), { clientX, clientY });

	beforeEach(() => {
		vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
			cb(0);
			return 0;
		});
		const original = Element.prototype.getBoundingClientRect;
		vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
			function (this: Element) {
				// An icon, or its image (which the rectangle's hits read, by
				// the image's opaque pixels or the label's box): the icon's box.
				const icon = this.classList.contains("classicyDesktopIcon")
					? this
					: this.tagName === "IMG"
						? this.closest(".classicyDesktopIcon")
						: null;
				const id = icon?.id.replace(/\.shortcut$/, "") ?? "";
				const at = icon ? (ICONS[id] ?? [900, 900]) : null;
				return at ? new DOMRect(at[0], at[1], 40, 40) : original.call(this);
			},
		);
	});
	afterEach(() => {
		restore?.();
		restore = null;
	});

	const useWindows = () => {
		restore = activateTestWindowsKeysPackage(
			WINDOWS_SELECTION as unknown as Parameters<
				typeof activateTestWindowsKeysPackage
			>[0],
		);
	};

	// The rectangle is drawn once the pointer has traveled past
	// `CLASSICY_MARQUEE_THRESHOLD` from the press (one engine,
	// `useClassicyMarqueeSelection`), so each press here moves before it is
	// looked for.
	it("opens the menu at a button-2 press and selects with the middle button under Platinum", () => {
		renderDesktop();
		seedIcons();
		press({ button: 2 });
		moveTo(150, 150);
		expect(selectBox()).toBeNull();
		expect(
			document.querySelector(".classicyContextMenuWrapper"),
		).not.toBeNull();
		fireEvent.mouseDown(document.body);
		press({ button: 1 });
		moveTo(150, 150);
		expect(selectBox()).not.toBeNull();
		fireEvent.mouseUp(desktop());
	});

	it("starts the rectangle at a button-2 press, leaves the menu to the release and ignores the middle button under the Windows keys", () => {
		useWindows();
		renderDesktop();
		seedIcons();
		select(["A.app"]);
		press({ button: 1 });
		moveTo(150, 150);
		expect(selectBox()).toBeNull();
		expect(selected()).toEqual(["A.app"]);
		press({ button: 2 });
		moveTo(150, 150);
		expect(selectBox()).not.toBeNull();
		expect(selected()).toEqual(["A.app"]);
		expect(document.querySelector(".classicyContextMenuWrapper")).toBeNull();
		fireEvent.mouseUp(desktop());
	});

	it("draws no rectangle until the pointer has traveled from the press", () => {
		renderDesktop();
		seedIcons();
		press({ button: 0 });
		expect(selectBox()).toBeNull();
		moveTo(150, 150);
		expect(selectBox()).not.toBeNull();
		fireEvent.mouseUp(desktop());
	});

	it("toggles with Shift under Platinum, adds with Shift and toggles with Control under the Windows keys", () => {
		renderDesktop();
		seedIcons();
		select(["A.app"]);
		// Mac OS 8.1: Shift keeps the selection and toggles what it touches.
		press({ button: 0, shiftKey: true, clientX: 190 });
		moveTo(250, 150);
		expect(selected()).toEqual(["A.app", "B.app"]);
		fireEvent.mouseUp(desktop());

		useWindows();
		select(["A.app"]);
		press({ button: 0, shiftKey: true, clientX: 190 });
		moveTo(250, 150);
		expect(selected()).toEqual(["A.app", "B.app"]);
		fireEvent.mouseUp(desktop());

		// Control: the first icon covered was selected, so the rectangle
		// takes the icons it covers out.
		select(["A.app", "B.app"]);
		press({ button: 0, ctrlKey: true });
		moveTo(150, 150);
		expect(selected()).toEqual(["B.app"]);
		fireEvent.mouseUp(desktop());
	});

	it("takes the rectangle back on Escape, restoring the selection the press found", () => {
		renderDesktop();
		seedIcons();
		select(["C.app"]);
		press({ button: 0 });
		moveTo(150, 150);
		expect(selected()).toEqual(["A.app"]);
		fireEvent.keyDown(document, { key: "Escape" });
		expect(selectBox()).toBeNull();
		expect(selected()).toEqual(["C.app"]);
		fireEvent.mouseUp(desktop());

		useWindows();
		select(["A.app"]);
		press({ button: 0, shiftKey: true, clientX: 190 });
		moveTo(250, 150);
		expect(selected()).toEqual(["A.app", "B.app"]);
		fireEvent.keyDown(document, { key: "Escape" });
		expect(selectBox()).toBeNull();
		expect(selected()).toEqual(["A.app"]);
		// The pointer moving on selects nothing more.
		moveTo(350, 150);
		expect(selected()).toEqual(["A.app"]);
		fireEvent.mouseUp(desktop());
	});

	it("moves the focus icon with Home, End and Control under the Windows keys, and leaves Home to Platinum's type-select", () => {
		renderDesktop();
		seedIcons();
		select(["B.app"]);
		desktop().focus();
		fireEvent.keyDown(desktop(), { key: "Home" });
		expect(selected()).toEqual(["B.app"]);
		cleanup();

		useWindows();
		renderDesktop();
		const order = useAppManager
			.getState()
			.System.Manager.Desktop.icons.filter((i) => !i.hidden)
			.map((i) => i.appId);
		const first = order[0];
		const last = order[order.length - 1];
		desktop().focus();
		fireEvent.keyDown(desktop(), { key: "Home" });
		expect(selected()).toEqual([first]);
		expect(document.activeElement?.id).toBe(`${first}.shortcut`);
		// Control moves the focus alone.
		desktop().focus();
		fireEvent.keyDown(desktop(), { key: "End", ctrlKey: true });
		expect(selected()).toEqual([first]);
		expect(useAppManager.getState().System.Manager.Desktop.focusIcon).toBe(
			last,
		);
		// Control+Space toggles the focus icon into the selection.
		desktop().focus();
		fireEvent.keyDown(desktop(), { key: " ", ctrlKey: true });
		expect(selected()).toEqual([first, last]);
	});
});

// Selection by a rectangle over the desktop icons (story 0228-e9l): the
// icons it touches, by their image or label, are selected in the store.
describe("ClassicyDesktop selection rectangle over the icons", () => {
	const icon = (appId: string, label: string) => ({
		appId,
		appName: label,
		label,
		icon: "/i.png",
		kind: "app_shortcut",
		location: [0, 0] as [number, number],
		noLaunch: true,
	});
	const boxes = new Map<string, [number, number, number, number]>();

	beforeEach(() => {
		act(() => {
			useAppManager.setState((state) =>
				produce(state, (draft) => {
					draft.System.Manager.Desktop.icons = [
						icon("Alpha.app", "Alpha"),
						icon("Beta.app", "Beta"),
					];
				}),
			);
		});
		// jsdom lays nothing out: the desktop fills 1024 x 768, Alpha's image
		// is at (900, 40) and Beta's at (900, 120), each label 14 px below.
		boxes.clear();
		boxes.set("#classicyDesktop", [0, 0, 1024, 768]);
		boxes.set('[id="Alpha.app.shortcut"] img', [900, 40, 32, 32]);
		boxes.set('[id="Alpha.app.shortcut"] p', [890, 74, 52, 12]);
		boxes.set('[id="Beta.app.shortcut"] img', [900, 120, 32, 32]);
		boxes.set('[id="Beta.app.shortcut"] p', [890, 154, 52, 12]);
		vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
			function (this: Element) {
				for (const [selector, [x, y, width, height]] of boxes)
					if (this.matches(selector))
						return DOMRect.fromRect({ x, y, width, height });
				return DOMRect.fromRect({ x: 0, y: 0, width: 0, height: 0 });
			},
		);
	});

	const selected = () =>
		useAppManager.getState().System.Manager.Desktop.selectedIcons ?? [];
	const select = (ids: string[]) =>
		act(() => {
			useAppManager.setState((state) =>
				produce(state, (draft) => {
					draft.System.Manager.Desktop.selectedIcons = ids;
				}),
			);
		});
	const move = (x: number, y: number) =>
		fireEvent.mouseMove(document, { clientX: x, clientY: y });
	const press = (x: number, y: number, init: MouseEventInit = {}) =>
		fireEvent.mouseDown(desktop(), {
			button: 0,
			clientX: x,
			clientY: y,
			...init,
		});

	it("selects the icons it touches, live, and draws the package's part", () => {
		renderDesktop();
		select(["Beta.app"]);
		press(860, 20);
		expect(selected()).toEqual([]);
		move(861, 21);
		expect(selectBox()).toBeNull();
		move(910, 60);
		const part = selectBox() as HTMLElement;
		expect(part.getAttribute("data-classicy-part")).toBe("selection-marquee");
		expect(part.classList).toContain("classicySelectionMarquee");
		expect(selected()).toEqual(["Alpha.app"]);
		// Down to Beta's label only.
		move(895, 160);
		expect(selected()).toEqual(["Alpha.app", "Beta.app"]);
		fireEvent.mouseUp(document, { clientX: 895, clientY: 160 });
		expect(selectBox()).toBeNull();
		expect(selected()).toEqual(["Alpha.app", "Beta.app"]);
	});

	it("keeps the selection with Shift and toggles what it touches", () => {
		renderDesktop();
		select(["Alpha.app"]);
		press(860, 20, { shiftKey: true });
		expect(selected()).toEqual(["Alpha.app"]);
		move(895, 160);
		expect(selected()).toEqual(["Beta.app"]);
	});

	it("restores the selection from before the press on Escape", () => {
		renderDesktop();
		select(["Beta.app"]);
		press(860, 20);
		move(910, 60);
		expect(selected()).toEqual(["Alpha.app"]);
		fireEvent.keyDown(desktop(), { key: "Escape" });
		expect(selectBox()).toBeNull();
		expect(selected()).toEqual(["Beta.app"]);
	});

	it("leaves a press on an icon to the icon: no rectangle", () => {
		renderDesktop();
		const alpha = document.getElementById("Alpha.app.shortcut") as HTMLElement;
		fireEvent.mouseDown(alpha, { button: 0, clientX: 910, clientY: 50 });
		move(980, 200);
		expect(selectBox()).toBeNull();
		expect(selected()).toEqual(["Alpha.app"]);
		fireEvent.mouseUp(alpha, { clientX: 980, clientY: 200 });
	});

	it("takes a Control-press as the contextual-menu click: no rectangle, deselected, the desktop's menu", async () => {
		renderDesktop();
		select(["Beta.app"]);
		const menus = vi.fn();
		desktop().addEventListener("contextmenu", menus);
		press(860, 20, { ctrlKey: true });
		expect(selected()).toEqual([]);
		move(910, 60);
		expect(selectBox()).toBeNull();
		expect(selected()).toEqual([]);
		// No macOS browser here to fire one: the press asks for the menu.
		await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
		expect(menus).toHaveBeenCalledTimes(1);
		expect(
			document.querySelector(".classicyContextMenuWrapper"),
		).not.toBeNull();
		fireEvent.mouseUp(document, { clientX: 910, clientY: 60 });
	});

	it("takes a right-press as it takes a Control-press: deselected, no rectangle, the desktop's menu", () => {
		renderDesktop();
		select(["Beta.app"]);
		press(860, 20, { button: 2 });
		expect(selected()).toEqual([]);
		move(910, 60);
		expect(selectBox()).toBeNull();
		expect(
			document.querySelector(".classicyContextMenuWrapper"),
		).not.toBeNull();
		fireEvent.mouseUp(document, { clientX: 910, clientY: 60 });
	});

	it("takes a Control-press on an icon as the contextual-menu click: selected, no drag, the menu", async () => {
		renderDesktop();
		select(["Beta.app"]);
		const menus = vi.fn();
		desktop().addEventListener("contextmenu", menus);
		const alpha = document.getElementById("Alpha.app.shortcut") as HTMLElement;
		const at = () =>
			useAppManager
				.getState()
				.System.Manager.Desktop.icons.find((i) => i.appId === "Alpha.app")
				?.location;
		const before = at();
		fireEvent.mouseDown(alpha, {
			button: 0,
			clientX: 910,
			clientY: 50,
			ctrlKey: true,
		});
		expect(selected()).toEqual(["Alpha.app"]);
		fireEvent.mouseMove(alpha, { clientX: 980, clientY: 200 });
		fireEvent.mouseUp(alpha, { clientX: 980, clientY: 200 });
		fireEvent.click(alpha, { detail: 1, ctrlKey: true });
		expect(at()).toEqual(before);
		expect(selectBox()).toBeNull();
		await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
		expect(menus).toHaveBeenCalledTimes(1);
		expect(selected()).toEqual(["Alpha.app"]);
	});

	/** Leaves the desktop exactly these icons, placed (`[x, y]`). */
	const place = (at: Record<string, [number, number]>) =>
		act(() => {
			useAppManager.setState((state) =>
				produce(state, (draft) => {
					draft.System.Manager.Desktop.icons = Object.entries(at).map(
						([label, location]) => ({
							...icon(`${label}.app`, label),
							location,
						}),
					);
					draft.System.Manager.Desktop.selectedIcons = [];
				}),
			);
		});

	it("takes the arrow keys and Tab with nothing selected as Mac OS 8.1's desktop does", () => {
		renderDesktop();
		// Reading order Beta, Alpha, Gamma; by name Alpha, Beta, Gamma.
		place({ Beta: [900, 40], Alpha: [900, 200], Gamma: [900, 600] });
		const fromNothing = (key: KeyboardEventInit) => {
			press(860, 400);
			fireEvent.mouseUp(document, { clientX: 860, clientY: 400 });
			expect(selected()).toEqual([]);
			fireEvent.keyDown(desktop(), key);
			return selected();
		};
		// Right and Down: the last icon in reading order; Left and Up: the
		// first, by place, not name (Infinite Mac, 8.1 desktop: Trash, and
		// Macintosh HD, not Infinite HD).
		expect(fromNothing({ key: "ArrowRight" })).toEqual(["Gamma.app"]);
		expect(fromNothing({ key: "ArrowDown" })).toEqual(["Gamma.app"]);
		expect(fromNothing({ key: "ArrowLeft" })).toEqual(["Beta.app"]);
		expect(fromNothing({ key: "ArrowUp" })).toEqual(["Beta.app"]);
		// Tab: the first name, then the next; Shift-Tab: the last name, then
		// back. The keyboard follows, and the browser's own Tab does not run.
		// Past the last name the keyboard leaves the icons instead of
		// wrapping as 8.1 did (ClassicyDesktop.keyboardTrap.test.tsx).
		const tab = (init: KeyboardEventInit = {}) =>
			fireEvent.keyDown(document.activeElement as Element, {
				key: "Tab",
				...init,
			});
		expect(fromNothing({ key: "Tab" })).toEqual(["Alpha.app"]);
		expect(tab()).toBe(false);
		expect(selected()).toEqual(["Beta.app"]);
		expect(document.activeElement?.id).toBe("Beta.app.shortcut");
		tab();
		expect(selected()).toEqual(["Gamma.app"]);
		tab();
		expect(selected()).toEqual(["Gamma.app"]);
		expect(fromNothing({ key: "Tab", shiftKey: true })).toEqual(["Gamma.app"]);
		tab({ shiftKey: true });
		expect(selected()).toEqual(["Beta.app"]);
	});

	it("goes from the icon selected last on Down, and from the first on Up (8.1)", () => {
		renderDesktop();
		// A column of Alpha over Beta; Gamma far to the left.
		place({ Alpha: [900, 40], Beta: [900, 120], Gamma: [100, 130] });
		select(["Beta.app", "Alpha.app"]);
		fireEvent.keyDown(desktop(), { key: "ArrowDown" });
		expect(selected()).toEqual(["Beta.app"]);
		// Nothing below Beta, the one selected last: the selection stays.
		select(["Alpha.app", "Beta.app"]);
		fireEvent.keyDown(desktop(), { key: "ArrowDown" });
		expect(selected()).toEqual(["Alpha.app", "Beta.app"]);
		// Up goes from Alpha, the first: nothing above it either.
		fireEvent.keyDown(desktop(), { key: "ArrowUp" });
		expect(selected()).toEqual(["Alpha.app", "Beta.app"]);
		select(["Beta.app", "Alpha.app"]);
		fireEvent.keyDown(desktop(), { key: "ArrowUp" });
		expect(selected()).toEqual(["Alpha.app"]);
	});

	it("holds the arrow keys and type-ahead off while the rectangle lasts", () => {
		renderDesktop();
		press(860, 20);
		move(910, 60);
		expect(selected()).toEqual(["Alpha.app"]);
		fireEvent.keyDown(desktop(), { key: "ArrowDown" });
		fireEvent.keyDown(desktop(), { key: "b" });
		expect(selected()).toEqual(["Alpha.app"]);
		// The rectangle still selects what it touches.
		move(895, 160);
		expect(selected()).toEqual(["Alpha.app", "Beta.app"]);
		move(910, 60);
		expect(selected()).toEqual(["Alpha.app"]);
		fireEvent.mouseUp(document, { clientX: 910, clientY: 60 });
		// Over: the keys act again.
		fireEvent.keyDown(desktop(), { key: "ArrowDown" });
		expect(selected()).toEqual(["Beta.app"]);
	});

	it("leaves the keyboard on the desktop, acting on the selection it made", () => {
		renderDesktop();
		press(860, 20);
		move(910, 60);
		fireEvent.mouseUp(document, { clientX: 910, clientY: 60 });
		expect(document.activeElement).toBe(desktop());
		expect(selected()).toEqual(["Alpha.app"]);
		fireEvent.keyDown(desktop(), { key: "ArrowDown" });
		expect(selected()).toEqual(["Beta.app"]);
	});
});
