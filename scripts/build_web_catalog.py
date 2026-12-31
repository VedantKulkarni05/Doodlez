"""Derive the website explorer from production metadata and exact default SVGs."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "packages/react/src/generated"
PUBLIC = ROOT / "apps/web/public"
MANIFEST = ROOT / "apps/web/src/lib/explorer-catalog.json"
# Preserve the first two rows of the approved explorer design; all others use
# the canonical catalog order. This is presentation order, not a second catalog.
FIRST = (
    "coding", "coffee", "rocket", "pocket-ghost", "curved-arrow", "red-flag",
    "earth", "headphones", "daisy", "git-branch", "waving", "saturn",
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    catalog = json.loads((SOURCE / "catalog.json").read_text())
    featured = json.loads((ROOT / "apps/web/src/lib/featured-catalog.json").read_text())
    shared = {file for item in featured for file in item["exports"].values()}
    by_slug = {item["slug"]: item for item in catalog}
    if len(by_slug) != len(catalog) or not set(FIRST) <= by_slug.keys():
        parser.error("Duplicate or missing curated catalog slug")
    order = [*FIRST, *(item["slug"] for item in catalog if item["slug"] not in FIRST)]
    expected = {}
    reused = set()
    records = []
    for slug in order:
        asset = by_slug[slug]
        mode = asset["defaultMode"]
        if mode not in ("plain", "sticker") or mode not in asset["modes"]:
            parser.error(f"Invalid default mode for {slug}")
        preview = {}
        for theme in ("light", "dark"):
            preset = "sticker" if mode == "sticker" else f"plain-{theme}"
            path = SOURCE / asset["exports"][preset]
            if path.parent != SOURCE / "svg" or path.name != f"{slug}-{preset}.svg":
                parser.error(f"Invalid preview path: {path}")
            data = path.read_bytes()
            if not data:
                parser.error(f"Empty preview: {path}")
            if path.name in shared:
                output = PUBLIC / "featured" / path.name
                if not output.is_file() or output.read_bytes() != data:
                    parser.error("Stale shared preview; run python -B scripts/build_web_featured.py first")
                reused.add(output)
            else:
                output = PUBLIC / "catalog" / path.name
                expected[output] = data
            preview[theme] = "/" + output.relative_to(PUBLIC).as_posix()
        records.append({
            key: asset[key] for key in (
                "slug", "component", "name", "description", "collection", "tags",
                "synonyms", "useCases", "viewBox", "modes", "defaultMode", "recommendedDisplayPx",
            )
        } | {"preview": preview})

    expected[MANIFEST] = (json.dumps(records, ensure_ascii=False, indent=2) + "\n").encode()
    stale = set((PUBLIC / "catalog").glob("*.svg")) - expected.keys()
    changed = [path for path, data in expected.items() if not path.is_file() or path.read_bytes() != data]
    if args.check:
        if stale or changed:
            parser.error("Explorer previews are stale; run python -B scripts/build_web_catalog.py")
    else:
        (PUBLIC / "catalog").mkdir(parents=True, exist_ok=True)
        for path in stale:
            path.unlink()
        for path in changed:
            path.write_bytes(expected[path])
    print(f"Explorer catalog: {len(records)} stickers, {len(expected)-1} new and {len(reused)} shared exact default SVGs.")


if __name__ == "__main__":
    main()
