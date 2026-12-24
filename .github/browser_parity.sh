#!/usr/bin/env bash
# The browser suite is written twice, in the justfile's test-browser recipe and
# in build.yml's search job. A script added to one alone runs locally and never
# in CI (export-live.mjs, #187), so the two lists of instances and of scripts
# have to read the same.
set -euo pipefail
cd "$(dirname "$0")/.."
pick() { grep -oE '(-config [^&]*|node scripts/[^#]*)' | sed -E 's#/tmp/cairn(-browser)?##; s/[[:space:]]+$//'; }
local_list=$(sed -n '/^test-browser:/,/^[a-z-]*:/p' justfile | pick)
ci_list=$(sed -n '/^  search:/,/^  [a-z-]*:$/p' .github/workflows/build.yml | sed '1d' | pick)
if ! diff <(echo "$local_list") <(echo "$ci_list"); then
  echo "FAIL the justfile's test-browser and build.yml's search job run different instances or scripts (< justfile, > build.yml)"
  exit 1
fi
echo "ok   test-browser and the search job run the same suite"
