# IKBS F03-A5 — Recette globale du paramétrage des cotisations

## Périmètre de la réception

La réception humaine R1 rapportée pour IKBS DEMO est de **7/7**, sans observation. Les **6 contrôles humains A4e NOT_VERIFIED** gardent ce statut. Les essais techniques de cette mission emploient uniquement des organisations et comptes synthétiques.

Les états effectivement testés proviennent des dépôts `client-ikbs` (branche master, `eeaac15e770ae2d7ddcc758c5e076d20582e325d`) et `API_IKBS` (branche master, `967e50bec200065847cdde7072cbf99d9d69ff60`). Les deux arbres étaient propres au préflight. Node 24.18.0, dépendances locales existantes, aucune installation. Les deux livrables et les preuves sont dans le dépôt frontend. La mission a utilisé les rapports F01/F02, les décisions A0, les preuves A1/A2/A3a/A3b/R2/R3 ainsi que les recettes A4a à A4e et R1. Les règles effectivement intégrées, notamment les dates civiles, le verrou financier et les politiques de publication, restent la référence.

## Environnement

Copies jetables isolées pour Fastify, Next.js et le navigateur. Projet fictif `demo-ikbs-l1a`, Auth 19098 et Firestore 18082, auxiliaires 19152/19153, API 18471 et Next.js 18472. Le lanceur inspecte les ports, utilise un HOME temporaire et n’importe aucune donnée. Le profil local limite les communications IP des services, de la fixture et de l’inventaire à la boucle locale. Chrome utilise son profil jetable et les destinations locales de recette. Les deux bootstraps sont désactivés dans les processus qualifiés. Uniquement les services jetables pour les mutations.

Avant les essais, HTTP 200 pour l’API permanente sur IPv4 3000 et le frontend permanent sur IPv6 3000. Conteneur API démarré le 10 décembre à 20:54:21 UTC, super-admin et organisation à 0. Émulateurs permanents PID Auth 9585 sur 19099 et Firestore 9670 sur 18081. Aucune lecture métier permanente. Les preuves distinguent le confinement des services et l’inventaire des données synthétiques.

## Réserves et dettes

| Dette | Origine et preuve | Impact, priorité et traitement |
|---|---|---|
| DT-R3-01 | CLI de migration. `--dry-run` refusé avec EPERM au lancement de `ps` sous confinement, démontré par R3 sur candidat et référence. | ACCEPTED_BASELINE_FAILURE selon Q15 dans ce périmètre. Non bloquante pour l’existant. Requalifier la CLI séparément avant une migration. Priorité moyenne. |
| DT-R3-02 | Firestore Emulator. Fermeture transactionnelle intermittente en affectation RBAC et préparation concurrente de commissions. R3 a obtenu 18/20 et 19/20 sans violation observée. | Priorité haute avant génération. Conserver les inventaires et vérifier contention, rollback et retries dans une mission distincte. Le comparatif R3 ne garantit pas une stabilité absolue. |
| DT-R3-03 | Les valeurs 0 du conteneur actif résultent du lancement avec override temporaire. | Priorité haute avant recréation de l’API. Fixer un profil durable validé pour le service de recette. Aucun changement de Compose en A5. |
| DT-A4E-01 | Test Chrome HTTPS historique. Délais maximaux en R1 et sur sa référence. | Réserve sur l’e2e historique, distinct du parcours métier Fastify/Next. Priorité moyenne. Diagnostiquer le test dans une mission propre à l’authentification. |
| DT-A4E-02 | Après réouverture, le résolveur des membres consulte 20 fiches maximum et réutilise celles déjà sélectionnées. Aucun lookup UUID minimal par lot via API. | Priorité moyenne pour qualifier des grands annuaires. Proposer un contrat minimal protégé, documenté dans la transition B0. Un libellé manquant ne change pas l’identifiant ou le ciblage enregistré. |
| AFF19 | Statut SUSPENDED existant lisible dans les preuves A4b-Q1. La transition ACTIVE → SUSPENDED n’est pas permise par le PATCH F01. | NOT_VERIFIED pour cette transition. Ne pas l’inventer. Priorité métier à arbitrer avant de prendre des décisions d’éligibilité historique. |
| DET03 | Historique global par catégorie absent, consultation individuelle disponible. A4b-Q1 BLOCKED pour ce seul écran. | Non bloquant pour les affectations actuelles. Qualification d’une requête historique bornée nécessaire si B0 en dépend. Priorité à arbitrer. |
| F03-B0/B1 | Pas de date d’entrée métier prouvée ni de journal complet des statuts membres. Le port d’obligations futures répond encore ABSENT par défaut. | Bloquant pour une génération avec garanties historiques. Pas de blocage artificiel de la phase A. Priorité haute avant toute génération. |

