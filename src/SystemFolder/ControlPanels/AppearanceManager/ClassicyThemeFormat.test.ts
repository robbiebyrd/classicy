// Theme format 2: every package draws the Highlight Color. Before it,
// Platinum drew none, and every Platinum preset held 0xAAAAAA, which every
// Custom theme forked from one and every theme file saved from one kept; read
// as is, such a theme would draw every selected row and selected text gray
// (finder-fix2 findings 2 and 6). A format-1 Platinum theme with exactly that
// Highlight reads as its accent's highlight, `color.theme[1]`; a format-2
// theme keeps its Highlight, the Aluminum crayon's 0xAAAAAA included.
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
	withClassicyFormat2Highlight,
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

/** A Custom theme forked from Platinum's "default" preset by an earlier
 * build: the preset whole, its Highlight the undrawn 0xAAAAAA. */
const oldFork = (overrides: Partial<ClassicyTheme> = {}): ClassicyTheme => {
	const preset = structuredClone(getTheme("default"));
	return {
		...preset,
		id: CLASSICY_CUSTOM_THEME_ID,
		name: "Custom",
		color: { ...preset.color, highlight: OLD, black: 0x000001 },
		...overrides,
	};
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

	it("is written as version 2, and a version 2 file keeps 0xAAAAAA", () => {
		const file = JSON.parse(exportClassicyTheme(oldFork()));
		expect(file.version).toBe(2);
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
