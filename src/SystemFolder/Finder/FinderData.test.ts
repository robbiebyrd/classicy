import { describe, expect, it } from "vitest";
import {
	describeAppState,
	getAppManifest,
	parseAppData,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
// Registers Finder.app's manifest (its state schema).
import "@/SystemFolder/Finder/FinderContext";
import type { FinderData } from "@/SystemFolder/Finder/FinderContext";

describe('parseAppData("Finder.app", …)', () => {
	const parse = (data: unknown) => parseAppData<FinderData>("Finder.app", data);

	it("accepts an empty object (all fields optional)", () => {
		expect(parse({})).toEqual({});
	});

	it("accepts openPaths as a string array", () => {
		expect(parse({ openPaths: ["/Users/a", "/Users/b"] })?.openPaths).toEqual([
			"/Users/a",
			"/Users/b",
		]);
	});

	it("accepts a boolean showAboutThisComputer", () => {
		expect(parse({ showAboutThisComputer: true })?.showAboutThisComputer).toBe(
			true,
		);
	});

	it("refuses openPaths that is not an array", () => {
		expect(parse({ openPaths: "not-an-array" })).toBeUndefined();
	});

	it("refuses a showAboutThisComputer that is not boolean or undefined", () => {
		expect(parse({ showAboutThisComputer: "yes" })).toBeUndefined();
	});

	it("reads missing data as empty", () => {
		expect(parse(null)).toEqual({});
	});
});

describe("Finder manifest", () => {
	it("registers Finder.app with prefix, actions, and state schema", () => {
		const manifest = getAppManifest("Finder.app");
		expect(manifest?.prefixes).toContain("ClassicyAppFinder");
		expect(
			manifest?.actions.ClassicyAppFinderOpenFolder?.description,
		).toBeTruthy();
		expect(manifest?.state).toBeDefined();
	});

	it("exposes balloon-ready state commentary", () => {
		const balloon = describeAppState("Finder.app", "showAboutThisComputer");
		expect(balloon?.title).toBe("showAboutThisComputer");
		expect(balloon?.content).toMatch(/About This Computer/);
	});

	it("keeps ClassicyAppFinderEmptyTrash off the scriptable surface (guarded route)", async () => {
		const { isUntrustedActionAllowed } = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyActionTrust"
		);
		expect(isUntrustedActionAllowed("ClassicyAppFinderEmptyTrash")).toBe(false);
	});
});
