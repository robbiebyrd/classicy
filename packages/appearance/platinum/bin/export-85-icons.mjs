#!/usr/bin/env node
// Writes the picture of each system icon in bin/systemIcons85.ts from Mac OS
// 8.5's own resources. A dev tool, not shipped and not run by any build: its
// output is committed, its input never is.
//
//   node packages/appearance/platinum/bin/export-85-icons.mjs <dump> [--check]
//
// <dump>   the directory bin/dump-85-resources.py wrote
// --check  write nothing, and exit with 1 when a file on disk differs from
//          what this would write
//
// Each picture is written twice with the same bytes: as the core's file under
// assets/img/icons/, and as a reference copy under
// resources/mac-os-8.5-icons/. The script prints the lines that
// `FROM_RESOURCES` in platinumIconShadows.test.ts and the table in
// resources/README.md take, the rows Mac OS 8.5 has no icon for, and the rows
// whose pictures are equal.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { argv, exit } from "node:process";
import {
	decodeIcon8,
	findResource,
	readResources,
	standardClut8,
} from "../../system7/bin/macResources.mjs";
import { encodePng } from "../../system7/bin/png.mjs";
import { decodeIcnsImage, readIcnsElements } from "./icns.ts";
import {
	NOT_IN_MAC_OS_85,
	referenceName,
	SYSTEM_ICONS_85,
} from "./systemIcons85.ts";

const args = argv.slice(2);
const check = args.includes("--check");
const [dump, ...rest] = args.filter((arg) => arg !== "--check");
if (!dump || rest.length > 0) {
	console.error("usage: export-85-icons.mjs <dump> [--check]");
	exit(2);
}

const root = resolve(import.meta.dirname, "../../../..");
const CORE = "assets/img/icons";
const REFERENCE = "packages/appearance/platinum/resources/mac-os-8.5-icons";

const clut = standardClut8();
const forks = Object.fromEntries(
	["System Resources", "System", "Finder"].map((file) => [
		file,
		readResources(join(dump, file)),
	]),
);

/** An `icl8` image under its `ICN#` mask, or null when either is missing. */
const icon8 = (icon, list) =>
	icon && list ? decodeIcon8(icon, list, clut, 32) : null;

/**
 * The `icns` family's image, or null: its 32-bit image with its 8-bit mask,
 * else, in the many families that hold no such pair, its own 8-bit icon.
 */
const fromFamily = (file, id) => {
	const family = findResource(forks[file], "icns", id);
	if (!family) return null;
	const elements = readIcnsElements(family.data);
	return (
		decodeIcnsImage(elements) ??
		icon8(elements.get("icl8"), elements.get("ICN#"))
	);
};

/** The `icl8` and `ICN#` resources' image, or null. */
const fromIcon8 = (file, id) =>
	icon8(
		findResource(forks[file], "icl8", id)?.data,
		findResource(forks[file], "ICN#", id)?.data,
	);

/** Where a picture is looked for, in order of preference. */
const SOURCES = [
	["System Resources", "icns", fromFamily],
	["System", "icns", fromFamily],
	["System", "icl8", fromIcon8],
	["Finder", "icl8", fromIcon8],
];

/** A row's picture and the resource it is, or null. */
const pictureOf = ({ ids }) => {
	for (const id of ids)
		for (const [file, type, read] of SOURCES) {
			const image = read(file, id);
			if (image) return { file, type, id, image };
		}
	return null;
};

/** `graded` for an 8-bit mask, as `FROM_RESOURCES` counts it, else `1-bit`. */
const maskKind = ({ pixels }) =>
	new Set(pixels.filter((_, i) => i % 4 === 3)).size > 2 ? "graded" : "1-bit";

const pictures = [];
const missing = [];
for (const row of SYSTEM_ICONS_85) {
	const picture = NOT_IN_MAC_OS_85.includes(row.key) ? null : pictureOf(row);
	if (!picture) {
		missing.push(row.key);
		continue;
	}
	const { file, type, id, image } = picture;
	pictures.push({
		row,
		source: `\`${file}\`, \`${type}\` ${id}`,
		reference: referenceName(file, type, id),
		mask: maskKind(image),
		bytes: encodePng({ ...image, pixels: Buffer.from(image.pixels) }),
	});
}

const differing = [];
for (const { row, reference, bytes } of pictures)
	for (const path of [`${CORE}/${row.file}`, `${REFERENCE}/${reference}`]) {
		const file = join(root, path);
		if (!check) writeFileSync(file, bytes);
		else if (!existsSync(file) || !bytes.equals(readFileSync(file)))
			differing.push(path);
	}

const print = (heading, lines) => {
	if (lines.length > 0) console.log(`${heading}\n${lines.join("\n")}\n`);
};
print(
	"FROM_RESOURCES",
	pictures.map(
		({ row, reference, mask }) =>
			`["${row.file.replace("system/", "")}", "${reference}", "${mask}"],`,
	),
);
print(
	"resources/README.md",
	pictures.map(
		({ row, reference, source }) =>
			`| \`${reference}\` | ${source} | \`${CORE}/${row.file}\` |`,
	),
);
print("not in Mac OS 8.5", missing);
print(
	"equal pixel for pixel",
	pictures.flatMap((a, i) =>
		pictures
			.slice(i + 1)
			.filter((b) => a.bytes.equals(b.bytes))
			.map((b) => `${a.row.key} = ${b.row.key}`),
	),
);
print("differs from Mac OS 8.5's picture", differing);
if (differing.length > 0) exit(1);
