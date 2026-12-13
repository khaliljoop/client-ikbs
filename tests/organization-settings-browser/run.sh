#!/bin/bash
set -euo pipefail
script=$(cd "$(dirname "$0")" && pwd)
frontend=$(cd "$script/../.." && pwd)
scenario="${IKBS_BROWSER_SCENARIO_DIR:-$script}"
backend="${IKBS_TEST_BACKEND:-/Users/senrm/Documents/mesprojets/backend/API_IKBS}"
chrome="${IKBS_TEST_CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
mode="${1:---chrome}"
case "$mode" in --chrome|--manual) ;; *) exit 2 ;; esac
work=$(mktemp -d /private/tmp/ikbs-a4a-recipe.XXXXXX)
chmod 700 "$work"
printf 'Dossier de recette : %s\n' "$work"
for port in 18082 19152 19153 19098 18471 18472; do
  if /usr/sbin/lsof -nP -iTCP:"$port" -sTCP:LISTEN; then exit 1; fi
done
mkdir -m 700 "$work/home" "$work/web"
cp -R "$backend/src" "$work/"
cp "$backend/package.json" "$backend/tsconfig.json" "$work/"
ln -s "$backend/node_modules" "$work/node_modules"
cp -R "$frontend/src" "$frontend/public" "$work/web/"
cp "$frontend/package.json" "$frontend/tsconfig.json" "$frontend/next.config.ts" "$frontend/postcss.config.mjs" "$work/web/"
ln -s "$frontend/node_modules" "$work/web/node_modules"
cp "$script"/{helpers.mjs,loopback.sb} "$work/"
cp "$scenario"/{browser.mjs,firestore-fixture.mjs} "$work/"
cp "$scenario/fastify.ts.fixture" "$work/fastify.ts"
if [[ "${IKBS_BROWSER_Q1:-0}" == 1 ]]; then cp "$scenario/q1.mjs" "$work/"; fi
cd "$work"
pids=()
cleanup() {
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  for pid in "${pids[@]}"; do wait "$pid" 2>/dev/null || true; done
  rm -f fixtures.json mail-*.json
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
cat > auth.cjs <<'JS'
const { AuthEmulator, SingleProjectMode } = require("/Users/senrm/.npm-global/lib/node_modules/firebase-tools/lib/emulator/auth/index.js");
const emulator = new AuthEmulator({ projectId: "demo-ikbs-l1a", host: "127.0.0.1", port: 19098, singleProjectMode: SingleProjectMode.ERROR });
emulator.start().catch(() => { process.exitCode = 1; });
JS
clean=(/usr/bin/env -i "PATH=$PATH" "HOME=$work/home")
localrun=("${clean[@]}" /usr/bin/sandbox-exec -f "$work/loopback.sb")
"${localrun[@]}" /usr/bin/java -XX:ActiveProcessorCount=4 -jar /Users/senrm/.cache/firebase/emulators/cloud-firestore-emulator-v1.19.8.jar --host 127.0.0.1 --port 18082 --websocket_port 19152 --webchannel_port 19153 --project_id demo-ikbs-l1a --single_project_mode true --single_project_mode_error true > firestore.log 2>&1 &
pids+=("$!")
"${localrun[@]}" node auth.cjs > auth.log 2>&1 &
pids+=("$!")
for count in {1..80}; do
  if grep -q 'Dev App Server is now running' firestore.log && curl -fsS http://127.0.0.1:19098/emulator/v1/projects/demo-ikbs-l1a/config >/dev/null 2>&1; then break; fi
  sleep .25
done
grep -q 'Dev App Server is now running' firestore.log
curl -fsS http://127.0.0.1:19098/emulator/v1/projects/demo-ikbs-l1a/config >/dev/null
listeners() {
  local pid="$1"
  /usr/sbin/lsof -a -nP -p "$pid" -iTCP -sTCP:LISTEN | awk 'NR>1 {if ($9 !~ /^127\.0\.0\.1:/) exit 1; seen=1} END {if (!seen) exit 1}'
}
for pid in "${pids[@]}"; do listeners "$pid"; done
"${clean[@]}" NODE_ENV=test IKBS_BROWSER_MODE="$mode" FIREBASE_PROJECT_ID=demo-ikbs-l1a FIRESTORE_EMULATOR_HOST=127.0.0.1:18082 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:19098 AUTH_BACKEND=FIREBASE ORGANIZATION_REPOSITORY=FIREBASE MEMBERSHIP_REQUEST_REPOSITORY=FIREBASE IKBS_DEV_BOOTSTRAP_SUPER_ADMIN=0 IKBS_DEV_BOOTSTRAP_ORGANIZATION_ADMIN=0 AUTH_RATE_LIMIT_KEY="$(openssl rand -hex 32)" APP_PUBLIC_URL=http://127.0.0.1:18472 CORS_ORIGINS=http://127.0.0.1:18472,http://localhost:18472 METADATA_SERVER_DETECTION=none /usr/bin/sandbox-exec -f "$work/loopback.sb" node --import tsx fastify.ts > fastify.log 2>&1 &
pids+=("$!")
(cd web && exec "${clean[@]}" NEXT_TEST_NATIVE_DIR="${IKBS_TEST_NATIVE_SWC_DIR:-}" IKBS_API_ORIGIN=http://127.0.0.1:18471 NEXT_TELEMETRY_DISABLED=1 /usr/bin/sandbox-exec -f "$work/loopback.sb" node ./node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 --port 18472) > web.log 2>&1 &
pids+=("$!")
for count in {1..140}; do
  if test -s fixtures.json && test "$(curl --max-time 2 -sS -o /dev/null -w '%{http_code}' http://127.0.0.1:18472/api/v1/auth/me 2>/dev/null)" = "401"; then break; fi
  sleep .25
done
test -s fixtures.json
test "$(curl -fsS -o /dev/null -w '%{http_code}' http://127.0.0.1:18471/health)" = "200"
test "$(curl --max-time 40 -fsS -o /dev/null -w "%{http_code}" http://127.0.0.1:18472/login)" = "200"
test "$(curl --max-time 2 -sS -o /dev/null -w '%{http_code}' http://127.0.0.1:18472/api/v1/auth/me)" = "401"
for pid in "${pids[@]}"; do
  if /usr/sbin/lsof -a -nP -p "$pid" -iTCP -sTCP:LISTEN | awk 'NR>1 && $9 !~ /^127\.0\.0\.1:/ {found=1} END {exit !found}'; then exit 1; fi
done
for port in 18471 18472; do /usr/sbin/lsof -nP -iTCP:"$port" -sTCP:LISTEN | awk 'NR>1 {if ($9 !~ /^127\.0\.0\.1:/) exit 1; seen=1} END {if (!seen) exit 1}'; done
if [[ "$mode" = --manual ]]; then
  printf 'Ouvrir http://127.0.0.1:18472/login, identifiants synthétiques dans %s/fixtures.json. Ctrl-C pour arrêter.\n' "$work"
  wait
else
  "${clean[@]}" "IKBS_TEST_CHROME=$chrome" node browser.mjs
fi
