import { readFileSync } from "node:fs";
import path from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import platinumJson from "../platinum.json";

// Platinum's one-pixel strikes (bin/pixel-strike.py) against Mac OS 8.1's
// and 8.5's own text: each glyph is squares of one pixel, so drawing a
// string from the font's outlines and advances gives the pixels a browser
// draws at the strike's size. The re-review's finding 6: titles must
// measure, and look, as 8.1's and 8.5's do.

const FONTS = path.resolve(import.meta.dirname, "fonts");
const SHOTS = path.resolve(import.meta.dirname, "../../resources/screenshots");

type Strike = {
	unitsPerPixel: number;
	ascent: number;
	descent: number;
	lineGap: number;
	em: number;
	glyph: (char: string) => { rows: Map<number, Set<number>>; advance: number };
};

/** A strike's glyphs, read from its untransformed WOFF2 with Node's Brotli. */
const strike = (file: string): Strike => {
	const woff = readFileSync(path.join(FONTS, file));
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
	const KNOWN = [
		"cmap",
		"head",
		"hhea",
		"hmtx",
		"maxp",
		"name",
		"OS/2",
		"post",
	];
	const known = (i: number) =>
		[
			...KNOWN,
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
		][i];
	const tables: { tag: string; length: number }[] = [];
	for (let i = 0; i < numTables; i++) {
		const flags = woff[at++];
		let tag: string;
		if ((flags & 0x3f) === 0x3f) {
			tag = woff.toString("latin1", at, at + 4);
			at += 4;
		} else tag = known(flags & 0x3f);
		const length = base128();
		const version = flags >> 6;
		// glyf and loca carry no transform only at version 3; others at 0.
		const nullTransform =
			tag === "glyf" || tag === "loca" ? version === 3 : version === 0;
		expect(nullTransform, `${tag} is transformed`).toBe(true);
		tables.push({ tag, length });
	}
	const sfnt = brotliDecompressSync(woff.subarray(at));
	const table: Record<string, Buffer> = {};
	let offset = 0;
	for (const { tag, length } of tables) {
		table[tag] = sfnt.subarray(offset, offset + length);
		offset += length;
	}
	const unitsPerEm = table.head.readUInt16BE(18);
	const longLoca = table.head.readInt16BE(50) === 1;
	const ascent = table.hhea.readInt16BE(4);
	const descent = -table.hhea.readInt16BE(6);
	const lineGap = table.hhea.readInt16BE(8);
	const metrics = table.hhea.readUInt16BE(34);
	// The cmap's format 4 subtable.
	const cmap = table.cmap;
	const subtables = cmap.readUInt16BE(2);
	let four = -1;
	for (let i = 0; i < subtables; i++) {
		const o = cmap.readUInt32BE(4 + i * 8 + 4);
		if (cmap.readUInt16BE(o) === 4) four = o;
	}
	expect(four).toBeGreaterThan(0);
	const segs = cmap.readUInt16BE(four + 6) / 2;
	const glyphId = (code: number): number => {
		const ends = four + 14;
		const starts = ends + segs * 2 + 2;
		const deltas = starts + segs * 2;
		const ranges = deltas + segs * 2;
		for (let s = 0; s < segs; s++) {
			if (code > cmap.readUInt16BE(ends + s * 2)) continue;
			if (code < cmap.readUInt16BE(starts + s * 2)) return 0;
			const delta = cmap.readInt16BE(deltas + s * 2);
			const range = cmap.readUInt16BE(ranges + s * 2);
			if (range === 0) return (code + delta) & 0xffff;
			const id = cmap.readUInt16BE(
				ranges + s * 2 + range + (code - cmap.readUInt16BE(starts + s * 2)) * 2,
			);
			return id === 0 ? 0 : (id + delta) & 0xffff;
		}
		return 0;
	};
	const loca = (id: number) =>
		longLoca
			? table.loca.readUInt32BE(id * 4)
			: table.loca.readUInt16BE(id * 2) * 2;
	// Every strike is 100 units a pixel (bin/pixel-strike.py).
	const unit = 100;
	expect(unitsPerEm % unit).toBe(0);
	return {
		unitsPerPixel: unit,
		ascent: ascent / unit,
		descent: descent / unit,
		lineGap: lineGap / unit,
		em: unitsPerEm / unit,
		glyph: (char) => {
			const id = glyphId(char.codePointAt(0) as number);
			expect(id, `no glyph for ${char}`).toBeGreaterThan(0);
			const advance =
				table.hmtx.readUInt16BE(Math.min(id, metrics - 1) * 4) / unit;
			const rows = new Map<number, Set<number>>();
			const start = loca(id);
			if (loca(id + 1) > start) {
				const g = table.glyf.subarray(start);
				const contours = g.readInt16BE(0);
				expect(contours).toBeGreaterThan(0);
				const endPts = Array.from({ length: contours }, (_, i) =>
					g.readUInt16BE(10 + i * 2),
				);
				const points = endPts[contours - 1] + 1;
				let p = 10 + contours * 2;
				p += 2 + g.readUInt16BE(p);
				const flags: number[] = [];
				while (flags.length < points) {
					const flag = g[p++];
					flags.push(flag);
					if (flag & 8) {
						const repeat = g[p++];
						for (let r = 0; r < repeat; r++) flags.push(flag);
					}
				}
				const coords = (short: number, same: number) => {
					let value = 0;
					return flags.map((flag) => {
						if (flag & short) value += flag & same ? g[p++] : -g[p++];
						else if (!(flag & same)) {
							value += g.readInt16BE(p);
							p += 2;
						}
						return value;
					});
				};
				const xs = coords(2, 16);
				const ys = coords(4, 32);
				let first = 0;
				for (const end of endPts) {
					const cx = xs.slice(first, end + 1).map((v) => v / unit);
					const cy = ys.slice(first, end + 1).map((v) => v / unit);
					// Each contour is a rectangle of whole pixels.
					for (let y = Math.min(...cy); y < Math.max(...cy); y++)
						for (let x = Math.min(...cx); x < Math.max(...cx); x++) {
							if (!rows.has(y + 1)) rows.set(y + 1, new Set());
							rows.get(y + 1)?.add(x);
						}
					first = end + 1;
				}
			}
			return { rows, advance };
		},
	};
};

