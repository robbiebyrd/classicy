import { act, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type ClassicyAssetTree,
	classicyAssetVarName,
	registerClassicyAssets,
	registerClassicyCursors,
	registerClassicySystemArt,
	registerClassicyWallpapers,
	resetClassicyAssets,
	resolveClassicyAsset,
	resolveClassicyOwnAsset,
	subscribeClassicyAssets,
	useClassicyAsset,
	useClassicyAssetTree,
	useClassicyAssetVars,
	useClassicyOwnAsset,
} from "@/Appearance/ClassicyAssetRegistry";
import { isClassicyAssetSource } from "@/Appearance/ClassicyAssetSource";
import {
	type ClassicyLogEntry,
	registerClassicyLogSink,
	unregisterClassicyLogSink,
} from "@/SystemFolder/SystemResources/Log/ClassicyLog";

const captureHook = <T>(hook: () => T) => {
	const seen: T[] = [];
	const Probe = () => {
		seen.push(hook());
		return null;
	};
	render(createElement(Probe));
	return seen;
};

describe("ClassicyAssetRegistry", () => {
	beforeEach(() => {
		resetClassicyAssets();
	});

	it("resolves a dotted path in the platinum tree", () => {
		registerClassicyAssets("icons", "platinum", { system: { apple: "a.png" } });
		expect(resolveClassicyAsset("icons", "system.apple")).toBe("a.png");
		expect(resolveClassicyAsset("icons", "system")).toBeUndefined();
		expect(resolveClassicyAsset("icons", "system.missing")).toBeUndefined();
	});

	it("deep-merges instead of replacing a namespace (audit §4.1)", () => {
		registerClassicyAssets("icons", "platinum", {
			system: { apple: "a", help: "h", files: { file: "f", document: "d" } },
		});
		registerClassicyAssets("icons", "platinum", { system: { alias: "x" } });
		expect(resolveClassicyAsset("icons", "system.apple")).toBe("a");
		expect(resolveClassicyAsset("icons", "system.files.document")).toBe("d");
		expect(resolveClassicyAsset("icons", "system.alias")).toBe("x");
		const seen = captureHook(() => useClassicyAssetTree("icons"));
		const tree = seen[0] as { system: ClassicyAssetTree };
		expect(Object.keys(tree.system)).toHaveLength(4);
	});

	it("a later registration of the same leaf replaces it", () => {
		registerClassicyAssets("icons", "platinum", { system: { alias: "x" } });
		registerClassicyAssets("icons", "platinum", { system: { alias: "y" } });
		expect(resolveClassicyAsset("icons", "system.alias")).toBe("y");
	});

	it("falls back from the active package to platinum, then undefined", () => {
		registerClassicyAssets("icons", "platinum", { a: "p" });
		registerClassicyAssets("icons", "other", { b: "o" });
		expect(resolveClassicyAsset("icons", "a", "other")).toBe("p");
		expect(resolveClassicyAsset("icons", "b", "other")).toBe("o");
		expect(resolveClassicyAsset("icons", "b")).toBeUndefined();
	});

	it("resolveClassicyOwnAsset reads the package's own tree, never the default package's", () => {
		registerClassicySystemArt("platinum", { appleMenu: "apple.png" });
		registerClassicySystemArt("other", { startMenuBanner: "banner.webp" });
		expect(resolveClassicyAsset("systemArt", "appleMenu", "other")).toBe(
			"apple.png",
		);
		expect(
			resolveClassicyOwnAsset("systemArt", "appleMenu", "other"),
		).toBeUndefined();
		expect(
			resolveClassicyOwnAsset("systemArt", "startMenuBanner", "other"),
		).toBe("banner.webp");
		expect(resolveClassicyOwnAsset("systemArt", "appleMenu", "platinum")).toBe(
			"apple.png",
		);
		registerClassicySystemArt(
			"other",
			{ appleMenu: "flag-bw.webp" },
			{ variant: "bw" },
		);
		expect(
			resolveClassicyOwnAsset("systemArt", "appleMenu", "other", "bw"),
		).toBe("flag-bw.webp");
		expect(
			resolveClassicyOwnAsset("systemArt", "appleMenu", "other", ""),
		).toBeUndefined();
	});

	it("useClassicyOwnAsset follows the active package's own registrations", () => {
		const Probe = () =>
			createElement(
				"span",
				{ "data-testid": "own" },
				useClassicyOwnAsset("systemArt", "startMenuBanner") ?? "none",
			);
		const { getByTestId } = render(createElement(Probe));
		expect(getByTestId("own").textContent).toBe("none");
		act(() =>
			registerClassicySystemArt("platinum", { startMenuBanner: "b.webp" }),
		);
		expect(getByTestId("own").textContent).toBe("b.webp");
	});

	it("notifies subscribers once per registration", () => {
		const listener = vi.fn();
		const unsubscribe = subscribeClassicyAssets(listener);
		registerClassicyAssets("icons", "platinum", { a: "p" });
		expect(listener).toHaveBeenCalledTimes(1);
		unsubscribe();
		registerClassicyAssets("icons", "platinum", { a: "q" });
		expect(listener).toHaveBeenCalledTimes(1);
	});

	it("useClassicyAsset re-renders when its path is re-registered after mount", () => {
		const Probe = () => {
			const src = useClassicyAsset("systemArt", "appleMenu");
			return createElement("span", { "data-testid": "probe" }, src ?? "");
		};
		const { getByTestId } = render(createElement(Probe));
		expect(getByTestId("probe").textContent).toBe("");
		act(() =>
			registerClassicySystemArt("platinum", { appleMenu: "apple.png" }),
		);
		expect(getByTestId("probe").textContent).toBe("apple.png");
	});

	it("useClassicyAssetTree returns a stable merged copy until the version changes", () => {
		registerClassicyAssets("icons", "platinum", { a: "p" });
		const first = captureHook(() => useClassicyAssetTree("icons"))[0];
		const second = captureHook(() => useClassicyAssetTree("icons"))[0];
		expect(second).toBe(first);
		act(() => registerClassicyAssets("icons", "platinum", { b: "q" }));
		const third = captureHook(() => useClassicyAssetTree("icons"))[0];
		expect(third).not.toBe(first);
		(third as ClassicyAssetTree).a = "mutated";
		expect(resolveClassicyAsset("icons", "a")).toBe("p");
	});

	it("useClassicyAssetVars emits kebab-cased url() variables for cursors and system art", () => {
		registerClassicyCursors("platinum", {
			resizeLr: "lr.png",
			arrow: "arrow.svg",
		});
		registerClassicySystemArt("platinum", { windowStripesRed: "red.svg" });
		const vars = captureHook(() => useClassicyAssetVars())[0];
		expect(vars).toEqual({
			"--classicy-cursor-resize-lr": 'url("lr.png")',
			"--classicy-cursor-arrow": 'url("arrow.svg")',
			"--classicy-art-window-stripes-red": 'url("red.svg")',
		});
	});

	it("useClassicyAssetVars leaves pixel-art sources out (they are not CSS images)", () => {
		registerClassicySystemArt("platinum", {
			windowStripesRed: "red.svg",
			controlStripModuleArrow: "data:text/x-classicy-pixel-art,K.%0AKK",
			// Every spelling of the pixel-art MIME is pixel art, never a variable.
			controlStripTab: "data:text/x-classicy-pixel-art;charset=utf-8,KK",
			popUpSliderThumb: "data:TEXT/X-CLASSICY-PIXEL-ART;base64,S0s=",
		});
		const vars = captureHook(() => useClassicyAssetVars())[0];
		expect(vars).toEqual({
			"--classicy-art-window-stripes-red": 'url("red.svg")',
		});
		expect(resolveClassicyAsset("systemArt", "controlStripModuleArrow")).toBe(
			"data:text/x-classicy-pixel-art,K.%0AKK",
		);
	});

	it("registerClassicyWallpapers keys the tree by name", () => {
		registerClassicyWallpapers("platinum", [
			{ name: "Azul Dark", src: "azul_dark.png" },
		]);
		expect(resolveClassicyAsset("wallpapers", "Azul Dark")).toBe(
			"azul_dark.png",
		);
	});

	it("classicyAssetVarName", () => {
		expect(classicyAssetVarName("cursors", "resizeNwse")).toBe(
			"--classicy-cursor-resize-nwse",
		);
		expect(classicyAssetVarName("systemArt", "sadMac")).toBe(
			"--classicy-art-sad-mac",
		);
	});

	it("isClassicyAssetSource accepts URLs and data URIs, refuses other schemes", () => {
		expect(isClassicyAssetSource("a.png")).toBe(true);
		expect(isClassicyAssetSource("https://x.test/a.png")).toBe(true);
		expect(isClassicyAssetSource("data:image/svg+xml,<svg a='1'/>")).toBe(true);
		expect(isClassicyAssetSource("javascript:alert(1)")).toBe(false);
		expect(isClassicyAssetSource('a").png')).toBe(false);
		expect(isClassicyAssetSource("")).toBe(false);
	});

	describe("source validation", () => {
		const entries: ClassicyLogEntry[] = [];

		beforeEach(() => {
			entries.length = 0;
			vi.spyOn(console, "warn").mockImplementation(() => {});
			registerClassicyLogSink({
				id: "asset-validation-test",
				onLog: (entry) => entries.push(entry),
			});
		});

		afterEach(() => {
			unregisterClassicyLogSink("asset-validation-test");
			vi.restoreAllMocks();
		});

		it.each([
			['a").png', "close-paren and quote"],
			['a"b.png', "quote"],
			["javascript:alert(1)", "javascript: scheme"],
			["", "empty string"],
		])("skips a cursor and a system-art source %j (%s), keeps valid siblings, and never emits a variable for it", (bad) => {
			registerClassicyCursors("platinum", {
				hand: bad,
				arrow: "arrow.svg",
			});
			registerClassicySystemArt("platinum", {
				aliasBadge: bad,
				sadMac: "sad.png",
			});
			expect(resolveClassicyAsset("cursors", "hand")).toBeUndefined();
			expect(resolveClassicyAsset("systemArt", "aliasBadge")).toBeUndefined();
			expect(resolveClassicyAsset("cursors", "arrow")).toBe("arrow.svg");
			expect(resolveClassicyAsset("systemArt", "sadMac")).toBe("sad.png");
			const vars = captureHook(() => useClassicyAssetVars())[0];
			expect(vars).toEqual({
				"--classicy-cursor-arrow": 'url("arrow.svg")',
				"--classicy-art-sad-mac": 'url("sad.png")',
			});
			const warnings = entries.filter((e) => e.level === "warn");
			expect(warnings.map((e) => e.message)).toEqual([
				expect.stringContaining('cursors asset "hand" for package "platinum"'),
				expect.stringContaining(
					'systemArt asset "aliasBadge" for package "platinum"',
				),
			]);
		});

		it("skips an invalid nested icon leaf, naming its dotted path, and registers the rest of the tree", () => {
			registerClassicyAssets("icons", "mine", {
				system: { alias: "javascript:alert(1)", apple: "a.png" },
				ui: { ok: "ok.png" },
			});
			expect(
				resolveClassicyAsset("icons", "system.alias", "mine"),
			).toBeUndefined();
			expect(resolveClassicyAsset("icons", "system.apple", "mine")).toBe(
				"a.png",
			);
			expect(resolveClassicyAsset("icons", "ui.ok", "mine")).toBe("ok.png");
			expect(entries.map((e) => e.message)).toEqual([
				expect.stringContaining(
					'icons asset "system.alias" for package "mine"',
				),
			]);
		});

		it("omits a subtree whose leaves are all invalid, so it cannot turn a valid leaf into an empty namespace", () => {
			registerClassicyAssets("icons", "platinum", {
				system: { alias: "alias.png" },
			});
			registerClassicyAssets("icons", "platinum", {
				system: { alias: { badge: "javascript:alert(1)" } },
			});
			expect(resolveClassicyAsset("icons", "system.alias")).toBe("alias.png");
			expect(entries.map((e) => e.message)).toEqual([
				expect.stringContaining(
					'icons asset "system.alias.badge" for package "platinum"',
				),
			]);
		});

		it("skips an invalid wallpaper source", () => {
			registerClassicyWallpapers("platinum", [
				{ name: "Bad", src: 'x").png' },
				{ name: "Good", src: "good.png" },
			]);
			expect(resolveClassicyAsset("wallpapers", "Bad")).toBeUndefined();
			expect(resolveClassicyAsset("wallpapers", "Good")).toBe("good.png");
		});

		it("still accepts data: URIs and http(s) URLs", () => {
			registerClassicyCursors("platinum", {
				arrow: "data:image/svg+xml,<svg a='1'/>",
				hand: "https://x.test/hand.png",
			});
			expect(resolveClassicyAsset("cursors", "arrow")).toMatch(/^data:/);
			expect(resolveClassicyAsset("cursors", "hand")).toBe(
				"https://x.test/hand.png",
			);
			expect(entries).toHaveLength(0);
		});
	});

	describe("system-art keys and forms", () => {
		const entries: ClassicyLogEntry[] = [];
		const warnings = () =>
			entries.filter((e) => e.level === "warn").map((e) => e.message);

		beforeEach(() => {
			entries.length = 0;
			vi.spyOn(console, "warn").mockImplementation(() => {});
			registerClassicyLogSink({
				id: "system-art-keys-test",
				onLog: (entry) => entries.push(entry),
			});
		});

		afterEach(() => {
			unregisterClassicyLogSink("system-art-keys-test");
			vi.restoreAllMocks();
			vi.unstubAllEnvs();
		});

		// The Control Strip and pop-up slider keys are drawn by ClassicyPixelArt
		// from pixel-art rows; an image there draws nothing.
		it("warns when a package registers a plain image for a pixel-art key", () => {
			registerClassicySystemArt("test-pack", {
				controlStripTab: "tab.svg",
				controlStripModuleArrow: "data:text/x-classicy-pixel-art,K.%0AKK",
			});
			expect(warnings()).toEqual([
				expect.stringMatching(
					/"controlStripTab" for package "test-pack".*pixel-art rows.*draws nothing/,
				),
			]);
			// It is still registered: the warning explains, it does not refuse.
			expect(
				resolveClassicyAsset("systemArt", "controlStripTab", "test-pack"),
			).toBe("tab.svg");
		});

		it("warns when a package registers pixel art for an image key", () => {
			registerClassicySystemArt("test-pack", {
				windowGrip: "data:text/x-classicy-pixel-art,KK",
			});
			expect(warnings()).toEqual([
				expect.stringMatching(
					/"windowGrip" for package "test-pack".*not an image.*draws nothing/,
				),
			]);
		});

		it("warns in development about a key outside ClassicySystemArtKey", () => {
			vi.stubEnv("NODE_ENV", "development");
			registerClassicySystemArt("test-pack", {
				// A removed key (E25), from a JS host or a cast.
				...({ titleBarCapLeft: "cap.svg" } as object),
				sadMac: "sad.png",
			});
			expect(warnings()).toEqual([
				expect.stringMatching(
					/unknown system-art key "titleBarCapLeft" for package "test-pack"/,
				),
			]);
		});

		it("takes the four other badges as system art", () => {
			vi.stubEnv("NODE_ENV", "development");
			const badges = {
				sharedBadge: "s.png",
				mountedBadge: "m.png",
				lockedBadge: "l.png",
				scriptBadge: "c.png",
			};
			registerClassicySystemArt("test-pack", badges);
			expect(warnings()).toEqual([]);
			for (const [key, file] of Object.entries(badges))
				expect(resolveClassicyAsset("systemArt", key, "test-pack"), key).toBe(
					file,
				);
			// The core registers no picture of its own for them.
			expect(
				resolveClassicyAsset("systemArt", "lockedBadge", "platinum"),
			).toBeUndefined();
		});

		it("says nothing about an unknown key in production", () => {
			vi.stubEnv("NODE_ENV", "production");
			registerClassicySystemArt("test-pack", {
				...({ titleBarCapLeft: "cap.svg" } as object),
			});
			expect(warnings()).toEqual([]);
		});

		it("registers nothing to warn about for well-formed art", () => {
			registerClassicySystemArt("test-pack", {
				sadMac: "sad.png",
				popUpSliderThumb: "data:text/x-classicy-pixel-art,KK",
			});
			expect(warnings()).toEqual([]);
		});

		// `triangle` and `downArrow` are aliases of `submenuArrow` and
		// `popupArrows`: registering either name registers both.
		it("resolves an alias to its key's art, either way round", () => {
			registerClassicySystemArt("test-pack", {
				submenuArrow: "sub.svg",
				downArrow: "down.svg",
			});
			expect(resolveClassicyAsset("systemArt", "triangle", "test-pack")).toBe(
				"sub.svg",
			);
			expect(
				resolveClassicyAsset("systemArt", "popupArrows", "test-pack"),
			).toBe("down.svg");
			expect(warnings()).toEqual([]);
		});

		it("an alias follows a later registration of its key", () => {
			registerClassicySystemArt("test-pack", { triangle: "first.svg" });
			registerClassicySystemArt("test-pack", { submenuArrow: "second.svg" });
			expect(resolveClassicyAsset("systemArt", "triangle", "test-pack")).toBe(
				"second.svg",
			);
			expect(
				resolveClassicyAsset("systemArt", "submenuArrow", "test-pack"),
			).toBe("second.svg");
		});

		it("the key wins, with a warning, when one call gives an alias other art", () => {
			registerClassicySystemArt("test-pack", {
				submenuArrow: "sub.svg",
				triangle: "tri.svg",
			});
			expect(resolveClassicyAsset("systemArt", "triangle", "test-pack")).toBe(
				"sub.svg",
			);
			expect(warnings()).toEqual([
				expect.stringMatching(/"triangle" is an alias of "submenuArrow"/),
			]);
		});
	});
});
