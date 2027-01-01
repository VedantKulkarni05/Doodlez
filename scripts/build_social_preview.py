"""Render the approved light README art as a branded 1200×630 social PNG."""
from pathlib import Path
from subprocess import run
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)

def main():
    root = ET.Element(f"{{{NS}}}svg", width="1200", height="630", viewBox="0 0 1200 630")
    ET.SubElement(root, f"{{{NS}}}rect", width="1200", height="630", fill="#FAF9F6")
    banner = ET.parse(ROOT / "docs/media/readme-light.svg").getroot()
    banner.attrib.update(x="40", y="142.6923076923", width="1120", height="344.6153846154")
    root.append(banner)
    output = ROOT / "apps/web/public/brand/social-preview.png"
    run(["rsvg-convert", "--format=png", "--output", str(output)],
        input=ET.tostring(root, encoding="utf-8"), check=True)
    print("Generated social preview:", output.relative_to(ROOT))

if __name__ == "__main__":
    main()
