import { produce } from "immer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@classicy/appearance-platinum";
import "@classicy/appearance-windows98";
import { act, cleanup, fireEvent, render } from "@/__tests__/test-utils";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktopIcon } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIcon";
import {
	classicyDesktopIconRenaming,
	resetClassicyDesktopIconRenameForTests,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIconRename.internal";
import { CLASSICY_FILE_BROWSER_RENAME_DELAY_MS } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserIconSelection";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { setClassicyStartupDiskName } from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";

// The startup disk's desktop icon is labeled with its shown name (the user's
// own, else the active package's default), live, and a slow second click on
// its name edits it, naming the disk without moving it.

const DISK = "Macintosh HD";
const ICON_ID = "Finder.app";

const seed = (selected: string[] = []) =>
	act(() => {
		useAppManager.setState((state) =>
			produce(state, (draft) => {
				draft.System.Manager.Desktop.icons = [
					{
						appId: ICON_ID,
						appName: DISK,
						icon: "/disk.png",
						kind: "drive",
						filePath: DISK,
						location: [10, 10],
					},
				];
				draft.System.Manager.Desktop.selectedIcons = selected;
			}),
		);
	});

const renderIcon = () =>
	render(
		<ClassicyDesktopIcon
			appId={ICON_ID}
			appName={DISK}
			icon="/disk.png"
			kind="drive"
			filePath={DISK}
		/>,
	);
const label = (container: HTMLElement) =>
	container.querySelector(".classicyDesktopIcon p")?.textContent;
const field = (container: HTMLElement) =>
	container.querySelector<HTMLInputElement>(".classicyDesktopIconRename");

beforeEach(() => {
	localStorage.clear();
	useAppManager.setState(DefaultAppManagerState, true);
	resetClassicyDesktopIconRenameForTests();
	new ClassicyFileSystem();
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
	resetClassicyDesktopIconRenameForTests();
});

describe("the startup disk's desktop icon", () => {
	it("shows the package's default, then the user's name, live", () => {
		seed();
		const { container } = renderIcon();
		expect(label(container)).toBe("Macintosh HD");
		act(() => {
			setClassicyStartupDiskName(new ClassicyFileSystem(), "Work");
		});
		expect(label(container)).toBe("Work");
		act(() => {
			dispatch({
				type: "ClassicyDesktopChangeAppearancePackage",
				packageId: "windows98",
			});
		});
		// Drawn alone (not the desktop's My Computer), Windows 98's label form.
		expect(label(container)).toBe("Work (C:)");
	});

	it("is renamed by a slow second click on its name, moving nothing", () => {
		vi.useFakeTimers();
		seed([ICON_ID]);
		const { container } = renderIcon();
		const name = container.querySelector(".classicyDesktopIcon p") as Element;
		fireEvent.click(name, { detail: 1 });
		act(() => {
			vi.advanceTimersByTime(CLASSICY_FILE_BROWSER_RENAME_DELAY_MS);
		});
		expect(classicyDesktopIconRenaming()).toBe(ICON_ID);
		const input = field(container) as HTMLInputElement;
		expect(input.value).toBe("Macintosh HD");
		fireEvent.change(input, { target: { value: "Work" } });
		fireEvent.keyDown(input, { key: "Enter" });
		const fs = new ClassicyFileSystem();
		expect(fs.resolve(DISK)?._volumeName).toBe("Work");
		expect(fs.resolve(`${DISK}:Documents`)).toBeDefined();
		expect(label(container)).toBe("Work");
	});

	it("is not renamed by a double-click", () => {
		vi.useFakeTimers();
		seed([ICON_ID]);
		const { container } = renderIcon();
		const name = container.querySelector(".classicyDesktopIcon p") as Element;
		fireEvent.click(name, { detail: 1 });
		fireEvent.doubleClick(name);
		act(() => {
			vi.advanceTimersByTime(CLASSICY_FILE_BROWSER_RENAME_DELAY_MS);
		});
		expect(classicyDesktopIconRenaming()).toBeNull();
	});
});
