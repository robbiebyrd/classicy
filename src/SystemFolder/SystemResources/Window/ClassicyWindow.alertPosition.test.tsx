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
import { classicyWindowRoom } from "@/SystemFolder/SystemResources/Window/ClassicyWindowRoom.internal";
import windows98 from "../../../../packages/appearance/windows98/src/windows98.json";

// Found by re-review 1 of the feature-review integration's shell items:
// Classicy centered its alerts in the middle of the screen, where Mac OS puts
// them at the alert position, "horizontally centered on the screen" with
// "one-fifth of the vertical desktop area (not including the menu bar) above
// it and the rest below" (HIGOS7 1995 p. 150). What Mac OS 8.1 places is the
// alert's structure, its frame and the 1 px shadow it casts (review of round
// 3, finding 8): Stickies' close alert, a 366 × 129 frame, at (136, 86) on a
// 640×480 screen, (232, 114) on 832×624 and (328, 143) on 1024×768, under
// its 20-row menu bar (Infinite Mac). The 374-wide box the earlier test used
// was the Finder's alert.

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

// Mac OS 8.1's: the bar drawn 20 rows, the frame's 1 px shadow.
const MAC_OS_8_1 = { menuBarUnderside: 20, shadow: [1, 1] as const };

describe("the alert position", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => viewport(saved[0], saved[1]));

	it("places the structure, frame and shadow, under the bar drawn, as Mac OS 8.1 places Stickies' alert", () => {
		expect(CLASSICY_ALERT_POSITION_DIVISOR).toBe(5);
		for (const [w, h, x, y] of [
			[640, 480, 136, 86],
			[832, 624, 232, 114],
			[1024, 768, 328, 143],
		]) {
			viewport(w, h);
			expect(
				resolvePosition(
					["center", "alert"],
					[366, 129],
					30,
					"exact",
					undefined,
					MAC_OS_8_1,
				),
				`${w}×${h}`,
			).toEqual([x, y]);
		}
		// A frame that casts no shadow (System 7.5.3's) is centered as it is.
		viewport(640, 480);
		expect(
			resolvePosition(["center", "alert"], [384, 114], 20, "exact", undefined, {
				menuBarUnderside: 20,
				shadow: [0, 0],
			}),
		).toEqual([128, 89]);
		// Never above the bar, even for a window taller than the screen.
		expect(resolvePosition(["center", "alert"], [100, 900], 20)[1]).toBe(20);
		// Window placement: no bar.
		expect(resolvePosition(["center", "alert"], [100, 100], 0)[1]).toBe(76);
	});

	it("is given the room it opens in", () => {
		viewport(1024, 768);
		expect(
			resolvePosition(
				["center", "alert"],
				[366, 129],
				30,
				"exact",
				[640, 480],
				MAC_OS_8_1,
			),
		).toEqual([136, 86]);
	});
});

// Re-review 2 of the shell items. A desktop embedded in a page is smaller
// than the browser window, and windows are positioned inside it: with the
// geometry of `bin/check-menus-on-desktop.ts --embed` (an 800 × 500 desktop
// at (100, 60) of a 1100 × 760 page) a 152 px alert sat at 145, the fifth of
// the browser window's height, where the desktop's is 93. The desktop is
// measured by `classicyDesktopBox` (`ClassicyDesktopBox.internal.ts`, the
// one definition window-core's drags share), its room by
// `classicyWindowRoom`.
type Box = { left: number; top: number; width: number; height: number };
const rectOf = ({ left, top, width, height }: Box) =>
	({
		left,
		top,
		width,
		height,
		right: left + width,
		bottom: top + height,
		x: left,
		y: top,
		toJSON: () => ({}),
	}) as DOMRect;

