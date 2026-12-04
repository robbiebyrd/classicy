// Easy Open's stop alert sounds the alert as it opens, as the Finder's
// alerts do (finder round 4, round 3's finding 13: mutant E13 removed the
// sound and every test passed).
import "@/__tests__/withPlatinum";
import { act, cleanup, render, screen } from "@testing-library/react";
import { useCallback } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType as T } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

const played = vi.hoisted(() => vi.fn());
vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	async (importOriginal) => {
		const actual =
			await importOriginal<
				typeof import("@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext")
			>();
		return {
			...actual,
			useSoundDispatch: () => {
				const real = actual.useSoundDispatch();
				return useCallback(
					(action: Parameters<typeof real>[0]) => {
						played(action);
						real(action);
					},
					[real],
				);
			},
		};
	},
);
vi.mock("howler", () => ({
	Howl: class {
		play = vi.fn();
		stop = vi.fn();
		volume = vi.fn();
		unload = vi.fn();
		playing = vi.fn().mockReturnValue(false);
	},
}));

const MYSTERY = "Macintosh HD:Documents:Mystery Prefs";

beforeEach(() => {
	localStorage.clear();
	played.mockClear();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
	new ClassicyFileSystem().writeFile(MYSTERY, "prefs", {
		_type: T.File,
		_creator: "Blpt",
	});
});
afterEach(() => {
	cleanup();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

describe("Easy Open's stop alert", { timeout: 60_000 }, () => {
	it("plays the alert sound once as it opens", async () => {
		render(
			<ClassicyAppManagerProvider
				disableSimpleText
				disablePDFViewer
				disableMoviePlayer
				disablePictureViewer
				disableHyperCard
				disableWebViewer
				disableCalculator
			>
				<ClassicyDesktop controlStrip={false} />
			</ClassicyAppManagerProvider>,
		);
		const errorsBefore = played.mock.calls.filter(
			([a]) => a?.type === "ClassicySoundPlayError",
		).length;
		act(() => {
			dispatch({
				type: "ClassicyAppFinderOpenFile",
				file: new ClassicyFileSystem().resolve(MYSTERY),
				path: MYSTERY,
			});
		});
		const alert = await screen.findByRole("alertdialog");
		expect(alert.closest(".finderOpenWithAlertWindow")).toBeTruthy();
		expect(
			played.mock.calls.filter(([a]) => a?.type === "ClassicySoundPlayError")
				.length - errorsBefore,
		).toBe(1);
	});
});
