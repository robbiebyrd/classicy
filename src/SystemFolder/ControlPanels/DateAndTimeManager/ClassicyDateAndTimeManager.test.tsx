import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { getAppleGuideTopic } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyDateAndTimeManager } from "./ClassicyDateAndTimeManager";

const APP_ID = "DateAndTimeManager.app";
const WINDOW_ID = "DateAndTimeManager_1";

function windowMenuBar(): ClassicyMenuItem[] {
	const window = getAppWindow(
		useAppManager.getState().System.Manager.Applications.apps[APP_ID],
		WINDOW_ID,
	);
	return (window?.menuBar as ClassicyMenuItem[]) ?? [];
}

function childTitles(menu: ClassicyMenuItem | undefined): string[] {
	return (menu?.menuChildren ?? []).map((c) => c.title ?? "");
}

// ClassicyApp only renders its children once the app is marked open in the
// store (real usage opens it via the menu-bar clock widget's ClassicyAppOpen
// dispatch); mirror that here so the window — and therefore the date/time
// pickers under test — actually mounts.
function renderOpen() {
	dispatch({
		type: "ClassicyAppOpen",
		app: { id: APP_ID, name: "Date and Time Manager", icon: "" },
	});
	return render(<ClassicyDateAndTimeManager />);
}

afterEach(() => {
	dispatch({ type: "ClassicyManagerDateTimeSetNetworkTime", enabled: false });
	dispatch({ type: "ClassicyManagerDateTimeUnlock" });
	dispatch({ type: "ClassicyAppClose", app: { id: APP_ID } });
	cleanup();
});

describe("ClassicyDateAndTimeManager — HIG menu structure (audit ch. 6 §35)", () => {
	it("exposes a File menu with Close Window (⌥W) and Quit (⌥Q) separated by a divider, plus About out of any Help menu", () => {
		renderOpen();
		const menuBar = windowMenuBar();

		// No standalone Help menu — About was moved out of it.
		expect(menuBar.find((m) => m.title === "Help")).toBeUndefined();

		const file = menuBar.find((m) => m.title === "File");
		expect(file).toBeDefined();
		const fileChildren = file?.menuChildren ?? [];

		// About is the first File item and names the panel.
		expect(fileChildren[0]?.title).toBe("About Date and Time Manager");

		const closeItem = fileChildren.find((c) => c.title === "Close Window");
		const quitItem = fileChildren.find((c) => c.title === "Quit");
		// Close/Quit use Option equivalents: ⌘W/⌘Q are reserved by the browser
		// (⌘W would close the whole tab), so ⌥W/⌥Q are the reachable, working ones.
		expect(closeItem?.keyboardShortcut).toBe("⌥W");
		expect(quitItem?.keyboardShortcut).toBe("⌥Q");

		// Close and Quit are separated by exactly one divider ("spacer").
		const closeIdx = fileChildren.findIndex((c) => c.title === "Close Window");
		const quitIdx = fileChildren.findIndex((c) => c.title === "Quit");
		const between = fileChildren.slice(closeIdx + 1, quitIdx);
		expect(between.some((c) => c.id === "spacer")).toBe(true);
	});

	it("exposes an Edit menu with the standard commands (this panel has date/time entry fields)", () => {
		renderOpen();
		const edit = windowMenuBar().find((m) => m.title === "Edit");
		expect(edit).toBeDefined();
		const titles = childTitles(edit);
		// Undo is context-aware (HIG 4.6): with no field focused it reads
		// "Can't Undo" rather than the bare "Undo".
		for (const cmd of [
			"Can't Undo",
			"Cut",
			"Copy",
			"Paste",
			"Clear",
			"Select All",
		]) {
			expect(titles).toContain(cmd);
		}
	});
});

