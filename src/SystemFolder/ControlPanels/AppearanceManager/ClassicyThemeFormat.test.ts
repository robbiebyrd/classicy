// Theme format 2: every package draws the Highlight Color. Before it,
// Platinum drew none, and every Platinum preset held 0xAAAAAA, which every
// Custom theme forked from one and every theme file saved from one kept; read
// as is, such a theme would draw every selected row and selected text gray
// (finder-fix2 findings 2 and 6). A format-1 Platinum theme with exactly that
// Highlight reads as its accent's highlight, `color.theme[1]`; a format-2
// theme keeps its Highlight, the Aluminum crayon's 0xAAAAAA included.
//
// Theme format 3: Platinum's default UI size is 12 (Charcoal 12), where every
// release before it defaulted to 14, which every preset held and so every
// Custom theme forked from one. Every release drew the chrome at the UI size
// itself, so a format-1 or format-2 Platinum theme's UI size 14, the old
// default, reads as the new default 12, and any other saved size, the user's
// own choice, is kept (chrome-round5 finding 2).
//
// Theme format 4: Platinum's desktop icons are Mac OS 8.5's 32 px with
// 10 px names (Geneva 10), where every release before it defaulted to 48
// and 12. An earlier Platinum theme's icon size 48 reads as 32 and its
// icon font size 12 as 10, each on its own; any other saved size is kept.
import "@classicy/appearance-platinum";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type ClassicyTheme,
	getTheme,
	getThemeVars,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { CLASSICY_CUSTOM_THEME_ID } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyCustomTheme";
