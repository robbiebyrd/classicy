import { act } from "@testing-library/react";
import { type ReactNode, useLayoutEffect } from "react";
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

// Review of round 3, finding 3: Reset PRAM's alert on a 640×480 desktop was
// drawn at (160, 49) 480 wide, then (80, 63) 495 wide, then (73, 63), a
// frame apart, on every open. A box sized by its content (`width: auto`) is
// as wide as the room right of its left edge allows: placed first from an
// estimate (x 160, where it can be 480 wide at most), measured there a frame
// later, placed by that width, measured again wider, and placed again. Mac
// OS draws an alert once, in place. The window is now measured where its
// width does not depend on its left edge and placed in a layout effect,
// before the browser paints.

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

// The alert's content: 495 px wide, 159 tall, laid out as a browser lays
// out an absolutely placed `width: auto` box: never wider than the room
// right of its left edge (shrink-to-fit).
const CONTENT: [number, number] = [495, 159];
const ROOM: [number, number] = [640, 480];
const px = (value: string) => Number.parseFloat(value) || 0;

let rectSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
	viewport(...ROOM);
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
			const width = Math.min(CONTENT[0], ROOM[0] - left);
			return new DOMRect(left, top, width, CONTENT[1]);
		});
});

afterEach(() => {
	rectSpy.mockRestore();
	viewport(1024, 768);
});

const App = ({ children }: { children: ReactNode }) => (
	<ClassicyApp id="Pos.app" name="Pos" icon="" addSystemMenu={false}>
		{children}
	</ClassicyApp>
);

// Where the alert is at the end of the commit that inserts it: a later
// sibling's layout effect runs after the alert's own, before the browser
// paints that commit.
const firstDrawn: string[] = [];
const Probe = ({ id }: { id: string }) => {
	useLayoutEffect(() => {
		const el = document.getElementById(id);
		firstDrawn.push(el ? `${el.style.left},${el.style.top}` : "none");
	}, [id]);
	return null;
};

describe("a window at a symbolic position is placed before it is first drawn", () => {
	it("draws Reset PRAM's alert once, at the alert position for its whole width, from its first commit", () => {
		firstDrawn.length = 0;
		render(
			<App>
				<ClassicyAlert
					id="pram"
					appId="Pos.app"
					label="Are you sure you want to reset the PRAM?"
				/>
				<Probe id="Pos.app_pram" />
			</App>,
		);
		// 495 wide in a 640 room: x 72 (floor of 72.5), and the bar's band
		// (30, jsdom draws no bar) plus a fifth of the height left.
		const x = Math.floor((640 - 495) / 2);
		const y = 30 + Math.floor((480 - 30 - 159) / 5);
		expect(firstDrawn[0]).toBe(`${x}px,${y}px`);
		const el = document.getElementById("Pos.app_pram") as HTMLElement;
		expect([el.style.left, el.style.top]).toEqual([`${x}px`, `${y}px`]);
		// Registered where it was drawn: the record never held the estimate.
		const record = getAppWindow(
			useAppManager.getState().System.Manager.Applications.apps["Pos.app"],
			"pram",
		);
		expect(record?.position).toEqual([x, y]);
	});
});
