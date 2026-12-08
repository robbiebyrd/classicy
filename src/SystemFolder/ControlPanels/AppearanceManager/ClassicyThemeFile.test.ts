import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// getTheme/getAllThemes serve the registered packages' themes: Platinum's.
import "@classicy/appearance-platinum";
import {
	getClassicyAppearancePackage,
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackageRegistry";
import { registerClassicyWallpapers } from "@/Appearance/ClassicyAssetRegistry";
import {
	classicyWallpaperFilename,
	defaultClassicyWallpaper,
	resolveClassicyWallpaper,
} from "@/Appearance/ClassicyWallpaperIndex";
import {
	type ClassicyTheme,
	getAllThemes,
	getTheme,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	assignImportedClassicyThemeIdentity,
	slugifyClassicyThemeName,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyCustomTheme";
import {
	classicyThemeFileAccept,
	classicyThemeFileName,
	downloadClassicyTheme,
	exportClassicyTheme,
	isClassicyForeignThemeFile,
	parseClassicyForeignThemeFile,
	parseClassicyThemeFile,
	portableClassicyThemeBackground,
	readClassicyTheme,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFile";

const theme = (id: string): ClassicyTheme => structuredClone(getTheme(id));

const parseOk = (text: string): ClassicyTheme => {
	const result = parseClassicyThemeFile(text);
	if (!result.ok) throw new Error(result.error);
	return result.theme;
};

const parseError = (text: string): string => {
	const result = parseClassicyThemeFile(text);
	if (result.ok) throw new Error("expected the file to be rejected");
	return result.error;
};

describe("exportClassicyTheme", () => {
	it("wraps the theme in a versioned classicy-theme envelope", () => {
		const file = JSON.parse(exportClassicyTheme(theme("azul")));
		expect(file.format).toBe("classicy-theme");
		expect(file.version).toBe(4);
		expect(file.theme.id).toBe("azul");
		expect(file.theme.name).toBe("Azul");
	});

	it("writes a registered wallpaper as its filename, not this build's URL", () => {
		const azul = theme("azul");
		azul.desktop.backgroundImage = resolveClassicyWallpaper("azul_dark.png");
		expect(azul.desktop.backgroundImage).not.toBe("azul_dark.png");
		const file = JSON.parse(exportClassicyTheme(azul));
		expect(file.theme.desktop.backgroundImage).toBe("azul_dark.png");
	});

	it("writes a filename-held wallpaper as it is", () => {
		const file = JSON.parse(exportClassicyTheme(theme("azul")));
		expect(file.theme.desktop.backgroundImage).toBe("azul_dark.png");
	});

	it("keeps a remote http(s) wallpaper URL", () => {
		const t = theme("default");
		t.desktop.backgroundImage = "https://example.com/bg.png";
		const file = JSON.parse(exportClassicyTheme(t));
		expect(file.theme.desktop.backgroundImage).toBe(
			"https://example.com/bg.png",
		);
	});

	it.each([
		["a custom data: URI", "data:image/png;base64,iVBORw0KGgo="],
		["a blob: URL", "blob:https://x.test/1"],
		["a host-relative path", "/my/own.png"],
		["an unsafe URL", "https://x.test/a.png) ; background:red"],
	])("drops %s to no image", (_label, value) => {
		const t = theme("default");
		t.desktop.backgroundImage = value;
		const file = JSON.parse(exportClassicyTheme(t));
		expect(file.theme.desktop.backgroundImage).toBe("");
	});

	// H-R17: a theme in the store may carry only the families it changed;
	// the file carries the healed theme, so every knob value travels.
	it("writes the knob families a stored theme leaves to its package defaults", () => {
		const t = theme("default");
		const { window, control, button, groupBox, layout } = t.measurements;
		t.measurements = {
			window,
			control,
			button,
			groupBox,
			layout,
			controlStrip: { cellHeight: 30 },
		} as ClassicyTheme["measurements"];
		const written = JSON.parse(exportClassicyTheme(t)).theme.measurements;
		expect(written.controlStrip.cellHeight).toBe(30);
		expect(written.controlStrip.moduleWidth).toBe(30);
		expect(written.pager).toEqual(getTheme("default").measurements.pager);
	});

	it("strips keys the schema does not declare", () => {
		const t = { ...theme("default"), scratch: 1 } as ClassicyTheme;
		expect(JSON.parse(exportClassicyTheme(t)).theme).not.toHaveProperty(
			"scratch",
		);
	});
});

describe("export → import round trip", () => {
	it.each([
		"default",
		"azul",
		"bondi",
		"copper",
		"frenchBlue",
		"sunny",
	])("%s loads back identical", (id) => {
		const original = theme(id);
		expect(parseOk(exportClassicyTheme(original))).toEqual(original);
	});

	it("every bundled theme round-trips", () => {
		for (const original of getAllThemes()) {
			expect(parseOk(exportClassicyTheme(original))).toEqual(original);
		}
	});

	it("loads the wallpaper back by its filename (wallpaper theme)", () => {
		expect(
			parseOk(exportClassicyTheme(theme("default"))).desktop.backgroundImage,
		).toBe("default.png");
	});

	it("loads a theme holding this build's wallpaper URL with the filename", () => {
		const t = theme("default");
		t.desktop.backgroundImage = defaultClassicyWallpaper();
		expect(parseOk(JSON.stringify(t)).desktop.backgroundImage).toBe(
			"default.png",
		);
	});

	it("keeps a color-only theme color-only", () => {
		expect(
			parseOk(exportClassicyTheme(theme("crimson"))).desktop.backgroundImage,
		).toBe("");
	});
});

describe("parseClassicyThemeFile — accepted input", () => {
	it("accepts a bare theme object without the envelope", () => {
		const bare = JSON.stringify(theme("plum"));
		expect(parseOk(bare)).toEqual(theme("plum"));
	});

	it("accepts a bare platinum.json preset naming its wallpaper", () => {
		const t = theme("bondi");
		t.desktop.backgroundImage = "waves_bondi.png";
		expect(parseOk(JSON.stringify(t)).desktop.backgroundImage).toBe(
			"waves_bondi.png",
		);
	});
});

describe("parseClassicyThemeFile — errors", () => {
	const envelope = (body: Record<string, unknown>) =>
		JSON.stringify({ format: "classicy-theme", version: 1, ...body });

	it("reports a file that is not JSON", () => {
		expect(parseError("{ not json")).toBe("This file is not valid JSON.");
	});

	it.each([
		"[]",
		"42",
		'"azul"',
		"null",
	])("reports JSON that is not an object (%s)", (text) => {
		expect(parseError(text)).toBe("This file does not contain a theme.");
	});

	it("reports a different format tag", () => {
		expect(
			parseError(JSON.stringify({ format: "hypercard-stack", version: 1 })),
		).toBe("This file is not a Classicy theme file.");
	});

	it("reports a missing version", () => {
		expect(
			parseError(JSON.stringify({ format: "classicy-theme", theme: {} })),
		).toBe("This theme file has no format version.");
	});

	it("reports a newer format version", () => {
		expect(parseError(envelope({ version: 5, theme: theme("azul") }))).toMatch(
			/newer version of Classicy \(format version 5\)/,
		);
	});

	it("reports an unsupported older version", () => {
		expect(parseError(envelope({ version: 0, theme: theme("azul") }))).toMatch(
			/unsupported format version \(0\)/,
		);
	});

	it("reports an envelope without a theme", () => {
		expect(parseError(envelope({}))).toBe(
			"This theme file does not contain a theme.",
		);
	});

	it("summarizes schema issues with their paths", () => {
		const t = theme("azul") as unknown as {
			color: { select: number; system: number[] };
			sound: { pack: string };
		};
		t.color.select = -1;
		t.color.system = [1, 2, 3];
		t.sound.pack = "sosumi";
		const error = parseError(envelope({ theme: t }));
		expect(error).toMatch(/^This theme has invalid settings: /);
		expect(error).toContain("color.select:");
		expect(error).toContain("color.system:");
		expect(error).toContain("sound.pack:");
	});

	it("lists only the first three issues, counting the rest", () => {
		const t = theme("azul") as unknown as { color: Record<string, number> };
		for (const key of ["outline", "select", "highlight", "black", "white"]) {
			t.color[key] = -1;
		}
		expect(parseError(envelope({ theme: t }))).toMatch(
			/\(and 2 more problems\)\.$/,
		);
	});

	it("rejects an unsafe backgroundImage", () => {
		const t = theme("azul");
		t.desktop.backgroundImage = "javascript:alert(1)";
		expect(parseError(envelope({ theme: t }))).toContain(
			"desktop.backgroundImage:",
		);
	});

	it("rejects a file far larger than any theme", () => {
		expect(parseError(" ".repeat(300 * 1024))).toBe(
			"This file is too large to be a theme.",
		);
	});
});

describe("portableClassicyThemeBackground and the wallpaper index", () => {
	it("maps a resolved registered wallpaper URL back to its filename", () => {
		expect(classicyWallpaperFilename(defaultClassicyWallpaper())).toBe(
			"default.png",
		);
		expect(classicyWallpaperFilename("azul_dark.png")).toBe("azul_dark.png");
		expect(classicyWallpaperFilename("https://x.test/a.png")).toBeUndefined();
	});

	it("maps a wallpaper's data: URI from a library build back to its filename", () => {
		registerClassicyWallpapers("theme-file-test", [
			{
				name: "Inline",
				file: "inline_paper.png",
				src: "data:image/png;base64,SU5MSU5F",
			},
		]);
		expect(
			portableClassicyThemeBackground("data:image/png;base64,SU5MSU5F"),
		).toBe("inline_paper.png");
		expect(portableClassicyThemeBackground("data:image/png;base64,AAAA")).toBe(
			"",
		);
	});

	it("portable references come from the same index", () => {
		expect(portableClassicyThemeBackground(defaultClassicyWallpaper())).toBe(
			"default.png",
		);
		expect(portableClassicyThemeBackground("")).toBe("");
	});
});

describe("classicyThemeFileName", () => {
	it.each([
		["French Blue", "french-blue.classicy-theme.json"],
		["  Azul!! 2 ", "azul-2.classicy-theme.json"],
		["***", "theme.classicy-theme.json"],
	])("%s → %s", (name, expected) => {
		expect(classicyThemeFileName({ name })).toBe(expected);
	});

	it("slugs long hyphen runs in linear time", () => {
		expect(slugifyClassicyThemeName(`a${"-".repeat(100_000)}b`)).toBe("a-b");
	});
});

describe("assignImportedClassicyThemeIdentity", () => {
	const named = (id: string, name: string) =>
		({ ...theme("default"), id, name }) as ClassicyTheme;
	const builtIns = getAllThemes();

	it("derives custom-<slug> from the name and ignores the file's id", () => {
		const out = assignImportedClassicyThemeIdentity(
			named("azul", "Midnight Oil"),
			builtIns,
		);
		expect(out.id).toBe("custom-midnight-oil");
		expect(out.name).toBe("Midnight Oil");
	});

	// The Finder's Duplicate naming (Mac OS 9 Help, "Duplicating items in
	// the Finder"): " copy" on the whole name, then " copy 1", " copy 2", …
	it("names a name already taken by a built-in as the Finder names a copy, ignoring case", () => {
		const out = assignImportedClassicyThemeIdentity(
			named("x", "azul"),
			builtIns,
		);
		expect(out.name).toBe("azul copy");
		expect(out.id).toBe("custom-azul-copy");
	});

	it("never counts up a number the name ends with", () => {
		const existing = [...builtIns, named("custom-azul-2", "Azul 2")];
		const out = assignImportedClassicyThemeIdentity(
			named("x", "Azul 2"),
			existing,
		);
		expect(out.name).toBe("Azul 2 copy");
		expect(out.id).toBe("custom-azul-2-copy");
		const system7 = assignImportedClassicyThemeIdentity(
			named("x", "System 7"),
			[named("system7", "System 7")],
		);
		expect(system7.name).toBe("System 7 copy");
	});

	it("numbers repeated imports copy 1, copy 2, …", () => {
		const existing = [...builtIns];
		const names: string[] = [];
		for (let i = 0; i < 4; i++) {
			const out = assignImportedClassicyThemeIdentity(
				named("x", "Bondi"),
				existing,
			);
			existing.push(out);
			names.push(out.name);
		}
		expect(names).toEqual([
			"Bondi copy",
			"Bondi copy 1",
			"Bondi copy 2",
			"Bondi copy 3",
		]);
		expect(existing.slice(-4).map((t) => t.id)).toEqual([
			"custom-bondi-copy",
			"custom-bondi-copy-1",
			"custom-bondi-copy-2",
			"custom-bondi-copy-3",
		]);
	});

	// The Mac OS 8.1 Finder, observed on Infinite Mac in story 0232-tj2's
	// re-review: duplicating "zed" four times made "zed copy", "zed copy 1",
	// "zed copy 2", "zed copy 3"; then duplicating "zed copy 1" made "zed
	// copy 4" and duplicating "zed copy" made "zed copy 5".
	const importInto = (existing: ClassicyTheme[], name: string) => {
		const out = assignImportedClassicyThemeIdentity(named("x", name), existing);
		existing.push(out);
		return out.name;
	};

	it("numbers four imports of one name as the Finder numbers four duplicates", () => {
		const existing = [named("zed", "zed")];
		expect(
			["zed", "zed", "zed", "zed"].map((n) => importInto(existing, n)),
		).toEqual(["zed copy", "zed copy 1", "zed copy 2", "zed copy 3"]);
	});

	it("continues the numbering for a copy of a copy, as the Finder does", () => {
		const existing = [named("zed", "zed")];
		for (let i = 0; i < 4; i++) importInto(existing, "zed");
		expect(importInto(existing, "zed copy 1")).toBe("zed copy 4");
		expect(importInto(existing, "zed copy")).toBe("zed copy 5");
		// Never a copy suffix stacked on another.
		expect(existing.map((t) => t.name).join("|")).not.toMatch(
			/copy( \d+)? copy/,
		);
	});

	it("starts a copy of a copy from the base name's first free copy", () => {
		// A theme named "Bondi copy 1", imported where only it exists, takes
		// the base name's first free copy name by the same rule: "Bondi copy".
		expect(
			assignImportedClassicyThemeIdentity(named("x", "Bondi copy 1"), [
				...builtIns,
				named("b", "Bondi copy 1"),
			]).name,
		).toBe("Bondi copy");
		// The suffix is matched without regard to case, like the names.
		expect(
			assignImportedClassicyThemeIdentity(named("x", "Bondi COPY"), [
				...builtIns,
				named("a", "Bondi copy"),
			]).name,
		).toBe("Bondi copy 1");
	});

	it("appends -2, -3 … when the id is taken by a differently named theme", () => {
		const existing = [
			...builtIns,
			named("custom-ocean", "Something Else"),
			named("custom-ocean-2", "Another"),
		];
		const out = assignImportedClassicyThemeIdentity(
			named("x", "Ocean"),
			existing,
		);
		expect(out.name).toBe("Ocean");
		expect(out.id).toBe("custom-ocean-3");
	});

	it("never takes the Custom fork slot's id", () => {
		const out = assignImportedClassicyThemeIdentity(named("custom", "-"), []);
		expect(out.id).toBe("custom-theme");
		expect(out.id).not.toBe("custom");
	});

	it("keeps disambiguated names within the 64-character limit", () => {
		const long = "N".repeat(64);
		const out = assignImportedClassicyThemeIdentity(named("x", long), [
			named("y", long),
		]);
		expect(out.name.length).toBeLessThanOrEqual(64);
		expect(out.name).toBe(`${"N".repeat(59)} copy`);
		const again = assignImportedClassicyThemeIdentity(named("x", long), [
			named("y", long),
			out,
		]);
		expect(again.name).toBe(`${"N".repeat(57)} copy 1`);
	});

	it("does not mutate its input", () => {
		const input = named("azul", "Azul");
		assignImportedClassicyThemeIdentity(input, builtIns);
		expect(input.id).toBe("azul");
		expect(input.name).toBe("Azul");
	});
});

describe("downloadClassicyTheme", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
	});

	it("downloads <name>.classicy-theme.json holding the exported file", async () => {
		let blob: Blob | undefined;
		const createObjectURL = vi.fn((b: Blob) => {
			blob = b;
			return "blob:theme";
		});
		const revokeObjectURL = vi.fn();
		// A real URL class (the schema parses URLs) with the blob statics mocked.
		vi.stubGlobal(
			"URL",
			class extends URL {
				static createObjectURL = createObjectURL;
				static revokeObjectURL = revokeObjectURL;
			},
		);
		const click = vi
			.spyOn(HTMLAnchorElement.prototype, "click")
			.mockImplementation(function (this: HTMLAnchorElement) {
				expect(this.download).toBe("french-blue.classicy-theme.json");
				expect(this.href).toBe("blob:theme");
			});

		const t = theme("frenchBlue");
		expect(downloadClassicyTheme(t)).toEqual({ ok: true });
		expect(click).toHaveBeenCalledTimes(1);
		expect(revokeObjectURL).toHaveBeenCalledWith("blob:theme");
		expect(blob?.type).toBe("application/json");
		expect(await blob?.text()).toBe(exportClassicyTheme(t));
	});

	it("refuses a theme that would not load back, without downloading", () => {
		const click = vi.spyOn(HTMLAnchorElement.prototype, "click");
		const t = theme("azul") as unknown as { sound: { pack: string } };
		t.sound.pack = "sosumi";
		const result = downloadClassicyTheme(t as unknown as ClassicyTheme);
		expect(result.ok).toBe(false);
		expect(click).not.toHaveBeenCalled();
	});
});

