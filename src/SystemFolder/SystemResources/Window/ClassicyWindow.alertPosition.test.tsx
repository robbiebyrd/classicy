import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@/__tests__/test-utils";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
// Registers Platinum's sound pack, which the default theme names (a test
// package's defaults must name a registered pack).
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import {
	CLASSICY_ALERT_POSITION_DIVISOR,
	CLASSICY_FINDER_ALERT_POSITION_DIVISOR,
	CLASSICY_FINDER_ALERT_POSITION_INSET,
	ClassicyWindow,
	clampWindowPositionToViewport,
	resolvePosition,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

// Found by re-review 1 of the feature-review integration's shell items:
// Classicy centered its alerts in the middle of the screen, where Mac OS puts
// them at the alert position, "horizontally centered on the screen" with
// "one-fifth of the vertical desktop area (not including the menu bar) above
// it and the rest below" (HIGOS7 1995 p. 150). Mac OS 8.1 (Infinite Mac):
// Stickies' close alert, 374 × 129, at (133, 86) on a 640×480 screen and at
// (325, 143) on a 1024×768 one; its Standard File box, a fixed dialog, sits
// at the same fifth (y 71 and 129 for a 223-tall box).

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

const viewport = (width: number, height: number) => {
	Object.defineProperty(window, "innerWidth", {
		configurable: true,
		value: width,
	});
	Object.defineProperty(window, "innerHeight", {
		configurable: true,
		value: height,
	});
};

describe("the alert position", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => viewport(saved[0], saved[1]));

	it("puts a window a fifth of the free height under the menu bar, centered across, as 8.1's alerts", () => {
		expect(CLASSICY_ALERT_POSITION_DIVISOR).toBe(5);
		viewport(640, 480);
		expect(resolvePosition(["center", "alert"], [374, 129], 20)).toEqual([
			133, 86,
		]);
		viewport(1024, 768);
		expect(resolvePosition(["center", "alert"], [374, 129], 20)).toEqual([
			325, 143,
		]);
		// Never above the bar, even for a window taller than the screen.
		viewport(640, 480);
		expect(resolvePosition(["center", "alert"], [100, 900], 20)[1]).toBe(20);
		// Window placement: no bar.
		expect(resolvePosition(["center", "alert"], [100, 100], 0)[1]).toBe(76);
	});
});

// Re-review 2 of the shell items. A desktop embedded in a page is smaller
// than the browser window, and windows are positioned inside it: with the
// geometry of `bin/check-menus-on-desktop.ts --embed` (an 800 × 500 desktop
// at (100, 60) of a 1100 × 760 page) a 152 px alert sat at 145, the fifth of
// the browser window's height, where the desktop's is 93.
const mountDesktop = (width: number, height: number, bar?: number) => {
	const desktop = document.createElement("div");
	desktop.id = "classicyDesktop";
	Object.defineProperty(desktop, "clientWidth", { value: width });
	Object.defineProperty(desktop, "clientHeight", { value: height });
	if (bar !== undefined) {
		const nav = document.createElement("nav");
		nav.className = "classicyDesktopMenuBar";
		Object.defineProperty(nav, "offsetHeight", { value: bar });
		desktop.append(nav);
	}
	document.body.append(desktop);
	return desktop;
};

describe("a window is placed in the desktop it opens in, not the browser window", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => {
		document.getElementById("classicyDesktop")?.remove();
		viewport(saved[0], saved[1]);
	});

	it("the alert position is the fifth of the desktop's free height, centered in its width", () => {
		viewport(1100, 760);
		// With no desktop laid out, the browser window's: the old place.
		expect(resolvePosition(["center", "alert"], [394, 152], 30)).toEqual([
			353, 145,
		]);
		mountDesktop(800, 500);
		expect(resolvePosition(["center", "alert"], [394, 152], 30)).toEqual([
			203, 93,
		]);
	});

	it("center, right and bottom, and the clamp that keeps a window on screen, are the desktop's too", () => {
		viewport(1100, 760);
		mountDesktop(800, 500);
		expect(resolvePosition(["center", "center"], [400, 200], 30)).toEqual([
			200, 150,
		]);
		expect(resolvePosition(["right", "bottom"], [400, 200], 30)).toEqual([
			400, 300,
		]);
		// A window saved where the browser window has room but the desktop
		// has none comes back inside the desktop.
		expect(clampWindowPositionToViewport([650, 520], [400, 200], 30)).toEqual([
			400, 300,
		]);
	});

	it("a desktop larger than the browser window keeps its windows in the part that shows", () => {
		viewport(1100, 760);
		mountDesktop(2000, 1500);
		expect(resolvePosition(["center", "center"], [400, 200], 0)).toEqual([
			350, 280,
		]);
		expect(clampWindowPositionToViewport([1500, 1200], [400, 200], 0)).toEqual([
			700, 560,
		]);
	});

	it("measures a desktop again when it is replaced or the browser window changes", () => {
		viewport(1100, 760);
		mountDesktop(800, 500);
		expect(resolvePosition(["center", "center"], [400, 200], 0)[0]).toBe(200);
		document.getElementById("classicyDesktop")?.remove();
		mountDesktop(600, 400);
		expect(resolvePosition(["center", "center"], [400, 200], 0)).toEqual([
			100, 100,
		]);
	});
});

