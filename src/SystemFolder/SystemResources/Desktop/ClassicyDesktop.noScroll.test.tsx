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
	holdClassicyDesktopOrigin,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopBox.internal";
import { classicyCssRules } from "../../../../bin/classicyCssCascade";

/**
 * The desktop never scrolls its page or itself, wherever a window is left
 * (past an edge, or below a desktop that shrank): `.classicyDesktop` is the
 * containing block of what is placed on it and clips it, with `overflow:
 * clip` (no scroll container at all) over an `overflow: hidden` fallback
 * that `ClassicyDesktop` holds at its origin. jsdom runs no layout, so the
 * compiled stylesheet is read here and a browser measures the rest (the
 * window-core report).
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

	it("clips with no scroll container, over a hidden fallback for a browser without clip", () => {
		const overflow = desktopRule()
			.declarations.filter(([property]) => property === "overflow")
			.map(([, value]) => value);
		expect(overflow).toEqual(["hidden", "clip"]);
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
