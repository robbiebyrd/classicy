// A file browser's selection as the Finder publishes it for Find File's "in
// the Finder selection" (fix round 1 of the feature-review integration):
//
// - a click on the item already selected leaves the selection as it was and
//   says so (`onSelectionTouch`), in either view, so the window clicked in
//   last holds the Finder selection (Mac OS 8.1 had one selection, wherever
//   the user acted last);
// - a row whose item left the folder (moved, trashed, removed) leaves the list
//   view's selection, as an icon does the icon view's, and the change is
//   reported;
// - a host-controlled `selectedPaths` is the browser's selection, so a view
//   switch carries it and `selectedPaths()` reads it.
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	getClassicyFinderSelection,
	resetClassicyFinderSelectionForTests,
	setClassicyFinderDesktopSelection,
	setClassicyFinderWindowSelection,
	touchClassicyFinderWindowSelection,
} from "@/SystemFolder/Finder/ClassicyFinderSelection.internal";
import { classicyFindSelectionFolders } from "@/SystemFolder/FindFile/ClassicyFindFileSearch";
import {
	ClassicyFileBrowser,
	type ClassicyFileBrowserCommands,
} from "@/SystemFolder/SystemResources/File/ClassicyFileBrowser";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

afterEach(() => {
	cleanup();
	resetClassicyFinderSelectionForTests();
});

let counter = 0;
const storageKey = () => `test-browser-selection-${++counter}`;
const makeFs = (key = storageKey()) =>
	new ClassicyFileSystem(key, {
		Disk: {
			_type: T.Drive,
			One: {
				_type: T.Directory,
				A: { _type: T.Directory },
				a2: { _type: T.Directory },
			},
			Two: { _type: T.Directory, B: { _type: T.Directory } },
		},
	});

const A = "Disk:One:A";
const A2 = "Disk:One:a2";
const B = "Disk:Two:B";

/** Two browsers wired to the Finder selection as the Finder wires its windows. */
const Browsers = ({
	fs,
	display,
}: {
	fs: ClassicyFileSystem;
	display: "list" | "icons";
}) => (
	<ClassicyAppManagerProvider>
		{["Disk:One", "Disk:Two"].map((p) => (
			<div id={`w-${p.replace(":", "_")}`} key={p}>
				<ClassicyFileBrowser
					fs={fs}
					path={p}
					appId="Finder.app"
					display={display}
					onSelectionChange={(paths) =>
						setClassicyFinderWindowSelection(p, paths)
					}
					onSelectionTouch={() => touchClassicyFinderWindowSelection(p)}
				/>
			</div>
		))}
	</ClassicyAppManagerProvider>
);

const rowIn = (win: string, path: string) =>
	document.querySelector(`#${win} tr[data-row-id="${path}"]`) as HTMLElement;
const iconIn = (win: string, path: string) =>
	document.querySelector(
		`#${win} .classicyIcon[data-classicy-file-path="${path}"]`,
	) as HTMLElement;
const clickRow = (el: HTMLElement, init?: { metaKey?: boolean }) =>
	act(() => {
		fireEvent.mouseDown(el, init);
		fireEvent.click(el, init);
	});
const clickIcon = (el: HTMLElement, init?: { shiftKey?: boolean }) =>
	act(() => {
		fireEvent.click(el, init);
	});