// R2-M1: `--menu-bar-height` is the band windows keep clear of, 30 px under
// Platinum, whose bar is drawn 19 px tall; Mac OS counts the bar itself.
describe("the alert position counts the menu bar as it is drawn", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => {
		document.getElementById("classicyDesktop")?.remove();
		viewport(saved[0], saved[1]);
	});

	it("takes the screen bar's own height over the band's", () => {
		viewport(640, 480);
		// Platinum: a 19 px bar under a 30 px band. A 152 px alert sat at 89.
		mountDesktop(640, 480, 19);
		expect(resolvePosition(["center", "alert"], [394, 152], 30)[1]).toBe(
			19 + Math.floor((480 - 19 - 152) / 5),
		);
		expect(resolvePosition(["center", "alert"], [394, 152], 30)[1]).toBe(80);
		document.getElementById("classicyDesktop")?.remove();
		// System 7: the bar is the band, 20, as before.
		mountDesktop(640, 480, 20);
		expect(resolvePosition(["center", "alert"], [374, 129], 20)[1]).toBe(86);
	});

	it("falls back to the band where no screen bar is drawn (window placement: 0)", () => {
		viewport(640, 480);
		mountDesktop(640, 480);
		expect(resolvePosition(["center", "alert"], [100, 100], 0)[1]).toBe(76);
	});
});

// R2-M3: Mac OS has no half pixels. An alert 393 wide on a 640 px screen
// sat at x 123.5 under Platinum's exact centering, which also blurred its
// frame in Firefox at 2x.
describe("alerts are centered across on a whole pixel", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => viewport(saved[0], saved[1]));

	it("whatever the package's centering, at each of Mac OS's own places", () => {
		viewport(640, 480);
		for (const top of ["alert", "finderAlert", "standardFile"] as const) {
			expect(resolvePosition(["center", top], [393, 151.6], 20)[0], top).toBe(
				124,
			);
			expect(
				resolvePosition(["center", top], [393, 151.6], 20, "exact")[0],
				top,
			).toBe(124);
			expect(
				Number.isInteger(resolvePosition(["center", top], [393, 151.6], 20)[1]),
				top,
			).toBe(true);
		}
		// A plain centered window still follows the package's centering.
		expect(resolvePosition(["center", "center"], [393, 151], 20)).toEqual([
			123.5, 164.5,
		]);
		expect(
			resolvePosition(["center", "center"], [393, 151], 20, "wholePixel"),
		).toEqual([124, 165]);
	});
});

// The Standard File box, measured on Infinite Mac (re-review 2): Mac OS
// 8.1's (Stickies' Export Text…, 223 px tall) at y 71 on 640×480 and 129 on
// 1024×768; System 7.5.3's (227 px tall, 360 wide) at (140, 71) on 640×480.
// One rule fits all three: the bar's 20, then a fifth of the whole screen's
// height beside the box, rounded to the nearest pixel (rounded down, 7.5.3's
// would be at 70).
describe("the Standard File position", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => viewport(saved[0], saved[1]));

	it("is where Mac OS 8.1 and System 7.5.3 open the Standard File box", () => {
		viewport(640, 480);
		expect(resolvePosition(["center", "standardFile"], [344, 223], 20)[1]).toBe(
			71,
		);
		expect(resolvePosition(["center", "standardFile"], [360, 227], 20)).toEqual(
			[140, 71],
		);
		viewport(1024, 768);
		expect(resolvePosition(["center", "standardFile"], [344, 223], 20)[1]).toBe(
			129,
		);
		// Never above the bar's underside.
		viewport(640, 480);
		expect(resolvePosition(["center", "standardFile"], [100, 900], 20)[1]).toBe(
			20,
		);
	});
});

