// Windows 98's bundled font faces: the one list that both the runtime
// registration (windows98Assets.ts, which writes
// `<style id="classicy-fonts-windows98">`) and the static stylesheet for
// strict-CSP hosts (dist/classicy-windows98.fonts.css, emitted by
// classicyPackageStylesheetsPlugin in vite.config.ts and checked by
// bin/verify-dist.mjs invariant 6) are built from. `file` is the face's
// basename in ./fonts, without `.woff2`, named as Platinum names its faces
// (`<family without spaces>-<weight>-<style>`).
//
// Two families recreate MS Sans Serif 8 pt at 96 dpi, the face Windows 98
// drew its interface in (sserife.fon, a bitmap font no browser loads), and a
// user picks either in the Appearance Manager's Fonts tab:
//
// - "R95 Sans Serif", the family every Windows 98 theme gives first in its
//   `ui`, `header`, `body` and package font stacks (windows98.json): React95's
//   R95 Fonts conversion of Windows 95's own SSERIFE.FON bitmaps, rebuilt by
//   bin/convert-r95-font.ts with an 11 px em, GDI's overstruck bold and no
//   stand-ins for the characters the font never drew. Its notice,
//   r95-readme.txt, sits beside the faces.
// - "Pixelated MS Sans Serif", every theme's second family (so it draws what
//   R95 leaves out, `…` among them): 98.css's pixel-for-pixel recreation by
//   FontStruct user "lou", licensed CC BY-SA 3.0. Its readme and license files
//   sit beside the faces in ./fonts and ship in the package (`files`), as the
//   readmes require.
//
// Import-free, erasable TypeScript: bin/verify-dist.mjs loads it through
// Node's type stripping.

/** One bundled face: its family, its file in ./fonts and its descriptors. */
export type Windows98FontFace = {
	family: string;
	file: string;
	weight: string;
	style: string;
};

/** The family the themes name first: R95 Sans Serif. */
export const WINDOWS98_FONT_FAMILY = "R95 Sans Serif";

/** The family the themes name second: 98.css's Pixelated MS Sans Serif. */
export const WINDOWS98_PIXELATED_FONT_FAMILY = "Pixelated MS Sans Serif";

const face = (
	family: string,
	file: string,
	weight = "normal",
	style = "normal",
): Windows98FontFace => ({ family, file, weight, style });

export const WINDOWS98_FONT_FACES: readonly Windows98FontFace[] = [
	face(WINDOWS98_FONT_FAMILY, "R95SansSerif-normal-normal"),
	face(WINDOWS98_FONT_FAMILY, "R95SansSerif-bold-normal", "bold"),
	face(WINDOWS98_PIXELATED_FONT_FAMILY, "PixelatedMSSansSerif-normal-normal"),
	face(
		WINDOWS98_PIXELATED_FONT_FAMILY,
		"PixelatedMSSansSerif-bold-normal",
		"bold",
	),
];
