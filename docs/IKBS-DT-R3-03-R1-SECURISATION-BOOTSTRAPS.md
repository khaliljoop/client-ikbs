# IKBS DT-R3-03-R1 — Sécurisation durable des bootstraps

## Contexte et préflight

La réception R2 H01–H11 est acquise. TMP06 est clos. DT-R3-01 demeure accepté dans son périmètre historique. Les patches R2 restent hors des sources actives.

| Élément | Valeur relevée |
|---|---|
| Backend | `master`, `967e50bec200065847cdde7072cbf99d9d69ff60`, arbre propre |
| Frontend | `master`, `eeaac15e770ae2d7ddcc758c5e076d20582e325d`, rapports et preuves préexistants préservés |
| Outils | Node 24.18.0, TypeScript 5.9.3, Vitest 4.1.11 |
| Lock backend | SHA-256 `fc8103266ad17ab0bd02cc9a4856e7102f9d189f07761492e80b9298d2da313f` |
| Lock frontend | SHA-256 `fd2378b448379429adc3de6b542032a6c664056578635eb76ed93a069576cbdd` |
| API | `api-ikbs`, PID conteneur 13925, démarrage `2026-12-10T20:54:21.584129222Z`, 127.0.0.1:3000 |
| Surcharge permanente | `/tmp/ikbs-r3.WXyCOX/safe-bootstrap.yml` après les deux Compose standards, projet et réseau `api_ikbs`/`api_ikbs_default`, volume `api_ikbs_node_modules` |
| Émulateurs permanents | Auth 127.0.0.1:19099 PID 9585 et Firestore 127.0.0.1:18081 PID 9670. Destinations Docker `host.docker.internal`, projet fictif `demo-ikbs-l1a`. |
| Santé et flags | Fastify et Next.js HTTP 200, flags 0/0 dans le conteneur. |

Les deux SHA-256 R2 correspondent aux [empreintes réceptionnées](ikbs-f03-b1a-1-r2/patches.txt). Le préflight a utilisé R3, A5, les contrats et l’inventaire de consommateurs R2 et le plan INT. Les copies isolées n’emportent aucun .env réel. Les fichiers de configuration secrets sont restés en place. Aucune donnée métier permanente n’a été lue.

## Diagnostic et précédence

Le serveur avait déjà un test exact de la chaîne `1`. Le contrat de protection effectif dépendait toutefois de Compose. La surcharge standard interpolait les deux variables avec `:-1`. Le champ `environment` écrasait les valeurs éventuelles de `env_file`. Les fichiers locaux inspectés n’avaient aucune définition canonique de ces deux flags. À la recréation sans le troisième fichier, le fallback envoyait donc `1/1`. Un redémarrage seul réemploie l’environnement enregistré dans le conteneur.

| Niveau de priorité | Avant | Après |
|---|---|---|
| Processus direct, environnement du shell | Seule la chaîne `1` déclenchait le bootstrap. | Chaînes strictes et contrôle de destination avant construction Fastify. |
| Dotenv serveur | Charge .env hors tests et conserve les variables déjà fournies au processus. | Même chargement. Le serveur décide après chargement, sans conversion de valeurs. |
| Interpolation Compose | Exports shell prioritaires sur .env ou `--env-file` d’interpolation. Le défaut `:-1` couvrait l’absence ou la chaîne vide. | La base contient `-0`. L’absence devient `0`. Une chaîne vide est transmise puis refusée. |
| Environnement du conteneur | `environment` de la surcharge primait sur `env_file: .env.docker`. | `environment` de la base fixe les deux valeurs, même si `.env.docker` contient 1/1. |
| Dernière surcharge Compose explicite | Le troisième fichier permanent rétablissait 0/0. | Une surcharge explicite peut encore définir des valeurs. La validation runtime s’applique dans tous les cas. |
| Réutilisation du conteneur | Un restart conserve la configuration existante. | Une recréation est nécessaire pour appliquer une modification effective d’environnement. |

Dockerfile de production et `npm start` exécutent `dist/app/server.js`. La surcharge standard et `npm run dev` utilisent `tsx watch src/app/server.ts`. `buildApp` reste une factory sans bootstrap pour les fixtures ordinaires. `npm run seed:dev-users` appelle le seed existant volontairement, avec la même validation de destination. Le seed d’organisations `npm run seed:dev` constitue un flux séparé avec ses propres gardes. Le super-admin et le bootstrap organisation sont indépendants. S’ils sont demandés ensemble, le super-admin est traité en premier. Le bootstrap organisation crée au besoin l’organisation de démonstration et rattache son administrateur, avec les droits existants.

## Règles livrées

Les valeurs admises sont l’absence et `0` pour la désactivation, `1` pour la demande d’activation. La chaîne vide, les espaces, `false`, `true` et les autres chaînes sont des erreurs. Les deux flags et paramètres des comptes demandés sont validés avant toute écriture de bootstrap. Les paramètres de fixtures peuvent rester absents au démarrage normal. Le refus est journalisé sans valeur fournie. En cas de collision ou d’indisponibilité à l’exécution, le processus conserve six tentatives et s’arrête avec code 1 sans ouvrir le port. Le provisionnement Auth et Firestore reste le mécanisme existant et ne fournit aucune transaction distribuée en cas de panne intermédiaire.