describe("theme files written before metric groups existed", () => {
	it("a saved v1 file without metric groups round-trips with the full block", () => {
		const file = JSON.parse(exportClassicyTheme(theme("default")));
		file.theme.measurements = {
			window: {
				borderSize: 1,
				controlSize: 12,
				paddingSize: 6,
				scrollbarSize: 17,
			},
		};
		const loaded = parseOk(JSON.stringify(file));
		expect(loaded.measurements.layout.dialogEdge).toBe(12);
		expect(loaded.measurements.window.titleBarHeight).toBe(19);

		const exported = JSON.parse(exportClassicyTheme(loaded));
		expect(exported.theme.measurements.layout.dialogEdge).toBe(12);
		expect(exported.theme.measurements.groupBox.gap).toBe(12);
	});
});

describe("theme files and appearance packages", () => {
	// A Platinum theme file reads only while Platinum is registered, and each
	// test below starts from a reset registry.
	const platinum = getClassicyAppearancePackage("platinum");
	beforeEach(() => {
		if (platinum) registerClassicyAppearancePackage(platinum);
	});
	afterEach(() => resetClassicyAppearancePackagesForTests());

	it("writes the package id", () => {
		const file = JSON.parse(exportClassicyTheme(theme("default")));
		expect(file.theme.package).toBe("platinum");
	});

	// A saved reference's `defaults` flag (0147-qyy) is persisted state, not
	// theme data: a theme file or import carrying one never keeps it.
	it("strips a saved reference's defaults flag", () => {
		const file = JSON.parse(exportClassicyTheme(theme("default")));
		file.theme.defaults = true;
		expect(parseOk(JSON.stringify(file))).not.toHaveProperty("defaults");
		const read = readClassicyTheme({ ...theme("default"), defaults: true });
		expect(read.ok && read.theme).not.toHaveProperty("defaults");
	});

	it("a v1 file without package loads as platinum", () => {
		const file = JSON.parse(exportClassicyTheme(theme("azul")));
		delete file.theme.package;
		expect(parseOk(JSON.stringify(file)).package).toBe("platinum");
	});

	// The default package gets no special case (plan 0015-kxa 1.2): it is
	// installed only while it is registered, like any other package.
	it("refuses a platinum theme while Platinum is not registered", () => {
		const file = exportClassicyTheme(theme("azul"));
		resetClassicyAppearancePackagesForTests();
		expect(
			readClassicyTheme({ ...theme("azul"), package: "platinum" }),
		).toEqual({
			ok: false,
			error:
				'This theme needs the "platinum" appearance package, which is not installed.',
		});
		expect(parseError(file)).toBe(
			'This theme needs the "platinum" appearance package, which is not installed.',
		);
	});

	it("refuses a theme for an uninstalled package", () => {
		resetClassicyAppearancePackagesForTests();
		const file = JSON.parse(exportClassicyTheme(theme("azul")));
		file.theme.package = "irix";
		expect(parseError(JSON.stringify(file))).toBe(
			'This theme needs the "irix" appearance package, which is not installed.',
		);
	});
});

