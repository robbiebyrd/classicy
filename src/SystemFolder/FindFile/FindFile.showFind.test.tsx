// The Finder's File ▸ Find… (⌥F) with Find File running brings Find File
// forward with its windows in their own order, as Mac OS 8.1's ⌘F did: Items
// Found stayed in front, and active, when it was (Infinite Mac, re-review 2's
// capture `g34.png`; fix round 3 of the feature-review integration, R2-4).
// Before, the Find window was raised over Items Found.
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
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	FIND_FILE_APP_ID,
	FIND_FILE_RESULTS_WINDOW_ID,
	FIND_FILE_WINDOW_ID,
} from "@/SystemFolder/FindFile/FindFileContext";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

vi.mock("howler", () => ({
	Howl: class {
		play = vi.fn();
		stop = vi.fn();
		volume = vi.fn();
		unload = vi.fn();
		playing = vi.fn().mockReturnValue(false);
	},
}));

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

const applications = () => useAppManager.getState().System.Manager.Applications;
const findFile = () => applications().apps[FIND_FILE_APP_ID];

/** The item titled `title` in the menu bar's current app menu. */
const menuItem = (title: string): ClassicyMenuItem => {
	const walk = (
		items: ClassicyMenuItem[] = [],
	): ClassicyMenuItem | undefined => {
		for (const item of items) {
			if (item.title === title) return item;
			const found = walk(item.menuChildren);
			if (found) return found;
		}
		return undefined;
	};
	const item = walk(useAppManager.getState().System.Manager.Desktop.appMenu);
	if (!item) throw new Error(`No menu item ${title}`);
	return item;
};

const domWindow = (id: string) =>
	document.getElementById(`${FIND_FILE_APP_ID}_${id}`) ??
	document.querySelector<HTMLElement>(`[id$="${id}"]`);
const findWindow = () =>
	screen
		.queryAllByText("Find items")[0]
		?.closest<HTMLElement>(".classicyWindow");
const resultsWindow = () =>
	screen.queryByText("Items Found")?.closest<HTMLElement>(".classicyWindow");

const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop controlStrip={false} />
		</ClassicyAppManagerProvider>,
	);

/** Find File searched "read me": Items Found in front, active. */
const searched = async () => {
	act(() => {
		dispatch({ type: "ClassicyAppFindFileShowFind" });
	});
	await waitFor(() => expect(findWindow()).toBeTruthy());
	fireEvent.change(
		document.getElementById("classicy-find-file-row-0-value") as HTMLElement,
		{ target: { value: "read me" } },
	);
	fireEvent.click(
		within(findWindow() as HTMLElement).getByRole("button", { name: "Find" }),
	);
	await waitFor(() => expect(resultsWindow()).toBeTruthy());
	expect(getAppWindow(findFile(), FIND_FILE_RESULTS_WINDOW_ID)?.focused).toBe(
		true,
	);
};

/** The Finder in front, its startup disk's window active. */
const finderForward = async () => {
	act(() => {
		dispatch({
			type: "ClassicyAppFinderOpenFolder",
			path: "Macintosh HD",
			focus: true,
		});
	});
	await waitFor(() =>
		expect(
			getAppWindow(applications().apps["Finder.app"], "Macintosh HD")?.focused,
		).toBe(true),
	);
	expect(applications().focusedAppId).toBe("Finder.app");
};

const findAgain = () =>
	act(() => {
		menuItem("Find…").onClickFunc?.();
	});