const mountDesktop = (
	width: number,
	height: number,
	options: {
		bar?: number;
		barShadow?: number;
		left?: number;
		top?: number;
	} = {},
) => {
	const box = {
		left: options.left ?? 0,
		top: options.top ?? 0,
		width,
		height,
	};
	const desktop = document.createElement("div");
	desktop.id = "classicyDesktop";
	desktop.className = "classicyDesktop";
	Object.defineProperty(desktop, "clientWidth", {
		configurable: true,
		get: () => box.width,
	});
	Object.defineProperty(desktop, "clientHeight", {
		configurable: true,
		get: () => box.height,
	});
	desktop.getBoundingClientRect = () => rectOf(box);
	if (options.bar !== undefined) {
		// The screen bar as the base sheet draws it: a box `bar` px tall, and
		// its menu's outer shadow (Platinum's 2 px bottom line) below it.
		const nav = document.createElement("nav");
		nav.className = "classicyDesktopMenuBar";
		const bar = { left: box.left, top: box.top, width, height: options.bar };
		nav.getBoundingClientRect = () => rectOf(bar);
		const menu = document.createElement("ul");
		menu.className = "classicyDesktopMenu";
		menu.getBoundingClientRect = () => rectOf(bar);
		if (options.barShadow) {
			menu.style.boxShadow = `${options.barShadow}px ${options.barShadow}px 0 0 black`;
		}
		nav.append(menu);
		desktop.append(nav);
	}
	document.body.append(desktop);
	return { desktop, box };
};

// A page that hides its overflow (`html { overflow: hidden }`, the
// viewport's): the user can never scroll to a part of the desktop past the
// browser window. (jsdom lays out no body box, so the body, which would clip
// at its own box, keeps its default.)
const hidePageOverflow = () => {
	document.documentElement.style.overflow = "hidden";
};

describe("a window is placed in the desktop it opens in, not the browser window", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => {
		document.getElementById("classicyDesktop")?.remove();
		document.getElementById("classicy-test-host")?.remove();
		document.documentElement.style.overflow = "";
		document.body.style.overflow = "";
		viewport(saved[0], saved[1]);
	});

	it("the alert position is the fifth of the desktop's free height, centered in its width", () => {
		viewport(1100, 760);
		// With no desktop laid out, the browser window's: the old place.
		expect(resolvePosition(["center", "alert"], [394, 152], 30)).toEqual([
			353, 145,
		]);
		mountDesktop(800, 500, { left: 100, top: 60 });
		expect(resolvePosition(["center", "alert"], [394, 152], 30)).toEqual([
			203, 93,
		]);
	});

	it("center, right and bottom, and the clamp that keeps a window on screen, are the desktop's too", () => {
		viewport(1100, 760);
		mountDesktop(800, 500, { left: 100, top: 60 });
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
		hidePageOverflow();
		mountDesktop(2000, 1500);
		expect(classicyWindowRoom()).toEqual([1100, 760]);
		expect(resolvePosition(["center", "center"], [400, 200], 0)).toEqual([
			350, 280,
		]);
		expect(clampWindowPositionToViewport([1500, 1200], [400, 200], 0)).toEqual([
			700, 560,
		]);
	});

	// Review of round 3, finding 22: the room was the viewport's size counted
	// from the desktop's corner, so on a desktop set 100 px in and 60 down a
	// window at the room's right and bottom ended 100 px past the browser
	// window's right edge and 60 past its bottom.
	it("a larger desktop set into its page keeps its windows inside the browser window", () => {
		viewport(1100, 760);
		hidePageOverflow();
		mountDesktop(2000, 1500, { left: 100, top: 60 });
		expect(classicyWindowRoom()).toEqual([1000, 700]);
		const [x, y] = resolvePosition(["right", "bottom"], [400, 200], 0);
		expect([x, y]).toEqual([600, 500]);
		// Its far corner, in the page: inside the 1100 × 760 browser window.
		expect([100 + x + 400, 60 + y + 200]).toEqual([1100, 760]);
		expect(clampWindowPositionToViewport([1500, 1200], [400, 200], 0)).toEqual([
			600, 500,
		]);
		// A desktop scrolled up past the browser window's top counts from its
		// corner, as a screen does: the browser window's height at most.
		document.getElementById("classicyDesktop")?.remove();
		mountDesktop(2000, 1500, { left: 0, top: -300 });
		expect(classicyWindowRoom()).toEqual([1100, 760]);
	});

	// Review of round 5 (round 2 findings 1 and 2): the room was cut where the
	// browser window ends, so a desktop below the fold of a page that scrolls
	// had a room 0 px tall, and one partly in view the part that showed.
	it("a desktop on a page that scrolls has its whole box, however the page is scrolled", () => {
		viewport(1100, 760);
		// Below the fold, and partly in view.
		for (const top of [900, 600, 400, -200]) {
			mountDesktop(800, 500, { left: 100, top });
			expect(classicyWindowRoom()).toEqual([800, 500]);
			expect(resolvePosition(["center", "center"], [400, 200], 30)).toEqual([
				200, 150,
			]);
			document.getElementById("classicyDesktop")?.remove();
		}
		// Larger than the browser window, on a page that scrolls: the user
		// can scroll to all of it.
		mountDesktop(2000, 1500, { left: 100, top: 60 });
		expect(classicyWindowRoom()).toEqual([2000, 1500]);
	});

	it("cuts only on an axis the page cannot scroll, and at an ancestor that clips without scrolling", () => {
		viewport(1100, 760);
		// The root hides only its horizontal overflow: the room is cut across.
		document.documentElement.style.overflowX = "hidden";
		mountDesktop(2000, 1500, { left: 100, top: 900 });
		expect(classicyWindowRoom()).toEqual([1000, 1500]);
		document.getElementById("classicyDesktop")?.remove();
		document.documentElement.style.overflowX = "";
		// The body's overflow is the viewport's while the root's is visible.
		document.body.style.overflowY = "hidden";
		mountDesktop(2000, 1500, { left: 100, top: 60 });
		expect(classicyWindowRoom()).toEqual([2000, 700]);
		document.getElementById("classicyDesktop")?.remove();
		document.body.style.overflowY = "";
		// A host box that clips (overflow hidden) cuts at its padding box; one
		// that scrolls (overflow auto) cuts nothing.
		const host = document.createElement("div");
		host.id = "classicy-test-host";
		host.style.overflow = "hidden";
		Object.defineProperty(host, "clientWidth", { get: () => 600 });
		Object.defineProperty(host, "clientHeight", { get: () => 400 });
		host.getBoundingClientRect = () => new DOMRect(50, 40, 600, 400);
		document.body.append(host);
		const { desktop } = mountDesktop(800, 500, { left: 100, top: 60 });
		host.append(desktop);
		expect(classicyWindowRoom()).toEqual([550, 380]);
		host.style.overflow = "auto";
		expect(classicyWindowRoom()).toEqual([800, 500]);
	});

	it("measures the desktop on every call: replaced, resized, or under a new browser window", () => {
		viewport(1100, 760);
		hidePageOverflow();
		mountDesktop(800, 500);
		expect(resolvePosition(["center", "center"], [400, 200], 0)[0]).toBe(200);
		document.getElementById("classicyDesktop")?.remove();
		const { box } = mountDesktop(2000, 1500);
		expect(resolvePosition(["center", "center"], [400, 200], 0)).toEqual([
			350, 280,
		]);
		// The same element, the browser window smaller (finding 21, m02).
		viewport(900, 600);
		expect(resolvePosition(["center", "center"], [400, 200], 0)).toEqual([
			250, 200,
		]);
		// The same element, its own box smaller (finding 21, m04).
		box.width = 600;
		box.height = 400;
		expect(resolvePosition(["center", "center"], [400, 200], 0)).toEqual([
			100, 100,
		]);
	});
});

