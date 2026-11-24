// Date Created is on Classicy's clock, as Date Modified is (SimpleText dates
// a save from the same running clock): a file created while a user-set clock runs
// is dated on that clock, not at the real time, so the two dates agree (fix
// round 1 of the feature-review integration, review M2). With no clock to
// read, the real time.
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "@/__tests__/test-utils";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyFileBrowserViewTable } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserViewTable";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import {
	classicyFileSystemNow,
	getClassicyFileSystemClock,
	setClassicyFileSystemClock,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemClock.internal";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { desktopVolume } from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileDialogVolume";

const SET_CLOCK = "1998-06-01T09:41:00.000Z";

afterEach(() => {
	cleanup();
	vi.useRealTimers();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

let counter = 0;
const makeFs = () =>
	new ClassicyFileSystem(`test-created-on-${++counter}`, {
		Disk: { _type: T.Drive, Documents: { _type: T.Directory } },
	});

// The real time pinned (Date only): the clock runs from the moment it is set.
const setClock = (dateTime: string, tzOffset = "0") => {
	vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-24T12:00:00Z") });
	act(() => {
		dispatch({ type: "ClassicyManagerDateTimeTZSet", tzOffset });
		dispatch({
			type: "ClassicyManagerDateTimeSet",
			dateTime: new Date(dateTime),
		});
	});
};

describe("Date Created", () => {
	it("is stamped on Classicy's clock", () => {
		setClock(SET_CLOCK);
		const fs = makeFs();
		fs.writeFile("Disk:Documents:Note.txt", "note", { _type: T.TextFile });
		expect(fs.resolve("Disk:Documents:Note.txt")._createdOn).toBe(SET_CLOCK);
	});

	it("is stamped on the clock for a file saved through a file dialog", async () => {
		setClock(SET_CLOCK);
		const fs = makeFs();
		const volume = desktopVolume(fs);
		expect(volume.write).toBeDefined();
		await volume.write?.(["Disk", "Documents"], "Saved.txt", {
			data: "saved",
			fileType: T.TextFile,
		});
		expect(fs.resolve("Disk:Documents:Saved.txt")._createdOn).toBe(SET_CLOCK);
	});

	it("agrees with Date Modified stamped from the same clock", () => {
		setClock(SET_CLOCK, "-7");
		const fs = makeFs();
		fs.writeFile("Disk:Documents:Note.txt", "note", { _type: T.TextFile });
		// SimpleText's save: Date Modified from the store's clock.
		fs.setMetadata("Disk:Documents:Note.txt", {
			_modifiedOn: new Date(
				useAppManager.getState().System.Manager.DateAndTime.dateTime,
			),
		});
		const { container } = render(
			<ClassicyFileBrowserViewTable
				fs={fs}
				path="Disk:Documents"
				appId="Finder.app"
				listViewOptions={{
					iconSize: "small",
					useRelativeDate: false,
					calculateFolderSizes: false,
					columns: {
						modified: true,
						created: true,
						size: false,
						kind: false,
						label: false,
						comments: false,
						version: false,
					},
				}}
			/>,
		);
		const cells = Array.from(
			container.querySelectorAll("tbody tr td"),
			(cell) => cell.textContent?.trim(),
		).slice(1);
		// 09:41 UTC is 2:41 AM seven hours west.
		expect(cells).toEqual([
			"Mon, Jun 1, 1998, 2:41 AM",
			"Mon, Jun 1, 1998, 2:41 AM",
		]);
	});

	it("keeps a date its writer gives", () => {
		setClock(SET_CLOCK);
		const fs = makeFs();
		fs.writeFile("Disk:Documents:Old.txt", "old", {
			_type: T.TextFile,
			_createdOn: new Date("1984-01-24T12:00:00.000Z"),
		});
		expect(
			new Date(
				fs.resolve("Disk:Documents:Old.txt")._createdOn as Date,
			).toISOString(),
		).toBe("1984-01-24T12:00:00.000Z");
	});
});

describe("the file system's clock", () => {
	it("is Classicy's once the store is loaded", () => {
		setClock(SET_CLOCK);
		expect(classicyFileSystemNow().toISOString()).toBe(SET_CLOCK);
	});

	it("falls back to the real time with no clock, or one that gives no date", () => {
		setClock(SET_CLOCK);
		const registered = getClassicyFileSystemClock();
		const real = (value: Date) =>
			Math.abs(value.getTime() - Date.now()) < 60_000;
		try {
			setClassicyFileSystemClock(undefined);
			expect(real(classicyFileSystemNow())).toBe(true);
			setClassicyFileSystemClock(() => "not a date");
			expect(real(classicyFileSystemNow())).toBe(true);
			setClassicyFileSystemClock(() => {
				throw new Error("no clock");
			});
			expect(real(classicyFileSystemNow())).toBe(true);
		} finally {
			setClassicyFileSystemClock(registered);
		}
		expect(classicyFileSystemNow().toISOString()).toBe(SET_CLOCK);
	});
});
