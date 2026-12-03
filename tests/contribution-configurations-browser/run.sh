#!/bin/bash
set -euo pipefail
scenario=$(cd "$(dirname "$0")" && pwd)
export IKBS_BROWSER_SCENARIO_DIR="$scenario"
if [[ "${1:---chrome}" == --manual ]]; then
  printf '%s\n' 'A4400001 : XOF et Africa/Dakar · A4400002 : EUR · A4400003 : sans paramètres · A4400004 : isolation'
  printf '%s\n' 'Catalogue : http://127.0.0.1:18472/espace/A4400001/cotisations/configurations'
fi
exec bash "$scenario/../organization-settings-browser/run.sh" "${1:---chrome}"
