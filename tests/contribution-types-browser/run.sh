#!/bin/bash
set -euo pipefail
scenario=$(cd "$(dirname "$0")" && pwd)
export IKBS_BROWSER_SCENARIO_DIR="$scenario"
exec bash "$scenario/../organization-settings-browser/run.sh" "${1:---chrome}"
