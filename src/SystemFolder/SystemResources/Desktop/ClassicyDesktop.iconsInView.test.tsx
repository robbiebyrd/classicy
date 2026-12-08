import "@/__tests__/withPlatinum";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	type ClassicyStore,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { classicyDesktopIconEventHandler } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconContext";
import { classicyDesktopIconsBroughtIntoView } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconReach.internal";

// Review of fix round 4, finding 14: the reducer that brings icons back into
// a smaller desktop was tested alone; nothing checked that the desktop asks
// for it when it mounts (a session saved on a larger desktop, restored on a
// smaller one), when its box resizes (a browser window shrunk), or when the
// browser window shrinks under a desktop larger than it, nor that hidden
// icons leave their cells free and that an icon goes to the cell nearest
// where it would show.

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

const shown = () =>
	useAppManager
		.getState()
		.System.Manager.Desktop.icons.filter(
			(icon) => !icon.hidden && icon.location,
		)
		.map((icon) => [icon.appId, icon.location as [number, number]] as const);

// Every icon's middle (a 96 px cell under Platinum's default theme) on a
// room `w` wide and `h` high.
const allInReach = (w: number, h: number) =>
	shown().every(([, [x, y]]) => x + 48 >= 0 && x + 48 < w && y + 48 < h);

const desktop = () => (
	<ClassicyAppManagerProvider>
		<ClassicyDesktop controlStrip={false} />
	</ClassicyAppManagerProvider>
);

describe("the desktop brings its icons into view", () => {
	const realResizeObserver = globalThis.ResizeObserver;
	let observers: (() => void)[] = [];
	beforeEach(() => {
		observers = [];
		globalThis.ResizeObserver = class {
			constructor(callback: () => void) {
				observers.push(callback);
			}
			observe() {}
			unobserve() {}
			disconnect() {}
		} as unknown as typeof ResizeObserver;
		useAppManager.setState(DefaultAppManagerState, true);
	});
	afterEach(() => {
		document.documentElement.style.overflow = "";
		globalThis.ResizeObserver = realResizeObserver;
		useAppManager.setState(DefaultAppManagerState, true);
		setViewport(1024, 768);
	});

	it("when it mounts with a session saved on a larger desktop", () => {
		setViewport(1100, 760);
		const first = render(desktop());
		// The icons the 1100 × 760 desktop registered, some past 640.
		expect(shown().some(([, [x]]) => x >= 640)).toBe(true);
		const saved = JSON.parse(JSON.stringify(useAppManager.getState()));
		first.unmount();
		// A reload on a smaller screen: the icons come back registered, at
		// their saved places (a re-registration lays nothing out again).
		useAppManager.setState(saved, true);
		setViewport(640, 480);
		render(desktop());
		expect(shown().length).toBeGreaterThan(0);
		expect(allInReach(640, 480)).toBe(true);
	});

	it("when its box shrinks while it is mounted", () => {
		setViewport(1100, 760);
		render(desktop());
		expect(shown().some(([, [x]]) => x >= 640)).toBe(true);
		const root = document.getElementById("classicyDesktop") as HTMLElement;
		Object.defineProperty(root, "clientWidth", {
			configurable: true,
			get: () => 640,
		});
		Object.defineProperty(root, "clientHeight", {
			configurable: true,
			get: () => 480,
		});
		act(() => {
			for (const callback of observers) callback();
		});
		expect(allInReach(640, 480)).toBe(true);
	});

	it("when the browser window shrinks under a desktop larger than it", () => {
		setViewport(1100, 760);
		// On a page that hides its overflow: the user cannot scroll to the
		// rest of the desktop.
		document.documentElement.style.overflow = "hidden";
		render(desktop());
		const root = document.getElementById("classicyDesktop") as HTMLElement;
		// A host's fixed 2000 × 1500 desktop at the page's corner: its own box
		// never changes, so no ResizeObserver fires.
		Object.defineProperty(root, "clientWidth", {
			configurable: true,
			get: () => 2000,
		});
		Object.defineProperty(root, "clientHeight", {
			configurable: true,
			get: () => 1500,
		});
		root.getBoundingClientRect = () => new DOMRect(0, 0, 2000, 1500);
		setViewport(640, 480);
		act(() => {
			window.dispatchEvent(new Event("resize"));
		});
		expect(allInReach(640, 480)).toBe(true);
	});
});

describe("ClassicyDesktopIconBringIntoView's choice of cells", () => {
	afterEach(() => setViewport(1024, 768));

	const store = (
		icons: { location: [number, number]; hidden?: boolean }[],
	): ClassicyStore =>
		({
			System: {
				Manager: {
					Appearance: { activeTheme: getTheme("default") },
					Desktop: {
						icons: icons.map((icon, i) => ({
							appId: `${i}.app`,
							appName: `${i}`,
							icon: "",
							kind: "app_shortcut",
							...icon,
						})),
						selectedIcons: [],
					},
				},
			},
		}) as unknown as ClassicyStore;

	it("leaves a hidden icon's cell free", () => {
		setViewport(640, 480);
		// Platinum's first cell in a 640 room: 640 - 80 (Mac OS 8.5's
		// 80 px column pitch) across, 27 down.
		const ds = store([
			{ location: [560, 27], hidden: true },
			{ location: [992, 27] },
		]);
		classicyDesktopIconEventHandler(ds, {
			type: "ClassicyDesktopIconBringIntoView",
		});
		expect(ds.System.Manager.Desktop.icons[1].location).toEqual([560, 27]);
		expect(ds.System.Manager.Desktop.icons[0].location).toEqual([560, 27]);
	});

	it("takes the free cell nearest the place the icon would show at, not its stored one", () => {
		// The right column's first three cells taken; from (992, 48) held in
		// the 640 room, at (544, 48), the next column's (424, 48) is nearer
		// than the column's last cell (532, 372); from (992, 48) itself the
		// last cell would be.
		const cells: [number, number][] = [];
		for (const x of [532, 424, 316]) {
			for (const y of [48, 156, 264, 372]) cells.push([x, y]);
		}
		const moved = classicyDesktopIconsBroughtIntoView(
			[
				[532, 48],
				[532, 156],
				[532, 264],
				[992, 48],
			],
			[96, 96],
			[640, 480],
			cells,
		);
		expect([...moved.entries()]).toEqual([[3, [424, 48]]]);
	});
});
