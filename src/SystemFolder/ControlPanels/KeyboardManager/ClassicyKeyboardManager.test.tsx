import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { activateTestWindowsKeysPackage } from "@/__tests__/testWindowsKeysPackage";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyControlPanels } from "@/SystemFolder/ControlPanels/ClassicyControlPanels";
import {
	ClassicyKeyboardManager,
	classicyKeyboardShortcutsInUse,
} from "@/SystemFolder/ControlPanels/KeyboardManager/ClassicyKeyboardManager";
import { KEYBOARD_MANAGER_APP_ID } from "@/SystemFolder/ControlPanels/KeyboardManager/ClassicyKeyboardManagerManifest";
import {
	CLASSICY_BUNDLED_MENU_SHORTCUTS,
	CLASSICY_GLOBAL_MENU_SHORTCUTS,
} from "@/SystemFolder/ControlPanels/KeyboardManager/ClassicyKeyboardShortcutCatalog";
import {
	isClassicyAppMounted,
	markClassicyAppMounted,
} from "@/SystemFolder/SystemResources/App/ClassicyMountedApps";
import { classicyGlobalShortcutId } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuShortcutOverrides";

// The Keyboard control panel (the remaining chapters' audit's 4.15; WIG Ch.4
// "Shortcut Keys", p.27: "let the user change shortcut assignments where
// possible"), under `layout.keyboard.editableShortcuts`.
const EDITABLE_LAYOUT = {
	menu: { keys: "windows" as const, shortcutSpelling: "names" as const },
	keyboard: {
		contextMenuKey: true,
		command: "ctrl" as const,
		editableShortcuts: true,
	},
};

const overrides = () =>
	useAppManager.getState().System.Manager.Desktop.shortcutOverrides;

const renderOpen = () => {
	dispatch({
		type: "ClassicyAppOpen",
		app: { id: KEYBOARD_MANAGER_APP_ID, name: "Keyboard", icon: "" },
	});
	return render(<ClassicyKeyboardManager />);
};

const field = (title: string) =>
	screen.getByLabelText(title, { selector: "output" });

let restore: () => void = () => {};
let unmark: (() => void)[] = [];
beforeEach(() => {
	useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	restore = activateTestWindowsKeysPackage(EDITABLE_LAYOUT);
	unmark = ["Finder.app", "SoundManager.app"].map(markClassicyAppMounted);
});
afterEach(() => {
	cleanup();
	for (const u of unmark) u();
	restore();
});

const group = (name: string) =>
	screen
		.getByText(name, { selector: "legend, legend *" })
		.closest("fieldset") as HTMLElement;