/** `text` drawn from its pen at 0: the advance and each row above the baseline's lit columns. */
const draw = (font: Strike, text: string) => {
	let pen = 0;
	const rows = new Map<number, Set<number>>();
	for (const char of text) {
		const { rows: glyph, advance } = font.glyph(char);
		for (const [y, xs] of glyph) {
			if (!rows.has(y)) rows.set(y, new Set());
			for (const x of xs) rows.get(y)?.add(pen + x);
		}
		pen += advance;
	}
	return { rows, advance: pen };
};

/** A capture's black pixels as rows above the baseline, `baseline` the row just above it (a cap's last). */
const inkOf = (
	file: string,
	box: [number, number, number, number],
	baseline: number,
	ink = "000000",
) => {
	const png = PNG.sync.read(readFileSync(path.join(SHOTS, file)));
	const [x0, y0, x1, y1] = box;
	const rows = new Map<number, Set<number>>();
	for (let y = y0; y < y1; y++)
		for (let x = x0; x < x1; x++) {
			const i = (y * png.width + x) * 4;
			const hex = [0, 1, 2]
				.map((k) => png.data[i + k].toString(16).padStart(2, "0"))
				.join("")
				.toUpperCase();
			if (hex !== ink) continue;
			const row = baseline - y + 1;
			if (!rows.has(row)) rows.set(row, new Set());
			rows.get(row)?.add(x - x0);
		}
	return rows;
};

const sorted = (rows: Map<number, Set<number>>) =>
	[...rows.entries()]
		.filter(([, xs]) => xs.size > 0)
		.sort(([a], [b]) => b - a)
		.map(([y, xs]) => [y, [...xs].sort((a, b) => a - b)]);

/** `drawn` placed with its pen at `pen` (a column of the capture's box). */
const shifted = (drawn: Map<number, Set<number>>, pen: number) =>
	new Map(
		[...drawn].map(([y, xs]) => [y, new Set([...xs].map((x) => x + pen))]),
	);

