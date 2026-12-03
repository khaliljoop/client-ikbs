#!/bin/bash
set -euo pipefail
scenario=$(cd "$(dirname "$0")" && pwd)
export IKBS_BROWSER_SCENARIO_DIR="$scenario"
if [[ "${1:-}" == --q1 ]]; then
  export IKBS_BROWSER_Q1=1
  set -- --chrome
fi
if [[ "${1:---chrome}" == --manual ]]; then
  printf '%s\n' 'A4200001 — catalogue et membres' 'A4200002 — catalogue secondaire' 'A4200003 — organisation sans fuseau'
  printf '%s\n' 'Catalogue : http://127.0.0.1:18472/espace/A4200001/membres/categories' 'Fastify : http://127.0.0.1:18471/health'
fi
exec bash "$scenario/../organization-settings-browser/run.sh" "${1:---chrome}"