// A package's importer for another system's theme files (Windows 98's
// `.theme`): Load Theme… offers its extensions while the package is active
// and validates what it returns as a Classicy theme file's theme.
describe("theme files read by a package's importer", () => {
	// The theme's package must be registered: the registry is reset above.
	const platinum = getClassicyAppearancePackage("platinum");
	beforeEach(() => {
		if (platinum) registerClassicyAppearancePackage(platinum);
	});
	afterEach(() => resetClassicyAppearancePackagesForTests());
	const theme = () => ({
		...structuredClone(getTheme("default")),
		name: "Jungle",
	});

	it("accepts JSON alone without an importer, and the importer's extensions with one", () => {
		expect(classicyThemeFileAccept()).toBe("application/json,.json");
		expect(classicyThemeFileAccept({ extensions: [".theme"] })).toBe(
			"application/json,.json,.theme",
		);
		expect(
			isClassicyForeignThemeFile("Jungle.THEME", { extensions: [".theme"] }),
		).toBe(true);
		expect(
			isClassicyForeignThemeFile("jungle.json", { extensions: [".theme"] }),
		).toBe(false);
		expect(isClassicyForeignThemeFile("Jungle.theme")).toBe(false);
	});

	it("validates the importer's theme as a theme file's", () => {
		const read = vi.fn(() => ({ ok: true as const, theme: theme() }));
		const result = parseClassicyForeignThemeFile("[Theme]", "Jungle.theme", {
			extensions: [".theme"],
			read,
		});
		expect(read).toHaveBeenCalledWith("[Theme]", "Jungle.theme");
		expect(result).toMatchObject({ ok: true, theme: { name: "Jungle" } });
		// Unsafe or invalid values never pass.
		const bad = parseClassicyForeignThemeFile("x", "bad.theme", {
			extensions: [".theme"],
			read: () => ({
				ok: true,
				theme: { ...theme(), typography: { ...theme().typography, ui: "x;}" } },
			}),
		});
		expect(bad.ok).toBe(false);
	});

	it("reports the importer's refusal, a throw or a malformed answer as a failure", () => {
		const importer = (read: () => unknown) => ({
			extensions: [".theme"],
			read: read as never,
		});
		expect(
			parseClassicyForeignThemeFile(
				"x",
				"a.theme",
				importer(() => ({ ok: false, error: "Not a Windows theme." })),
			),
		).toEqual({ ok: false, error: "Not a Windows theme." });
		expect(
			parseClassicyForeignThemeFile(
				"x",
				"a.theme",
				importer(() => {
					throw new Error("boom");
				}),
			),
		).toEqual({ ok: false, error: "This theme file could not be read." });
		expect(
			parseClassicyForeignThemeFile(
				"x",
				"a.theme",
				importer(() => "nope"),
			).ok,
		).toBe(false);
		expect(
			parseClassicyForeignThemeFile(
				"x".repeat(300 * 1024),
				"a.theme",
				importer(() => ({ ok: true, theme: theme() })),
			),
		).toEqual({ ok: false, error: "This file is too large to be a theme." });
	});
});
