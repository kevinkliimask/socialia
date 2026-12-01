# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools>=4.50", "brotli>=1.1"]
# ///
"""Builds the MS Sans Serif web fonts from the pixel drawings in this folder.

Run it with `bun run build:fonts` (which calls `uv run fonts/build.py`).

Each `ms-sans-serif-<size>.txt` file holds the regular weight of one size. A
glyph starts with `== <char> <advance>`, followed by one row per font pixel
from the top row down to the lowest descender row. `#` is ink, `.` is empty,
and `:` is empty in the descender rows. Options on the header line:

  x=-1     the first column is one pixel left of the glyph origin
  bold     an explicit bold drawing (otherwise bold is derived, see below)
  alias=X  reuse the glyph of character X

Bold copies every pixel one pixel to the right and widens the glyph by one,
which is how lou drew MS Sans Serif Bold and how Windows made bold bitmaps.

Accented letters are composed from their base letter and a mark named after
the accent: `acute.lc` above lowercase letters, `acute.cap` above capitals and
tall letters, and `cedilla`, `ogonek` and `commabelow` below the baseline.
Marks above are centred on the letter. A mark below sets `anchor=<column>`,
the column that sits under the middle of the letter's bottom row (or under its
right end for the ogonek).
"""

from __future__ import annotations

import sys
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "app" / "fonts"
UNIT = 100  # font units per font pixel

SIZES = (8, 10, 12)
COPYRIGHT = (
    "MS Sans Serif 8pt regular and bold glyphs copyright lou 2017. "
    "Additional characters and the 10pt and 12pt drawings copyright the "
    "Socialia contributors 2026."
)
LICENSE = (
    "Licensed under the Creative Commons Attribution-ShareAlike 3.0 license."
)
LICENSE_URL = "https://creativecommons.org/licenses/by-sa/3.0/"
SOURCE_URL = "https://fontstruct.com/fontstructions/show/1384746/ms-sans-serif"

# lou's underline metrics, as a fraction of the em.
UNDERLINE_POSITION = 409 / 4096
UNDERLINE_THICKNESS = 204 / 4096


def char_range(first: int, last: int) -> set[int]:
    return set(range(first, last + 1))


TARGET = (
    char_range(0x20, 0x7E)
    | char_range(0xA0, 0xFF)
    | (char_range(0x100, 0x17F) - {0x138, 0x149, 0x17F})
    | {0x192, 0x237, 0x2C6, 0x2C7, 0x2009, 0x2010, 0x2011, 0x2013, 0x2014}
    | char_range(0x218, 0x21B)
    | char_range(0x2D8, 0x2DD)
    | char_range(0x2018, 0x201A)
    | char_range(0x201C, 0x201E)
    | char_range(0x2020, 0x2022)
    | {0x2026, 0x2030, 0x2039, 0x203A, 0x202F, 0x20AC, 0x2122}
)

MARKS = {
    0x300: "grave",
    0x301: "acute",
    0x302: "circumflex",
    0x303: "tilde",
    0x304: "macron",
    0x306: "breve",
    0x307: "dot",
    0x308: "dieresis",
    0x30A: "ring",
    0x30B: "dblacute",
    0x30C: "caron",
    0x326: "commabelow",
    0x327: "cedilla",
    0x328: "ogonek",
}
MARKS_BELOW = {"cedilla", "ogonek", "commabelow"}
# Latvian and Romanian letters that Unicode spells with a cedilla but that are
# written with a comma.
COMMA_LETTERS = set("GKLNRklnr")
# Slovak and Czech letters whose caron is drawn as an apostrophe.
APOSTROPHE_CARON = set("dLlt")
TALL_LOWERCASE = set("bdfhklt")
SPACING_MARKS = {
    0x60: "grave",
    0xA8: "dieresis",
    0xAF: "macron",
    0xB4: "acute",
    0xB8: "cedilla",
    0x2C6: "circumflex",
    0x2C7: "caron",
    0x2D8: "breve",
    0x2D9: "dot",
    0x2DA: "ring",
    0x2DB: "ogonek",
    0x2DC: "tilde",
    0x2DD: "dblacute",
}
DOTLESS = {0x131: "i", 0x237: "j"}


