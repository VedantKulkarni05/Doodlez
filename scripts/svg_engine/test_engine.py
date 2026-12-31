from pathlib import Path
import json
import shutil
import tempfile
import unittest
from scripts.svg_engine.assets import discover
from scripts.svg_engine.generate import ASSETS, OUTPUT, generate_files, replace_generated, snapshot
from scripts.svg_engine.svg import inspect_svg


def svg(d: str, extra: str="") -> str:
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><path d="{d}" fill="#191919" stroke="none" stroke-width="0" {extra}/></svg>'


class EngineTests(unittest.TestCase):
    def test_pilot_and_determinism(self):
        files=generate_files(ASSETS)
        self.assertEqual(files,generate_files(ASSETS))
        self.assertEqual(files,snapshot(OUTPUT))
        catalog=json.loads(files["catalog.json"])
        self.assertTrue({"coding","coffee","curved-arrow","pocket-ghost"} <= {a["slug"] for a in catalog})
        self.assertEqual(sum(len(a["exports"]) for a in catalog),sum(p.endswith(".svg") for p in files))
        for a in catalog:
            for path in a["exports"].values(): self.assertIn(path,files)
            self.assertIn(a["component"]+".tsx",files)
        self.assertNotIn(b"catalog",files["index.ts"])

    def test_strict_paths_bounds_and_transforms(self):
        for d in ("M 1","M 0 0 L","M 0 0 A 10 10 0 3 4 30 30","M 5000 5000 L 6000 6000",
                  "M 10 10 L 20 20,","M 10 10 L 20 20 Z 5 5","M 10 10","M 10 10 L 1e999 10"):
            with self.subTest(path=d),self.assertRaises(ValueError): inspect_svg(svg(d))
        for d in ("M10 10 L20 30","m10 10 20 30 h10 v10 z","M 20 20 Q 30 10 40 20 C 50 10 60 30 70 40"):
            inspect_svg(svg(d))
        with self.assertRaises(ValueError): inspect_svg(svg("M 10 10 L 20 20",'transform="translate(300 0)"'))
        with self.assertRaises(ValueError): inspect_svg(svg("M 10 10 L 20 20",'transform="scale(9999)"'))
        with self.assertRaises(ValueError): inspect_svg(svg("M 10 10 L 20 20").replace('stroke="none" stroke-width="0"','stroke="#191919" stroke-width="30"'))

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
