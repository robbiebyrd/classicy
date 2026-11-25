// The Date & Time control panel as Mac OS 8.5 draws it (finder round 3, the
// 8.5 audit's D16, D19, D21, D22, D23; `shots85/10-datetime.png`,
// `12-dateformats.png`, `13-timeformats.png`, `15-clockoptions.png`,
// `18-ntp-on.png`, `19-serveroptions.png`): Current Date and Current Time
// boxes, each with its Formats… button; the Time Zone box; the Use a
// Network Time Server box; the Menu Bar Clock heading with On / Off and
// Clock Options…; the Help button; no Time Format radios and no Quit
// button. Each dialog is a movable modal, titled, and what it sets reaches
// the pickers and the menu bar's clock.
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
	sanitizeStateForPersistence,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { AppleGuide } from "@/SystemFolder/Extensions/AppleGuide/AppleGuide";
import { ClassicyDesktopMenuWidgetTime } from "@/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time/ClassicyDesktopMenuWidgetTime";
import { ClassicyDateAndTimeManager } from "./ClassicyDateAndTimeManager";
import { CLASSICY_NETWORK_TIME_CHECK_MS } from "./ClassicyNetworkTime.internal";

const APP_ID = "DateAndTimeManager.app";

let savedTz: string | undefined;
beforeEach(() => {
	savedTz = process.env.TZ;
	process.env.TZ = "UTC";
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

const dt = () => useAppManager.getState().System.Manager.DateAndTime;
/** Classicy's clock at `iso` in zone 0, real time faked to `now`. */
const setClock = (iso: string, now = "2026-11-25T18:00:00.000Z") => {
	vi.useFakeTimers({ now: new Date(now) });
	act(() => {
		const state = structuredClone(DefaultAppManagerState);
		Object.assign(state.System.Manager.DateAndTime, {
			dateTime: iso,
			timeZoneOffset: "0",
		});
		useAppManager.setState(state, true);
	});
};
const renderOpen = (withClock = false) => {
	const r = render(
		<>
			<ClassicyDateAndTimeManager />
			{withClock && <ClassicyDesktopMenuWidgetTime />}
		</>,
	);
	act(() =>
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: APP_ID, name: "Date and Time Manager", icon: "" },
		}),
	);
	return r;
};
const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const button = (name: string) =>
	screen.getByRole("button", { name }) as HTMLButtonElement;
const dialog = (name: string) => screen.getByRole("dialog", { name });
const inDialog = (name: string) => within(dialog(name));
const clockText = (container: HTMLElement) =>
	container
		.querySelector(".classicyDesktopMenuTime")
		?.textContent?.replace(/\s+/g, " ")
		.trim();

describe("the panel's layout", () => {
	it("has 8.5's boxes, heading and buttons, and no Time Format radios or Quit button", () => {
		setClock("2026-11-25T11:15:31.000Z");
		const { container } = renderOpen();
		const legends = Array.from(container.querySelectorAll("legend")).map((l) =>
			l.textContent?.trim(),
		);
		expect(legends).toEqual(
			expect.arrayContaining([
				"Current Date",
				"Current Time",
				"Time Zone",
				"Use a Network Time Server",
			]),
		);
		expect(screen.getByText("Menu Bar Clock")).toBeTruthy();
		for (const name of [
			"Date Formats…",
			"Time Formats…",
			"Set Time Zone…",
			"Server Options…",
			"Clock Options…",
		])
			expect(button(name)).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Quit" })).toBeNull();
		expect(screen.queryByRole("button", { name: "Sync" })).toBeNull();
		expect(screen.queryByText("Military Time")).toBeNull();
		expect(screen.queryByText("Time Format")).toBeNull();
		// The short date and the time as 8.5's U.S. formats read them.
		expect(
			`${field("date_month").value}/${field("date_day").value}/${field("date_year").value}`,
		).toBe("11/25/26");
		expect(field("time_hour").value).toBe("11");
		expect(screen.getByText("Clock has not been synchronized.")).toBeTruthy();
		expect(
			screen.getByText("Time server: Apple Americas/U.S. (time.apple.com)"),
		).toBeTruthy();
	});

	it("opens Date & Time's Apple Guide topic from the Help button", async () => {
		render(<AppleGuide />);
		renderOpen();
		fireEvent.click(button("Date & Time Help"));
		expect(
			await screen.findByText(
				"Use the Date & Time control panel to set your computer's clock.",
			),
		).toBeTruthy();
	});
});

