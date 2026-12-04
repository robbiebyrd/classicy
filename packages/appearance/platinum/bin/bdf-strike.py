# Builds a one-pixel strike from an X11 BDF bitmap font: every lit pixel of
# a glyph is written as a square of 100 units in a (100 x size)-unit em, so
# at its pixel size each square is one CSS pixel and the text draws 1-bit in
# every browser; advances are the BDF's whole-pixel DWIDTHs (as
# pixel-strike.py builds the Mac OS 8.5 strikes).
#
# Platinum's Apple Guide body face, "Classicy Schoolbook 12"
# (src/assets/fonts/ClassicySchoolbook12-*.woff2, theme
# `typography.appleGuideBody`): Mac OS 8's Apple Guide sets its copy in New
# York 12, which no openly licensed face copies, so its stand-in is Adobe's
# New Century Schoolbook bitmap at 12 pixels from X.Org's font-adobe-75dpi
# 1.0.4 (ncenR12.bdf, ncenB12.bdf, ncenI12.bdf, ncenBI12.bdf; commit
# 6189f2a6 of https://gitlab.freedesktop.org/xorg/font/adobe-75dpi), under
# its permissive Adobe/DEC notice (ClassicySchoolbook12-LICENSE.txt, beside
# the faces). It is renamed, as that notice allows Adobe's trademarks only
# with the original images.
#
# The line is New York 12's as Mac OS 8.1's About Help draws it: ascent 9,
# descent 3 and a line gap of 2, a 14-row line whose baseline is 10 rows
# down (resources/screenshots/mac-os-8.1/platinum-81-about-help-floating-
# window.png: the body's first baseline 17 rows under the rule, 7 of them
# its padding). Ink above the ascent (accents) is kept.
#
# Not run by the build: run it by hand when a source changes, with fontTools
# and brotli on the Python path:
#   python3 packages/appearance/platinum/bin/bdf-strike.py \
#     <out.woff2> "<family>" <regular|bold> <normal|italic> <font.bdf>
import io
import sys

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import newTable, woff2

UNIT = 100
ASCENT, DESCENT, LINE_GAP = 9, 3, 2
out, family, weight, slant, bdf = sys.argv[1:6]
bold = weight == "bold"
italic = slant == "italic"


def read_bdf(path):
    """{codepoint: (rows {y above baseline: set(x)}, advance)}, pixel size, copyright."""
    glyphs, size, copyright = {}, None, ""
    lines = open(path, encoding="latin-1").read().splitlines()
    i = 0
    glyph = None
    while i < len(lines):
        line = lines[i]
        if line.startswith("PIXEL_SIZE "):
            size = int(line.split()[1])
        elif line.startswith("COPYRIGHT "):
            copyright = line.split(" ", 1)[1].strip('"')
        elif line.startswith("STARTCHAR"):
            glyph = {}
        elif glyph is not None and line.startswith("ENCODING "):
            glyph["code"] = int(line.split()[1])
        elif glyph is not None and line.startswith("DWIDTH "):
            glyph["advance"] = int(line.split()[1])
        elif glyph is not None and line.startswith("BBX "):
            glyph["bbx"] = [int(v) for v in line.split()[1:5]]
        elif glyph is not None and line == "BITMAP":
            width, height, left, bottom = glyph["bbx"]
            rows = {}
            for r in range(height):
                bits = lines[i + 1 + r]
                value = int(bits, 16)
                total = len(bits) * 4
                for x in range(width):
                    if (value >> (total - 1 - x)) & 1:
                        # The row above the baseline, 1 = the row just above it.
                        rows.setdefault(bottom + height - r, set()).add(left + x)
            if glyph.get("code", -1) >= 0x20:
                glyphs[glyph["code"]] = (rows, glyph["advance"])
            i += height
            glyph = None
        i += 1
    return glyphs, size, copyright


def pen_for(rows):
    pen = TTGlyphPen(None)
    for top, xs in sorted(rows.items()):
        xs = sorted(xs)
        i = 0
        while i < len(xs):
            x0 = xs[i]
            while i + 1 < len(xs) and xs[i + 1] == xs[i] + 1:
                i += 1
            x1 = xs[i] + 1
            pen.moveTo((x0 * UNIT, (top - 1) * UNIT))
            pen.lineTo((x0 * UNIT, top * UNIT))
            pen.lineTo((x1 * UNIT, top * UNIT))
            pen.lineTo((x1 * UNIT, (top - 1) * UNIT))
            pen.closePath()
            i += 1
    return pen.glyph()


glyphs, ppem, source_copyright = read_bdf(bdf)
upm = UNIT * ppem
order = [".notdef"]
outlines = {".notdef": TTGlyphPen(None).glyph()}
advances = {".notdef": upm // 2}
cmap = {}
for code, (rows, advance) in sorted(glyphs.items()):
    name = "uni%04X" % code if code <= 0xFFFF else "u%05X" % code
    order.append(name)
    outlines[name] = pen_for(rows)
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
    hmtx[name] = (advances[name], g.xMin if g.numberOfContours else 0)
fb.setupHorizontalMetrics(hmtx)
fb.setupHorizontalHeader(ascent=ASCENT * UNIT, descent=-DESCENT * UNIT, lineGap=LINE_GAP * UNIT)
style = ("Bold " if bold else "") + ("Italic" if italic else "")
style = style.strip() or "Regular"
ps = family.replace(" ", "") + "-" + style.replace(" ", "")
fb.setupNameTable({
    "familyName": family,
    "styleName": style,
    "uniqueFontIdentifier": ps,
    "fullName": family + ("" if style == "Regular" else " " + style),
    "psName": ps,
    "version": "Version 1.0",
    "copyright": source_copyright + " Glyphs: X.Org font-adobe-75dpi 1.0.4 " + bdf.rsplit("/", 1)[-1].split("__")[-1] + ", one square a pixel.",
})
fb.setupOS2(
    sTypoAscender=ASCENT * UNIT, sTypoDescender=-DESCENT * UNIT, sTypoLineGap=LINE_GAP * UNIT,
    usWinAscent=ASCENT * UNIT, usWinDescent=DESCENT * UNIT, fsType=0,
    usWeightClass=700 if bold else 400,
    fsSelection=(0x20 if bold else 0) | (0x01 if italic else 0) or 0x40,
)
fb.setupPost(italicAngle=0)
fb.font["head"].macStyle = (1 if bold else 0) | (2 if italic else 0)
# Fixed dates, so a rebuild from the same source is byte-identical.
fb.font["head"].created = fb.font["head"].modified = 2970000000  # 1998, in the Mac epoch
gasp = newTable("gasp")
gasp.gaspRange = {0xFFFF: 0}
gasp.version = 1
fb.font["gasp"] = gasp
# Saved untransformed (no WOFF2 glyf/loca transform), so a test reads the
# glyphs with Node's own Brotli (src/assets/platinumPixelStrikes.test.ts).
ttf = io.BytesIO()
fb.save(ttf)
ttf.seek(0)
woff2.compress(ttf, out, transform_tables=set())
print(out, "glyphs", len(order), "ppem", ppem)
