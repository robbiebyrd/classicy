// Date & Time's zone pop-up lists the fractional offsets in use (re-review
// 1, N4; Mac OS 8.1's own city list held Tehran, Kabul, New Delhi, Rangoon
// and Adelaide): each entry's value is the exact string a Sync stores
// (`String(-getTimezoneOffset() / 60)`), each label a place on that offset
// all year where one exists, and the two summer offsets their own entries,
// so a zone set by Sync shows its entry, and one chosen is the zone stored.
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

// The thirteen: value as a Sync stores it, label.
const FRACTIONAL: [string, string][] = [
	["-9.5", "Pacific/Marquesas"],
	["-3.5", "America/St_Johns"],
	["-2.5", "America/St_Johns summer"],
	["3.5", "Asia/Tehran"],
	["4.5", "Asia/Kabul"],
	["5.5", "Asia/Kolkata"],
	["5.75", "Asia/Kathmandu"],
	["6.5", "Asia/Yangon"],
	["8.75", "Australia/Eucla"],
	["9.5", "Australia/Darwin"],
	["10.5", "Australia/Lord_Howe"],
	["12.75", "Pacific/Chatham"],
	["13.75", "Pacific/Chatham summer"],
];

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

const renderOpen = () => {
	dispatch({
		type: "ClassicyAppOpen",
		app: { id: APP_ID, name: "Date and Time Manager", icon: "" },
	});
	return render(<ClassicyDateAndTimeManager />);
};
const zoneButton = () => document.getElementById("timezone") as HTMLElement;
const storedZone = () =>
	useAppManager.getState().System.Manager.DateAndTime.timeZoneOffset;

describe("Date & Time's zone pop-up", () => {
	it("lists every fractional offset, in order among the whole hours", () => {
		renderOpen();
		fireEvent.click(zoneButton());
		const labels = within(screen.getByRole("listbox"))
			.getAllByRole("option")
			.map((option) => option.textContent?.trim());
		for (const [, label] of FRACTIONAL) expect(labels).toContain(label);
		// Between the whole hours around each one.
		const listedBefore = (a: string, b: string) =>
			expect(labels.indexOf(a)).toBeLessThan(labels.indexOf(b));
		listedBefore("Pacific/Honolulu", "Pacific/Marquesas");
		listedBefore("Pacific/Marquesas", "America/Anchorage");
		listedBefore("America/New_York", "America/St_Johns");
		listedBefore("America/St_Johns", "America/Halifax");
		listedBefore("America/Halifax", "America/St_Johns summer");
		listedBefore("America/St_Johns summer", "America/Noronha");
		listedBefore("Asia/Tashkent", "Asia/Kolkata");
		listedBefore("Asia/Kolkata", "Asia/Kathmandu");
		listedBefore("Asia/Kathmandu", "Asia/Dhaka");
		listedBefore("Pacific/Fiji", "Pacific/Chatham");
		listedBefore("Pacific/Chatham", "Pacific/Auckland");
		listedBefore("Pacific/Auckland", "Pacific/Chatham summer");
		listedBefore("Pacific/Chatham summer", "Pacific/Apia");
	});

	it.each(FRACTIONAL)("stores %s when %s is chosen", (value, label) => {
		renderOpen();
		fireEvent.click(zoneButton());
		fireEvent.click(
			within(screen.getByRole("listbox")).getByRole("option", { name: label }),
		);
		expect(storedZone()).toBe(value);
		expect(zoneButton().textContent).toContain(label);
	});

	it.each([
		["Asia/Kolkata", "2026-01-15T12:00:00Z", "5.5", "Asia/Kolkata"],
		["Asia/Kathmandu", "2026-01-15T12:00:00Z", "5.75", "Asia/Kathmandu"],
		["Asia/Tehran", "2026-07-15T12:00:00Z", "3.5", "Asia/Tehran"],
		["America/St_Johns", "2026-01-15T12:00:00Z", "-3.5", "America/St_Johns"],
		[
			"America/St_Johns",
			"2026-07-15T12:00:00Z",
			"-2.5",
			"America/St_Johns summer",
		],
		["Australia/Adelaide", "2026-07-15T12:00:00Z", "9.5", "Australia/Darwin"],
		[
			"Australia/Adelaide",
			"2026-01-15T12:00:00Z",
			"10.5",
			"Australia/Lord_Howe",
		],
		["Pacific/Chatham", "2026-07-15T12:00:00Z", "12.75", "Pacific/Chatham"],
		[
			"Pacific/Chatham",
			"2026-01-15T12:00:00Z",
			"13.75",
			"Pacific/Chatham summer",
		],
		["Pacific/Marquesas", "2026-07-15T12:00:00Z", "-9.5", "Pacific/Marquesas"],
	])("shows the entry a Sync in %s on %s stores", (zone, today, value, label) => {
		process.env.TZ = zone;
		vi.useFakeTimers({ toFake: ["Date"], now: new Date(today) });
		act(() => {
			dispatch({ type: "ClassicyManagerDateTimeSync" });
		});
		expect(storedZone()).toBe(value);
		renderOpen();
		expect(zoneButton().textContent).toContain(label);
	});
});
