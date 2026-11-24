// Opening a folder whose window is already open brings that window to the
// front, as the Mac OS 8.1 Finder does: a double-click on the icon of a disk
// or folder whose window is open (behind others, or collapsed) makes that
// window the active one, expanded, with no zoom rectangles (Infinite Mac,
// Mac OS 8.1: Infinite HD's window behind Macintosh HD's came forward on a
// double-click of its desktop icon, and Developer's behind Infinite HD's on
// a double-click of its icon in that window, neither with a zoom; Infinite
// HD's window collapsed came forward expanded). Found during the
// feature-review integration.
import "@/__tests__/withPlatinum";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@/__tests__/test-utils";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ensureClassicyDesktopFolder } from "@/SystemFolder/SystemResources/File/ClassicyFileMove";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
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

const FINDER = "Finder.app";
const HD = "Macintosh HD";
const APPLICATIONS = "Macintosh HD:Applications";
const DOCUMENTS = "Macintosh HD:Documents";
const TRASH = "Trash";

beforeEach(() => {
	localStorage.clear();
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

afterEach(() => {
	act(() => {
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});
});

const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop controlStrip={false} />
		</ClassicyAppManagerProvider>,
	);

const record = (path: string) =>
	getAppWindow(
		useAppManager.getState().System.Manager.Applications.apps[FINDER],
		path,
	);
/** The open Finder window drawn in front: the one focused, on top. */
const front = () => {
	const windows = Object.values(
		useAppManager.getState().System.Manager.Applications.apps[FINDER]
			?.windows ?? {},
	).filter((w) => !w.closed);
	const top = windows.reduce<(typeof windows)[number] | undefined>(
		(a, w) => (!a || (w.zOrder ?? 0) > (a.zOrder ?? 0) ? w : a),
		undefined,
	);
	return {
		id: top?.id,
		focused: windows.filter((w) => w.focused).map((w) => w.id),
	};
};
const open = (path: string) =>
	act(() => {
		dispatch({ type: "ClassicyAppFinderOpenFolder", path });
	});
const desktopIcon = (path: string) =>
	document.querySelector<HTMLElement>(
		`.classicyDesktopIcon[data-classicy-drop-folder="${path}"]`,
	);
const doubleClick = (el: Element | null) => {
	expect(el).not.toBeNull();
	act(() => {
		fireEvent.mouseDown(el as Element);
		fireEvent.mouseUp(el as Element);
		fireEvent.click(el as Element, { detail: 1 });
		fireEvent.doubleClick(el as Element, { detail: 2 });
	});
};

// Whole desktops: generous under a loaded machine.
describe("opening a folder whose window is already open", {
	timeout: 30_000,
}, () => {
	it("brings a disk's window to the front from its desktop icon", () => {
		renderDesktop();
		open(HD);
		open(APPLICATIONS);
		expect(front()).toEqual({ id: APPLICATIONS, focused: [APPLICATIONS] });

		doubleClick(desktopIcon(HD));

		expect(front()).toEqual({ id: HD, focused: [HD] });
		expect(record(APPLICATIONS)?.closed).toBe(false);
	});

	it("brings a folder's window to the front from its icon in another window", () => {
		renderDesktop();
		open(HD);
		open(APPLICATIONS);
		act(() => {
			dispatch({
				type: "ClassicyWindowCollapse",
				app: { id: FINDER },
				window: { id: APPLICATIONS },
			});
			dispatch({
				type: "ClassicyWindowFocus",
				app: { id: FINDER },
				window: { id: HD },
			});
		});
		expect(front().id).toBe(HD);

		const item = document.querySelector(
			`#${CSS.escape(`${FINDER}_${HD}`)} [data-classicy-file-path="${APPLICATIONS}"]`,
		);
		doubleClick(item);

		expect(front()).toEqual({ id: APPLICATIONS, focused: [APPLICATIONS] });
		expect(record(APPLICATIONS)?.collapsed).toBe(false);
	});

	it("expands a collapsed window as it brings it forward", () => {
		renderDesktop();
		open(HD);
		open(DOCUMENTS);
		act(() => {
			dispatch({
				type: "ClassicyWindowCollapse",
				app: { id: FINDER },
				window: { id: HD },
			});
		});
		expect(record(HD)?.collapsed).toBe(true);

		doubleClick(desktopIcon(HD));

		expect(record(HD)?.collapsed).toBe(false);
		expect(front()).toEqual({ id: HD, focused: [HD] });
	});

	it("brings a desktop folder's window to the front from its desktop icon", () => {
		const fs = new ClassicyFileSystem();
		const desktopFolder = ensureClassicyDesktopFolder(fs) as string;
		const projects = `${desktopFolder}:Projects`;
		fs.mkDir(projects);
		renderDesktop();
		const icon = desktopIcon(projects);
		doubleClick(icon);
		expect(front().id).toBe(projects);
		open(DOCUMENTS);
		expect(front().id).toBe(DOCUMENTS);

		doubleClick(desktopIcon(projects));

		expect(front()).toEqual({ id: projects, focused: [projects] });
	});

	it("brings the Trash's window to the front from the Trash's Open", () => {
		renderDesktop();
		open(TRASH);
		open(DOCUMENTS);
		expect(front().id).toBe(DOCUMENTS);
		const trash = useAppManager
			.getState()
			.System.Manager.Desktop.icons.find((i) => i.appId === "Trash");
		const openItem = (
			trash?.contextMenu as ClassicyMenuItem[] | undefined
		)?.find((item) => item.title === "Open");
		act(() => {
			openItem?.onClickFunc?.();
		});

		expect(front()).toEqual({ id: TRASH, focused: [TRASH] });
	});
});
