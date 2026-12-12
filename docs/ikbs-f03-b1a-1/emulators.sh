#!/bin/bash
set -euo pipefail
base=${1:?copie backend isolée requise}
shift
isolated=$(mktemp -d /private/tmp/ikbs-a3b-int-emulators.XXXXXX)
profile=/Users/senrm/Documents/mesprojets/frontend/client-ikbs/tests/organization-settings-browser/loopback.sb
for port in 18082 19152 19153 19098; do
  if /usr/sbin/lsof -nP -iTCP:"$port" -sTCP:LISTEN; then exit 1; fi
done
mkdir -m 700 "$isolated/home"
clean=(/usr/bin/env -i "PATH=$PATH" "HOME=$isolated/home")
cat > "$isolated/auth.cjs" <<'AUTH'
const { AuthEmulator, SingleProjectMode } = require("/Users/senrm/.npm-global/lib/node_modules/firebase-tools/lib/emulator/auth/index.js");
new AuthEmulator({ projectId: "demo-ikbs-l1a", host: "127.0.0.1", port: 19098, singleProjectMode: SingleProjectMode.ERROR }).start()
  .catch(() => { process.exitCode = 1; });
AUTH
"${clean[@]}" /usr/bin/sandbox-exec -f "$profile" /usr/bin/java -XX:ActiveProcessorCount=4 -jar /Users/senrm/.cache/firebase/emulators/cloud-firestore-emulator-v1.19.8.jar --host 127.0.0.1 --port 18082 --websocket_port 19152 --webchannel_port 19153 --project_id demo-ikbs-l1a --single_project_mode true --single_project_mode_error true > "$isolated/firestore.log" 2>&1 &
pid=$!
"${clean[@]}" /usr/bin/sandbox-exec -f "$profile" node "$isolated/auth.cjs" > "$isolated/auth.log" 2>&1 &
auth_pid=$!
trap 'kill "$pid" "$auth_pid" 2>/dev/null || true; wait "$pid" "$auth_pid" 2>/dev/null || true' EXIT
for ((i=0;i<80;i++)); do
  if rg -q 'Dev App Server is now running' "$isolated/firestore.log" &&
    curl --noproxy '*' -fsS http://127.0.0.1:19098/emulator/v1/projects/demo-ikbs-l1a/config >/dev/null 2>&1; then break; fi
  sleep .25
done
rg -q 'Dev App Server is now running' "$isolated/firestore.log"
curl --noproxy '*' -fsS http://127.0.0.1:19098/emulator/v1/projects/demo-ikbs-l1a/config >/dev/null
for process in "$pid" "$auth_pid"; do
  /usr/sbin/lsof -a -nP -p "$process" -iTCP -sTCP:LISTEN | awk 'NR>1 {if ($9 !~ /^127\.0\.0\.1:/) exit 1; seen=1} END {if (!seen) exit 1}'
done
test "$(curl --noproxy '*' -sS -o /dev/null -w '%{http_code}' 'http://127.0.0.1:18082/v1/projects/demo-ikbs-l1a/databases/(default)/documents/service')" = 200
cd "$base"
"${clean[@]}" NODE_ENV=test FIREBASE_PROJECT_ID=demo-ikbs-l1a FIRESTORE_EMULATOR_HOST=127.0.0.1:18082 IKBS_F01_FIRESTORE_TEST=1 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:19098 IKBS_APPROVAL_AUTH_TEST=1 IKBS_A2_MIGRATION_CLI_TEST=1 IKBS_DEV_BOOTSTRAP_SUPER_ADMIN=0 IKBS_DEV_BOOTSTRAP_ORGANIZATION_ADMIN=0 METADATA_SERVER_DETECTION=none /usr/bin/sandbox-exec -f "$profile" ./node_modules/.bin/vitest run --no-cache "$@"
