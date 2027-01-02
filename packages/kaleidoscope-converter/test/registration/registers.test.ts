import { render } from "@testing-library/react";
import { createElement } from "react";
import { beforeAll, describe, expect, it } from "vitest";
import type { ClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackage";
import { getClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { ClassicyAppearancePackageSchema } from "@/Appearance/ClassicyAppearancePackageSchema";
import {
	type ClassicySystemArtKey,
	registerClassicySystemArt,
	resolveClassicyAsset,
	resolveClassicyIcon,
} from "@/Appearance/ClassicyAssetRegistry";
import {
	listClassicyWallpapers,
	resolveClassicyWallpaper,
} from "@/Appearance/ClassicyWallpaperIndex";
import { ClassicyIcons } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons";
import { ClassicyPackageThemeSchema } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeSchema";
import {
	registerClassicyLogSink,
	unregisterClassicyLogSink,
} from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import { ICON_TABLE } from "../../src/parts/icons.ts";
import { crop, dataUri } from "../../src/pixels.ts";
import {
	REGISTRATION_ICONS,
	type TestIcon,
} from "../../src/testing/sources.ts";

// Written by ./globalSetup.ts. In a constant, so that TypeScript does not look
// for a module that a fresh checkout does not have.
const CONVERTED: string = "../../.work/registration/index.js";
const CONVERTED_ICONS: string = "../../.work/registration-icons/index.js";
const ID = "kaleidoscope-reference";
const ICONS_ID = "kaleidoscope-test-icons";
const NAME = "Scriptoscope Reference";

let appearancePackageId: string;
let converted: ClassicyAppearancePackage;
let platinum: ClassicyAppearancePackage;
/** What the core logged while the two packages registered. */
const logged: string[] = [];

/** What `run` makes the core log. */
async function logOf(run: () => unknown): Promise<string[]> {
	const messages: string[] = [];
	registerClassicyLogSink({
		id: "registration-test",
		onLog: ({ message }) => messages.push(message),
	});
	try {
		await run();
	} finally {
		unregisterClassicyLogSink("registration-test");
	}
	return messages;
}

// The import loads the whole core and Platinum from source: over 10 s, the
// default limit of a hook, on a busy machine.
beforeAll(async () => {
	logged.push(
		...(await logOf(async () => {
			({ appearancePackageId } = await import(/* @vite-ignore */ CONVERTED));
			await import(/* @vite-ignore */ CONVERTED_ICONS);
		})),
	);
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
		// The two keys a scheme sets: Platinum draws small bars too.
		expect(platinum.layout.scrollBar).toMatchObject({
			small: true,
			arrows: ["together", "single"],
		});
		expect(converted.layout).toStrictEqual({
			...platinum.layout,
			window: { ...platinum.layout.window, resizeOffset: "grab" },
			scrollBar: {
				...platinum.layout.scrollBar,
				small: true,
				arrows: ["single", "double"],
			},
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
			slider: {
				...platinums.slider,
				channel: 8,
				thumbAlong: 15,
				thumbAcross: 16,
				thumbRise: 4,
				tickWidth: 1,
				tickHeight: 4,
			},
		});
	});

	it("carries its sheet", () => {
		expect(converted.css.startsWith("@layer classicy.package {")).toBe(true);
		expect(converted.css).toContain(
			`.classicyDesktop[data-classicy-appearance="${ID}"]`,
		);
	});
});

/** The URI of a test icon's picture, as the package holds it. */
function pictureOf(id: number, type: TestIcon["type"]): string {
	const icon = REGISTRATION_ICONS.find(
		(each) => each.id === id && each.type === type,
	);
	if (!icon) throw new Error(`there is no test icon ${id} ${type}`);
	return dataUri(icon.image);
}

/** Every path of an icon tree that has a picture. */
const leavesOf = (tree: object, path = ""): string[] =>
	Object.entries(tree).flatMap(([key, value]) =>
		typeof value === "object" && value !== null
			? leavesOf(value, `${path}${key}.`)
			: [`${path}${key}`],
	);