describe("a click on the item already selected", () => {
	it("makes the list view's selection the Finder's again", () => {
		render(<Browsers fs={makeFs()} display="list" />);
		clickRow(rowIn("w-Disk_One", A));
		clickRow(rowIn("w-Disk_Two", B));
		expect(getClassicyFinderSelection()).toEqual([B]);
		clickRow(rowIn("w-Disk_One", A));
		expect(getClassicyFinderSelection()).toEqual([A]);
	});

	it("makes the icon view's selection the Finder's again", () => {
		render(<Browsers fs={makeFs()} display="icons" />);
		clickIcon(iconIn("w-Disk_One", A));
		clickIcon(iconIn("w-Disk_Two", B));
		expect(getClassicyFinderSelection()).toEqual([B]);
		clickIcon(iconIn("w-Disk_One", A));
		expect(getClassicyFinderSelection()).toEqual([A]);
	});

	it.each([
		"list",
		"icons",
	] as const)("is reported as a touch in the %s view, never as a change", (display) => {
		const onSelectionChange = vi.fn();
		const onSelectionTouch = vi.fn();
		const { container } = render(
			<ClassicyAppManagerProvider>
				<ClassicyFileBrowser
					fs={makeFs()}
					path="Disk:One"
					appId="Finder.app"
					display={display}
					onSelectionChange={onSelectionChange}
					onSelectionTouch={onSelectionTouch}
				/>
			</ClassicyAppManagerProvider>,
		);
		const item = (path: string) =>
			(display === "list"
				? container.querySelector(`tr[data-row-id="${path}"]`)
				: container.querySelector(
						`.classicyIcon[data-classicy-file-path="${path}"]`,
					)) as HTMLElement;
		const click = display === "list" ? clickRow : clickIcon;
		click(item(A));
		expect(onSelectionChange).toHaveBeenLastCalledWith([A]);
		expect(onSelectionTouch).not.toHaveBeenCalled();
		const changes = onSelectionChange.mock.calls.length;
		click(item(A));
		expect(onSelectionTouch).toHaveBeenCalledTimes(1);
		expect(onSelectionTouch).toHaveBeenLastCalledWith([A]);
		expect(onSelectionChange).toHaveBeenCalledTimes(changes);
		// A click that changes the selection is a change, not a touch.
		click(item(A2));
		expect(onSelectionChange).toHaveBeenLastCalledWith([A2]);
		expect(onSelectionTouch).toHaveBeenCalledTimes(1);
	});
});

describe("an item that left the folder", () => {
	it("leaves the list view's selection, and the Finder selection passes back to the desktop's disk", () => {
		const key = storageKey();
		const fs = makeFs(key);
		setClassicyFinderDesktopSelection(["Disk"]);
		const view = render(<Browsers fs={fs} display="list" />);
		clickRow(rowIn("w-Disk_One", A));
		expect(getClassicyFinderSelection()).toEqual([A]);
		act(() => {
			fs.rmDir(A);
		});
		// The live tree changed: every instance on the key sees it.
		view.rerender(<Browsers fs={new ClassicyFileSystem(key)} display="list" />);
		expect(rowIn("w-Disk_One", A)).toBeNull();
		expect(getClassicyFinderSelection()).toEqual(["Disk"]);
		expect(
			classicyFindSelectionFolders(fs, getClassicyFinderSelection()),
		).toEqual(["Disk"]);
	});

	it("leaves the list view's selection when moved, keeping the rest, and reports it", () => {
		const key = storageKey();
		const fs = makeFs(key);
		const onSelectionChange = vi.fn();
		const commandsRef = createRef<ClassicyFileBrowserCommands>();
		const tree = (shown: ClassicyFileSystem) => (
			<ClassicyAppManagerProvider>
				<ClassicyFileBrowser
					fs={shown}
					path="Disk:One"
					appId="Finder.app"
					display="list"
					onSelectionChange={onSelectionChange}
					commandsRef={commandsRef}
				/>
			</ClassicyAppManagerProvider>
		);
		const view = render(tree(fs));
		const rowOf = (path: string) =>
			view.container.querySelector(`tr[data-row-id="${path}"]`) as HTMLElement;
		clickRow(rowOf(A));
		clickRow(rowOf(A2), { metaKey: true });
		expect(commandsRef.current?.selectedPaths()).toEqual([A, A2]);
		act(() => {
			expect(fs.move(A, "Disk:Two").ok).toBe(true);
		});
		view.rerender(tree(new ClassicyFileSystem(key)));
		expect(onSelectionChange).toHaveBeenLastCalledWith([A2]);
		expect(commandsRef.current?.selectedPaths()).toEqual([A2]);
		expect(
			Array.from(
				view.container.querySelectorAll("tr.classicyTableRow.selected"),
				(row) => row.getAttribute("data-row-id"),
			),
		).toEqual([A2]);
	});

	it("leaves the icon view's selection too (as before)", () => {
		const key = storageKey();
		const fs = makeFs(key);
		setClassicyFinderDesktopSelection(["Disk"]);
		const view = render(<Browsers fs={fs} display="icons" />);
		clickIcon(iconIn("w-Disk_One", A));
		expect(getClassicyFinderSelection()).toEqual([A]);
		act(() => {
			fs.rmDir(A);
		});
		view.rerender(
			<Browsers fs={new ClassicyFileSystem(key)} display="icons" />,
		);
		expect(getClassicyFinderSelection()).toEqual(["Disk"]);
	});

	it("leaves nothing to prune while every selected row is still there", () => {
		const key = storageKey();
		const fs = makeFs(key);
		const onSelectionChange = vi.fn();
		const tree = (shown: ClassicyFileSystem) => (
			<ClassicyAppManagerProvider>
				<ClassicyFileBrowser
					fs={shown}
					path="Disk:One"
					appId="Finder.app"
					display="list"
					onSelectionChange={onSelectionChange}
				/>
			</ClassicyAppManagerProvider>
		);
		const view = render(tree(fs));
		clickRow(
			view.container.querySelector(`tr[data-row-id="${A}"]`) as HTMLElement,
		);
		const reports = onSelectionChange.mock.calls.length;
		act(() => {
			fs.writeFile("Disk:One:new.txt", "new", { _type: T.TextFile });
		});
		view.rerender(tree(new ClassicyFileSystem(key)));
		expect(onSelectionChange).toHaveBeenCalledTimes(reports);
	});
});