Une activation exige le projet fictif, Auth Firebase sans identifiants réels et les deux destinations émulateurs autorisées. Le profil Docker développement conserve les adresses exactes et la vérification du hub. Le profil de test exige `NODE_ENV=test`, ni mode Docker ni credentials, Auth sur 127.0.0.1:19098 et Firestore 127.0.0.1:18082. La sonde Auth cible le projet avant initialisation et l’app Firebase doit confirmer ce projet. La production et toute destination distante sont exclues. Aucun besoin d’activation distante identifié.

## Fichiers et compatibilité

`docker-compose.yml` porte les valeurs par défaut et `docker-compose.override.yml` n’exige plus les secrets de fixtures inactives. `src/config/dev-bootstrap.ts` centralise la validation. `src/app/server.ts` l’applique avant construction. `src/app/dev-users.ts` la réutilise au provisionnement et valide les fixtures avant écritures. Le guide de simulation décrit l’activation volontaire. Les tests unitaires couvrent les valeurs, le mode et les destinations. Le [patch backend isolé](IKBS-DT-R3-03-R1.patch) et son [inventaire SHA-256](ikbs-dt-r3-03-r1/patch.txt) se rapportent au HEAD backend ci-dessus.

Configuration A, HEAD + DT-R3-03-R1. Configuration B, HEAD + DT-R3-03-R1 + backend R2, et frontend R2. Les deux patches R2 reçus ont été appliqués à B sans conflit ni retouche. La recette Chrome a rejoué les deux parcours d’adhésion, les anciennes fiches, les dates civiles, l’isolation, le RBAC et les relances GET. Aucune modification du Web actif.

## Résultats et réserves

| Suite | Réussis | Échoués | Ignorés |
|---|---:|---:|---:|
| A, mémoire | 297 | 0 | 23 |
| A, émulateurs | 357 | 1 | 0 |
| B, mémoire | 307 | 0 | 23 |
| B, émulateurs, premier passage | 366 | 2 | 0 |
| B, émulateurs, rejeu complet | 367 | 1 | 0 |
| Frontend Node cumulé | 31 | 0 | 1 |

Seize nouveaux tests unitaires de garde expliquent l’écart par rapport aux références backend. TypeScript application et tests, builds backend, ESLint `src tests` et TypeScript frontend ont réussi. `eslint .` échoue aussi sur la base non modifiée, sur le script documentaire `observation-rbac.cjs`, qui manque de contexte TypeScript. Aucune correction hors périmètre.

L’échec CLI DT-R3-01 conserve le test et le message R2 `Calendar migration refused: Invalid configuration, target or operation.` Le premier B a également enregistré un HTTP 500 sur une création concurrente de commission, rattaché dans les traces à gRPC 3 `Transaction is invalid or closed`. Le rejeu complet sur de nouveaux émulateurs a réussi sur ce test. La signature est celle de l’instabilité transactionnelle DT-R3-02. Ce constat étend l’observation au registre de commissions et ne clôt pas la dette. [Transcription des suites](ikbs-dt-r3-03-r1/tests.txt).

Sur Compose, la recette a utilisé la fusion standard corrigée, puis une projection jetable de son environnement avec réseau désactivé et sans port publié. La recréation et le redémarrage ont confirmé HTTP 200 et 0/0. Les premiers essais ont identifié une image locale sans Nodemailer et deux paramètres synthétiques d’environnement incomplets. Le rejeu qualifié réutilise les dépendances installées en lecture seule, une clé synthétique valide et les adaptateurs de la configuration locale. Il ne qualifie pas une reconstruction de l’image Docker. Les activations positives et les inventaires complets avant/après ont été testés séparément sur Auth et Firestore jetables. [Compose](ikbs-dt-r3-03-r1/compose.txt), [inventaires et démarrages](ikbs-dt-r3-03-r1/bootstrap.txt), [Chrome](ikbs-dt-r3-03-r1/chrome.txt) et [matrice BOOT01–BOOT24](IKBS-DT-R3-03-R1-MATRICE-QUALIFICATION.md).

L’identité du conteneur permanent, son heure de démarrage, les montages, le réseau, le volume, les PID, les ports, les réponses de santé et les flags 0/0 sont identiques après normalisation de l’ordre des montages renvoyé par Docker. Le conteneur jetable et ses ports ont été libérés. [Préflight](ikbs-dt-r3-03-r1/permanent-before) et [état final](ikbs-dt-r3-03-r1/permanent-after).

**Correction implémentée et qualifiée en environnement isolé, PASS AVEC RÉSERVE** sur l’instabilité transactionnelle documentée. **Aptitude à l’intégration** sous réserve de réception et d’autorisation distincte selon le [plan DT-R3-03-R1](IKBS-DT-R3-03-R1-PLAN-INTEGRATION.md). Correction permanente non intégrée. DT-R3-03 reste ouverte jusqu’à la preuve de démarrage permanent avec le Compose corrigé.
