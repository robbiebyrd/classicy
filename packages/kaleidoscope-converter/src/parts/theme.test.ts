import { readFileSync } from "node:fs";
import type { ThemeManifest } from "@khawkins98/scriptoscope";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readScheme, type SchemeSource } from "../read.ts";
import { convertTheme } from "./theme.ts";

let source: SchemeSource;
beforeAll(async () => {
	source = await readScheme(
		new Uint8Array(
			readFileSync(
				new URL(
					"../../test/fixtures/scriptoscope-reference/scheme.rsrc",
					import.meta.url,
				),
			),
		),
	);
});
afterAll(() => source.dispose());

const PATTERN = "ppats/ppat-17-desktop-pattern.png";

/** The source with other header colors or patterns in its manifest. */
const withManifest = (
	change: Pick<ThemeManifest, "headerColors" | "patterns">,
): SchemeSource => ({
	...source,
	loaded: {
		...source.loaded,
		manifest: { ...source.loaded.manifest, ...change },
	},
});

const reportOf = ({ reports }: ReturnType<typeof convertTheme>, part: string) =>
	reports.find((each) => each.part === part);

describe("convertTheme", () => {
	it("takes the window colors from the header colors", () => {
		const converted = convertTheme(source, []);
		expect(converted.theme.windowColors).toEqual({
			frame: 0xf2ede1,
			border: 0x1a1813,
			borderOutset: 0xfffcf3,
			borderInset: 0xc6bcab,
		});
		expect(reportOf(converted, "theme.colors")).toEqual({
			part: "theme.colors",
			status: "exact",
		});
	});

	it.each([
		["no header colors", undefined],
		["no active header colors", { inactive: { fill: "#f4f0e6" } }],
		["empty header colors", { active: {} }],
	])("keeps Platinum's window colors for a scheme with %s", (_, headerColors) => {
		const converted = convertTheme(withManifest({ headerColors }), []);
		expect(converted.theme.windowColors).toEqual({});
		expect(reportOf(converted, "theme.colors")).toEqual({
			part: "theme.colors",
			status: "not-converted",
			reason: "the scheme has no header colors",
		});
	});

	it("says so when a header color is missing", () => {
		const converted = convertTheme(
			withManifest({ headerColors: { active: { fill: "#000000" } } }),
			[],
		);
		expect(converted.theme.windowColors).toEqual({ frame: 0 });
		expect(reportOf(converted, "theme.colors")).toEqual({
			part: "theme.colors",
			status: "approximate",
			reason: "the scheme lacks some of the header colors",
		});
	});

	it("takes the desktop pattern as the wallpaper", () => {
		const converted = convertTheme(source, []);
		const { wallpaper } = converted.theme;
		expect([wallpaper?.width, wallpaper?.height]).toEqual([8, 8]);
		expect(wallpaper).toEqual(source.asset(PATTERN));
		expect(reportOf(converted, "desktop.pattern")).toEqual({
			part: "desktop.pattern",
			status: "exact",
		});
	});

	// Scriptoscope's key is the name the scheme's author gave the resource, or
	// `ppat-<id>` for one with no name.
	it.each([
		["without a name", "ppat-17"],
		["under another name", "marble-backdrop"],
	])("finds the desktop pattern %s by its resource id", (_, key) => {
		const converted = convertTheme(
			withManifest({
				patterns: {
					"utility-pattern": { asset: "none.png", sourcePpatId: 42 },
					[key]: { asset: PATTERN, sourcePpatId: 17 },
				},
			}),
			[],
		);
		expect(converted.theme.wallpaper).toEqual(source.asset(PATTERN));
		expect(reportOf(converted, "desktop.pattern")).toEqual({
			part: "desktop.pattern",
			status: "exact",
		});
	});

	it("takes the pattern named the desktop pattern before the one with its id", () => {
		const converted = convertTheme(
			withManifest({
				patterns: {
					other: { asset: "none.png", sourcePpatId: 17 },
					"desktop-pattern": { asset: PATTERN, sourcePpatId: 128 },
				},
			}),
			[],
		);
		expect(converted.theme.wallpaper).toEqual(source.asset(PATTERN));
	});

	it.each([
		["a pattern", { "utility-pattern": { asset: PATTERN, sourcePpatId: 42 } }],
		["patterns", undefined],
		["the pattern's picture", { "desktop-pattern": { asset: "none.png" } }],
	])("keeps Platinum's wallpaper for a scheme without %s", (_, patterns) => {
		const converted = convertTheme(withManifest({ patterns }), []);
		expect(converted.theme.wallpaper).toBeNull();
		expect(reportOf(converted, "desktop.pattern")).toEqual({
			part: "desktop.pattern",
			status: "not-converted",
			reason: "the scheme has no desktop pattern",
		});
	});

	it("reports its two parts in the part table's order", () => {
		expect(convertTheme(source, []).reports.map(({ part }) => part)).toEqual([
			"theme.colors",
			"desktop.pattern",
		]);
	});

	it("merges the parts' measurements, a later part over an earlier one", () => {
		const given: Parameters<typeof convertTheme>[1] = [
			{ window: { scrollbarSize: 16, borderSize: 1 } },
			{},
			{ window: { scrollbarSize: 15 }, slider: { thumb: 9 } },
		];
		const before = structuredClone(given);
		expect(convertTheme(source, given).theme.measurements).toEqual({
			window: { scrollbarSize: 15, borderSize: 1 },
			slider: { thumb: 9 },
		});
		expect(given).toEqual(before);
	});

	it("holds every measurement inside the theme's range", () => {
		const measured = (value: number) =>
			convertTheme(source, [{ window: { scrollbarSize: value } }]).theme
				.measurements;
		expect(measured(0)).toEqual({ window: { scrollbarSize: 0 } });
		expect(measured(512)).toEqual({ window: { scrollbarSize: 512 } });
		for (const value of [600, -1, Number.NaN])
			expect(() => measured(value)).toThrow(
				new Error(
					`The measurement window.scrollbarSize is ${value}, outside the theme's range of 0 to 512.`,
				),
			);
	});
});
