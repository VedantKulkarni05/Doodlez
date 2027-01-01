#!/bin/sh
set -eu
temporary=$(mktemp -d)
trap 'rm -rf "$temporary"' EXIT
npm pack --ignore-scripts --json --pack-destination "$temporary" \
  --cache "$temporary/npm-cache" > "$temporary/pack.json"
# npm pack must create exactly one archive; inspect it directly, not npm's version-dependent JSON.
set -- "$temporary"/*.tgz
[ "$#" -eq 1 ] && [ -f "$1" ] || { echo "Expected exactly one package archive" >&2; exit 1; }
python -B tests/check-pack.py "$1"
