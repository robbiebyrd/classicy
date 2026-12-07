import { describe, expect, it } from "vitest";
import {
	classicyLayoutToViewport,
	classicyNormalizeUiScale,
	classicyViewportToLayout,
} from "@/SystemFolder/SystemResources/Desktop/ClassicyUiScale";

// The whole-interface scale's store-free helpers (#365): a malformed or
// out-of-range persisted value must never reach the CSS `zoom` or a pointer
// conversion, and the viewport↔layout pair must round-trip.
describe("classicyNormalizeUiScale", () => {
	it("keeps a value in range", () => {
		expect(classicyNormalizeUiScale(1)).toBe(1);
		expect(classicyNormalizeUiScale(1.2)).toBe(1.2);
		expect(classicyNormalizeUiScale(1.5)).toBe(1.5);
	});

	it("clamps an out-of-range value to the nearest bound", () => {
		expect(classicyNormalizeUiScale(0)).toBe(1);
		expect(classicyNormalizeUiScale(-3)).toBe(1);
		expect(classicyNormalizeUiScale(0.5)).toBe(1);
		expect(classicyNormalizeUiScale(2)).toBe(1.5);
		expect(classicyNormalizeUiScale(99)).toBe(1.5);
	});

	it("falls back to life size for a non-finite or non-number value", () => {
		expect(classicyNormalizeUiScale(Number.NaN)).toBe(1);
		expect(classicyNormalizeUiScale(Number.POSITIVE_INFINITY)).toBe(1);
		expect(classicyNormalizeUiScale(undefined)).toBe(1);
		expect(classicyNormalizeUiScale("2")).toBe(1);
		expect(classicyNormalizeUiScale(null)).toBe(1);
	});
});

describe("viewport ↔ layout conversions (life size has no store)", () => {
	// With no Zustand store (a unit context), classicyActiveUiScale falls back
	// to 1, so the conversions are the identity.
	it("are the identity at life size", () => {
		expect(classicyViewportToLayout(200)).toBe(200);
		expect(classicyLayoutToViewport(200)).toBe(200);
	});
});
