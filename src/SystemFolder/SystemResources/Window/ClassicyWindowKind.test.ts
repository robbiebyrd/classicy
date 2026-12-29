import { describe, expect, it } from "vitest";
import {
	classicyWindowKind,
	isClassicyWindowType,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowKind";

describe("classicyWindowKind", () => {
	it("is a pop-up window only under a package that draws one", () => {
		expect(classicyWindowKind("popup", { window: { popup: true } })).toBe(
			"popup",
		);
		expect(classicyWindowKind("popup", { window: {} })).toBe("document");
		expect(classicyWindowKind("popup", { window: { popup: false } })).toBe(
			"document",
		);
		expect(classicyWindowKind("utility", { window: { popup: true } })).toBe(
			"utility",
		);
		expect(classicyWindowKind(undefined, { window: { popup: true } })).toBe(
			"document",
		);
	});
});

describe("isClassicyWindowType", () => {
	it("knows the three kinds", () => {
		expect(isClassicyWindowType("document")).toBe(true);
		expect(isClassicyWindowType("utility")).toBe(true);
		expect(isClassicyWindowType("popup")).toBe(true);
		expect(isClassicyWindowType("tab")).toBe(false);
		expect(isClassicyWindowType(undefined)).toBe(false);
		expect(isClassicyWindowType(1)).toBe(false);
	});
});
