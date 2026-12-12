#!/bin/bash
set -euo pipefail

mode=${1:-membres}
case "$mode" in membres|publication|qualifier) ;; *) exit 2 ;; esac
evidence=$(cd "$(dirname "$0")" && pwd -P)
frontend=$(cd "$evidence/../.." && pwd -P)
backend=$(cd "$frontend/../../backend/API_IKBS" && pwd -P)
work=$(mktemp -d /private/tmp/ikbs-b1a2-r1-replay.XXXXXX)
trap 'rm -rf -- "$work"' EXIT

(cd "$frontend" && shasum -a 256 -c "$evidence/empreintes.txt")
for key in be fe; do
  source=$backend
  tag=BE
  if [[ "$key" == fe ]]; then source=$frontend; tag=FE; fi
  mkdir "$work/$key"
  git -C "$source" ls-files -co --exclude-standard | LC_ALL=C sort -u | grep -vE '(^|/)\.env|^docs/' >"$work/$key.files"
  cmp "$work/$key.files" "$evidence/REF-$key.files"
  tar -C "$source" -cf - -T "$work/$key.files" | tar -x -C "$work/$key"
  (cd "$work/$key" && shasum -a256 -c "$evidence/REF-$key.sha256") >"$work/$key-preflight.log"
  ln -s "$source/node_modules" "$work/$key/node_modules"
  (
    cd "$work/$key"
    patch="$frontend/docs/IKBS-F03-B1a-2-R1-$tag-CONSOLIDE.patch"
    git apply --check "$patch"
    git apply "$patch"
  )
done

cd "$work/fe"
export IKBS_TEST_BACKEND="$work/be"
if [[ -z "${IKBS_TEST_NATIVE_SWC_DIR:-}" && "$(uname -s)-$(uname -m)" == Darwin-arm64 ]] &&
    ! node -e 'require("@next/swc-darwin-arm64")' >/dev/null 2>&1; then
  integrity=$(node -p 'require("./package-lock.json").packages["node_modules/@next/swc-darwin-arm64"].integrity')
  [[ "$integrity" == sha512-* ]]
  digest=$(printf '%s' "${integrity#sha512-}" | openssl base64 -d -A | xxd -p -c 128)
  [[ "$digest" =~ ^[a-f0-9]{128}$ ]]
  archive="$HOME/.npm/_cacache/content-v2/sha512/${digest:0:2}/${digest:2:2}/${digest:4}"
  if [[ ! -f "$archive" ]] || [[ "$(shasum -a512 "$archive" | cut -d ' ' -f1)" != "$digest" ]]; then
    printf 'Binaire SWC ARM64 verrouillé indisponible dans le cache local.\n' >&2
    exit 1
  fi
  mkdir "$work/swc"
  tar -xzf "$archive" --strip-components=1 -C "$work/swc" package/next-swc.darwin-arm64.node
  export IKBS_TEST_NATIVE_SWC_DIR="$work/swc"
fi

case "$mode" in
  membres) bash tests/member-admission-browser/run.sh --manual ;;
  publication)
    export IKBS_BROWSER_SCENARIO_DIR="$work/fe/tests/contribution-publications-r1-browser"
    bash tests/organization-settings-browser/run.sh --manual
    ;;
  qualifier)
    bash tests/member-admission-browser/run.sh --chrome
    bash tests/contribution-publications-r1-browser/run.sh
    ;;
esac