describe("ClassicyDateAndTimeManager — dateTimeLocked", () => {
	const pickerInputs = (container: HTMLElement) =>
		Array.from(
			container.querySelectorAll<HTMLInputElement>(
				".classicyDateAndTimeManagerPicker input",
			),
		);

	it("disables the date and time editors — including the AM/PM popup — but not Set Time Zone when locked", () => {
		dispatch({ type: "ClassicyManagerDateTimeLock" });
		const { container } = renderOpen();

		const inputs = pickerInputs(container);
		expect(inputs.length).toBeGreaterThan(0);
		for (const input of inputs) expect(input.disabled).toBe(true);

		// The AM/PM popup is ClassicyTimePicker's nested ClassicyPopUpMenu — it
		// must be disabled too, otherwise a user can still flip AM/PM and shift
		// the clock 12 hours while "locked". The pop-up's visible control (a
		// <button>) carries the id and reflects disabled via the attribute.
		const amPm = container.querySelector("#time_ampm") as HTMLButtonElement;
		expect(amPm).not.toBeNull();
		expect(amPm.disabled).toBe(true);

		// The time zone stays editable while the clock is locked.
		expect(
			(
				screen.getByRole("button", {
					name: "Set Time Zone…",
				}) as HTMLButtonElement
			).disabled,
		).toBe(false);
	});

	it("editors — including the AM/PM popup — are enabled when not locked, and Set Time Zone is always enabled", () => {
		const { container } = renderOpen();
		const inputs = pickerInputs(container);
		expect(inputs.length).toBeGreaterThan(0);
		for (const input of inputs) expect(input.disabled).toBe(false);

		const amPm = container.querySelector("#time_ampm") as HTMLButtonElement;
		expect(amPm).not.toBeNull();
		expect(amPm.disabled).toBe(false);
		expect(
			(
				screen.getByRole("button", {
					name: "Set Time Zone…",
				}) as HTMLButtonElement
			).disabled,
		).toBe(false);
	});
});

// Mac OS 8.5 replaced the Sync button with the network time server's Set
// Time Now (the audit's D19), in Server Options, which Use a Network Time
// Server enables.
describe("ClassicyDateAndTimeManager — Set Time Now", () => {
	const serverOptions = () =>
		screen.getByRole("button", {
			name: "Server Options…",
		}) as HTMLButtonElement;
	const openServerOptions = () => {
		const box = screen.getByRole("checkbox", {
			name: "Use a Network Time Server",
		}) as HTMLInputElement;
		if (!box.checked) fireEvent.click(box);
		fireEvent.click(serverOptions());
		return screen.getByRole("dialog", { name: "Server Options" });
	};

	it("dispatches ClassicyManagerDateTimeSync, moving the clock to the real current instant", () => {
		// Park the store far from real time so a successful sync is unambiguous.
		dispatch({
			type: "ClassicyManagerDateTimeSet",
			dateTime: new Date("1997-03-04T08:00:00.000Z"),
		});
		renderOpen();
		// Server Options… is dimmed until the box is checked.
		expect(serverOptions().disabled).toBe(true);
		const dialog = openServerOptions();
		// Use a Network Time Server syncs "automatically" at once; park the
		// clock again so Set Time Now itself is what moves it.
		act(() =>
			dispatch({
				type: "ClassicyManagerDateTimeSet",
				dateTime: new Date("1997-03-04T08:00:00.000Z"),
			}),
		);
		fireEvent.click(
			within(dialog).getByRole("button", { name: "Set Time Now" }),
		);

		const synced = new Date(
			useAppManager.getState().System.Manager.DateAndTime.dateTime,
		).getTime();
		// Within a minute of now — Set Time Now must land on real time.
		expect(Math.abs(synced - Date.now())).toBeLessThan(60_000);
		expect(
			useAppManager.getState().System.Manager.DateAndTime.networkTime?.lastSync,
		).not.toBeNull();
	});

	it("dims Set Time Now when the clock is locked, so a locked clock cannot be re-synced", () => {
		dispatch({ type: "ClassicyManagerDateTimeLock" });
		renderOpen();
		const dialog = openServerOptions();
		expect(
			(
				within(dialog).getByRole("button", {
					name: "Set Time Now",
				}) as HTMLButtonElement
			).disabled,
		).toBe(true);
	});

	it("enables Set Time Now when the clock is not locked", () => {
		renderOpen();
		const dialog = openServerOptions();
		expect(
			(
				within(dialog).getByRole("button", {
					name: "Set Time Now",
				}) as HTMLButtonElement
			).disabled,
		).toBe(false);
	});

	it("re-seeds the panel's own Current Date / Current Time fields after a sync, rather than leaving stale values displayed", () => {
		dispatch({
			type: "ClassicyManagerDateTimeSet",
			dateTime: new Date("1997-03-04T08:00:00.000Z"),
		});
		const { container } = renderOpen();
		const dialog = openServerOptions();
		fireEvent.click(
			within(dialog).getByRole("button", { name: "Set Time Now" }),
		);

		const currentYear = String(new Date().getFullYear() % 100).padStart(2, "0");
		const yearInput = container.querySelector("#date_year") as HTMLInputElement;
		expect(yearInput).not.toBeNull();
		expect(yearInput.value).toBe(currentYear);
	});
});

