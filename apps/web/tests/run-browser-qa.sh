#!/usr/bin/env bash
# Reuse the already-installed compatibility browser. No installs or project artifacts.
set -euo pipefail
cd "$(dirname "$0")/../../.."
: "${PLAYWRIGHT_MODULE:?Set PLAYWRIGHT_MODULE to the absolute path to Playwright index.mjs}"
[[ -f "$PLAYWRIGHT_MODULE" ]] || { echo "Playwright module not found: $PLAYWRIGHT_MODULE" >&2; exit 1; }
# With no arguments, run all suites. Named arguments rerun only the selected suites.
suites=(landing explorer customizer docs motion site)
if (( $# )); then
  suites=("$@")
fi
for suite in "${suites[@]}"; do
  case "$suite" in
    landing|explorer|customizer|docs|motion|site) ;;
    accessibility)
      [[ -f "${AXE_CORE_PATH:-}" ]] || { echo "Set AXE_CORE_PATH to the installed axe.min.js file" >&2; exit 2; } ;;
    *) echo "Unknown website QA suite: $suite" >&2; exit 2 ;;
  esac
done
python -B apps/web/tests/check-site-export.py
work="$(mktemp -d "${TMPDIR:-/tmp}/doodlez-web-qa.XXXXXX")"
echo "Website QA evidence: $work"
export DOODLEZ_QA_EVIDENCE="$work"
server=""
cleanup() {
  if [[ -n "$server" ]]; then
    kill "$server" 2>/dev/null || true
    wait "$server" 2>/dev/null || true
  fi
}
trap cleanup EXIT
if [[ -z "${DOODLEZ_WEB_URL:-}" ]]; then
  python -B apps/web/tests/preview.py --port 0 --port-file "$work/port" > "$work/server.log" 2>&1 &
  server=$!
  for _ in {1..100}; do
    [[ -s "$work/port" ]] && break
    kill -0 "$server" 2>/dev/null || { cat "$work/server.log"; exit 1; }
    sleep .05
  done
  [[ -s "$work/port" ]] || { echo "Static preview did not start"; cat "$work/server.log"; exit 1; }
  export DOODLEZ_WEB_URL="http://127.0.0.1:$(cat "$work/port")/"
fi
failed=()
for test in "${suites[@]}"; do
  echo "== $test =="
  if ! node "apps/web/tests/$test.browser.mjs" 2>&1 | tee "$work/$test.log"; then
    failed+=("$test")
  fi
done
if (( ${#failed[@]} )); then
  echo "Failed website QA suites: ${failed[*]}. Evidence: $work" >&2
  exit 1
fi
echo "All requested website browser checks completed. Evidence: $work"
