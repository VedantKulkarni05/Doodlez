"""Sync the landing page's curated subset from the production SVG catalog."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "packages/react/src/generated"
PUBLIC = ROOT / "apps/web/public/featured"
MANIFEST = ROOT / "apps/web/src/lib/featured-catalog.json"
SLUGS = ("coding", "coffee", "rocket", "pocket-ghost", "curved-arrow", "red-flag")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    catalog = {item["slug"]: item for item in json.loads((SOURCE / "catalog.json").read_text())}
    expected = {}
    featured = []
    for slug in SLUGS:
        item = catalog[slug]
        presets = ["plain-light", "plain-dark"]
        if "sticker" in item["modes"]:
            presets.append("sticker")
        exports = {}
        for preset in presets:
            path = SOURCE / item["exports"][preset]
            assert path.parent == SOURCE / "svg" and path.name == f"{slug}-{preset}.svg"
            expected[PUBLIC / path.name] = path.read_bytes()
            exports[preset] = path.name
        featured.append({
            key: item[key] for key in (
                "slug", "component", "name", "collection", "tags", "synonyms",
                "description", "viewBox", "modes", "defaultMode"
            )
        } | {"exports": exports})
    expected[MANIFEST] = (json.dumps(featured, ensure_ascii=False, indent=2) + "\n").encode()
    stale = set(PUBLIC.glob("*.svg")) - expected.keys()
    changed = [path for path, data in expected.items() if not path.is_file() or path.read_bytes() != data]
    if args.check:
        if stale or changed:
            parser.error("Featured assets differ from the catalog; run python -B scripts/build_web_featured.py")
    else:
        PUBLIC.mkdir(parents=True, exist_ok=True)
        for path in stale:
            path.unlink()
        for path in changed:
            path.write_bytes(expected[path])
    print(f"Featured landing assets: {len(featured)} stickers, {len(expected) - 1} exact SVG presets.")


if __name__ == "__main__":
    main()
