# F03-B1a-2 — Reproduction isolée

La base est l’état de travail F03-B1a-1-INT et contient des patches appliqués sans commit. Les manifestes enregistrent les empreintes de tous les fichiers de la copie hors .env et documentation. Une archive de HEAD seule ne convient pas.

Depuis le dépôt frontend, créer des copies des sources intégrées et appliquer les deux patches B1a-2. La commande suivante suppose que les dépôts actifs correspondent encore aux manifestes livrés.

```bash
front="$PWD"
back="$(cd ../../backend/API_IKBS && pwd)"
work="$(mktemp -d /tmp/ikbs-b1a2-replay.XXXXXX)"
for key in be fe; do
  source="$back"
  if test "$key" = fe; then source="$front"; fi
  mkdir "$work/$key"
  git -C "$source" ls-files -co --exclude-standard | sort -u | grep -vE '(^|/)\.env|^docs/' >"$work/$key.files"
  tar -C "$source" -cf - -T "$work/$key.files" | tar -x -C "$work/$key"
  ln -s "$source/node_modules" "$work/$key/node_modules"
  (cd "$work/$key" && shasum -a256 -c "$front/docs/ikbs-f03-b1a-2/base-$key.sha256") >"$work/$key-base.txt"
done
(cd "$work/be" && git apply --check "$front/docs/IKBS-F03-B1a-2-BE.patch" && git apply "$front/docs/IKBS-F03-B1a-2-BE.patch")
(cd "$work/fe" && git apply --check "$front/docs/IKBS-F03-B1a-2-FE.patch" && git apply "$front/docs/IKBS-F03-B1a-2-FE.patch")
bash docs/ikbs-f03-b1a-1/memory.sh "$work/be"
bash docs/ikbs-f03-b1a-1/emulators.sh "$work/be"
(cd "$work/fe" && IKBS_TEST_BACKEND="$work/be" bash tests/member-admission-browser/run.sh --chrome)
(cd "$work/fe" && IKBS_TEST_BACKEND="$work/be" bash tests/contribution-publications-r1-browser/run.sh --chrome)
```

Exécuter les lancements utilisant les mêmes ports successivement et préserver le premier résultat, y compris l’échec CLI historique. Contrôles statiques. Backend `tsc -p tsconfig.json`, `tsc --noEmit -p tsconfig.test.json`, `eslint src tests`. Frontend `node --test tests/*.test.mjs`, `tsc --noEmit`, ESLint ciblé et `IKBS_API_ORIGIN=http://127.0.0.1:18471 next build --webpack`.

Le navigateur manuel se lance avec le scénario décrit dans [la recette humaine](../IKBS-F03-B1a-2-RECETTE-HUMAINE.md). Les scripts utilisent les ports jetables du projet et leurs propres processus. Aucun fichier d’identifiants n’est livré. Le [relevé des contrôles Chrome](chrome-controles.txt) et la [capture mobile synthétique](fiche-membre-mobile.png) accompagnent la livraison.

Sur macOS ARM64, le lanceur attend un binaire SWC local de la version du lockfile. Lors du dernier rejeu, le binaire installé n’était plus présent. Le rejeu a utilisé `IKBS_TEST_NATIVE_SWC_DIR` pour sélectionner une copie temporaire extraite du cache npm hors ligne après vérification SHA-512 contre le lockfile. Ce dossier doit contenir `next-swc.darwin-arm64.node`. En l’absence d’un binaire local vérifiable, arrêter le rejeu.
