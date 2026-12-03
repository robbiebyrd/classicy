# System 7's bundled fonts

The faces in this folder are bundled with `@classicy/appearance-system7`, and
two of them are modified, with the permission of the project's owner, who
vouches for bundling, modifying and redistributing them (owner ruling of
2026-12-03). They are not covered by the package's Unlicense: each keeps the
rights its makers hold, as its own `name` table records them. Each file is a
byte-identical copy of Platinum's face of the same name
(`packages/appearance/platinum/src/assets/fonts/`), so a host loading both
packages draws one set of glyphs. This note ships in the package as
`src/assets/fonts/README.md`; the faces it describes ship in `dist/assets/`
(the files named below), which holds no copy of it.

| File | Face | Origin, as the file records it | Changed |
| --- | --- | --- | --- |
| `ChicagoFLF-normal-normal.woff2` | ChicagoFLF | Robin Casady, public domain (the font's own notice) | No |
| `Geneva-normal-normal.woff2` | Geneva | © 1990-91 Apple Computer Inc., Type Solutions Inc., The Font Bureau Inc. | No |
| `Geneva-bold-normal.woff2` | Geneva Bold | MicroLogic Software, Inc., 1994 | Its `cmap` repaired (below) |
| `Geneva-normal-italic.woff2` | Geneva Oblique | MicroLogic Software, Inc., 1994 | Its `cmap` repaired (below) |
| `Monaco-normal-normal.woff2` | Monaco | Jamie Place, 2012 (FontStruct), Creative Commons Attribution-ShareAlike | No |

## What was changed (2026-12-03, story 0234-exp)

Geneva Bold's and Geneva Oblique's format 4 `cmap` subtables ended with two
segments at U+FFFF, the second mapping the noncharacter U+FFFF to
`logicalnot`, which the OpenType Sanitizer flags (Firefox: "cmap: multiple
0xffff terminators found"). The subtables are rebuilt with the one
terminating segment; every other character maps to the glyph it did, and
every glyph outline, metric, hinting program and name is byte for byte what
it was.

System 7 keeps Geneva as it has drawn it: it ships none of Platinum's Geneva
9 strike, whose `y`, `i` and `l` are Mac OS 8.5's revision. System 7.5's
Geneva 9 draws the older glyphs (a u-shaped `y`; `i` and `l` with a pixel
left of the stem's top).