Le document [Contrats et éligibilité B0](IKBS-F03-B0-PREFLIGHT-CONTRATS-ET-ELIGIBILITE.md) établit les données disponibles et les arbitrages restant à prendre. Il ne lance aucune phase B.

## Suites et preuves techniques

| Contrôle | Résultat |
|---|---|
| Backend mémoire | 281 PASS, 0 échec, 23 ignorés selon le profil. |
| Backend sur émulateurs | 341 PASS, 1 échec, 0 ignoré. Le seul échec est la CLI historique, même test et même message qu’en R3. ACCEPTED_BASELINE_FAILURE selon Q15. |
| Frontend | 31 PASS, 0 échec, 1 ignoré sans option Chrome HTTPS. Exécution HTTPS séparée. |
| Types, lint, builds | TypeScript sources et tests backend, TypeScript frontend, ESLint ciblé, builds TypeScript backend et Next.js webpack PASS. Le premier lint backend a échoué lors de la préparation de la copie, qui omettait `tsconfig.eslint.json`. La copie a été complétée et le lint relancé sans changement du dépôt. |
| Chrome A4d | PASS, configurations, calendrier, tarification, reprise, RBAC et inventaire. |
| Chrome A4e | PASS, quatre modes, page vide avec continuation, publication, révisions, cycle de vie, ponctuelle, avertissement échantillonné, double confirmation, relance GET, isolation et permissions. |
| Chrome R1 | 27/27 PASS. Résolution des catégories, échéance sauvegardée et publication HTTP 201. LIB08 reste une injection HTTP 404 de recette. |
| Contrôle Git | `git diff --check` et vérification inverse du patch R2 réussis. SHA-256 du patch identique à R3, `4ddbe7ba770ce39111ff4fb684e453973bf155de4fd30ca185c63a3d0c3fd83e`. |

Versions relevées. Fastify 5.12.1, Firebase Admin 14.3.0, Vitest 4.1.11, TypeScript backend 5.9.3 et Next.js 16.3.5.

### Habilitations et ergonomie

Les preuves techniques A4e rejouées couvrent lecteur, gestionnaire sans publication, publication sans aperçu, contrôle lifecycle distinct, catalogue interdit, isolation, changement d’organisation et session fermée. Les scénarios backend vérifient la réautorisation transactionnelle, le CSRF, les versions et l’isolation; le rejet inter-organisation est comparé à un inventaire en émulateur. La recette A4e observe un seul POST malgré la double confirmation et une relance GET après un échec de lecture. Les lectures obsolètes et la reprise sont corroborées par la recette A4d et les vérifications du client `no-store` et des signaux d’annulation. Les preuves R1 et la capture étroite A4e documentent l’ergonomie et les libellés. **Ces éléments techniques n’attribuent aucun PASS aux six contrôles humains non exécutés.**

### Architecture et intégrité

Les preuves R2/R3 conservent l’algorithme d’exclusion UTC, les contrôles de concurrence et le rollback. L’empreinte du patch intégré est identique. La suite backend A5 rejoue les tests qu’elle contient déjà, sans campagne dédiée supplémentaire. Elle observe HTTP 201 après 500 et 10 000 réservations provisionnées, une garde de 36 octets JSON au volume maximal, et les chemins bornés d’accès. Les mesures instrumentent les appels dans l’émulateur. Contrairement à une mesure de facturation, elles ne décrivent pas le coût réel des index. Le rollback simulé et l’inventaire backend suivent les documents de configuration, de révision, de fenêtre, d’événement, de réservation et les gardes. Le scénario UTC Kiritimati / GMT−12 et les refus de chevauchement font partie de la suite.

