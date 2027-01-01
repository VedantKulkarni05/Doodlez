"""Compose GitHub README banners from approved logo and generated sticker SVGs."""
from __future__ import annotations

import argparse
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)
MEDIA = ROOT / "docs/media"
BRAND = ROOT / "apps/web/public/brand"
STICKERS = ROOT / "packages/react/src/generated/svg"


def tag(name: str) -> str:
    return f"{{{NS}}}{name}"


def rect(parent: ET.Element, x: float, y: float, w: int, h: int,
         fill: str, radius: int, stroke: str) -> None:
    ET.SubElement(parent, tag("rect"), {
        "x": str(x), "y": str(y), "width": str(w), "height": str(h),
        "rx": str(radius), "fill": fill, "stroke": stroke, "stroke-width": "1",
    })


def artwork(parent: ET.Element, path: Path, x: int, y: int, w: int, h: float) -> None:
    svg = ET.parse(path).getroot()
    svg.attrib.update(x=str(x), y=str(y), width=str(w), height=str(h),
                      preserveAspectRatio="xMidYMid meet")
    parent.append(svg)


def banner(dark: bool) -> bytes:
    theme = "dark" if dark else "light"
    bg, surface, border = ("#191919", "#252525", "#414141") if dark else (
        "#FAF9F6", "#FFFFFF", "#D7D2CA")
    svg = ET.Element(tag("svg"), {
        "viewBox": "0 0 1040 320", "width": "1040", "height": "320", "role": "img",
    })
    ET.SubElement(svg, tag("title")).text = "Doodlez Bits — six original sticker collections"
    rect(svg, 0.5, 0.5, 1039, 319, bg, 24, border)
    artwork(svg, BRAND / ("signature-paper.svg" if dark else "signature-ink.svg"),
            365, 25, 310, 100.54)
    names = (f"coding-plain-{theme}.svg", "headphones-sticker.svg", "coffee-sticker.svg",
             f"curved-arrow-plain-{theme}.svg", "pocket-ghost-sticker.svg", "red-flag-sticker.svg")
    for index, name in enumerate(names):
        x = 40 + index * 162
        rect(svg, x, 151, 150, 129, surface, 16, border)
        artwork(svg, STICKERS / name, x + 17, 162, 116, 106)
    return ET.tostring(svg, encoding="utf-8", xml_declaration=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if banners have drifted")
    args = parser.parse_args()
    for dark in (False, True):
        path = MEDIA / f"readme-{'dark' if dark else 'light'}.svg"
        expected = banner(dark)
        if args.check:
            if not path.is_file() or path.read_bytes() != expected:
                raise SystemExit(f"Stale README banner: {path.relative_to(ROOT)}")
        else:
            MEDIA.mkdir(parents=True, exist_ok=True)
            path.write_bytes(expected)
    print("README banners: light and dark verified" if args.check else "Generated two README banners")


if __name__ == "__main__":
    main()
