import { act } from "@testing-library/react";
import { produce } from "immer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@/__tests__/test-utils";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import {
	type ClassicyStore,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { migrateClassicyState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyStateMigrations";
import { AppleGuide } from "@/SystemFolder/Extensions/AppleGuide/AppleGuide";
import {
	APPLE_GUIDE_APP_ID,
	APPLE_GUIDE_SHOW_TOPIC_EVENT,
} from "@/SystemFolder/Extensions/AppleGuide/AppleGuideContext";
import { ABOUT_BALLOON_HELP_TOPIC_ID } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";
import { appleGuideWindowPlacement } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideWindowPlacement.internal";
import { resolvePosition } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

// Re-review 1 of the feature-review integration's shell items: a guide topic
// opened at 700 × 322 in the middle of the screen, over a centered alert,
// so it could not float over one. Mac OS 8.1 (Infinite Mac, 640×480 and
// 1024×768 alike) opens a guide's window at 349 × 164 with its frame, at
// x 6, its bottom 21 px above the screen's (y 295 and 583), whatever the
// Control Strip does (moved 100 px up, a guide opened in the same place),
// and reopens a guide the user moved where it was left.
//
// Re-review 2: inside that frame (a windoid's: 14 px at the top, 4 at the
// sides and bottom) the content area is 341 × 146: a 23 px header, a 97 px
// body, a 1 px rule and a 25 px footer whose pager is 58 × 19 (8.1's 57
// × 19 as Platinum draws it). The content
// area is what Classicy pins; the window around it is the package's windoid.
// And the corner is the desktop's, not the browser window's.

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

const viewportHeight = (height: number) =>
	Object.defineProperty(window, "innerHeight", {
		configurable: true,
		value: height,
	});

// jsdom has no ResizeObserver; this captures the callback ClassicyWindow
// registers, so a test can report the size the window's content gives it.
class MockResizeObserver {
	static instances: MockResizeObserver[] = [];
	callback: () => void;
	constructor(callback: () => void) {
		this.callback = callback;
		MockResizeObserver.instances.push(this);
	}
	observe = vi.fn();
	unobserve = vi.fn();
	disconnect = vi.fn();
}

const WINDOW_ID = `${APPLE_GUIDE_APP_ID}_apple_guide_${ABOUT_BALLOON_HELP_TOPIC_ID}`;
const guideEl = () => document.getElementById(WINDOW_ID) as HTMLElement;

const openGuide = () => {
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: APPLE_GUIDE_APP_ID, name: "Apple Guide", icon: "" },
		});
	});
	const view = render(<AppleGuide />);
	act(() => {
		dispatch({
			type: APPLE_GUIDE_SHOW_TOPIC_EVENT,
			app: { id: APPLE_GUIDE_APP_ID },
			topicId: ABOUT_BALLOON_HELP_TOPIC_ID,
		});
	});
	return view;
};

/** The content gives the window `width` × `height`: what a browser's
 * ResizeObserver reports once the windoid is laid out around it. */
const layOut = (width: number, height: number) => {
	vi.spyOn(guideEl(), "getBoundingClientRect").mockReturnValue({
		width,
		height,
		top: 0,
		left: 0,
		right: width,
		bottom: height,
		x: 0,
		y: 0,
		toJSON: () => ({}),
	} as DOMRect);
	act(() => {
		for (const observer of MockResizeObserver.instances) observer.callback();
	});
};

