// The Mac OS Easy Open control panel beside Date & Time, with no Finder
// data, and its "Auto pick if only 1 choice" box (finder round 4: round 3's
// findings 2, 9 and 13's E21).
import "@/__tests__/withPlatinum";
import {
	act,
	cleanup,
	fireEvent,
	render,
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
import {
	EASY_OPEN_APP_ID,
	EASY_OPEN_APP_NAME,
} from "@/SystemFolder/ControlPanels/EasyOpen/ClassicyEasyOpenManifest";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicyEasyOpen } from "./ClassicyEasyOpen";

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

const state = () => useAppManager.getState().System.Manager;
const finderData = () =>
	(state().Applications.apps["Finder.app"]?.data ?? {}) as Record<
		string,
		unknown
	>;

const openApp = (id: string, name: string) =>
	act(() => {
		dispatch({ type: "ClassicyAppOpen", app: { id, name, icon: "" } });
	});

const windowOf = async (contentSelector: string) =>
	await waitFor(() => {
		const win = document
			.querySelector(contentSelector)
			?.closest<HTMLElement>(".classicyWindow");
		expect(win).toBeTruthy();
		return win as HTMLElement;
	});

/** The text label of a radio named `name` in `win`. */
const radioLabel = (win: HTMLElement, name: string) =>
	Array.from(win.querySelectorAll<HTMLLabelElement>("label")).find(
		(l) =>
			l.textContent?.trim() === name &&
			(l.control as HTMLInputElement | null)?.type === "radio",
	) as HTMLLabelElement;

describe("Easy Open's and Date & Time's On / Off radios", {
	timeout: 60_000,
}, () => {
	it("are each panel's own: a click on one panel's Off label sets that panel alone", async () => {
		render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop controlStrip={false} />
			</ClassicyAppManagerProvider>,
		);
		openApp("DateAndTimeManager.app", "Date and Time Manager");
		const dateTime = await windowOf(".classicyDateAndTimeManagerContent");
		openApp(EASY_OPEN_APP_ID, EASY_OPEN_APP_NAME);
		const easyOpen = await windowOf(".classicyEasyOpen");

		// No two elements share an id.
		const ids = Array.from(document.querySelectorAll("[id]"), (e) => e.id);
		expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);

		fireEvent.click(radioLabel(easyOpen, "Off"));
		expect(finderData().openWithTranslation).toBe(false);
		expect(state().DateAndTime.show).toBe(true);
		expect(
			(within(easyOpen).getByRole("radio", { name: "Off" }) as HTMLInputElement)
				.checked,
		).toBe(true);

		fireEvent.click(radioLabel(dateTime, "Off"));
		expect(state().DateAndTime.show).toBe(false);
		expect(finderData().openWithTranslation).toBe(false);

		fireEvent.click(radioLabel(easyOpen, "On"));
		expect(finderData().openWithTranslation).toBe(true);
		expect(state().DateAndTime.show).toBe(false);
	});
});

describe("the Easy Open panel", () => {
	it("draws with no Finder data, without looping the store", () => {
		const errors = vi.spyOn(console, "error").mockImplementation(() => {});
		act(() => {
			const s = structuredClone(DefaultAppManagerState);
			const finder = s.System.Manager.Applications.apps["Finder.app"];
			(finder as { data: unknown }).data = null;
			useAppManager.setState(s, true);
		});
		openApp(EASY_OPEN_APP_ID, EASY_OPEN_APP_NAME);
		const { container } = render(<ClassicyEasyOpen />);
		const win = container.querySelector(".classicyEasyOpen") as HTMLElement;
		expect(win).toBeTruthy();
		expect(
			(within(win).getByRole("radio", { name: "On" }) as HTMLInputElement)
				.checked,
		).toBe(true);
		expect(
			errors.mock.calls.some((c) =>
				/getSnapshot|Maximum update/.test(String(c[0])),
			),
		).toBe(false);
		errors.mockRestore();
	});

	it("turns 'Auto pick if only 1 choice' off and on", () => {
		openApp(EASY_OPEN_APP_ID, EASY_OPEN_APP_NAME);
		const { container } = render(<ClassicyEasyOpen />);
		const box = within(container).getByRole("checkbox", {
			name: "Auto pick if only 1 choice",
		}) as HTMLInputElement;
		expect(box.checked).toBe(true);
		fireEvent.click(box);
		expect(finderData().openWithAutoPick).toBe(false);
		expect(box.checked).toBe(false);
		fireEvent.click(box);
		expect(finderData().openWithAutoPick).toBe(true);
	});
});
