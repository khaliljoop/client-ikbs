# F03-B1a-1-R2 — Reproduction

Depuis le dépôt frontend actif, préparer deux copies propres. Les dépendances existantes sont réutilisées. Aucun fichier .env n’est importé.

```bash
front="$PWD"
back="$(cd ../../backend/API_IKBS && pwd)"
run="$(mktemp -d /tmp/ikbs-admission-r2.XXXXXX)"
mkdir "$run/be" "$run/fe"
git -C "$back" archive 967e50bec200065847cdde7072cbf99d9d69ff60 | tar -x -C "$run/be"
git -C "$front" archive eeaac15e770ae2d7ddcc758c5e076d20582e325d | tar -x -C "$run/fe"
ln -s "$back/node_modules" "$run/be/node_modules"
ln -s "$front/node_modules" "$run/fe/node_modules"
(cd "$run/be" && git apply "$front/docs/IKBS-F03-B1a-1-R2-BE-CONSOLIDE.patch")
(cd "$run/fe" && git apply "$front/docs/IKBS-F03-B1a-1-R2-FE-CONSOLIDE.patch")
bash "$front/docs/ikbs-f03-b1a-1/memory.sh" "$run/be"
bash "$front/docs/ikbs-f03-b1a-1/emulators.sh" "$run/be"
(cd "$run/fe" && IKBS_TEST_BACKEND="$run/be" bash tests/member-admission-browser/run.sh --chrome)
```

Remplacer `--chrome` par `--manual` pour la réception humaine. Exécuter les suites émulées successivement. Les ports de recette sont locaux et les deux bootstraps valent 0. Le navigateur automatisé conserve son sandbox natif. Cette recette utilise le même transport HTTP loopback que les lanceurs A4. FT-01/E1 garde son statut historique.

Pour les non-régressions Web, dans la copie frontend, exécuter successivement `tests/contribution-configurations-browser/run.sh`, `tests/contribution-publications-browser/run.sh` et `tests/contribution-publications-r1-browser/run.sh` avec `IKBS_TEST_BACKEND="$run/be"`. La recette d’adhésion injecte uniquement des échecs sur les GET de détail ou de liste, et retient la lecture de la fiche lors du changement d’espace. Les écritures transitent normalement par Fastify et Firestore Emulator.

Contrôles statiques des copies. Backend `tsc -p tsconfig.json`, `tsc --noEmit -p tsconfig.test.json` et ESLint ciblé. Frontend `node --test tests/*.test.mjs`, `tsc --noEmit`, ESLint des sources touchées et `IKBS_API_ORIGIN=http://127.0.0.1:18471 next build --webpack`.
