"""Compare optimizer candidates with the generated standalone SVGs at five sizes."""
import sys
import tempfile
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET
from PIL import Image

source, candidate = map(Path, sys.argv[1:])
files = sorted(source.glob("*.svg"))
assert files
mismatches=[]
with tempfile.TemporaryDirectory() as temp:
    for svg in files:
        original=ET.parse(svg).getroot()
        optimized=ET.parse(candidate/svg.name).getroot()
        if original.get("viewBox") != optimized.get("viewBox"):
            mismatches.append(f"{svg.name}: viewBox")
            continue
        _,_,w,h=map(float,original.attrib["viewBox"].split())
        for size in (48,96,160,256,512):
            width,height=round(size*w/max(w,h)),round(size*h/max(w,h))
            pixels=[]
            for path in (svg,candidate/svg.name):
                png=Path(temp)/"render.png"
                subprocess.run(["rsvg-convert","-w",str(width),"-h",str(height),"-o",str(png),str(path)],check=True)
                with Image.open(png) as image: pixels.append(image.convert("RGBA").tobytes())
            if pixels[0]!=pixels[1]: mismatches.append(f"{svg.name} at {size}px")
print(f"SVGO candidate: {len(files)} variants, {len(mismatches)} mismatches. Not used in production.")
for mismatch in mismatches: print(mismatch)
# Differences are evaluation evidence, not a failure of the retained production engine.
