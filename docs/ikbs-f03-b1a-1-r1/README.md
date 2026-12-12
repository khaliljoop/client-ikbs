# F03-B1a-1-R1 — Reproduction

Depuis le dépôt frontend actif, préparer deux copies propres. Les dépendances existantes sont réutilisées. Aucun fichier .env n’est importé.

```bash
front="$PWD"
back="$(cd ../../backend/API_IKBS && pwd)"
run="$(mktemp -d /tmp/ikbs-admission-r1.XXXXXX)"
mkdir "$run/be" "$run/fe"
git -C "$back" archive 967e50bec200065847cdde7072cbf99d9d69ff60 | tar -x -C "$run/be"
git -C "$front" archive eeaac15e770ae2d7ddcc758c5e076d20582e325d | tar -x -C "$run/fe"
ln -s "$back/node_modules" "$run/be/node_modules"
ln -s "$front/node_modules" "$run/fe/node_modules"
(cd "$run/be" && git apply "$front/docs/IKBS-F03-B1a-1-R1-BE-CONSOLIDE.patch")
(cd "$run/fe" && git apply "$front/docs/IKBS-F03-B1a-1-R1-FE.patch")
bash "$front/docs/ikbs-f03-b1a-1/memory.sh" "$run/be"
bash "$front/docs/ikbs-f03-b1a-1/emulators.sh" "$run/be"
(cd "$run/fe" && IKBS_TEST_BACKEND="$run/be" bash tests/member-admission-browser/run.sh --chrome)
```

Remplacer `--chrome` par `--manual` pour la réception humaine. Exécuter les suites emulées successivement. Les ports de recette sont locaux et les deux bootstraps valent 0. Le navigateur automatisé conserve son sandbox natif. Cette recette utilise le même transport HTTP loopback que les lanceurs A4. FT-01/E1 garde son statut historique.
