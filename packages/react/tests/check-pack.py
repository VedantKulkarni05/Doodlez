"""Inspect the actual npm tarball without extracting it or trusting npm JSON shape."""
import hashlib
import json
from pathlib import Path
import sys
import tarfile

ROOT = Path(__file__).resolve().parents[1]


def require(condition, message):
    if not condition:
        raise ValueError(message)


def inspect(archive):
    manifest = json.loads((ROOT / "package.json").read_text())
    catalog = json.loads((ROOT / "src/generated/catalog.json").read_text())
    require("private" not in manifest, "Publishable package must not be private")
    require(manifest["name"] == "doodlez-bits", "Unexpected package name")
    require(manifest["version"] == "1.0.0", "Unexpected release version")
    require(manifest["license"] == "MIT", "Expected MIT license metadata")
    require(manifest["author"] == "Vedant Kulkarni", "Unexpected package author")
    require(manifest["homepage"] == "https://doodlez-bits.vercel.app", "Unexpected package homepage")
    require(manifest["repository"] == {
        "type": "git",
        "url": "git+https://github.com/VedantKulkarni05/Doodlez-Bits.git",
        "directory": "packages/react",
    }, "Unexpected package repository metadata")
    require(manifest["type"] == "module", "Expected ESM package")
    require(manifest["exports"] == {
        ".": {"types": "./dist/index.d.ts", "import": "./dist/index.js"},
        "./interactions": {"types": "./dist/interactions/index.d.ts", "import": "./dist/interactions/index.js"},
        "./interactions.css": "./dist/interactions/interactions.css",
    }, "Unexpected public export map")
    require(manifest["peerDependencies"] == {"react": "^18.3.1 || ^19.3.1"},
            "Unexpected React peer dependency range")
    require(manifest["files"] == ["dist", "README.md", "LICENSE", "CHANGELOG.md"],
            "Unexpected published-file allowlist")
    workspace_manifest = json.loads((ROOT.parents[1] / "package.json").read_text())
    website_manifest = json.loads((ROOT.parents[1] / "apps/web/package.json").read_text())
    require(workspace_manifest.get("private") is True, "Workspace root must remain private")
    require(website_manifest.get("private") is True, "Website package must remain private")
    require(not manifest.get("dependencies") and not manifest.get("bundledDependencies")
            and not manifest.get("bundleDependencies") and not manifest.get("optionalDependencies"),
            "Unexpected runtime or bundled dependencies")
    require((ROOT / "LICENSE").read_bytes() == (ROOT.parents[1] / "LICENSE").read_bytes(),
            "Root and package license differ")
    require(archive.name == f'{manifest["name"]}-{manifest["version"]}.tgz',
            "Archive filename does not match package identity")

    modules = ["index", "shared/resolve", "generated/index", "interactions/index",
               *("generated/" + asset["component"] for asset in catalog)]
    expected = {"package.json", "README.md", "LICENSE", "CHANGELOG.md", "dist/interactions/interactions.css"}
    expected.update(f"dist/{module}.{extension}" for module in modules for extension in ("js", "d.ts"))
    seen = set()
    with tarfile.open(archive, "r:gz") as bundle:
        for member in bundle:
            require(member.isfile(), f"Not a regular file: {member.name}")
            require(member.name.startswith("package/"), f"Invalid archive path: {member.name}")
            path = member.name.removeprefix("package/")
            require(path in expected, f"Unexpected archive entry: {member.name}")
            require(path not in seen, f"Duplicate archive entry: {member.name}")
            seen.add(path)
            source = (ROOT / path).read_bytes()
            require(member.size == len(source), f"Unexpected size: {member.name}")
            with bundle.extractfile(member) as file:
                require(file.read() == source, f"Archive content differs: {member.name}")
    require(seen == expected, f"Missing archive entries: {sorted(expected - seen)}")
    print(f"Packed {manifest['name']}@{manifest['version']}: {archive.stat().st_size:,} bytes, {len(seen)} files; public metadata, archive allowlist and exact contents passed.")
    print(f"SHA-256: {hashlib.sha256(archive.read_bytes()).hexdigest()}")


if __name__ == "__main__":
    inspect(Path(sys.argv[1]))
