// The Finder's list view (every file browser's) shows dates in Classicy's
// clock, as the menu bar's clock and Find File's Items Found read it, never
// in the browser's own zone: a file saved at the clock's 8:30 AM reads
// 8:30 AM whatever zone the browser is in, and "Today" is the clock's day.
import { cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { act } from "@/__tests__/test-utils";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	classicyClockDay,
	classicyClockOffsetHours,
	toLocalHMS,
} from "@/SystemFolder/ControlPanels/DateAndTimeManager/ClassicyDateAndTimeManagerUtils";
import type { FinderListViewOptions } from "@/SystemFolder/Finder/FinderContext";
import {
	classicyClockDate,
	formatFinderClockDate,
	formatFinderDate,
} from "@/SystemFolder/Finder/FinderViewOptions";
import { ClassicyFileBrowserViewTable } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserViewTable";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

// The browser eight hours west of UTC in November; Classicy's clock nine
// hours east: a zone apart from both UTC and the browser's.
const BROWSER_TZ = "America/Los_Angeles";
let savedTz: string | undefined;
beforeAll(() => {
	savedTz = process.env.TZ;
	process.env.TZ = BROWSER_TZ;
});
afterAll(() => {
	if (savedTz === undefined) delete process.env.TZ;
	else process.env.TZ = savedTz;
});

const setClock = (dateTime: string, timeZoneOffset: string) =>
	act(() => {
		const state = structuredClone(DefaultAppManagerState);
		state.System.Manager.DateAndTime.dateTime = dateTime;
		state.System.Manager.DateAndTime.timeZoneOffset = timeZoneOffset;
		useAppManager.setState(state, true);
	});

afterEach(() => {
	cleanup();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const OPTIONS: FinderListViewOptions = {
	iconSize: "small",
	columns: {
		modified: true,
		created: true,
		size: false,
		kind: false,
		label: false,
		comments: false,
		version: false,
	},
	useRelativeDate: true,
	calculateFolderSizes: false,
};

let counter = 0;
const makeFs = () =>
	new ClassicyFileSystem(`test-list-clock-zone-${++counter}`, {
		_type: "directory",
		Documents: {
			_type: T.Directory,
			"Plan.txt": {
				_type: T.TextFile,
				// 8:30 AM on the 25th on the clock (UTC+9); 3:30 PM on the 24th
				// in the browser's zone.
				_modifiedOn: "2026-11-24T23:30:00.000Z",
				// 7:15 PM on the 23rd on the clock; 2:15 AM on the 23rd in the
				// browser's zone.
				_createdOn: "2026-11-23T10:15:00.000Z",
			},
		},
	});

const cells = (container: HTMLElement) =>
	Array.from(
		container.querySelectorAll('tr[data-row-id="Documents:Plan.txt"] td'),
		(td) => td.textContent,
	);

describe("dates in Classicy's clock", () => {
	it("runs with a browser zone that is neither UTC nor the clock's", () => {
		expect(new Date("2026-11-24T23:30:00.000Z").getTimezoneOffset()).toBe(480);
	});

	it("shows relative dates against the clock's day, in its zone", () => {
		// 10:00 AM on the 25th on the clock; still the 24th in the browser.
		setClock("2026-11-25T01:00:00.000Z", "9");
		const { container } = render(
			<ClassicyFileBrowserViewTable
				fs={makeFs()}
				path="Documents"
				appId="Finder.app"
				listViewOptions={OPTIONS}
			/>,
		);
		// A date not today or yesterday keeps its time with relative dates
		// on, as Mac OS 8.5's list shows it ("Wed, Mar 15, 2023, 11:21 PM"
		// with "Use relative date" checked; finder round 4, the 8.5 audit's
		// F7).
		expect(cells(container).slice(1)).toEqual([
			"Today, 8:30 AM",
			"Mon, Nov 23, 2026, 7:15 PM",
		]);
	});

	it("shows absolute dates in the clock's zone", () => {
		setClock("2026-11-25T01:00:00.000Z", "9");
		const { container } = render(
			<ClassicyFileBrowserViewTable
				fs={makeFs()}
				path="Documents"
				appId="Finder.app"
				listViewOptions={{ ...OPTIONS, useRelativeDate: false }}
			/>,
		);
		expect(cells(container).slice(1)).toEqual([
			"Wed, Nov 25, 2026, 8:30 AM",
			"Mon, Nov 23, 2026, 7:15 PM",
		]);
	});

	it("reads Yesterday by the clock's days", () => {
		// 1:00 AM on the 26th on the clock: the file's 25th is yesterday.
		setClock("2026-11-25T16:00:00.000Z", "9");
		const { container } = render(
			<ClassicyFileBrowserViewTable
				fs={makeFs()}
				path="Documents"
				appId="Finder.app"
				listViewOptions={OPTIONS}
			/>,
		);
		expect(cells(container)[1]).toBe("Yesterday, 8:30 AM");
	});

	it("takes a supplied now in the clock's frame, as the Finder passes it", () => {
		setClock("2026-11-25T01:00:00.000Z", "9");
		const { container } = render(
			<ClassicyFileBrowserViewTable
				fs={makeFs()}
				path="Documents"
				appId="Finder.app"
				listViewOptions={OPTIONS}
				// toLocalDate("2026-11-25T01:00:00.000Z", 9)
				now={new Date("2026-11-25T10:00:00.000Z")}
			/>,
		);
		expect(cells(container)[1]).toBe("Today, 8:30 AM");
	});

	it("reads the time the menu bar's clock reads", () => {
		// A file saved at the clock's own minute shows the clock's time.
		const dateTime = "2026-11-24T23:30:00.000Z";
		for (const offset of ["9", "-5", "5.5", "0"]) {
			const hours = classicyClockOffsetHours(offset);
			const clock = toLocalHMS(dateTime, hours).slice(0, 5);
			const shown = formatFinderClockDate(
				classicyClockDate(new Date(dateTime), hours),
				new Date(`${classicyClockDay(dateTime, hours)}T12:00:00.000Z`),
				true,
			);
			const [h, m] = clock.split(":").map(Number);
			const twelve = h % 12 === 0 ? 12 : h % 12;
			expect(shown).toBe(
				`Today, ${twelve}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`,
			);
		}
	});

	it("keeps formatFinderDate on the browser's zone for hosts that call it", () => {
		const value = new Date("2026-11-24T23:30:00.000Z");
		expect(formatFinderDate(value, value, false)).toBe(
			"Tue, Nov 24, 2026, 3:30 PM",
		);
	});
});

describe("Classicy's clock zone", () => {
	it("is read in hours east of UTC, fractions included, as the clock and Date & Time read it", () => {
		expect(classicyClockOffsetHours("9")).toBe(9);
		expect(classicyClockOffsetHours("-5")).toBe(-5);
		expect(classicyClockOffsetHours("5.5")).toBe(5.5);
		expect(classicyClockOffsetHours("5.75")).toBe(5.75);
		expect(classicyClockOffsetHours("nonsense")).toBe(0);
		expect(classicyClockOffsetHours(undefined)).toBe(0);
	});

	it("names the clock's day", () => {
		expect(classicyClockDay("2026-11-24T23:30:00.000Z", 9)).toBe("2026-11-25");
		expect(classicyClockDay("2026-11-24T23:30:00.000Z", -5)).toBe("2026-11-24");
		expect(classicyClockDay("not a date", 0)).toBe("1970-01-01");
	});
});