/** Set Time Zone…, the city's row, OK (Mac OS 8.5's dialog). */
function chooseCity(id: string) {
	fireEvent.click(screen.getByRole("button", { name: "Set Time Zone…" }));
	fireEvent.click(
		document.querySelector(`tr[data-row-id="${id}"]`) as HTMLElement,
	);
	fireEvent.click(
		within(screen.getByRole("dialog", { name: "Set Time Zone" })).getByRole(
			"button",
			{ name: "OK" },
		),
	);
}

describe("ClassicyDateAndTimeManager — timezone changes must not corrupt the AM/PM period state", () => {
	// Regression test for updateSystemTimeZone previously calling
	// setPeriod(e.target.value), writing an offset string (e.g. "-6") into
	// state typed for 'am' | 'pm'. updateSystemTime then branched on
	// `period === "am"`, which went false after any timezone change, silently
	// adding 12 hours to every subsequent time edit.
	it("does not shift the dispatched dateTime hour by 12 after changing the timezone and then editing the time", () => {
		dispatch({ type: "ClassicyManagerDateTimeTZSet", tzOffset: "0" });
		dispatch({
			type: "ClassicyManagerDateTimeSet",
			// 08:00 under tzOffset "0" — unambiguously AM, no boundary edge cases.
			dateTime: new Date("1997-03-04T08:00:00.000Z"),
		});
		const { container } = renderOpen();

		// Change the time zone — this alone must not corrupt any AM/PM state.
		// Denver in March 1997 keeps standard time: 7 hours west of UTC.
		chooseCity("Denver, U.S.");
		expect(
			useAppManager.getState().System.Manager.DateAndTime.timeZoneOffset,
		).toBe("-7");

		// Edit the hour field directly (it now reads 1, the clock's hour at
		// -7: the fields follow the zone chosen, finding 1 and C2).
		const hourInput = container.querySelector("#time_hour") as HTMLInputElement;
		expect(hourInput).not.toBeNull();
		expect(hourInput.value).toBe("1");
		fireEvent.change(hourInput, { target: { value: "9" } });

		// Local hour 9 in tz -7 is UTC 16 (9 - (-7)). The pre-fix bug computed
		// hoursToSet = 9 + 12 = 21, i.e. UTC 28 -> wraps to hour 4 the next day.
		const dispatchedHour = new Date(
			useAppManager.getState().System.Manager.DateAndTime.dateTime,
		).getUTCHours();
		expect(dispatchedHour).toBe(16);
		expect(dispatchedHour).not.toBe((16 + 12) % 24);
	});

	it("keeps the AM/PM popup showing the correct period after a timezone change", () => {
		dispatch({ type: "ClassicyManagerDateTimeTZSet", tzOffset: "0" });
		dispatch({
			type: "ClassicyManagerDateTimeSet",
			dateTime: new Date("1997-03-04T20:00:00.000Z"),
		});
		const { container } = renderOpen();

		const amPm = container.querySelector("#time_ampm") as HTMLButtonElement;
		expect(amPm).not.toBeNull();
		expect(amPm).toHaveTextContent("PM");

		chooseCity("Denver, U.S.");

		// 1 PM in Denver: the zone change must not reset or corrupt it.
		expect(amPm).toHaveTextContent("PM");
	});
});

