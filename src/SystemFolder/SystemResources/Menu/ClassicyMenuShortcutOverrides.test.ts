import { describe, expect, it } from "vitest";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/ClassicyAppearanceDefaults";
import {
	collectMenuChords,
	findMenuItemByShortcut,
} from "@/SystemFolder/SystemResources/Menu/ClassicyKeyboardShortcut";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import {
	classicyEditableShortcuts,
	classicyGlobalShortcutId,
	classicyShortcutFromChord,
	classicyShortcutOverrideChord,
	isClassicyAppGlobalShortcutId,
	isClassicyShortcutOverrideId,
	resolveClassicyMenuItemShortcut,
	validClassicyShortcutOverrides,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenuShortcutOverrides";
import windows98 from "../../../../packages/appearance/windows98/src/windows98.json";

// The user's own shortcuts for the bundled apps (the remaining chapters'
// audit's 4.15; WIG Ch.4 "Shortcut Keys", p.27).
describe("ClassicyMenuShortcutOverrides", () => {
	it("is on only under keyboard.editableShortcuts (Windows 98), off by default", () => {
		expect(classicyEditableShortcuts(windows98.layout as never)).toBe(true);
		expect(classicyEditableShortcuts(CLASSICY_DEFAULT_APPEARANCE_LAYOUT)).toBe(
			false,
		);
		expect(
			classicyEditableShortcuts({ keyboard: { editableShortcuts: false } }),
		).toBe(false);
	});

	it("stores a chord with Command, Control, Option or a function key in canonical form, and nothing else", () => {
		expect(classicyShortcutOverrideChord("⌘K")).toBe("command+k");
		expect(classicyShortcutOverrideChord("Ctrl+Shift+S")).toBe(
			"control+shift+s",
		);
		expect(classicyShortcutOverrideChord("⌥W")).toBe("option+w");
		expect(classicyShortcutOverrideChord("F5")).toBe("f5");
		expect(classicyShortcutOverrideChord("⇧F5")).toBe("shift+f5");
		for (const refused of ["K", "⇧K", "⌘", "", 42, null]) {
			expect(classicyShortcutOverrideChord(refused)).toBe("");
		}
	});

	it("takes ids of 1 to 128 characters, never a prototype name", () => {
		expect(isClassicyShortcutOverrideId("finder_file_open")).toBe(true);
		expect(isClassicyShortcutOverrideId("x".repeat(128))).toBe(true);
		for (const id of [
			"",
			"x".repeat(129),
			"__proto__",
			"constructor",
			"prototype",
			3,
		]) {
			expect(isClassicyShortcutOverrideId(id)).toBe(false);
		}
	});

	it("writes a stored chord as a menu item does", () => {
		expect(classicyShortcutFromChord("control+o")).toBe("⌃O");
		expect(classicyShortcutFromChord("shift+command+s")).toBe("⇧⌘S");
		expect(classicyShortcutFromChord("control+backspace")).toBe("⌃⌫");
		expect(classicyShortcutFromChord("f5")).toBe("F5");
		expect(classicyShortcutFromChord("command+space")).toBe("⌘Space");
		expect(classicyShortcutFromChord("command+")).toBe("");
	});

	it("keeps a valid map as it is, and cleans an invalid one", () => {
		const valid = { global_open: "command+k" };
		expect(validClassicyShortcutOverrides(valid)).toBe(valid);
		expect(
			validClassicyShortcutOverrides({
				global_open: "⌘K",
				constructor: "command+j",
				bad: "K",
				number: 5,
			}),
		).toEqual({ global_open: "command+k" });
		for (const none of [undefined, null, "x", [], {}, { a: "K" }]) {
			expect(validClassicyShortcutOverrides(none)).toBeUndefined();
		}
	});

	it("resolves an item's chord from the map, else its own", () => {
		const overrides = { global_open: "control+command+o" };
		expect(
			resolveClassicyMenuItemShortcut(overrides, "finder_file_open", "⌘O"),
		).toBe("⌃⌘O");
		expect(
			resolveClassicyMenuItemShortcut(
				overrides,
				"finder_edit_select_all",
				"⌘A",
			),
		).toBe("⌘A");
		expect(
			resolveClassicyMenuItemShortcut(undefined, "finder_file_open", "⌘O"),
		).toBe("⌘O");
		expect(
			resolveClassicyMenuItemShortcut(
				{ global_open: "command+" },
				"finder_file_open",
				"⌘O",
			),
		).toBe("⌘O");
		// No prototype read.
		expect(resolveClassicyMenuItemShortcut({}, "toString", "⌘T")).toBe("⌘T");
	});

	it("maps every app's shared commands to one global id (#402)", () => {
		expect(classicyGlobalShortcutId("SoundManager.app_quit")).toBe(
			"global_quit",
		);
		expect(classicyGlobalShortcutId("MyHost.app_quit")).toBe("global_quit");
		expect(classicyGlobalShortcutId("Calculator.app_close_window")).toBe(
			"global_close_window",
		);
		expect(classicyGlobalShortcutId("finder_file_open")).toBe("global_open");
		expect(classicyGlobalShortcutId("SimpleText.app_file_open")).toBe(
			"global_open",
		);
		expect(classicyGlobalShortcutId("SimpleText.app_file_save")).toBe(
			"global_save",
		);
		expect(classicyGlobalShortcutId("finder_edit_select_all")).toBe(
			"global_select_all",
		);
		expect(classicyGlobalShortcutId("view_hypercard_inspector")).toBe(
			"global_info",
		);
		expect(classicyGlobalShortcutId("global_save")).toBe("global_save");
		expect(
			classicyGlobalShortcutId("finder_file_move_to_trash"),
		).toBeUndefined();
		expect(classicyGlobalShortcutId("view_hypercard_tools")).toBeUndefined();
		expect(isClassicyAppGlobalShortcutId("SoundManager.app_quit")).toBe(true);
		expect(isClassicyAppGlobalShortcutId("global_quit")).toBe(false);
		expect(isClassicyAppGlobalShortcutId("view_hypercard_tools")).toBe(false);
	});

	it("gives every app's item of a shared command the global chord, never an app's own override", () => {
		const overrides = {
			global_quit: "control+option+q",
			"SoundManager.app_quit": "control+k",
		};
		for (const id of ["SoundManager.app_quit", "Calculator.app_quit"])
			expect(resolveClassicyMenuItemShortcut(overrides, id, "⌥Q")).toBe("⌃⌥Q");
		expect(
			resolveClassicyMenuItemShortcut(
				{ "SoundManager.app_quit": "control+k" },
				"SoundManager.app_quit",
				"⌥Q",
			),
		).toBe("⌥Q");
	});

	it("moves an app's own override of a shared command to the global one when they all agree, else drops it", () => {
		expect(
			validClassicyShortcutOverrides({
				"SoundManager.app_quit": "control+k",
				"Calculator.app_quit": "⌃K",
				"Calculator.app_close_window": "control+j",
				"SoundManager.app_close_window": "control+l",
				finder_file_move_to_trash: "control+t",
			}),
		).toEqual({
			global_quit: "control+k",
			finder_file_move_to_trash: "control+t",
		});
		// A global entry already set wins over the apps' old ones.
		expect(
			validClassicyShortcutOverrides({
				global_save: "control+m",
				"SimpleText.app_file_save": "control+n",
			}),
		).toEqual({ global_save: "control+m" });
		const migrated = { global_quit: "control+k" };
		expect(validClassicyShortcutOverrides(migrated)).toBe(migrated);
	});

	it("makes the claims and the shortcut dispatcher's lookup follow the resolved chord", () => {
		const overrides = { global_open: "command+k" };
		const menu: ClassicyMenuItem[] = [
			{
				id: "file",
				title: "File",
				menuChildren: [
					{
						id: "Finder.app_Documents_file_open",
						title: "Open",
						keyboardShortcut: resolveClassicyMenuItemShortcut(
							overrides,
							"finder_file_open",
							"⌘O",
						),
					},
				],
			},
		];
		expect(collectMenuChords(menu)).toEqual(["command+k"]);
		const press = (key: string) =>
			new KeyboardEvent("keydown", {
				key,
				code: `Key${key.toUpperCase()}`,
				metaKey: true,
			});
		expect(findMenuItemByShortcut(menu, press("k"))?.title).toBe("Open");
		expect(findMenuItemByShortcut(menu, press("o"))).toBeUndefined();
	});
});
