#!/bin/bash
set -euo pipefail
scenario=$(cd "$(dirname "$0")" && pwd)
export IKBS_BROWSER_SCENARIO_DIR="$scenario"
if [[ "${1:---chrome}" == --manual ]]; then
  printf '%s\n' 'Frontend : http://127.0.0.1:18472/espace/A4400001/cotisations/configurations'
  printf '%s\n' 'Fastify : http://127.0.0.1:18471/health'
fi
exec bash "$scenario/../organization-settings-browser/run.sh" "${1:---chrome}"
