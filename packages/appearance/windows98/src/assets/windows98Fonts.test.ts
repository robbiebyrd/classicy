import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PLATINUM_FONT_FACES } from "../../../platinum/src/assets/platinumFonts.internal";
import { SYSTEM7_FONT_FACES } from "../../../system7/src/assets/system7Fonts.internal";
import {
	WINDOWS98_FONT_FACES,
	WINDOWS98_FONT_FAMILY,
	WINDOWS98_PIXELATED_FONT_FAMILY,
} from "./windows98Fonts.internal";

// Windows 98's interface faces (docs/windows98-asset-inventory.md, "Fonts"):
// MS Sans Serif was a bitmap font no browser loads, so the package ships two
// recreations of it, which a user picks between in the Fonts tab: R95 Sans
// Serif (React95's conversion of Windows 95's SSERIFE.FON, rebuilt by
// bin/convert-r95-font.ts), the family the themes name first, with its
// notice; and 98.css's Pixelated MS Sans Serif, lou's FontStruct "MS Sans
// Serif" and "MS Sans Serif Bold" (CC BY-SA 3.0), the family they name
// second, with the readme and license files its license asks to travel with
// it.

const FONTS = path.join(import.meta.dirname, "fonts");
/** The two families every 11 px MS Sans Serif stack names first, in order. */
const PIXEL_PAIR = [WINDOWS98_FONT_FAMILY, WINDOWS98_PIXELATED_FONT_FAMILY];

/** A stack's first two quoted families. */
const leadingFamilies = (stack: string) =>
	[...stack.matchAll(/"([^"]+)"/g)].slice(0, 2).map((m) => m[1]);

const NOTICES = [
	"r95-readme.txt",
	"font-bold-license.txt",
	"font-bold-readme.txt",
	"font-license.txt",
	"font-readme.txt",
];

