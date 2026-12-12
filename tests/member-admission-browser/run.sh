#!/bin/bash
set -euo pipefail
folder=$(cd "$(dirname "$0")" && pwd)
: "${IKBS_TEST_BACKEND:?Chemin de la copie backend qualifiée requis}"
export IKBS_BROWSER_SCENARIO_DIR="$folder"
exec bash "$folder/../organization-settings-browser/run.sh" "${1:---manual}"
