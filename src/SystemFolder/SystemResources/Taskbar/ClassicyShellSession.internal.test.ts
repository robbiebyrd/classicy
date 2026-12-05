import { afterEach, describe, expect, it, vi } from "vitest";

// A mutable fake store and quit function, so a test can have an app open
// mid-close (while a quit guard is "awaiting") and check it is still closed.
const state = {
	apps: {} as Record<
		string,
		{ id: string; open: boolean; extension?: boolean }
	>,
};
const flush = vi.fn();
const quit = vi.fn<(id: string) => Promise<boolean>>();

vi.mock(
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils",
	() => ({
		useAppManager: {
			getState: () => ({ System: { Manager: { Applications: state } } }),
		},
		flushAppManagerPersistence: () => flush(),
	}),
);
vi.mock("@/SystemFolder/SystemResources/App/ClassicyAppQuit", () => ({
	requestClassicyAppQuit: (id: string) => quit(id),
}));

import { closeClassicySessionPrograms } from "@/SystemFolder/SystemResources/Taskbar/ClassicyShellSession.internal";

afterEach(() => {
	state.apps = {};
	flush.mockReset();
	quit.mockReset();
});

const app = (id: string, extra: Record<string, unknown> = {}) => ({
	id,
	open: true,
	...extra,
});

describe("closeClassicySessionPrograms", () => {
	it("quits every open program but the Finder and extensions, then flushes", async () => {
		state.apps = {
			"Finder.app": app("Finder.app"),
			"SimpleText.app": app("SimpleText.app"),
			"ScreenSaver.app": app("ScreenSaver.app", { extension: true }),
			"Calculator.app": app("Calculator.app"),
		};
		quit.mockImplementation(async (id) => {
			state.apps[id].open = false;
			return true;
		});
		expect(await closeClassicySessionPrograms()).toBe(true);
		const quit_ids = quit.mock.calls.map((c) => c[0]).sort();
		expect(quit_ids).toEqual(["Calculator.app", "SimpleText.app"]);
		expect(flush).toHaveBeenCalledTimes(1);
	});

	it("also closes a program that opens while an earlier quit guard is awaiting", async () => {
		state.apps = { "SimpleText.app": app("SimpleText.app") };
		quit.mockImplementation(async (id) => {
			state.apps[id].open = false;
			// A new program opens during this guard's await.
			if (id === "SimpleText.app")
				state.apps["Calculator.app"] = app("Calculator.app");
			return true;
		});
		expect(await closeClassicySessionPrograms()).toBe(true);
		expect(quit.mock.calls.map((c) => c[0]).sort()).toEqual([
			"Calculator.app",
			"SimpleText.app",
		]);
	});

	it("stops and reports false when a guard refuses, without flushing", async () => {
		state.apps = {
			"SimpleText.app": app("SimpleText.app"),
			"Calculator.app": app("Calculator.app"),
		};
		quit.mockResolvedValue(false);
		expect(await closeClassicySessionPrograms()).toBe(false);
		expect(quit).toHaveBeenCalledTimes(1);
		expect(flush).not.toHaveBeenCalled();
	});
});
