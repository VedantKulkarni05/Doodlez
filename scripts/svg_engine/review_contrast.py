"""Development-only raster visibility gate for dark plain artwork.

Requires Pillow and rsvg-convert; no package/runtime dependency.
Counts near-boundary opaque pixels below a 3:1 local surface contrast
target. It is a design heuristic, not an accessibility certification.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import subprocess
import tempfile

from PIL import Image, ImageFilter, ImageDraw

from .generate import OUTPUT

SURFACES = ((25, 25, 25), (37, 37, 37))
MAX_LOW_CONTRAST = 0.05


def luminance(rgb):
    channels = (value / 255 for value in rgb)
    linear = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in channels]
    return sum(v * weight for v, weight in zip(linear, (0.2126, 0.7152, 0.0722)))


def contrast(first, second):
    a, b = sorted((luminance(first), luminance(second)))
    return (b + 0.05) / (a + 0.05)


def measure(image, background):
    rgba = image.convert("RGBA")
    alpha = rgba.getchannel("A")
    near = alpha.filter(ImageFilter.MinFilter(7))
    total = low = 0
    # At native reference size, probe opaque pixels within 3px of transparency.
    pixels = rgba.get_flattened_data() if hasattr(rgba, "get_flattened_data") else rgba.getdata()
    minima = near.get_flattened_data() if hasattr(near, "get_flattened_data") else near.getdata()
    for pixel, minimum in zip(pixels, minima):
        if pixel[3] < 240 or minimum > 32:
            continue
        opacity = pixel[3] / 255
        composited = tuple(round(c * opacity + b * (1 - opacity)) for c, b in zip(pixel[:3], background))
        total += 1
        low += contrast(composited, background) < 3
    if not total:
        raise ValueError("No opaque perimeter samples; inspect thin or empty artwork")
    return {"samples": total, "low_contrast": low, "fraction": low / total}


def review(folder: Path):
    paths = sorted(folder.glob("*-dark.svg"))
    if not paths:
        raise ValueError("No generated dark presets found")
    results = []
    with tempfile.TemporaryDirectory(prefix="doodlez-contrast-") as temp:
        png = Path(temp) / "raster.png"
        for path in paths:
            subprocess.run(["rsvg-convert", "-o", str(png), str(path)], check=True)
            with Image.open(png) as image:
                for surface in SURFACES:
                    result = measure(image, surface)
                    results.append({"preset": path.name, "surface": "#%02X%02X%02X" % surface, **result})
    return results



def contact_sheets(folder: Path, destination: Path):
    """Review every declared preset at native 48/96px on intended surfaces."""
    catalog = json.loads((OUTPUT / "catalog.json").read_text())
    columns = ("plain-light", "plain-dark", "sticker", "accent-light", "accent-dark", "accent-sticker")
    destination.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="doodlez-review-") as temp:
        png = Path(temp) / "preview.png"
        for size in (48, 96):
            cell_w, cell_h, label_w = 146, size + 24, 132
            sheet = Image.new("RGB", (label_w + len(columns)*cell_w, 32 + len(catalog)*cell_h), "#FAF9F6")
            draw = ImageDraw.Draw(sheet)
            for col, name in enumerate(columns):
                draw.text((label_w + col*cell_w+8, 8), name, fill="#191919")
            for row, asset in enumerate(catalog):
                y = 32 + row*cell_h
                draw.text((8, y+cell_h//2-6), asset["slug"], fill="#191919")
                w, h = asset["viewBox"][2:]
                for col, variant in enumerate(columns):
                    x = label_w + col*cell_w
                    dark = variant.endswith(("dark", "sticker"))
                    draw.rectangle((x,y,x+cell_w-1,y+cell_h-1), fill="#191919" if dark else "#FFFFFF")
                    if variant not in asset["exports"]:
                        draw.text((x+cell_w//2-5,y+cell_h//2-6), "-", fill="#999999")
                        continue
                    svg = folder / Path(asset["exports"][variant]).name
                    scale = size / max(w,h)
                    subprocess.run(["rsvg-convert", "-w", str(max(1,round(w*scale))),
                                    "-h", str(max(1,round(h*scale))), "-o", str(png), str(svg)], check=True)
                    with Image.open(png) as image:
                        rgba = image.convert("RGBA")
                        sheet.paste(rgba, (x+(cell_w-rgba.width)//2, y+(cell_h-rgba.height)//2), rgba)
            sheet.save(destination / f"presets-{size}px.png")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path)
    parser.add_argument("--sheets", type=Path, help="write 48px and 96px visual review sheets")
    args = parser.parse_args()
    results = review(OUTPUT / "svg")
    if args.report:
        args.report.write_text(json.dumps(results, indent=2) + "\n")
    if args.sheets:
        contact_sheets(OUTPUT / "svg", args.sheets)
    failures = [r for r in results if r["fraction"] > MAX_LOW_CONTRAST]
    for row in failures:
        print(f'{row["preset"]} on {row["surface"]}: {row["fraction"]:.1%} low contrast')
    print(f'{len(results)} dark preset/surface checks; {len(failures)} exceed {MAX_LOW_CONTRAST:.0%} review threshold; '
          f'worst {max(r["fraction"] for r in results):.1%}.')
    return bool(failures)


if __name__ == "__main__":
    raise SystemExit(main())
