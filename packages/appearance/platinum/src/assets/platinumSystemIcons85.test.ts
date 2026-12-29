import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { ClassicyIcons } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons";
import { NOT_IN_MAC_OS_85, SYSTEM_ICONS_85 } from "../../bin/systemIcons85";

// The system icons declared for what Mac OS 8.5's Icon Services has a picture
// for (bin/systemIcons85.ts): each is a leaf of the core's tree, and its file
// is Mac OS 8.5's picture, kept as well in resources/mac-os-8.5-icons/.

const ROOT = path.resolve(import.meta.dirname, "../../../../..");
const CORE = path.join(ROOT, "assets/img/icons");
const RESOURCES = path.join(
	ROOT,
	"packages/appearance/platinum/resources/mac-os-8.5-icons",
);

const at = (key: string): unknown =>
	key
		.split(".")
		.reduce<unknown>(
			(node, segment) =>
				node && typeof node === "object"
					? (node as Record<string, unknown>)[segment]
					: undefined,
			ClassicyIcons,
		);

const declared = SYSTEM_ICONS_85.filter(
	({ key }) => !NOT_IN_MAC_OS_85.includes(key),
);
const absent = SYSTEM_ICONS_85.filter(({ key }) =>
	NOT_IN_MAC_OS_85.includes(key),
);

// Two folders 8.5 draws alike: two declarations, two equal files, and so two
// equal references.
const EQUAL = [
	"system.folders.startupItemsDisabled",
	"system.folders.shutdownItemsDisabled",
];

describe("the system icons read from Mac OS 8.5", () => {
	it("declares every icon Mac OS 8.5 holds", () => {
		const references = readdirSync(RESOURCES).map((name) => ({
			name,
			bytes: readFileSync(path.join(RESOURCES, name)),
		}));
		for (const { key, file } of declared) {
			const url = at(key);
			// The key's own file, and not another icon's.
			expect(String(url).endsWith(`/${file}`), `${key}: ${url}`).toBe(true);
			const bytes = readFileSync(path.join(CORE, file));
			const { width, height } = PNG.sync.read(bytes);
			expect([width, height], file).toEqual([32, 32]);
			expect(
				references.filter((reference) => reference.bytes.equals(bytes)),
				file,
			).toHaveLength(EQUAL.includes(key) ? 2 : 1);
		}
	});

	it("declares nothing Mac OS 8.5 lacks", () => {
		for (const key of NOT_IN_MAC_OS_85)
			expect(SYSTEM_ICONS_85.map((row) => row.key)).toContain(key);
		for (const { key, file } of absent) {
			expect(at(key), key).toBeUndefined();
			expect(existsSync(path.join(CORE, file)), file).toBe(false);
		}
	});

	it("adds no group", () => {
		expect(
			Object.entries(ClassicyIcons.system)
				.filter(([, value]) => typeof value === "object")
				.map(([group]) => group),
		).toEqual([
			"controlStrip",
			"colors",
			"desktop",
			"display",
			"drives",
			"extensions",
			"files",
			"folders",
			"network",
			"quicktime",
			"richTextEditor",
			"security",
			"sherlock",
			"tags",
		]);
	});
});