describe("Platinum's pixel strikes against Mac OS 8.1's and 8.5's text", () => {
	const charcoal = strike("Charcoal12-normal-normal.woff2");
	const charcoalBold = strike("Charcoal12-bold-normal.woff2");
	const geneva = strike("Geneva10-normal-normal.woff2");
	const genevaBold = strike("Geneva10-bold-normal.woff2");
	const geneva9 = strike("Geneva9-normal-normal.woff2");
	const geneva9Bold = strike("Geneva9-bold-normal.woff2");

	it("are drawn a pixel a square: Charcoal 12 at 12 px, Geneva 10 at 10 px, Geneva 9 at 9 px", () => {
		expect(charcoal.em).toBe(12);
		expect(geneva.em).toBe(10);
		expect(geneva9.em).toBe(9);
		// Geneva 9's NFNT line: ascent 10, descent 2, as Geneva 10's.
		expect([geneva9.ascent, geneva9.descent, geneva9.lineGap]).toEqual([
			10, 2, 0,
		]);
	});

	it("lay a line as Mac OS does, the same in every browser (finding 11)", () => {
		// Charcoal 12's FontInfo is ascent 12, descent 3 and leading 1: a
		// 16-row line (8.5's alert labels). The strike's line is the same 16
		// rows, so `line-height: normal` is the Mac's, and, having leading,
		// is that in Firefox too, which takes 1.2 em (14.4) for a font with
		// none (Chromium took 12). Its baseline keeps its place in any line
		// box: a line's middle sits five rows above it, as with the old
		// ascent 11 and descent 1.
		const line = (f: typeof charcoal) => f.ascent + f.descent + f.lineGap;
		expect([charcoal.ascent, charcoal.descent, charcoal.lineGap]).toEqual([
			12, 2, 2,
		]);
		expect(line(charcoal)).toBe(16);
		expect(charcoal.ascent - (charcoal.ascent + charcoal.descent) / 2).toBe(5);
		// Firefox's rule: no internal and no external leading, 1.2 em.
		for (const f of [charcoal, charcoalBold, geneva, genevaBold])
			expect(f.ascent + f.descent - f.em + f.lineGap).toBeGreaterThan(0);
		// Geneva 10: ascent 10, descent 2, a 12-row line (its NFNT's).
		expect(line(geneva)).toBe(12);
	});

	it('draws 8.5\'s Finder window title, "Macintosh HD", pixel for pixel and as wide', () => {
		// The 8.5 window's title, its caps on rows 31 to 39 (baseline row
		// 40), after the proxy icon (x 163-178).
		const title = draw(charcoal, "Macintosh HD");
		expect(title.advance).toBe(85);
		const ink = inkOf(
			"mac-os-8.5/platinum-85-finder-document-window.png",
			[182, 28, 274, 44],
			39,
		);
		expect(sorted(shifted(title.rows, 0))).toEqual(sorted(ink));
		// 84 columns of ink, 183 to 266.
		const columns = new Set([...ink.values()].flatMap((xs) => [...xs]));
		expect(Math.max(...columns) - Math.min(...columns) + 1).toBe(84);
	});

	it("draws the screen menu bar's titles as 8.5 does, each stride its width and 13", () => {
		const shot = "mac-os-8.5/platinum-85-finder-document-window.png";
		let pen = 43;
		for (const title of ["File", "Edit", "View", "Special", "Help"]) {
			const drawn = draw(charcoal, title);
			const ink = inkOf(shot, [pen, 3, pen + drawn.advance, 17], 13);
			expect(sorted(drawn.rows), title).toEqual(sorted(ink));
			pen += drawn.advance + 13;
		}
	});

	it("draws 8.5's palette title, Geneva 10 in QuickDraw's bold, pixel for pixel", () => {
		const title = draw(genevaBold, "Applications");
		const ink = inkOf(
			"mac-os-8.5/platinum-85-switcher-palette.png",
			[498, 121, 575, 133],
			130,
		);
		expect(sorted(shifted(title.rows, 0))).toEqual(sorted(ink));
	});

	it("draws QuickDraw's bold as the plain glyph ORed a pixel right, a pixel wider", () => {
		for (const [plain, bold] of [
			[charcoal, charcoalBold],
			[geneva, genevaBold],
			[geneva9, geneva9Bold],
		] as const)
			for (const char of ["A", "g", "W", "1"]) {
				const p = plain.glyph(char);
				const b = bold.glyph(char);
				expect(b.advance).toBe(p.advance + 1);
				const smeared = new Map(
					[...p.rows].map(([y, xs]) => [
						y,
						new Set([...xs].flatMap((x) => [x, x + 1])),
					]),
				);
				expect(sorted(b.rows)).toEqual(sorted(smeared));
			}
	});

	// Mac OS 8.5 revised three of Geneva 9's glyphs, their advances unchanged
	// (the 8.5 audit's A6 and A7): "y" is a five-pixel V where 8.1 and System
	// 7.5 draw a four-pixel u (#..# on four rows, then .###, ...#, ##..), and
	// "i" and "l" are plain stems where they carry a pixel left of the stem's
	// top. The strike is 8.5's own (NFNT 15197 in its Geneva suitcase).
	const bitmap9 = (font: Strike, char: string) => {
		const { rows, advance } = font.glyph(char);
		const lines = [];
		for (let row = 7; row >= -1; row--)
			lines.push(
				Array.from({ length: advance }, (_, x) =>
					rows.get(row)?.has(x) ? "#" : ".",
				).join(""),
			);
		return lines;
	};

	it("draws Geneva 9's y, i and l as Mac OS 8.5 revised them", () => {
		const bitmap = (char: string) => bitmap9(geneva9, char);
		// Rows 7 (the ascender's top) to -1 (the descender's foot); the
		// baseline is under row 1.
		expect(bitmap("y")).toEqual([
			"......",
			"......",
			"#...#.",
			"#...#.",
			".#.#..",
			".#.#..",
			"..#...",
			"..#...",
			"##....",
		]);
		expect(bitmap("i")).toEqual([
			".#.",
			"...",
			".#.",
			".#.",
			".#.",
			".#.",
			".#.",
			"...",
			"...",
		]);
		expect(bitmap("l")).toEqual([
			".#.",
			".#.",
			".#.",
			".#.",
			".#.",
			".#.",
			".#.",
			"...",
			"...",
		]);
	});

	// The bold strike's revised glyphs are the plain ones in QuickDraw's
	// bold (none of 8.5's General Controls titles holds a "y", so the
	// capture test below cannot see its bold y; fonts round 2, finding 6).
	it("draws bold Geneva 9's y, i and l as the revised plain ones smeared a pixel right", () => {
		for (const char of ["y", "i", "l"]) {
			const p = geneva9.glyph(char);
			const b = geneva9Bold.glyph(char);
			expect(b.advance, char).toBe(p.advance + 1);
			const smeared = new Map(
				[...p.rows].map(([y, xs]) => [
					y,
					new Set([...xs].flatMap((x) => [x, x + 1])),
				]),
			);
			expect(sorted(b.rows), char).toEqual(sorted(smeared));
		}
		expect(bitmap9(geneva9Bold, "y")).toEqual([
			".......",
			".......",
			"##..##.",
			"##..##.",
			".####..",
			".####..",
			"..##...",
			"..##...",
			"###....",
		]);
	});

	it("draws 8.5's General Controls labels and group box titles (Geneva 9, plain and bold) pixel for pixel", () => {
		// platinum-85-general-controls-1024x768.png: each string's pen and the
		// last row above its baseline; the titles are QuickDraw's bold.
		const shot = "mac-os-8.5/platinum-85-general-controls-1024x768.png";
		for (const [font, text, pen, baseline] of [
			[geneva9, "Show Desktop when in background", 49, 90],
			[geneva9, "Slow", 390, 108],
			[geneva9, "Show Launcher at system startup", 49, 138],
			[geneva9, "Warn me if computer was shut down improperly", 49, 195],
			[geneva9, "Protect System Folder", 49, 248],
			[geneva9, "Protect Applications folder", 49, 288],
			[geneva9Bold, "Desktop", 35, 61],
			[geneva9Bold, "Insertion Point Blinking", 318, 61],
			[geneva9Bold, "Menu Blinking", 318, 139],
			[geneva9Bold, "Shut Down Warning", 35, 181],
			[geneva9Bold, "Folder Protection", 35, 221],
			[geneva9Bold, "Documents", 270, 221],
		] as const) {
			const drawn = draw(font, text);
			const ink = inkOf(
				shot,
				[pen - 1, baseline - 9, pen + drawn.advance + 1, baseline + 3],
				baseline,
			);
			expect(sorted(shifted(drawn.rows, 1)), text).toEqual(sorted(ink));
		}
	});
});

