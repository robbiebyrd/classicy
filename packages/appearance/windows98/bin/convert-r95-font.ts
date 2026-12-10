// R95 Sans Serif, the Windows 98 Appearance Package's default interface face:
// React95's R95 Fonts conversion of MS Sans Serif 8 pt at 96 dpi (Windows 95's
// SSERIFE.FON), rebuilt as the two faces the package ships.
//
//   node packages/appearance/windows98/bin/convert-r95-font.ts
//
// reads R95's TrueType file (resources/fonts/R95-sans-serif-vga-8pt.ttf, kept
// as R95 published it) and writes src/assets/fonts/R95SansSerif-normal-normal
// .woff2 and R95SansSerif-bold-normal.woff2. Three changes, nothing else:
//
// - The em. R95 makes its em the font's whole cell (13 px: 11 above the
//   baseline, 2 below), so the face draws pixel for pixel only at
//   `font-size: 13px`. MS Sans Serif's em is the cell less its 2 px of
//   internal leading, 11 px, the size every Windows 98 theme already gives
//   its 8-point text (GDI's -11 height). Here the em is 11 px, so the face
//   draws pixel for pixel at 11 px, and the line box is still the 13 px cell.
// - A bold face. SSERIFE.FON holds no bold; GDI drew bold MS Sans Serif (a
//   window's caption) by overstriking, each glyph drawn again one pixel to
//   the right and its advance one pixel wider. The bold face is that, so the
//   browser never synthesizes one (its synthetic bold smears pixel art).
//
// Each glyph is read back to its pixels (R95's outlines are whole-pixel
// rectangles) and drawn again as one rectangle per horizontal run, as R95
// draws them. The fonts are WOFF2 with the null transform (each table stored
// as is) compressed by Node's own Brotli, so the script needs no dependency.
// The test (convert-r95-font.test.ts) rebuilds the tables from the source and
// compares them with the committed files' tables, byte for byte.
//
// Import-free of the repository and erasable TypeScript: Node runs it through
// type stripping.

import { readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";

/** The family the faces register under and the themes name first. */
export const R95_FAMILY = "R95 Sans Serif";

/** One glyph: its pixels (`[x, y]`, y up from the baseline) and advance, in pixels. */
export type R95Glyph = {
	codePoint: number;
	advance: number;
	pixels: ReadonlyArray<readonly [number, number]>;
};

/** What the source holds: its glyphs and its cell, in pixels. */
export type R95Source = {
	glyphs: R95Glyph[];
	/** Pixels above the baseline (the cell's top). */
	ascent: number;
	/** Pixels below the baseline. */
	descent: number;
	/** The cell's internal leading, which the em leaves out. */
	internalLeading: number;
};

// --- Reading R95's TrueType file ---------------------------------------------

type Tables = Map<string, Buffer>;

const readTables = (font: Buffer): Tables => {
	const tables: Tables = new Map();
	const count = font.readUInt16BE(4);
	for (let i = 0; i < count; i++) {
		const at = 12 + i * 16;
		const tag = font.toString("latin1", at, at + 4);
		const offset = font.readUInt32BE(at + 8);
		const length = font.readUInt32BE(at + 12);
		tables.set(tag, font.subarray(offset, offset + length));
	}
	return tables;
};

const table = (tables: Tables, tag: string): Buffer => {
	const t = tables.get(tag);
	if (!t) throw new Error(`The font has no ${tag} table`);
	return t;
};

/** The cmap's Windows Unicode BMP subtable (format 4), as code point → glyph id. */
const readCmap = (cmap: Buffer): Map<number, number> => {
	const count = cmap.readUInt16BE(2);
	for (let i = 0; i < count; i++) {
		const at = 4 + i * 8;
		if (cmap.readUInt16BE(at) !== 3 || cmap.readUInt16BE(at + 2) !== 1)
			continue;
		const sub = cmap.subarray(cmap.readUInt32BE(at + 4));
		if (sub.readUInt16BE(0) !== 4) throw new Error("cmap is not format 4");
		const segments = sub.readUInt16BE(6) / 2;
		const ends = 14;
		const starts = ends + segments * 2 + 2;
		const deltas = starts + segments * 2;
		const ranges = deltas + segments * 2;
		const map = new Map<number, number>();
		for (let s = 0; s < segments; s++) {
			const end = sub.readUInt16BE(ends + s * 2);
			const start = sub.readUInt16BE(starts + s * 2);
			const delta = sub.readInt16BE(deltas + s * 2);
			const range = sub.readUInt16BE(ranges + s * 2);
			for (let c = start; c <= end && c !== 0xffff; c++) {
				let id: number;
				if (range === 0) id = (c + delta) & 0xffff;
				else {
					const at2 = ranges + s * 2 + range + (c - start) * 2;
					const raw = sub.readUInt16BE(at2);
					id = raw === 0 ? 0 : (raw + delta) & 0xffff;
				}
				if (id !== 0) map.set(c, id);
			}
		}
		return map;
	}
	throw new Error("The font has no Windows Unicode cmap");
};

/** A simple glyph's contours, as point lists in font units. */
const readContours = (glyph: Buffer): Array<Array<[number, number]>> => {
	if (glyph.length === 0) return [];
	const contourCount = glyph.readInt16BE(0);
	if (contourCount < 0) throw new Error("Composite glyphs are not expected");
	const ends: number[] = [];
	for (let i = 0; i < contourCount; i++)
		ends.push(glyph.readUInt16BE(10 + i * 2));
	const pointCount = contourCount ? (ends.at(-1) as number) + 1 : 0;
	let at = 10 + contourCount * 2;
	at += 2 + glyph.readUInt16BE(at);
	const flags: number[] = [];
	while (flags.length < pointCount) {
		const flag = glyph[at++] as number;
		flags.push(flag);
		if (flag & 8) {
			const repeat = glyph[at++] as number;
			for (let r = 0; r < repeat; r++) flags.push(flag);
		}
	}
	const readAxis = (short: number, same: number): number[] => {
		const values: number[] = [];
		let value = 0;
		for (const flag of flags) {
			if (flag & short) {
				const d = glyph[at++] as number;
				value += flag & same ? d : -d;
			} else if (!(flag & same)) {
				value += glyph.readInt16BE(at);
				at += 2;
			}
			values.push(value);
		}
		return values;
	};
	const xs = readAxis(2, 16);
	const ys = readAxis(4, 32);
	const contours: Array<Array<[number, number]>> = [];
	let first = 0;
	for (const end of ends) {
		const points: Array<[number, number]> = [];
		for (let p = first; p <= end; p++) {
			if (!((flags[p] as number) & 1)) throw new Error("Off-curve point");
			points.push([xs[p] as number, ys[p] as number]);
		}
		contours.push(points);
		first = end + 1;
	}
	return contours;
};

/**
 * R95's font read back to pixels: every contour is a whole-pixel rectangle
 * (one horizontal run of a row), `unitsPerEm / cell height` units a pixel.
 */
export const readR95Source = (font: Buffer): R95Source => {
	const tables = readTables(font);
	const head = table(tables, "head");
	const hhea = table(tables, "hhea");
	const os2 = table(tables, "OS/2");
	const unitsPerEm = head.readUInt16BE(18);
	const longLoca = head.readInt16BE(50) === 1;
	const ascentUnits = hhea.readInt16BE(4);
	const descentUnits = -hhea.readInt16BE(6);
	const cellUnits = ascentUnits + descentUnits;
	// R95's em is its cell (fnt2ttf.py: unitsPerEm = cell height x scale).
	if (cellUnits !== unitsPerEm)
		throw new Error(`Unexpected em: ${unitsPerEm} for a ${cellUnits} cell`);
	const typoAscent = os2.readInt16BE(68);
	const typoLineGap = os2.readInt16BE(72);
	// The pixel size in units: the cell height is a whole number of pixels,
	// and the internal leading (the typo line gap) is one too.
	const scale = gcd(
		gcd(ascentUnits, descentUnits),
		gcd(typoAscent, typoLineGap),
	);
	const numberOfHMetrics = hhea.readUInt16BE(34);
	const hmtx = table(tables, "hmtx");
	const loca = table(tables, "loca");
	const glyf = table(tables, "glyf");
	const offset = (id: number) =>
		longLoca ? loca.readUInt32BE(id * 4) : loca.readUInt16BE(id * 2) * 2;
	const advanceOf = (id: number) =>
		hmtx.readUInt16BE(Math.min(id, numberOfHMetrics - 1) * 4);
	const glyphs: R95Glyph[] = [];
	for (const [codePoint, id] of [...readCmap(table(tables, "cmap"))].sort(
		(a, b) => a[0] - b[0],
	)) {
		const pixels: Array<[number, number]> = [];
		for (const contour of readContours(
			glyf.subarray(offset(id), offset(id + 1)),
		)) {
			const xs = contour.map(([x]) => x);
			const ys = contour.map(([, y]) => y);
			const [x0, x1, y0, y1] = [
				Math.min(...xs),
				Math.max(...xs),
				Math.min(...ys),
				Math.max(...ys),
			];
			if (
				contour.length !== 4 ||
				[x0, x1, y0, y1].some((v) => v % scale !== 0) ||
				y1 - y0 !== scale
			)
				throw new Error(`U+${codePoint.toString(16)} is not whole pixels`);
			for (let x = x0 / scale; x < x1 / scale; x++)
				pixels.push([x, y0 / scale]);
		}
		const advance = advanceOf(id);
		if (advance % scale !== 0) throw new Error("Advance is not whole pixels");
		glyphs.push({ codePoint, advance: advance / scale, pixels });
	}
	return {
		glyphs,
		ascent: ascentUnits / scale,
		descent: descentUnits / scale,
		internalLeading: typoLineGap / scale,
	};
};

const gcd = (a: number, b: number): number =>
	b === 0 ? Math.abs(a) : gcd(b, a % b);

// --- Stand-ins left out --------------------------------------------------------

/**
 * The characters SSERIFE.FON never drew (each pointed at one placeholder
 * bitmap), which R95 fills with the nearest ASCII character
 * (fnt2ttf.py's PLACEHOLDER_FALLBACKS): `…` as `.`, `–` and `—` as `-`, `€`
 * as `E`. Kept, "Empty Trash…" would read "Empty Trash.", so the faces leave
 * each one out while it is its stand-in's glyph, and the browser draws it in
 * the stack's next family (Pixelated MS Sans Serif, in every theme). U+007F
 * (DELETE, R95's copy of `I`) goes too.
 */
export const R95_STAND_INS: Readonly<Record<number, number>> = {
	338: 0x4f,
	339: 0x6f,
	352: 0x53,
	353: 0x73,
	376: 0x59,
	381: 0x5a,
	382: 0x7a,
	402: 0x66,
	710: 0x5e,
	732: 0x7e,
	8211: 0x2d,
	8212: 0x2d,
	8218: 0x2c,
	8220: 0x22,
	8221: 0x22,
	8222: 0x22,
	8224: 0x2b,
	8225: 0x2b,
	8226: 0x6f,
	8230: 0x2e,
	8240: 0x25,
	8249: 0x3c,
	8250: 0x3e,
	8364: 0x45,
	8482: 0x54,
	127: 0x49,
};

const sameGlyph = (a: R95Glyph, b: R95Glyph): boolean => {
	const key = (g: R95Glyph) =>
		`${g.advance}|${g.pixels
			.map(([x, y]) => `${x},${y}`)
			.sort()
			.join(" ")}`;
	return key(a) === key(b);
};

/** The source without the stand-ins (`R95_STAND_INS`) that are their stand-in's glyph. */
export const withoutStandIns = (source: R95Source): R95Source => {
	const byCodePoint = new Map(source.glyphs.map((g) => [g.codePoint, g]));
	return {
		...source,
		glyphs: source.glyphs.filter((g) => {
			if (!Object.hasOwn(R95_STAND_INS, g.codePoint)) return true;
			const standIn = byCodePoint.get(R95_STAND_INS[g.codePoint] as number);
			return !(standIn && sameGlyph(g, standIn));
		}),
	};
};

// --- The two faces -------------------------------------------------------------

/** GDI's simulated bold for a raster font: overstruck one pixel right, one pixel wider. */
export const overstrike = (glyph: R95Glyph): R95Glyph => {
	const seen = new Set<string>();
	const pixels: Array<[number, number]> = [];
	for (const [x, y] of glyph.pixels)
		for (const px of [x, x + 1]) {
			const key = `${px},${y}`;
			if (seen.has(key)) continue;
			seen.add(key);
			pixels.push([px, y]);
		}
	return {
		codePoint: glyph.codePoint,
		advance: glyph.advance + (glyph.pixels.length ? 1 : 0),
		pixels,
	};
};

/** A glyph's pixels as horizontal runs, top row first: `[x0, x1, y]`, x1 exclusive. */
const runs = (pixels: R95Glyph["pixels"]): Array<[number, number, number]> => {
	const rows = new Map<number, number[]>();
	for (const [x, y] of pixels) rows.set(y, [...(rows.get(y) ?? []), x]);
	const out: Array<[number, number, number]> = [];
	for (const y of [...rows.keys()].sort((a, b) => b - a)) {
		const xs = [...new Set(rows.get(y))].sort((a, b) => a - b);
		let start = xs[0] as number;
		let prev = start;
		for (const x of [...xs.slice(1), Number.NaN]) {
			if (x === prev + 1) {
				prev = x;
				continue;
			}
			out.push([start, prev + 1, y]);
			start = x;
			prev = x;
		}
	}
	return out;
};

// --- Writing TrueType --------------------------------------------------------

/** Font units a pixel: OpenType asks for an em of 16 units or more. */
const UNITS = 2;

const u16 = (n: number) => {
	const b = Buffer.alloc(2);
	b.writeUInt16BE(n & 0xffff);
	return b;
};
const i16 = (n: number) => {
	const b = Buffer.alloc(2);
	b.writeInt16BE(Math.round(n));
	return b;
};
const u32 = (n: number) => {
	const b = Buffer.alloc(4);
	b.writeUInt32BE(n >>> 0);
	return b;
};

/** A simple glyph: one clockwise rectangle per run, coordinates delta-encoded. */
const encodeGlyph = (glyph: R95Glyph): Buffer => {
	const rects = runs(glyph.pixels);
	if (rects.length === 0) return Buffer.alloc(0);
	const points: Array<[number, number]> = [];
	for (const [x0, x1, y] of rects) {
		const [l, r, b, t] = [x0 * UNITS, x1 * UNITS, y * UNITS, (y + 1) * UNITS];
		points.push([l, t], [r, t], [r, b], [l, b]);
	}
	const xs = points.map(([x]) => x);
	const ys = points.map(([, y]) => y);
	const flags: number[] = [];
	const xBytes: Buffer[] = [];
	const yBytes: Buffer[] = [];
	let px = 0;
	let py = 0;
	for (const [x, y] of points) {
		let flag = 1;
		const dx = x - px;
		const dy = y - py;
		if (dx === 0) flag |= 0x10;
		else if (Math.abs(dx) < 256) {
			flag |= 0x02 | (dx > 0 ? 0x10 : 0);
			xBytes.push(Buffer.from([Math.abs(dx)]));
		} else xBytes.push(i16(dx));
		if (dy === 0) flag |= 0x20;
		else if (Math.abs(dy) < 256) {
			flag |= 0x04 | (dy > 0 ? 0x20 : 0);
			yBytes.push(Buffer.from([Math.abs(dy)]));
		} else yBytes.push(i16(dy));
		flags.push(flag);
		px = x;
		py = y;
	}
	const body = Buffer.concat([
		i16(rects.length),
		i16(Math.min(...xs)),
		i16(Math.min(...ys)),
		i16(Math.max(...xs)),
		i16(Math.max(...ys)),
		...rects.map((_, i) => u16(i * 4 + 3)),
		u16(0),
		Buffer.from(flags),
		...xBytes,
		...yBytes,
	]);
	return body.length % 2 ? Buffer.concat([body, Buffer.alloc(1)]) : body;
};

const utf16be = (s: string) => {
	const b = Buffer.from(s, "utf16le");
	b.swap16();
	return b;
};

const nameTable = (names: Record<number, string>): Buffer => {
	const ids = Object.keys(names)
		.map(Number)
		.sort((a, b) => a - b);
	const strings = ids.map((id) => utf16be(names[id] as string));
	const records: Buffer[] = [];
	let offset = 0;
	ids.forEach((id, i) => {
		const length = (strings[i] as Buffer).length;
		records.push(
			Buffer.concat([
				u16(3),
				u16(1),
				u16(0x409),
				u16(id),
				u16(length),
				u16(offset),
			]),
		);
		offset += length;
	});
	return Buffer.concat([
		u16(0),
		u16(ids.length),
		u16(6 + ids.length * 12),
		...records,
		...strings,
	]);
};

/** cmap with one format 4 subtable, (0, 3) and (3, 1) pointing at it. */
const cmapTable = (codePoints: number[]): Buffer => {
	// Glyph i + 1 is codePoints[i] (0 is .notdef): consecutive code points
	// share a segment, glyph = code point + delta.
	const segments: Array<[number, number, number]> = [];
	codePoints.forEach((c, i) => {
		const last = segments.at(-1);
		if (last && last[1] === c - 1 && last[2] === i + 1 - c) last[1] = c;
		else segments.push([c, c, i + 1 - c]);
	});
	segments.push([0xffff, 0xffff, 1]);
	const n = segments.length;
	const searchRange = 2 * 2 ** Math.floor(Math.log2(n));
	const sub = Buffer.concat([
		u16(4),
		u16(16 + n * 8),
		u16(0),
		u16(n * 2),
		u16(searchRange),
		u16(Math.log2(searchRange / 2)),
		u16(n * 2 - searchRange),
		...segments.map(([, end]) => u16(end)),
		u16(0),
		...segments.map(([start]) => u16(start)),
		...segments.map(([, , delta]) => i16(((delta + 0x8000) & 0xffff) - 0x8000)),
		...segments.map(() => u16(0)),
	]);
	return Buffer.concat([
		u16(0),
		u16(2),
		u16(0),
		u16(3),
		u32(20),
		u16(3),
		u16(1),
		u32(20),
		sub,
	]);
};

const checksum = (data: Buffer): number => {
	const padded = Buffer.concat([
		data,
		Buffer.alloc((4 - (data.length % 4)) % 4),
	]);
	let sum = 0;
	for (let i = 0; i < padded.length; i += 4)
		sum = (sum + padded.readUInt32BE(i)) >>> 0;
	return sum;
};

/** The sfnt tables of one face, by tag. */
export const buildR95Tables = (
	source: R95Source,
	bold: boolean,
): Map<string, Buffer> => {
	const glyphs = source.glyphs.map((g) => (bold ? overstrike(g) : g));
	const space = glyphs.find((g) => g.codePoint === 0x20);
	const notdef: R95Glyph = {
		codePoint: -1,
		advance: space?.advance ?? 3,
		pixels: [],
	};
	const all = [notdef, ...glyphs];
	const encoded = all.map(encodeGlyph);
	const em = source.ascent + source.descent - source.internalLeading;
	const unitsPerEm = em * UNITS;
	const ascender = source.ascent * UNITS;
	const descender = -source.descent * UNITS;

	const loca: Buffer[] = [];
	let at = 0;
	for (const g of encoded) {
		loca.push(u32(at));
		at += g.length;
	}
	loca.push(u32(at));

	let xMin = 0;
	let yMin = 0;
	let xMax = 0;
	let yMax = 0;
	let maxPoints = 0;
	let maxContours = 0;
	let minRsb = Number.POSITIVE_INFINITY;
	let xMaxExtent = 0;
	for (const [i, g] of encoded.entries()) {
		const advance = (all[i] as R95Glyph).advance * UNITS;
		if (g.length === 0) continue;
		const [gx0, gy0, gx1, gy1] = [2, 4, 6, 8].map((o) => g.readInt16BE(o)) as [
			number,
			number,
			number,
			number,
		];
		xMin = Math.min(xMin, gx0);
		yMin = Math.min(yMin, gy0);
		xMax = Math.max(xMax, gx1);
		yMax = Math.max(yMax, gy1);
		const contours = g.readInt16BE(0);
		maxContours = Math.max(maxContours, contours);
		maxPoints = Math.max(maxPoints, contours * 4);
		minRsb = Math.min(minRsb, advance - gx1);
		xMaxExtent = Math.max(xMaxExtent, gx1);
	}
	const lsbs = encoded.map((g) => (g.length ? g.readInt16BE(2) : 0));
	const advances = all.map((g) => g.advance * UNITS);
	const minLsb = Math.min(
		...lsbs.filter((_, i) => (encoded[i] as Buffer).length > 0),
	);
	const codePoints = glyphs.map((g) => g.codePoint);
	const printable = glyphs.filter(
		(g) => g.pixels.length || g.codePoint === 0x20,
	);
	const avgWidth = Math.round(
		printable.reduce((sum, g) => sum + g.advance * UNITS, 0) / printable.length,
	);
	const style = bold ? "Bold" : "Regular";
	const psName = `R95SansSerif-${style}`;

	const head = Buffer.concat([
		u32(0x00010000),
		u32(0x00010000),
		u32(0), // checkSumAdjustment, set below
		u32(0x5f0f3cf5),
		u16(0b1011), // baseline at 0, lsb at 0, integer ppem
		u16(unitsPerEm),
		u32(0),
		u32(0), // created: 1904-01-01, so a rebuild is byte for byte
		u32(0),
		u32(0), // modified
		i16(xMin),
		i16(yMin),
		i16(xMax),
		i16(yMax),
		u16(bold ? 1 : 0),
		u16(em),
		i16(2),
		i16(1), // long loca
		i16(0),
	]);
	const hhea = Buffer.concat([
		u32(0x00010000),
		i16(ascender),
		i16(descender),
		i16(0),
		u16(Math.max(...advances)),
		i16(minLsb),
		i16(minRsb),
		i16(xMaxExtent),
		i16(1),
		i16(0),
		i16(0),
		i16(0),
		i16(0),
		i16(0),
		i16(0),
		i16(0),
		u16(all.length),
	]);
	const maxp = Buffer.concat([
		u32(0x00010000),
		u16(all.length),
		u16(maxPoints),
		u16(maxContours),
		u16(0),
		u16(0),
		u16(2),
		u16(0),
		u16(0),
		u16(0),
		u16(0),
		u16(0),
		u16(0),
		u16(0),
		u16(0),
	]);
	const os2 = Buffer.concat([
		u16(4),
		i16(avgWidth),
		u16(bold ? 700 : 400),
		u16(5),
		u16(0), // fsType: installable
		i16(Math.round(unitsPerEm * 0.6)),
		i16(Math.round(unitsPerEm * 0.6)),
		i16(0),
		i16(Math.round(unitsPerEm * 0.1)),
		i16(Math.round(unitsPerEm * 0.6)),
		i16(Math.round(unitsPerEm * 0.6)),
		i16(0),
		i16(Math.round(unitsPerEm * 0.4)),
		i16(UNITS),
		i16(4 * UNITS),
		i16(0),
		Buffer.from([2, 11, 6, 3, 2, 2, 2, 2, 2, 4]), // PANOSE: sans serif
		u32(0b11), // Basic Latin, Latin-1 Supplement
		u32(0),
		u32(0),
		u32(0),
		Buffer.from("R95 ", "latin1"),
		u16(bold ? 0x20 : 0x40),
		u16(Math.min(...codePoints)),
		u16(Math.min(Math.max(...codePoints), 0xffff)),
		i16(ascender),
		i16(descender),
		i16(0),
		u16(ascender),
		u16(-descender),
		u32(1), // code page 1252
		u32(0),
		i16(Math.round(unitsPerEm * 0.5)),
		i16(Math.round(unitsPerEm * 0.7)),
		u16(0),
		u16(0x20),
		u16(1),
	]);
	const post = Buffer.concat([
		u32(0x00030000),
		u32(0),
		i16(-UNITS),
		i16(UNITS),
		u32(0),
		u32(0),
		u32(0),
		u32(0),
		u32(0),
	]);
	const name = nameTable({
		0: "Original bitmap: Copyright Microsoft Corp. 1987. All rights reserved. TTF conversion by Gabriel Daltoso (React95, R95 Fonts). 11 px em and overstruck bold by Classicy.",
		1: R95_FAMILY,
		2: style,
		3: `Classicy: ${R95_FAMILY} ${style}`,
		4: `${R95_FAMILY}${bold ? " Bold" : ""}`,
		5: "Version 1.001",
		6: psName,
	});
	// No smoothing, whatever the size: the outlines are pixels.
	const gasp = Buffer.concat([u16(1), u16(1), u16(0xffff), u16(0x0005)]);
	const hmtx = Buffer.concat(
		all.map((_, i) =>
			Buffer.concat([u16(advances[i] as number), i16(lsbs[i] as number)]),
		),
	);

	const tables = new Map<string, Buffer>([
		["OS/2", os2],
		["cmap", cmapTable(codePoints)],
		["gasp", gasp],
		["glyf", Buffer.concat(encoded)],
		["head", head],
		["hhea", hhea],
		["hmtx", hmtx],
		["loca", Buffer.concat(loca)],
		["maxp", maxp],
		["name", name],
		["post", post],
	]);
	// head's checkSumAdjustment makes the whole font sum to 0xB1B0AFBA.
	const adjustment = (0xb1b0afba - checksum(sfnt(tables))) >>> 0;
	head.writeUInt32BE(adjustment, 8);
	return tables;
};

// head's own checksum is taken with its checkSumAdjustment as 0.
const withoutAdjustment = (head: Buffer): Buffer => {
	const copy = Buffer.from(head);
	copy.writeUInt32BE(0, 8);
	return copy;
};

/** The tables as an sfnt file, in tag order, each padded to four bytes. */
export const sfnt = (tables: Map<string, Buffer>): Buffer => {
	const tags = [...tables.keys()].sort();
	const n = tags.length;
	const searchRange = 16 * 2 ** Math.floor(Math.log2(n));
	const header = Buffer.concat([
		u32(0x00010000),
		u16(n),
		u16(searchRange),
		u16(Math.floor(Math.log2(n))),
		u16(n * 16 - searchRange),
	]);
	const records: Buffer[] = [];
	const bodies: Buffer[] = [];
	let offset = 12 + n * 16;
	for (const tag of tags) {
		const data = tables.get(tag) as Buffer;
		records.push(
			Buffer.concat([
				Buffer.from(tag, "latin1"),
				u32(checksum(tag === "head" ? withoutAdjustment(data) : data)),
				u32(offset),
				u32(data.length),
			]),
		);
		const padded = Buffer.concat([
			data,
			Buffer.alloc((4 - (data.length % 4)) % 4),
		]);
		bodies.push(padded);
		offset += padded.length;
	}
	return Buffer.concat([header, ...records, ...bodies]);
};

// --- WOFF2, null transform ---------------------------------------------------

// WOFF2's known-table list (W3C WOFF2, 5.1, Table 1).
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

const base128 = (n: number): Buffer => {
	const bytes = [n & 0x7f];
	for (let v = n >>> 7; v > 0; v >>>= 7) bytes.unshift(0x80 | (v & 0x7f));
	return Buffer.from(bytes);
};

/**
 * The tables as WOFF2: every table untransformed (glyf and loca with
 * transform version 3, the others 0), one Brotli stream of them in tag order.
 */
export const woff2 = (tables: Map<string, Buffer>): Buffer => {
	const tags = [...tables.keys()].sort();
	const directory = Buffer.concat(
		tags.map((tag) => {
			const known = KNOWN_TAGS.indexOf(tag);
			const nullTransform = tag === "glyf" || tag === "loca" ? 3 << 6 : 0;
			const flag = Buffer.from([(known < 0 ? 63 : known) | nullTransform]);
			return Buffer.concat([
				flag,
				known < 0 ? Buffer.from(tag, "latin1") : Buffer.alloc(0),
				base128((tables.get(tag) as Buffer).length),
			]);
		}),
	);
	const compressed = brotliCompressSync(
		Buffer.concat(tags.map((tag) => tables.get(tag) as Buffer)),
		{
			params: {
				[constants.BROTLI_PARAM_QUALITY]: 11,
				[constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT,
			},
		},
	);
	const unpadded = 48 + directory.length + compressed.length;
	const length = unpadded + ((4 - (unpadded % 4)) % 4);
	const header = Buffer.concat([
		Buffer.from("wOF2", "latin1"),
		u32(0x00010000),
		u32(length),
		u16(tags.length),
		u16(0),
		u32(sfnt(tables).length),
		u32(compressed.length),
		u16(1),
		u16(1),
		u32(0),
		u32(0),
		u32(0),
		u32(0),
		u32(0),
	]);
	return Buffer.concat([
		header,
		directory,
		compressed,
		Buffer.alloc(length - unpadded),
	]);
};

/** A null-transform WOFF2's tables, by tag (the inverse of `woff2`). */
export const readWoff2Tables = (file: Buffer): Map<string, Buffer> => {
	if (file.toString("latin1", 0, 4) !== "wOF2") throw new Error("Not WOFF2");
	const count = file.readUInt16BE(12);
	const compressedLength = file.readUInt32BE(20);
	let at = 48;
	const entries: Array<[string, number]> = [];
	for (let i = 0; i < count; i++) {
		const flag = file[at++] as number;
		let tag = KNOWN_TAGS[flag & 63] as string;
		if ((flag & 63) === 63) {
			tag = file.toString("latin1", at, at + 4);
			at += 4;
		}
		const transform = flag >> 6;
		const nullTransform = tag === "glyf" || tag === "loca" ? 3 : 0;
		if (transform !== nullTransform) throw new Error(`${tag} is transformed`);
		let length = 0;
		for (;;) {
			const byte = file[at++] as number;
			length = (length << 7) | (byte & 0x7f);
			if (!(byte & 0x80)) break;
		}
		entries.push([tag, length]);
	}
	const data = brotliDecompressSync(file.subarray(at, at + compressedLength));
	const tables = new Map<string, Buffer>();
	let offset = 0;
	for (const [tag, length] of entries) {
		tables.set(tag, data.subarray(offset, offset + length));
		offset += length;
	}
	if (offset !== data.length) throw new Error("Table lengths do not add up");
	return tables;
};

// --- The files -----------------------------------------------------------------

const PACKAGE = path.resolve(import.meta.dirname, "..");
export const R95_SOURCE = path.join(
	PACKAGE,
	"resources/fonts/R95-sans-serif-vga-8pt.ttf",
);
/** Each face's file in src/assets/fonts, without `.woff2`, and its weight. */
export const R95_FACES = [
	{ file: "R95SansSerif-normal-normal", bold: false },
	{ file: "R95SansSerif-bold-normal", bold: true },
] as const;
export const R95_FONTS_DIR = path.join(PACKAGE, "src/assets/fonts");

if (import.meta.main) {
	// Both faces are built before either is written, each written to a
	// temporary file beside its target, and only then renamed over the
	// faces, so a failed build leaves both as they were and the two always
	// come from one run.
	const source = withoutStandIns(readR95Source(readFileSync(R95_SOURCE)));
	const staged = R95_FACES.map(({ file, bold }) => {
		const out = path.join(R95_FONTS_DIR, `${file}.woff2`);
		const temporary = `${out}.${process.pid}.tmp`;
		writeFileSync(temporary, woff2(buildR95Tables(source, bold)));
		return { out, temporary };
	});
	for (const { out, temporary } of staged) {
		renameSync(temporary, out);
		console.log(`wrote ${path.relative(process.cwd(), out)}`);
	}
}