describe("Windows 98's fonts", () => {
	it("are R95 Sans Serif and Pixelated MS Sans Serif, regular and bold, beside their notices", () => {
		expect(
			WINDOWS98_FONT_FACES.map(({ family, weight, style }) =>
				[family, weight, style].join(" "),
			),
		).toEqual([
			"R95 Sans Serif normal normal",
			"R95 Sans Serif bold normal",
			"Pixelated MS Sans Serif normal normal",
			"Pixelated MS Sans Serif bold normal",
		]);
		expect(readdirSync(FONTS).sort()).toEqual(
			[
				...WINDOWS98_FONT_FACES.map(({ file }) => `${file}.woff2`),
				...NOTICES,
			].sort(),
		);
	});

	it("are woff2 files", () => {
		for (const { file } of WINDOWS98_FONT_FACES)
			expect(
				readFileSync(path.join(FONTS, `${file}.woff2`)).toString(
					"latin1",
					0,
					4,
				),
				file,
			).toBe("wOF2");
	});

	// The stack every theme gives the interface resolves to the package's own
	// faces before any host font, R95 first and Pixelated MS Sans Serif after
	// it (drawing what R95 leaves out, `…` among them); the monospaced stacks
	// (Fixedsys first) name faces the host supplies.
	it("are the families every theme names first and second for its interface text", async () => {
		const { default: json } = await import("../windows98.json");
		for (const theme of [json.defaults, ...json.presets])
			for (const key of ["ui", "header", "body"] as const)
				expect(
					leadingFamilies(theme.typography[key]),
					`${theme.id} ${key}`,
				).toEqual(PIXEL_PAIR);
	});

	// A package font in MS Sans Serif names the pixel faces only at 11 px, the
	// 8-point face they recreate (the .theme importer's rule): there it leads
	// with both, at any other size it names neither. The icon font's size is
	// the desktop's icon font size when it holds none. Which fonts are MS Sans
	// Serif is Windows 98 SE's (SHELL2.INF; the caption's face and size are
	// pinned to it per scheme in ClassicyWindows98.test.ts), so the number of
	// each font that leads with the pair is pinned too: one that loses the
	// pair, to another face or none, changes its count.
	it("lead every 11 px MS Sans Serif package font, and no other", async () => {
		const { default: json } = await import("../windows98.json");
		const leading: Record<string, number> = {};
		let checked = 0;
		for (const theme of [json.defaults, ...json.presets])
			for (const [name, f] of Object.entries(theme.typography.families ?? {})) {
				if (!/"MS Sans Serif"/.test(f.font)) continue;
				checked++;
				const size =
					"size" in f && typeof f.size === "number"
						? f.size
						: name === "icon"
							? theme.desktop?.iconFontSize
							: undefined;
				const id = `${theme.id} ${name} (${size} px)`;
				if (size === 11) {
					expect(leadingFamilies(f.font), id).toEqual(PIXEL_PAIR);
					leading[name] = (leading[name] ?? 0) + 1;
				} else
					for (const family of PIXEL_PAIR)
						expect(f.font, id).not.toContain(`"${family}"`);
			}
		expect(checked).toBeGreaterThan(100);
		// Over the defaults and the 34 presets.
		expect(leading).toEqual({
			caption: 16,
			smallCaption: 17,
			menu: 18,
			message: 18,
			icon: 20,
		});
	});

	// No face is another package's: the faces are Windows 98's alone, and no
	// `@font-face` rule is shared with Platinum or System 7.
	it("share no family or file with another package", () => {
		for (const other of [...PLATINUM_FONT_FACES, ...SYSTEM7_FONT_FACES]) {
			expect(other.family).not.toBe(WINDOWS98_FONT_FAMILY);
			expect(other.family).not.toBe(WINDOWS98_PIXELATED_FONT_FAMILY);
			for (const { file } of WINDOWS98_FONT_FACES)
				expect(other.file).not.toBe(file);
		}
	});

	// CC BY-SA 3.0 and the readmes: "If you redistribute the font file in this
	// archive, it must be accompanied by all the other files from this
	// archive". Each readme names its face's FontStruct page, each license
	// the license.
	it.each([
		["font-readme.txt", "font-license.txt", "1384746", "MS Sans Serif"],
		[
			"font-bold-readme.txt",
			"font-bold-license.txt",
			"1384862",
			"MS Sans Serif Bold",
		],
	])("keeps %s and %s with their face", (readme, license, id, name) => {
		const readmeText = readFileSync(path.join(FONTS, readme), "utf8");
		const licenseText = readFileSync(path.join(FONTS, license), "utf8");
		expect(readmeText).toContain(
			`https://fontstruct.com/fontstructions/show/${id}`,
		);
		expect(readmeText).toContain("must be accompanied by all");
		expect(licenseText).toContain(`The FontStruction “${name}”`);
		expect(licenseText).toContain(
			"http://creativecommons.org/licenses/by-sa/3.0/",
		);
	});

	// R95 Sans Serif's notice names its source, its commit, and the
	// copyright R95 Fonts states for the bitmaps and its tooling.
	it("keeps r95-readme.txt with R95 Sans Serif", () => {
		const text = readFileSync(path.join(FONTS, "r95-readme.txt"), "utf8");
		expect(text).toContain("https://github.com/React95/R95-fonts");
		expect(text).toContain("commit 6a08e43");
		expect(text).toContain("Copyright Microsoft Corp.");
		expect(text).toContain("MIT License");
	});

	// The package README's "Asset sources" names each face, its original and
	// its notices, and its license.
	it("are credited in the package README with their notices and license", () => {
		const readme = readFileSync(
			path.resolve(import.meta.dirname, "../../README.md"),
			"utf8",
		);
		for (const { file } of WINDOWS98_FONT_FACES)
			expect(readme, file).toContain(`| \`${file}.woff2\` |`);
		for (const notice of NOTICES) expect(readme, notice).toContain(notice);
		expect(readme).toContain(
			"[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)",
		);
	});

	it("registers them as <style id=classicy-fonts-windows98>, one @font-face each", async () => {
		await import("./windows98Assets");
		const css =
			document.getElementById("classicy-fonts-windows98")?.textContent ?? "";
		expect(css.match(/@font-face/g)).toHaveLength(WINDOWS98_FONT_FACES.length);
		for (const { family, file, weight, style } of WINDOWS98_FONT_FACES)
			expect(css).toMatch(
				new RegExp(
					`font-family:"${family}";src:url\\("[^"]*/fonts/${file}\\.woff2"\\) format\\("woff2"\\);font-weight:${weight};font-style:${style}`,
				),
			);
	}, 30_000);
});
