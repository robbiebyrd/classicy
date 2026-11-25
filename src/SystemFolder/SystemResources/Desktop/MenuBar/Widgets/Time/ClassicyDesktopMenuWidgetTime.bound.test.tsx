// The menu bar's clock stops at `maxDateTime`, as `useClassicyDateTime` and
// the store do (fix round 3 of the feature-review integration, re-review 2,
// R2-3): it ran on past the bound, 12:01, 12:03, while the store and a new
// file's Date Created held 12:00:00 (`boundaryLocked`).
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktopMenuWidgetTime } from "@/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time/ClassicyDesktopMenuWidgetTime";
import { classicyFileSystemNow } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemClock.internal";

afterEach(() => {
	cleanup();
	vi.useRealTimers();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

/** Classicy's clock at `dateTime` (UTC), bounded above by `maxDateTime`. */
const setClock = (
	dateTime: string,
	maxDateTime: string,
	timeZoneOffset = "0",
) =>
	act(() => {
		const state = structuredClone(DefaultAppManagerState);
		Object.assign(state.System.Manager.DateAndTime, {
			dateTime,
			timeZoneOffset,
			paused: false,
			show: true,
			militaryTime: true,
			displaySeconds: true,
			displayDay: false,
			flashSeparators: false,
			minDateTime: null,
			maxDateTime,
			boundaryLocked: false,
		});
		useAppManager.setState(state, true);
	});

const shown = (container: HTMLElement) =>
	container.querySelector(".classicyDesktopMenuTime")?.textContent?.trim();
const clock = () => useAppManager.getState().System.Manager.DateAndTime;
const advance = (ms: number) =>
	act(() => {
		vi.advanceTimersByTime(ms);
	});

describe("the menu bar's clock at maxDateTime", () => {
	it("stops at the bound and stays there", () => {
		vi.useFakeTimers({ now: new Date("2026-11-24T18:00:00.000Z") });
		setClock("2026-11-24T11:59:30.000Z", "2026-11-24T12:00:00.000Z");
		const { container } = render(<ClassicyDesktopMenuWidgetTime />);
		advance(20_000);
		expect(shown(container)).toBe("11:59:50");
		advance(20_000);
		expect(shown(container)).toBe("12:00:00");
		expect(clock().boundaryLocked).toBe(true);
		for (const step of [60_000, 120_000, 600_000]) {
			advance(step);
			expect(shown(container)).toBe("12:00:00");
		}
		expect(clock().dateTime).toBe("2026-11-24T12:00:00.000Z");
		// What a new file's Date Created reads: the same bound.
		expect(classicyFileSystemNow().toISOString()).toBe(
			"2026-11-24T12:00:00.000Z",
		);
	});

	it("never shows a second past a bound inside a minute", () => {
		vi.useFakeTimers({ now: new Date("2026-11-24T18:00:00.000Z") });
		setClock("2026-11-24T12:00:00.000Z", "2026-11-24T12:00:30.000Z");
		const { container } = render(<ClassicyDesktopMenuWidgetTime />);
		const seen = new Set<string>();
		for (let i = 0; i < 90; i++) {
			advance(1_000);
			seen.add(shown(container) ?? "");
		}
		expect(shown(container)).toBe("12:00:30");
		expect([...seen].filter((t) => t > "12:00:30")).toEqual([]);
		expect(clock().boundaryLocked).toBe(true);
		expect(clock().dateTime).toBe("2026-11-24T12:00:30.000Z");
	});

	it("runs again once the clock is set below the bound", () => {
		vi.useFakeTimers({ now: new Date("2026-11-24T18:00:00.000Z") });
		setClock("2026-11-24T11:59:50.000Z", "2026-11-24T12:00:00.000Z");
		const { container } = render(<ClassicyDesktopMenuWidgetTime />);
		advance(30_000);
		expect(shown(container)).toBe("12:00:00");
		act(() => {
			dispatch({
				type: "ClassicyManagerDateTimeSet",
				dateTime: new Date("2026-11-24T11:00:00.000Z"),
			});
		});
		expect(clock().boundaryLocked).toBe(false);
		advance(5_000);
		expect(shown(container)).toBe("11:00:05");
	});

	// Finding 18 / C3: the bound is an instant, however it is written. A
	// bound without milliseconds, or with an offset, sorted apart from
	// `toISOString()`'s form of the same moment, so the clock was never
	// locked and the widget stored the bound four times a second for good.
	it.each([
		["without milliseconds", "2026-11-24T12:00:00Z"],
		["with an offset", "2026-11-24T17:00:00+05:00"],
	])("locks at a bound written %s, then dispatches nothing", (_, bound) => {
		vi.useFakeTimers({ now: new Date("2026-11-24T18:00:00.000Z") });
		setClock("2026-11-24T11:59:50.000Z", bound);
		const setState = vi.spyOn(useAppManager, "setState");
		const { container } = render(<ClassicyDesktopMenuWidgetTime />);
		advance(15_000);
		expect(shown(container)).toBe("12:00:00");
		expect(clock().boundaryLocked).toBe(true);
		expect(clock().dateTime).toBe("2026-11-24T12:00:00.000Z");
		const calls = setState.mock.calls.length;
		advance(120_000);
		expect(shown(container)).toBe("12:00:00");
		expect(setState.mock.calls.length - calls).toBe(0);
		setState.mockRestore();
	});

	// C12 (4): the bound is checked in the clock's zone, a fractional one
	// included: at +5:45 the clock runs up to the bound's instant, 17:45:00
	// on its face, and stops there.
	it("stops at the bound's instant in a zone of +5:45", () => {
		vi.useFakeTimers({ now: new Date("2026-11-24T18:00:00.000Z") });
		setClock("2026-11-24T11:59:30.000Z", "2026-11-24T12:00:00.000Z", "5.75");
		const { container } = render(<ClassicyDesktopMenuWidgetTime />);
		advance(20_000);
		expect(shown(container)).toBe("17:44:50");
		expect(clock().boundaryLocked).toBe(false);
		advance(20_000);
		expect(shown(container)).toBe("17:45:00");
		expect(clock().boundaryLocked).toBe(true);
		expect(clock().dateTime).toBe("2026-11-24T12:00:00.000Z");
	});
});
