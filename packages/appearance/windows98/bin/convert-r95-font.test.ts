import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
	buildR95Tables,
	overstrike,
	R95_FACES,
	R95_FONTS_DIR,
	R95_SOURCE,
	type R95Glyph,
	readR95Source,
	readWoff2Tables,
	sfnt,
	withoutStandIns,
	woff2,
} from "./convert-r95-font";

// R95 Sans Serif (convert-r95-font.ts): React95's conversion of MS Sans Serif
// 8 pt at 96 dpi, rebuilt with an 11 px em, an overstruck bold and no
// stand-ins.

const source = readR95Source(readFileSync(R95_SOURCE));
const shipped = withoutStandIns(source);

/** A glyph's rows, top first, `#` for ink, over the 13 px cell. */
const rows = (g: R95Glyph): string[] => {
	const out: string[] = [];
	for (let y = source.ascent - 1; y >= -source.descent; y--) {
		let row = "";
		for (let x = 0; x < g.advance; x++)
			row += g.pixels.some(([px, py]) => px === x && py === y) ? "#" : ".";
		out.push(row);
	}
	return out;
};

const glyph = (codePoint: number, s = source): R95Glyph => {
	const g = s.glyphs.find((x) => x.codePoint === codePoint);
	if (!g) throw new Error(`no U+${codePoint.toString(16)}`);
	return g;
};

describe("R95 Sans Serif's source", () => {
	it("is MS Sans Serif 8 pt's cell: 11 px above the baseline, 2 below, 2 of them leading", () => {
		expect(source).toMatchObject({
			ascent: 11,
			descent: 2,
			internalLeading: 2,
		});
		expect(source.glyphs).toHaveLength(219);
	});

	it("reads back to the font's pixels", () => {
		expect(rows(glyph(0x41))).toEqual([
			".......",
			".......",
			"...#...",
			"...#...",
			"..#.#..",
			"..#.#..",
			".#...#.",
			".#...#.",
			".#####.",
			"#.....#",
			"#.....#",
			".......",
			".......",
		]);
	});
});

describe("the stand-ins", () => {
	it("are left out, so the theme's next family draws them", () => {
		const shippedCodePoints = new Set(shipped.glyphs.map((g) => g.codePoint));
		for (const c of [0x2026, 0x2013, 0x2014, 0x20ac, 0x2122, 0x201c, 0x7f])
			expect(shippedCodePoints.has(c), c.toString(16)).toBe(false);
		for (const c of [0x41, 0x2e, 0xe9, 0xa9, 0x2018, 0x2019])
			expect(shippedCodePoints.has(c), c.toString(16)).toBe(true);
		expect(shipped.glyphs).toHaveLength(219 - 26);
	});
});

describe("the bold face", () => {
	it("is GDI's overstrike: each glyph again one pixel right, one pixel wider", () => {
		const bold = overstrike(glyph(0x41));
		expect(bold.advance).toBe(8);
		expect(rows(bold).slice(2, 11)).toEqual([
			"...##...",
			"...##...",
			"..####..",
			"..####..",
			".##..##.",
			".##..##.",
			".######.",
			"##....##",
			"##....##",
		]);
		// The space keeps its advance: there is nothing to overstrike.
		expect(overstrike(glyph(0x20)).advance).toBe(glyph(0x20).advance);
	});
});

describe("the faces' tables", () => {
	const regular = buildR95Tables(shipped, false);
	const bold = buildR95Tables(shipped, true);

	it("put the em at 11 px (22 units, 2 a pixel) and the line at the 13 px cell", () => {
		const head = regular.get("head") as Buffer;
		const hhea = regular.get("hhea") as Buffer;
		expect(head.readUInt16BE(18)).toBe(22);
		expect([
			hhea.readInt16BE(4),
			hhea.readInt16BE(6),
			hhea.readInt16BE(8),
		]).toEqual([22, -4, 0]);
	});

	it("name the family R95 Sans Serif, regular and bold", () => {
		const os2 = (t: Map<string, Buffer>) => t.get("OS/2") as Buffer;
		expect(os2(regular).readUInt16BE(4)).toBe(400);
		expect(os2(bold).readUInt16BE(4)).toBe(700);
		expect((bold.get("head") as Buffer).readUInt16BE(44)).toBe(1);
		// The strings are UTF-16BE at even offsets: swapped, they read as LE.
		const name = Buffer.from(regular.get("name") as Buffer).swap16();
		expect(name.toString("utf16le")).toContain("R95 Sans Serif");
	});

	it("sum to head's checksum constant as a font", () => {
		const font = sfnt(regular);
		let sum = 0;
		for (let i = 0; i < font.length; i += 4)
			sum = (sum + font.readUInt32BE(i)) >>> 0;
		expect(sum).toBe(0xb1b0afba);
	});

	it("round-trip through WOFF2", () => {
		const back = readWoff2Tables(woff2(regular));
		expect([...back.keys()]).toEqual([...regular.keys()].sort());
		for (const [tag, data] of regular)
			expect(Buffer.compare(back.get(tag) as Buffer, data), tag).toBe(0);
	});
});

// The committed fonts are the converter's output: rebuild the tables from the
// source and compare them with the shipped files' (the Brotli bytes may
// differ between Node releases, the tables may not). Run
// `node packages/appearance/windows98/bin/convert-r95-font.ts` after a change.
describe.each(R95_FACES)("$file.woff2", ({ file, bold }) => {
	it("holds the tables the converter builds", () => {
		const committed = readWoff2Tables(
			readFileSync(path.join(R95_FONTS_DIR, `${file}.woff2`)),
		);
		const built = buildR95Tables(shipped, bold);
		expect([...committed.keys()]).toEqual([...built.keys()].sort());
		for (const [tag, data] of built)
			expect(Buffer.compare(committed.get(tag) as Buffer, data), tag).toBe(0);
	});
});
