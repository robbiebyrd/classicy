import { createContext, useContext, useMemo } from "react";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

/**
 * Classicy's Quit chord under Mac OS packages: ⌥Q, standing in for Mac OS 8's
 * ⌘Q, which the browser keeps (docs/architecture/menus-and-keyboard.md,
 * "Keyboard Equivalents").
 */
export const CLASSICY_APP_QUIT_SHORTCUT = "⌥Q";

/**
 * `ClassicyApp`'s `quitMenuItem` as an object: the automatic Quit item, with
 * its chord chosen by the app.
 */
export type ClassicyAppQuitMenuItemOptions = {
	/**
	 * The item's keyboard equivalent, in a menu item's form (`"⌥Q"`),
	 * resolved through the editable shortcut registry under the global
	 * `global_quit`, shared by every app (#402);
	 * `false` for none. A package that drops the Quit chord
	 * (`layout.menu.quitShortcut` `"none"`, Windows 98, where Exit takes no
	 * shortcut) wins over this, so bundled apps match the host's there (#371);
	 * otherwise this chord applies in every package, and when omitted the
	 * package default (⌥Q) does.
	 */
	keyboardShortcut?: string | false;
};

/**
 * True for an app's Quit item, wherever it sits: an item (not a menu) whose
 * id ends `_quit` (`quitMenuItemHelper` makes `<appId>_quit`) or titled
 * "Quit", the window bar's own rule for the item it retitles Exit.
 */
export const isClassicyAppQuitItem = (item: ClassicyMenuItem): boolean =>
	item.menuChildren === undefined &&
	(item.id?.endsWith("_quit") === true || item.title === "Quit");

/** True when `menus`, at any depth, already hold a Quit item. */
export const hasClassicyAppQuitItem = (menus: ClassicyMenuItem[]): boolean =>
	menus.some(
		(item) =>
			isClassicyAppQuitItem(item) ||
			(item.menuChildren !== undefined &&
				hasClassicyAppQuitItem(item.menuChildren)),
	);

/**
 * True for an app's File menu: a menu (it has `menuChildren`) whose id ends
 * `_file` (the bundled apps' `${appId}_file` and `${windowId}_file`) or
 * titled "File".
 */
export const isClassicyAppFileMenu = (item: ClassicyMenuItem): boolean =>
	item.menuChildren !== undefined &&
	(item.id?.endsWith("_file") === true || item.title === "File");

const isSpacer = (item: ClassicyMenuItem): boolean => item.id === "spacer";

/**
 * `menus` with `quitItem` added, as `ClassicyApp` adds its automatic Quit:
 * unchanged when they already hold a Quit item (`hasClassicyAppQuitItem`);
 * else Quit ends the first File menu (`isClassicyAppFileMenu`) after a
 * divider (none when the menu holds nothing else; its trailing dividers
 * give way to the one), or, with no File menu, `fileMenu` holding Quit
 * alone leads the menus.
 */
export const withClassicyAppQuitMenuItem = (
	menus: ClassicyMenuItem[],
	quitItem: ClassicyMenuItem,
	fileMenu: ClassicyMenuItem,
): ClassicyMenuItem[] => {
	if (hasClassicyAppQuitItem(menus)) return menus;
	const at = menus.findIndex(isClassicyAppFileMenu);
	if (at < 0) return [{ ...fileMenu, menuChildren: [quitItem] }, ...menus];
	const file = menus[at];
	const children = [...(file.menuChildren ?? [])];
	while (children.length > 0 && isSpacer(children[children.length - 1]))
		children.pop();
	const next = [...menus];
	next[at] = {
		...file,
		menuChildren:
			children.length > 0
				? [...children, { id: "spacer" }, quitItem]
				: [quitItem],
	};
	return next;
};

/**
 * The finisher `ClassicyApp` hands its windows: `finish(menus)` is the app's
 * menus with its automatic Quit item (`withClassicyAppQuitMenuItem`). Null
 * outside an app, for an `extension` app, and for an app that opts out
 * (`quitMenuItem={false}`, the Finder).
 */
export type ClassicyAppQuitMenu = {
	/** The app the item quits; a window of another app leaves its menus be. */
	appId: string;
	/** The app's menus with its Quit item added. */
	finish: (menus: ClassicyMenuItem[]) => ClassicyMenuItem[];
};

/** Provided by `ClassicyApp`, read by `ClassicyWindow` for its `appMenu`. */
export const ClassicyAppQuitMenuContext =
	createContext<ClassicyAppQuitMenu | null>(null);

/**
 * A window's `appMenu` as the bar shows it: with its app's automatic Quit
 * item (`ClassicyAppQuitMenuContext`) when the window belongs to the app
 * providing it and is not modal. Undefined and empty menus are left as
 * they are (a window that publishes no menus keeps publishing none, and
 * one that passes `[]` keeps its empty bar, no window menu bar drawn), and
 * a modal's menus, which the bar dims or leaves alone, are left as given.
 */
export const useClassicyAppQuitMenu = (
	menus: ClassicyMenuItem[] | undefined,
	appId: string,
	modal: boolean,
): ClassicyMenuItem[] | undefined => {
	const quitMenu = useContext(ClassicyAppQuitMenuContext);
	return useMemo(
		() =>
			menus && menus.length > 0 && !modal && quitMenu?.appId === appId
				? quitMenu.finish(menus)
				: menus,
		[menus, modal, quitMenu, appId],
	);
};
