# Builds Platinum's "Charcoal 12" face (src/assets/fonts/Charcoal12-normal-normal.woff2):
# the one-pixel strike Platinum's window titles and menus draw while fonts
# are not smoothed, as Mac OS 8.5's Mac OS Default theme and 8.1 draw
# Charcoal 12 (ClassicyFontSmoothing.ts). Each glyph is Charcoal's own
# TrueType outline (src/assets/fonts/Charcoal-normal-normal.woff2) hinted and
# rasterized monochrome by FreeType at 12 pixels per em, every lit pixel
# written back as a square of 100 units in a 1200-unit em, so at 12 px each
# square is one CSS pixel and the text draws 1-bit in every browser; the
# advances are the hinted ones, whole pixels.
#
# Not run by the build: run it by hand when the source face changes, with
# fontTools, brotli and freetype-py on the Python path:
#   python3 packages/appearance/platinum/bin/charcoal-pixel-strike.py \
#     <Charcoal.ttf decoded from the woff2> <out.woff2> "Charcoal 12" 12
# (decode the woff2 with fontTools: TTFont(path); font.flavor = None;
# font.save(ttf)).
import sys

import freetype
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

src, out, family, ppem = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
UNIT = 100
upm = UNIT * ppem
face = freetype.Face(src)
face.set_pixel_sizes(0, ppem)
flags = freetype.FT_LOAD_RENDER | freetype.FT_LOAD_TARGET_MONO | freetype.FT_LOAD_MONOCHROME
orig = TTFont(src)
cmap = orig.getBestCmap()
order = [".notdef"]
glyphs = {}
metrics = {}
byname = {}
asc = face.size.ascender >> 6
desc = face.size.descender >> 6
def glyph_for(code):
    face.load_char(code, flags)
    g = face.glyph
    bm = g.bitmap
    pen = TTGlyphPen(None)
    for y in range(bm.rows):
        x = 0
        while x < bm.width:
            lit = lambda xx: bm.buffer[y * bm.pitch + (xx >> 3)] & (0x80 >> (xx & 7))
            if not lit(x):
                x += 1
                continue
            x0 = x
            while x < bm.width and lit(x):
                x += 1
            left = (g.bitmap_left + x0) * UNIT
            right = (g.bitmap_left + x) * UNIT
            top = (g.bitmap_top - y) * UNIT
            bottom = top - UNIT
            pen.moveTo((left, bottom)); pen.lineTo((left, top)); pen.lineTo((right, top)); pen.lineTo((right, bottom)); pen.closePath()
    return pen.glyph(), (g.advance.x >> 6) * UNIT, g.bitmap_left * UNIT
empty = TTGlyphPen(None).glyph()
glyphs[".notdef"] = empty
metrics[".notdef"] = (ppem * UNIT // 2, 0)
mapping = {}
for code, name in sorted(cmap.items()):
    if name in glyphs:
        mapping[code] = name
        continue
    glyph, adv, lsb = glyph_for(code)
    glyphs[name] = glyph
    metrics[name] = (adv, lsb)
    order.append(name)
    mapping[code] = name
fb = FontBuilder(upm, isTTF=True)
fb.setupGlyphOrder(order)
fb.setupCharacterMap(mapping)
fb.setupGlyf(glyphs)
for n, g in glyphs.items():
    g.recalcBounds(fb.font["glyf"]) if hasattr(g, "recalcBounds") else None
hmtx = {}
for n in order:
    adv, _ = metrics[n]
    g = glyphs[n]
    xmin = getattr(g, "xMin", 0) if g.numberOfContours else 0
    hmtx[n] = (adv, xmin)
fb.setupHorizontalMetrics(hmtx)
# The line metrics: an em tall, the baseline a pixel above its bottom (a
# title's 9-pixel caps on bar rows 6-14 under its parts' top on row 4, 8.1's
# rows); the glyphs' own descenders fall below it.
asc, desc = ppem - 1, -1
fb.setupHorizontalHeader(ascent=asc * UNIT, descent=desc * UNIT, lineGap=0)
fb.setupNameTable({"familyName": family, "styleName": "Regular", "uniqueFontIdentifier": family.replace(" ", "") + "-Regular", "fullName": family, "psName": family.replace(" ", "") + "-Regular", "version": "Version 1.0", "copyright": "Glyphs: " + (orig["name"].getDebugName(0) or "") + " (rasterized at " + str(ppem) + " pixels per em)"})
fb.setupOS2(sTypoAscender=asc * UNIT, sTypoDescender=desc * UNIT, sTypoLineGap=0, usWinAscent=asc * UNIT, usWinDescent=-desc * UNIT, fsType=0)
fb.setupPost()
from fontTools.ttLib import newTable
gasp = newTable("gasp"); gasp.gaspRange = {0xFFFF: 0}; gasp.version = 1; fb.font["gasp"] = gasp
fb.font.flavor = "woff2"
fb.save(out)
print("glyphs", len(order), "asc", asc, "desc", desc)
