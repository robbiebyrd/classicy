import "@/__tests__/withPlatinum";
import path from "node:path";
import { fireEvent, render } from "@testing-library/react";
import * as sass from "sass";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import {
	classicyContainingBlockOrigin,
	classicyDesktopBox,
	classicyPointWithinDesktop,
	classicyPublishedDesktopSize,
	holdClassicyDesktopOrigin,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";
import { classicyCssRules } from "../../../../bin/classicyCssCascade";

/**
 * The desktop never scrolls its page or itself, wherever a window is left
 * (past an edge, or below a desktop that shrank): `.classicyDesktop` is the
 * containing block of what is placed on it and clips it with `overflow:
 * hidden`, a scroll container that takes the browser's scroll into view of
 * what it cuts off (so the page never gets it) and that `ClassicyDesktop`
 * holds at its origin. jsdom runs no layout, so the compiled stylesheet is
 * read here and a browser measures the rest (the window-core report).
 */

const css = sass.compile(
	path.resolve(
		process.cwd(),
		"src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scss",
	),
	{ style: "expanded" },
).css;

const desktopRule = () => {
	const rule = classicyCssRules(css).find(
		(r) => r.selector.trim() === ".classicyDesktop",
	);
	if (!rule) throw new Error("no .classicyDesktop rule");
	return rule;
};

describe("ClassicyDesktop.scss: the desktop clips what is placed on it", () => {
	it("is the containing block of its windows and icons", () => {
		expect(desktopRule().declarations).toContainEqual(["position", "relative"]);
	});

	it("clips with a held hidden box, never clip: the scroll of a focus inside it stops at the desktop", () => {
		// With `clip` the desktop is no scroll container, so a focus or a Tab
		// into a control cut off inside it scrolled the host's page (an
		// embedded desktop in a page taller than the viewport); a `hidden` box
		// takes that scroll, and ClassicyDesktop undoes it (below).
		const overflow = desktopRule()
			.declarations.filter(([property]) => property === "overflow")
			.map(([, value]) => value);
		expect(overflow).toEqual(["hidden"]);
	});
});

describe("holdClassicyDesktopOrigin", () => {
	it("puts the desktop's own scroll back at its origin", () => {
		const root = document.createElement("div");
		root.scrollTop = 120;
		root.scrollLeft = 40;
		holdClassicyDesktopOrigin({ target: root, currentTarget: root });
		expect(root.scrollTop).toBe(0);
		expect(root.scrollLeft).toBe(0);
	});

	it("leaves a scroll of something inside the desktop alone", () => {
		const root = document.createElement("div");
		const list = document.createElement("div");
		root.append(list);
		root.scrollTop = 0;
		list.scrollTop = 33;
		holdClassicyDesktopOrigin({ target: list, currentTarget: root });
		expect(list.scrollTop).toBe(33);
	});
});

describe("ClassicyDesktop holds itself at its origin", () => {
	afterEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
		vi.restoreAllMocks();
	});

	it("undoes a scroll of its root (a browser whose overflow: hidden box a focus or a find scrolled)", () => {
		render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop controlStrip={false} />
			</ClassicyAppManagerProvider>,
		);
		const root = document.getElementById("classicyDesktop") as HTMLElement;
		root.scrollTop = 250;
		root.scrollLeft = 30;
		fireEvent.scroll(root);
		expect(root.scrollTop).toBe(0);
		expect(root.scrollLeft).toBe(0);
	});
});

