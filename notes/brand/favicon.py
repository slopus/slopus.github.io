"""Generate website icons from the canonical vector in notes/brand/mark.svg.

The master follows public/brand/mobile-app-icon.png: a 607-unit mark with
190-unit blocks, 18.5-unit seams, and 64-unit external corner radii. It omits
the mobile artwork's textured background. Keep the master geometry unchanged.

Every icon follows the brand book (identity/brand-book in slopus/happy): the
black mark on a white tile with padding of one stem, 190 units, on every side.
The tile keeps the black mark readable on dark tabs as well as light ones, so
nothing changes with the colour scheme. At widths up to 32px the browser SVG
uses a derived optical variant on a 32-unit grid: 6-unit blocks, 1-unit seams
and 6 units of padding. At 16px on standard screens the seams would be thinner
than a pixel, so the mark is a solid H on a 16-unit grid, with 3-unit stems, a
2-unit crossbar and 3 units of padding. ICO16 and ICO32 use those same variants;
ICO48 and PNG96 the canonical mark. Installed icons are full-bleed white
squares, which iOS and Android round themselves.

Run from the repository root:
    python3 -m pip install Pillow==13.0.0 CairoSVG==2.9.1
    python3 notes/brand/favicon.py
"""

import io
from pathlib import Path
import xml.etree.ElementTree as ET

import cairosvg
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "public"
SOURCE = Path(__file__).with_name("mark.svg")
SVG_NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG_NS)


def paths():
    root = ET.parse(SOURCE).getroot()
    if any(element.tag != f"{{{SVG_NS}}}path" for element in root):
        raise ValueError("The canonical mark must contain vector paths only.")
    return [path.attrib["d"] for path in root]


MARK = 607
STEM = 190
# The mark with one stem of padding on every side.
APP_MARK = MARK / (MARK + 2 * STEM)
TILE_RADIUS = 16 * 185 / 824

# Drawn on a 32-unit grid, for 32px.
OPTICAL = [
    "M8 6H12V12H6V8A2 2 0 0 1 8 6Z",
    "M20 6H24A2 2 0 0 1 26 8V12H20Z",
    "M6 13H12V19H6ZM13 13H19V19H13ZM20 13H26V19H20Z",
    "M6 20H12V26H8A2 2 0 0 1 6 24Z",
    "M20 20H26V24A2 2 0 0 1 24 26H20Z",
]
# Drawn on a 16-unit grid, for 16px.
SOLID = ["M4 3H6V7H10V3H12A1 1 0 0 1 13 4V12A1 1 0 0 1 12 13H10V9H6V13H4A1 1 0 0 1 3 12V4A1 1 0 0 1 4 3Z"]


def browser_svg():
    canonical = "\n".join(f'    <path d="{path}"/>' for path in paths())
    optical = "\n".join(f'    <path d="{path}"/>' for path in OPTICAL)
    solid = "\n".join(f'    <path d="{path}"/>' for path in SOLID)
    width = APP_MARK * 16
    return f'''<svg xmlns="{SVG_NS}" viewBox="0 0 16 16">
  <style>
    g {{ fill: #000; }}
    .optical, .solid {{ display: none; }}
    @media (max-width: 32px) {{ .canonical {{ display: none; }} .optical {{ display: inline; }} }}
    @media (max-width: 16px) and (max-resolution: 1.5dppx) {{ .optical {{ display: none; }} .solid {{ display: inline; }} }}
  </style>
  <rect width="16" height="16" rx="{TILE_RADIUS:.4g}" fill="#fff"/>
  <g class="canonical" transform="translate({(16 - width) / 2:g} {(16 - width) / 2:g}) scale({width / 607:.14g})">
{canonical}
  </g>
  <g class="optical" transform="scale(.5)">
{optical}
  </g>
  <g class="solid">
{solid}
  </g>
</svg>
'''


def render(size, installed=False):
    root = ET.Element(f"{{{SVG_NS}}}svg", {"viewBox": "0 0 16 16"})
    # Installed icons are full-bleed; the platform rounds them.
    ET.SubElement(root, f"{{{SVG_NS}}}rect", {
        "width": "16", "height": "16", "fill": "#fff",
        **({} if installed else {"rx": f"{TILE_RADIUS:.4g}"}),
    })
    group = ET.SubElement(root, f"{{{SVG_NS}}}g", {"fill": "#000"})
    if size == 16:
        shapes = SOLID
    elif size == 32:
        shapes = OPTICAL
        group.set("transform", "scale(.5)")
    else:
        shapes = paths()
        width = APP_MARK * 16
        group.set("transform", f"translate({(16 - width) / 2:g} {(16 - width) / 2:g}) scale({width / 607:.14g})")
    for path in shapes:
        ET.SubElement(group, f"{{{SVG_NS}}}path", {"d": path})
    png = cairosvg.svg2png(bytestring=ET.tostring(root), output_width=size, output_height=size)
    return Image.open(io.BytesIO(png)).convert("RGBA")


def main():
    (PUBLIC / "favicon.svg").write_text(browser_svg())
    frames = [render(size) for size in (16, 32, 48)]
    frames[-1].save(
        PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)],
        append_images=frames[:-1],
    )
    render(96).save(PUBLIC / "favicon-96x96.png")
    render(180, installed=True).save(PUBLIC / "apple-touch-icon.png")
    print("Rendered the tile SVG, solid ICO16, optical ICO32, canonical ICO48/PNG96/Apple180.")


if __name__ == "__main__":
    main()