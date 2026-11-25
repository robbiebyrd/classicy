// Date & Time shows Classicy's clock as it runs: it reads the current second
// when its window opens and ticks while it is open, as Mac OS 8.1's panel does
// (3:03:54 AM, then 3:03:57 AM 2.5 s later); a zone chosen in its own pop-up
// shows at once; and while a field holds the keyboard the fields stop, so an
// edit sets the hour, minutes and seconds the user sees (finding 1 and C2 of
// the feature-review integration's finder fix round). Before, the fields held
// the time the panel mounted at, the page's load, and an edit stored that
// stale hour and those stale seconds. An edit keeps every field it does not
// change as the panel shows it: a date edit the time shown, a time edit the
// date shown, and edits made in one visit each other's (findings 1 and 5 of
// fix round 5: both built the rest from the store's last write, which the
// menu bar's clock makes once a minute and nothing makes without it).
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
import { ClassicyDesktopMenuWidgetTime } from "@/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time/ClassicyDesktopMenuWidgetTime";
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
const setClock = (
	dateTime: string,
	tzOffset = "0",
	browserZone = "UTC",
	maxDateTime: string | null = null,
) => {
	process.env.TZ = browserZone;
	vi.useFakeTimers({ now: new Date("2026-11-24T18:00:00.000Z") });
	act(() => {
		const state = structuredClone(DefaultAppManagerState);
		Object.assign(state.System.Manager.DateAndTime, {
			dateTime,
			timeZoneOffset: tzOffset,
			paused: false,
			minDateTime: null,
			maxDateTime,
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
/** Set Time Zone…, the city's row, OK (Mac OS 8.5's dialog). */
const chooseCity = (id: string) => {
	fireEvent.click(screen.getByRole("button", { name: "Set Time Zone…" }));
	const row = document.querySelector(`tr[data-row-id="${id}"]`) as HTMLElement;
	fireEvent.click(row);
	fireEvent.click(
		within(screen.getByRole("dialog", { name: "Set Time Zone" })).getByRole(
			"button",
			{ name: "OK" },
		),
	);
};
const step = (id: string, key: "ArrowUp" | "ArrowDown") => {
	act(() => field(id).focus());
	fireEvent.keyDown(field(id), { key });
};

describe("Date & Time follows the running clock", () => {
	it("reads the current second when opened 10 s after mounting, then ticks", () => {
		setClock("2026-11-24T10:00:50.000Z");
		render(<ClassicyDateAndTimeManager />);
		advance(10_000);
		openPanel();
		expect(shown()).toBe("10:01:00 AM");
		advance(1_000);
		expect(shown()).toBe("10:01:01 AM");
		advance(3_000);
		expect(shown()).toBe("10:01:04 AM");
	});

	it("sets the minutes on the hour and seconds shown, not the page load's", () => {
		setClock("2026-11-24T01:59:55.000Z");
		render(<ClassicyDateAndTimeManager />);
		advance(12_000);
		openPanel();
		expect(shown()).toBe("2:00:07 AM");
		type("time_minutes", "40");
		expect(stored()).toBe("2026-11-24T02:40:07.000Z");
	});

	it("stops while a field holds the keyboard, and runs on once it is left", () => {
		setClock("2026-11-24T10:00:00.000Z");
		render(<ClassicyDateAndTimeManager />);
		openPanel();
		act(() => field("time_minutes").focus());
		advance(5_000);
		expect(shown()).toBe("10:00:00 AM");
		// Within the pickers, from field to field: still stopped.
		act(() => field("time_seconds").focus());
		advance(2_000);
		expect(shown()).toBe("10:00:00 AM");
		act(() => field("time_seconds").blur());
		expect(shown()).toBe("10:00:07 AM");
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
		expect(shown()).toBe("10:01:05 AM");
	});

	// C2: the zone chosen in the panel (Set Time Zone's city, Mac OS 8.5).
	it("reads the new zone's time at once, and an edit sets it there", () => {
		setClock("2026-07-15T10:00:00.000Z");
		render(<ClassicyDateAndTimeManager />);
		openPanel();
		expect(shown()).toBe("10:00:00 AM");
		chooseCity("Tashkent, Uzbekistan");
		expect(shown()).toBe("3:00:00 PM");
		type("time_minutes", "30");
		expect(stored()).toBe("2026-07-15T10:30:00.000Z");
	});

	it("reads the new zone's date where it crosses midnight", () => {
		setClock("2026-07-15T22:00:00.000Z");
		render(<ClassicyDateAndTimeManager />);
		openPanel();
		expect(shownDate()).toBe("7/15/26");
		chooseCity("Tashkent, Uzbekistan");
		expect(shownDate()).toBe("7/16/26");
		expect(shown()).toBe("3:00:00 AM");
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

// Findings 1 and 5 of fix round 5: an edit built the fields it did not change
// from the store's last write, not from the clock the panel shows.
describe("an edit keeps what the panel shows", () => {
	it("a day step keeps the time shown, 40 s past the clock's last write", () => {
		setClock("2026-01-20T11:00:05.000Z", "1");
		render(<ClassicyDateAndTimeManager />);
		advance(40_000);
		openPanel();
		expect(`${shown()} ${shownDate()}`).toBe("12:00:45 PM 1/20/26");
		step("date_day", "ArrowUp");
		expect(stored()).toBe("2026-01-21T11:00:45.000Z");
		act(() => field("date_day").blur());
		expect(`${shown()} ${shownDate()}`).toBe("12:00:45 PM 1/21/26");
	});

	it("with the menu bar's clock, opened 15 s into a minute, day Up keeps the time shown", () => {
		setClock("2026-11-24T10:00:30.000Z");
		render(
			<>
				<ClassicyDesktopMenuWidgetTime />
				<ClassicyDateAndTimeManager />
			</>,
		);
		advance(45_000);
		openPanel();
		// The menu bar's clock wrote the minute; the panel shows the second.
		expect(stored()).toBe("2026-11-24T10:01:00.000Z");
		expect(`${shown()} ${shownDate()}`).toBe("10:01:15 AM 11/24/26");
		step("date_day", "ArrowUp");
		expect(stored()).toBe("2026-11-25T10:01:15.000Z");
	});

	it("without it, minutes typed after midnight keep the date shown", () => {
		setClock("2026-11-24T23:59:55.000Z");
		render(<ClassicyDateAndTimeManager />);
		advance(12_000);
		openPanel();
		expect(`${shown()} ${shownDate()}`).toBe("12:00:07 AM 11/25/26");
		type("time_minutes", "40");
		expect(stored()).toBe("2026-11-25T00:40:07.000Z");
	});

	it("without it, a day typed an hour on keeps the hour shown", () => {
		setClock("2026-11-24T10:00:00.000Z");
		render(<ClassicyDateAndTimeManager />);
		advance(3_600_000);
		openPanel();
		expect(shown()).toBe("11:00:00 AM");
		type("date_day", "26");
		expect(stored()).toBe("2026-11-26T11:00:00.000Z");
	});

	it("edits made in one visit keep each other", () => {
		setClock("2026-11-24T10:00:00.000Z");
		render(<ClassicyDateAndTimeManager />);
		advance(20_000);
		openPanel();
		step("date_day", "ArrowUp");
		expect(stored()).toBe("2026-11-25T10:00:20.000Z");
		// From field to field within the pickers: the date stepped is kept.
		type("time_minutes", "40");
		expect(stored()).toBe("2026-11-25T10:40:20.000Z");
		// And the minutes typed are kept by the next date step.
		step("date_month", "ArrowUp");
		expect(stored()).toBe("2026-12-25T10:40:20.000Z");
		expect(`${shown()} ${shownDate()}`).toBe("10:40:20 AM 12/25/26");
	});

	it("a time edit is bounded on the date shown", () => {
		// The latest time allowed is 10:30 on the clock's day; a day back,
		// 10:45 is allowed.
		setClock(
			"2026-11-24T10:00:00.000Z",
			"0",
			"UTC",
			"2026-11-24T10:30:00.000Z",
		);
		render(<ClassicyDateAndTimeManager />);
		openPanel();
		step("date_day", "ArrowDown");
		expect(stored()).toBe("2026-11-23T10:00:00.000Z");
		type("time_minutes", "45");
		expect(stored()).toBe("2026-11-23T10:45:00.000Z");
		expect(field("time_minutes").value).toBe("45");
	});

	// Finding 11 (D4): Close Window with a field focused unmounts the field
	// with no blur; the panel must not keep the time it froze at.
	it("reads the current time when reopened after closing with a field focused", () => {
		setClock("2026-11-24T10:00:00.000Z");
		render(<ClassicyDateAndTimeManager />);
		openPanel();
		act(() => field("time_minutes").focus());
		expect(document.activeElement?.id).toBe("time_minutes");
		act(() => {
			dispatch({
				type: "ClassicyWindowClose",
				app: { id: APP_ID },
				window: { id: WINDOW_ID },
			});
		});
		advance(65_000);
		openPanel();
		expect(shown()).toBe("10:01:05 AM");
	});
});
