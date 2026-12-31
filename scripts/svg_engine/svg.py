"""Restricted SVG XML allowlist; no external or active content."""
from __future__ import annotations

from pathlib import Path
import re
import xml.etree.ElementTree as ET
from .geometry import NUMBER, validate_path, validate_bounds

NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)
HEX = re.compile(r"#[0-9a-fA-F]{6}")
NUM = re.compile(NUMBER)
TRANSFORM = re.compile(r"(translate|scale|rotate)\(([^()]*)\)")
PAINT = {"fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "data-fill-role", "data-stroke-role"}
GEOMETRY = {"path": {"d"}, "circle": {"cx", "cy", "r"}, "ellipse": {"cx", "cy", "rx", "ry"}}
INK, PAPER = "#191919", "#FAF9F6"


def fail(message: str):
    raise ValueError(message)


def read_bounded(path: Path) -> str:
    if path.is_symlink() or not path.is_file():
        fail(f"Expected a regular file: {path.name}")
    with path.open("rb") as file:
        data = file.read(65537)
    if len(data) > 65536:
        fail(f"Input too large: {path.name}")
    return data.decode("utf-8")


def numeric(value: str) -> float:
    if not NUM.fullmatch(value):
        fail(f"Invalid numeric value: {value}")
    n = float(value)
    if not -10000 <= n <= 10000:
        fail("Number outside pilot bounds")
    return n


def validate_transform(value: str):
    end = 0
    for match in TRANSFORM.finditer(value):
        if value[end:match.start()].strip():
            fail("Unsupported transform")
        name, args = match.groups()
        values = [numeric(s) for s in args.split()]
        if len(values) not in ({"translate": {1, 2}, "scale": {1, 2}, "rotate": {1, 3}}[name]):
            fail("Transform arity")
        if name == "scale" and any(n <= 0 for n in values):
            fail("Nonpositive scale")
        end = match.end()
    if not end or value[end:].strip():
        fail("Unsupported transform")


def inspect_svg(text: str, *, contour=False) -> ET.Element:
    # No DTD, entity, XML PI, CSS, URL, external references or arbitrary namespaces.
    if len(text.encode()) > 65536 or any(s in text for s in ("<!", "<?", "&")):
        fail("Unsupported declaration/entity or oversized SVG")
    root = ET.fromstring(text)
    if root.tag != f"{{{NS}}}svg" or set(root.attrib) != {"width", "height", "viewBox"}:
        fail("Unexpected SVG root")
    w, h = [root.get(k, "") for k in ("width", "height")]
    if not all(re.fullmatch(r"[1-9][0-9]{0,3}", n) and int(n) <= 4096 for n in (w, h)):
        fail("Invalid canvas")
    if root.get("viewBox") != f"0 0 {w} {h}":
        fail("Invalid normalized viewBox")
    count = 0

    def inspect(node: ET.Element, depth: int):
        nonlocal count
        count += 1
        if count > 512 or depth > 16:
            fail("SVG complexity exceeds pilot bounds")
        if (node.text or "").strip() or (node.tail or "").strip():
            fail("Unexpected SVG text")
        if node is not root:
            if not node.tag.startswith(f"{{{NS}}}"):
                fail("Unsupported namespace")
            tag = node.tag[len(NS)+2:]
            if tag == "g":
                allowed = {"id", "transform"}
                if not len(node):
                    fail("Empty group")
            elif tag in GEOMETRY:
                allowed = GEOMETRY[tag] | PAINT | {"id", "transform"}
                if not (GEOMETRY[tag] | {"fill", "stroke", "stroke-width"}) <= set(node.attrib) or len(node):
                    fail("Missing geometry/paint or unexpected children")
                for key in GEOMETRY[tag] - {"d"}:
                    if numeric(node.attrib[key]) <= 0 and key in {"r", "rx", "ry"}:
                        fail("Nonpositive radius")
                if tag == "path":
                    validate_path(node.attrib["d"])
                if numeric(node.attrib["stroke-width"]) < 0:
                    fail("Negative stroke width")
                if node.attrib["fill"] == "none" and (node.attrib["stroke"] == "none" or numeric(node.attrib["stroke-width"]) == 0):
                    fail("Invisible geometry")
                for paint in ("fill", "stroke"):
                    color = node.attrib[paint]
                    if color != "none" and not HEX.fullmatch(color):
                        fail("Unsupported paint")
                    role = node.get(f"data-{paint}-role")
                    if contour and (role is not None or color not in {"none", "#FFFFFF"}):
                        fail("Contour paint must be fixed white")
                    if role is not None and (role not in {"surface-ink", "accent"} or not HEX.fullmatch(color)):
                        fail("Invalid semantic color role")
                    if role == "surface-ink" and color != INK:
                        fail("Surface ink differs from baseline")
                for key, values in (("stroke-linecap", {"round", "butt", "square"}),
                                    ("stroke-linejoin", {"round", "miter", "bevel"})):
                    if key in node.attrib and node.attrib[key] not in values:
                        fail("Unsupported line style")
            else:
                fail(f"Unsupported element: {tag}")
            if set(node.attrib) - allowed:
                fail("Unsupported attribute")
            if "id" in node.attrib and not re.fullmatch(r"[A-Za-z][A-Za-z0-9_-]*", node.attrib["id"]):
                fail("Invalid source group ID")
            if "transform" in node.attrib:
                validate_transform(node.attrib["transform"])
        for child in node:
            inspect(child, depth+1)

    inspect(root, 0)
    if count < 2:
        fail("Empty SVG")
    validate_bounds(root)
    return root