describe("the Finder's Find… with Find File running", {
	timeout: 30_000,
}, () => {
	it("brings Find File forward with Items Found still in front", async () => {
		renderDesktop();
		await searched();
		await finderForward();
		expect(menuItem("Find…").keyboardShortcut).toBe("⌥F");
		findAgain();
		expect(applications().focusedAppId).toBe(FIND_FILE_APP_ID);
		const app = findFile();
		expect(getAppWindow(app, FIND_FILE_RESULTS_WINDOW_ID)?.focused).toBe(true);
		expect(getAppWindow(app, FIND_FILE_WINDOW_ID)?.focused).toBe(false);
		expect(getAppWindow(app, FIND_FILE_WINDOW_ID)?.closed).not.toBe(true);
		await waitFor(() =>
			expect(resultsWindow()?.classList.contains("active")).toBe(true),
		);
		// The Find window comes forward with its application, behind Items Found.
		expect(findWindow()?.classList.contains("active")).toBe(false);
		expect(findWindow()?.classList.contains("classicyWindowActiveApp")).toBe(
			true,
		);
		expect(domWindow(FIND_FILE_WINDOW_ID)).toBeTruthy();
	});

	it("brings the Find window forward when it was in front", async () => {
		renderDesktop();
		await searched();
		act(() => {
			dispatch({
				type: "ClassicyWindowFocus",
				app: { id: FIND_FILE_APP_ID },
				window: { id: FIND_FILE_WINDOW_ID },
			});
		});
		await finderForward();
		findAgain();
		expect(applications().focusedAppId).toBe(FIND_FILE_APP_ID);
		expect(getAppWindow(findFile(), FIND_FILE_WINDOW_ID)?.focused).toBe(true);
		expect(getAppWindow(findFile(), FIND_FILE_RESULTS_WINDOW_ID)?.focused).toBe(
			false,
		);
	});

	it("leaves a closed Find window closed while Items Found is open", async () => {
		// 8.1: the Find window closed by its close box, the Finder's Find…
		// brought Find File forward with Items Found alone (Infinite Mac,
		// fix round 3).
		renderDesktop();
		await searched();
		act(() => {
			dispatch({
				type: "ClassicyWindowFocus",
				app: { id: FIND_FILE_APP_ID },
				window: { id: FIND_FILE_WINDOW_ID },
			});
		});
		act(() => {
			menuItem("Close Window").onClickFunc?.();
		});
		await waitFor(() => expect(findWindow()).toBeFalsy());
		await finderForward();
		findAgain();
		expect(applications().focusedAppId).toBe(FIND_FILE_APP_ID);
		expect(getAppWindow(findFile(), FIND_FILE_RESULTS_WINDOW_ID)?.focused).toBe(
			true,
		);
		expect(getAppWindow(findFile(), FIND_FILE_WINDOW_ID)?.closed).toBe(true);
		await waitFor(() =>
			expect(resultsWindow()?.classList.contains("active")).toBe(true),
		);
		expect(findWindow()).toBeFalsy();
	});

	it("leaves a closed Find window closed from the Apple menu too", async () => {
		// 8.1: the Apple menu's Find File, with the Find window closed and
		// Items Found open, brought Find File forward with Items Found alone
		// (Infinite Mac; the finder fix round's finding 17). The entry is a
		// plain ClassicyAppOpen, which activates a running application.
		renderDesktop();
		await searched();
		act(() => {
			dispatch({
				type: "ClassicyWindowFocus",
				app: { id: FIND_FILE_APP_ID },
				window: { id: FIND_FILE_WINDOW_ID },
			});
		});
		act(() => {
			menuItem("Close Window").onClickFunc?.();
		});
		await waitFor(() => expect(findWindow()).toBeFalsy());
		await finderForward();
		const entry = useAppManager
			.getState()
			.System.Manager.Desktop.systemMenu.find((item) =>
				item.id?.endsWith(FIND_FILE_APP_ID),
			);
		expect(entry?.event).toBe("ClassicyAppOpen");
		act(() => {
			dispatch({
				type: entry?.event as string,
				...(entry?.eventData as Record<string, unknown>),
			});
		});
		expect(applications().focusedAppId).toBe(FIND_FILE_APP_ID);
		expect(getAppWindow(findFile(), FIND_FILE_WINDOW_ID)?.closed).toBe(true);
		expect(getAppWindow(findFile(), FIND_FILE_RESULTS_WINDOW_ID)?.focused).toBe(
			true,
		);
		await waitFor(() =>
			expect(resultsWindow()?.classList.contains("active")).toBe(true),
		);
		expect(findWindow()).toBeFalsy();
	});

	it("keeps Find File's own Find… raising its Find window, reopened if closed", async () => {
		renderDesktop();
		await searched();
		// Find File in front, Items Found active: its own File ▸ Find….
		findAgain();
		expect(getAppWindow(findFile(), FIND_FILE_WINDOW_ID)?.focused).toBe(true);
		act(() => {
			menuItem("Close Window").onClickFunc?.();
		});
		await waitFor(() => expect(findWindow()).toBeFalsy());
		findAgain();
		await waitFor(() => expect(findWindow()).toBeTruthy());
		expect(getAppWindow(findFile(), FIND_FILE_WINDOW_ID)?.focused).toBe(true);
		expect(getAppWindow(findFile(), FIND_FILE_WINDOW_ID)?.closed).toBe(false);
	});

	it("opens the Find window when Find File is not running", async () => {
		renderDesktop();
		await waitFor(() => expect(menuItem("Find…")).toBeTruthy());
		findAgain();
		await waitFor(() => expect(findWindow()).toBeTruthy());
		expect(applications().focusedAppId).toBe(FIND_FILE_APP_ID);
		expect(getAppWindow(findFile(), FIND_FILE_WINDOW_ID)?.focused).toBe(true);
	});
});
