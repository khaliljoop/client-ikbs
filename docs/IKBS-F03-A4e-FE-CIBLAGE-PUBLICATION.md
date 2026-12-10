# IKBS F03-A4e-FE — Ciblage, publication et cycle de vie

## Périmètre

L’espace **Cotisations → Configurations** utilise les routes existantes `/espace/[organizationCode]/cotisations/configurations`, `/nouvelle` et `/[configurationId]`. Le parcours de brouillon acquiert des étapes de ciblage et de publication. La fiche publiée distingue l’état administratif, l’état d’application Fastify, les révisions immuables et les fenêtres civiles. La liste conserve sa recherche et ses filtres. Le DTO de liste fournit le statut administratif et la référence du type. Les états d’application, périodicités et révisions restent dans le détail, sans lecture par ligne.

Préflight effectué sur le frontend propre et le backend intégré R3. Les changements préexistants du backend ont été conservés. Le conteneur permanent est resté actif, avec le même démarrage et les deux bootstraps à 0. Les routes, schémas, DTO, services et politiques de l’API active priment sur les exemples des dossiers A4d et A3b.

## Contrats utilisés

Préfixe `/api/v1/organizations/{organizationId}/contribution-configurations/{configurationId}`. Le paramètre est l’UUID d’organisation issu de la session.

| Route | Corps ou paramètres | Utilisation |
|---|---|---|
| PUT `/targeting` | `version, draftVersion, targeting` | Remplacement explicite d’un mode et de ses 1 à 100 UUID uniques. `ALL_MEMBERS` ne transmet aucun tableau. |
| GET `/targeting-preview` | `limit, before` opaque | Éligibilité actuelle, catégories, anomalies et continuation, y compris sur une page vide. |
| POST `/publications` | `version, draftVersion`, et `reprogram: true` pour une ponctuelle programmée | Confirmation, HTTP 201, état résultant, avertissements et couverture partielle. |
| POST `/revision-draft` | `version` | Ouvre un brouillon distinct. Les champs généraux et la fréquence restent en lecture seule pour une révision. |
| GET `/revisions`, GET `/application-windows` | `limit, before` numérique | Pages de 20, état d’application fourni par le serveur, dates civiles figées. |
| POST `/cessation` | `version, date` civile | Frontière de cessation exclusive. |
| POST `/reactivation` | `version, draftVersion` | Crée une fenêtre future sans rattrapage. |
| POST `/published-archive` | `version` | Archive terminale après fenêtre terminée, interrompue ou annulée, sous réserve de validation backend. |
| POST `/reconciliation` | Aucun | Action explicite. Compteurs exacts du type à l’instant de la réponse et statut renvoyé par Fastify. |

Les routes A4d de métadonnées, règles, archivage de brouillon, validation et calendrier restent utilisées. Lors d’une validation de brouillon de révision, l’API retourne le marqueur administratif `CONTRIBUTION_CONFIGURATION_NOT_DRAFT`. Le contrôle de publication traite ce marqueur comme le service backend lorsque `draft.editing` est confirmé. Toute autre erreur reste bloquante. Les dates d’effet et les chevauchements sont évalués côté serveur.

## Habilitations, versions et interface

Les lectures exigent `organization.read` et `contributions.configurations.read`. L’édition ajoute `manage`, l’aperçu ajoute `targeting.preview`, la publication combine `manage` et `publish`, et les mutations de cycle de vie combinent `manage` et `lifecycle`. Les catalogues des catégories et commissions gardent leurs propres permissions. Le catalogue des fiches membres utilise `organization.read` et la route d’annuaire avec les UUID métier. Les fiches archivées sont exclues de la sélection. Les fiches inactives ou suspendues peuvent être référencées selon le contrat et sont évaluées par l’aperçu. Une référence historique est conservée par UUID avec consultation à la demande du code/libellé des catégories ou commissions lorsque le catalogue est autorisé.

Le formulaire réutilise le stepper, `ReferencePicker`, `ConfirmModal`, `Button`, le toast, `ConfigurationChecks` et le client session/CSRF. `TargetingFields` et `PublicationHistory` complètent l’éditeur. Les données privées restent transitoires, avec annulation des lectures au démontage et invalidation lors d’un changement d’organisation, de capacités, de session ou de version du brouillon. Le verrou de soumission couvre les mutations en série. Après un conflit, la relecture explicite conserve les champs édités. Après une mutation réussie, l’historique se relit séparément et les contrôles permettent de relancer seulement un GET. Les codes d’erreur du backend sont traduits dans `presentation.ts`. Les avertissements de tarif restent possibles à la publication et indiquent le caractère partiel de l’échantillon.

## Recette humaine

Depuis le frontend, lancer `bash tests/contribution-publications-browser/run.sh --manual`. Le lanceur copie les sources dans un répertoire temporaire, démarre Next.js et Fastify localement et confine les deux émulateurs jetables au projet `demo-ikbs-l1a`. Les comptes `admin`, `reader`, `editor`, `publisher`, `lifecycle` et `denied` sont générés dans le fichier protégé `fixtures.json` du répertoire affiché. Le catalogue principal est `http://127.0.0.1:18472/espace/A4400001/cotisations/configurations`. La santé Fastify est sur `http://127.0.0.1:18471/health`.

