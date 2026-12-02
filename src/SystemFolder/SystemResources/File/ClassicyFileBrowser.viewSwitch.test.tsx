// Switching a file browser between icon and list view keeps its selection,
// as Mac OS 8.1's View ▸ as List and as Icons did (Infinite Mac: Fonts and
// Scrapbook File, selected in the System Folder's icon view, stayed
// selected in its list view and again back in its icon view). Both views
// report their selection through `onSelectionChange`.
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	ClassicyFileBrowser,
	type ClassicyFileBrowserCommands,
} from "@/SystemFolder/SystemResources/File/ClassicyFileBrowser";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

afterEach(cleanup);

let counter = 0;
const makeFs = () =>
	new ClassicyFileSystem(`test-browser-view-switch-${++counter}`, {
		_type: "directory",
		Documents: {
			_type: T.Directory,
			"apple.txt": { _type: T.TextFile },
			"mango.txt": { _type: T.TextFile },
			"zebra.txt": { _type: T.TextFile },
		},
	});

const APPLE = "Documents:apple.txt";
const MANGO = "Documents:mango.txt";
const ZEBRA = "Documents:zebra.txt";

const selectedIcons = (container: HTMLElement) =>
	Array.from(
		container.querySelectorAll(
			".classicyIcon.selected[data-classicy-file-path]",
		),
		(el) => el.getAttribute("data-classicy-file-path"),
	);
const selectedRows = (container: HTMLElement) =>
	Array.from(
		container.querySelectorAll("tr.classicyTableRow.selected"),
		(row) => row.getAttribute("data-row-id"),
	);
const icon = (container: HTMLElement, path: string) =>
	container.querySelector(
		`.classicyIcon[data-classicy-file-path="${path}"]`,
	) as HTMLElement;
const row = (container: HTMLElement, path: string) =>
	container.querySelector(`tr[data-row-id="${path}"]`) as HTMLElement;

const setup = (display: "icons" | "list", strict = false) => {
	const fs = makeFs();
	const onSelectionChange = vi.fn();
	const commandsRef = createRef<ClassicyFileBrowserCommands>();
	const tree = (shown: "icons" | "list") => (
		<ClassicyAppManagerProvider>
			<ClassicyFileBrowser
				fs={fs}
				path="Documents"
				appId="Finder.app"
				display={shown}
				onSelectionChange={onSelectionChange}
				commandsRef={commandsRef}
			/>
		</ClassicyAppManagerProvider>
	);
	const wrap = (shown: "icons" | "list") =>
		strict ? <StrictMode>{tree(shown)}</StrictMode> : tree(shown);
	const view = render(wrap(display));
	return {
		...view,
		onSelectionChange,
		commandsRef,
		show: (shown: "icons" | "list") => view.rerender(wrap(shown)),
	};
};

describe("ClassicyFileBrowser keeps its selection across views", () => {
	it("carries the icon view's selection into the list view and back", () => {
		const { container, show, commandsRef, onSelectionChange } = setup("icons");
		fireEvent.click(icon(container, APPLE));
		fireEvent.click(icon(container, ZEBRA), { shiftKey: true });
		expect(selectedIcons(container)).toEqual([APPLE, ZEBRA]);

		show("list");
		expect(selectedRows(container)).toEqual([APPLE, ZEBRA]);
		expect(commandsRef.current?.selectedPaths()).toEqual([APPLE, ZEBRA]);

		show("icons");
		expect(selectedIcons(container)).toEqual([APPLE, ZEBRA]);
		expect(commandsRef.current?.selectedPaths()).toEqual([APPLE, ZEBRA]);
		// The selection never read as empty on the way.
		expect(
			onSelectionChange.mock.calls.map(([paths]) => paths),
		).not.toContainEqual([]);
		expect(onSelectionChange).toHaveBeenLastCalledWith([APPLE, ZEBRA]);
	});

	it("carries the list view's selection into the icon view", () => {
		const { container, show, commandsRef } = setup("list");
		act(() => {
			fireEvent.mouseDown(row(container, MANGO));
			fireEvent.click(row(container, MANGO));
		});
		act(() => {
			fireEvent.click(row(container, ZEBRA), { shiftKey: true });
		});
		expect(selectedRows(container)).toEqual([MANGO, ZEBRA]);

		show("icons");
		expect(selectedIcons(container)).toEqual([MANGO, ZEBRA]);
		expect(commandsRef.current?.selectedPaths()).toEqual([MANGO, ZEBRA]);
	});

	it("reports the icon view's selection as it changes", () => {
		const { container, onSelectionChange } = setup("icons");
		fireEvent.click(icon(container, MANGO));
		expect(onSelectionChange).toHaveBeenLastCalledWith([MANGO]);
		fireEvent.click(icon(container, APPLE), { shiftKey: true });
		// In the view's order, what a drag or the commands act on.
		expect(onSelectionChange).toHaveBeenLastCalledWith([APPLE, MANGO]);
	});

	it("switches with nothing selected to nothing selected", () => {
		const { container, show, onSelectionChange } = setup("icons");
		show("list");
		expect(selectedRows(container)).toEqual([]);
		show("icons");
		expect(selectedIcons(container)).toEqual([]);
		expect(onSelectionChange).not.toHaveBeenCalled();
	});

	// Development builds run a mounting view's effects twice (StrictMode):
	// the icon view's own clean-up of items no longer listed must not drop
	// the carried selection before its icons are laid out (the example app
	// lost it in Chromium and Firefox until this held).
	it("keeps it under StrictMode, both ways", () => {
		const { container, show } = setup("list", true);
		act(() => {
			fireEvent.mouseDown(row(container, APPLE));
			fireEvent.click(row(container, APPLE));
		});
		act(() => {
			fireEvent.click(row(container, ZEBRA), { shiftKey: true });
		});
		expect(selectedRows(container)).toEqual([APPLE, MANGO, ZEBRA]);
		show("icons");
		expect(selectedIcons(container)).toEqual([APPLE, MANGO, ZEBRA]);
		fireEvent.click(icon(container, MANGO), { shiftKey: true });
		show("list");
		expect(selectedRows(container)).toEqual([APPLE, ZEBRA]);
	});

	it("keeps a reveal given as the icon view mounts, under StrictMode", () => {
		render(
			<StrictMode>
				<ClassicyAppManagerProvider>
					<ClassicyFileBrowser
						fs={makeFs()}
						path="Documents"
						appId="Finder.app"
						display="icons"
						reveal={{ paths: [MANGO], key: 1 }}
					/>
				</ClassicyAppManagerProvider>
			</StrictMode>,
		);
		expect(selectedIcons(document.body)).toEqual([MANGO]);
	});
});