@dataclass
class Glyph:
    advance: int
    pixels: set[tuple[int, int]] = field(default_factory=set)
    anchor: int | None = None

    def bounds(self, rows=None):
        xs = [x for x, y in self.pixels if rows is None or y in rows]
        return (min(xs), max(xs)) if xs else None

    def shifted(self, dx: int) -> set[tuple[int, int]]:
        return {(x + dx, y) for x, y in self.pixels}


@dataclass
class Face:
    size: int
    family: str
    em: int
    ascent: int
    descent: int
    cap: int
    xheight: int
    top: int
    regular: dict[str, Glyph] = field(default_factory=dict)
    bold: dict[str, Glyph] = field(default_factory=dict)
    aliases: dict[str, str] = field(default_factory=dict)


def fail(path: Path, line: int, message: str):
    sys.exit(f"{path.name}:{line}: {message}")


def parse_key(token: str) -> str:
    if token.startswith("U+") and len(token) > 2:
        return chr(int(token[2:], 16))
    return token


def parse_face(size: int) -> Face:
    path = ROOT / f"ms-sans-serif-{size}.txt"
    lines = path.read_text().splitlines()
    header: dict[str, str] = {}
    index = 0
    while index < len(lines) and not lines[index].startswith("=="):
        line = lines[index].split("#", 1)[0].strip()
        if line:
            key, value = line.split(None, 1)
            header[key] = value
        index += 1
    face = Face(
        size=size,
        family=header["family"],
        em=int(header["em"]),
        ascent=int(header["ascent"]),
        descent=int(header["descent"]),
        cap=int(header["cap"]),
        xheight=int(header["xheight"]),
        top=int(header["top"]),
    )
    height = face.top + face.descent + 1
    while index < len(lines):
        line = lines[index]
        if not line.strip() or line.startswith("//"):
            index += 1
            continue
        if not line.startswith("== "):
            fail(path, index + 1, f"expected a glyph header, got {line!r}")
        tokens = line[3:].split()
        key = parse_key(tokens[0])
        options = dict(t.split("=", 1) for t in tokens[1:] if "=" in t)
        flags = {t for t in tokens[1:] if "=" not in t}
        if "alias" in options:
            face.aliases[key] = parse_key(options["alias"])
            index += 1
            continue
        numbers = [t for t in flags if t.lstrip("-").isdigit()]
        if len(numbers) != 1:
            fail(path, index + 1, "a glyph needs exactly one advance width")
        glyph = Glyph(int(numbers[0]))
        if "anchor" in options:
            glyph.anchor = int(options["anchor"])
        x0 = int(options.get("x", 0))
        rows = lines[index + 1 : index + 1 + height]
        if len(rows) != height or any(r.startswith("==") or not r for r in rows):
            fail(path, index + 1, f"{key!r} needs {height} rows")
        for row_index, row in enumerate(rows):
            y = face.top - row_index
            if set(row) - set("#.:"):
                fail(path, index + 2 + row_index, f"unexpected character in {row!r}")
            for column, cell in enumerate(row):
                if cell == "#":
                    glyph.pixels.add((x0 + column, y))
        target = face.bold if "bold" in flags else face.regular
        if key in target:
            fail(path, index + 1, f"{key!r} is drawn twice")
        target[key] = glyph
        index += 1 + height
    return face


def embolden(glyph: Glyph) -> Glyph:
    pixels = glyph.pixels | {(x + 1, y) for x, y in glyph.pixels}
    return Glyph(glyph.advance + 1, pixels, glyph.anchor)


def centre_shift(base: Glyph, mark: Glyph, rows) -> int:
    base_bounds = base.bounds(rows) or base.bounds()
    mark_bounds = mark.bounds()
    if base_bounds is None or mark_bounds is None:
        return 0
    base_centre = base_bounds[0] + base_bounds[1] + 1
    mark_centre = mark_bounds[0] + mark_bounds[1] + 1
    # Both centres are doubled; a half-pixel tie goes to the right.
    return (base_centre - mark_centre + 1) // 2


