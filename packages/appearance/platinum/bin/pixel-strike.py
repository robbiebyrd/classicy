# Builds Platinum's one-pixel strikes (src/assets/fonts/*-normal-normal.woff2
# and *-bold-normal.woff2 named "<Family> <size>"): the faces Platinum's
# window titles, menus, dialog text and the Application Switcher's palette
# title draw in while fonts are not smoothed, as Mac OS 8.5's Mac OS Default
# theme and 8.1 draw them (ClassicyFontSmoothing.ts). Every lit pixel of a
# glyph is written as a square of 100 units in a (100 x size)-unit em, so at
# its size each square is one CSS pixel and the text draws 1-bit in every
# browser; advances are whole pixels.
#
# The sources are Mac OS 8.5's own fonts, from its install CD's System
# Folder:Fonts (the image Infinite Mac boots: "Mac OS 8.5.json" in
# mihaip/infinite-mac's CD-ROMs/System Software, an HFS volume): the
# suitcases' resource forks, read with the `machfs` and `macresources`
# Python packages. Mac OS 8.1's CD ("Mac OS 8.1.json") holds the same
# Charcoal at 12 pixels (every glyph the two share rasterizes alike) and an
# older Geneva 10, whose "l" 8.5's palette title does not draw.
#
#   sfnt <suitcase.rsrc> <ppem>   Charcoal: the suitcase holds only its
#       TrueType outline ('sfnt' 15699 in 8.5's). Each glyph is hinted by
#       FreeType's classic (v35) interpreter, as Apple's scaler ran the
#       font's instructions, and rasterized monochrome; each advance is the
#       font's own 'hdmx' width at that size. This reproduces 8.1's and
#       8.5's titles, menus and alerts pixel for pixel
#       (resources/screenshots/mac-os-8.1/platinum-81-finder-document-
#       window-9500.png: "Macintosh HD", "File" ... "Help"), but for the
#       glyphs in SFNT_OVERRIDES. With `bold`, QuickDraw's bold of that
#       raster, as below.
#   nfnt <suitcase.rsrc> <resource id> [bold]   Geneva: the suitcase's
#       bitmap strike (NFNT 7227 is 8.5's Geneva 10, NFNT 15197 its
#       Geneva 9, with 8.5's revised "y", "i" and "l") drawn as is, and with
#       `bold` as QuickDraw synthesizes bold from a plain strike (each glyph
#       ORed with itself a pixel right, its advance a pixel wider; Inside
#       Macintosh: Text, "Font Style"), which is 8.5's palette title
#       ("Applications", platinum-85-switcher-palette.png) pixel for pixel.
#
# Not run by the build: run it by hand when a source changes, with
# fontTools, brotli and freetype-py (sfnt) and macresources on the Python
# path:
#   python3 packages/appearance/platinum/bin/pixel-strike.py \
#     <out.woff2> "<family>" <bold|regular> sfnt|nfnt <suitcase.rsrc> <ppem|id>
import io
import os
import struct
import sys

os.environ["FREETYPE_PROPERTIES"] = "truetype:interpreter-version=35"

import macresources  # noqa: E402
from fontTools.fontBuilder import FontBuilder  # noqa: E402
from fontTools.pens.ttGlyphPen import TTGlyphPen  # noqa: E402
from fontTools.ttLib import TTFont, newTable, woff2  # noqa: E402

UNIT = 100
out, family, weight, mode, suitcase, arg = sys.argv[1:7]
bold = weight == "bold"
resources = list(macresources.parse_file(open(suitcase, "rb").read()))


def pen_for(rows, left):
    """rows: {y: set(x)} with y the row above the baseline (1 = the row just above)."""
    pen = TTGlyphPen(None)
    for top, xs in rows.items():
        xs = sorted(xs)
        i = 0
        while i < len(xs):
            x0 = xs[i]
            while i + 1 < len(xs) and xs[i + 1] == xs[i] + 1:
                i += 1
            x1 = xs[i] + 1
            pen.moveTo(((left + x0) * UNIT, (top - 1) * UNIT))
            pen.lineTo(((left + x0) * UNIT, top * UNIT))
            pen.lineTo(((left + x1) * UNIT, top * UNIT))
            pen.lineTo(((left + x1) * UNIT, (top - 1) * UNIT))
            pen.closePath()
            i += 1
    return pen.glyph()


