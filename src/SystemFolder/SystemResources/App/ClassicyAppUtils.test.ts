import { produce } from "immer";
import { describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { registerClassicyAppQuitGuard } from "@/SystemFolder/SystemResources/App/ClassicyAppQuit";
import {
	closeAllWindowsMenuItemHelper,
	closeWindowMenuItemHelper,
	quitAppHelper,
	quitMenuItemHelper,
} from "@/SystemFolder/SystemResources/App/ClassicyAppUtils";
import { runMenuItemAction } from "@/SystemFolder/SystemResources/Menu/ClassicyKeyboardShortcut";

describe("quitAppHelper", () => {
	it("returns the ClassicyAppClose event type", () => {
		const result = quitAppHelper("my-app", "My App", "icon.png");
		expect(result.type).toBe("ClassicyAppClose");
	});

	it("carries the app id in the payload", () => {
		const result = quitAppHelper("my-app", "My App", "icon.png");
		expect(result.app.id).toBe("my-app");
	});

	it("carries the app title in the payload", () => {
		const result = quitAppHelper("my-app", "My App", "icon.png");
		expect(result.app.title).toBe("My App");
	});

	it("carries the app icon in the payload", () => {
		const result = quitAppHelper("my-app", "My App", "icon.png");
		expect(result.app.icon).toBe("icon.png");
	});

	it("produces different payloads for different inputs", () => {
		const a = quitAppHelper("app-a", "App A", "a.png");
		const b = quitAppHelper("app-b", "App B", "b.png");
		expect(a.app.id).not.toBe(b.app.id);
		expect(a.app.title).not.toBe(b.app.title);
		expect(a.app.icon).not.toBe(b.app.icon);
	});
});

describe("quitMenuItemHelper", () => {
	it("builds the menu item id as appId + '_quit'", () => {
		const result = quitMenuItemHelper("my-app", "My App", "icon.png");
		expect(result.id).toBe("my-app_quit");
	});

	it("sets the title to 'Quit'", () => {
		const result = quitMenuItemHelper("my-app", "My App", "icon.png");
		expect(result.title).toBe("Quit");
	});

	it("carries no ClassicyAppClose event, which would skip the quit guard", () => {
		const result = quitMenuItemHelper("my-app", "My App", "icon.png");
		expect(result.event).toBeUndefined();
		expect(result.eventData).toBeUndefined();
		expect(typeof result.onClickFunc).toBe("function");
	});

	it("runs the app's quit guard: a refusal keeps the app open, a yes quits it", async () => {
		useAppManager.setState(
			produce(DefaultAppManagerState, (draft) => {
				draft.System.Manager.Applications.apps["Guarded.app"] = {
					id: "Guarded.app",
					name: "Guarded",
					icon: "",
					windows: {},
					open: true,
					data: {},
				};
			}),
			true,
		);
		const isOpen = () =>
			useAppManager.getState().System.Manager.Applications.apps["Guarded.app"]
				?.open;
		let answer = false;
		const guard = vi.fn(() => answer);
		const off = registerClassicyAppQuitGuard("Guarded.app", guard);
		try {
			const item = quitMenuItemHelper("Guarded.app", "Guarded", "");
			// As a menu click and a keyboard equivalent run it.
			runMenuItemAction(item, dispatch);
			await vi.waitFor(() => expect(guard).toHaveBeenCalledTimes(1));
			await Promise.resolve();
			expect(isOpen()).toBe(true);
			answer = true;
			item.onClickFunc?.();
			await vi.waitFor(() => expect(isOpen()).toBe(false));
			expect(guard).toHaveBeenCalledTimes(2);
		} finally {
			off();
		}
	});

	it("keeps the access key it is given, and none when omitted", () => {
		expect(quitMenuItemHelper("a", "A", "", "").accessKey).toBe("");
		expect("accessKey" in quitMenuItemHelper("a", "A", "")).toBe(false);
	});
});

describe("closeWindowMenuItemHelper", () => {
	it("uses the given id", () => {
		const onClickFunc = () => {};
		const result = closeWindowMenuItemHelper("my-app_win-1_close", onClickFunc);
		expect(result.id).toBe("my-app_win-1_close");
	});

	it("sets the title to 'Close Window'", () => {
		const result = closeWindowMenuItemHelper("id", () => {});
		expect(result.title).toBe("Close Window");
	});

	it("wires onClickFunc to the given callback", () => {
		let called = false;
		const result = closeWindowMenuItemHelper("id", () => {
			called = true;
		});
		result.onClickFunc?.();
		expect(called).toBe(true);
	});
});

describe("closeAllWindowsMenuItemHelper", () => {
	it("uses the given id", () => {
		const result = closeAllWindowsMenuItemHelper("my-app_close_all", () => {});
		expect(result.id).toBe("my-app_close_all");
	});

	it("sets the title to 'Close All Windows'", () => {
		const result = closeAllWindowsMenuItemHelper("id", () => {});
		expect(result.title).toBe("Close All Windows");
	});

	it("wires onClickFunc to the given callback", () => {
		let called = false;
		const result = closeAllWindowsMenuItemHelper("id", () => {
			called = true;
		});
		result.onClickFunc?.();
		expect(called).toBe(true);
	});
});

// The remaining chapters' audit's 4.12 (WIG Appendix B Table B.5): the
// helpers carry the access key a bundled app passes, and none otherwise.
describe("the helpers' access keys", () => {
	it("carry the key given, an empty one included, and no key when given none", () => {
		expect(
			quitMenuItemHelper("my-app", "My App", "icon.png", ""),
		).toMatchObject({ accessKey: "" });
		expect(
			"accessKey" in quitMenuItemHelper("my-app", "My App", "icon.png"),
		).toBe(false);
		expect(
			"accessKey" in
				quitMenuItemHelper("my-app", "My App", "icon.png", undefined),
		).toBe(false);
		expect(closeWindowMenuItemHelper("w", () => {}, "c").accessKey).toBe("c");
		expect("accessKey" in closeWindowMenuItemHelper("w", () => {})).toBe(false);
		expect(closeAllWindowsMenuItemHelper("w", () => {}, "a").accessKey).toBe(
			"a",
		);
		expect("accessKey" in closeAllWindowsMenuItemHelper("w", () => {})).toBe(
			false,
		);
	});
});
