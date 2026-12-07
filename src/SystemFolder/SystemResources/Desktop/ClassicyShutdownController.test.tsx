import { produce } from "immer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/__tests__/withPlatinum";
import { fireEvent, render, screen, waitFor } from "@/__tests__/test-utils";
import {
	registerTestTaskbarPackage,
	TEST_MINIMIZE_LAYOUT,
	TEST_MINIMIZE_PACKAGE_ID,
} from "@/__tests__/testTaskbarPackage";
import { unregisterClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackage";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { registerClassicyAppQuitGuard } from "@/SystemFolder/SystemResources/App/ClassicyAppQuit";
import {
	CLASSICY_MAC_SAFE_TO_SWITCH_OFF,
	ClassicyShutdownController,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyShutdownController";
import { startClassicyFreshSession } from "@/SystemFolder/SystemResources/Taskbar/ClassicyShellSession.internal";

// Keep the real closeClassicySessionPrograms (it runs the quit guards); only
// stub the reload, which jsdom cannot do.
vi.mock(
	"@/SystemFolder/SystemResources/Taskbar/ClassicyShellSession.internal",
	async (importOriginal) => {
		const actual =
			await importOriginal<
				typeof import("@/SystemFolder/SystemResources/Taskbar/ClassicyShellSession.internal")
			>();
		return { ...actual, startClassicyFreshSession: vi.fn() };
	},
);

const freshSession = vi.mocked(startClassicyFreshSession);
const apps = () => useAppManager.getState().System.Manager.Applications.apps;
const desktop = () => useAppManager.getState().System.Manager.Desktop;

const withOpenApp = (id: string) =>
	useAppManager.setState(
		produce(structuredClone(DefaultAppManagerState), (draft) => {
			draft.System.Manager.Applications.apps[id] = {
				id,
				name: id,
				icon: "",
				windows: {},
				open: true,
			};
			draft.System.Manager.Applications.apps["Finder.app"].open = true;
		}),
		true,
	);

beforeEach(() => {
	freshSession.mockClear();
	useAppManager.setState(structuredClone(DefaultAppManagerState), true);
});

afterEach(() => {
	dispatch({ type: "ClassicyDesktopClearSessionEndRequest" });
	vi.restoreAllMocks();
});

describe("ClassicyShutdownController", () => {
	it("restart: closes the programs, then starts a fresh restart session", async () => {
		withOpenApp("A.app");
		render(<ClassicyShutdownController />);
		dispatch({ type: "ClassicyDesktopEndSession", end: "restart" });
		await waitFor(() => expect(freshSession).toHaveBeenCalledWith("restart"));
		expect(apps()["A.app"].open).toBe(false);
		expect(apps()["Finder.app"].open).toBe(true);
	});

	it("shut down: shows the safe-to-switch-off screen, then a key powers on into a fresh session", async () => {
		withOpenApp("A.app");
		render(<ClassicyShutdownController />);
		dispatch({ type: "ClassicyDesktopEndSession", end: "shutDown" });
		await waitFor(() =>
			expect(
				screen.getByText(CLASSICY_MAC_SAFE_TO_SWITCH_OFF),
			).toBeInTheDocument(),
		);
		// The program was closed before the screen appeared, not skipped.
		expect(apps()["A.app"].open).toBe(false);
		// The screen is up; nothing has reloaded yet.
		expect(freshSession).not.toHaveBeenCalled();
		fireEvent.keyDown(document.body, { key: "a" });
		expect(freshSession).toHaveBeenCalledWith("restart");
	});

	it("stops when a program's quit guard refuses, leaving the session alone", async () => {
		withOpenApp("A.app");
		const guard = vi.fn(() => false);
		const unregister = registerClassicyAppQuitGuard("A.app", guard);
		render(<ClassicyShutdownController />);
		dispatch({ type: "ClassicyDesktopEndSession", end: "restart" });
		await waitFor(() => expect(desktop().sessionEndRequest).toBeFalsy());
		unregister();
		// The guard actually ran (the close was attempted), and its refusal is
		// what stopped the session end — not the controller skipping the close.
		expect(guard).toHaveBeenCalled();
		expect(freshSession).not.toHaveBeenCalled();
		expect(apps()["A.app"].open).toBe(true);
		expect(
			screen.queryByText(CLASSICY_MAC_SAFE_TO_SWITCH_OFF),
		).not.toBeInTheDocument();
	});

	it("ignores the request under a package with a taskbar (Windows 98 shuts down from its Start menu)", () => {
		registerTestTaskbarPackage(TEST_MINIMIZE_LAYOUT, TEST_MINIMIZE_PACKAGE_ID);
		try {
			dispatch({
				type: "ClassicyDesktopChangeAppearancePackage",
				packageId: TEST_MINIMIZE_PACKAGE_ID,
			});
			dispatch({ type: "ClassicyDesktopEndSession", end: "restart" });
			// The reducer never recorded the request, so no controller could act.
			expect(desktop().sessionEndRequest ?? null).toBeNull();
			expect(desktop().sessionEndRequestId ?? 0).toBe(0);
		} finally {
			unregisterClassicyAppearancePackage(TEST_MINIMIZE_PACKAGE_ID);
		}
	});
});
