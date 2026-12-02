import { act } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@/__tests__/test-utils";
// Registers Platinum's sound pack, which the default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

// Review of fix round 4, finding 10: the alert-position tests hand
// `resolvePosition` its Mac OS place, so nothing checked what the window
// itself measures for it. These render windows and check what the window
// feeds the place: the shadow its frame paints and the menu bar as drawn
// (Mac OS 8.1's alert position, findings 8 and 12), the room of the desktop
// it is on, a reopened window's place, and a placement by the
// ResizeObserver after its content changes (finding 3).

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
const px = (value: string) => Number.parseFloat(value) || 0;

// What the window's content lays out to, and the room right of the page's
// corner a `width: auto` box may take (shrink-to-fit, as a browser lays out
// an absolutely placed box).
const content: [number, number] = [496, 159];
let room: [number, number] = [640, 480];

type Box = { left: number; top: number; width: number; height: number };
const rectOf = ({ left, top, width, height }: Box) =>
	new DOMRect(left, top, width, height);

// A desktop laid out at the page's corner, with its screen menu bar drawn
// `bar` rows high and, below it, the bar's bottom line drawn as the base
// sheet draws it: an outer box-shadow of the menu, `barShadow` px.
const mountDesktop = (
	width: number,
	height: number,
	options: { pageDesktop?: boolean; bar?: number; barShadow?: number } = {},
) => {
	const box = { left: 0, top: 0, width, height };
	const desktop = document.createElement("div");
	if (options.pageDesktop !== false) desktop.id = "classicyDesktop";
	desktop.className = "classicyDesktop";
	Object.defineProperty(desktop, "clientWidth", { get: () => box.width });
	Object.defineProperty(desktop, "clientHeight", { get: () => box.height });
	desktop.getBoundingClientRect = () => rectOf(box);
	if (options.bar !== undefined) {
		const nav = document.createElement("nav");
		nav.className = "classicyDesktopMenuBar";
		const bar = { left: 0, top: 0, width, height: options.bar };
		nav.getBoundingClientRect = () => rectOf(bar);
		const menu = document.createElement("ul");
		menu.className = "classicyDesktopMenu";
		menu.getBoundingClientRect = () => rectOf(bar);
		if (options.barShadow) {
			menu.style.boxShadow = `0 ${options.barShadow}px 0 0 black`;
		}
		nav.append(menu);
		desktop.append(nav);
	}
	document.body.append(desktop);
	return desktop;
};

class MockResizeObserver {
	static instances: MockResizeObserver[] = [];
	callback: () => void;
	targets: Element[] = [];
	constructor(callback: () => void) {
		this.callback = callback;
		MockResizeObserver.instances.push(this);
	}
	observe = (el: Element) => {
		this.targets.push(el);
	};
	unobserve = () => {};
	disconnect = () => {};
}

let rectSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
	room = [640, 480];
	viewport(...room);
	useAppManager.setState(DefaultAppManagerState, true);
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: "Pos.app", name: "Pos", icon: "" },
		});
	});
	rectSpy = vi
		.spyOn(Element.prototype, "getBoundingClientRect")
		.mockImplementation(function (this: Element) {
			const el = this as HTMLElement;
			if (!el.classList?.contains("classicyWindow")) {
				return new DOMRect(0, 0, 0, 0);
			}
			const left = px(el.style.left);
			const top = px(el.style.top);
			const width = Math.min(content[0], room[0] - left);
			return new DOMRect(left, top, width, content[1]);
		});
});

afterEach(() => {
	rectSpy.mockRestore();
	for (const desktop of Array.from(
		document.querySelectorAll(".classicyDesktop"),
	)) {
		desktop.remove();
	}
	vi.unstubAllGlobals();
	viewport(1024, 768);
	content[0] = 496;
	content[1] = 159;
});

const App = ({ children }: { children: ReactNode }) => (
	<ClassicyApp id="Pos.app" name="Pos" icon="" addSystemMenu={false}>
		{children}
	</ClassicyApp>
);
const record = (id: string) =>
	getAppWindow(
		useAppManager.getState().System.Manager.Applications.apps["Pos.app"],
		id,
	);
const drawnAt = (id: string) => {
	const el = document.getElementById(`Pos.app_${id}`) as HTMLElement;
	return [px(el.style.left), px(el.style.top)];
};