describe("a guide topic's window opens as 8.1 opens one", () => {
	const saved = window.innerHeight;
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
		MockResizeObserver.instances = [];
		vi.stubGlobal("ResizeObserver", MockResizeObserver);
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		document.getElementById("classicyDesktop")?.remove();
		viewportHeight(saved);
	});

	it("is placed 6 px from the desktop's left, its bottom 21 px above the desktop's, from the theme's measurements", () => {
		expect(appleGuideWindowPlacement(CLASSICY_CORE_DEFAULT_THEME)).toEqual({
			left: 6,
			bottom: 21,
		});
		// A theme's own values place it.
		const roomy = produce(CLASSICY_CORE_DEFAULT_THEME, (t) => {
			t.measurements.appleGuide = {
				...t.measurements.appleGuide,
				windowLeft: 10,
				windowBottom: 40,
			};
		});
		expect(appleGuideWindowPlacement(roomy)).toEqual({ left: 10, bottom: 40 });
		// With Mac OS 8.1's windoid frame the window is 349 × 164: 8.1's
		// (6, 295) on a 640×480 screen and (6, 583) on a 1024×768 one.
		const at = (height: number, size: [number, number] = [349, 164]) => {
			viewportHeight(height);
			return resolvePosition([6, { bottom: 21 }], size, 30);
		};
		expect(at(480)).toEqual([6, 295]);
		expect(at(768)).toEqual([6, 583]);
		// A taller windoid frame (Platinum's today: 354.6 × 169.6) keeps the
		// bottom edge 21 px up, its top on a whole pixel.
		expect(at(480, [354.594, 169.594])).toEqual([6, 289]);
		// Never above the menu bar's underside, nor above the screen's top
		// under window placement.
		expect(at(150)[1]).toBe(30);
		expect(resolvePosition([6, { bottom: 21 }], [349, 164], 0)[1]).toBe(0);
	});

	it("its interior adds up to 8.1's: a 23 px header, a 97 px body, a 1 px rule, a 25 px footer and a 58 × 19 pager", () => {
		const m = CLASSICY_CORE_DEFAULT_THEME.measurements;
		const g = m.appleGuide;
		const rule = m.window.borderSize;
		// The content area is 341 wide and as tall as its page (Mac OS 8.5);
		// About Help's six lines make it 8.1's 146: the header, the body, the
		// rule and the footer.
		expect(g.contentWidth).toBe(341);
		expect(g.panelLines).toBe(6);
		expect([g.headerHeight, g.footerHeight, rule]).toEqual([23, 25, 1]);
		const body =
			g.bodyPaddingTop + g.panelLines * g.bodyLineHeight + g.bodyPaddingBottom;
		expect(g.headerHeight + body + rule + g.footerHeight).toBe(146);
		// 12 px text on a 14 px line pitch, a blank line between paragraphs:
		// 8.1's About Help page (six lines) under the top padding leaves the
		// bottom padding exactly, so it does not scroll.
		expect([g.bodyFontSize, g.bodyLineHeight, g.paragraphGap]).toEqual([
			12, 14, 14,
		]);
		expect(g.bodyPaddingTop + 6 * g.bodyLineHeight + g.bodyPaddingBottom).toBe(
			97,
		);
		// The pager: its 1 px border, two 19 px arrows and the page cell (16
		// and its two 1 px sides) across; the cell (14, under its 2 px top and
		// over its 1 px bottom) inside the border down. That is the base
		// sheet's box; Platinum draws 8.1's 57 × 19, the right arrow cell's
		// shade being the pager's own line (appleGuide.css.test.ts).
		const p = m.pager;
		expect(
			p.borderWidth * 2 +
				g.pagerArrowWidth * 2 +
				g.pagerPageWidth +
				p.borderWidth * 2,
		).toBe(58);
		expect(
			p.borderWidth * 2 + p.pageTopBorder + g.pagerCellHeight + p.borderWidth,
		).toBe(19);
		// It sits 3 px under the footer band's top and 2 px over its shade
		// line, 3 px in from the right.
		expect(g.footerHeight - 1 - g.footerPaddingTop - 19).toBe(2);
		expect(g.footerPaddingX).toBe(3);
	});

	it("a topic opened from Help draws a windoid sized by its content, placed by its bottom edge", () => {
		viewportHeight(480);
		openGuide();
		const el = guideEl();
		// No size of its own: the content area (AppleGuide.scss) sizes it.
		expect([el.style.width, el.style.height]).toEqual(["auto", "auto"]);
		// The windoid's chrome (the thin drag bar, no title), always active.
		expect(el).toHaveClass("classicyWindowUtility", "active");
		expect(el.querySelector(".classicyWindowTitleCenter")).not.toBeNull();
		expect(el.querySelector(".classicyWindowTitleText")).toBeNull();
		for (const box of ["close", "zoom", "collapse"]) {
			expect(
				el.querySelector(`[data-classicy-control="${box}"]`),
				box,
			).not.toBeNull();
		}
		expect(el.style.left).toBe("6px");
		// Laid out as 8.1's 349 × 164, it is at 8.1's (6, 295).
		layOut(349, 164);
		expect([guideEl().style.left, guideEl().style.top]).toEqual([
			"6px",
			"295px",
		]);
	});

	// Re-review 2 (R2-I1): the topic was placed against the browser window's
	// height. In a desktop embedded 800 × 500 in a 1100 × 760 page it opened
	// 75 px below the desktop's bottom edge.
	it("opens in the corner of the desktop it is in, not the browser window's", () => {
		viewportHeight(760);
		const desktop = document.createElement("div");
		desktop.id = "classicyDesktop";
		Object.defineProperty(desktop, "clientWidth", { value: 800 });
		Object.defineProperty(desktop, "clientHeight", { value: 500 });
		document.body.append(desktop);
		openGuide();
		layOut(349, 164);
		// 500 - 21 - 164: its bottom 21 px above the desktop's (the browser
		// window's height would give 575).
		expect([guideEl().style.left, guideEl().style.top]).toEqual([
			"6px",
			"315px",
		]);
	});

	it("reopens where it was left, as 8.1's does, and is not put back in the corner", () => {
		viewportHeight(480);
		const view = openGuide();
		layOut(349, 164);
		// The user drags it away, then closes the topic.
		act(() => {
			dispatch({
				type: "ClassicyWindowMove",
				app: { id: APPLE_GUIDE_APP_ID },
				window: { id: `apple_guide_${ABOUT_BALLOON_HELP_TOPIC_ID}` },
				moving: false,
				position: [200, 120],
			});
			dispatch({
				type: "ClassicyAppAppleGuideCloseTopic",
				app: { id: APPLE_GUIDE_APP_ID },
				topicId: ABOUT_BALLOON_HELP_TOPIC_ID,
			});
		});
		view.unmount();
		MockResizeObserver.instances = [];
		render(<AppleGuide />);
		act(() => {
			dispatch({
				type: APPLE_GUIDE_SHOW_TOPIC_EVENT,
				app: { id: APPLE_GUIDE_APP_ID },
				topicId: ABOUT_BALLOON_HELP_TOPIC_ID,
			});
		});
		expect([guideEl().style.left, guideEl().style.top]).toEqual([
			"200px",
			"120px",
		]);
		layOut(349, 164);
		expect([guideEl().style.left, guideEl().style.top]).toEqual([
			"200px",
			"120px",
		]);
	});

	it("collapsed, it rolls up in place: its title bar is not carried down to the bottom anchor", () => {
		viewportHeight(480);
		openGuide();
		layOut(349, 164);
		expect(guideEl().style.top).toBe("295px");
		act(() => {
			dispatch({
				type: "ClassicyWindowCollapse",
				app: { id: APPLE_GUIDE_APP_ID },
				window: { id: `apple_guide_${ABOUT_BALLOON_HELP_TOPIC_ID}` },
			});
		});
		expect(guideEl()).toHaveClass("collapsed");
		// The collapsed bar is 14 px tall: placed by it, the top would be 445.
		layOut(349, 14);
		expect(guideEl().style.top).toBe("295px");
	});
});

