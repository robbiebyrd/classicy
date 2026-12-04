import type { ActionMessage } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

/**
 * The Finder's File ▸ Find… (Mac OS 8.1's ⌘F, ⌥F in Classicy, whose
 * browser keeps ⌘): launches Find File, or brings a running Find File
 * forward with its windows in their own order, Items Found still in front
 * when it was and a closed Find window left closed while a window is open
 * (`ClassicyAppFindFileShowFind`, FindFileContext.ts; the Find window is
 * reopened only when none is). On every Finder File menu, the desktop's
 * included.
 */
export const classicyFinderFindMenuItem = (
	idPrefix: string,
	dispatch: (action: ActionMessage) => void,
): ClassicyMenuItem => ({
	id: `${idPrefix}_file_find`,
	title: "Find…",
	keyboardShortcut: "⌥F",
	onClickFunc: () => dispatch({ type: "ClassicyAppFindFileShowFind" }),
});
