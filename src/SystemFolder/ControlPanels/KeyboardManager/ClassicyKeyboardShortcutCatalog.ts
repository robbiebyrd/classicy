import {
	CLASSICY_GLOBAL_SHORTCUT_IDS,
	type ClassicyGlobalShortcutId,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenuShortcutOverrides";

/**
 * The bundled apps' menu items that carry a keyboard shortcut the user may
 * change (WIG Ch.4 "Shortcut Keys" (p.27): "let the user change shortcut
 * assignments where possible"), as the Keyboard control panel lists them
 * under `layout.keyboard.editableShortcuts`. Each `id` is the stable id the
 * item's builder passes to `useClassicyMenuItemShortcut` (an item's own id
 * where it is stable, `"finder_file_move_to_trash"` and the like where the menu
 * item's id carries a window or folder), and `shortcut` the chord the app
 * declares, which Reset restores.
 *
 * The commands every app shares (Quit, Close Window, Open, Save, Select All,
 * Info) are listed once, as global shortcuts (`CLASSICY_GLOBAL_MENU_SHORTCUTS`,
 * #402), never per app.
 *
 * Left out on purpose: the Edit menus' Undo, Cut, Copy, Paste and Clear
 * (`nativeShortcut`: the browser performs them, so a different
 * chord would show a key that does nothing), chords with no modifier
 * (Finder's Delete ⌦, which the file views take themselves), the screen
 * bar's Show Balloons ⌥H (a system item of the shell's menu bar) and a
 * host's own items, which keep their chords.
 */
export type ClassicyBundledMenuShortcut = Readonly<{
	/** The stable shortcut id, the key of `Desktop.shortcutOverrides`. */
	id: string;
	/** The app whose menu carries the item. */
	appId: string;
	/** The app's own name, shown when no package renames it. */
	appName: string;
	/** The item's title, as its menu shows it. */
	title: string;
	/** The app's own chord, in a menu item's form. */
	shortcut: string;
}>;

/**
 * A shortcut every app shares (#402): listed once, in the Keyboard control
 * panel's Global group, and followed by each app's matching menu item
 * (`classicyGlobalShortcutId`). No app lists or edits it on its own.
 */
export type ClassicyGlobalMenuShortcut = Readonly<{
	/** The stable global id (`CLASSICY_GLOBAL_SHORTCUT_IDS`). */
	id: ClassicyGlobalShortcutId;
	/** The command's title, as the Global group shows it. */
	title: string;
	/**
	 * The chord the Global group shows until the user sets one. An app keeps
	 * its own chord for the command until then (SimpleText's Open is ⌃O,
	 * the Finder's ⌘O); once set, every app takes the one chord.
	 */
	shortcut: string;
}>;

const G = CLASSICY_GLOBAL_SHORTCUT_IDS;

/** The shared shortcuts, in the Global group's order. */
export const CLASSICY_GLOBAL_MENU_SHORTCUTS: readonly ClassicyGlobalMenuShortcut[] =
	Object.freeze(
		(
			[
				{ id: G.open, title: "Open", shortcut: "⌘O" },
				{ id: G.save, title: "Save", shortcut: "⌃S" },
				{ id: G.closeWindow, title: "Close Window", shortcut: "⌥W" },
				{ id: G.info, title: "Info", shortcut: "⌃I" },
				{ id: G.selectAll, title: "Select All", shortcut: "⌘A" },
				{ id: G.quit, title: "Quit", shortcut: "⌥Q" },
			] as ClassicyGlobalMenuShortcut[]
		).map((entry) => Object.freeze(entry)),
	);

/**
 * Every editable bundled shortcut of an app's own, grouped by app in the
 * panel's order. The commands every app shares are not here
 * (`CLASSICY_GLOBAL_MENU_SHORTCUTS`).
 */
export const CLASSICY_BUNDLED_MENU_SHORTCUTS: readonly ClassicyBundledMenuShortcut[] =
	Object.freeze(
		[
			{
				id: "finder_file_move_to_trash",
				appId: "Finder.app",
				appName: "Finder",
				title: "Move To Trash",
				shortcut: "⌃⌫",
			},
			{
				id: "view_hypercard_tools",
				appId: "HyperCard.app",
				appName: "HyperCard",
				title: "Tools",
				shortcut: "⌃T",
			},
		].map((entry) => Object.freeze(entry)),
	);
