/**
 * My Computer's and Control Panel's names, ids and actions (Windows 98 SE's
 * shell folders, `FinderShellFolders.ts`), in a module that imports nothing,
 * so the store's persistence code can read the window ids. Store-free.
 */

/** A shell folder Finder can show: My Computer or its Control Panel. */
export type ClassicyFinderShellFolder = "myComputer" | "controlPanel";

/** Every shell folder, in the order My Computer opens them. */
export const CLASSICY_FINDER_SHELL_FOLDERS: readonly ClassicyFinderShellFolder[] =
	["myComputer", "controlPanel"];

/** My Computer's window id (no separator: it names no path, and no file). */
export const FINDER_MY_COMPUTER_WINDOW_ID = "finder_my_computer";

/** Control Panel's window id. */
export const FINDER_CONTROL_PANEL_WINDOW_ID = "finder_control_panel";

/** Opens a shell folder's window (or brings it forward): `{ folder }`. */
export const CLASSICY_FINDER_OPEN_SHELL_FOLDER_ACTION =
	"ClassicyAppFinderOpenShellFolder";

/** Closes a shell folder's window: `{ folder }`. */
export const CLASSICY_FINDER_CLOSE_SHELL_FOLDER_ACTION =
	"ClassicyAppFinderCloseShellFolder";

/** Control Panel's name, shell.inf's `DESC_CONTROLS`. */
export const CLASSICY_CONTROL_PANEL_FOLDER_NAME = "Control Panel";

/** Whether `value` names a shell folder. */
export const isClassicyFinderShellFolder = (
	value: unknown,
): value is ClassicyFinderShellFolder =>
	value === "myComputer" || value === "controlPanel";

/** A shell folder's window id. */
export const classicyFinderShellFolderWindowId = (
	folder: ClassicyFinderShellFolder,
): string =>
	folder === "myComputer"
		? FINDER_MY_COMPUTER_WINDOW_ID
		: FINDER_CONTROL_PANEL_WINDOW_ID;

/** Whether `id` is a shell folder's window id. */
export const isClassicyFinderShellFolderWindowId = (id: string): boolean =>
	id === FINDER_MY_COMPUTER_WINDOW_ID || id === FINDER_CONTROL_PANEL_WINDOW_ID;
