import { act } from "@testing-library/react";
import { produce } from "immer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@/__tests__/test-utils";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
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

describe("a guide topic's window opens as 8.1 opens one", () => {
	const saved = window.innerHeight;
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});
	afterEach(() => viewportHeight(saved));

	it("is 349 × 164 at x 6, its bottom 21 px above the screen's, from the theme's measurements", () => {
		const at = (height: number) =>
			appleGuideWindowPlacement(
				CLASSICY_CORE_DEFAULT_THEME,
				CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
				height,
			);
		expect(at(480)).toEqual({ size: [349, 164], position: [6, 295] });
		expect(at(768)).toEqual({ size: [349, 164], position: [6, 583] });
		// A theme's own values size and place it.
		const roomy = produce(CLASSICY_CORE_DEFAULT_THEME, (t) => {
			t.measurements.appleGuide = {
				...t.measurements.appleGuide,
				windowWidth: 400,
				windowHeight: 200,
				windowLeft: 10,
				windowBottom: 40,
			};
		});
		expect(
			appleGuideWindowPlacement(roomy, CLASSICY_DEFAULT_APPEARANCE_LAYOUT, 480),
		).toEqual({ size: [400, 200], position: [10, 240] });
		// Never above the menu bar's underside (the theme's --menu-bar-height,
		// 30), nor above the screen's top under window placement.
		expect(at(150).position[1]).toBe(30);
		expect(
			appleGuideWindowPlacement(
				CLASSICY_CORE_DEFAULT_THEME,
				{
					...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
					menuBar: { placement: "window" },
				},
				150,
			).position[1],
		).toBe(0);
	});

	it("a topic opened from Help draws its window there", () => {
		viewportHeight(480);
		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: APPLE_GUIDE_APP_ID, name: "Apple Guide", icon: "" },
			});
		});
		render(<AppleGuide />);
		act(() => {
			dispatch({
				type: APPLE_GUIDE_SHOW_TOPIC_EVENT,
				app: { id: APPLE_GUIDE_APP_ID },
				topicId: ABOUT_BALLOON_HELP_TOPIC_ID,
			});
		});
		const el = document.getElementById(
			`${APPLE_GUIDE_APP_ID}_apple_guide_${ABOUT_BALLOON_HELP_TOPIC_ID}`,
		) as HTMLElement;
		expect([el.style.left, el.style.top]).toEqual(["6px", "295px"]);
		expect([el.style.width, el.style.height]).toEqual(["349px", "164px"]);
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
		const guide = appleGuideWindowPlacement(
			CLASSICY_CORE_DEFAULT_THEME,
			CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
			h,
		);
		// The tallest of 8.1's alerts measured (Stickies', 129) and Classicy's
		// notification alert (382 × 111, the re-review's probe), and a
		// three-button dialog box twice as tall.
		for (const size of [
			[374, 129],
			[382, 111],
			[420, 200],
		] as [number, number][]) {
			const [, top] = resolvePosition(["center", "alert"], size, 30);
			expect(top + size[1]).toBeLessThanOrEqual(guide.position[1]);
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
