// The dates the file system stamps read Classicy's clock running: the stored
// time plus the real time elapsed since it was written, frozen while paused
// or held at a bound, as the menu bar's clock runs it. A host with file
// dialogs but no desktop (no menu bar clock writing the minute) dates files
// on the running clock too, never at the store's creation time (fix round
// 2 of the feature-review integration, re-review 1, N3).
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktopMenuWidgetTime } from "@/SystemFolder/SystemResources/Desktop/MenuBar/Widgets/Time/ClassicyDesktopMenuWidgetTime";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { classicyFileSystemNow } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemClock.internal";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { desktopVolume } from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileDialogVolume";

const SET = "1998-06-01T09:41:00.000Z";
const REAL = "2026-11-24T12:00:00.000Z";

afterEach(() => {
	cleanup();
	vi.useRealTimers();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

/** The real time pinned (Date only), then Classicy's clock set to SET. */
const setClock = (toFake: ("Date" | "setInterval" | "clearInterval")[]) => {
	vi.useFakeTimers({ toFake, now: new Date(REAL) });
	act(() => {
		dispatch({ type: "ClassicyManagerDateTimeTZSet", tzOffset: "0" });
		dispatch({ type: "ClassicyManagerDateTimeSet", dateTime: new Date(SET) });
	});
};
const later = (ms: number) => vi.setSystemTime(Date.now() + ms);
const at = (offsetMs: number) =>
	new Date(Date.parse(SET) + offsetMs).toISOString();

let counter = 0;
const makeFs = () =>
	new ClassicyFileSystem(`test-running-clock-${++counter}`, {
		Disk: { _type: T.Drive, Documents: { _type: T.Directory } },
	});

describe("the file system's clock runs", () => {
	it("dates a file saved through a file dialog, with no desktop, on the running clock", async () => {
		setClock(["Date"]);
		later(90_000);
		const fs = makeFs();
		const volume = desktopVolume(fs);
		await volume.write?.(["Disk", "Documents"], "Saved.txt", {
			data: "saved",
			fileType: T.TextFile,
		});
		expect(fs.resolve("Disk:Documents:Saved.txt")._createdOn).toBe(at(90_000));
	});

	it("runs on from each time written", () => {
		setClock(["Date"]);
		later(30_000);
		expect(classicyFileSystemNow().toISOString()).toBe(at(30_000));
		act(() => {
			dispatch({
				type: "ClassicyManagerDateTimeSet",
				dateTime: new Date("2001-09-11T12:46:00.000Z"),
			});
		});
		later(5_000);
		expect(classicyFileSystemNow().toISOString()).toBe(
			"2001-09-11T12:46:05.000Z",
		);
	});

	it("stops while paused, and runs on from there when resumed", () => {
		setClock(["Date"]);
		later(30_000);
		act(() => {
			dispatch({ type: "ClassicyManagerDateTimePause" });
		});
		later(60_000);
		expect(classicyFileSystemNow().toISOString()).toBe(at(30_000));
		act(() => {
			dispatch({ type: "ClassicyManagerDateTimeResume" });
		});
		later(10_000);
		expect(classicyFileSystemNow().toISOString()).toBe(at(40_000));
	});

	it("stops at the latest time the clock may reach", () => {
		setClock(["Date"]);
		act(() => {
			useAppManager.setState((s) => ({
				...s,
				System: {
					...s.System,
					Manager: {
						...s.System.Manager,
						DateAndTime: {
							...s.System.Manager.DateAndTime,
							maxDateTime: at(60_000),
						},
					},
				},
			}));
		});
		later(300_000);
		expect(classicyFileSystemNow().toISOString()).toBe(at(60_000));
	});

	it("reads what the menu bar's clock shows", () => {
		setClock(["Date", "setInterval", "clearInterval"]);
		act(() => {
			useAppManager.setState((s) => ({
				...s,
				System: {
					...s.System,
					Manager: {
						...s.System.Manager,
						DateAndTime: {
							...s.System.Manager.DateAndTime,
							show: true,
							militaryTime: true,
							displaySeconds: true,
							displayDay: false,
							flashSeparators: false,
							paused: false,
						},
					},
				},
			}));
		});
		const { container } = render(<ClassicyDesktopMenuWidgetTime />);
		// A second at a time, so the widget's effects run as its minute tick
		// lands, as they do in a page.
		for (let second = 0; second < 90; second++) {
			act(() => {
				vi.advanceTimersByTime(1_000);
			});
		}
		const shown = container
			.querySelector(".classicyDesktopMenuTime")
			?.textContent?.trim();
		// The 24-hour clock's hour takes no leading zero, as Time Formats
		// ship for the U.S. (Mac OS 8.5; finder round 3).
		expect(shown).toBe("9:42:30");
		expect(classicyFileSystemNow().toISOString()).toBe(at(90_000));
	});
});
