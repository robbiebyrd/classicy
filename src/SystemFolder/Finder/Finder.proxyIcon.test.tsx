// The Finder's proxy icons (Mac OS 8.5; re-review findings 7 and 14): every
// Finder window represents its folder or disk, so its title bar draws the
// item's own 16 px small icon, never its 32 px icon scaled; a disk's is
// marked a volume's (8.5 hides it while the window is inactive); a folder
// stored with no icon of its own draws the generic folder's.
import "@/__tests__/withPlatinum";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveClassicyIconImage } from "@/Appearance/ClassicyAssetRegistry";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { Finder } from "@/SystemFolder/Finder/Finder";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { iconImageByType } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserUtils";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";

const proxy = (title: string) => {
	const win = [...document.querySelectorAll(".classicyWindow")].find(
		(w) => w.querySelector(".classicyWindowTitleText")?.textContent === title,
	);
	return win?.querySelector(".classicyWindowIcon") ?? null;
};

const open = (path: string) =>
	act(() => {
		dispatch({ type: "ClassicyAppFinderOpenFolder", path });
	});

beforeEach(() => {
	localStorage.clear();
	useAppManager.setState(DefaultAppManagerState, true);
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop startupScreen={false}>
				<Finder />
			</ClassicyDesktop>
		</ClassicyAppManagerProvider>,
	);
});

afterEach(() => cleanup());

describe("the Finder's proxy icons", () => {
	it("draws a disk's small icon, marked a volume's", async () => {
		const disk = new ClassicyFileSystem().resolve("Macintosh HD");
		expect(disk?._type).toBe("drive");
		open("Macintosh HD");
		await waitFor(() => expect(proxy("Macintosh HD")).not.toBeNull());
		const icon = proxy("Macintosh HD") as HTMLElement;
		expect(icon.classList.contains("classicyWindowIconVolume")).toBe(true);
		const src = icon.querySelector("img")?.getAttribute("src");
		// The registered small image, not the 32 px icon stored on the disk.
		const small = resolveClassicyIconImage(disk?._icon as string, 16);
		expect(small).not.toBe(disk?._icon);
		expect(src).toBe(small);
	});

	it("draws the generic folder's small icon for a folder stored with no icon", async () => {
		const fs = new ClassicyFileSystem();
		fs.mkDir("Macintosh HD:Plain Folder");
		// A folder saved by an older build, or a host, with no icon.
		fs.setMetadata("Macintosh HD:Plain Folder", { _icon: "" });
		expect(fs.resolve("Macintosh HD:Plain Folder")?._icon).toBeFalsy();
		open("Macintosh HD:Plain Folder");
		await waitFor(() => expect(proxy("Plain Folder")).not.toBeNull());
		const icon = proxy("Plain Folder") as HTMLElement;
		expect(icon.classList.contains("classicyWindowIconVolume")).toBe(false);
		expect(icon.querySelector("img")?.getAttribute("src")).toBe(
			resolveClassicyIconImage(iconImageByType("directory"), 16),
		);
	});
});
