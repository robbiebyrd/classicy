import { useEffect } from "react";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { listAppWindows } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import { FINDER_MY_COMPUTER_WINDOW_ID } from "@/SystemFolder/Finder/FinderShellFolderIds";
import { isClassicyFindFolder } from "@/SystemFolder/FindFile/ClassicyFindCriteria";
import { FIND_FILE_LOOK_IN_MY_COMPUTER } from "@/SystemFolder/FindFile/FindFileContext";
import { classicyDesktopFolderPath } from "@/SystemFolder/SystemResources/File/ClassicyFileMove";
import { useClassicyFileSystemAccessor } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemContext";

const FINDER_APP_ID = "Finder.app";

/**
 * Where F3 asks Find to look (Windows 98: F3 on the desktop or in a folder
 * window opens Find: All Files there): the focused Finder window's folder
 * (its window id is the folder's path); My Computer's window, every disk
 * (`FIND_FILE_LOOK_IN_MY_COMPUTER`); any other Finder window (Control
 * Panel, a Properties sheet), Find's default (`lookIn` undefined); the
 * Finder in front with no window focused, the desktop. `undefined` only
 * when another application is in front, which keeps its own F3.
 */
export const classicyFindFilesKeyTarget = (
	state: ReturnType<typeof useAppManager.getState>,
	isFolder: (path: string) => boolean,
	desktopFolder: string | undefined,
): { lookIn: string | undefined } | undefined => {
	const apps = state.System.Manager.Applications.apps;
	const [frontId, front] =
		Object.entries(apps).find(([, app]) => app.open && app.focused) ?? [];
	if (front && frontId !== FINDER_APP_ID) return undefined;
	const window = front
		? listAppWindows(front).find((w) => w.focused && !w.closed)
		: undefined;
	if (window && isFolder(window.id)) return { lookIn: window.id };
	if (window?.id === FINDER_MY_COMPUTER_WINDOW_ID)
		return { lookIn: FIND_FILE_LOOK_IN_MY_COMPUTER };
	if (window) return { lookIn: undefined };
	return { lookIn: desktopFolder };
};

/**
 * F3, while `enabled` (Windows 98's Find: All Files, `layout.find.window`
 * "filesOrFolders"): on the desktop or in a Finder window, opens Find with
 * Look in that folder (`ClassicyAppFindFileShowFind`'s `lookIn`), and keeps
 * the browser's own find in page from opening. A modifier, an application
 * other than the Finder in front, or a key another handler took leaves it.
 */
export const useClassicyFindFilesKey = (enabled: boolean): void => {
	const getFs = useClassicyFileSystemAccessor();
	useEffect(() => {
		if (!enabled) return;
		const onKey = (e: KeyboardEvent) => {
			if (
				e.key !== "F3" ||
				e.defaultPrevented ||
				e.altKey ||
				e.ctrlKey ||
				e.metaKey ||
				e.shiftKey
			)
				return;
			const fs = getFs();
			const target = classicyFindFilesKeyTarget(
				useAppManager.getState(),
				(path) => {
					const entry = fs.resolve(path);
					return !!entry && isClassicyFindFolder(entry);
				},
				classicyDesktopFolderPath(fs),
			);
			if (!target) return;
			e.preventDefault();
			dispatch({
				type: "ClassicyAppFindFileShowFind",
				...(target.lookIn !== undefined ? { lookIn: target.lookIn } : {}),
			});
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [enabled, getFs]);
};
