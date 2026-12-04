import { describe, expect, it } from "vitest";
import type { ClassicyStoreSystemDesktopManagerIcon } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopManager";
import { sameClassicyDesktopIconsButPlace } from "@/SystemFolder/SystemResources/Desktop/useClassicyDesktopIconRoster.internal";

const icon = (
	appId: string,
	extra: Partial<ClassicyStoreSystemDesktopManagerIcon> = {},
): ClassicyStoreSystemDesktopManagerIcon => ({
	appId,
	appName: appId,
	icon: "/i.png",
	kind: "app_shortcut",
	location: [0, 0],
	...extra,
});

describe("sameClassicyDesktopIconsButPlace", () => {
	it("is the same list when only places changed", () => {
		const a = [icon("A"), icon("B")];
		const b = [a[0], { ...a[1], location: [40, 50] as [number, number] }];
		expect(sameClassicyDesktopIconsButPlace(a, b)).toBe(true);
	});

	it("is another list when an icon is added, removed, reordered or changed otherwise", () => {
		const a = [icon("A"), icon("B")];
		expect(sameClassicyDesktopIconsButPlace(a, [a[0]])).toBe(false);
		expect(sameClassicyDesktopIconsButPlace(a, [...a, icon("C")])).toBe(false);
		expect(sameClassicyDesktopIconsButPlace(a, [a[1], a[0]])).toBe(false);
		expect(
			sameClassicyDesktopIconsButPlace(a, [a[0], { ...a[1], label: "Bee" }]),
		).toBe(false);
		expect(
			sameClassicyDesktopIconsButPlace(a, [a[0], { ...a[1], hidden: true }]),
		).toBe(false);
		const { icon: _drop, ...noImage } = a[1];
		expect(
			sameClassicyDesktopIconsButPlace(a, [
				a[0],
				{ ...noImage, appName: "B" } as ClassicyStoreSystemDesktopManagerIcon,
			]),
		).toBe(false);
	});
});
