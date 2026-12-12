# DT-R3-03-R1 — Reproduction

Lancer depuis le dépôt documentaire frontend. Les copies A et B utilisent des archives de HEAD et les dépendances existantes. Aucun .env réel n’est copié.

```bash
frontend="$PWD"
backend="$(cd ../../backend/API_IKBS && pwd)"
work="$(mktemp -d /tmp/ikbs-dt03-replay.XXXXXX)"
for copy in a b; do
  mkdir "$work/$copy"
  git -C "$backend" archive 967e50bec200065847cdde7072cbf99d9d69ff60 | tar -x -C "$work/$copy"
  ln -s "$backend/node_modules" "$work/$copy/node_modules"
  (cd "$work/$copy" && git apply "$frontend/docs/IKBS-DT-R3-03-R1.patch")
done
(cd "$work/b" && git apply "$frontend/docs/IKBS-F03-B1a-1-R2-BE-CONSOLIDE.patch")
mkdir "$work/fe"
git archive eeaac15e770ae2d7ddcc758c5e076d20582e325d | tar -x -C "$work/fe"
ln -s "$frontend/node_modules" "$work/fe/node_modules"
(cd "$work/fe" && git apply "$frontend/docs/IKBS-F03-B1a-1-R2-FE-CONSOLIDE.patch")
```

Dans A et B, exécuter `tsc -p tsconfig.json`, `tsc --noEmit -p tsconfig.test.json`, puis ESLint des fichiers modifiés et des sources. Le lancement `eslint .` rencontre une configuration de lint historique sur un script de preuve. Pour les suites de tests sur les copies, exécuter séquentiellement les commandes suivantes. Préserver la sortie CLI historique et son code de sortie.

```bash
for copy in a b; do
  bash docs/ikbs-f03-b1a-1/memory.sh "$work/$copy"
  bash docs/ikbs-f03-b1a-1/emulators.sh "$work/$copy"
done
(cd "$work/fe" && node --test tests/*.test.mjs && ./node_modules/.bin/tsc --noEmit)
(cd "$work/fe" && IKBS_TEST_BACKEND="$work/b" bash tests/member-admission-browser/run.sh --chrome)
env -i "PATH=$PATH" "HOME=$HOME" bash docs/ikbs-dt-r3-03-r1/compose-isole.sh "$work/a"
```

Le script Compose ne télécharge pas d’image. Il dérive l’environnement du Compose normal fusionné sous variables factices, puis projette cet environnement dans un projet jetable à réseau désactivé, sans port publié. Il monte le build et les dépendances locales en lecture seule. Le conteneur permanent et son volume sont exclus.

Pour les activations et inventaires, attendre la libération des ports 18082, 19098, 19152 et 19153. Le scénario réutilise le profil réseau de qualification et installe un adaptateur de test pour limiter l’écoute du serveur lancé à 127.0.0.1:18473. Le code serveur qualifié reste celui du build.

```bash
cp docs/ikbs-dt-r3-03-r1/{bootstrap-scenario,loopback-server}.mjs "$work/a/"
sed 's|./node_modules/.bin/vitest run --no-cache "\$@"|node bootstrap-scenario.mjs|' \
  docs/ikbs-f03-b1a-1/emulators.sh >"$work/boot.sh"
bash "$work/boot.sh" "$work/a"
```
