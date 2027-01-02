import { describe, expect, it } from "vitest";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { classicyDesktopEventHandler } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";

// The handler mutates the store in place (matches sibling desktop-event tests).
// Only the Appearance slice is exercised by ClassicyDesktopSetScrollArrows.
function makeStore(appearance: Record<string, unknown>): ClassicyStore {
	return {
		System: {
			Manager: {
				Appearance: { availableThemes: [], activeTheme: {}, ...appearance },
			},
		},
	} as unknown as ClassicyStore;
}

describe("classicyDesktopEventHandler — ClassicyDesktopSetScrollArrows", () => {
	it("sets the choice and keeps Smart Scrolling in step", () => {
		const ds = makeStore({ smartScrolling: false });
		for (const [arrows, smartScrolling] of [
			["double", true],
			["single", false],
			["together", true],
		] as const) {
			classicyDesktopEventHandler(ds, {
				type: "ClassicyDesktopSetScrollArrows",
				arrows,
			});
			expect(ds.System.Manager.Appearance.scrollArrows).toBe(arrows);
			expect(ds.System.Manager.Appearance.smartScrolling).toBe(smartScrolling);
		}
	});

	it("ignores a bad choice", () => {
		for (const payload of [{ arrows: "both" }, { arrows: 1 }, {}]) {
			const ds = makeStore({ scrollArrows: "double", smartScrolling: true });
			classicyDesktopEventHandler(ds, {
				type: "ClassicyDesktopSetScrollArrows",
				...payload,
			});
			expect(ds).toEqual(
				makeStore({ scrollArrows: "double", smartScrolling: true }),
			);
		}
	});
});
