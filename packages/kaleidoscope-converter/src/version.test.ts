import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { SCRIPTOSCOPE_VERSION, TOOL_VERSION } from "./version.ts";

const require = createRequire(import.meta.url);

const readJson = (path: string) =>
	JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));

const manifest = readJson("../package.json");

describe("the converter's package", () => {
	it("is the package's and the root's version", () => {
		expect(TOOL_VERSION).toBe(manifest.version);
		expect(TOOL_VERSION).toBe(readJson("../../../package.json").version);
	});

	it("pins Scriptoscope exactly", () => {
		expect(manifest.dependencies["@khawkins98/scriptoscope"]).toBe("0.11.0");
		expect(SCRIPTOSCOPE_VERSION).toBe(
			require("@khawkins98/scriptoscope/package.json").version,
		);
	});

	it("keeps Dependabot from moving that pin", () => {
		const config = readFileSync(
			new URL("../../../.github/dependabot.yml", import.meta.url),
			"utf8",
		);
		const ignored = config.slice(
			config.indexOf("    ignore:"),
			config.indexOf('package-ecosystem: "github-actions"'),
		);
		// With no `update-types`, every update of it is ignored.
		expect(ignored).toMatch(
			/- dependency-name: "@khawkins98\/scriptoscope"\n(?! +update-types)/,
		);
	});

	it("is the scoped package with one command", () => {
		expect(manifest.name).toBe("@classicy/kaleidoscope-converter");
		expect(manifest.bin).toEqual({
			"classicy-kaleidoscope-converter":
				"bin/classicy-kaleidoscope-converter.js",
		});
		expect(manifest.files).toEqual([
			"bin",
			"dist",
			"vendor",
			"README.md",
			"LICENSE",
			"THIRD_PARTY_NOTICES",
		]);
		expect(manifest.engines.node).toBe("^20.19.0 || >=22.12.0");
		expect(manifest.publishConfig.access).toBe("public");
		expect(manifest.license).toBe("Unlicense");
		expect(
			manifest.files.filter((file: string) => /^(?:test|scripts)/.test(file)),
		).toEqual([]);
	});

	it("is built by the root's build:source", () => {
		expect(readJson("../../../package.json").scripts["build:source"]).toContain(
			"&& pnpm --filter @classicy/appearance-windows98 build && pnpm --filter @classicy/kaleidoscope-converter build && pnpm verify:host-types",
		);
	});
});
