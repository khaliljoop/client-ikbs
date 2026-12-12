#!/bin/bash
set -euo pipefail

if [[ $# != 2 || ( "$2" != membres && "$2" != publication ) ]]; then
  printf 'Usage\n  bash %s DOSSIER_COPIES membres|publication\n' "$0" >&2
  exit 2
fi

work=$(cd "$1" && pwd -P)
frontend="$work/fe"
export IKBS_TEST_BACKEND="$work/be"
cd "$frontend"

case "$2" in
  membres)
    exec bash tests/member-admission-browser/run.sh --manual
    ;;
  publication)
    export IKBS_BROWSER_SCENARIO_DIR="$frontend/tests/contribution-publications-r1-browser"
    exec bash tests/organization-settings-browser/run.sh --manual
    ;;
esac
