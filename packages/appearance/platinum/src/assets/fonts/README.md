# Platinum's bundled fonts

The faces in this folder are bundled with `@classicy/appearance-platinum`, and
some of them are modified, with the permission of the project's owner, who
vouches for bundling, modifying and redistributing them (owner ruling of
2026-12-03). They are not covered by the package's Unlicense: each keeps the
rights its makers hold, as its own `name` table records them. This note ships
in the package as `src/assets/fonts/README.md`; the faces it describes ship
in `dist/assets/` (the files named below), which holds no copy of it.

| File | Face | Origin, as the file records it | Changed |
| --- | --- | --- | --- |
| `Charcoal-normal-normal.woff2` | Charcoal | © 1995-1997 The Font Bureau, Inc. (Mac OS 8's system font) | No |
| `Charcoal12-normal-normal.woff2`, `Charcoal12-bold-normal.woff2` | Charcoal 12 | Drawn from Mac OS 8.5's Charcoal at 12 pixels (`bin/pixel-strike.py`) | Made here: one square a pixel, plain and in QuickDraw's bold |
| `Geneva10-normal-normal.woff2`, `Geneva10-bold-normal.woff2` | Geneva 10 | Drawn from Mac OS 8.5's Geneva 10 bitmap (NFNT 7227) | Made here, as above |
| `Geneva9-normal-normal.woff2`, `Geneva9-bold-normal.woff2` | Geneva 9 | Drawn from Mac OS 8.5's Geneva 9 bitmap (NFNT 15197): 8.5's revised `y` (a V), `i` and `l` (plain stems) | Made here, as above |
| `ChicagoFLF-normal-normal.woff2` | ChicagoFLF | Robin Casady, public domain (the font's own notice) | No |
| `Geneva-normal-normal.woff2` | Geneva | © 1990-91 Apple Computer Inc., Type Solutions Inc., The Font Bureau Inc. | No |
| `Geneva-bold-normal.woff2` | Geneva Bold | MicroLogic Software, Inc., 1994 | Its `cmap` repaired (below) |
| `Geneva-normal-italic.woff2` | Geneva Oblique | MicroLogic Software, Inc., 1994 | Its `cmap` repaired (below) |
| `AppleGaramond-*.woff2` (six faces) | Apple Garamond | © 1991 Bitstream Inc. | The two italics' `OS/2` style bits (below); the others no |
| `Monaco-normal-normal.woff2` | Monaco | Jamie Place, 2012 (FontStruct), Creative Commons Attribution-ShareAlike | No |
| `ClassicySchoolbook12-*.woff2` (four faces) | Classicy Schoolbook 12 | Drawn from Adobe's New Century Schoolbook 12 bitmaps (X.Org font-adobe-75dpi 1.0.4), under Adobe's and DEC's permissive notice; see `ClassicySchoolbook12-LICENSE.txt` beside it | Made here: one square a pixel, New York 12's line metrics, renamed (Apple Guide's body face, owner ruling of 2026-12-03) |
| `VCROSDMono-normal-normal.woff2` | VCR OSD Mono | MrManet (designer), version 1.001 of March 31, 2015; no license recorded | Its `gasp` version (below) |

## What was changed (2026-12-03, story 0234-exp)

Only tables the OpenType Sanitizer (which Firefox and Chromium run on every
downloaded font) warned about were rewritten; every glyph outline, metric,
hinting program and name is byte for byte what it was.

- **Geneva Bold and Geneva Oblique:** each format 4 `cmap` subtable ended
  with two segments at U+FFFF, the second mapping the noncharacter U+FFFF to
  `logicalnot` (Firefox: "cmap: multiple 0xffff terminators found"). The
  subtables are rebuilt with the one terminating segment; every other
  character maps to the glyph it did. System 7 ships byte-identical copies.
- **Apple Garamond Italic and Light Italic:** `OS/2.fsSelection` had the
  REGULAR bit set beside ITALIC (Firefox: "OS/2: Adjusting head.macStyle
  (regular) to match fsSelection"); REGULAR is cleared.
- **VCR OSD Mono:** its version 0 `gasp` table used a version 1 flag
  (Firefox: "gasp: Changed the version number to 1"); the version is 1.

The one-pixel strikes are made by `bin/pixel-strike.py` from Mac OS 8.5's
own font suitcases (its install CD, as Infinite Mac boots it).
