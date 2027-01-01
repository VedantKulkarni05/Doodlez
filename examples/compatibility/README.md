# Packed-package compatibility fixture

Run from the Doodlez Bits root on a machine with npm registry access:

```sh
bash examples/compatibility/run.sh --browser --vite
```

The runner builds and packs the private package, verifies the actual tarball against the release allowlist and source bytes, then works in a new `doodlez-compat-*` directory under `TMPDIR` (default: `/tmp`). It does not install dependency versions into the project, alter the workspace lockfile, publish or use Git. Temporary npm/cache and browser download remain there for reproducibility; the browser option downloads a Chromium headless shell and may need a compatible system/browser environment. No system package installation is attempted.

- Base: React 18.3.1 and 19.3.1 SSR (all 52 exports) and declarations with the **actual packed package**, plus Next 16.5.3/React 19.3.1 production static export including server and hydrated client examples. Both packed consumers install with strict peer checks; the private candidate declares ^18.3.1 || ^19.3.1. Exact tested versions are 18.3.1 and 19.3.1; broader compatibility is not separately tested.
- `--browser`: headless Chromium checks responsive sizing, theme, aria naming, keyboard order, hydration, hover interruption, reduced motion, a 320px viewport and touch emulation. CSS zoom is an approximation, not actual native browser zoom. Screenshots retained with evidence. No screen-reader or physical-device guarantee.
- `--vite`: Vite 8.4.1 production single-sticker and full-collection bundles; verifies unused Finish Flag geometry, catalog and optional motion do not leak into the single import, and reports raw/gzip sizes (including React/React DOM).
- `--tooling`: isolated Saxes/SVGO evaluation; compare optimized SVG pixels at 48/96/160/256/512px using Python Pillow and rsvg-convert. Pixel differences are reported rather than silently accepting optimized output. Saxes parsing does not replace our SVG allowlist or geometry validator. SVGR is not required for the current role-aware custom component generator.
- Test dependency versions resolved from npm are recorded in the disposable fixture lockfiles; no new production dependencies.

Run without optional flags for only the base compatibility checks. A failed check exits immediately; share the full terminal output and printed evidence directory so the failure can be investigated. This is a verification fixture, not the Doodlez Bits website.

If `/tmp` is RAM-backed or low on space, use a disk-backed directory instead:

```sh
mkdir -p "$HOME/.cache/doodlez-tmp"
TMPDIR="$HOME/.cache/doodlez-tmp" bash examples/compatibility/run.sh --browser --vite
```

For a repeat after a failed run, pass `--reuse /path/to/doodlez-compat-<previous-id>` to reuse npm cache and the existing Playwright browser binaries while building a fresh package/fixture. It reuses the previous Playwright version when available.
