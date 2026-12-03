import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";

// Every face a workspace Appearance Package bundles passes the OpenType
// Sanitizer (OTS, which Firefox and Chromium run on every downloaded font)
// without a warning: Firefox logs each one ("downloadable font: …") in
// every session that loads the face. Story 0234-exp: Geneva's italic and
// bold faces ended their format-4 cmaps with two 0xFFFF segments ("cmap:
// multiple 0xffff terminators found"), AppleGaramond's two italics set
// fsSelection's REGULAR bit beside ITALIC ("OS/2: Adjusting head.macStyle
// (regular) to match fsSelection"), and VCR OSD Mono's version 0 'gasp'
// used a version 1 flag ("gasp: Changed the version number to 1").

// Read as bytes, never imported (so not a relative import into a package,
// ClassicyPlatinumDeepImports.repo.test.ts).
const PACKAGES = path.resolve(
	import.meta.dirname,
	"..",
	"packages",
	"appearance",
);

const fontFiles = readdirSync(PACKAGES).flatMap((id) => {
	const dir = path.join(PACKAGES, id, "src/assets/fonts");
	let files: string[];
	try {
		files = readdirSync(dir);
	} catch {
		return [];
	}
	return files
		.filter((file) => file.endsWith(".woff2"))
		.map((file) => `${id}/src/assets/fonts/${file}`);
});

const KNOWN_TAGS = [
	"cmap",
	"head",
	"hhea",
	"hmtx",
	"maxp",
	"name",
	"OS/2",
	"post",
	"cvt ",
	"fpgm",
	"glyf",
	"loca",
	"prep",
	"CFF ",
	"VORG",
	"EBDT",
	"EBLC",
	"gasp",
	"hdmx",
	"kern",
	"LTSH",
	"PCLT",
	"VDMX",
	"vhea",
	"vmtx",
	"BASE",
	"GDEF",
	"GPOS",
	"GSUB",
	"EBSC",
	"JSTF",
	"MATH",
	"CBDT",
	"CBLC",
	"COLR",
	"CPAL",
	"SVG ",
	"sbix",
	"acnt",
	"avar",
	"bdat",
	"bloc",
	"bsln",
	"cvar",
	"fdsc",
	"feat",
	"fmtx",
	"fvar",
	"gvar",
	"hsty",
	"just",
	"lcar",
	"mort",
	"morx",
	"opbd",
	"prop",
	"trak",
	"Zapf",
	"Silf",
	"Glat",
	"Gloc",
	"Feat",
	"Sill",
];

/** A WOFF2 file's untransformed tables (WOFF2 §5; glyf, loca and hmtx may be transformed and are left out). */
const tablesOf = (file: string): Record<string, Buffer> => {
	const woff = readFileSync(path.join(PACKAGES, file));
	expect(woff.toString("latin1", 0, 4)).toBe("wOF2");
	const numTables = woff.readUInt16BE(12);
	let at = 48;
	const base128 = () => {
		let value = 0;
		for (;;) {
			const byte = woff[at++];
			value = value * 128 + (byte & 0x7f);
			if (!(byte & 0x80)) return value;
		}
	};
	const entries: { tag: string; length: number; transformed: boolean }[] = [];
	for (let i = 0; i < numTables; i++) {
		const flags = woff[at++];
		let tag: string;
		if ((flags & 0x3f) === 0x3f) {
			tag = woff.toString("latin1", at, at + 4);
			at += 4;
		} else tag = KNOWN_TAGS[flags & 0x3f];
		const origLength = base128();
		const version = flags >> 6;
		const transformed =
			tag === "glyf" || tag === "loca" ? version !== 3 : version !== 0;
		const length = transformed ? base128() : origLength;
		entries.push({ tag, length, transformed });
	}
	const totalCompressedSize = woff.readUInt32BE(20);
	const data = brotliDecompressSync(
		woff.subarray(at, at + totalCompressedSize),
	);
	const tables: Record<string, Buffer> = {};
	let offset = 0;
	for (const { tag, length, transformed } of entries) {
		if (!transformed) tables[tag] = data.subarray(offset, offset + length);
		offset += length;
	}
	return tables;
};

describe("the bundled font faces", () => {
	it("are found in Platinum, System 7 and Windows 98", () => {
		expect(fontFiles).toContain(
			"platinum/src/assets/fonts/Geneva-normal-italic.woff2",
		);
		expect(fontFiles).toContain(
			"system7/src/assets/fonts/Geneva-normal-italic.woff2",
		);
		expect(fontFiles.length).toBeGreaterThan(20);
	});

	describe.each(fontFiles)("%s", (file) => {
		const tables = tablesOf(file);

		it("ends each format-4 cmap subtable with exactly one 0xFFFF segment", () => {
			const cmap = tables.cmap;
			let fours = 0;
			for (let i = 0; i < cmap.readUInt16BE(2); i++) {
				const offset = cmap.readUInt32BE(4 + i * 8 + 4);
				if (cmap.readUInt16BE(offset) !== 4) continue;
				fours++;
				const segments = cmap.readUInt16BE(offset + 6) / 2;
				const ends = Array.from({ length: segments }, (_, s) =>
					cmap.readUInt16BE(offset + 14 + s * 2),
				);
				const starts = Array.from({ length: segments }, (_, s) =>
					cmap.readUInt16BE(offset + 16 + segments * 2 + s * 2),
				);
				expect(ends.filter((end) => end === 0xffff)).toEqual([0xffff]);
				expect(ends.at(-1)).toBe(0xffff);
				expect(starts.at(-1)).toBe(0xffff);
				// Segments rise: each ends before the next starts.
				for (let s = 1; s < segments; s++)
					expect(starts[s]).toBeGreaterThan(ends[s - 1]);
			}
			expect(fours).toBeGreaterThan(0);
		});

		it("sets OS/2's REGULAR bit only with neither ITALIC nor BOLD", () => {
			const fsSelection = tables["OS/2"].readUInt16BE(62);
			if (fsSelection & 0x40) expect(fsSelection & 0x21).toBe(0);
		});

		it("uses only version 0's flags in a version 0 'gasp'", () => {
			const gasp = tables.gasp;
			if (gasp?.readUInt16BE(0) !== 0) return;
			for (let r = 0; r < gasp.readUInt16BE(2); r++)
				expect(gasp.readUInt16BE(4 + r * 4 + 2) & ~3).toBe(0);
		});
	});

	// Platinum and System 7 ship the same Geneva files (design 0017-6me), so
	// a host loading both draws one set of glyphs: the repaired italic and
	// bold stay byte-identical copies (system7Fonts.test.ts checks every
	// face System 7 ships).
	it.each([
		"Geneva-normal-italic.woff2",
		"Geneva-bold-normal.woff2",
	])("keeps System 7's %s byte for byte Platinum's", (face) =>
		expect(
			readFileSync(
				path.join(PACKAGES, "system7/src/assets/fonts", face),
			).equals(
				readFileSync(path.join(PACKAGES, "platinum/src/assets/fonts", face)),
			),
		).toBe(true));
});