## Parcours transversal exécuté

Chrome se connecte à Next.js et effectue les appels à Fastify via le relais local. Dans une même association synthétique, le scénario modifie et relit les paramètres, crée et renomme une catégorie, affecte une fiche, remplace puis retire sa catégorie et relit les événements. Il crée deux commissions avec une fiche commune et contrôle sa déduplication. Une deuxième fiche est désactivée par la transition autorisée. Sa référence reste sélectionnable et son admissibilité actuelle est fausse. Le premier essai avait été refusé en HTTP 403 sur le statut membre. La fixture utilisait le rôle d’organisation sans l’octroi `members.lifecycle`. Le rejeu ajoute cette permission à la seule identité synthétique. Le refus initial est conservé dans les preuves.

Les sept périodicités sont publiées via des types distincts. Chaque cas crée un brouillon, enregistre des règles et un ciblage, consulte l’aperçu, valide, lit le calendrier, publie et vérifie la fenêtre. La fiche mensuelle est ouverte dans l’interface Chrome et capturée. Les interactions UI de publication et de cycle de vie sont rejouées par les scénarios A4e et R1. Les sept variantes n’ont pas chacune été saisies dans le formulaire Chrome.

| Périodicité | Échéance | Tarif | Ciblage | Publication |
|---|---|---|---|---|
| DAILY | 0 jour après le début | FIXED | Tous | HTTP 201 |
| WEEKLY | Jour ISO 7 | FREE facultatif | Individuel | HTTP 201 |
| MONTHLY | Jour 31 avec ajustement | BY_CATEGORY | Catégories | HTTP 201 |
| QUARTERLY | Jour 31 du troisième mois | FIXED | Commissions | HTTP 201 |
| SEMI_ANNUAL | Fin de période effective | FIXED | Tous | HTTP 201 |
| ANNUAL | Jour 31 du douzième mois | FIXED | Tous | HTTP 201 |
| ONE_TIME | 7 jours après le début | FIXED | Tous | HTTP 201 |

Dans le scénario, les 60 documents initiaux et les 168 finaux ont été inventoriés indépendamment. Les différences concernent les paramètres et leurs événements/gardes, membres, catégories, affectations, commissions/participations, types, configurations, révisions, fenêtres, événements et gardes de publication, compteurs, sessions et limites de connexion. Aucune écriture d’obligation, paiement, allocation ou reçu relevée. La devise XOF est verrouillée après publication monétaire et le changement EUR est refusé. La suite backend couvre séparément FREE avant verrou financier. La [capture](ikbs-f03-a5/a5-transversal.png), [l’inventaire et les périodes](ikbs-f03-a5/a5-transversal.json) et [le premier refus](ikbs-f03-a5/transversal-premier.txt) constituent les preuves.

## Matrice de clôture

