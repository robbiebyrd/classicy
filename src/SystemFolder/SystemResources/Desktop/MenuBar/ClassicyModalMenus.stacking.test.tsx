import path from "node:path";
import { act, render } from "@testing-library/react";
import { produce } from "immer";
import * as sass from "sass";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	type ClassicyStore,
	type ClassicyStoreSystemApp,
	type ClassicyStoreSystemAppWindow,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktopMenuBar } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar";
import {
	CLASSICY_FLOATING_LAYER_ID,
	CLASSICY_FLOATING_LAYER_OVER_MODAL_Z_INDEX,
	CLASSICY_FLOATING_LAYER_Z_INDEX,
	ClassicyFloatingLayer,
	ClassicyFloatingLayerProvider,
} from "@/SystemFolder/SystemResources/Window/ClassicyFloatingLayer";

// Fix rounds 1 and 2 of the feature-review integration's shell items: while
// a modal is up the menu bar and its pull-downs sit over every modal band,
// so its dimmed titles pull down over an alert as Mac OS 8.1 draws them, and
// Apple Guide's floating layer sits over every modal, as 8.1 draws a guide's
// windows over a movable dialog and over an alert (observed on Infinite
// Mac). Order, top down: screen saver 100001, startup screen and balloons
// 100000, the bar 99999 (its menu wrapper; the menus' 5000 with no modal),
// the floating layer 99998 over a modal (354 with none), the alert 99997,
// its scrim 99996; the system alerts' empty overlay takes no pointer.

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn(), page: vi.fn() }),
	}),
);

const compiled = (file: string): string =>
	sass.compile(path.resolve(process.cwd(), file), { style: "expanded" }).css;

const rule = (css: string, selector: string): Record<string, string> => {
	const match = css.match(
		new RegExp(
			`^${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{\\n([^}]*)\\n\\}`,
			"m",
		),
	);
	if (!match) throw new Error(`no rule for ${selector}`);
	return Object.fromEntries(
		match[1]
			.split("\n")
			.map((line) => line.trim())
			.filter((line) => line && !line.startsWith("/"))
			.map((line) => {
				const [prop, ...rest] = line.replace(/;$/, "").split(":");
				return [prop.trim(), rest.join(":").trim()];
			}),
	);
};

describe("the stacking while a modal is up (stylesheets)", () => {
	it("puts the bar over the floating layer, the alert band and its scrim, and lets the system alerts' overlay pass the pointer", () => {
		const bar = compiled(
			"src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar.scss",
		);
		const win = compiled(
			"src/SystemFolder/SystemResources/Window/ClassicyWindow.scss",
		);
		const desk = compiled(
			"src/SystemFolder/SystemResources/Desktop/ClassicyDesktop.scss",
		);
		// The bar's stacking box is its menu wrapper (the menus' 5000).
		expect(
			rule(bar, ".classicyDesktopMenuBarOverModal > .classicyMenuWrapper")[
				"z-index"
			],
		).toBe("99999");
		expect(rule(win, ".classicyWindowRed")["z-index"]).toBe("99997");
		expect(rule(win, ".classicyWindowModalScrimError")["z-index"]).toBe(
			"99996",
		);
		expect(rule(win, ".classicyWindowModalFront")["z-index"]).toBe("370");
		expect(rule(desk, ".classicyDesktopDialogOverlay")["pointer-events"]).toBe(
			"none",
		);
		expect(CLASSICY_FLOATING_LAYER_OVER_MODAL_Z_INDEX).toBe(99998);
	});
});

const win = (
	id: string,
	extra: Partial<ClassicyStoreSystemAppWindow> = {},
): ClassicyStoreSystemAppWindow => ({
	id,
	closed: false,
	size: [100, 100],
	position: [0, 0],
	minimumSize: [10, 10],
	...extra,
});
const app = (
	id: string,
	extra: Partial<ClassicyStoreSystemApp> = {},
): ClassicyStoreSystemApp => ({
	id,
	name: id.replace(".app", ""),
	icon: "",
	windows: {},
	open: true,
	focused: false,
	data: {},
	...extra,
});
const set = (mutate: (d: ClassicyStore) => void) =>
	act(() => {
		useAppManager.setState(produce(DefaultAppManagerState, mutate), true);
	});
const withCalc = (modal?: Partial<ClassicyStoreSystemAppWindow>) =>
	set((d) => {
		d.System.Manager.Applications.apps = {
			"Finder.app": app("Finder.app"),
			"Calc.app": app("Calc.app", {
				focused: true,
				windows: {
					doc: win("doc", { zOrder: 1 }),
					...(modal
						? { dlg: win("dlg", { zOrder: 2, modal: true, ...modal }) }
						: {}),
				},
			}),
		};
		d.System.Manager.Applications.focusedAppId = "Calc.app";
	});

describe("the stacking while a modal is up (rendered)", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("raises the bar only while a modal is up, movable or fixed", () => {
		withCalc();
		render(<ClassicyDesktopMenuBar />);
		const nav = () => document.querySelector("nav.classicyDesktopMenuBar");
		expect(nav()?.classList.contains("classicyDesktopMenuBarOverModal")).toBe(
			false,
		);
		withCalc({ fixedModal: false });
		expect(nav()?.classList.contains("classicyDesktopMenuBarOverModal")).toBe(
			true,
		);
		withCalc({ fixedModal: true });
		expect(nav()?.classList.contains("classicyDesktopMenuBarOverModal")).toBe(
			true,
		);
		withCalc();
		expect(nav()?.classList.contains("classicyDesktopMenuBarOverModal")).toBe(
			false,
		);
	});

	it("lifts Apple Guide's floating layer over every modal, movable or fixed, and back down after", () => {
		withCalc();
		render(
			<ClassicyFloatingLayerProvider>
				<ClassicyFloatingLayer />
			</ClassicyFloatingLayerProvider>,
		);
		const layer = () =>
			document.getElementById(CLASSICY_FLOATING_LAYER_ID) as HTMLElement;
		expect(layer().style.zIndex).toBe(String(CLASSICY_FLOATING_LAYER_Z_INDEX));
		withCalc({ fixedModal: false });
		expect(layer().style.zIndex).toBe("99998");
		withCalc({ fixedModal: true });
		expect(layer().style.zIndex).toBe("99998");
		withCalc();
		expect(layer().style.zIndex).toBe(String(CLASSICY_FLOATING_LAYER_Z_INDEX));
	});
});
