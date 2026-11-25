// A document an application cannot read, handed to it by the Easy Open
// dialog (the feature-review integration's finder fix round, findings 8 and
// 27, C6): Users:Shared holds "File Contents", which is not a movie, a
// picture, a PDF or a stack. Movie Player and Picture Viewer raised an
// unhandled rejection and showed an empty window; HyperCard showed the
// browser's exception text in the Finder's alert, the Finder in front. Mac
// OS 8.1's application chosen came forward and reported the failure in its
// own alert. Now each says "The document “Shared” could not be opened." in
// its own stop alert, in front, with no window left for the document.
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
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";

vi.mock("howler", () => ({
	Howl: class {
		play = vi.fn();
		stop = vi.fn();
		volume = vi.fn();
		unload = vi.fn();
		playing = vi.fn().mockReturnValue(false);
	},
}));

const SHARED = "Macintosh HD:Users:Shared";

const rejections: unknown[] = [];
const onRejection = (reason: unknown) => rejections.push(reason);
beforeEach(() => {
	localStorage.clear();
	rejections.length = 0;
	process.on("unhandledRejection", onRejection);
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});
afterEach(() => {
	process.off("unhandledRejection", onRejection);
	cleanup();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const applications = () => useAppManager.getState().System.Manager.Applications;
const dialog = () =>
	screen.queryByRole("dialog", {
		name: /Could not find the application program/,
	});

describe("a document the application chosen cannot read", {
	timeout: 60_000,
}, () => {
	it.each([
		["Movie Player", "MoviePlayer.app"],
		["Picture Viewer", "PictureViewer.app"],
		["PDF Viewer", "PDFViewer.app"],
		["HyperCard", "HyperCard.app"],
	])("%s says so in its own alert, in front", async (label, appId) => {
		render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop controlStrip={false} />
			</ClassicyAppManagerProvider>,
		);
		act(() => {
			dispatch({
				type: "ClassicyAppFinderOpenFile",
				file: new ClassicyFileSystem().resolve(SHARED),
				path: SHARED,
			});
		});
		await waitFor(() => expect(dialog()).toBeTruthy());
		const row = Array.from(
			(dialog() as HTMLElement).querySelectorAll<HTMLElement>(
				'[role="option"]',
			),
		).find((o) => o.textContent === label) as HTMLElement;
		fireEvent.click(row);
		const open = within(dialog() as HTMLElement).getByRole("button", {
			name: "Open",
		});
		fireEvent.mouseDown(open);
		fireEvent.mouseUp(open);
		fireEvent.click(open, { detail: 1 });

		const alerts = await screen.findAllByRole("alertdialog", undefined, {
			timeout: 20_000,
		});
		expect(alerts).toHaveLength(1);
		expect(alerts[0].textContent).toContain(
			"The document “Shared” could not be opened.",
		);
		expect(alerts[0].textContent).not.toMatch(/atob|invalid|character/i);
		expect(alerts[0].closest(".classicyWindow")?.id).toContain(appId);
		await waitFor(() => expect(applications().focusedAppId).toBe(appId));
		expect(
			useAppManager.getState().System.Manager.Desktop.errorDialog ?? null,
		).toBeNull();
		// No window is left for the document.
		await waitFor(() =>
			expect(
				Object.values(applications().apps[appId]?.windows ?? {}).filter(
					(w) => !w.closed && w.id.includes(SHARED),
				),
			).toEqual([]),
		);
		fireEvent.click(within(alerts[0]).getByRole("button", { name: "OK" }));
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(rejections).toEqual([]);
	});
});
