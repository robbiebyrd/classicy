// A file browser's list view takes the active package's Mac OS 8.5 column
// knobs (finder round 4, the 8.5 audit's F4, F6 and F7): Name 215, Date
// Modified 178, Size 66, Kind filling the rest, a date column no narrower
// than 83, the headers but Name movable; a package without the knobs keeps
// the table's own widths and no moving.
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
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

afterEach(() => {
	cleanup();
	document.getElementById("classicyDesktop")?.remove();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const desktop = (vars: Record<string, string>) => {
	const root = document.createElement("div");
	root.id = "classicyDesktop";
	for (const [name, value] of Object.entries(vars))
		root.style.setProperty(name, value);
	document.body.append(root);
	return root;
};

let counter = 0;
const fs = () =>
	new ClassicyFileSystem(`test-list-columns-85-${++counter}`, {
		_type: "directory",
		Documents: {
			_type: T.Directory,
			"Plan.txt": {
				_type: T.TextFile,
				_modifiedOn: "2023-03-15T23:21:00.000Z",
			},
		},
	} as never);

const headers = (container: HTMLElement) =>
	Array.from(container.querySelectorAll<HTMLElement>("thead th"));

describe("a list view's columns under a package with 8.5's knobs", () => {
	it("takes 8.5's widths, the last column filling the list, Name fixed", () => {
		const root = desktop(KNOBS);
		const { container } = render(
			<ClassicyFileBrowser
				fs={fs()}
				appId="Finder.app"
				path="Documents"
				display="list"
				listViewOptions={OPTIONS}
			/>,
			{ container: root.appendChild(document.createElement("div")) },
		);
		const [name, date, size, kind] = headers(container);
		expect(name.style.width).toBe("215px");
		expect(date.style.width).toBe("178px");
		expect(size.style.width).toBe("66px");
		expect(kind.style.width).toBe("");
		expect(
			container
				.querySelector("table")
				?.classList.contains("classicyTableFillLast"),
		).toBe(true);
		// The date's abbreviated form, where nothing measures (jsdom).
		expect(
			container.querySelector('tr[data-row-id="Documents:Plan.txt"]')
				?.textContent,
		).toContain("Wed, Mar 15, 2023, 11:21 PM");
	});
});

describe("a list view's columns under a package without them", () => {
	it("keeps the table's own widths and its last column's width", () => {
		const root = desktop({});
		const { container } = render(
			<ClassicyFileBrowser
				fs={fs()}
				appId="Finder.app"
				path="Documents"
				display="list"
				listViewOptions={OPTIONS}
			/>,
			{ container: root.appendChild(document.createElement("div")) },
		);
		const ths = headers(container);
		expect(ths.map((th) => th.style.width)).toEqual([
			"150px",
			"150px",
			"150px",
			"150px",
		]);
		expect(
			container
				.querySelector("table")
				?.classList.contains("classicyTableFillLast"),
		).toBe(false);
	});
});

describe("a layout kept under 8.5's knobs, drawn by a package without them", () => {
	it("leaves the package's own columns, order and widths", () => {
		const root = desktop({});
		const { container } = render(
			<ClassicyFileBrowser
				fs={fs()}
				appId="Finder.app"
				path="Documents"
				display="list"
				listViewOptions={OPTIONS}
				listColumnLayout={{
					order: ["_name", "_type", "_modifiedOn", "_size"],
					widths: { _name: 215, _type: 170, _modifiedOn: 178, _size: 66 },
				}}
			/>,
			{ container: root.appendChild(document.createElement("div")) },
		);
		const ths = headers(container);
		expect(ths.map((th) => th.textContent?.replace("Up Arrow", ""))).toEqual([
			"Filename",
			"Date Modified",
			"Size",
			"Kind",
		]);
		expect(ths.map((th) => th.style.width)).toEqual([
			"150px",
			"150px",
			"150px",
			"150px",
		]);
	});
});