describe("ClassicyDateAndTimeManager — clock ticks don't reset the pickers", () => {
	it("keeps a half-typed time when the store's clock advances", () => {
		renderOpen();
		const minutes = document.getElementById("time_minutes") as HTMLInputElement;
		// Typing needs the keyboard in the field: the fields stop ticking
		// while it is there (finding 1).
		act(() => minutes.focus());
		fireEvent.change(minutes, { target: { value: "4" } });
		// The menu-bar clock widget advances the stored time once a minute.
		const next = new Date(
			new Date(
				useAppManager.getState().System.Manager.DateAndTime.dateTime,
			).getTime() + 60_000,
		);
		act(() => {
			useAppManager.setState((s) => ({
				...s,
				System: {
					...s.System,
					Manager: {
						...s.System.Manager,
						DateAndTime: {
							...s.System.Manager.DateAndTime,
							dateTime: next.toISOString(),
						},
					},
				},
			}));
		});
		expect(
			(document.getElementById("time_minutes") as HTMLInputElement).value,
		).toBe("4");
	});

	// Finder round 3, round 2's finding 2: a date edit is given to the time
	// picker only (ruling 33), never back to the date picker under its
	// half-typed field. Re-seeding it turned a year's first "2" into "02"
	// (maxLength then blocked the second digit, storing 2002) and a day's
	// "0" into "1".
	it("keeps a half-typed year and day while they are edited", () => {
		dispatch({ type: "ClassicyManagerDateTimeTZSet", tzOffset: "0" });
		dispatch({
			type: "ClassicyManagerDateTimeSet",
			dateTime: new Date("2026-11-25T10:00:00.000Z"),
		});
		renderOpen();
		const field = (id: string) =>
			document.getElementById(id) as HTMLInputElement;
		const stored = () =>
			new Date(useAppManager.getState().System.Manager.DateAndTime.dateTime);

		act(() => field("date_year").focus());
		fireEvent.change(field("date_year"), { target: { value: "2" } });
		expect(field("date_year").value).toBe("2");
		fireEvent.change(field("date_year"), { target: { value: "27" } });
		expect(field("date_year").value).toBe("27");
		expect(stored().getUTCFullYear()).toBe(2027);

		act(() => field("date_day").focus());
		fireEvent.change(field("date_day"), { target: { value: "0" } });
		expect(field("date_day").value).toBe("0");
		fireEvent.change(field("date_day"), { target: { value: "05" } });
		expect(field("date_day").value).toBe("05");
		expect(stored().getUTCDate()).toBe(5);
		expect(stored().getUTCFullYear()).toBe(2027);
		expect(stored().getUTCMonth()).toBe(10);
	});
});

// Mac OS 8.5's Date & Time panel has a Help button, 21 × 20, at its lower
// left (the shell track's 8.5 difference D20); 8.1's had none. It opens the
// panel's Apple Guide topic.
describe("ClassicyDateAndTimeManager's Help button", () => {
	it("opens the Date & Time guide topic", () => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: "AppleGuide.app", name: "Apple Guide", icon: "" },
		});
		renderOpen();
		const help = screen.getByRole("button", { name: "Date & Time Help" });
		const row = help.closest(".classicyDateAndTimeManagerHelp");
		// At the row's start: the panel's lower left.
		expect(row?.firstElementChild?.contains(help)).toBe(true);
		act(() => {
			fireEvent.click(help);
		});
		const guide = useAppManager.getState().System.Manager.Applications.apps[
			"AppleGuide.app"
		]?.data as { openTopics?: string[] } | undefined;
		expect(guide?.openTopics).toContain("date-and-time");
		expect(getAppleGuideTopic("date-and-time")?.title).toBe("Date & Time");
	});
});
