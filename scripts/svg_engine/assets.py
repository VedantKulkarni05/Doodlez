"""Discover and validate canonical artwork and metadata, separate from emission."""
from __future__ import annotations
from dataclasses import dataclass
from pathlib import Path
import json
import re
import xml.etree.ElementTree as ET
from .svg import HEX, INK, inspect_svg, read_bounded

COLLECTIONS = {"stickmen": "Stickmen", "tech": "Tech & Creative", "objects": "Playful Objects",
               "doodles": "Doodles & Symbols", "mascots": "Mascots", "flags": "Flags & Badges"}
RESERVED = {"con", "prn", "aux", "nul", *(f"com{i}" for i in range(1,10)), *(f"lpt{i}" for i in range(1,10))}
REQUIRED = {"schema_version", "slug", "component", "name", "collection", "status", "modes",
            "theme_roles", "accent_default", "review_sizes", "provenance", "changes",
            "recommended_display_px", "tags", "synonyms", "use_cases", "description", "license_status"}


def unique_json(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate metadata key: {key}")
        result[key] = value
    return result


def text(value, limit=1000):
    return isinstance(value, str) and bool(value.strip()) and len(value) <= limit


def texts(value, limit=30):
    return isinstance(value, list) and 0 < len(value) <= limit and all(text(v) for v in value)


@dataclass(frozen=True)
class Asset:
    slug: str
    collection: str
    name: str
    art: ET.Element
    contour: ET.Element | None
    roles: tuple[str, ...]
    accent: str | None
    accent_test: str | None
    recommended_size: int
    metadata: dict

    @property
    def width(self) -> int:
        return int(self.art.attrib["width"])

    @property
    def height(self) -> int:
        return int(self.art.attrib["height"])


def load_asset(folder: Path, category: str) -> Asset:
    if folder.is_symlink() or not folder.is_dir():
        raise ValueError("Asset directory must not be a symbolic link")
    names = {p.name for p in folder.iterdir()}
    if not {"metadata.json","art.svg"} <= names or names - {"metadata.json","art.svg","contour.svg"}:
        raise ValueError("Unexpected or missing canonical input files")
    m = json.loads(read_bounded(folder / "metadata.json"), object_pairs_hook=unique_json)
    if not isinstance(m, dict) or not REQUIRED <= m.keys() or m.keys() - REQUIRED - {"accent_test"}:
        raise ValueError("Unexpected metadata fields")
    slug, component = m["slug"],m["component"]
    if type(m["schema_version"]) is not int or m["schema_version"] != 1:
        raise ValueError("Unsupported schema version")
    if not isinstance(slug,str) or not re.fullmatch(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*",slug) or len(slug)>80 or slug!=folder.name or slug in RESERVED:
        raise ValueError("Invalid slug or folder mismatch")
    if slug=="india-badge" or m["status"]!="pilot-visual-approved":
        raise ValueError("Asset not eligible for this local pilot")
    if not isinstance(component,str) or not re.fullmatch(r"[A-Z][A-Za-z0-9]{0,79}",component) or component.casefold() in RESERVED | {"index","stickerprops","interactivesticker"}:
        raise ValueError("Invalid or reserved component name")
    if m["collection"] != COLLECTIONS[category]:
        raise ValueError("Collection and directory disagree")
    if m["license_status"] not in ("pending-review", "mit-owner-approved"):
        raise ValueError("Invalid license state: expected pending-review or mit-owner-approved")
    if any(not text(m[k]) for k in ("name","description","provenance")) or any(not texts(m[k]) for k in ("tags","synonyms","use_cases","changes")):
        raise ValueError("Invalid search metadata or provenance")
    if m["review_sizes"] != [48,96,160,256] or type(m["recommended_display_px"]) is not int or m["recommended_display_px"] not in m["review_sizes"]:
        raise ValueError("Invalid display size metadata")
    art=inspect_svg(read_bounded(folder/"art.svg"))
    contour=inspect_svg(read_bounded(folder/"contour.svg"),contour=True) if "contour.svg" in names else None
    if m["modes"] != (["plain","sticker"] if contour is not None else ["plain"]):
        raise ValueError("Mode metadata mismatch")
    if contour is not None and contour.attrib!=art.attrib:
        raise ValueError("Contour canvas mismatch")
    roles,accents=set(),set()
    for node in art.iter():
        for paint in ("fill","stroke"):
            role=node.get(f"data-{paint}-role")
            if node.get(paint) == INK and role is None:
                raise ValueError("Unclassified ink: choose surface-ink, surface-edge or fixed-ink")
            if role: roles.add(role)
            if role=="accent": accents.add(node.attrib[paint])
    accent,accent_test=m["accent_default"],m.get("accent_test")
    if m["theme_roles"]!=sorted(roles):
        raise ValueError("Paint role metadata mismatch")
    if "accent" in roles:
        if not all(isinstance(c,str) and HEX.fullmatch(c) for c in (accent,accent_test)) or accents!={accent}:
            raise ValueError("Accent metadata mismatch")
    elif accent is not None or "accent_test" in m:
        raise ValueError("Unsupported accent metadata")
    return Asset(slug,m["collection"],component,art,contour,tuple(sorted(roles)),accent,accent_test,m["recommended_display_px"],m)


def discover(root: Path) -> list[Asset]:
    if root.is_symlink() or not root.is_dir():
        raise ValueError("Canonical root must be a real directory")
    assets=[]
    for category in sorted(root.iterdir()):
        if category.name not in COLLECTIONS or category.is_symlink() or not category.is_dir():
            raise ValueError(f"Invalid collection directory: {category.name}")
        for folder in sorted(category.iterdir()):
            try:
                assets.append(load_asset(folder,category.name))
            except (ValueError, ET.ParseError, OSError) as exc:
                raise ValueError(f"{category.name}/{folder.name}: {exc}") from exc
    if not assets: raise ValueError("No canonical assets found")
    for label,values in (("slug",[a.slug for a in assets]),("component",[a.name.casefold() for a in assets])):
        if len(set(values))!=len(values):
            raise ValueError(f"Duplicate {label}")
    return sorted(assets,key=lambda a:a.slug)