describe("ClassicyKeyboardManager", () => {
	it("lists the shared commands once under Global, then each mounted app's own", () => {
		renderOpen();
		expect(screen.getByRole("tab", { name: "Shortcuts" })).toBeInTheDocument();
		const groups = [
			...document.querySelectorAll(".classicyKeyboardManagerShortcuts > *"),
		];
		// Global first; then Finder (Move To Trash). Sound Manager and the
		// panel itself have only shared commands, so no group of their own;
		// HyperCard is not mounted, so Tools is not listed.
		expect(
			groups.map(
				(g) => within(g as HTMLElement).getAllByText(/.+/)[0].textContent,
			),
		).toEqual(["Global", "Finder"]);
		expect(screen.queryByText("Tools")).not.toBeInTheDocument();
		// Each shared command is listed once (#402).
		for (const title of [
			"Open",
			"Save",
			"Close Window",
			"Info",
			"Select All",
			"Quit",
		])
			expect(
				screen.getAllByLabelText(title, { selector: "output" }),
			).toHaveLength(1);
		const global = group("Global");
		expect(
			within(global).getByLabelText("Open", { selector: "output" }),
		).toHaveTextContent("Ctrl+O");
		expect(
			within(global).getByLabelText("Select All", { selector: "output" }),
		).toHaveTextContent("Ctrl+A");
		expect(
			within(global).getByLabelText("Quit", { selector: "output" }),
		).toHaveTextContent("Alt+Q");
		expect(field("Move To Trash")).toHaveTextContent("Ctrl+Backspace");
		expect(screen.getByRole("button", { name: "Reset" })).toBeDisabled();
	});

	it("hides the Quit row when the package gives Exit no shortcut (#371)", () => {
		// Windows 98 drops the Quit chord (`quitShortcut: "none"`), so there is
		// nothing to edit: the panel lists no Quit row, but keeps the others.
		restore();
		restore = activateTestWindowsKeysPackage({
			...EDITABLE_LAYOUT,
			menu: { ...EDITABLE_LAYOUT.menu, quitShortcut: "none" as const },
		});
		renderOpen();
		expect(screen.queryByLabelText("Quit", { selector: "output" })).toBeNull();
		expect(field("Close Window")).toBeInTheDocument();
	});

	it("stores a global shortcut under its global id, shows it, and Reset restores it", async () => {
		renderOpen();
		const user = userEvent.setup();
		await user.click(
			within(group("Global")).getAllByRole("button", { name: "Change…" })[0],
		);
		await act(async () => {
			window.dispatchEvent(
				new KeyboardEvent("keydown", {
					key: "k",
					code: "KeyK",
					ctrlKey: true,
					bubbles: true,
					cancelable: true,
				}),
			);
		});
		await user.click(screen.getByRole("button", { name: "OK" }));
		expect(overrides()).toEqual({ global_open: "command+k" });
		expect(field("Open")).toHaveTextContent("Ctrl+K");
		const reset = screen.getByRole("button", { name: "Reset" });
		expect(reset).toBeEnabled();
		await user.click(reset);
		expect(overrides()).toBeUndefined();
		expect(field("Open")).toHaveTextContent("Ctrl+O");
	});

	it("refuses for an app's command a chord its other commands, the global commands or the browser's edits use", () => {
		const trash = CLASSICY_BUNDLED_MENU_SHORTCUTS.find(
			(entry) => entry.id === "finder_file_move_to_trash",
		);
		if (!trash) throw new Error("no Move To Trash");
		const inUse = classicyKeyboardShortcutsInUse(trash, {
			global_select_all: "control+command+a",
		});
		expect(inUse).toContainEqual({ shortcut: "⌃⌘A", name: "Select All" });
		expect(inUse).toContainEqual({ shortcut: "⌥Q", name: "Quit" });
		expect(inUse).toContainEqual({ shortcut: "⌘C", name: "Copy" });
		expect(inUse.map((entry) => entry.name)).not.toContain("Move To Trash");
		// Another app's own commands are not in its way.
		expect(inUse.map((entry) => entry.name)).not.toContain("Tools");
	});

	it("refuses for a global command a chord any app's own command uses, naming the app", () => {
		const open = CLASSICY_GLOBAL_MENU_SHORTCUTS.find(
			(entry) => entry.id === "global_open",
		);
		if (!open) throw new Error("no Open");
		const names = classicyKeyboardShortcutsInUse(open, undefined).map(
			(entry) => entry.name,
		);
		expect(names).toContain("Finder Move To Trash");
		expect(names).toContain("HyperCard Tools");
		expect(names).toContain("Save");
		expect(names).not.toContain("Open");
	});

	it("drops Quit from the conflict list when Exit has no shortcut (#371)", () => {
		const save = CLASSICY_GLOBAL_MENU_SHORTCUTS.find(
			(entry) => entry.id === "global_save",
		);
		if (!save) throw new Error("no Save");
		const names = (noQuitShortcut: boolean) =>
			classicyKeyboardShortcutsInUse(save, undefined, noQuitShortcut).map(
				(entry) => entry.name,
			);
		// With a Quit chord (Mac packages) it conflicts; with none (Windows 98)
		// the chord is free for another command.
		expect(names(false)).toContain("Quit");
		expect(names(true)).not.toContain("Quit");
	});

	it("lists every command once, by a unique id, none of an app's own a global one", () => {
		const ids = [
			...CLASSICY_GLOBAL_MENU_SHORTCUTS,
			...CLASSICY_BUNDLED_MENU_SHORTCUTS,
		].map((entry) => entry.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(Object.isFrozen(CLASSICY_BUNDLED_MENU_SHORTCUTS)).toBe(true);
		expect(Object.isFrozen(CLASSICY_GLOBAL_MENU_SHORTCUTS)).toBe(true);
		for (const entry of CLASSICY_BUNDLED_MENU_SHORTCUTS)
			expect(classicyGlobalShortcutId(entry.id)).toBeUndefined();
		for (const entry of CLASSICY_GLOBAL_MENU_SHORTCUTS)
			expect(classicyGlobalShortcutId(entry.id)).toBe(entry.id);
	});
});

describe("ClassicyControlPanels — the Keyboard panel", () => {
	it("is mounted under keyboard.editableShortcuts", () => {
		render(<ClassicyControlPanels />);
		expect(isClassicyAppMounted(KEYBOARD_MANAGER_APP_ID)).toBe(true);
	});

	it("is not mounted for a package that does not declare the key", () => {
		// Activate a package without the key explicitly (Platinum and System 7
		// now declare it, #364), rather than relying on the default package.
		restore();
		restore = activateTestWindowsKeysPackage({
			...EDITABLE_LAYOUT,
			keyboard: { contextMenuKey: true, command: "ctrl" as const },
		});
		render(<ClassicyControlPanels />);
		expect(isClassicyAppMounted(KEYBOARD_MANAGER_APP_ID)).toBe(false);
		expect(isClassicyAppMounted("SoundManager.app")).toBe(true);
	});
});
