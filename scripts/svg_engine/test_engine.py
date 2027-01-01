from pathlib import Path
import json
import shutil
import tempfile
import unittest
from scripts.svg_engine.assets import discover
from scripts.svg_engine.generate import ASSETS, OUTPUT, check_release_licenses, generate_files, replace_generated, snapshot
from scripts.svg_engine.svg import inspect_svg, dark_edge_tree, DARK_EDGE


def svg(d: str, extra: str="") -> str:
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><path d="{d}" fill="#191919" stroke="none" stroke-width="0" {extra}/></svg>'


class EngineTests(unittest.TestCase):
    def test_pilot_and_determinism(self):
        files=generate_files(ASSETS)
        self.assertEqual(files,generate_files(ASSETS))
        self.assertEqual(files,snapshot(OUTPUT))
        catalog=json.loads(files["catalog.json"])
        eligible = {"celebrating", "cloud", "coding", "coffee", "curved-arrow",
                    "explaining", "plant", "pocket-ghost", "red-flag", "rocket",
                    "terminal", "thinking", "underline", "vector-pen"}
        slugs = {a["slug"] for a in catalog}
        self.assertTrue(eligible <= slugs)
        self.assertNotIn("india-badge", slugs)
        self.assertEqual(sum(len(a["exports"]) for a in catalog if a["slug"] in eligible), 59)
        self.assertEqual(sum(len(a["exports"]) for a in catalog),sum(p.endswith(".svg") for p in files))
        for a in catalog:
            for path in a["exports"].values(): self.assertIn(path,files)
            self.assertIn(a["component"]+".tsx",files)
        self.assertNotIn(b"catalog",files["index.ts"])

    def test_release_license_gate(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)/"assets"
            shutil.copytree(ASSETS, root)
            for path in root.rglob("metadata.json"):
                approved = json.loads(path.read_text()) | {"license_status":"mit-owner-approved"}
                path.write_text(json.dumps(approved))
            files = generate_files(root)
            check_release_licenses(files)
            metadata = root/"objects/coffee/metadata.json"
            original = json.loads(metadata.read_text())
            metadata.write_text(json.dumps(original | {"license_status":"pending-review"}))
            pending = generate_files(root)
            self.assertEqual({path for path in files if files[path] != pending[path]}, {"catalog.json"})
            with self.assertRaisesRegex(ValueError, "Asset license approval pending: coffee"):
                check_release_licenses(pending)
            for invalid in ("approved", "unknown", None, []):
                metadata.write_text(json.dumps(original | {"license_status":invalid}))
                with self.assertRaisesRegex(ValueError, "Invalid license state"):
                    generate_files(root)

    def test_strict_paths_bounds_and_transforms(self):
        for d in ("M 1","M 0 0 L","M 0 0 A 10 10 0 3 4 30 30","M 5000 5000 L 6000 6000",
                  "M 10 10 L 20 20,","M 10 10 L 20 20 Z 5 5","M 10 10","M 10 10 L 1e999 10"):
            with self.subTest(path=d),self.assertRaises(ValueError): inspect_svg(svg(d))
        for d in ("M10 10 L20 30","m10 10 20 30 h10 v10 z","M 20 20 Q 30 10 40 20 C 50 10 60 30 70 40"):
            inspect_svg(svg(d))
        with self.assertRaises(ValueError): inspect_svg(svg("M 10 10 L 20 20",'transform="translate(300 0)"'))
        with self.assertRaises(ValueError): inspect_svg(svg("M 10 10 L 20 20",'transform="scale(9999)"'))
        with self.assertRaises(ValueError): inspect_svg(svg("M 10 10 L 20 20").replace('stroke="none" stroke-width="0"','stroke="#191919" stroke-width="30"'))

    def test_renderer_invisible_and_non_ascii_inputs(self):
        # These inputs previously passed validation but rendered empty in librsvg.
        for invalid in (
            svg("M10 10 L40\u00a040").replace('fill="#191919" stroke="none" stroke-width="0"', 'fill="none" stroke="#191919" stroke-width="4"'),
            svg("M١٠ 10 L40 40 L40 50 Z"),
            svg("M10 10 L50 10 L50 50 Z", 'fill-opacity="0"'),
            svg("M10 10 L50 10 L50 50 Z", 'transform="translate(100 100) scale(1e-200) scale(1e-200)"'),
            svg("M10 10 L50 10 L50 50 Z", 'transform="translate(10\u00a010)"'),
        ):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                inspect_svg(invalid)
        inspect_svg(svg("M10 10 L50 10 L50 50 Z", 'fill-opacity="0"').replace('stroke="none" stroke-width="0"', 'stroke="#191919" stroke-width="4"'))

    def test_arc_smooth_quadratic_and_opacity(self):
        from scripts.svg_engine.geometry import path_points, IDENTITY
        points = path_points("M 30 60 A 30 20 0 0 1 90 60", IDENTITY)
        self.assertAlmostEqual(min(y for x,y in points), 40)
        self.assertAlmostEqual(max(y for x,y in points), 60)
        self.assertAlmostEqual(min(x for x,y in points), 30)
        self.assertAlmostEqual(max(x for x,y in points), 90)
        q = path_points("M 30 60 Q 50 20 70 60 T 110 60", IDENTITY)
        self.assertAlmostEqual(max(y for x,y in q), 80)
        self.assertAlmostEqual(min(y for x,y in q), 40)
        for d in ("M30 60 a30 20 0 0 1 60 0", "M30 60 Q50 20 70 60 t40 0",
                  "M60 80 A30 20 35 1 1 110 90", "M40 40 A0 20 0 0 1 60 60"):
            inspect_svg(svg(d, 'fill-opacity=".2"'))
        for d in ("M30 60 A30 20 0 2 1 90 60","M30 60 A-30 20 0 0 1 90 60",
                  "M30 10 A30 80 0 0 1 90 10", "M30 60 A30 20 0 0.0 1 90 60",
                  "M30 60 A.0000000001 20 0 0 1 90 60"):
            with self.subTest(d=d), self.assertRaises(ValueError):
                inspect_svg(svg(d))
        for value in ("-0.1","1.01","NaN","url(x)","1e999"):
            with self.assertRaises(ValueError):
                inspect_svg(svg("M30 30 L70 70",f'fill-opacity="{value}"'))
        with self.assertRaises(ValueError):
            inspect_svg(svg("M30 30 L70 70",'fill-opacity=".4"').replace("#191919","#FFFFFF"),contour=True)

    def test_reject_xml_and_active_content(self):
        base=svg("M 10 10 L 20 20")
        for value in ('<!DOCTYPE svg>'+base,'<?xml-stylesheet href="x"?>'+base,
                      base.replace("</svg>","<script>alert(1)</script></svg>"),
                      base.replace("<path ","<path onload=\"bad\" "),
                      base.replace("<path ","<path href=\"https://example.org\" "),
                      base.replace("#191919","url(https://example.org)"),
                      base.replace("#191919","&#35;191919"),
                      base.replace("<path ","<path style=\"fill:red\" "),
                      base.replace("</svg>","<foreignObject/></svg>"),
                      base.replace("</svg>","<image/></svg>"),
                      base.replace("</svg>","<use/></svg>"),
                      base+" "*65536):
            with self.subTest(value=value[:80]), self.assertRaises(ValueError): inspect_svg(value)

    def test_contrast_edge_roles_and_bounds(self):
        valid = svg("M 30 30 L 70 30 L 70 70 Z").replace(
            'stroke="none" stroke-width="0"', 'stroke="#191919" stroke-width="6" stroke-linejoin="round" data-stroke-role="surface-edge"')
        root = inspect_svg(valid)
        edge = dark_edge_tree(root)
        self.assertIsNotNone(edge)
        self.assertEqual(edge[0].attrib["stroke"], DARK_EDGE)
        self.assertEqual(edge[0].attrib["stroke-width"], "14")
        self.assertEqual(edge[0].attrib["fill"], "none")
        for bad in (
            valid.replace('fill="#191919"', 'fill="none"'),
            valid.replace('stroke="#191919"', 'stroke="#346BFF"'),
            valid.replace('data-stroke-role="surface-edge"', 'data-fill-role="surface-edge"'),
            valid.replace("M 30 30 L 70 30 L 70 70 Z", "M 6 6 L 70 6 L 70 70 Z"),
            valid.replace("surface-edge", "surface-blue"),
        ):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                inspect_svg(bad)
        blue = valid.replace('stroke="#191919"', 'stroke="#346BFF"').replace("surface-edge", "surface-blue")
        self.assertIsNone(dark_edge_tree(inspect_svg(blue)))

    def test_metadata_discovery_and_containment(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)/"assets"
            shutil.copytree(ASSETS,root)
            coffee=root/"objects/coffee"
            meta=coffee/"metadata.json"
            original=meta.read_text()
            for change in ({"slug":"wrong"},{"status":"release-hold"},{"collection":"Stickmen"},
                           {"component":"CodingStickman"},{"component":"Index"},{"component":"CON"},{"component":"../Bad"},{"license_status":"approved"},
                           {"theme_roles":[]},{"modes":["plain"]},{"tags":[]},{"schema_version":True}):
                meta.write_text(json.dumps(json.loads(original)|change))
                with self.subTest(change=change),self.assertRaises(ValueError): discover(root)
            meta.write_text(original[:-2]+',"slug":"coffee"}')
            with self.assertRaises(ValueError): discover(root)
            meta.write_text(original)
            artwork=coffee/"art.svg"
            original_art=artwork.read_text()
            artwork.write_text(original_art.replace(' data-stroke-role="surface-edge"', '', 1))
            with self.assertRaisesRegex(ValueError,"Unclassified ink"):
                discover(root)
            artwork.write_text(original_art)
            outside=Path(temp)/"outside.svg"
            shutil.copyfile(coffee/"art.svg",outside)
            (coffee/"art.svg").unlink()
            (coffee/"art.svg").symlink_to(outside)
            with self.assertRaises(ValueError): discover(root)
            (coffee/"art.svg").unlink()
            shutil.copyfile(outside,coffee/"art.svg")
            (coffee/"contour.svg").unlink()
            (coffee/"contour.svg").symlink_to(outside)
            with self.assertRaises(ValueError): discover(root)
            (coffee/"contour.svg").unlink()
            shutil.copyfile(ASSETS/"objects/coffee/contour.svg",coffee/"contour.svg")
            duplicate=root/"mascots/coffee"; shutil.copytree(coffee,duplicate)
            dup=duplicate/"metadata.json"
            dup.write_text(json.dumps(json.loads(original)|{"collection":"Mascots","component":"AnotherCoffee"}))
            with self.assertRaisesRegex(ValueError,"Duplicate slug"): discover(root)
            shutil.rmtree(duplicate)
            # Discovery automatically incorporates a new valid asset; remove it and outputs follow.
            extra=root/"objects/extra-coffee"; shutil.copytree(coffee,extra)
            (extra/"metadata.json").write_text(json.dumps(json.loads(original)|{"slug":"extra-coffee","component":"ExtraCoffee"}))
            self.assertEqual(len(discover(root)),len(discover(ASSETS))+1)
            self.assertIn("ExtraCoffee.tsx",generate_files(root))

    def test_stale_cleanup_and_failure_isolation(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)/"assets"; shutil.copytree(ASSETS,root)
            out=Path(temp)/"generated"
            files=generate_files(root)
            replace_generated(out,files)
            self.assertEqual(snapshot(out),files)
            (out/"DoNotDelete.txt").write_text("foreign")
            with self.assertRaises(ValueError): replace_generated(out,files)
            self.assertTrue((out/"DoNotDelete.txt").exists())
            (out/"DoNotDelete.txt").unlink()
            meta=root/"objects/coffee/metadata.json"; meta.write_text("{}")
            with self.assertRaises(ValueError): replace_generated(out,generate_files(root))
            self.assertEqual(snapshot(out),files)
            shutil.rmtree(root/"objects/coffee")
            reduced=generate_files(root); replace_generated(out,reduced)
            self.assertNotIn("Coffee.tsx",snapshot(out))
            self.assertFalse((out/"svg/coffee-sticker.svg").exists())
            self.assertEqual(snapshot(out),reduced)

if __name__=="__main__": unittest.main()
