import { describe, expect, it } from "vitest";
import {
	NOT_IN_MAC_OS_85,
	referenceName,
	SYSTEM_ICONS_85,
} from "./systemIcons85.ts";

const FILE =
	/^system\/(folders|files|drives|network)\/[a-z0-9]+(-[a-z0-9]+)*\.png$/;

describe("SYSTEM_ICONS_85", () => {
	it("holds 55 rows", () => {
		expect(SYSTEM_ICONS_85).toHaveLength(55);
	});

	it("names each key, each file and each id once", () => {
		const keys = SYSTEM_ICONS_85.map((row) => row.key);
		const files = SYSTEM_ICONS_85.map((row) => row.file);
		const ids = SYSTEM_ICONS_85.flatMap((row) => row.ids);
		expect(new Set(keys).size).toBe(keys.length);
		expect(new Set(files).size).toBe(files.length);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it("puts each file under its group's folder", () => {
		for (const { key, file } of SYSTEM_ICONS_85) {
			expect(key.startsWith("system."), key).toBe(true);
			expect(FILE.exec(file)?.[1], file).toBe(key.split(".")[1]);
		}
	});

	it("keeps what Mac OS 8.5 lacks among its rows", () => {
		const keys = SYSTEM_ICONS_85.map((row) => row.key);
		for (const key of NOT_IN_MAC_OS_85) expect(keys).toContain(key);
	});
});

describe("referenceName", () => {
	it("names a reference file as the folder's other files are named", () => {
		expect(referenceName("System Resources", "icns", -3987)).toBe(
			"system-resources-icns-3987.png",
		);
		expect(referenceName("System", "icl8", -20725)).toBe(
			"system-icl8-20725.png",
		);
		expect(referenceName("Finder", "icl8", 500)).toBe("finder-icl8-500.png");
	});
});