describe("Menu Bar Clock", () => {
	it("shows and hides the menu bar's clock", () => {
		setClock("2026-11-25T11:15:31.000Z");
		const { container } = renderOpen(true);
		const radio = (name: string) =>
			screen.getByRole("radio", { name }) as HTMLInputElement;
		expect(radio("On").checked).toBe(true);
		expect(clockText(container)).toBe("11:15 AM");
		fireEvent.click(radio("Off"));
		expect(dt().show).toBe(false);
		expect(container.querySelector(".classicyDesktopMenuTime")).toBeNull();
		fireEvent.click(radio("On"));
		expect(dt().show).toBe(true);
	});

	it("starts with 8.5's Clock Options: no seconds, AM/PM, no day, no flashing", () => {
		const d = DefaultAppManagerState.System.Manager.DateAndTime;
		expect(d.displaySeconds).toBe(false);
		expect(d.displayPeriod).toBe(true);
		expect(d.displayDay).toBe(false);
		expect(d.flashSeparators).toBe(false);
	});

	it("sets the menu bar's display format in Clock Options, a titled movable modal; Cancel changes nothing", () => {
		setClock("2026-11-25T11:15:31.000Z");
		const { container } = renderOpen(true);
		fireEvent.click(button("Clock Options…"));
		const opts = inDialog("Clock Options");
		expect(dialog("Clock Options").textContent).toContain(
			"Menu Bar Display Format",
		);
		const box = (name: string) =>
			opts.getByRole("checkbox", { name }) as HTMLInputElement;
		expect(box("Display the time with seconds").checked).toBe(false);
		expect(box("Append AM/PM to the time").checked).toBe(true);
		expect(box("Show the day of the week").checked).toBe(false);
		expect(box("Flash the time separators").checked).toBe(false);
		// What Classicy has no part for is drawn dimmed.
		expect(box("Show the battery level").disabled).toBe(true);
		expect(box("Chime on the hour").disabled).toBe(true);
		fireEvent.click(box("Display the time with seconds"));
		fireEvent.click(box("Show the day of the week"));
		fireEvent.click(opts.getByRole("button", { name: "Cancel" }));
		expect(dt().displaySeconds).toBe(false);
		fireEvent.click(button("Clock Options…"));
		const again = inDialog("Clock Options");
		fireEvent.click(
			again.getByRole("checkbox", { name: "Display the time with seconds" }),
		);
		fireEvent.click(
			again.getByRole("checkbox", { name: "Show the day of the week" }),
		);
		fireEvent.click(
			again.getByRole("checkbox", { name: "Flash the time separators" }),
		);
		fireEvent.click(
			again.getByRole("checkbox", { name: "Append AM/PM to the time" }),
		);
		fireEvent.click(again.getByRole("button", { name: "OK" }));
		expect(dt().displaySeconds).toBe(true);
		expect(dt().displayDay).toBe(true);
		expect(dt().flashSeparators).toBe(true);
		expect(dt().displayPeriod).toBe(false);
		expect(clockText(container)).toBe("Wed 11:15:31");
		expect(screen.queryByRole("dialog", { name: "Clock Options" })).toBeNull();
	});
});