// R2-M2: the Finder's own alerts do not sit at the alert position. Mac OS
// 8.1's (Empty Trash, "the name is already taken", "the startup disk cannot
// be removed": one box, 374 × 104) has its top at y 87 on 640×480, 123 on
// 832×624 and 159 on 1024×768, centered across (x 133, 229, 325).
describe("the Finder's alert position", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => viewport(saved[0], saved[1]));

	it("is where the Mac OS 8.1 Finder opens its alerts, at all three sizes measured", () => {
		expect([
			CLASSICY_FINDER_ALERT_POSITION_DIVISOR,
			CLASSICY_FINDER_ALERT_POSITION_INSET,
		]).toEqual([4, 28]);
		for (const [w, h, x, y] of [
			[640, 480, 133, 87],
			[832, 624, 229, 123],
			[1024, 768, 325, 159],
		]) {
			viewport(w, h);
			expect(
				resolvePosition(["center", "finderAlert"], [374, 104], 20),
				`${w}×${h}`,
			).toEqual([x, y]);
			// The alert position is elsewhere (91, 120, 148).
			expect(resolvePosition(["center", "alert"], [374, 104], 20)[1]).not.toBe(
				y,
			);
		}
		// Never above the bar's underside.
		viewport(640, 480);
		expect(resolvePosition(["center", "finderAlert"], [100, 900], 20)[1]).toBe(
			20,
		);
	});
});

const App = ({ children }: { children: ReactNode }) => (
	<ClassicyApp id="Pos.app" name="Pos" icon="" addSystemMenu={false}>
		{children}
	</ClassicyApp>
);

const top = (appId: string, id: string) =>
	(document.getElementById(`${appId}_${id}`) as HTMLElement).style.top;

describe("alerts and fixed dialogs open at the alert position", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
		viewport(1024, 768);
		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: "Pos.app", name: "Pos", icon: "" },
			});
		});
	});

	// jsdom lays nothing out (no ResizeObserver): a window sized to its
	// content ([0, 0]) is placed as 0 × 0, so the alert position is the bar's
	// height (the theme's --menu-bar-height, 30) and a fifth of the 738 under
	// it, and the middle 384.
	const ALERT_TOP = `${30 + Math.floor((768 - 30) / 5)}px`;

	it("ClassicyAlert, fixed or movable, opens at the alert position, not in the middle", () => {
		render(
			<App>
				<ClassicyAlert id="fixed" appId="Pos.app" label="Stop." />
				<ClassicyAlert
					id="movable"
					appId="Pos.app"
					label="Careful."
					movable={true}
				/>
			</App>,
		);
		expect(top("Pos.app", "fixed")).toBe(ALERT_TOP);
		expect(top("Pos.app", "movable")).toBe(ALERT_TOP);
	});

	// The Finder's own alerts: where the active package's Finder opens them.
	// System 7.5.3's (114 px tall, y 89 on 640×480: the alert position) and a
	// package that says nothing: the alert position. Mac OS 8.1's (Platinum's
	// `layout.window.finderAlerts: "finderPosition"`): the Finder's own place.
	it('ClassicyAlert position="finderAlert" opens where the package\'s Finder opens its alerts', () => {
		const finder = (
			<App>
				<ClassicyAlert
					id="finder"
					appId="Pos.app"
					label="The Trash is empty."
					position="finderAlert"
				/>
			</App>
		);
		const { unmount } = render(finder);
		expect(top("Pos.app", "finder")).toBe(ALERT_TOP);
		unmount();
		registerClassicyAppearancePackage({
			id: "test-finder-alerts",
			name: "Finder alerts",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: "test-finder-alerts-default",
				package: "test-finder-alerts",
			},
			layout: {
				...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
				window: {
					...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.window,
					finderAlerts: "finderPosition",
				},
			},
		});
		try {
			// Another id: the first alert's record goes a tick after it unmounts.
			render(
				<App>
					<ClassicyAlert
						id="finder81"
						appId="Pos.app"
						label="The Trash is empty."
						position="finderAlert"
					/>
				</App>,
			);
			// 0 × 0 in jsdom: a quarter of the 768 less 28, under no bar drawn.
			expect(top("Pos.app", "finder81")).toBe(
				`${Math.floor((768 - 28) / 4)}px`,
			);
		} finally {
			resetClassicyAppearancePackagesForTests();
		}
	});

	it("a fixed modal ClassicyWindow at a centered top opens at the alert position; a movable one stays centered", () => {
		render(
			<App>
				<ClassicyWindow
					id="fixedDialog"
					appId="Pos.app"
					modal={true}
					movable={false}
					initialSize={[0, 0]}
					initialPosition={["center", "center"]}
				>
					<p>fixed</p>
				</ClassicyWindow>
				<ClassicyWindow
					id="alertWindow"
					appId="Pos.app"
					modal={true}
					type="error"
					initialSize={[0, 0]}
					initialPosition={["center", "center"]}
				>
					<p>alert</p>
				</ClassicyWindow>
				<ClassicyWindow
					id="movableDialog"
					appId="Pos.app"
					modal={true}
					initialSize={[0, 0]}
					initialPosition={["center", "center"]}
				>
					<p>movable</p>
				</ClassicyWindow>
			</App>,
		);
		expect(top("Pos.app", "fixedDialog")).toBe(ALERT_TOP);
		expect(top("Pos.app", "alertWindow")).toBe(ALERT_TOP);
		expect(top("Pos.app", "movableDialog")).toBe("384px");
	});
});
