// A list view's dates pick their form by the width their column is drawn at
// (finder round 5, finding 3; the 8.5 audit's F7): the table measures each
// header, hands the width to the cell, and the date measures its forms with
// the package's `dateFitPadding`. jsdom has no canvas, so the canvas and the
// header boxes are stubbed: each form is 6 px a character.
import { cleanup, render } from "@testing-library/react";
import {
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vitest";
import { act } from "@/__tests__/test-utils";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import type { FinderListViewOptions } from "@/SystemFolder/Finder/FinderContext";
import { ClassicyFileBrowser } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowser";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

const KNOBS = {
	"--file-browser-list-name-column-width": "215px",
	"--file-browser-list-date-column-width": "178px",
	"--file-browser-list-size-column-width": "66px",
	"--file-browser-list-kind-column-width": "170px",
	"--file-browser-list-date-column-min-width": "83px",
	"--file-browser-list-date-fit-padding": "23px",
};

const OPTIONS: FinderListViewOptions = {
	iconSize: "small",
	columns: {
		modified: true,
		created: false,
		size: true,
		kind: true,
		label: false,
		comments: false,
		version: false,
	},
	useRelativeDate: true,
	calculateFolderSizes: false,
};

const CHAR = 6;
// One canvas for the file: the list view keeps the first context it makes.
const context = {
	font: "",
	measureText: (text: string) => ({ width: text.length * CHAR }),
};

let dateWidth = 178;
beforeAll(() => {
	vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
		"Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0",
	);
	vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
		context as never,
	);
	const box = (width: number) =>
		({
			left: 0,
			top: 0,
			right: width,
			bottom: 20,
			width,
			height: 20,
			x: 0,
			y: 0,
			toJSON: () => ({}),
		}) as DOMRect;
	vi.spyOn(
		HTMLTableCellElement.prototype,
		"getBoundingClientRect",
	).mockImplementation(function (this: HTMLTableCellElement) {
		return box(
			this.tagName === "TH" && this.textContent?.includes("Date Modified")
				? dateWidth
				: 100,
		);
	});
});

// The list shows Classicy's clock, whose zone the default state takes from
// the machine's: pin it to UTC, the fixture's, so the test holds in any
// zone.
const pinClockToUtc = () =>
	act(() => {
		useAppManager.setState((state) => {
			const next = structuredClone(state);
			next.System.Manager.DateAndTime.timeZoneOffset = "0";
			return next;
		}, true);
	});
beforeEach(pinClockToUtc);

afterEach(() => {
	cleanup();
	document.getElementById("classicyDesktop")?.remove();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

let counter = 0;
const listAt = (width: number, knobs: Record<string, string> = KNOBS) => {
	dateWidth = width;
	const root = document.createElement("div");
	root.id = "classicyDesktop";
	for (const [name, value] of Object.entries(knobs))
		root.style.setProperty(name, value);
	document.body.append(root);
	const { container } = render(
		<ClassicyFileBrowser
			fs={
				new ClassicyFileSystem(`test-list-date-width-85-${++counter}`, {
					_type: "directory",
					Documents: {
						_type: T.Directory,
						"Plan.txt": {
							_type: T.TextFile,
							_modifiedOn: "2023-03-15T23:21:00.000Z",
						},
					},
				} as never)
			}
			appId="Finder.app"
			path="Documents"
			display="list"
			listViewOptions={OPTIONS}
		/>,
		{ container: root.appendChild(document.createElement("div")) },
	);
	const row = container.querySelector('tr[data-row-id="Documents:Plan.txt"]');
	// The Date Modified cell: the second.
	return row?.querySelectorAll("td")[1]?.textContent;
};

describe("a list view's date by its column's drawn width (8.5's knobs)", () => {
	it("is the long form in a 253-px column", () => {
		// 35 characters, 210 px, and the padding: 233 fits 253.
		expect(listAt(253)).toBe("Wednesday, March 15, 2023, 11:21 PM");
	});
	it("is the numeric form with its time in a 138-px column", () => {
		// The abbreviated form needs 162 + 23; this one 102 + 23.
		expect(listAt(138)).toBe("3/15/23, 11:21 PM");
	});
	it("is the numeric form in a 95-px column", () => {
		expect(listAt(95)).toBe("3/15/23");
	});
	it("keeps one form under a package without the knobs, whatever the width", () => {
		expect(listAt(253, {})).toBe("Wed, Mar 15, 2023, 11:21 PM");
	});
});