describe("a guide topic and an alert at the alert position", () => {
	const saved = [window.innerWidth, window.innerHeight];
	const viewport = (width: number, height: number) => {
		Object.defineProperty(window, "innerWidth", {
			configurable: true,
			value: width,
		});
		viewportHeight(height);
	};
	afterEach(() => viewport(saved[0], saved[1]));

	it.each([
		[640, 480],
		[800, 600],
		[1024, 768],
		[1100, 760],
		[1920, 1080],
	])("at %i×%i an alert and a guide topic do not overlap", (w, h) => {
		viewport(w, h);
		// The guide in Platinum's windoid today (354.6 × 169.6), the taller.
		const [, guideTop] = resolvePosition(
			[6, { bottom: 21 }],
			[354.594, 169.594],
			30,
		);
		// The tallest of 8.1's alerts measured (Stickies', 129) and Classicy's
		// notification alert (382 × 111, the re-review's probe), and a
		// three-button dialog box twice as tall, at the alert position and at
		// the Finder's.
		for (const size of [
			[374, 129],
			[382, 111],
			[420, 200],
		] as [number, number][]) {
			for (const place of ["alert", "finderAlert"] as const) {
				const [, top] = resolvePosition(["center", place], size, 30);
				expect(top + size[1], place).toBeLessThanOrEqual(guideTop);
			}
		}
	});
});

describe("a topic window saved at the old size", () => {
	const win = (size: [number, number]) => ({
		id: "w",
		closed: true,
		size,
		position: [200, 219] as [number, number],
		minimumSize: [0, 0] as [number, number],
	});
	const saved = (): ClassicyStore =>
		produce(DefaultAppManagerState, (d) => {
			d.System.Manager.Applications.apps[APPLE_GUIDE_APP_ID] = {
				id: APPLE_GUIDE_APP_ID,
				name: "Apple Guide",
				icon: "",
				open: true,
				windows: {
					apple_guide_old: { ...win([700, 322]), id: "apple_guide_old" },
					apple_guide_moved: { ...win([349, 164]), id: "apple_guide_moved" },
				},
				lastAccessedWindowId: "apple_guide_old",
				data: {},
			};
		});

	it("is forgotten on load, so the topic opens where 8.1 opens it; one of the new size is kept", () => {
		const migrated = migrateClassicyState(saved());
		const guide = migrated.System.Manager.Applications.apps[APPLE_GUIDE_APP_ID];
		expect(Object.keys(guide.windows)).toEqual(["apple_guide_moved"]);
		expect(guide.lastAccessedWindowId).toBeUndefined();
		// Idempotent.
		expect(migrateClassicyState(migrated)).toBe(migrated);
	});
});
