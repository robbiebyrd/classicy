import { act, cleanup, render, waitFor } from "@testing-library/react";
import { type ComponentProps, createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { activateTestWindowsKeysPackage } from "@/__tests__/testWindowsKeysPackage";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/ClassicyAppearanceDefaults";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import type { FinderData } from "@/SystemFolder/Finder/FinderContext";

type WindowProps = ComponentProps<
	typeof import("@/SystemFolder/SystemResources/Window/ClassicyWindow").ClassicyWindow
>;

// The real window, its props kept by its id: the drag that asks for another
// kind is ClassicyWindow's own and is tested there, so the tests here call
// the handler the Finder passes.
const propsByWindow: Record<string, WindowProps | undefined> = {};

vi.mock(
	"@/SystemFolder/SystemResources/Window/ClassicyWindow",
	async (importOriginal) => {
		const actual =
			await importOriginal<
				typeof import("@/SystemFolder/SystemResources/Window/ClassicyWindow")
			>();
		return {
			...actual,
			ClassicyWindow: (props: WindowProps) => {
				propsByWindow[props.id] = props;
				return createElement(actual.ClassicyWindow, props);
			},
		};
	},
);

vi.mock("@/SystemFolder/SystemResources/File/ClassicyFileBrowser", () => ({
	ClassicyFileBrowser: () => null,
}));

import { Finder } from "./Finder";

const DOCUMENTS_PATH = "Macintosh HD:Documents";

const setPopup = (popup: boolean) =>
	act(() =>
		dispatch({
			type: "ClassicyAppFinderSetFolderPopup",
			path: DOCUMENTS_PATH,
			popup,
		}),
	);

const folderPopups = () =>
	(
		useAppManager.getState().System.Manager.Applications.apps["Finder.app"]
			?.data as FinderData | undefined
	)?.folderPopups;

/** A Mac layout whose package draws pop-up windows. */
const activatePopupLayout = () =>
	activateTestWindowsKeysPackage({
		window: { ...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.window, popup: true },
		finder: undefined,
		menu: undefined,
		keyboard: undefined,
	});

const openDocuments = async () => {
	act(() =>
		dispatch({ type: "ClassicyAppFinderOpenFolder", path: DOCUMENTS_PATH }),
	);
	render(<Finder />);
	await waitFor(() => expect(propsByWindow[DOCUMENTS_PATH]).toBeDefined());
};

const windowRoot = () =>
	document.getElementById(`Finder.app_${DOCUMENTS_PATH}`) as HTMLElement;

afterEach(() => {
	setPopup(false);
	act(() =>
		dispatch({ type: "ClassicyAppFinderCloseFolder", path: DOCUMENTS_PATH }),
	);
	cleanup();
	for (const key of Object.keys(propsByWindow)) delete propsByWindow[key];
});

describe("a Finder folder's pop-up window", () => {
	it("opens a pop-up folder's window as a pop-up window", async () => {
		setPopup(true);
		const restore = activatePopupLayout();
		try {
			await openDocuments();
			expect(windowRoot()).toHaveClass("classicyWindowPopup");
			expect(windowRoot()).not.toHaveClass("classicyWindowDocument");
		} finally {
			restore();
		}
		// The default layout, whose package draws none.
		expect(windowRoot()).toHaveClass("classicyWindowDocument");
		expect(windowRoot()).not.toHaveClass("classicyWindowPopup");
	});

	it("opens any other folder's window as a document window", async () => {
		const restore = activatePopupLayout();
		try {
			await openDocuments();
			expect(windowRoot()).toHaveClass("classicyWindowDocument");
			expect(windowRoot()).not.toHaveClass("classicyWindowPopup");
		} finally {
			restore();
		}
	});

	it("stores the kind a drag asks for", async () => {
		const restore = activatePopupLayout();
		try {
			await openDocuments();
			act(() => propsByWindow[DOCUMENTS_PATH]?.onPopupChange?.(true));
			expect(folderPopups()).toEqual({ [DOCUMENTS_PATH]: true });
			expect(windowRoot()).toHaveClass("classicyWindowPopup");
			act(() => propsByWindow[DOCUMENTS_PATH]?.onPopupChange?.(false));
			expect(folderPopups()).not.toHaveProperty([DOCUMENTS_PATH]);
			expect(windowRoot()).toHaveClass("classicyWindowDocument");
		} finally {
			restore();
		}
	});
});
