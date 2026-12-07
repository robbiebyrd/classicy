import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { produce } from "immer";
import { beforeEach, describe, expect, it } from "vitest";
import {
	type ClassicyStore,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { listAppWindows } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { MoviePlayer } from "@/SystemFolder/QuickTime/MoviePlayer/MoviePlayer";
// Side-effect import: registers classicyQuickTimeMoviePlayerEventHandler for
// ClassicyAppMoviePlayer* actions. In the real app this happens via the
// package barrel; MoviePlayer.tsx itself never imports its context module.
import "@/SystemFolder/QuickTime/MoviePlayer/MoviePlayerContext";
import { MoviePlayerAppInfo } from "@/SystemFolder/QuickTime/MoviePlayer/MoviePlayerUtils";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

function getOpenFiles(): unknown[] {
	const app =
		useAppManager.getState().System.Manager.Applications.apps[
			MoviePlayerAppInfo.id
		];
	const data = app?.data as { openFiles?: unknown[] } | undefined;
	return data?.openFiles ?? [];
}

function updateApp(
	mutator: (
		app: ClassicyStore["System"]["Manager"]["Applications"]["apps"][string],
	) => void,
) {
	act(() => {
		useAppManager.setState((state) =>
			produce(state, (draft) => {
				const app =
					draft.System.Manager.Applications.apps[MoviePlayerAppInfo.id];
				if (app) mutator(app);
			}),
		);
	});
}

describe("MoviePlayer — demo auto-load", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("auto-loads the demo video the first time the app opens with no files already open", async () => {
		render(<MoviePlayer />);
		expect(getOpenFiles()).toHaveLength(0);
		await waitFor(() =>
			expect(
				useAppManager.getState().System.Manager.Applications.apps[
					MoviePlayerAppInfo.id
				],
			).toBeDefined(),
		);

		updateApp((app) => {
			app.open = true;
		});

		await waitFor(() => expect(getOpenFiles()).toHaveLength(1));
	});

	it("does not reload the demo after the user closes all open windows", async () => {
		render(<MoviePlayer />);

		updateApp((app) => {
			app.open = true;
		});
		await waitFor(() => expect(getOpenFiles()).toHaveLength(1));

		updateApp((app) => {
			app.data = { openFiles: [] };
		});

		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(getOpenFiles()).toHaveLength(0);
	});

	it("does not auto-load the demo if files are already open when the app first opens", async () => {
		render(<MoviePlayer />);

		updateApp((app) => {
			app.open = true;
			app.data = { openFiles: ["Macintosh HD:Videos:existing.mp4"] };
		});

		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(getOpenFiles()).toEqual(["Macintosh HD:Videos:existing.mp4"]);
	});
});

describe("MoviePlayer — document window survives unmount", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});

	// Regression for the modal={true} mislabeling: MoviePlayer document windows
	// are resizable/zoomable/draggable with persisted geometry, not dialogs.
	// ClassicyWindow dispatches ClassicyWindowDestroy on unmount for modal
	// windows only, so a document window's store record (and its resized/moved
	// geometry) must still be present in the store after the component
	// unmounts — quitting the app or closing the app's other windows must not
	// wipe it.
	it("keeps the window's store record after the app component unmounts", async () => {
		const { unmount } = render(<MoviePlayer />);

		updateApp((app) => {
			app.open = true;
			app.data = { openFiles: ["Macintosh HD:Videos:existing.mp4"] };
		});

		let windowId: string | undefined;
		await waitFor(() => {
			const app =
				useAppManager.getState().System.Manager.Applications.apps[
					MoviePlayerAppInfo.id
				];
			windowId = listAppWindows(app).find((w) =>
				w.id.includes("MoviePlayer"),
			)?.id;
			expect(windowId).toBeDefined();
		});

		unmount();

		const app =
			useAppManager.getState().System.Manager.Applications.apps[
				MoviePlayerAppInfo.id
			];
		expect(listAppWindows(app).some((w) => w.id === windowId)).toBe(true);
	});
});

describe("MoviePlayer — keyboard shortcuts for a movie opened from the file system (#306)", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("plays on Space in the movie's focused window", async () => {
		// The window is named after this path, while the embed plays the URL
		// the file resolves to — the two never matched before the fix.
		const path = "Macintosh HD:Videos:clip.mov";
		const fs = new ClassicyFileSystem();
		fs.writeFile(path, "", {
			_type: ClassicyFileSystemEntryFileType.Video,
			_url: "https://example.com/clip.mp4",
		});
		const { container } = render(<MoviePlayer />);
		updateApp((app) => {
			app.open = true;
			app.data = { openFiles: [path] };
		});

		const windowId = `${MoviePlayerAppInfo.id}_MoviePlayer_${path}`;
		await waitFor(() => {
			const app =
				useAppManager.getState().System.Manager.Applications.apps[
					MoviePlayerAppInfo.id
				];
			expect(listAppWindows(app).some((w) => w.id === windowId)).toBe(true);
		});
		act(() => {
			dispatch({
				type: "ClassicyWindowFocus",
				app: { id: MoviePlayerAppInfo.id },
				window: { id: windowId },
			});
		});
		await waitFor(() =>
			expect(container.querySelector('img[alt="Play"]')).not.toBeNull(),
		);

		fireEvent.keyDown(window, { key: " " });

		await waitFor(() =>
			expect(container.querySelector('img[alt="Pause"]')).not.toBeNull(),
		);
	});
});

describe("MoviePlayer — the movie window never scrolls", () => {
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("draws its window without scroll bars", async () => {
		render(<MoviePlayer />);
		updateApp((app) => {
			app.open = true;
			app.data = { openFiles: ["Macintosh HD:Videos:existing.mp4"] };
		});

		const windowId = `${MoviePlayerAppInfo.id}_MoviePlayer_Macintosh HD:Videos:existing.mp4`;
		const domId = `${MoviePlayerAppInfo.id}_${windowId}`;
		await waitFor(() => expect(document.getElementById(domId)).not.toBeNull());
		const win = document.getElementById(domId) as HTMLElement;
		expect(win.classList).toContain("classicyWindowNoScroll");
		expect(win.querySelector('[data-classicy-part="scrollbar"]')).toBeNull();
	});
});