class Resolver:
    def __init__(self, face: Face, weight: str):
        self.face = face
        self.weight = weight
        self.cache: dict[str, Glyph | None] = {}

    def drawn(self, key: str) -> Glyph | None:
        if self.weight == "bold" and key in self.face.bold:
            return self.face.bold[key]
        if key in self.face.regular:
            glyph = self.face.regular[key]
            return embolden(glyph) if self.weight == "bold" else glyph
        return None

    def get(self, key: str) -> Glyph | None:
        if key not in self.cache:
            self.cache[key] = self.build(key)
        return self.cache[key]

    def build(self, key: str) -> Glyph | None:
        drawn = self.drawn(key)
        if drawn is not None:
            return drawn
        if key in self.face.aliases:
            return self.get(self.face.aliases[key])
        if len(key) != 1:
            return None
        code = ord(key)
        if code in DOTLESS:
            base = self.get(DOTLESS[code])
            if base is None:
                return None
            pixels = {(x, y) for x, y in base.pixels if y < self.face.xheight}
            return Glyph(base.advance, pixels)
        if code in SPACING_MARKS:
            mark = self.get(f"{SPACING_MARKS[code]}.lc") or self.get(
                SPACING_MARKS[code]
            )
            if mark is None or not mark.pixels:
                return None
            left, right = mark.bounds()
            return Glyph(right - left + 2, mark.shifted(-left))
        decomposed = unicodedata.normalize("NFD", key)
        if len(decomposed) != 2 or ord(decomposed[1]) not in MARKS:
            return None
        return self.compose(decomposed[0], MARKS[ord(decomposed[1])])

    def compose(self, letter: str, mark_name: str) -> Glyph | None:
        face = self.face
        if mark_name == "cedilla" and letter in COMMA_LETTERS:
            mark_name = "commabelow"
        if mark_name == "cedilla" and letter == "g":
            mark_name = "commaturned"
        if mark_name == "caron" and letter in APOSTROPHE_CARON:
            return self.apostrophe_caron(letter)
        base_key = {"i": "ı", "j": "ȷ"}.get(letter, letter)
        if mark_name in MARKS_BELOW:
            base_key = letter
        base = self.get(base_key)
        if base is None:
            return None
        if mark_name in MARKS_BELOW:
            mark = self.get(mark_name)
            if mark is None or mark.anchor is None:
                return None
            bottom = base.bounds({0}) or base.bounds()
            if mark_name == "ogonek":
                target = bottom[1]
            else:
                target = (bottom[0] + bottom[1]) // 2
            pixels = base.pixels | mark.shifted(target - mark.anchor)
            return Glyph(base.advance, pixels)
        tall = letter.isupper() or letter in TALL_LOWERCASE
        mark = self.get(f"{mark_name}.{'cap' if tall else 'lc'}")
        if mark is None:
            return None
        rows = range(0, face.cap if tall else face.xheight)
        pixels = base.pixels | mark.shifted(centre_shift(base, mark, rows))
        return Glyph(base.advance, pixels)

    def apostrophe_caron(self, letter: str) -> Glyph | None:
        base = self.get(letter)
        mark = self.get("caron.alt")
        if base is None or mark is None:
            return None
        top = max(y for _, y in base.pixels)
        right = max(x for x, y in base.pixels if y >= top - 1)
        left = min(x for x, _ in mark.pixels)
        shift = right + 2 - left
        pixels = base.pixels | mark.shifted(shift)
        advance = max(base.advance, max(x for x, _ in pixels) + 2)
        return Glyph(advance, pixels)


def contours(pixels: set[tuple[int, int]]) -> list[list[tuple[int, int]]]:
    """Traces pixel outlines clockwise, with holes counter-clockwise."""
    edges: dict[tuple[int, int], list[tuple[int, int]]] = {}

    def add(start, end):
        edges.setdefault(start, []).append(end)

    for x, y in pixels:
        if (x - 1, y) not in pixels:
            add((x, y), (x, y + 1))
        if (x, y + 1) not in pixels:
            add((x, y + 1), (x + 1, y + 1))
        if (x + 1, y) not in pixels:
            add((x + 1, y + 1), (x + 1, y))
        if (x, y - 1) not in pixels:
            add((x + 1, y), (x, y))
    loops = []
    while edges:
        start = min(edges)
        loop = [start]
        point = start
        direction = None
        while True:
            options = edges[point]
            if len(options) == 1 or direction is None:
                end = options[0]
            else:
                # At a corner shared by two diagonal pixels, turn right so the
                # pixels become separate outlines that touch at one point.
                dx, dy = direction
                right = (point[0] + dy, point[1] - dx)
                end = right if right in options else options[0]
            options.remove(end)
            if not options:
                del edges[point]
            direction = (end[0] - point[0], end[1] - point[1])
            point = end
            if point == start:
                break
            loop.append(point)
        simplified = []
        for i, current in enumerate(loop):
            before = loop[i - 1]
            after = loop[(i + 1) % len(loop)]
            collinear = (current[0] - before[0]) * (after[1] - current[1]) == (
                current[1] - before[1]
            ) * (after[0] - current[0])
            if not collinear:
                simplified.append(current)
        loops.append(simplified)
    return loops