# Glyphs whose FreeType raster differs from 8.1's and 8.5's, by their
# captures: rows
# from the top of the glyph's ink down to the row above the baseline,
# columns from the pen. The only one found: "w", whose apex 8.1 draws two
# pixels wide (resources/screenshots/mac-os-8.1/platinum-81-finder-document-
# window-9500.png, "View" at x 113, rows 7 to 13; the View menu's "View
# Options..." the same); every other glyph of every Charcoal 12 string in
# the 8.1 captures (titles, the bar, its View menu, the Finder's Empty Trash
# and Put Away alerts) equals FreeType's (platinumPixelStrikes.test.ts).
SFNT_OVERRIDES = {
    "w": ["##..##...##", "##..##...##", ".##.###..#.", ".##.###.##.", "..###.###..", "..###.###..", "...#...#..."],
}

glyphs = {}  # unicode -> (rows, left, advance)
if mode == "sfnt":
    import freetype

    ppem = int(arg)
    sfnt = next(bytes(r) for r in resources if r.type == b"sfnt")
    tt = TTFont(io.BytesIO(sfnt))
    hdmx = tt["hdmx"].hdmx[ppem]
    face = freetype.Face(io.BytesIO(sfnt))
    face.set_pixel_sizes(0, ppem)
    flags = freetype.FT_LOAD_RENDER | freetype.FT_LOAD_TARGET_MONO | freetype.FT_LOAD_MONOCHROME
    source = tt["name"].getDebugName(1)
    # The line: Mac OS's own for the face at this size (its FontInfo, from
    # 'hhea': Charcoal 12's ascent 12, descent 3 and leading 1, a 16-row
    # line, as 8.5's alerts lay their labels), so a browser's `normal` line
    # height is the Mac's and the same in every browser (Firefox takes 1.2
    # em for a font with no leading at all). The baseline keeps its place in
    # any line box: the ascent the size and the descent 2, so the line's
    # middle is ppem / 2 - 1 above the baseline, as with the old 11 and 1;
    # the rest of the 16 rows is line gap.
    upm = tt["head"].unitsPerEm
    hh = tt["hhea"]
    mac_line = round(hh.ascent * ppem / upm) + round(-hh.descent * ppem / upm) + round(hh.lineGap * ppem / upm)
    ascent, descent = ppem, 2
    line_gap = mac_line - ascent - descent
    for code, name in sorted(tt.getBestCmap().items()):
        face.load_char(code, flags)
        g = face.glyph
        bm = g.bitmap
        rows = {}
        for y in range(bm.rows):
            for x in range(bm.width):
                if bm.buffer[y * bm.pitch + (x >> 3)] & (0x80 >> (x & 7)):
                    rows.setdefault(g.bitmap_top - y, set()).update({x, x + 1} if bold else {x})
        left = g.bitmap_left
        override = SFNT_OVERRIDES.get(chr(code))
        if override:
            rows, left = {}, 0
            for i, line in enumerate(override):
                for x, ch in enumerate(line):
                    if ch == "#":
                        rows.setdefault(len(override) - i, set()).update({x, x + 1} if bold else {x})
        glyphs[code] = (rows, left, hdmx[name] + (1 if bold else 0))
