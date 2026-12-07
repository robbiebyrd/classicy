import { describe, expect, it } from "vitest";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { classicyDesktopEventHandler } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";

// The whole-interface scale (#365). The handler mutates the store in place,
// as the sibling desktop-event tests do; only the Desktop slice is exercised.
function makeStore(uiScale?: number): ClassicyStore {
	return {
		System: { Manager: { Desktop: { uiScale } } },
	} as unknown as ClassicyStore;
}

describe("classicyDesktopEventHandler — ClassicyDesktopChangeUiScale (#365)", () => {
	it("sets a new scale", () => {
		const ds = makeStore(1);
		classicyDesktopEventHandler(ds, {
			type: "ClassicyDesktopChangeUiScale",
			uiScale: 1.5,
		});
		expect(ds.System.Manager.Desktop.uiScale).toBe(1.5);
	});

	it("ignores a missing payload", () => {
		const ds = makeStore(1.25);
		classicyDesktopEventHandler(ds, { type: "ClassicyDesktopChangeUiScale" });
		expect(ds.System.Manager.Desktop.uiScale).toBe(1.25);
	});

	it("ignores an out-of-range payload", () => {
		const ds = makeStore(1);
		classicyDesktopEventHandler(ds, {
			type: "ClassicyDesktopChangeUiScale",
			uiScale: 10,
		});
		expect(ds.System.Manager.Desktop.uiScale).toBe(1);
	});

	it("seeds life size (1) in the initial store", () => {
		expect(DefaultAppManagerState.System.Manager.Desktop.uiScale).toBe(1);
	});
});