describe("a converted package's icons", () => {
	it("registers its icons under its id", () => {
		const folder = {
			src: pictureOf(-3999, "icl8"),
			small: pictureOf(-3999, "ics8"),
		};
		const directory = "system.folders.directory";
		expect(resolveClassicyIcon(directory, ICONS_ID)).toEqual(folder);
		expect(resolveClassicyIcon(directory, "platinum")?.src).toBe(
			ClassicyIcons.system.folders.directory,
		);

		const application = "system.files.application";
		const platinums = resolveClassicyIcon(application, "platinum");
		expect(platinums?.src).toBe(ClassicyIcons.system.files.application);
		expect(resolveClassicyIcon(application, ICONS_ID)).toEqual(platinums);
	});

	it("registers an icon on a new declaration", () => {
		const path = "system.folders.private";
		expect(resolveClassicyAsset("icons", path, ICONS_ID)).toBe(
			pictureOf(-3994, "icl8"),
		);
		expect(resolveClassicyAsset("icons", path, "platinum")).toBe(
			ClassicyIcons.system.folders.private,
		);
	});

	it("registers its own keys", () => {
		for (const [key, id, picture] of [
			["n12345", ICONS_ID, pictureOf(-12345, "icl8")],
			["n16455", ID, expect.stringMatching(/^data:image\/png;base64,./)],
		] as const) {
			const path = `kaleidoscope.icons.${key}`;
			expect(resolveClassicyAsset("icons", path, id)).toEqual(picture);
			expect(resolveClassicyAsset("icons", path, "platinum")).toBeUndefined();
		}
	});

	it("registers the Trash as system art", () => {
		const src = pictureOf(-3993, "icl8");
		expect(resolveClassicyAsset("systemArt", "trashEmpty", ICONS_ID)).toBe(src);
		expect(resolveClassicyIcon("system.trash.empty", ICONS_ID)).toEqual({
			src,
			small: pictureOf(-3993, "ics8"),
		});
		// The one it has no picture for is Platinum's.
		const full = resolveClassicyAsset("systemArt", "trashFull", "platinum");
		expect(full).toBeTruthy();
		expect(resolveClassicyAsset("systemArt", "trashFull", ICONS_ID)).toBe(full);
	});

	it("registers a badge the core does not draw", async () => {
		const badge = REGISTRATION_ICONS.find(({ id }) => id === -20786);
		if (!badge) throw new Error("there is no locked badge");
		const picture = dataUri(crop(badge.image, { x: 0, y: 25, w: 7, h: 7 }));
		expect(resolveClassicyAsset("systemArt", "lockedBadge", ICONS_ID)).toBe(
			picture,
		);
		expect(
			resolveClassicyAsset("systemArt", "lockedBadge", "platinum"),
		).toBeUndefined();
		const keys = ICON_TABLE.flatMap(({ systemArt }) => systemArt ?? []);
		expect(
			logged.filter(
				(message) =>
					message.includes("system-art") ||
					keys.some((key) => message.includes(key)),
			),
		).toEqual([]);

		const { Classicy, ClassicyApp } = await import("@/index");
		const icon = ClassicyIcons.system.macos;
		render(
			createElement(
				Classicy,
				{
					startupScreen: false,
					defaultMuted: true,
					defaultState: {
						System: { Manager: { Appearance: { packageId: ICONS_ID } } },
					},
				},
				createElement(ClassicyApp, { id: "Test.app", name: "Test", icon }),
			),
		);
		const imagesOf = (src: string) =>
			[...document.querySelectorAll<HTMLElement>("*")].filter((element) => {
				if (element.getAttribute("src") === src) return true;
				// The core gives each system art a custom property of its own on the
				// desktop's root: only a property that reads one draws it.
				const { style } = element;
				return [...style].some(
					(property) =>
						!property.startsWith("--classicy-art-") &&
						style.getPropertyValue(property).includes(src),
				);
			});
		// The desktop is drawn, under this package.
		expect(imagesOf(pictureOf(-3993, "icl8"))).not.toEqual([]);
		expect(imagesOf(picture)).toEqual([]);
		expect(document.documentElement.outerHTML).not.toContain(
			"var(--classicy-art-locked-badge",
		);
	});

	it("names only paths the core declares", async () => {
		const declared = new Set([
			...leavesOf(ClassicyIcons),
			"system.trash.empty",
			"system.trash.full",
		]);
		const paths = ICON_TABLE.flatMap((row) => row.paths);
		expect(paths.filter((path) => !declared.has(path))).toEqual([]);

		const keys = ICON_TABLE.flatMap(({ systemArt }) => systemArt ?? []);
		const register = (names: string[]) =>
			logOf(() =>
				registerClassicySystemArt(
					"throwaway",
					Object.fromEntries(names.map((key) => [key, "picture.png"])) as {
						[key in ClassicySystemArtKey]?: string;
					},
				),
			);
		expect(keys).toHaveLength(9);
		expect(await register(keys)).toEqual([]);
		// The warning is how the core tells an unknown key.
		expect(await register(["noSuchKey"])).toEqual([
			expect.stringContaining('Registered unknown system-art key "noSuchKey"'),
		]);
	});
});
