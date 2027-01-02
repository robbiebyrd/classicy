import { describe, expect, it } from "vitest";
import type {
	ClassicyAssetTree,
	ClassicyIconLeaf,
} from "@/Appearance/ClassicyAssetRegistry";
import {
	classicyIconCatalogGroups,
	classicyIconCatalogRows,
} from "./ClassicyIconCatalog.internal";

const never = () => false;

/**
 * Stands in for the registry's `resolveClassicyIcon`: a string node is an
 * icon with no small image, a path in `leaves` is an icon with one, and
 * anything else is a group or nothing.
 */
const resolver =
	(tree: ClassicyAssetTree, leaves: readonly string[] = []) =>
	(key: string): ClassicyIconLeaf | undefined => {
		let node: ClassicyAssetTree | string | undefined = tree;
		for (const segment of key.split("."))
			node = typeof node === "object" ? node[segment] : undefined;
		if (typeof node === "string") return { src: node };
		return leaves.includes(key) ? (node as ClassicyIconLeaf) : undefined;
	};

describe("the icon catalog's rows", () => {
	const plain: ClassicyAssetTree = {
		system: {
			folders: { directory: "a.png", fonts: "b.png" },
			error: "c.png",
		},
	};

	it("lists every leaf by its dotted path, in the tree's order", () => {
		const rows = classicyIconCatalogRows(plain, resolver(plain), never);
		expect(rows.map((row) => row.key)).toEqual([
			"system.folders.directory",
			"system.folders.fonts",
			"system.error",
		]);
	});

	it("reads an icon with a small image as one row", () => {
		const tree: ClassicyAssetTree = {
			system: {
				folders: {
					directory: { src: "a.png", small: "a16.png" },
					fonts: "b.png",
				},
				error: "c.png",
			},
		};
		const rows = classicyIconCatalogRows(
			tree,
			resolver(tree, ["system.folders.directory"]),
			never,
		);
		expect(rows).toEqual([
			{
				key: "system.folders.directory",
				src: "a.png",
				small: "a16.png",
				own: false,
			},
			{ key: "system.folders.fonts", src: "b.png", small: null, own: false },
			{ key: "system.error", src: "c.png", small: null, own: false },
		]);
	});

	it("asks which node is an icon and does not read its shape", () => {
		const tree: ClassicyAssetTree = {
			system: { sizes: { src: "a.png", small: "b.png" } },
		};
		const rows = classicyIconCatalogRows(tree, resolver(tree), never);
		expect(rows).toEqual([
			{ key: "system.sizes.src", src: "a.png", small: null, own: false },
			{ key: "system.sizes.small", src: "b.png", small: null, own: false },
		]);
	});

	it("marks the pictures the package supplies itself", () => {
		const rows = classicyIconCatalogRows(
			plain,
			resolver(plain),
			(key) => key === "system.error",
		);
		expect(rows.map(({ key, own }) => [key, own])).toEqual([
			["system.folders.directory", false],
			["system.folders.fonts", false],
			["system.error", true],
		]);
	});

	it("lists the keys a package adds", () => {
		const tree: ClassicyAssetTree = { ...plain, windows98: { start: "s.png" } };
		const rows = classicyIconCatalogRows(tree, resolver(tree), never);
		expect(rows.map((row) => row.key)).toContain("windows98.start");
	});

	it("groups rows by the key without its last segment", () => {
		const rows = classicyIconCatalogRows(plain, resolver(plain), never);
		const groups = classicyIconCatalogGroups(rows);
		expect(
			groups.map(({ group, rows: grouped }) => [
				group,
				grouped.map((row) => row.key),
			]),
		).toEqual([
			["system.folders", ["system.folders.directory", "system.folders.fonts"]],
			["system", ["system.error"]],
		]);
	});
});
