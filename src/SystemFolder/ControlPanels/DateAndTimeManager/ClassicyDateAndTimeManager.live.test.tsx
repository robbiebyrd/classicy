// Date & Time shows Classicy's clock as it runs: it reads the current second
// when its window opens and ticks while it is open, as Mac OS 8.1's panel does
// (3:03:54 AM, then 3:03:57 AM 2.5 s later); a zone chosen in its own pop-up
// shows at once; and while a field holds the keyboard the fields stop, so an
// edit sets the hour, minutes and seconds the user sees (finding 1 and C2 of
// the feature-review integration's finder fix round). Before, the fields held
// the time the panel mounted at, the page's load, and an edit stored that
// stale hour and those stale seconds.
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDateAndTimeManager } from "./ClassicyDateAndTimeManager";

const APP_ID = "DateAndTimeManager.app";
const WINDOW_ID = "DateAndTimeManager_1";

let savedTz: string | undefined;
beforeEach(() => {
	savedTz = process.env.TZ;
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
	if (savedTz === undefined) delete process.env.TZ;
	else process.env.TZ = savedTz;
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

/** Classicy's clock running from `dateTime` in `tzOffset`; real time faked. */
const setClock = (dateTime: string, tzOffset = "0", browserZone = "UTC") => {
	process.env.TZ = browserZone;
	vi.useFakeTimers({ now: new Date("2026-11-24T18:00:00.000Z") });
	act(() => {
		const state = structuredClone(DefaultAppManagerState);
		Object.assign(state.System.Manager.DateAndTime, {
			dateTime,
			timeZoneOffset: tzOffset,
			paused: false,
			minDateTime: null,
			maxDateTime: null,
			boundaryLocked: false,
			dateTimeLocked: false,
		});
		useAppManager.setState(state, true);
	});
};
const openPanel = () =>
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: APP_ID, name: "Date and Time Manager", icon: "" },
		});
	});
const advance = (ms: number) =>
	act(() => {
		vi.advanceTimersByTime(ms);
	});
const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const shown = () =>
	`${field("time_hour").value}:${field("time_minutes").value}:${field("time_seconds").value} ${(document.getElementById("time_ampm") as HTMLElement).textContent?.trim()}`;
const shownDate = () =>
	`${field("date_month").value}/${field("date_day").value}/${field("date_year").value}`;
const stored = () =>
	useAppManager.getState().System.Manager.DateAndTime.dateTime;
const type = (id: string, value: string) => {
	act(() => field(id).focus());
	fireEvent.change(field(id), { target: { value } });
};

describe("Date & Time follows the running clock", () => {
	it("reads the current second when opened 10 s after mounting, then ticks", () => {
		setClock("2026-11-24T10:00:50.000Z");
		render(<ClassicyDateAndTimeManager />);
		advance(10_000);
		openPanel();
		expect(shown()).toBe("10:01:00 am");
		advance(1_000);
		expect(shown()).toBe("10:01:01 am");
		advance(3_000);
		expect(shown()).toBe("10:01:04 am");
	});

	it("sets the minutes on the hour and seconds shown, not the page load's", () => {
		setClock("2026-11-24T01:59:55.000Z");
		render(<ClassicyDateAndTimeManager />);
		advance(12_000);
		openPanel();
		expect(shown()).toBe("2:00:07 am");
		type("time_minutes", "40");
		expect(stored()).toBe("2026-11-24T02:40:07.000Z");
	});

	it("stops while a field holds the keyboard, and runs on once it is left", () => {
		setClock("2026-11-24T10:00:00.000Z");
		render(<ClassicyDateAndTimeManager />);
		openPanel();
		act(() => field("time_minutes").focus());
		advance(5_000);
		expect(shown()).toBe("10:00:00 am");
		// Within the pickers, from field to field: still stopped.
		act(() => field("time_seconds").focus());
		advance(2_000);
		expect(shown()).toBe("10:00:00 am");
		act(() => field("time_seconds").blur());
		expect(shown()).toBe("10:00:07 am");
		// Leaving a field unchanged set nothing.
		expect(stored()).toBe("2026-11-24T10:00:00.000Z");
	});

	it("reads the current time again when the window is reopened", () => {
		setClock("2026-11-24T10:00:00.000Z");
		render(<ClassicyDateAndTimeManager />);
		openPanel();
		act(() => {
			dispatch({
				type: "ClassicyWindowClose",
				app: { id: APP_ID },
				window: { id: WINDOW_ID },
			});
		});
		advance(65_000);
		openPanel();
		expect(shown()).toBe("10:01:05 am");
	});

	// C2: the zone chosen in the panel's own pop-up.
	it("reads the new zone's time at once, and an edit sets it there", () => {
		setClock("2026-07-15T10:00:00.000Z");
		render(<ClassicyDateAndTimeManager />);
		openPanel();
		expect(shown()).toBe("10:00:00 am");
		fireEvent.click(document.getElementById("timezone") as HTMLElement);
		fireEvent.click(
			within(screen.getByRole("listbox")).getByRole("option", {
				name: "Asia/Tashkent",
			}),
		);
		expect(shown()).toBe("3:00:00 pm");
		type("time_minutes", "30");
		expect(stored()).toBe("2026-07-15T10:30:00.000Z");
	});

	it("reads the new zone's date where it crosses midnight", () => {
		setClock("2026-07-15T22:00:00.000Z");
		render(<ClassicyDateAndTimeManager />);
		openPanel();
		expect(shownDate()).toBe("7/15/26");
		fireEvent.click(document.getElementById("timezone") as HTMLElement);
		fireEvent.click(
			within(screen.getByRole("listbox")).getByRole("option", {
				name: "Asia/Tashkent",
			}),
		);
		expect(shownDate()).toBe("7/16/26");
		expect(shown()).toBe("3:00:00 am");
		type("time_minutes", "30");
		expect(stored()).toBe("2026-07-15T22:30:00.000Z");
	});

	// C12 (1): the date in a browser zone behind UTC, where UTC is on the
	// next day.
	it("reads and sets the clock's day in a New York browser", () => {
		setClock("2026-03-08T05:30:00.000Z", "-5", "America/New_York");
		render(<ClassicyDateAndTimeManager />);
		openPanel();
		expect(field("date_day").value).toBe("8");
		type("date_day", "9");
		expect(stored()).toBe("2026-03-09T05:30:00.000Z");
	});
});