// Owner ruling 3 (2026-12-03): Apple Guide's body face, Classicy Schoolbook
// 12 (bin/bdf-strike.py, from X.Org's New Century Schoolbook 12-pixel
// bitmaps), the openly licensed stand-in for the New York 12 that Mac OS
// 8.1's About Help sets its copy in. Not New York's own glyphs: its line,
// x-height and widths are New York 12's, measured on that capture.
describe("Apple Guide's Classicy Schoolbook 12 against Mac OS 8.1's About Help", () => {
	const styles = [
		"ClassicySchoolbook12-normal-normal.woff2",
		"ClassicySchoolbook12-bold-normal.woff2",
		"ClassicySchoolbook12-normal-italic.woff2",
		"ClassicySchoolbook12-bold-italic.woff2",
	].map(strike);
	const [plain] = styles;
	const shot = "mac-os-8.1/platinum-81-about-help-floating-window.png";
	// The body's lines: its first baseline 17 rows under the header's rule
	// (row 211, measured below), each 14 rows on.
	const lines: [string, number][] = [
		["The Help menu includes:", 228],
		["• Balloons—to help you identify items on the screen.", 256],
		["• Help—to guide you step-by-step through tasks.", 270],
	];
	const span = (rows: Map<number, Set<number>>) => {
		const columns = [...rows.values()].flatMap((xs) => [...xs]);
		return Math.max(...columns) - Math.min(...columns) + 1;
	};

	// The capture's first line's baseline, the lowest row of "menu" (x 184
	// to 202, letters with no descender), and the header's rule, the first
	// row above it that spans the body's whole width in one color other
	// than the body's white.
	const aboutHelpFirstLine = () => {
		const png = PNG.sync.read(readFileSync(path.join(SHOTS, shot)));
		const at = (x: number, y: number) => {
			const i = (y * png.width + x) * 4;
			return (png.data[i] << 16) | (png.data[i + 1] << 8) | png.data[i + 2];
		};
		const [x0, x1] = [122, 460];
		const uniform = (y: number) => {
			for (let x = x0 + 1; x < x1; x++)
				if (at(x, y) !== at(x0, y)) return false;
			return true;
		};
		let baseline = -1;
		for (let y = 200; y < 250; y++)
			for (let x = 184; x < 203; x++) if (at(x, y) === 0) baseline = y;
		// Up from the baseline, past the text and the body's white rows.
		let rule = baseline;
		while (rule > 0 && !(uniform(rule) && at(x0, rule) !== 0xffffff)) rule--;
		return { rule, baseline };
	};

	it("is drawn a pixel a square at 12 px, in four styles", () => {
		for (const style of styles) expect(style.em).toBe(12);
	});

	it("lays New York 12's line: ascent 9, descent 3 and 2 of leading, the baseline 10 rows into the guide's 14-row line", () => {
		for (const style of styles)
			expect([style.ascent, style.descent, style.lineGap]).toEqual([9, 3, 2]);
		// The guide's pitch (`appleGuide.bodyLineHeight`, 14) leaves a row
		// above and below the 12-row content area: the baseline is 10 rows
		// down. Under the header's rule it sits the body's top padding
		// (`appleGuide.bodyPaddingTop`) and those rows down, as the capture's
		// first line sits under its rule (rulings-serif-r2 finding 5: both
		// measured, the knobs read from platinum.json).
		const knobs = platinumJson.defaults.measurements.appleGuide;
		const intoLine =
			(knobs.bodyLineHeight - plain.ascent - plain.descent) / 2 + plain.ascent;
		expect(intoLine).toBe(10);
		const { rule, baseline } = aboutHelpFirstLine();
		expect(baseline - rule).toBe(knobs.bodyPaddingTop + intoLine);
		// The lines below are laid from that baseline.
		expect(baseline).toBe(lines[0][1]);
	});

	it("has New York 12's x-height, 6 rows, as the capture's", () => {
		expect(plain.glyph("x").rows.size).toBe(6);
		expect(plain.glyph("n").rows.size).toBe(6);
		// "menu" in the capture (x 184 to 202): x-height letters only, on
		// rows 1 to 6 above the baseline.
		const ink = inkOf(shot, [184, 214, 203, 232], 228);
		expect([...ink.keys()].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6]);
	});

	it("sets each About Help line within three pixels of New York 12's width", () => {
		for (const [text, baseline] of lines) {
			const drawn = span(draw(plain, text).rows);
			const ink = span(
				inkOf(shot, [122, baseline - 12, 455, baseline + 4], baseline),
			);
			expect(
				Math.abs(drawn - ink),
				`${text}: ${drawn} vs ${ink}`,
			).toBeLessThanOrEqual(3);
		}
	});

	it("covers the guide's copy: every character of the bundled topics", () => {
		for (const style of styles)
			for (const char of "The Help menu includes:•—…’“”-End")
				expect(style.glyph(char).advance).toBeGreaterThan(0);
	});
});