describe("a host-controlled selection", () => {
	it("is the browser's selection, so a view switch carries it", () => {
		const fs = makeFs();
		const commandsRef = createRef<ClassicyFileBrowserCommands>();
		const tree = (selected: string[], shown: "list" | "icons") => (
			<ClassicyAppManagerProvider>
				<ClassicyFileBrowser
					fs={fs}
					path="Disk:One"
					appId="Finder.app"
					display={shown}
					selectedPaths={selected}
					commandsRef={commandsRef}
				/>
			</ClassicyAppManagerProvider>
		);
		const view = render(tree([A], "list"));
		expect(commandsRef.current?.selectedPaths()).toEqual([A]);
		view.rerender(tree([A2], "list"));
		expect(commandsRef.current?.selectedPaths()).toEqual([A2]);
		view.rerender(tree([A2], "icons"));
		expect(
			Array.from(
				view.container.querySelectorAll(
					".classicyIcon.selected[data-classicy-file-path]",
				),
				(el) => el.getAttribute("data-classicy-file-path"),
			),
		).toEqual([A2]);
		expect(commandsRef.current?.selectedPaths()).toEqual([A2]);
	});

	it("takes a new selection given with the switch out of the list view", () => {
		const fs = makeFs();
		const tree = (selected: string[], shown: "list" | "icons") => (
			<ClassicyAppManagerProvider>
				<ClassicyFileBrowser
					fs={fs}
					path="Disk:One"
					appId="Finder.app"
					display={shown}
					selectedPaths={selected}
				/>
			</ClassicyAppManagerProvider>
		);
		const view = render(tree([A], "list"));
		view.rerender(tree([A2], "icons"));
		expect(
			Array.from(
				view.container.querySelectorAll(
					".classicyIcon.selected[data-classicy-file-path]",
				),
				(el) => el.getAttribute("data-classicy-file-path"),
			),
		).toEqual([A2]);
	});
});
