// A Finder window's list columns as Mac OS 8.5 keeps them (finder round 4,
// the 8.5 audit's F6 and F8): the order and widths the user leaves, per
// window, kept in the Finder's data and handed back to the list; View ▸
// Reset Column Positions, always in the menu and dimmed in icon view, asks
// with 8.5's movable caution alert (Cancel, Reset the default) and puts the
// default layout back; the layout follows a moved folder.
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	dispatch,
	sanitizeStateForPersistence,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import type { FinderData } from "@/SystemFolder/Finder/FinderContext";
import type { ClassicyFileBrowserListColumnLayout } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserViewTable";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import type { ClassicyTableColumnLayout } from "@/SystemFolder/SystemResources/Table/ClassicyTable";

const capturedMenuByWindow: Record<string, ClassicyMenuItem[] | undefined> = {};
const captured: Record<
	string,
	| {
			layout?: ClassicyFileBrowserListColumnLayout;
			onChange?: (layout: ClassicyTableColumnLayout) => void;
	  }
	| undefined
> = {};

vi.mock("@/SystemFolder/SystemResources/Window/ClassicyWindow", () => ({
	ClassicyWindow: ({
		id,
		appMenu,
		children,
	}: {
		id: string;
		appMenu?: ClassicyMenuItem[];
		children?: ReactNode;
	}) => {
		capturedMenuByWindow[id] = appMenu;
		return <div data-testid={`classicy-window-${id}`}>{children}</div>;
	},
}));

vi.mock("@/SystemFolder/SystemResources/File/ClassicyFileBrowser", () => ({
	ClassicyFileBrowser: ({
		path,
		listColumnLayout,
		onListColumnLayoutChange,
	}: {
		path: string;
		listColumnLayout?: ClassicyFileBrowserListColumnLayout;
		onListColumnLayoutChange?: (layout: ClassicyTableColumnLayout) => void;
	}) => {
		captured[path] = {
			layout: listColumnLayout,
			onChange: onListColumnLayoutChange,
		};
		return <div data-testid={`classicy-file-browser-${path}`} />;
	},
}));

import { Finder } from "./Finder";

const DOCUMENTS = "Macintosh HD:Documents";
const LAYOUT = {
	order: ["_name", "_type", "_modifiedOn", "_size"],
	widths: { _name: 215, _modifiedOn: 138, _size: 66, _type: 170 },
};

const finderData = (): FinderData =>
	(useAppManager.getState().System.Manager.Applications.apps["Finder.app"]
		?.data ?? {}) as FinderData;
const viewItem = (title: string) =>
	capturedMenuByWindow[DOCUMENTS]
		?.find((m) => m.title === "View")
		?.menuChildren?.find((m) => m.title === title);

afterEach(() => {
	cleanup();
	for (const key of Object.keys(capturedMenuByWindow))
		delete capturedMenuByWindow[key];
	for (const key of Object.keys(captured)) delete captured[key];
	dispatch({ type: "ClassicyAppFinderResetFolderColumns", path: DOCUMENTS });
	dispatch({
		type: "ClassicyAppFinderSetFolderView",
		path: DOCUMENTS,
		viewType: "list",
	});
	dispatch({ type: "ClassicyAppFinderCloseFolder", path: DOCUMENTS });
});

const openDocuments = async () => {
	dispatch({ type: "ClassicyAppFinderOpenFolder", path: DOCUMENTS });
	render(<Finder />);
	await waitFor(() => expect(captured[DOCUMENTS]?.onChange).toBeDefined());
};

describe("a Finder window's list columns", () => {
	it("keeps the order and widths the user leaves, and hands them back to the list", async () => {
		await openDocuments();
		expect(captured[DOCUMENTS]?.layout).toBeUndefined();
		act(() => captured[DOCUMENTS]?.onChange?.(LAYOUT));
		expect(finderData().folderColumns?.[DOCUMENTS]).toEqual(LAYOUT);
		await waitFor(() => expect(captured[DOCUMENTS]?.layout).toEqual(LAYOUT));
		// Kept with the desktop.
		const saved = sanitizeStateForPersistence(useAppManager.getState());
		expect(
			(saved.System.Manager.Applications.apps["Finder.app"].data as FinderData)
				.folderColumns?.[DOCUMENTS],
		).toEqual(LAYOUT);
	});

	it("refuses a layout that is not one", () => {
		dispatch({
			type: "ClassicyAppFinderSetFolderColumns",
			path: DOCUMENTS,
			widths: { _name: -4 },
		});
		expect(finderData().folderColumns?.[DOCUMENTS]).toBeUndefined();
	});

	it("follows a folder moved elsewhere", () => {
		dispatch({
			type: "ClassicyAppFinderSetFolderColumns",
			path: DOCUMENTS,
			...LAYOUT,
		});
		dispatch({
			type: "ClassicyAppFinderPathsMoved",
			moves: [{ from: DOCUMENTS, to: "Macintosh HD:Papers" }],
		});
		expect(finderData().folderColumns?.["Macintosh HD:Papers"]).toEqual(LAYOUT);
		expect(finderData().folderColumns?.[DOCUMENTS]).toBeUndefined();
		dispatch({
			type: "ClassicyAppFinderResetFolderColumns",
			path: "Macintosh HD:Papers",
		});
	});
});

describe("View ▸ Reset Column Positions", () => {
	it("is after the view items, dimmed in icon view", async () => {
		await openDocuments();
		const titles = capturedMenuByWindow[DOCUMENTS]
			?.find((m) => m.title === "View")
			?.menuChildren?.map((m) => m.title ?? m.id);
		expect(titles).toEqual([
			"View as Icons",
			"View as List",
			"spacer",
			"Reset Column Positions",
		]);
		expect(viewItem("Reset Column Positions")?.disabled).toBe(false);
		act(() =>
			dispatch({
				type: "ClassicyAppFinderSetFolderView",
				path: DOCUMENTS,
				viewType: "icons",
			}),
		);
		await waitFor(() =>
			expect(viewItem("Reset Column Positions")?.disabled).toBe(true),
		);
	});

	it("asks with 8.5's caution alert; Cancel keeps the layout, Reset puts the default back", async () => {
		await openDocuments();
		act(() => captured[DOCUMENTS]?.onChange?.(LAYOUT));
		act(() => viewItem("Reset Column Positions")?.onClickFunc?.());
		const alert = await screen.findByRole("alertdialog", {
			name: "Are you sure you want to reset the column order and width settings of the window “Documents” to the original layout?",
		});
		const reset = screen.getByRole("button", { name: "Reset" });
		expect(reset.classList.contains("default")).toBe(true);
		act(() => screen.getByRole("button", { name: "Cancel" }).click());
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(alert).toBeTruthy();
		expect(finderData().folderColumns?.[DOCUMENTS]).toEqual(LAYOUT);
		act(() => viewItem("Reset Column Positions")?.onClickFunc?.());
		await screen.findByRole("alertdialog");
		act(() => screen.getByRole("button", { name: "Reset" }).click());
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(finderData().folderColumns?.[DOCUMENTS]).toBeUndefined();
		await waitFor(() => expect(captured[DOCUMENTS]?.layout).toBeUndefined());
	});
});
