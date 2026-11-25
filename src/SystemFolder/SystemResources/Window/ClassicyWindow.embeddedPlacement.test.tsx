// A window with no record opens on the desktop's box, not the viewport's,
// even when an embedded desktop mounts in the same commit as the window (a
// window open at boot): on that first render the desktop has no box yet, so
// the window is placed again once it is in the page, before it registers.
// jsdom runs no layout: the desktop's box is modeled below, an 800 x 500
// desktop at +120+90 in jsdom's 1024 x 768 viewport (the `--embed` geometry
// of bin/check-menus-on-desktop.ts).

import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@/__tests__/test-utils";
import {
	type ClassicyStoreSystemApp,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({ useSoundDispatch: () => () => {} }),
);
vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({ useClassicyAnalytics: () => ({ track: () => {}, page: () => {} }) }),
);
vi.mock(
	"@/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
	() => ({}),
);

const APP = "Placed.app";
const DESKTOP: [number, number, number, number] = [120, 90, 800, 500];
const SIZE: [number, number] = [200, 100];

const storedPosition = () =>
	getAppWindow(
		useAppManager.getState().System.Manager.Applications.apps[APP],
		"win",
	)?.position;

let clientWidth: PropertyDescriptor | undefined;
let clientHeight: PropertyDescriptor | undefined;

beforeEach(() => {
	const app: ClassicyStoreSystemApp = {
		id: APP,
		name: "Placed",
		icon: "",
		open: true,
		focused: true,
		windows: {},
	};
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
		useAppManager.setState((state) => ({
			...state,
			System: {
				...state.System,
				Manager: {
					...state.System.Manager,
					Applications: {
						...state.System.Manager.Applications,
						apps: { ...state.System.Manager.Applications.apps, [APP]: app },
					},
				},
			},
		}));
	});
	clientWidth = Object.getOwnPropertyDescriptor(
		Element.prototype,
		"clientWidth",
	);
	clientHeight = Object.getOwnPropertyDescriptor(
		Element.prototype,
		"clientHeight",
	);
	const sized = (value: number) =>
		function (this: Element) {
			return this.classList.contains("classicyDesktop") ? value : 0;
		};
	Object.defineProperty(Element.prototype, "clientWidth", {
		configurable: true,
		get: sized(DESKTOP[2]),
	});
	Object.defineProperty(Element.prototype, "clientHeight", {
		configurable: true,
		get: sized(DESKTOP[3]),
	});
	vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
		function (this: Element) {
			const [left, top, width, height] = this.classList.contains(
				"classicyDesktop",
			)
				? DESKTOP
				: this.classList.contains("classicyWindow")
					? [0, 0, ...SIZE]
					: [0, 0, 0, 0];
			return {
				left,
				top,
				width,
				height,
				right: left + width,
				bottom: top + height,
				x: left,
				y: top,
				toJSON: () => {},
			} as DOMRect;
		},
	);
});

afterEach(() => {
	if (clientWidth)
		Object.defineProperty(Element.prototype, "clientWidth", clientWidth);
	if (clientHeight)
		Object.defineProperty(Element.prototype, "clientHeight", clientHeight);
	vi.restoreAllMocks();
});

describe("a window opening with an embedded desktop", () => {
	it("is centered on the desktop's box, not the viewport's, when both mount together", () => {
		const opened: unknown[] = [];
		const stop = useAppManager.subscribe((state) => {
			const position = getAppWindow(
				state.System.Manager.Applications.apps[APP],
				"win",
			)?.position;
			if (position && opened.length === 0) opened.push(position);
		});
		const { container } = render(
			createElement(
				"div",
				{ id: "classicyDesktop", className: "classicyDesktop" },
				createElement(
					ClassicyWindow,
					{
						id: "win",
						appId: APP,
						title: "Placed",
						initialSize: SIZE,
						initialPosition: ["center", "center"],
					},
					createElement("p", null, "content"),
				),
			),
		);
		stop();

		// Centered in 800 x 500 (in the 1024 x 768 viewport: [412, 334]).
		expect(opened[0]).toEqual([300, 200]);
		expect(storedPosition()).toEqual([300, 200]);
		const win = container.querySelector(".classicyWindow") as HTMLElement;
		expect([
			Number.parseFloat(win.style.left),
			Number.parseFloat(win.style.top),
		]).toEqual([300, 200]);
	});
});