describe("Date Formats", () => {
	it("is titled, with Region U.S., and its short date reaches the picker and the menu bar's date", () => {
		setClock("2026-03-05T11:15:31.000Z");
		const { container } = renderOpen(true);
		fireEvent.click(button("Date Formats…"));
		const d = dialog("Date Formats");
		expect(d.textContent).toContain("Region:");
		expect(d.textContent).toContain("U.S.");
		expect(d.textContent).toContain("Long Date");
		expect(d.textContent).toContain("Short Date");
		// 8.5's samples.
		expect(d.textContent).toContain("Thursday, January 2, 1992");
		expect(d.textContent).toContain("Thu, Jan 2, 1992");
		expect(d.textContent).toContain("1/2/92");
		const f = within(d);
		fireEvent.click(
			f.getByRole("checkbox", { name: "Leading zero for month" }),
		);
		fireEvent.click(
			f.getAllByRole("checkbox", { name: "Leading zero for day" })[1],
		);
		fireEvent.click(f.getByRole("checkbox", { name: "Show century" }));
		fireEvent.change(
			document.getElementById(
				"DateAndTimeManager_date_formats_separator",
			) as HTMLInputElement,
			{ target: { value: "-" } },
		);
		expect(d.textContent).toContain("01-02-1992");
		fireEvent.click(f.getByRole("button", { name: "OK" }));
		expect(dt().dateFormat).toMatchObject({
			leadingZeroMonth: true,
			leadingZeroDay: true,
			showCentury: true,
			separator: "-",
		});
		expect(field("date_month").value).toBe("03");
		expect(field("date_day").value).toBe("05");
		expect(field("date_year").value).toBe("2026");
		const picker = container.querySelector(
			".classicyDatePicker",
		) as HTMLElement;
		expect(picker.textContent).toContain("-");
		// The menu bar's clock shows the short date on a click.
		fireEvent.click(
			container.querySelector(".classicyDesktopMenuTime") as HTMLElement,
		);
		expect(clockText(container)).toBe("03-05-2026");
	});

	it("orders the fields as the short date's order", () => {
		setClock("2026-03-05T11:15:31.000Z");
		const { container } = renderOpen();
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSetDateFormat",
				dateFormat: { order: "dmy" },
			}),
		);
		const ids = Array.from(
			container.querySelectorAll(".classicyDatePicker input"),
		).map((i) => i.id);
		expect(ids).toEqual(["date_day", "date_month", "date_year"]);
	});
});

describe("Time Formats", () => {
	it("is titled; 24 hour and a leading zero reach the picker and the menu bar's clock", () => {
		setClock("2026-11-25T09:05:31.000Z");
		const { container } = renderOpen(true);
		fireEvent.click(button("Time Formats…"));
		const d = dialog("Time Formats");
		expect(d.textContent).toContain("Region:");
		expect(d.textContent).toContain("Noon & midnight:");
		// 8.5's samples.
		expect(d.textContent).toContain("12:34 AM");
		expect(d.textContent).toContain("4:56 PM");
		const f = within(d);
		// Noon & midnight belongs to the 12-hour clock.
		expect(
			(f.getByRole("radio", { name: "0:00" }) as HTMLInputElement).disabled,
		).toBe(false);
		fireEvent.click(f.getByRole("radio", { name: "24 hour" }));
		expect(
			(f.getByRole("radio", { name: "0:00" }) as HTMLInputElement).disabled,
		).toBe(true);
		fireEvent.click(
			f.getByRole("checkbox", { name: "Use leading zero for hour" }),
		);
		expect(d.textContent).toContain("00:34");
		expect(d.textContent).toContain("16:56");
		fireEvent.click(f.getByRole("button", { name: "OK" }));
		expect(dt().militaryTime).toBe(true);
		expect(dt().timeFormat?.leadingZeroHour).toBe(true);
		expect(field("time_hour").value).toBe("09");
		expect(document.getElementById("time_ampm")).toBeNull();
		expect(clockText(container)).toBe("09:05");
	});

	it("gives the picker and the clock the AM/PM strings and separator", () => {
		setClock("2026-11-25T21:05:31.000Z");
		const { container } = renderOpen(true);
		fireEvent.click(button("Time Formats…"));
		const d = dialog("Time Formats");
		const set = (id: string, value: string) =>
			fireEvent.change(document.getElementById(id) as HTMLInputElement, {
				target: { value },
			});
		set("DateAndTimeManager_time_formats_am", "vorm.");
		set("DateAndTimeManager_time_formats_pm", "nachm.");
		set("DateAndTimeManager_time_formats_separator", ".");
		expect(d.textContent).toContain("4.56 nachm.");
		fireEvent.click(within(d).getByRole("button", { name: "OK" }));
		expect(
			(document.getElementById("time_ampm") as HTMLElement).textContent,
		).toContain("nachm.");
		expect(clockText(container)).toBe("9.05 nachm.");
		expect(
			(container.querySelector(".classicyTimePicker") as HTMLElement)
				.textContent,
		).toContain(".");
	});
});

