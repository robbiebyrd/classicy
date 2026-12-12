R95 Sans Serif (R95SansSerif-normal-normal.woff2, R95SansSerif-bold-normal.woff2)

MS Sans Serif 8 point at 96 dpi from Windows 95 (SSERIFE.FON), as converted
to TrueType by R95 Fonts, Gabriel Daltoso's project for React95:

  https://github.com/React95/R95-fonts
  (sources/sans-serif/96dpi/8pt/R95-sans-serif-vga-8pt.ttf, commit 6a08e43)

R95 Fonts' README: "The original bitmap data is Copyright Microsoft Corp.
1987. All rights reserved. The conversion tooling in this repository is
released under the MIT License."

Classicy rebuilt the two faces from that file (the Windows 98 Appearance
Package's bin/convert-r95-font.ts): the em is the font's 11-pixel character
height, so the faces draw pixel for pixel at 11 px; the bold face is GDI's
simulated bold, each glyph drawn again one pixel to the right; and the
characters the original font never drew, which R95 fills with a look-alike,
are left out. The glyphs are otherwise R95's, pixel for pixel.
