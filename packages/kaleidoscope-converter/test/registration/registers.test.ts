import { beforeAll, describe, expect, it } from "vitest";
import type { ClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackage";
import { getClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { ClassicyAppearancePackageSchema } from "@/Appearance/ClassicyAppearancePackageSchema";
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

	it("carries its sheet", () => {
		expect(converted.css.startsWith("@layer classicy.package {")).toBe(true);
		expect(converted.css).toContain(
			`.classicyDesktop[data-classicy-appearance="${ID}"]`,
		);
	});
});
