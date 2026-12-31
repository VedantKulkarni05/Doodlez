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
PAINT = {"fill-opacity", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "data-fill-role", "data-stroke-role"}
GEOMETRY = {"path": {"d"}, "circle": {"cx", "cy", "r"}, "ellipse": {"cx", "cy", "rx", "ry"}}
INK, PAPER = "#191919", "#FAF9F6"
BLUE, DARK_BLUE, DARK_EDGE = "#346BFF", "#8BAEFF", "#9B9B9B"
EDGE_EXPANSION = 8
ROLES = {"surface-ink", "accent", "fixed-ink", "surface-edge", "surface-blue"}


def dark_edge_tree(node: ET.Element) -> ET.Element | None:
    """Copy only explicitly marked outlines, retaining their transform hierarchy."""
    if node.tag in {f"{{{NS}}}svg", f"{{{NS}}}g"}:
        attrs = {k: v for k, v in node.attrib.items() if k in {"width", "height", "viewBox", "transform"}}
        result = ET.Element(node.tag, attrs)
        for child in node:
            edge = dark_edge_tree(child)
            if edge is not None:
                result.append(edge)
        return result if len(result) else None
    if node.get("data-stroke-role") != "surface-edge":
        return None
    attrs = {k: v for k, v in node.attrib.items() if k != "id" and not k.startswith("data-")}
    attrs.update(fill="none", stroke=DARK_EDGE,
                 **{"stroke-width": f'{float(node.attrib["stroke-width"]) + EDGE_EXPANSION:g}'})
    return ET.Element(node.tag, attrs)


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
    if not value.isascii():
        fail("Non-ASCII transform syntax")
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
                if "fill-opacity" in node.attrib and (not 0 <= numeric(node.attrib["fill-opacity"]) <= 1 or contour and numeric(node.attrib["fill-opacity"]) != 1):
                    fail("Invalid fill opacity")
                if numeric(node.attrib["stroke-width"]) < 0:
                    fail("Negative stroke width")
                if (node.attrib["fill"] == "none" or numeric(node.get("fill-opacity", "1")) == 0) and (node.attrib["stroke"] == "none" or numeric(node.attrib["stroke-width"]) == 0):
                    fail("Invisible geometry")
                for paint in ("fill", "stroke"):
                    color = node.attrib[paint]
                    if color != "none" and not HEX.fullmatch(color):
                        fail("Unsupported paint")
                    role = node.get(f"data-{paint}-role")
                    if contour and (role is not None or color not in {"none", "#FFFFFF"}):
                        fail("Contour paint must be fixed white")
                    if role is not None and (role not in ROLES or not HEX.fullmatch(color)):
                        fail("Invalid semantic color role")
                    if role in {"surface-ink", "fixed-ink", "surface-edge"} and color != INK:
                        fail("Ink role differs from baseline")
                    if role == "surface-edge" and (paint != "stroke" or node.attrib["fill"] == "none" or numeric(node.attrib["stroke-width"]) <= 0):
                        fail("Surface edge requires a visible filled outline")
                    if role == "surface-blue" and (paint != "stroke" or color != BLUE or numeric(node.attrib["stroke-width"]) <= 0):
                        fail("Surface blue requires a visible cobalt stroke")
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
    if (edges := dark_edge_tree(root)) is not None:
        validate_bounds(edges)
    return root