1. Se connecter comme admin, créer un brouillon mensuel et renseigner calendrier et tarification.
2. Créer au besoin une fiche membre et une commission synthétiques depuis les espaces correspondants. Tester les quatre modes, retirer une référence et vérifier la reprise du brouillon.
3. Enregistrer le ciblage, ouvrir son aperçu, vérifier les règles et le calendrier puis confirmer la publication. Vérifier la révision et la fenêtre.
4. Préparer une révision future, vérifier que sa fréquence est verrouillée, changer le tarif et publier. Relire l’ancienne révision.
5. Programmer une cessation. Le fixture utilise le 15 janvier 2027 à midi UTC au départ. Le fichier `clock.txt` du répertoire jetable permet de fournir une date ISO UTC pour Fastify en recette. Avancer au-delà de la cessation, actualiser l’état, préparer la réactivation, puis vérifier l’archivage après expiration.
6. Vérifier les actions visibles pour chaque profil. Une fiche archivée demeure en lecture seule et une ponctuelle effective ne peut plus être reprogrammée.

Pour arrêter, utiliser Ctrl+C dans le terminal du lanceur. Le piège d’arrêt termine ses processus et efface le fichier d’identifiants. Le dossier temporaire affiché peut ensuite être supprimé après récupération éventuelle des captures et des journaux expurgés. Aucune donnée permanente n’est nécessaire.

## Résultats exécutés

- **Chrome avec Fastify et les deux émulateurs**. Les quatre modes sont enregistrés via l’UI. Un aperçu commission vide permet de passer à la page suivante grâce au curseur opaque. Un aperçu individuel affiche l’admissibilité d’une fiche. Le scénario mensuel effectue une publication, une révision future et toutes les transitions autorisées. Premier tarif et première révision relus après la révision. Le scénario ponctuel vérifie le remplacement de la fenêtre avant effet puis l’absence de l’action après effet.
- **Refus et robustesse**. Conflit de version réel provoqué après validation et avant publication. Relecture explicite puis réussite. Double confirmation et premier GET d’historique interrompu après succès, suivis d’une relance de lecture. Un seul POST de publication observé. Avertissement partiel par catégorie testé sans bloquer la publication.
- **RBAC et isolation**. Contrôle des six comptes synthétiques, de la lecture seule, du gestionnaire sans publication, de la publication effective sans droit d’aperçu, du cycle de vie et du catalogue commissions protégé. Changement d’organisation, tentative de lecture hors périmètre et fin de session vérifiés.
- **Inventaire**. Passage de 81 à 133 documents synthétiques. Les différences correspondent aux configurations, révisions, fenêtres, réservations, événements, gardes, compteurs et verrous, ainsi qu’aux sessions et limites d’authentification. Aucun changement de collection d’obligations, paiements, allocations ou reçus. L’archivage conserve l’historique.
- **Non-régression A4d**. Recette Chrome existante réussie avec le nouvel ordre des étapes et les mêmes contrôles de reprise, lecture seule, validation, calendrier, tarification, changements d’organisation et inventaire.
- **Contrôles statiques et automatisés**. TypeScript, ESLint ciblé sans avertissement, build Next.js webpack dans une copie isolée, `git diff --check`. La commande `node --test tests/*.test.mjs` donne 31 réussites et 1 scénario Chrome HTTPS conditionnel ignoré sans variable dédiée. Lancé séparément, ce scénario historique a d’abord échoué sur le sélecteur multi-organisation. Il a réussi sur la référence et au rejeu du candidat en copies préparées de la même façon. La cause de l’échec initial reste indéterminée. Les trois résultats sont conservés.
- **Mode manuel**. Démarrage vérifié, page de connexion HTTP 200, fichier d’identifiants synthétiques en mode 600, retrait à l’arrêt et ports jetables libérés.

L’isolement couvre les processus Fastify, Next.js, émulateurs et inventaire avec le profil réseau de la recette. Le navigateur utilise un profil jetable et des destinations locales, avec résolution externe désactivée dans son lancement. L’inventaire porte sur les données des émulateurs jetables. Les données permanentes et les services du backend hors recette n’ont pas été sollicités par les scénarios authentifiés.

## Matrice de réception

| Domaine | Verdict |
|---|---|
| Préflight | PASS |
| Compatibilité des contrats | PASS |
| Ciblage des quatre modes | PASS |
| Aperçu et pagination | PASS |
| Anomalies tarifaires | PASS |
| Publication initiale | PASS |
| Publication programmée | PASS |
| Révisions | PASS |
| Fenêtres d’application | PASS |
| Cessation | PASS |
| Réactivation | PASS |
| Archivage | PASS |
| Réconciliation | PASS |
| Cotisations ponctuelles | PASS |
| RBAC | PASS |
| Gestion des erreurs | PASS |
| Intégrité transactionnelle observée | PASS |
| Non-régression | PASS |
| TypeScript | PASS |
| ESLint | PASS |
| Build | PASS |
| Chrome | PASS |
| Recette humaine disponible | PASS |
| Confinement des données | PASS |

Les fichiers modifiés, les sorties expurgées, les captures et l’inventaire sont dans [le dossier de preuves](ikbs-f03-a4e-fe/README.md). Les limites historiques R3 restent rattachées au backend. Les codes de refus d’obligations futures sont traduits. Leur intégration métier n’est pas vérifiable depuis une interface dont le backend transitoire ne génère pas d’obligations.