// R2-M1, and the review of round 3 (finding 12): `--menu-bar-height` is the
// band windows keep clear of, 30 px under Platinum; Mac OS counts the bar it
// draws. The bar is measured as window-core's drag bounds measure it
// (`classicyScreenMenuBarUnderside`: its box and its menu's outer shadow),
// so the alert position and a drag count the same bar: 21 rows under
// Platinum today (a 19 px box and a 2 px shadow), 20 under System 7 and in
// Mac OS 8.1.
describe("the alert position counts the menu bar as it is drawn", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => {
		document.getElementById("classicyDesktop")?.remove();
		viewport(saved[0], saved[1]);
	});

	it("takes the screen bar's painted underside over the band's height", () => {
		viewport(640, 480);
		mountDesktop(640, 480, { bar: 19, barShadow: 2 });
		expect(resolvePosition(["center", "alert"], [394, 152], 30)[1]).toBe(
			21 + Math.floor((480 - 21 - 152) / 5),
		);
		document.getElementById("classicyDesktop")?.remove();
		// A bar drawn 20 rows, Mac OS 8.1's: Stickies' alert at 86.
		mountDesktop(640, 480, { bar: 20 });
		expect(
			resolvePosition(["center", "alert"], [366, 129], 30, "exact", undefined, {
				shadow: [1, 1],
			}),
		).toEqual([136, 86]);
	});

	it("falls back to the band where no screen bar is drawn (window placement: 0)", () => {
		viewport(640, 480);
		mountDesktop(640, 480);
		expect(resolvePosition(["center", "alert"], [100, 100], 0)[1]).toBe(76);
	});
});

