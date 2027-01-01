#!/usr/bin/env bash
# All dependency installs and browser downloads stay in a disposable directory.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
fixtures="$root/examples/compatibility"
browser=false
tooling=false
vite=false
reuse=""
while (($#)); do
  case "$1" in
    --browser) browser=true;;
    --tooling) tooling=true;;
    --vite) vite=true;;
    --reuse)
      shift
      if (($# == 0)); then echo "--reuse needs an existing evidence directory"; exit 2; fi
      if ! reuse="$(realpath -e -- "$1")" ||
        [[ ! "$(basename -- "$reuse")" =~ ^doodlez-compat-[[:alnum:]]{6}$ || ! -d "$reuse/npm-cache" || ! -f "$reuse/pack.json" ]]; then
        echo "Invalid previous compatibility evidence directory: $1" >&2; exit 2
      fi;;
    *) echo "Unknown option: $1"; exit 2;;
  esac
  shift
done
# Respect the caller's TMPDIR; Arch Linux commonly mounts /tmp as size-limited tmpfs.
if ! temp_root="$(realpath -e -- "${TMPDIR:-/tmp}")" || [[ ! -d "$temp_root" || ! -w "$temp_root" ]]; then
  echo "Temporary directory must exist and be writable: ${TMPDIR:-/tmp}" >&2
  exit 2
fi
work="$(mktemp -d -- "$temp_root/doodlez-compat-XXXXXX")"
echo "Compatibility evidence: $work"
export npm_config_cache="$work/npm-cache"
export NEXT_TELEMETRY_DISABLED=1
export PLAYWRIGHT_BROWSERS_PATH="$work/browsers"
if [[ -n "$reuse" ]]; then
  export npm_config_cache="$reuse/npm-cache"
  export PLAYWRIGHT_BROWSERS_PATH="$reuse/browsers"
  export npm_config_prefer_offline=true
  echo "Reusing registry cache and browser binaries: $reuse (fresh fixture builds in $work)"
fi
cd "$root"
pnpm run build
(cd packages/react && npm pack --ignore-scripts --json --pack-destination "$work" > "$work/pack.json")
archives=("$work"/*.tgz)
if [[ ${#archives[@]} -ne 1 || ! -f "${archives[0]}" ]]; then
  echo "Expected exactly one package archive" >&2; exit 1
fi
archive="${archives[0]}"
python -B "$root/packages/react/tests/check-pack.py" "$archive"
# Verify the declared candidate peer range with normal strict resolution.
mkdir "$work/react18"
cd "$work/react18"
printf '%s\n' '{"name":"doodlez-react18-fixture","private":true,"type":"module"}' > package.json
npm install --strict-peer-deps --ignore-scripts --no-audit --no-fund --save-exact \
  "$archive" react@18.3.1 react-dom@18.3.1 @types/react@18 @types/react-dom@18 typescript@5.9.3
cp "$fixtures/react18.mjs" .
cp "$root/packages/react/tests/fixtures/consumer.tsx" .
node react18.mjs 18.3.1 "$root/packages/react/src/generated/catalog.json"
node node_modules/typescript/bin/tsc --noEmit --strict --module NodeNext --moduleResolution NodeNext --target ES2022 --jsx react-jsx --types react consumer.tsx
echo "PASS React 18 runtime, consumer declarations and strict peer resolution"
mkdir "$work/react19"
cd "$work/react19"
printf '%s\n' '{"name":"doodlez-react19-fixture","private":true,"type":"module"}' > package.json
npm install --strict-peer-deps --ignore-scripts --no-audit --no-fund --save-exact \
  "$archive" react@19.3.1 react-dom@19.3.1 @types/react@19.3.4 @types/react-dom@19.3.0 typescript@5.9.3
cp "$fixtures/react18.mjs" .
cp "$root/packages/react/tests/fixtures/consumer.tsx" .
node react18.mjs 19.3.1 "$root/packages/react/src/generated/catalog.json"
node node_modules/typescript/bin/tsc --noEmit --strict --module NodeNext --moduleResolution NodeNext --target ES2022 --jsx react-jsx --types react consumer.tsx
echo "PASS React 19 runtime, consumer declarations and strict peer resolution"
mkdir "$work/next"
cp -r "$fixtures/next/." "$work/next/"
cd "$work/next"
npm install --strict-peer-deps --ignore-scripts --no-audit --no-fund --save-exact "$archive" next@16.5.3 react@19.3.1 react-dom@19.3.1
RAYON_NUM_THREADS=1 node node_modules/next/dist/bin/next build --webpack
node "$fixtures/check-next.mjs" "$work/next"
if "$browser"; then
  playwright_spec=playwright
  if [[ -n "$reuse" && -f "$reuse/next/node_modules/playwright/package.json" ]]; then
    playwright_spec="playwright@$(node -p 'require(process.argv[1]).version' "$reuse/next/node_modules/playwright/package.json")"
  fi
  npm install --ignore-scripts --no-audit --no-fund --save-exact "$playwright_spec"
  node node_modules/playwright/cli.js install chromium --only-shell
  cp "$fixtures/browser.mjs" .
  node browser.mjs
fi
if "$vite"; then
  mkdir "$work/vite"
  cd "$work/vite"
  printf '%s\n' '{"name":"doodlez-vite-fixture","private":true,"type":"module"}' > package.json
  npm install --strict-peer-deps --ignore-scripts --no-audit --no-fund --save-exact "$archive" vite@8.4.1 react@19.3.1 react-dom@19.3.1
  cp -r "$fixtures/vite/." .
  node node_modules/vite/bin/vite.js build single --outDir ../dist-single
  node node_modules/vite/bin/vite.js build all --outDir ../dist-all
  node check.mjs
fi
if "$tooling"; then
  mkdir "$work/tooling"
  cd "$work/tooling"
  printf '%s\n' '{"name":"doodlez-svg-tooling-fixture","private":true,"type":"module"}' > package.json
  npm install --ignore-scripts --no-audit --no-fund --save-exact saxes svgo
  cp "$fixtures/tooling.mjs" .
  node tooling.mjs "$root/packages/react/src/generated/svg"
  python -B "$fixtures/compare.py" "$root/packages/react/src/generated/svg" "$work/tooling/optimized"
fi
echo "Requested checks completed. Evidence and isolated lockfiles: $work"
