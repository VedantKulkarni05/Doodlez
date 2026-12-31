#!/bin/sh
set -eu
temporary=$(mktemp -d)
trap 'rm -rf "$temporary"' EXIT
npm pack --ignore-scripts --json --pack-destination "$temporary" \
  --cache "$temporary/npm-cache" > "$temporary/pack.json"
# npm pack creates exactly one archive for this package.
tar -tzf "$temporary"/*.tgz > "$temporary/paths.txt"
node tests/check-pack.mjs "$temporary"