// R2-M3: Mac OS has no half pixels. An alert 393 wide on a 640 px screen
// sat at x 123.5 under Platinum's exact centering, which also blurred its
// frame in Firefox at 2x. Mac OS divides as integers: the alert and
// Standard File places round down (finding 8), the Finder's centers its
// even-width box exactly and is kept rounded.
describe("alerts are centered across on a whole pixel", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => viewport(saved[0], saved[1]));

	it("whatever the package's centering, at each of Mac OS's own places", () => {
		viewport(640, 480);
		for (const [top, x] of [
			["alert", 123],
			["standardFile", 123],
			["finderAlert", 124],
		] as const) {
			expect(resolvePosition(["center", top], [393, 151.6], 20)[0], top).toBe(
				x,
			);
			expect(
				resolvePosition(["center", top], [393, 151.6], 20, "exact")[0],
				top,
			).toBe(x);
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

// The Standard File box, measured on Infinite Mac: Mac OS 8.1's (Stickies'
// Export Text…, a 356 × 223 frame and its 1 px shadow) at (141, 71) on
// 640×480, (237, 100) on 832×624 and y 129 on 1024×768; System 7.5.3's
// (360 × 227, no shadow) at (140, 71) on 640×480. One rule fits all: the
// bar's 20, then a fifth of the whole screen's height beside the frame,
// rounded to the nearest pixel (rounded down, 7.5.3's would be at 70), and
// across as an alert.
describe("the Standard File position", () => {
	const saved = [window.innerWidth, window.innerHeight];
	afterEach(() => {
		document.getElementById("classicyDesktop")?.remove();
		viewport(saved[0], saved[1]);
	});

	it("is where Mac OS 8.1 and System 7.5.3 open the Standard File box", () => {
		const at = (size: [number, number], shadow: readonly [number, number]) =>
			resolvePosition(
				["center", "standardFile"],
				size,
				30,
				"exact",
				undefined,
				{
					menuBarUnderside: 20,
					shadow,
				},
			);
		viewport(640, 480);
		expect(at([356, 223], [1, 1])).toEqual([141, 71]);
		expect(at([360, 227], [0, 0])).toEqual([140, 71]);
		viewport(832, 624);
		expect(at([356, 223], [1, 1])).toEqual([237, 100]);
		viewport(1024, 768);
		expect(at([356, 223], [1, 1])[1]).toBe(129);
		// Never above the bar's underside.
		viewport(640, 480);
		expect(at([100, 900], [0, 0])[1]).toBe(20);
	});

	// Finding 21, m08: the box counted the 30 px band, not the bar drawn,
	// and no test drew a bar.
	it("counts the bar drawn, not the band windows keep clear of", () => {
		viewport(640, 480);
		mountDesktop(640, 480, { bar: 19, barShadow: 2 });
		expect(resolvePosition(["center", "standardFile"], [344, 223], 30)[1]).toBe(
			21 + Math.round((480 - 223) / 5),
		);
		document.getElementById("classicyDesktop")?.remove();
		mountDesktop(640, 480, { bar: 20 });
		expect(resolvePosition(["center", "standardFile"], [344, 223], 30)[1]).toBe(
			71,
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

	// Mac OS 8.5's Finder opens the same alert as a movable alert box: its
	// 104 rows of content where 8.1's fixed box was (its black line at y 87,
	// 123 and 159) and the 20-row title bar and its line, 21 rows, above
	// them: a 374 × 125 window at (133, 66), (229, 102) and (325, 138)
	// (Infinite Mac, Put Away of the startup disk and Empty Trash).
	it("places a movable Finder alert's content where 8.1's fixed box was, its title bar above", () => {
		for (const [w, h, x, y] of [
			[640, 480, 133, 66],
			[832, 624, 229, 102],
			[1024, 768, 325, 138],
		]) {
			viewport(w, h);
			expect(
				resolvePosition(
					["center", "finderAlert"],
					[374, 125],
					30,
					"wholePixel",
					undefined,
					{ menuBarUnderside: 20, shadow: [1, 1], titleBar: 21 },
				),
				`${w}×${h}`,
			).toEqual([x, y]);
			// The content's top line is where the fixed box's top was.
			expect(y + 21).toBe(Math.floor((h - 104 - 28) / 4));
		}
		// A window with no title bar is placed as before.
		viewport(640, 480);
		expect(
			resolvePosition(
				["center", "finderAlert"],
				[374, 104],
				30,
				"exact",
				undefined,
				{
					menuBarUnderside: 20,
					titleBar: 0,
				},
			),
		).toEqual([133, 87]);
		// Never above the bar's underside.
		expect(
			resolvePosition(
				["center", "finderAlert"],
				[100, 900],
				30,
				"exact",
				undefined,
				{
					menuBarUnderside: 20,
					titleBar: 21,
				},
			)[1],
		).toBe(20);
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

// Final review, finding 2: Windows 98's message boxes open centered in the
// work area, as user32's MessageBox centers its box (Wine's
// `MSGBOX_OnInit`), not at Mac OS's alert position. Its layout says so
// (`layout.window.alertPosition: "center"`), and every alert, a Finder's
// included, and every fixed modal then opens where a centered window does.
describe("a package whose alerts open centered (Windows 98)", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
		viewport(1024, 768);
		registerClassicyAppearancePackage({
			id: "test-windows98-alerts",
			name: "Windows 98 alerts",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: "test-windows98-alerts-default",
				package: "test-windows98-alerts",
			},
			layout: windows98.layout as never,
		});
		act(() => {
			dispatch({
				type: "ClassicyAppOpen",
				app: { id: "Pos.app", name: "Pos", icon: "" },
			});
		});
	});
	afterEach(() => resetClassicyAppearancePackagesForTests());

	it("declares it in Windows 98's layout", () => {
		expect(windows98.layout.window.alertPosition).toBe("center");
	});

	it("opens a message box, a Finder alert and a fixed modal where a centered window opens", () => {
		render(
			<App>
				<ClassicyAlert id="fixed" appId="Pos.app" label="Finished." />
				<ClassicyAlert
					id="movable"
					appId="Pos.app"
					label="Careful."
					movable={true}
				/>
				<ClassicyAlert
					id="finder"
					appId="Pos.app"
					label="The Recycle Bin is empty."
					position="finderAlert"
				/>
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
					id="centered"
					appId="Pos.app"
					initialSize={[0, 0]}
					initialPosition={["center", "center"]}
				>
					<p>centered</p>
				</ClassicyWindow>
			</App>,
		);
		const centered = top("Pos.app", "centered");
		// jsdom lays nothing out, so each is placed as 0 × 0: the middle of
		// the work area, (height - taskbar - 0) / 2, never a fifth of it.
		const middle = Number.parseFloat(centered);
		expect(middle).toBeGreaterThan((768 - 30) / 5 + 30);
		for (const id of ["fixed", "movable", "finder", "fixedDialog"])
			expect(top("Pos.app", id), id).toBe(centered);
	});

	// Review round 2, finding 3: a box of a known size, so the place is
	// measured, not only its being the centered window's. A 308 × 124
	// message box, fixed or movable, at either top an alert takes, opens
	// (work height - 124) / 2 down, as user32 centers it; at Mac OS's alert
	// position it would open a fifth of the free height down.
	it("opens a 308 × 124 message box at (work height - 124) / 2", () => {
		render(
			<App>
				<ClassicyWindow
					id="alertTop"
					appId="Pos.app"
					modal={true}
					type="error"
					initialSize={[308, 124]}
					initialPosition={["center", "alert"]}
				>
					<p>alert</p>
				</ClassicyWindow>
				<ClassicyWindow
					id="fixedCenter"
					appId="Pos.app"
					modal={true}
					movable={false}
					initialSize={[308, 124]}
					initialPosition={["center", "center"]}
				>
					<p>fixed</p>
				</ClassicyWindow>
				<ClassicyWindow
					id="movableAlert"
					appId="Pos.app"
					modal={true}
					initialSize={[308, 124]}
					initialPosition={["center", "alert"]}
				>
					<p>movable</p>
				</ClassicyWindow>
			</App>,
		);
		// Windows 98 draws no screen menu bar, and no taskbar is mounted
		// here, so the work area is the whole 1024 × 768: the box at
		// ((1024 - 308) / 2, (768 - 124) / 2), where the alert position
		// would put its top at (768 - 124) / 5, 128.
		for (const id of ["alertTop", "fixedCenter", "movableAlert"]) {
			const el = document.getElementById(`Pos.app_${id}`) as HTMLElement;
			expect(el.style.left, id).toBe(`${(1024 - 308) / 2}px`);
			expect(el.style.top, id).toBe(`${(768 - 124) / 2}px`);
		}
	});
});