else:
    rid = int(arg)
    d = next(bytes(r) for r in resources if r.type == b"NFNT" and r.id == rid)
    (_, first, last, _, kern, _, _, height, owt, ascent, descent, _, row_words) = struct.unpack(">13h", d[:26])
    line_gap = 0
    ppem = next(
        size
        for r in resources if r.type == b"FOND"
        for i in range(struct.unpack(">h", bytes(r)[52:54])[0] + 1)
        for size, style, fid in [struct.unpack(">hhh", bytes(r)[54 + 6 * i:60 + 6 * i])]
        if fid == rid and style == 0
    )
    source = next(r.name for r in resources if r.type == b"FOND")
    image = d[26:26 + row_words * 2 * height]
    count = last - first + 3
    loc_at = 26 + row_words * 2 * height
    loc = struct.unpack(">%dH" % count, d[loc_at:loc_at + 2 * count])
    ow = struct.unpack(">%dH" % (count - 1), d[16 + owt * 2:16 + owt * 2 + 2 * (count - 1)])
    for i in range(last - first + 1):
        code = first + i
        if ow[i] == 0xFFFF or code < 0x20 or code == 0x7F:
            continue
        ch = bytes([code]).decode("mac_roman")
        offset, width = ow[i] >> 8, ow[i] & 0xFF
        rows = {}
        for y in range(height):
            row = image[y * row_words * 2:(y + 1) * row_words * 2]
            for x in range(loc[i], loc[i + 1]):
                if (row[x >> 3] >> (7 - (x & 7))) & 1:
                    px = x - loc[i]
                    rows.setdefault(ascent - y, set()).update({px, px + 1} if bold else {px})
        glyphs[ord(ch)] = (rows, kern + offset, width + (1 if bold else 0))

upm = UNIT * ppem
order = [".notdef"]
outlines = {".notdef": TTGlyphPen(None).glyph()}
advances = {".notdef": (upm // 2, 0)}
cmap = {}
for code, (rows, left, advance) in sorted(glyphs.items()):
    name = "uni%04X" % code
    order.append(name)
    outlines[name] = pen_for(rows, left)
    advances[name] = advance * UNIT
    cmap[code] = name
fb = FontBuilder(upm, isTTF=True)
fb.setupGlyphOrder(order)
fb.setupCharacterMap(cmap)
fb.setupGlyf(outlines)
glyf = fb.font["glyf"]
hmtx = {}
for name in order:
    g = glyf[name]
    g.recalcBounds(glyf)
    adv = advances[name][0] if isinstance(advances[name], tuple) else advances[name]
    hmtx[name] = (adv, g.xMin if g.numberOfContours else 0)
fb.setupHorizontalMetrics(hmtx)
# The line box: the strike's ascent above the baseline, its descent below
# and its line gap.
fb.setupHorizontalHeader(ascent=ascent * UNIT, descent=-descent * UNIT, lineGap=line_gap * UNIT)
style = "Bold" if bold else "Regular"
ps = family.replace(" ", "") + "-" + style
fb.setupNameTable({
    "familyName": family,
    "styleName": style,
    "uniqueFontIdentifier": ps,
    "fullName": family + (" Bold" if bold else ""),
    "psName": ps,
    "version": "Version 2.0",
    "copyright": "Glyphs: Mac OS 8.5's " + source + " " + str(ppem) + (" (QuickDraw bold)" if bold else "") + ", one square a pixel",
})
fb.setupOS2(
    sTypoAscender=ascent * UNIT, sTypoDescender=-descent * UNIT, sTypoLineGap=line_gap * UNIT,
    usWinAscent=ascent * UNIT, usWinDescent=descent * UNIT, fsType=0,
    usWeightClass=700 if bold else 400, fsSelection=0x20 if bold else 0x40,
)
fb.setupPost()
fb.font["head"].macStyle = 1 if bold else 0
# Fixed dates, so a rebuild from the same source is byte-identical.
fb.font["head"].created = fb.font["head"].modified = 2970000000  # 1998, in the Mac epoch
gasp = newTable("gasp")
gasp.gaspRange = {0xFFFF: 0}
gasp.version = 1
fb.font["gasp"] = gasp
# Saved untransformed (no WOFF2 glyf/loca transform), so a test reads the
# glyphs with Node's own Brotli (platinumPixelStrikes.test.ts).
ttf = io.BytesIO()
fb.font.recalcTimestamp = False  # keep the fixed dates above
fb.save(ttf)
ttf.seek(0)
woff2.compress(ttf, out, transform_tables=set())
print(out, "glyphs", len(order), "ppem", ppem, "ascent", ascent, "descent", descent, "line gap", line_gap)