describe("the desktop's box", () => {
	afterEach(() => {
		document.getElementById("classicyDesktop")?.remove();
		vi.restoreAllMocks();
	});

	const desktopAt = (left: number, top: number, w: number, h: number) => {
		const desktop = document.createElement("div");
		desktop.id = "classicyDesktop";
		desktop.className = "classicyDesktop";
		Object.defineProperty(desktop, "clientWidth", { get: () => w });
		Object.defineProperty(desktop, "clientHeight", { get: () => h });
		desktop.getBoundingClientRect = () =>
			({
				left,
				top,
				width: w,
				height: h,
				right: left + w,
				bottom: top + h,
			}) as DOMRect;
		document.body.append(desktop);
		return desktop;
	};

	it("is the desktop's own, where it is in the page", () => {
		const desktop = desktopAt(120, 90, 800, 500);
		const inside = document.createElement("div");
		desktop.append(inside);
		expect(classicyDesktopBox(inside)).toEqual({
			left: 120,
			top: 90,
			width: 800,
			height: 500,
		});
		expect(classicyDesktopBox()).toEqual({
			left: 120,
			top: 90,
			width: 800,
			height: 500,
		});
	});

	it("is the viewport's with no desktop, or one not laid out", () => {
		const viewport = {
			left: 0,
			top: 0,
			width: window.innerWidth,
			height: window.innerHeight,
		};
		expect(classicyDesktopBox()).toEqual(viewport);
		desktopAt(120, 90, 0, 0);
		expect(classicyDesktopBox()).toEqual(viewport);
	});

	it("gives a window's containing block's corner: its offset parent's padding box", () => {
		const desktop = desktopAt(120, 90, 800, 500);
		const win = document.createElement("div");
		desktop.append(win);
		// jsdom lays nothing out, so nothing has an offset parent.
		expect(classicyContainingBlockOrigin(win)).toEqual([0, 0]);
		Object.defineProperty(win, "offsetParent", { get: () => desktop });
		expect(classicyContainingBlockOrigin(win)).toEqual([120, 90]);
		expect(classicyContainingBlockOrigin(null)).toEqual([0, 0]);
	});
});

describe("the desktop's box with a border a host gives it", () => {
	afterEach(() => {
		document.getElementById("classicyDesktop")?.remove();
		vi.restoreAllMocks();
	});

	it("starts inside the border: the padding box, which its windows and icons count from", () => {
		const desktop = document.createElement("div");
		desktop.id = "classicyDesktop";
		desktop.className = "classicyDesktop";
		Object.defineProperty(desktop, "clientWidth", { get: () => 790 });
		Object.defineProperty(desktop, "clientHeight", { get: () => 486 });
		Object.defineProperty(desktop, "clientLeft", { get: () => 5 });
		Object.defineProperty(desktop, "clientTop", { get: () => 7 });
		desktop.getBoundingClientRect = () =>
			({
				left: 120,
				top: 90,
				width: 800,
				height: 500,
				right: 920,
				bottom: 590,
			}) as DOMRect;
		document.body.append(desktop);
		const win = document.createElement("div");
		desktop.append(win);
		Object.defineProperty(win, "offsetParent", { get: () => desktop });

		expect(classicyDesktopBox(win)).toEqual({
			left: 125,
			top: 97,
			width: 790,
			height: 486,
		});
		expect(classicyContainingBlockOrigin(win)).toEqual([125, 97]);
	});
});

describe("a point held to the desktop's box", () => {
	const desktop = { left: 120, top: 90, width: 800, height: 500 };

	it("is the point inside it, and the nearest of its pixels outside it", () => {
		expect(classicyPointWithinDesktop([300, 200], desktop)).toEqual([300, 200]);
		expect(classicyPointWithinDesktop([5000, 5000], desktop)).toEqual([
			919, 589,
		]);
		expect(classicyPointWithinDesktop([0, -86], desktop)).toEqual([120, 90]);
		expect(classicyPointWithinDesktop([7, 8], null)).toEqual([7, 8]);
	});
});

describe("the desktop's size, published for its reducers", () => {
	afterEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
		vi.restoreAllMocks();
	});

	it("is the desktop's own while it is mounted, the viewport's after", () => {
		const size = (name: "clientWidth" | "clientHeight", value: number) =>
			vi.spyOn(HTMLElement.prototype, name, "get").mockImplementation(function (
				this: HTMLElement,
			) {
				return this.id === "classicyDesktop" ? value : 0;
			});
		size("clientWidth", 800);
		size("clientHeight", 500);
		const { unmount } = render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop controlStrip={false} />
			</ClassicyAppManagerProvider>,
		);
		expect(classicyPublishedDesktopSize()).toEqual({ width: 800, height: 500 });
		unmount();
		expect(classicyPublishedDesktopSize()).toEqual({
			width: window.innerWidth,
			height: window.innerHeight,
		});
	});
});