describe("Use a Network Time Server", () => {
	it("dims Server Options… until it is checked, and says when the clock was last synchronized", () => {
		setClock("1997-03-04T08:00:00.000Z");
		renderOpen();
		expect(button("Server Options…").disabled).toBe(true);
		fireEvent.click(
			screen.getByRole("checkbox", { name: "Use a Network Time Server" }),
		);
		expect(dt().networkTime?.enabled).toBe(true);
		expect(button("Server Options…").disabled).toBe(false);
		// "Automatically" syncs at once: the clock differs from the server.
		expect(dt().dateTime).toBe("2026-11-25T18:00:00.000Z");
		expect(
			screen.getByText("Clock was last synchronized on 11/25/26 at 6:00 PM."),
		).toBeTruthy();
	});

	it("syncs automatically when the clock differs, every N hours, or only on Set Time Now", () => {
		setClock("2026-11-25T18:00:00.000Z");
		renderOpen();
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSetNetworkTime",
				enabled: true,
				update: "manual",
			}),
		);
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSet",
				dateTime: new Date("1997-03-04T08:00:00.000Z"),
			}),
		);
		act(() => {
			vi.advanceTimersByTime(CLASSICY_NETWORK_TIME_CHECK_MS * 2);
		});
		// Manually: nothing moves it.
		expect(dt().dateTime).toBe("1997-03-04T08:00:00.000Z");
		fireEvent.click(button("Server Options…"));
		const opts = inDialog("Server Options");
		expect(dialog("Server Options").textContent).toContain(
			"Network Time Server:",
		);
		fireEvent.click(
			opts.getByRole("radio", {
				name: "automatically, when the system clock is different from the time server",
			}),
		);
		fireEvent.click(opts.getByRole("button", { name: "OK" }));
		expect(dt().networkTime?.update).toBe("automatic");
		act(() => {
			vi.advanceTimersByTime(CLASSICY_NETWORK_TIME_CHECK_MS);
		});
		expect(Date.parse(dt().dateTime)).toBeGreaterThan(
			Date.parse("2026-11-25T18:00:00.000Z"),
		);
		// Every 2 hours: due 2 hours after the last sync, not before.
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSetNetworkTime",
				update: "every",
				everyHours: 2,
			}),
		);
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSet",
				dateTime: new Date("1997-03-04T08:00:00.000Z"),
			}),
		);
		act(() => {
			vi.advanceTimersByTime(CLASSICY_NETWORK_TIME_CHECK_MS * 5);
		});
		expect(dt().dateTime.startsWith("1997")).toBe(true);
		act(() => {
			vi.advanceTimersByTime(2 * 3_600_000);
		});
		expect(dt().dateTime.startsWith("2026")).toBe(true);
	});

	it("never syncs a locked clock", () => {
		setClock("1997-03-04T08:00:00.000Z");
		act(() => dispatch({ type: "ClassicyManagerDateTimeLock" }));
		renderOpen();
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSetNetworkTime",
				enabled: true,
			}),
		);
		act(() => {
			vi.advanceTimersByTime(CLASSICY_NETWORK_TIME_CHECK_MS * 2);
		});
		expect(dt().dateTime).toBe("1997-03-04T08:00:00.000Z");
	});

	it("keeps its settings in the saved state", () => {
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSetNetworkTime",
				enabled: true,
				update: "every",
				everyHours: 12,
				server: "time.euro.apple.com",
			}),
		);
		const saved = sanitizeStateForPersistence(useAppManager.getState());
		expect(saved.System.Manager.DateAndTime.networkTime).toMatchObject({
			enabled: true,
			update: "every",
			everyHours: 12,
			server: "time.euro.apple.com",
		});
		// Refused: a rule it does not have, hours out of range.
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSetNetworkTime",
				update: "weekly",
				everyHours: 0,
			}),
		);
		expect(dt().networkTime).toMatchObject({ update: "every", everyHours: 12 });
	});
});

describe("the dialogs", () => {
	it("are movable modals of Date & Time, titled as 8.5's, closed when the panel closes", () => {
		renderOpen();
		fireEvent.click(button("Date Formats…"));
		const win = dialog("Date Formats").closest(
			".classicyWindow",
		) as HTMLElement;
		expect(win.querySelector(".classicyWindowTitleText")?.textContent).toBe(
			"Date Formats",
		);
		const record = getAppWindow(
			useAppManager.getState().System.Manager.Applications.apps[APP_ID],
			"DateAndTimeManager_date_formats",
		);
		expect(record?.modal).toBe(true);
		// Escape cancels.
		fireEvent.keyDown(dialog("Date Formats"), { key: "Escape" });
		expect(screen.queryByRole("dialog", { name: "Date Formats" })).toBeNull();
	});
});