| ID | Verdict | Preuve et origine | Limite ou caractère bloquant |
|---|---|---|---|
| A5-ORG | PASS | A5 daté, modification/relecture des paramètres, refus version et verrou, deuxième organisation indépendante. A4a réutilisé pour l’interface. | Aucun blocage du paramétrage. |
| A5-CAT | PASS | A5 création et renommage, archive refusée pendant usage. A4b pour composants UI. | Le contrat d’historique par catégorie reste limité. |
| A5-AFF | PASS | A5 affectation, remplacement, retrait et trois événements relus. A4b-Q1 réutilisé. | AFF19 NOT_VERIFIED et DET03 BLOCKED au niveau de leurs scénarios historiques. |
| A5-COM | PASS | A5 deux commissions, membre commun et déduplication. Suite intégrée et F02 pour archivage et habilitations. | L’appartenance actuelle ne prouve pas l’état historique. |
| A5-TYP | PASS | A5 création, édition et rejet d’un libellé dupliqué. A4c-Q1 et tests backend pour unicité du code et archivage. | Les archives demeurent terminales. |
| A5-PER | PASS | 7/7 publications via API Fastify exercée dans le navigateur, trace civile et tarifaire relue. | Une seule fiche ouverte en UI dans ce scénario, complétée par A4d/A4e. |
| A5-CAL | PASS | A5 calendrier des sept cas, null pour les fins ouvertes, borne exclusive relue. A4d, tests calendrier et R2 pour ISO, fin de mois, bissextile et limites des périodes. | Le calendrier ne crée ni échéances ni prorata. |
| A5-ECH | PASS | A5 trois variantes, délais nul et positif. R1 rejoué pour absences, incompatibilités et conservation des règles. | Le backend garde le dernier mot. |
| A5-TAR | PASS | A5 FIXED, BY_CATEGORY et FREE. A4e/backend rejoués pour avertissements, unités mineures, références et monnaie. | Échantillon courant non exhaustif. |
| A5-TGT | PASS | A5 quatre modes et admissibilité actuelle. A4e/R1 rejoués pour listes, libellés, pagination et références indisponibles. | DT-A4E-02 pour les fiches au-delà de la page d’annuaire. |
| A5-PUB | PASS | A5 HTTP 201; A4e et backend rejoués pour affichage programmé, confirmation et refus de rétroactivité, d’incomplétude et de chevauchement. | Aucune publication sur IKBS DEMO. |
| A5-REV | PASS | A4e rejoué pour changement de montant, immuabilité et frontière future; backend pour coexistence des versions et règles de ciblage. | Sélection d’une occurrence chevauchant deux périodes nominales après changement de fuseau à traiter en B0. |
| A5-WIN | PASS | A5 lecture de fenêtres. R2/R3 et suite A5 pour historique, concurrence, 501e/10 001e publication et exclusion UTC. | Mesures émulateur uniquement. |
| A5-LIF | PASS | A4e rejoué pour cessation, réactivation et archivage; backend pour refus prématuré et terminalité. | Réactivation sans rattrapage. |
| A5-ONE | PASS | ONE_TIME A5 et reprogrammation avant effet rejouée en A4e. Clé ponctuelle vérifiée par les tests du calendrier. | Aucune obligation ponctuelle. |
| A5-REC | PASS | A4e et backend rejoués, commande manuelle, frontière et idempotence. | Compteurs limités au type dans les réponses. |
| A5-SEC | PASS | Six profils et deux organisations dans le rejeu A4e. Tests backend de CSRF, accès, versions et réautorisation. | Les six contrôles humains restent NOT_VERIFIED. |
| A5-INT | PASS | Inventaire différentiel A5 et scénarios backend transactionnels rejoués. | Périmètre synthétique uniquement. |
| A5-FE | PASS | A4d/A4e/R1 rejoués, saisies, conflits, annulations, double soumission et relance GET seule. | DT-A4E-02 et réserves historiques maintenues. |
| A5-REG | PASS / ACCEPTED_BASELINE_FAILURE | Chrome avec Fastify, suite mémoire, frontend et builds réussis. Suite émulateurs 341 PASS et la CLI historique acceptée séparément. | Le Chrome HTTPS seul a réussi en A5, après les délais dépassés conservés en R1. Une exécution favorable ne clôt pas la dette. |
| A5-B0 | PASS documentaire | Contrats, limites historiques, port et décisions dans le document de transition. | Pas de génération autorisée. Arbitrages historiques à recevoir avant conception de la génération. |

## État final et verdict

API permanente et frontend permanent HTTP 200 avant et après. Identifiant et date de démarrage de l’API, PID d’émulateurs et ports permanents identiques, deux bootstraps à 0. Aucun changement Compose ni code applicatif. Les ports de recette ont été libérés. La comparaison permanente couvre l’état des services uniquement. L’inventaire réalisé correspond aux données jetables.

**A5 PASS AVEC RÉSERVES.** Le paramétrage est cohérent sur le parcours qualifié. Les dettes historiques, les six validations humaines ouvertes et les limites documentaires de B0 restent soumises à réception. Aucun travail de phase B n’est engagé.