describe("the window measures what Mac OS counts at its alert position", () => {
	it("counts the shadow its frame paints and the menu bar as drawn", () => {
		// 8.1's bar: 19 rows and its 2 px bottom line, so it ends at row 21.
		mountDesktop(640, 480, { bar: 19, barShadow: 2 });
		render(
			<App>
				<ClassicyAlert
					id="a"
					appId="Pos.app"
					label="Reset?"
					// The frame's 1 px shadow, as Platinum's frame paints it.
					style={{ boxShadow: "1px 1px 0 0 black" }}
				/>
			</App>,
		);
		// x = floor((W - w - s) / 2), y = bar + floor((H - bar - h - s) / 5).
		const x = Math.floor((640 - 496 - 1) / 2);
		const y = 21 + Math.floor((480 - 21 - 159 - 1) / 5);
		expect([x, y]).toEqual([71, 80]);
		expect(drawnAt("a")).toEqual([x, y]);
		expect(record("a")?.position).toEqual([x, y]);
	});

	it("counts no shadow for a frame that paints none (System 7's)", () => {
		mountDesktop(640, 480, { bar: 19, barShadow: 1 });
		render(
			<App>
				<ClassicyAlert id="b" appId="Pos.app" label="Reset?" />
			</App>,
		);
		const x = Math.floor((640 - 496) / 2);
		const y = 20 + Math.floor((480 - 20 - 159) / 5);
		expect(drawnAt("b")).toEqual([x, y]);
	});
});

describe("the window is placed in the room of the desktop it is on", () => {
	it("centers on its own desktop, not the page's", () => {
		viewport(1024, 768);
		mountDesktop(1024, 768);
		const own = mountDesktop(640, 480, { pageDesktop: false });
		render(
			<App>
				<ClassicyWindow
					id="d"
					appId="Pos.app"
					initialSize={[0, 0]}
					initialPosition={["center", "center"]}
				>
					<p>d</p>
				</ClassicyWindow>
			</App>,
			{ container: own },
		);
		const el = document.getElementById("Pos.app_d") as HTMLElement;
		expect(own.contains(el)).toBe(true);
		expect(drawnAt("d")).toEqual([(640 - 496) / 2, (480 - 159) / 2]);
	});
});

describe("a window placed again", () => {
	it("is placed where it reopens, in that commit, and its record says so", () => {
		render(
			<App>
				<ClassicyWindow
					id="w"
					appId="Pos.app"
					initialSize={[0, 0]}
					initialPosition={["center", "center"]}
				>
					<p>w</p>
				</ClassicyWindow>
			</App>,
		);
		expect(record("w")?.position).toEqual([(640 - 496) / 2, (480 - 159) / 2]);
		act(() => {
			dispatch({
				type: "ClassicyWindowClose",
				app: { id: "Pos.app" },
				window: { id: "w" },
			});
		});
		// The browser window grew while it was closed: it reopens centered in
		// the room it has now.
		room = [1024, 768];
		viewport(...room);
		act(() => {
			dispatch({
				type: "ClassicyWindowOpen",
				app: { id: "Pos.app" },
				window: { id: "w", size: [0, 0], minimumSize: [0, 0] },
			});
		});
		const want = [(1024 - 496) / 2, (768 - 159) / 2];
		expect(record("w")?.closed).toBe(false);
		expect(record("w")?.position).toEqual(want);
		expect(drawnAt("w")).toEqual(want);
	});

	it("is placed once by its whole width when its content grows", () => {
		vi.stubGlobal("ResizeObserver", MockResizeObserver);
		MockResizeObserver.instances = [];
		render(
			<App>
				<ClassicyAlert id="r" appId="Pos.app" label="Grow" />
			</App>,
		);
		const el = document.getElementById("Pos.app_r") as HTMLElement;
		expect(px(el.style.left)).toBe(Math.floor((640 - 496) / 2));
		// Every place the record takes from here on.
		const seen: number[] = [];
		const unsubscribe = useAppManager.subscribe((state) => {
			const at = getAppWindow(
				state.System.Manager.Applications.apps["Pos.app"],
				"r",
			)?.position[0];
			if (at !== undefined && at !== seen[seen.length - 1]) seen.push(at);
		});
		content[0] = 600;
		const watcher = MockResizeObserver.instances.find((o) =>
			o.targets.includes(el),
		);
		expect(watcher).toBeTruthy();
		act(() => watcher?.callback());
		// Measured where it is drawn (x 72) the box could be only 568 wide,
		// placed by that width, then wider, and moved again: it is measured
		// at the room's left instead, where it has its whole 600.
		const want = Math.floor((640 - 600) / 2);
		expect(record("r")?.position[0]).toBe(want);
		expect(px(el.style.left)).toBe(want);
		// One more callback (the box resized again by its own move) moves
		// nothing.
		act(() => watcher?.callback());
		expect(px(el.style.left)).toBe(want);
		unsubscribe();
		expect(seen).toEqual([want]);
	});
});
