import { beforeAll, describe, expect, it } from "vitest";
import type { ClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackage";
import { getClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { ClassicyAppearancePackageSchema } from "@/Appearance/ClassicyAppearancePackageSchema";
import {
	listClassicyWallpapers,
	resolveClassicyWallpaper,
} from "@/Appearance/ClassicyWallpaperIndex";
import { ClassicyPackageThemeSchema } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeSchema";

// Written by ./globalSetup.ts. In a constant, so that TypeScript does not look
// for a module that a fresh checkout does not have.
const CONVERTED: string = "../../.work/registration/index.js";
const ID = "kaleidoscope-reference";
const NAME = "Scriptoscope Reference";

let appearancePackageId: string;
let converted: ClassicyAppearancePackage;
let platinum: ClassicyAppearancePackage;

// The import loads the whole core and Platinum from source: over 10 s, the
// default limit of a hook, on a busy machine.
beforeAll(async () => {
	({ appearancePackageId } = await import(/* @vite-ignore */ CONVERTED));
	converted = getClassicyAppearancePackage(ID)!;
	platinum = getClassicyAppearancePackage("platinum")!;
}, 60_000);

describe("a converted package", () => {
	it("registers under its id", () => {
		expect(appearancePackageId).toBe(ID);
		expect(converted.id).toBe(ID);
		expect(converted.name).toBe(NAME);
	});

	it("registers Platinum too", () => {
		expect(platinum.id).toBe("platinum");
		expect(platinum.name).toBe("Platinum");
	});

	it("passes the package schema", () => {
		const { success, error } =
			ClassicyAppearancePackageSchema.safeParse(converted);
		expect(success, JSON.stringify(error?.issues)).toBe(true);
	});

	it("keeps Platinum's layout and adds the resize key", () => {
		expect(platinum.layout.window).not.toHaveProperty("resizeOffset");
		expect(converted.layout).toStrictEqual({
			...platinum.layout,
			window: { ...platinum.layout.window, resizeOffset: "grab" },
		});
	});

	it("has one theme, its own", () => {
		const { defaults, presets } = converted;
		expect(defaults.package).toBe(ID);
		expect(defaults.id).toBe(`${ID}-default`);
		expect(defaults.name).toBe(NAME);
		expect(presets).toHaveLength(1);
		expect(presets?.[0]).toBe(defaults);
		const { success, error } = ClassicyPackageThemeSchema.safeParse(defaults);
		expect(success, JSON.stringify(error?.issues)).toBe(true);
	});

	it("sets the desktop pattern as its wallpaper", () => {
		expect(converted.defaults.desktop).toEqual({
			...platinum.defaults.desktop,
			backgroundImage: "desktop-pattern.png",
			backgroundRepeat: "repeat",
			backgroundPosition: "top left",
			backgroundSize: "auto",
		});

		const wallpapers = listClassicyWallpapers(ID);
		const src = resolveClassicyWallpaper("desktop-pattern.png", ID);
		expect(src).toMatch(/^data:image\/png;base64,./);
		expect(wallpapers).toContainEqual({
			name: "Desktop Pattern",
			file: "desktop-pattern.png",
			src,
		});
		// Platinum's own are listed under every package, and this one is not
		// listed under Platinum.
		const platinums = listClassicyWallpapers("platinum");
		expect(platinums).not.toEqual([]);
		expect(wallpapers.filter((each) => each.src !== src)).toEqual(platinums);
	});

	it("takes the window colors and the measurements", () => {
		const { color, measurements } = converted.defaults;
		expect(color.window.frame).toBe(0xf4f0e6);
		expect(color).toEqual({
			...platinum.defaults.color,
			window: {
				...platinum.defaults.color.window,
				frame: 0xf4f0e6,
				border: 0x27251e,
				borderOutset: 0xfffdf5,
				borderInset: 0xcfc7b8,
			},
		});

		const platinums = platinum.defaults.measurements;
		expect(platinums.window.scrollbarSize).not.toBe(16);
		expect(measurements.window.scrollbarSize).toBe(16);
		// Every measurement that no part set is Platinum's.
		expect(measurements).toEqual({
			...platinums,
			window: { ...platinums.window, scrollbarSize: 16 },
		});
	});

	it("carries its sheet", () => {
		expect(converted.css.startsWith("@layer classicy.package {")).toBe(true);
		expect(converted.css).toContain(
			`.classicyDesktop[data-classicy-appearance="${ID}"]`,
		);
	});
});