import {
	compactClassicyThemeFile,
	exportClassicyTheme,
	parseClassicyThemeFile,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFile";
import {
	CLASSICY_FORMAT_1_PLATINUM_HIGHLIGHT,
	CLASSICY_THEME_FORMAT,
	withClassicyCurrentThemeFormat,
	withClassicyFormat2Highlight,
	withClassicyFormat3UiSize,
	withClassicyFormat4DesktopIcons,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFormat.internal";
import {
	CLASSICY_THEME_LINK_KEY,
	readClassicyThemeLink,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeLink";
import { encodeClassicyThemeLinkPayload } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeLinkCodec.internal";
import {
	type ClassicyStore,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";

const OLD = CLASSICY_FORMAT_1_PLATINUM_HIGHLIGHT;

/** The UI size every Platinum preset held before format 3. */
const OLD_UI_SIZE = 14;

/** A Custom theme forked from Platinum's "default" preset by an earlier
 * build: the preset whole, its Highlight the undrawn 0xAAAAAA, its UI size
 * the old default 14. */
const oldFork = (overrides: Partial<ClassicyTheme> = {}): ClassicyTheme => {
	const preset = structuredClone(getTheme("default"));
	return {
		...preset,
		id: CLASSICY_CUSTOM_THEME_ID,
		name: "Custom",
		color: { ...preset.color, highlight: OLD, black: 0x000001 },
		typography: { ...preset.typography, uiSize: OLD_UI_SIZE },
		...overrides,
	};
};

const chrome = (theme: ClassicyTheme) => {
	const vars = getThemeVars(theme) as Record<string, string>;
	return [vars["--chrome-text-font-size"], vars["--ui-font-chrome"]];
};

const accent = () => getTheme("default").color.theme[1];

describe("withClassicyFormat2Highlight", () => {
	it("gives a Platinum theme's undrawn Highlight its accent's highlight", () => {
		const read = withClassicyFormat2Highlight(oldFork());
		expect(read.color.highlight).toBe(read.color.theme[1]);
		expect(read.color.highlight).toBe(0xccccff);
		// Nothing else changes.
		expect(read.color.black).toBe(0x000001);
	});

	it("keeps a theme with no package as Platinum's", () => {
		const { package: _package, ...rest } = oldFork();
		const read = withClassicyFormat2Highlight(rest as ClassicyTheme);
		expect(read.color.highlight).toBe(accent());
	});

	it("leaves any other Highlight, and another package's theme, as they are", () => {
		const chosen = oldFork();
		chosen.color.highlight = 0x000080;
		expect(withClassicyFormat2Highlight(chosen)).toBe(chosen);
		const system7 = oldFork({ package: "system7" });
		expect(withClassicyFormat2Highlight(system7)).toBe(system7);
	});
});

describe("a desktop state saved before theme formats", () => {
	// The shape an earlier build persisted: no `themeFormat`, a Custom theme
	// forked from a preset, active.
	const savedBefore = (custom: ClassicyTheme, themeFormat?: number) => {
		const state = JSON.parse(
			JSON.stringify(DefaultAppManagerState),
		) as ClassicyStore;
		const appearance = state.System.Manager.Appearance as unknown as Record<
			string,
			unknown
		>;
		delete appearance.themeFormat;
		if (themeFormat !== undefined) appearance.themeFormat = themeFormat;
		delete appearance.availableThemes;
		appearance.customThemes = [custom, oldFork({ id: "custom-2" })];
		appearance.activeTheme = structuredClone(custom);
		return state;
	};
	const boot = async (saved: ClassicyStore) => {
		localStorage.setItem("classicyDesktopState", JSON.stringify(saved));
		await import("@classicy/appearance-platinum");
		return await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
	};

	beforeEach(() => {
		vi.resetModules();
		localStorage.clear();
	});
	afterEach(async () => {
		const mod = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
		mod.stopAppManagerPersistence();
		localStorage.clear();
	});

	it("loads a Platinum Custom theme's 0xAAAAAA Highlight as its accent's highlight", async () => {
		const utils = await boot(savedBefore(oldFork()));
		expect(utils.wasHydratedFromStorage()).toBe(true);
		const a = utils.useAppManager.getState().System.Manager.Appearance;
		expect(a.activeTheme.id).toBe(CLASSICY_CUSTOM_THEME_ID);
		expect(a.activeTheme.color.highlight).toBe(a.activeTheme.color.theme[1]);
		expect(a.customThemes?.map((t) => t.color.highlight)).toEqual([
			accent(),
			accent(),
		]);
		// Its selection keeps the lavender it drew, with black text.
		const vars = getThemeVars(a.activeTheme) as Record<string, string>;
		expect(vars["--color-highlight"]).toBe("#ccccff");
		expect(vars["--color-highlight-text"]).toBe("#000001");
		// The state holds the current format, so the next load keeps it.
		expect(a.themeFormat).toBe(CLASSICY_THEME_FORMAT);
		const persisted = utils.sanitizeStateForPersistence(
			utils.useAppManager.getState(),
		).System.Manager.Appearance;
		expect(persisted.themeFormat).toBe(CLASSICY_THEME_FORMAT);
		expect(persisted.customThemes?.[0].color.highlight).toBe(accent());
	});

	it("keeps a Highlight chosen in format 2, the Aluminum crayon's 0xAAAAAA", async () => {
		const utils = await boot(savedBefore(oldFork(), CLASSICY_THEME_FORMAT));
		const a = utils.useAppManager.getState().System.Manager.Appearance;
		expect(a.activeTheme.color.highlight).toBe(OLD);
		expect(a.customThemes?.map((t) => t.color.highlight)).toEqual([OLD, OLD]);
	});

	it("keeps another Highlight, and another package's theme", async () => {
		const chosen = oldFork();
		chosen.color.highlight = 0x000080;
		const saved = savedBefore(chosen);
		const system7 = oldFork({ id: "custom-system7", package: "system7" });
		saved.System.Manager.Appearance.customThemes?.push(system7);
		const utils = await boot(saved);
		const a = utils.useAppManager.getState().System.Manager.Appearance;
		expect(a.activeTheme.color.highlight).toBe(0x000080);
		expect(
			a.customThemes?.find((t) => t.id === "custom-system7")?.color.highlight,
		).toBe(OLD);
	});
});

describe("a version 1 theme file or link", () => {
	const v1 = (theme: ClassicyTheme) =>
		JSON.stringify({ format: "classicy-theme", version: 1, theme });
	const read = (text: string, source?: "file" | "link") => {
		const result = parseClassicyThemeFile(text, source);
		if (!result.ok) throw new Error(result.error);
		return result.theme;
	};

	it("loads a Platinum theme's 0xAAAAAA Highlight as its accent's highlight", () => {
		expect(read(v1(oldFork())).color.highlight).toBe(accent());
		expect(read(v1(oldFork()), "link").color.highlight).toBe(accent());
	});

	it("keeps another Highlight, and another package's theme", () => {
		const chosen = oldFork();
		chosen.color.highlight = 0x000080;
		expect(read(v1(chosen)).color.highlight).toBe(0x000080);
	});

	it("is written as version 4, and a version 4 file keeps 0xAAAAAA", () => {
		const file = JSON.parse(exportClassicyTheme(oldFork()));
		expect(file.version).toBe(4);
		expect(read(exportClassicyTheme(oldFork())).color.highlight).toBe(OLD);
		expect(read(compactClassicyThemeFile(oldFork())).color.highlight).toBe(OLD);
	});

	it("reads a bare theme object as the current format", () => {
		expect(read(JSON.stringify(oldFork())).color.highlight).toBe(OLD);
	});

	it("reads a version 1 link's theme in format 2", async () => {
		const result = await readClassicyThemeLink(
			`#${CLASSICY_THEME_LINK_KEY}=${encodeClassicyThemeLinkPayload(v1(oldFork()))}`,
		);
		expect(result?.ok).toBe(true);
		expect(result?.ok && result.theme.color.highlight).toBe(accent());
	});
});

describe("withClassicyFormat3UiSize", () => {
	it("reads an earlier Platinum theme's old default UI size 14 as the new default 12", () => {
		// Read as is, the old default draws 14-px smoothed Charcoal.
		expect(chrome(oldFork())[0]).toBe("14px");
		const read = withClassicyFormat3UiSize(oldFork());
		expect(read.typography.uiSize).toBe(12);
		const [size, family] = chrome(read);
		expect(size).toBe("12px");
		expect(family.startsWith('"Charcoal 12"')).toBe(true);
		// Nothing else changes.
		expect(read.color.highlight).toBe(OLD);
	});

	it("keeps every other saved size, the user's choice every release drew whole", () => {
		for (const uiSize of [8, 9, 10, 12, 13, 15, 16, 18, 24, 72]) {
			const theme = oldFork({
				typography: { ...oldFork().typography, uiSize },
			});
			// The same object back: nothing read differently.
			expect(withClassicyFormat3UiSize(theme)).toBe(theme);
			const v1 = withClassicyCurrentThemeFormat(theme, undefined);
			expect(v1.typography.uiSize).toBe(uiSize);
			const v2 = withClassicyCurrentThemeFormat(theme, 2);
			expect(v2.typography.uiSize).toBe(uiSize);
		}
	});

	it("leaves another package's theme, and a theme with no UI size, as they are", () => {
		const system7 = oldFork({ package: "system7" });
		expect(withClassicyFormat3UiSize(system7)).toBe(system7);
		const broken = oldFork();
		(broken.typography as { uiSize: unknown }).uiSize = "14";
		expect(withClassicyFormat3UiSize(broken)).toBe(broken);
	});

	it("reads each earlier format's steps, and none in the current format", () => {
		const v1 = withClassicyCurrentThemeFormat(oldFork(), undefined);
		expect([v1.color.highlight, v1.typography.uiSize]).toEqual([accent(), 12]);
		const v2 = withClassicyCurrentThemeFormat(oldFork(), 2);
		expect([v2.color.highlight, v2.typography.uiSize]).toEqual([OLD, 12]);
		const current = oldFork();
		expect(withClassicyCurrentThemeFormat(current, CLASSICY_THEME_FORMAT)).toBe(
			current,
		);
	});
});

describe("a desktop state saved in format 2", () => {
	beforeEach(() => {
		vi.resetModules();
		localStorage.clear();
	});
	afterEach(async () => {
		const mod = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
		mod.stopAppManagerPersistence();
		localStorage.clear();
	});

	const boot = async (themeFormat: number, custom: ClassicyTheme) => {
		const state = JSON.parse(
			JSON.stringify(DefaultAppManagerState),
		) as ClassicyStore;
		const appearance = state.System.Manager.Appearance as unknown as Record<
			string,
			unknown
		>;
		appearance.themeFormat = themeFormat;
		delete appearance.availableThemes;
		appearance.customThemes = [custom];
		appearance.activeTheme = structuredClone(custom);
		localStorage.setItem("classicyDesktopState", JSON.stringify(state));
		await import("@classicy/appearance-platinum");
		return await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
	};

	it("loads a Platinum Custom theme's old default UI size 14 at the Charcoal 12 strike", async () => {
		const utils = await boot(2, oldFork());
		const a = utils.useAppManager.getState().System.Manager.Appearance;
		expect(a.activeTheme.typography.uiSize).toBe(12);
		expect(a.customThemes?.[0].typography.uiSize).toBe(12);
		const [size, family] = chrome(a.activeTheme);
		expect(size).toBe("12px");
		expect(family.startsWith('"Charcoal 12"')).toBe(true);
		expect(a.themeFormat).toBe(CLASSICY_THEME_FORMAT);
		// Its Highlight was read in format 2 already.
		expect(a.activeTheme.color.highlight).toBe(OLD);
	});

	it("keeps a UI size 18 or 12 the user chose before format 3", async () => {
		for (const uiSize of [18, 12]) {
			vi.resetModules();
			localStorage.clear();
			const chosen = oldFork({
				typography: { ...oldFork().typography, uiSize },
			});
			const utils = await boot(2, chosen);
			const a = utils.useAppManager.getState().System.Manager.Appearance;
			expect(a.activeTheme.typography.uiSize).toBe(uiSize);
			expect(a.customThemes?.[0].typography.uiSize).toBe(uiSize);
			expect(chrome(a.activeTheme)[0]).toBe(`${uiSize}px`);
			expect(a.themeFormat).toBe(CLASSICY_THEME_FORMAT);
			utils.stopAppManagerPersistence();
		}
	});

	it("keeps a UI size 14 chosen in format 3 or later", async () => {
		const utils = await boot(CLASSICY_THEME_FORMAT, oldFork());
		const a = utils.useAppManager.getState().System.Manager.Appearance;
		expect(a.activeTheme.typography.uiSize).toBe(14);
		expect(a.customThemes?.[0].typography.uiSize).toBe(14);
	});
});

describe("a version 2 theme file or link", () => {
	const v2 = (theme: ClassicyTheme) =>
		JSON.stringify({ format: "classicy-theme", version: 2, theme });

	it("loads a Platinum theme's UI size 14 as 12, and keeps its Highlight", () => {
		for (const source of ["file", "link"] as const) {
			const result = parseClassicyThemeFile(v2(oldFork()), source);
			if (!result.ok) throw new Error(result.error);
			expect(result.theme.typography.uiSize).toBe(12);
			expect(result.theme.color.highlight).toBe(OLD);
		}
	});

	it("keeps a version 1 or 2 file's UI size 16, the user's choice", () => {
		const theme = oldFork({
			typography: { ...oldFork().typography, uiSize: 16 },
		});
		for (const version of [1, 2]) {
			const result = parseClassicyThemeFile(
				JSON.stringify({ format: "classicy-theme", version, theme }),
			);
			if (!result.ok) throw new Error(result.error);
			expect(result.theme.typography.uiSize).toBe(16);
		}
	});

	it("keeps a current-format file's UI size 14", () => {
		const file = exportClassicyTheme(oldFork());
		const result = parseClassicyThemeFile(file);
		if (!result.ok) throw new Error(result.error);
		expect(result.theme.typography.uiSize).toBe(14);
	});
});

/** A Custom theme forked from Platinum's "default" preset before format 4:
 * its desktop icons the old default 48 with 12 px names. */
const oldIconFork = (
	desktop: Partial<ClassicyTheme["desktop"]> = {},
): ClassicyTheme => {
	const theme = oldFork({
		typography: { ...oldFork().typography, uiSize: 12 },
	});
	return {
		...theme,
		desktop: { ...theme.desktop, iconSize: 48, iconFontSize: 12, ...desktop },
	};
};

describe("withClassicyFormat4DesktopIcons", () => {
	it("reads an earlier Platinum theme's 48 px icons and 12 px names as 32 and 10", () => {
		const old = oldIconFork();
		const read = withClassicyFormat4DesktopIcons(old);
		expect([read.desktop.iconSize, read.desktop.iconFontSize]).toEqual([
			32, 10,
		]);
		// Copy-on-write: the theme read is not touched.
		expect([old.desktop.iconSize, old.desktop.iconFontSize]).toEqual([48, 12]);
	});

	it("reads each of the two on its own, keeping the user's other choice", () => {
		const bigIcons = withClassicyFormat4DesktopIcons(
			oldIconFork({ iconFontSize: 14 }),
		);
		expect([bigIcons.desktop.iconSize, bigIcons.desktop.iconFontSize]).toEqual([
			32, 14,
		]);
		const smallNames = withClassicyFormat4DesktopIcons(
			oldIconFork({ iconSize: 40 }),
		);
		expect([
			smallNames.desktop.iconSize,
			smallNames.desktop.iconFontSize,
		]).toEqual([40, 10]);
	});

	it("keeps every other saved size, and another package's theme", () => {
		const chosen = oldIconFork({ iconSize: 64, iconFontSize: 9 });
		expect(withClassicyFormat4DesktopIcons(chosen)).toBe(chosen);
		const system7 = { ...oldIconFork(), package: "system7" };
		expect(withClassicyFormat4DesktopIcons(system7)).toBe(system7);
	});

	it("is read for formats 1 to 3 and not in the current format", () => {
		for (const format of [undefined, 2, 3]) {
			const read = withClassicyCurrentThemeFormat(oldIconFork(), format);
			expect([read.desktop.iconSize, read.desktop.iconFontSize]).toEqual([
				32, 10,
			]);
		}
		const current = oldIconFork();
		expect(withClassicyCurrentThemeFormat(current, CLASSICY_THEME_FORMAT)).toBe(
			current,
		);
	});
});

describe("a version 3 theme file or link", () => {
	it("loads a Platinum theme's 48 px icons and 12 px names as 32 and 10", () => {
		const text = JSON.stringify({
			format: "classicy-theme",
			version: 3,
			theme: oldIconFork(),
		});
		for (const source of ["file", "link"] as const) {
			const result = parseClassicyThemeFile(text, source);
			if (!result.ok) throw new Error(result.error);
			expect([
				result.theme.desktop.iconSize,
				result.theme.desktop.iconFontSize,
			]).toEqual([32, 10]);
		}
	});

	it("keeps a current-format file's 48 px icons and 12 px names", () => {
		const result = parseClassicyThemeFile(exportClassicyTheme(oldIconFork()));
		if (!result.ok) throw new Error(result.error);
		expect([
			result.theme.desktop.iconSize,
			result.theme.desktop.iconFontSize,
		]).toEqual([48, 12]);
	});
});
