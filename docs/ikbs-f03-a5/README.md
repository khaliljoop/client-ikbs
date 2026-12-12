# Preuves F03-A5

Les fichiers de résultats sont expurgés. Les données des recettes sont synthétiques. La qualification backend sur émulateurs conserve l’échec de la CLI historique et les mesures de volumétrie observées. Les résultats Chrome réexécutés sont distincts des validations humaines.

## Rejouer le parcours transversal

Depuis le frontend, préparer une copie temporaire du scénario, en réutilisant le lanceur et ses protections réseau. Les ports 18082, 19098, 19152, 19153, 18471 et 18472 doivent être disponibles.

```sh
scenario=$(mktemp -d /tmp/ikbs-a5-scenario.XXXXXX)
cp docs/ikbs-f03-a5/fastify-transversal.ts.fixture "$scenario/fastify.ts.fixture"
cp tests/contribution-publications-browser/firestore-fixture.mjs "$scenario/"
cp docs/ikbs-f03-a5/scenario-transversal.mjs "$scenario/browser.mjs"
IKBS_BROWSER_SCENARIO_DIR="$scenario" bash tests/organization-settings-browser/run.sh --chrome
```

Le répertoire de recette annoncé par le lanceur reçoit les captures et l’inventaire. Le retrait du fichier d’identifiants synthétiques est automatique à l’arrêt.

[Comparatif des sept périodicités et inventaire](a5-transversal.json), [preuve Chrome](transversal.txt), [capture](a5-transversal.png), [test HTTPS historique exécuté seul](https.txt) et [contrôles permanents finaux](etat-final.txt).
