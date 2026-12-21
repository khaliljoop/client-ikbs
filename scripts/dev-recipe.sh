#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
if /usr/sbin/lsof -nP -iTCP:18421 -sTCP:LISTEN; then
  printf 'Port 18421 occupé. Aucun service arrêté.\n' >&2
  exit 1
fi
marker=$(curl --noproxy '*' --max-time 2 -fsS http://127.0.0.1:18420/__ikbs_recipe) || {
  printf 'Démarrez d’abord le backend avec npm run dev:recipe.\n' >&2
  exit 1
}
node -e 'const x=JSON.parse(process.argv[1]); if(x.recipe!=="DEV-RECIPE-01" || x.persistence!=="memory" || x.sessionCookie!=="__Host-ikbs_recipe_session") process.exit(1)' "$marker" || {
  printf 'Version de session incompatible. Redémarrez le backend F03-C avec npm run dev:recipe.\n' >&2
  exit 1
}
profile="$PWD/tests/organization-settings-browser/loopback.sb"
/usr/bin/sandbox-exec -f "$profile" /usr/bin/true
local_copy=$(mktemp -d)
pid=
cleanup() {
  if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
  fi
  rm -rf -- "$local_copy"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
mkdir "$local_copy/home"
tar -cf - src public package.json next.config.ts tsconfig.json postcss.config.mjs | tar -xf - -C "$local_copy"
ln -s "$PWD/node_modules" "$local_copy/node_modules"
cd "$local_copy"
/usr/bin/env -i PATH="$PATH" HOME="$local_copy/home" IKBS_API_ORIGIN=http://127.0.0.1:18420 \
  NEXT_PUBLIC_APP_URL=http://127.0.0.1:18421 NEXT_PUBLIC_IKBS_UNIFIED_RECIPE=1 NEXT_TELEMETRY_DISABLED=1 \
  /usr/bin/sandbox-exec -f "$profile" node node_modules/next/dist/bin/next dev --webpack -H 127.0.0.1 -p 18421 &
pid=$!
wait "$pid"