def glyph_name(char: str) -> str:
    return "space" if char == " " else f"uni{ord(char):04X}"


def build(face: Face, weight: str) -> list[str]:
    resolver = Resolver(face, weight)
    glyphs: dict[str, Glyph] = {}
    missing = []
    for code in sorted(TARGET):
        glyph = resolver.get(chr(code))
        if glyph is None:
            missing.append(chr(code))
        else:
            glyphs[chr(code)] = glyph
    upm = face.em * UNIT
    order = [".notdef"] + [glyph_name(char) for char in glyphs]
    builder = FontBuilder(upm, isTTF=True)
    builder.setupGlyphOrder(order)
    builder.setupCharacterMap({ord(char): glyph_name(char) for char in glyphs})
    outlines = {".notdef": TTGlyphPen(None).glyph()}
    metrics = {".notdef": (upm // 2, 0)}
    for char, glyph in glyphs.items():
        pen = TTGlyphPen(None)
        for loop in contours(glyph.pixels):
            pen.moveTo((loop[0][0] * UNIT, loop[0][1] * UNIT))
            for x, y in loop[1:]:
                pen.lineTo((x * UNIT, y * UNIT))
            pen.closePath()
        name = glyph_name(char)
        outlines[name] = pen.glyph()
        left = min((x for x, _ in glyph.pixels), default=0)
        metrics[name] = (glyph.advance * UNIT, left * UNIT)
    builder.setupGlyf(outlines)
    builder.setupHorizontalMetrics(metrics)
    ascent = face.ascent * UNIT
    descent = face.descent * UNIT
    builder.setupHorizontalHeader(ascent=ascent, descent=-descent, lineGap=0)
    bold = weight == "bold"
    style = "Bold" if bold else "Regular"
    family = face.family
    builder.setupNameTable(
        {
            "copyright": COPYRIGHT,
            "familyName": family,
            "styleName": style,
            "uniqueFontIdentifier": f"Socialia: {family} {style}",
            "fullName": f"{family} {style}",
            "psName": f"{family.replace(' ', '')}-{style}",
            "version": "Version 2.000",
            "designer": "lou; Socialia contributors",
            "vendorURL": SOURCE_URL,
            "licenseDescription": LICENSE,
            "licenseInfoURL": LICENSE_URL,
        }
    )
    builder.setupOS2(
        version=4,
        sTypoAscender=ascent,
        sTypoDescender=-descent,
        sTypoLineGap=0,
        usWinAscent=ascent,
        usWinDescent=descent,
        sxHeight=face.xheight * UNIT,
        sCapHeight=face.cap * UNIT,
        usWeightClass=700 if bold else 400,
        # Bit 7 makes browsers on every platform use the metrics above.
        fsSelection=(1 << 5 if bold else 1 << 6) | 1 << 7,
        fsType=0,
        achVendID="SCLA",
    )
    builder.setupPost(
        keepGlyphNames=False,
        underlinePosition=round(UNDERLINE_POSITION * upm),
        underlineThickness=round(UNDERLINE_THICKNESS * upm),
    )
    font = builder.font
    font["head"].macStyle = 1 if bold else 0
    font["OS/2"].recalcUnicodeRanges(font)
    font["OS/2"].recalcCodePageRanges(font)
    font.flavor = "woff2"
    path = OUT / f"ms-sans-serif-{face.size}-{weight}.woff2"
    font.save(path)
    print(f"{path.relative_to(ROOT.parent)}: {len(glyphs)} characters")
    return missing


def main():
    # `uv run fonts/build.py 10` rebuilds one size while you draw it.
    sizes = [int(arg) for arg in sys.argv[1:]] or SIZES
    complete = True
    for size in sizes:
        face = parse_face(size)
        for weight in ("regular", "bold"):
            missing = build(face, weight)
            if missing:
                complete = False
                print(f"  missing {len(missing)}: {''.join(missing)}")
    if not complete:
        sys.exit(1)


if __name__ == "__main__":
    main()
