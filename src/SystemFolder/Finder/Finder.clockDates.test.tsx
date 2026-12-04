// The Finder's list view and Find File's Items Found show a file's date the
// same way, in Classicy's clock as the menu bar's clock reads it (the
// stored zone with its fractions), never in the browser's zone: one reading
// of the clock for every date on the desktop.
import "@/__tests__/withPlatinum";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

vi.mock("howler", () => ({
	Howl: class {
		play = vi.fn();
		stop = vi.fn();
		volume = vi.fn();
		unload = vi.fn();
		playing = vi.fn().mockReturnValue(false);
	},
}));

const DOCUMENTS = "Macintosh HD:Documents";
let savedTz: string | undefined;
beforeAll(() => {
	savedTz = process.env.TZ;
	// Eight hours west of UTC in November: neither UTC nor the clock's zone.
	process.env.TZ = "America/Los_Angeles";
});
afterAll(() => {
	if (savedTz === undefined) delete process.env.TZ;
	else process.env.TZ = savedTz;
});

beforeEach(() => {
	localStorage.clear();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});
afterEach(() => {
	cleanup();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const findWindow = () =>
	screen
		.queryAllByText("Find items")[0]
		?.closest<HTMLElement>(".classicyWindow");
const resultsWindow = () =>
	screen.queryByText("Items Found")?.closest<HTMLElement>(".classicyWindow");

/** A desktop with Late.txt in Documents, the clock five and a half hours east. */
const setup = () => {
	const fs = new ClassicyFileSystem();
	fs.writeFile(`${DOCUMENTS}:Late.txt`, "x", {
		_type: T.TextFile,
		_modifiedOn: new Date("2026-11-20T23:30:00.000Z"),
	});
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop controlStrip={false} />
		</ClassicyAppManagerProvider>,
	);
	act(() => {
		// A zone a Sync stores faithfully (India's); the clock reads +5:30.
		dispatch({ type: "ClassicyManagerDateTimeTZSet", tzOffset: "5.5" });
		dispatch({
			type: "ClassicyManagerDateTimeSet",
			dateTime: new Date("2026-11-21T06:00:00.000Z"),
		});
	});
};

// 23:30 UTC on the 20th is 5:00 AM on the 21st five and a half hours east.
const ON_THE_CLOCK = "Sat, Nov 21, 2026, 5:00 AM";

const finderListRow = async () => {
	act(() => {
		dispatch({
			type: "ClassicyAppFinderSetStandardViewOption",
			view: "list",
			option: "useRelativeDate",
			value: false,
		});
		dispatch({ type: "ClassicyAppFinderOpenFolder", path: DOCUMENTS });
		dispatch({
			type: "ClassicyAppFinderSetFolderView",
			path: DOCUMENTS,
			viewType: "list",
		});
	});
	return waitFor(() => {
		const row = document.querySelector<HTMLElement>(
			`tr[data-row-id="${DOCUMENTS}:Late.txt"]`,
		);
		expect(row).not.toBeNull();
		return row as HTMLElement;
	});
};

const itemsFoundRow = async () => {
	act(() => {
		dispatch({ type: "ClassicyAppFindFileShowFind" });
	});
	await waitFor(() => expect(findWindow()).toBeTruthy());
	fireEvent.change(
		document.getElementById("classicy-find-file-row-0-value") as HTMLElement,
		{ target: { value: "late" } },
	);
	fireEvent.click(
		within(findWindow() as HTMLElement).getByRole("button", { name: "Find" }),
	);
	await waitFor(() => expect(resultsWindow()).toBeTruthy());
	return within(resultsWindow() as HTMLElement)
		.getAllByText("Late.txt")[0]
		.closest("tr") as HTMLElement;
};

describe("dates on Classicy's clock, everywhere", { timeout: 30_000 }, () => {
	it("shows a file's date in the Finder's list view on the clock", async () => {
		setup();
		expect((await finderListRow()).textContent).toContain(ON_THE_CLOCK);
	});

	it("shows it in Find File's Items Found on the clock too", async () => {
		setup();
		expect((await itemsFoundRow()).textContent).toContain(ON_THE_CLOCK);
	});

	it("shows the same date in both, side by side", async () => {
		setup();
		const finder = (await finderListRow()).textContent ?? "";
		const found = (await itemsFoundRow()).textContent ?? "";
		const date = /\w{3}, \w{3} \d+, \d{4}, \d+:\d{2} [AP]M/;
		expect(finder.match(date)?.[0]).toBe(ON_THE_CLOCK);
		expect(found.match(date)?.[0]).toBe(ON_THE_CLOCK);
	});
});
