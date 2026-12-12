# Reproduction B1a-1

Depuis le frontend sur le Mac de qualification. Les commandes utilisent les dépendances déjà installées. Les émulateurs démarrent sans import, avec un répertoire vierge et un environnement nettoyé. Les ports 18082, 19098, 19152 et 19153 doivent être disponibles.

```sh
frontend="$PWD"
backend="$(cd ../../backend/API_IKBS && pwd)"
work="$(mktemp -d /tmp/ikbs-b1a1-replay.XXXXXX)"
for tree in baseline candidate; do
  mkdir "$work/$tree"
  git -C "$backend" archive 967e50bec200065847cdde7072cbf99d9d69ff60 | tar -x -C "$work/$tree"
  ln -s "$backend/node_modules" "$work/$tree/node_modules"
done
patch="$frontend/docs/IKBS-F03-B1a-1.patch"
(cd "$work/candidate" && git apply --check "$patch" && git apply "$patch")
bash "$frontend/docs/ikbs-f03-b1a-1/memory.sh" "$work/baseline"
bash "$frontend/docs/ikbs-f03-b1a-1/memory.sh" "$work/candidate"
bash "$frontend/docs/ikbs-f03-b1a-1/emulators.sh" "$work/baseline"
bash "$frontend/docs/ikbs-f03-b1a-1/emulators.sh" "$work/candidate"
cd "$work/candidate"
./node_modules/.bin/tsc -p tsconfig.json
./node_modules/.bin/tsc --noEmit -p tsconfig.test.json
./node_modules/.bin/eslint --no-warn-ignored src/app/app.ts src/modules/members tests/integration/members/directory.http.test.ts
```

Exécuter séparément les suites sur émulateur afin de conserver le résultat de chacune même si la CLI de référence échoue. Pour une qualification ciblée, passer les chemins des tests à la suite du chemin de la copie. Le lanceur vérifie les écoutes locales et ferme uniquement ses deux processus. Les sorties brutes incluent des identifiants synthétiques de requête. Les résultats consolidés n’en ont pas besoin.
