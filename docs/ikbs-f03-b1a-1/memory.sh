#!/bin/bash
set -eu
cd "$1"
shift
scratch=$(mktemp -d /tmp/ikbs-b1a1-memory.XXXXXX)
trap 'rmdir "$scratch" 2>/dev/null || true' EXIT
env -i PATH="$PATH" HOME="$scratch" TZ=Pacific/Honolulu NODE_ENV=test FIREBASE_PROJECT_ID=demo-ikbs-l1a IKBS_DEV_BOOTSTRAP_SUPER_ADMIN=0 IKBS_DEV_BOOTSTRAP_ORGANIZATION_ADMIN=0 ./node_modules/.bin/vitest run --no-cache --exclude '**/*.firebase.test.ts' --exclude '**/*.firebase.http.test.ts' --exclude '**/organization.http.test.ts' --exclude '**/firebase-organization.repository.test.ts' "$@"
