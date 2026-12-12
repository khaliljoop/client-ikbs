#!/bin/bash
set -euo pipefail
umask 077
backend=$(cd "${1:?Copie du backend compilée requise}" && pwd -P)
case "$backend" in /private/tmp/*) ;; *) exit 2 ;; esac
test -f "$backend/dist/app/server.js"
test ! -e "$backend/.env.docker"
scratch=$(mktemp -d /private/tmp/ikbs-compose-boot.XXXXXX)
project="ikbs-boot-${scratch##*.}"
project=$(printf '%s' "$project" | tr '[:upper:]' '[:lower:]')
cat >"$scratch/vars" <<'VARS'
DEV_AUTH_RATE_LIMIT_KEY=synthetic-only-rate-key-27019-qualification
VARS
cat >"$backend/.env.docker" <<'VARS'
IKBS_DEV_BOOTSTRAP_SUPER_ADMIN=1
IKBS_DEV_BOOTSTRAP_ORGANIZATION_ADMIN=1
ORGANIZATION_REPOSITORY=FIREBASE

VARS
compose=(docker compose --project-name "$project" --env-file "$scratch/vars")
isolated=("${compose[@]}" -f "$scratch/compose.json")
cleanup() {
  local status=$?
  if test -f "$scratch/compose.json"; then
    if test "$status" != 0; then
      "${isolated[@]}" logs --no-color api | rg 'Error:|ERR_|Node.js|Cannot find' || true
    fi
    "${isolated[@]}" down --volumes >/dev/null
  fi
  rm -f "$backend/.env.docker" "$scratch"/{vars,default.json,shell.json,compose.json}
  rmdir "$scratch"
}
trap cleanup EXIT
unset IKBS_DEV_BOOTSTRAP_SUPER_ADMIN IKBS_DEV_BOOTSTRAP_ORGANIZATION_ADMIN COMPOSE_FILE
base=("${compose[@]}" -f "$backend/docker-compose.yml" -f "$backend/docker-compose.override.yml")
"${base[@]}" config --format json >"$scratch/default.json"
printf '\nIKBS_DEV_BOOTSTRAP_SUPER_ADMIN=1\n' >>"$scratch/vars"
IKBS_DEV_BOOTSTRAP_SUPER_ADMIN=0 "${base[@]}" config --format json >"$scratch/shell.json"
printf 'DEV_AUTH_RATE_LIMIT_KEY=synthetic-only-rate-key-27019-qualification\n' >"$scratch/vars"
docker image inspect api_ikbs-api:latest >/dev/null
node --input-type=module - "$scratch" "$backend" <<'JS'
import assert from "node:assert/strict";
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
const [scratch, backend] = process.argv.slice(2);
const dependencies = realpathSync(backend + "/node_modules");
const read = (name) => JSON.parse(readFileSync(scratch + "/" + name + ".json")).services.api.environment;
const defaults = read("default");
assert.equal(defaults.IKBS_DEV_BOOTSTRAP_SUPER_ADMIN, "0");
assert.equal(defaults.IKBS_DEV_BOOTSTRAP_ORGANIZATION_ADMIN, "0");
assert.equal(read("shell").IKBS_DEV_BOOTSTRAP_SUPER_ADMIN, "0");
console.log("Compose fusionné : env_file 1/1 remplacé par 0/0 ; shell 0 prime sur interpolation 1.");
writeFileSync(scratch + "/compose.json", JSON.stringify({ services: { api: {
  image: "api_ikbs-api:latest", pull_policy: "never", network_mode: "none", working_dir: "/app",
  environment: defaults, command: ["node", "dist/app/server.js"],
  volumes: [
    { type: "bind", source: backend + "/dist", target: "/app/dist", read_only: true },
    { type: "bind", source: dependencies, target: "/app/node_modules", read_only: true },
  ],
}}}));
JS
check() {
  for count in {1..40}; do
    if "${isolated[@]}" exec -T api node -e 'fetch("http://127.0.0.1:3000/health").then(r=>{if(!r.ok)process.exitCode=1}).catch(()=>{process.exitCode=1})' 2>/dev/null; then break; fi
    sleep .25
  done
  "${isolated[@]}" exec -T api node -e 'for(const k of ["IKBS_DEV_BOOTSTRAP_SUPER_ADMIN","IKBS_DEV_BOOTSTRAP_ORGANIZATION_ADMIN"]) { if(process.env[k]!=="0")process.exit(1);console.log(k+"=0"); } fetch("http://127.0.0.1:3000/health").then(r=>{console.log("HTTP "+r.status);if(!r.ok)process.exitCode=1}).catch(()=>{process.exitCode=1})'
  container=$("${isolated[@]}" ps -q api)
  test "$(docker inspect --format '{{.HostConfig.NetworkMode}}' "$container")" = none
}
"${isolated[@]}" up -d --no-build --pull never api
check
first=$("${isolated[@]}" ps -q api)
"${isolated[@]}" up -d --no-build --pull never --force-recreate api
check
test "$first" != "$("${isolated[@]}" ps -q api)"
"${isolated[@]}" restart api
check
printf '%s\n' 'Démarrage, recréation et redémarrage sans surcharge des flags : vérifiés.'
