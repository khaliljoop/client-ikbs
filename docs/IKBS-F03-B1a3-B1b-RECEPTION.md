# IKBS — Réception partielle F03-B1a-3 à B1b

13 décembre 2026. Les corrections qualifiées ci-dessous sont intégrées dans DEV. La réception utilisateur reste ouverte.

| Point | Verdict | État |
| --- | --- | --- |
| CP1 · Publication, approbation et fondateur | BLOCKED | Index de lecture des fenêtres créé et vérifié. Nouvelle publication DEV réservée au responsable. Les sept index sont READY. Le brouillon porte une date d’effet passée. Les quatre combinaisons date et fuseau sont couvertes en HTTP isolé. Alias atomique et message du fondateur livrés. Approbation authentifiée dans DEV et réception SMTP NOT_VERIFIED. |
| CP2 · Membres et accès | BLOCKED | Création sans e-mail, dates d’adhésion et financière distinctes, régularisation individuelle et groupée, activation sans e-mail et changement de mot de passe intégrés. L’adresse de connexion vérifiée est intégrée. La photo reste ouverte. |
| CP3 · Performances | BLOCKED | Mesures publiques et GET privés réalisées. Mesure de connexion, ventilation interne serveur et TRI10 restent ouverts. Aucun gain attribué aux changements de cette livraison. |
| CP4 · Historique et éligibilité | BLOCKED | Suspension motivée et réactivation livrées. Le service d’éligibilité indépendant et l’observation historique initiale sont testés. Raccordement du statut, des catégories et des participations ciblées. Corrections et qualification transactionnelle exhaustive restent ouvertes. |

## Publication

Trois requêtes DEV ont échoué en HTTP 500 après 5,9 à 6,1 s avec gRPC `9 FAILED_PRECONDITION`. Firestore requiert l’index de collection `publication_windows` avec `configurationId ASC` et `sequence DESC`, déjà décrit dans `firestore.indexes.json`. La lecture échoue avant les écritures. Aucune quatrième publication n’a été tentée et l’historique privé DEV reste NOT_VERIFIED. La correction renvoie 503 et `CONTRIBUTION_PUBLICATION_INDEX_REQUIRED` pour ce refus établi. Un incident réseau conserve son état indéterminé. Le test ciblé relit un historique et des fenêtres vides après le refus injecté.

Cet index a ensuite été créé sur autorisation ciblée et vérifié `READY`. La [relecture ciblée et l’inventaire](IKBS-INDEX-FIRESTORE-DEV.md) démontrent le succès de la requête initiale, une configuration `DRAFT` version 4 et zéro fenêtre, révision publiée ou événement. Les six autres index ont ensuite été créés et requalifiés. Le responsable effectuera la publication réelle après correction de la date d’effet.

## Intégration et qualification

- Backend. Adaptateur de mots de passe, projection d’alias de l’identité vérifiée, approbation et e-mail, route de publication, module membres et protection de la route personnelle. Tests ciblés dans `stored-passwords.test.ts`, `configurations.http.test.ts` et `directory.http.test.ts`.
- Frontend. `ConfigurationEditor.tsx` et `presentation.ts` pour l’erreur de publication, `members.ts`, `MemberDirectory.tsx`, `OwnContactForm.tsx` et `MemberStatusActions.tsx` pour les contacts et le statut.
- Backend mémoire PASS · 318 réussis, 23 ignorés. Vérification finale de l’adaptateur de mots de passe sur store mémoire · 5 réussis. Le test fondateur couvre la collision d’alias et la préservation d’un mot de passe existant lors d’un renvoi. Envoi SMTP et parcours complet FIRESTORE_PASSWORD cloud NOT_VERIFIED.
- Émulateurs jetables PASS · 47 tests ciblés sur les membres, les configurations et les demandes. Références R2 · 316 tests mémoire et 377 tests émulateurs réussis, avec l’échec historique CLI. Suite émulateurs complète et Chrome NOT_VERIFIED pour cette livraison. DT-R3-01 et DT-R3-02 restent ouverts.
- Frontend PASS · 31 tests réussis, 1 ignoré, TypeScript, lint ciblé et build Webpack. Le lint ciblé couvre les fichiers de cette livraison. Les trois erreurs frontend historiques restent au registre.
- Backend PASS · build actif, TypeScript tests et lint ciblé. Commandes principales `npm run build`, `tsc --noEmit -p tsconfig.test.json`, `eslint <fichiers modifiés>`, `bash docs/ikbs-f03-b1a-1/memory.sh` et `emulators.sh` avec les trois suites HTTP ciblées. Frontend `tsc --noEmit --incremental false`, `node --test tests/*.test.mjs`, ESLint ciblé et build Webpack.
- DEV PASS pour les sondes de disponibilité. Après compilation, seul `api` a été relancé avec le profil Compose Firestore Password. Fastify `/health` et la liste publique directe et via Next.js répondent 200. La page de demande publique répond 200 et l’administration anonyme redirige en 307. Les trois indicateurs de bootstrap effectifs valent 0. Aucun index cloud, envoi SMTP ou écriture volontaire dans les données DEV pendant la qualification.

## Recette humaine

Sur <http://localhost:3000>, utiliser uniquement un compte et des données autorisés. Dans [Demandes](http://localhost:3000/dash/demandes), laisser vides la date et le fuseau, puis vérifier l’alias sur la fiche du fondateur et les instructions du courriel. Pour un fondateur doté d’un mot de passe, vérifier que l’e-mail renvoie à la connexion. Dans Membres, ouvrir la fiche puis vérifier la suspension motivée, la réactivation et l’historique. Dans Mon profil, modifier le téléphone ou l’adresse et vérifier que les autres champs demeurent protégés. Dans Cotisations, consulter l’historique et choisir une date d’effet admissible avant de rejouer une publication. Pour le parcours d’invitation, créer une fiche sans e-mail, ouvrir sa fiche et cliquer sur « Inviter ce membre ». Saisir une adresse autorisée et vérifier que le lien d’activation permet ensuite la connexion par le username réservé. Le tableau de clôture reflète la création manuelle avec date effective, l’activation sans e-mail et la couverture actuelle du calcul.

| Contrôle | Verdict humain PASS / FAIL / BLOCKED / NOT_VERIFIED | Remarque |
| --- | --- | --- |
| Approbation sans date ni fuseau | | |
| Alias et e-mail du fondateur | | |
| Contacts personnels et champs protégés | | |
| Publication et historique | | |
| Suspension, réactivation et historique | | |
| Création sans e-mail et invitation avec saisie | | |
| Date effective, régularisation et activation sans e-mail | | |
| Performances et éligibilité | | |

**Remarques globales**

…

Voir les [mesures](IKBS-PERFORMANCES-FIRESTORE.md), le [contrat dates](IKBS-MEMBRES-DATES-ADHESION-COTISATIONS.md), la [proposition d’activation](IKBS-AUTH-ACTIVATION-SANS-EMAIL.md), les [contrats d’éligibilité](IKBS-F03-B1b-CONTRATS-ELIGIBILITE.md) et le [registre OBS01 à OBS20](IKBS-SUIVI-FONCTIONNEL.md). B1c reste fermé.

## Poursuite autorisée le 13 décembre

- **Index ciblé PASS.** La session opérateur a créé un unique index. La base Native `apiikbs/(default)` a confirmé son état `READY`. La requête exacte retourne une liste vide. Aucun autre index créé et aucune publication réelle exécutée.
- **CP2, création et invitation sans e-mail initial PASS en HTTP isolé.** Le champ e-mail est omis en persistance et représenté par `null` dans le DTO privé. Lors de la première invitation, Fastify valide l’adresse, applique le RBAC existant et enregistre le contact avec les opérations d’activation avant l’envoi. Une adresse déjà enregistrée est confirmée et une tentative d’utiliser une autre adresse est refusée. Le délai de renvoi existant reste appliqué. Web et mobile utilisent le même contrat `POST .../invitation`, sans corps pour un contact existant, ou avec `{ email }` si le contact est absent.
- **Vérifications CP2.** Cinq tests émulateurs réussis après correction des fixtures. La première tentative ciblait un port Auth refusé par le garde du scénario historique. La deuxième a mis en évidence une collision du nom synthétique entre les deux adaptateurs. Les deux causes ont été corrigées et le résultat final couvre le parcours `FIRESTORE_PASSWORD`, la connexion par e-mail et username, ainsi que le parcours Firebase historique. SMTP est simulé. Une panne SMTP d’approbation suivie de reprise fait partie du scénario.
- **Vérifications cumulatives.** Avant le changement CP2, la suite complète Firestore a compté 380 réussis et un échec du dry-run CLI de migration déjà identifié. Après le changement, la suite mémoire compte 318 réussis et 24 ignorés, dont le nouveau scénario émulateur. Frontend · 31 réussis et 1 ignoré, TypeScript et build Webpack. Lint ciblé réussi. Lint global frontend · 3 erreurs historiques et 16 avertissements.
- **Remise en service DEV PASS.** TypeScript et build backend réussis. Seul le service API a été relancé avec les fichiers Compose habituels. Les trois indicateurs effectifs de bootstrap sont à 0. Fastify et la liste publique via Next.js répondent 200. L’espace privé anonyme redirige en 307 et Fastify refuse la création anonyme en 401. Aucune donnée métier DEV n’a été créée, modifiée ou migrée.
- **Réserves ouvertes.** CP2 demeure BLOCKED sur la date effective et sa validation, les anciennes fiches, le parcours de mot de passe temporaire et le profil enrichi. CP3 reste ouvert sur les mesures authentifiées et TRI10. CP4 reste ouvert sur l’initialisation historique, les corrections et le moteur d’éligibilité. DT-R3-01 et DT-R3-02 restent ouvertes, cette dernière avant toute génération financière.

**Recette Chrome CP2 PASS.** Chrome headless avec son sandbox natif, Next.js et Fastify sur ports loopback dédiés, Firestore Emulator `demo-ikbs-l1a` et `FIRESTORE_PASSWORD`. Le scénario a créé la fiche depuis le formulaire sans adresse e-mail, ouvert son détail, saisi l’adresse dans « Inviter ce membre », consommé le lien capturé par le transport synthétique et vérifié la connexion par username puis `/members/me`. Les processus jetables et le profil Chrome ont été arrêtés ou nettoyés par le lanceur. SMTP réel et recette authentifiée sur DEV restent NOT_VERIFIED.

**CP4, régressions ciblées PASS.** Les tests HTTP des membres couvrent la suspension avec motif, le refus sans droit, la réactivation et le journal. Le scénario cumulatif des commissions vérifie que la participation devient non effective pendant la suspension, redevient effective après réactivation, et reste conservée en historique. Le scénario des fonctions confirme la conservation des mandats clôturés. Ces résultats ne qualifient ni la reconstruction d’un historique ancien ni les droits effectifs de toutes les combinaisons de statuts.

**Suite Firestore complète après intégration CP2 · 381 réussis, 1 échec.** L’unique échec est le dry-run historique du CLI `migrate-organization-calendars.ts` dans `settings-types.http.test.ts`. Le garde refuse la configuration, la cible ou l’opération dans le lanceur isolé. Le même refus est apparu avant et après le changement CP2. Les ports des émulateurs et services de recette jetables ont été vérifiés libres après arrêt.

## Consolidation des index et des dates membres

| Contrôle | Implémentation | Qualification | Intégration DEV | Réception humaine | Réserve |
| --- | --- | --- | --- | --- | --- |
| Six index et requêtes | PASS | PASS | PASS | NOT_VERIFIED | Sept index READY au total. |
| Publication du brouillon historique | PASS pour la relecture | BLOCKED pour la publication | PASS pour les index | NOT_VERIFIED | Date d’effet du 13 janvier 2026 passée. |
| Création avec date effective | PASS | PASS | PASS | NOT_VERIFIED | Photo ouverte. |
| Régularisation individuelle | PASS | PASS en mémoire et Firestore Emulator | Voir relance ci-dessous | NOT_VERIFIED | Régularisation groupée encore ouverte. |
| Mot de passe temporaire et profil complet | BLOCKED | NOT_VERIFIED | NOT_VERIFIED | NOT_VERIFIED | Session restreinte, photo, e-mail vérifié et changement de mot de passe ouverts. |
| Mesures authentifiées et TRI10 | BLOCKED | NOT_VERIFIED | NOT_VERIFIED | NOT_VERIFIED | Mesures DEV sous session autorisée et recherche compatible avec les curseurs. |
| Historique et moteur B1b | BLOCKED | NOT_VERIFIED | NOT_VERIFIED | NOT_VERIFIED | Initialisation, corrections, HIS05, HIS08 et SEC08 ouverts. |

Les six index ciblés ont passé les requêtes bornées après propagation. Le brouillon demeure DRAFT version 4, sans fenêtre, publication ni événement. La date d’effet est passée au regard du calendrier de l’organisation. [Preuves et identifiants des index](IKBS-INDEX-FIRESTORE-DEV.md).

Le formulaire consomme GET /organizations/:id/members/creation-defaults, protégé par members.write. La création manuelle exige contributionStartDate et accepte l’omission de joinedOn. Les clients Web et Mobile envoient des dates civiles YYYY-MM-DD. Fastify calcule le préremplissage dans le fuseau de l’organisation. Sans fuseau, il renvoie null et conserve la saisie comme déclaration en attente. La borne conserve date, fuseau, provenance, auteur, instant et version. Les dates passée et future sont admises. Une date antérieure à l’adhésion renseignée est refusée. Aucune preuve historique ou dette n’est déduite.

La régularisation requiert organization.settings.manage et members.write. Le GET sur /organizations/:id/members/:memberId/contribution-start avec le paramètre date prépare l’aperçu. Le PATCH sur la même route vérifie à nouveau les droits, la date, le fuseau et expectedUpdatedAt. Une date manquante peut être ajoutée et une déclaration en attente peut être validée à la même date. La déclaration d’origine est conservée. Aucune régularisation réelle exécutée.

Qualification de la création · 318 tests mémoire et 24 ignorés, 381 tests Firestore et un échec historique du dry-run CLI, 31 tests frontend et un ignoré. La première série a relevé des fixtures dépourvues du nouveau champ et une attente de DTO à actualiser. Le rejeu ciblé a réussi 5 tests, y compris FIRESTORE_PASSWORD. Chrome a vérifié le défaut serveur, la création sans date réelle ni e-mail, l’invitation synthétique et la connexion par username. TypeScript, builds et lint ciblé réussis. Réserves DT-R3-01 et DT-R3-02 maintenues.

### Recette utilisateur DEV

Depuis [l’application locale](http://localhost:3000), ouvrir Membres dans l’espace autorisé. Ajouter une fiche, contrôler la date effective préremplie et laisser la date réelle et l’e-mail vides. Pour une ancienne fiche, ouvrir le détail, saisir une date de début, examiner l’aperçu puis confirmer. Dans Cotisations → Configurations, relire le brouillon, choisir une date d’effet admissible et effectuer la publication sous responsabilité humaine.

| Contrôle | Verdict humain PASS / FAIL / BLOCKED / NOT_VERIFIED | Remarque individuelle |
| --- | --- | --- |
| Date effective préremplie dans le fuseau | | |
| Création sans date réelle, e-mail ni téléphone | | |
| Date de cotisation antérieure à l’adhésion refusée | | |
| Date saisie en attente quand le fuseau est absent | | |
| Régularisation individuelle avec aperçu et confirmation | | |
| Publication du brouillon à une date admissible | | |

**Remarques globales**

…

**Remise en service du lot régularisation PASS.** Chrome a vérifié une fiche ancienne sans adhésion connue, l’aperçu de la date, la confirmation et la relecture de la borne. Les tests HTTP ciblés mémoire et Firestore ont vérifié les refus sans droit, les versions périmées, les écarts de fuseau et la preuve d’origine conservée. Le build backend a précédé la relance ciblée du conteneur Fastify. Les trois indicateurs de bootstrap valent 0. Fastify /health et la liste publique via Next.js répondent 200. L’espace privé anonyme redirige en 307 et le défaut de création est protégé par un 401. Les processus jetables ont été arrêtés et leurs ports libérés. La suite mémoire finale conserve 318 réussis et 24 ignorés. La suite Firestore complète (381 réussis, 1 échec CLI historique) a été exécutée après la création avec dates. Après ajout de la régularisation, seules les suites Firestore ciblées et Chrome ont été rejouées.

## Finalisation partielle des travaux restants

| Point | Implémentation | Qualification | DEV | Réception humaine |
| --- | --- | --- | --- | --- |
| CP1 · Index et brouillon historique | PASS | PASS en lecture seule | PASS | NOT_VERIFIED pour publier après correction de la date |
| CP2 · Activation sans e-mail et session restreinte | PASS | PASS HTTP, mémoire et Chrome jetable | PASS | NOT_VERIFIED |
| CP2 · Régularisation groupée | PASS | PASS HTTP et Chrome jetable | PASS | NOT_VERIFIED |
| CP2 · Changement personnel de mot de passe | PASS | PASS HTTP et Chrome Firestore Password | PASS | NOT_VERIFIED |
| CP2 · Photo et e-mail personnel vérifié | BLOCKED | NOT_VERIFIED | NOT_VERIFIED | NOT_VERIFIED |
| CP3 · Mesures authentifiées | PASS partiel | PASS pour neuf GET et huit mesures Fastify appariées | PASS en lecture seule | NOT_VERIFIED pour la connexion |
| CP3 · TRI10 | BLOCKED | NOT_VERIFIED | NOT_VERIFIED | NOT_VERIFIED |
| CP4 · Initialisation, corrections et B1b | BLOCKED | NOT_VERIFIED | NOT_VERIFIED | NOT_VERIFIED |

Dans une fiche active, l’opérateur habilité peut consulter l’état numérique et générer un secret temporaire après ressaisie de son propre mot de passe. La première connexion par username impose la page d’activation et Fastify refuse les accès métier. Le changement renouvelle la session. Le test mémoire couvre l’expiration et l’invalidation du secret précédent. La qualification Chrome a révélé dans un premier essai une soumission native avant hydratation. Le formulaire a été corrigé, la trace synthétique expurgée et le rejeu a réussi. Aucune donnée réelle n’a été utilisée pour ces scénarios.

Depuis le registre, le lot de régularisation filtre les fiches sans date ou en attente. L’aperçu propose une date commune et contrôle vingt fiches au maximum. La confirmation revérifie droits, fuseau et version dans une transaction par membre. L’identifiant d’opération permet de reprendre une confirmation et d’identifier les lignes déjà appliquées. La course de régularisation individuelle a montré qu’un changement de statut devait avancer l’horodatage même à horloge égale. Le test confirme le refus de la version périmée puis un seul succès parmi deux confirmations concurrentes.

Le backend et le frontend examinés ne proposent actuellement aucun pipeline sécurisé dédié au stockage des photos de membres. L’e-mail personnel n’a pas été ajouté à la mise à jour des contacts existante. Le parcours devra vérifier la possession de la nouvelle adresse et mettre à jour l’alias global avec ses contraintes d’unicité et de révocation des sessions. La [mesure authentifiée](IKBS-PERFORMANCES-FIRESTORE.md) distingue le total navigateur du traitement serveur, avec l’instrumentation actuelle. Cette photographie précède la livraison de l’observation historique et du moteur. Les contrôles restants sont repris dans la qualification de clôture. DT-R3-01 et DT-R3-02 restent ouverts. Cette dernière bloque toute génération financière.

### Complément de recette humaine

Dans [Mon espace](http://localhost:3000/espaces), sélectionner une organisation autorisée, ouvrir **Membres**, puis une fiche sans compte actif. Générer un secret temporaire, vérifier la première connexion et le remplacement obligatoire. Pour un lot financier, utiliser **Régulariser des dates** dans le registre. Pour le changement personnel, ouvrir **Mon profil** puis **Changer mon mot de passe**. Les mutations métier DEV relèvent de la recette du responsable.

| Contrôle | Verdict humain PASS / FAIL / BLOCKED / NOT_VERIFIED | Remarque individuelle |
| --- | --- | --- |
| Génération après confirmation administrateur | | |
| Première connexion sans e-mail et remplacement obligatoire | | |
| Régularisation groupée, aperçu et résultat par fiche | | |
| Changement personnel et session renouvelée | | |
| Fiabilité et temps des parcours privés | | |
| Publication à date corrigée | | |

**Remarques globales**

…

**Disponibilité DEV après le dernier lot PASS.** L’API a été compilée et relancée avec le profil Firestore Password. Les trois bootstraps effectifs valent 0. Santé Fastify, page d’activation et liste publique via Next.js répondent 200. Une navigation anonyme vers l’espace organisation répond 307. Aucune modification de document métier, publication ou migration effectuée sur Firebase réel.

## Reprise du profil et du moteur B1b

| Périmètre | Implémentation | Qualification | DEV | Réception humaine |
| --- | --- | --- | --- | --- |
| Ajout ou modification de l’adresse de connexion | PASS | PASS HTTP et Chrome avec transport synthétique | PASS | NOT_VERIFIED |
| Photo du membre | BLOCKED | NOT_VERIFIED | NOT_VERIFIED | NOT_VERIFIED |
| Service de décision B1b | PASS | PASS en mémoire, 14 scénarios | Sources backend | NOT_VERIFIED |
| Fournisseur de preuves persistées | Partiel, statut et catégorie | Voir qualification de clôture | Route présente en DEV, contrôle anonyme 401 | NOT_VERIFIED |
| Correction historique | BLOCKED | NOT_VERIFIED | NOT_VERIFIED | NOT_VERIFIED |

Dans **Mon profil**, l’adresse de connexion est distincte de l’adresse de contact de la fiche organisationnelle. La procédure vérifie le mot de passe actuel, puis la possession de la nouvelle adresse. Le code est lié au compte et à l’époque de sa session. Sa consommation, le changement d’alias, la suppression de l’ancien alias et la rotation d’époque partagent une seule transaction. Une adresse détenue par une autre identité laisse les deux comptes intacts. Les affiliations, le username et les adresses de contact des fiches organisationnelles ne sont pas écrasés. SMTP est configuré dans DEV. Aucune livraison réelle d’OTP n’a été exécutée pendant la qualification.

Le moteur B1b n’effectue ni lecture persistante par lui-même ni écriture. Il évalue les fenêtres, révisions, débuts effectifs, preuves transmises, ciblages et tarifs. La couverture historique persistée est partielle. [Contrat de décision et limites](IKBS-F03-B1b-CONTRATS-ELIGIBILITE.md).

| Contrôle de reprise | Verdict humain PASS / FAIL / BLOCKED / NOT_VERIFIED | Remarque individuelle |
| --- | --- | --- |
| Ajouter ou modifier l’adresse de connexion et recevoir le code | | |
| Vérifier les sessions renouvelées et la connexion par nouvel alias | | |
| Confirmer que les contacts des fiches organisationnelles restent distincts | | |
| Qualifier l’éligibilité lorsque les preuves historiques seront raccordées | | |

**Remarques globales**

…

### Observation historique initiale

Le détail d’une fiche sans historique validé propose une observation à un utilisateur qui possède members.lifecycle et organization.settings.manage. L’aperçu relit le statut et la version. La confirmation réévalue les droits et garde la version dans une transaction. Elle enregistre le premier événement INITIAL_OBSERVATION avec son auteur, sa justification et l’instant UTC du serveur. Un rejeu de la même observation restitue le résultat. Une opération concurrente ou une modification de la fiche invalide la confirmation précédente.

La couverture commence à l’observation. L’instant d’enregistrement de la fiche, sa date réelle d’adhésion et sa date financière conservent leurs valeurs. L’observation ne crée ni statut antérieur ni dette. Elle ne s’applique qu’aux fiches sans événement, une par une. La correction historique et l’ajout justifié de preuves antérieures restent ouverts.

| Contrôle de recette | Verdict humain PASS / FAIL / BLOCKED / NOT_VERIFIED | Remarque individuelle |
| --- | --- | --- |
| Prévisualisation d’une fiche sans événement et confirmation motivée | | |
| Couverture à l’instant du constat et périodes antérieures indéterminées | | |
| Fiche déjà couverte et confirmation périmée refusées | | |

**Remarques globales**

…

### Remise en service de l’observation et des lectures groupées

L’observation initiale a réussi dans Chrome sur Firestore Emulator. Le premier parcours a validé les assertions fonctionnelles puis rencontré une fermeture tardive lors du nettoyage du profil Chrome. Le profil a été supprimé et le rejeu a réussi avec nettoyage. Les tests HTTP mémoire et Firestore ont validé le refus sans droit, la révocation avant transaction, la concurrence et le rejeu idempotent. Le lot RBAC groupé a ensuite passé six tests Firestore ciblés sur les rôles, les affectations et les membres.

Fastify a été compilé et relancé avec Firestore Password. Les trois bootstraps effectifs sont à 0. Santé Fastify, activation Next.js et liste publique répondent 200. L’aperçu historique privé appelé sans session répond 401. Les tests frontend comptent 32 réussites et un ignoré. TypeScript, Webpack et lint ciblé passent. Le lint global conserve les trois erreurs historiques.

### Référence cumulative avant la clôture

La suite mémoire compte 334 réussites et 24 ignorés. La suite Firestore complète compte 397 réussites sur 398. L’unique échec reproduit est le dry-run CLI historique de migration du calendrier dans settings-types.http.test.ts. Les 14 cas du moteur pur figurent dans les deux suites. Les 32 tests frontend réussissent avec un test ignoré. Le lint backend des sources et des tests passe. Le lint backend global reste bloqué par la configuration du lint typé sur la sonde documentaire sonde-zones.mjs. Le lint global frontend conserve trois erreurs historiques. Les services jetables ont été arrêtés. Les statuts DT-R3-01 et DT-R3-02 restent ouverts.

## Qualification de clôture

**Verdict global BLOCKED.** La route de lecture B1b raccorde la borne financière, la date réelle d’adhésion, les journaux de statut et catégorie, les fenêtres et les révisions. La fiche sans compte ni e-mail reste évaluable. L’absence de couverture produit un résultat indéterminé. Les participations historiques, la correction autorisée et les interleavings complets HIS05, HIS08 et SEC08 restent à qualifier. DT-R3-01 et DT-R3-02 restent ouvertes. DT-R3-02 bloque toute génération financière.

### Résultats et intégration DEV

| Contrôle | Résultat |
| --- | --- |
| Mémoire backend | 335 réussis, 24 ignorés. Les 14 cas du moteur pur restent inclus. |
| Firestore, exécution complète | 394 réussis sur 399. Échecs sur l’affectation RBAC concurrente, l’observation initiale, la concurrence calendrier et archivage, l’archivage sans calendrier et le dry-run CLI. Le scénario HTTP B1b de preuve persistée est passé. |
| Firestore, rejeux ciblés | 64 réussis sur 65 sur les suites configurations, membres et paramètres. Le dry-run échoue encore. Le rejeu RBAC séparé passe. Les quatre autres échecs initiaux ne se sont pas reproduits. |
| Frontend | 32 réussis, 1 ignoré. TypeScript et build Webpack réussis. |
| Chrome jetable, FIRESTORE_PASSWORD | Activation, session restreinte, remplacement du mot de passe, vérification d’un alias et modification séparée du contact réussis. Premier lancement bloqué par Seatbelt imbriqué, rejeu avec le lanceur isolé réussi. Transport de code synthétique. |
| Lint backend | Global réussi. Configuration typée appliquée aux sources et tests TypeScript. Les scripts documentaires JavaScript conservent le lint JavaScript. |
| Lint frontend | Lint ciblé réussi. Le lint global conserve l’apostrophe JSX de `data-table-demo` et deux signalements de mise à jour d’état dans un effet dans `organisations/page.tsx` et `OrganizationManagement.tsx`. La refonte de ces effets reste distincte. |
| DEV | Backend compilé et seul service `api` relancé. `apiikbs`, `FIRESTORE_PASSWORD` et trois bootstraps à 0 confirmés dans le conteneur actif. Santé et page Organisations HTTP 200. Session anonyme et nouvelle route B1b HTTP 401. Aucune mutation métier DEV ni publication rejouée. |

Principales commandes. Côté backend, `npm run build`, ESLint, Vitest mémoire et `bash docs/ikbs-f03-b1a-1/emulators.sh <copie-isolée>` lancé depuis Next.js. Côté frontend, `node --test tests/*.test.mjs`, `tsc --noEmit`, lint ciblé et `next build --webpack`. La relance a utilisé `docker compose -f docker-compose.yml -f docker-compose.firestore-password.yml restart api`.

Le dry-run historique exige que `lsof` observe un unique port loopback, puis que `ps` confirme le jar, le projet fictif et le mode mono-projet strict. Une sonde séparée sous le même profil, pendant que l’émulateur écoutait, a confirmé l’écoute `127.0.0.1:18082` avec `lsof` et un refus `EPERM` au lancement de `/bin/ps`. La garde reste intacte. Le dry-run reste non qualifié et aucune migration n’a été exécutée. Les émulateurs et services jetables ont été arrêtés.

### Photo de membre

Inventaire par les API Google depuis le conteneur Fastify avec les droits existants. Projet DEV `apiikbs`, base `(default)`. La liste Cloud Storage est HTTP 200 et vide. Les noms `apiikbs.firebasestorage.app` et `apiikbs.appspot.com` répondent 404 sur la lecture de métadonnées. Le contrôle de facturation répond 403. La création d’un bucket et l’activation de la facturation restent soumises à arbitrage. [Conditions de facturation Firebase](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024?hl=en). [SDK Admin Storage](https://firebase.google.com/docs/storage/admin/start).

Proposition. Un port `ObjectStoragePort`, avec adaptateurs local privé et Cloud, sert la création, la fiche administrative et le profil via Fastify. Valider taille de 5 Mo, type réel et décodage JPEG, PNG ou WebP. Générer une clé opaque côté serveur par organisation. Contrôler l’accès avant lecture et remplacement. Publier la nouvelle référence seulement après validation, puis retirer l’ancien objet par une file de nettoyage vérifiée. Conserver l’avatar par défaut. Les fiches stockent une référence et aucune image Base64. La voie locale permet de qualifier l’isolation, la compensation des échecs et les orphelins avant activation du Cloud.

### Recette humaine consolidée

| Contrôle | Qualification technique | Verdict humain | Remarque |
| --- | --- | --- | --- |
| Activation sans e-mail, mot de passe temporaire et session restreinte | Parcours isolés livrés | NOT_VERIFIED | |
| Régularisation individuelle et groupée | Livraison précédente | NOT_VERIFIED | |
| Modifier le contact de la fiche et conserver l’alias de connexion | Chrome jetable PASS | NOT_VERIFIED | |
| Vérifier un nouvel alias et le renouvellement des sessions | Transport synthétique qualifié | NOT_VERIFIED | |
| Observation initiale et évaluation à la référence UTC | Couverture partielle | NOT_VERIFIED | |
| Participations historiques et correction auditée | BLOCKED | NOT_VERIFIED | |
| Photo et TRI10 | Arbitrages documentés | NOT_VERIFIED | |

Remarques globales à renseigner lors de la réception. B1c et B2a restent hors de cette clôture.

## Arbitrages OBS21 à OBS26

| Point | Implémentation | Qualification technique | DEV | Réception humaine |
| --- | --- | --- | --- | --- |
| OBS21 Astérisques | Libellés en ligne avec marque rouge dans le formulaire public | Chrome 390 px et 1280 px PASS | Formulaire relu par HTTP, cinq marques présentes | NOT_VERIFIED |
| OBS22 Username fondateur | Génération et réservation communes déjà présentes avec FIRESTORE_PASSWORD | Approbation, e-mail synthétique et fiche concordants, login par alias en majuscules et suffixe distinct du membre homonyme PASS sur émulateur. Connexion fondateur par username dans Chrome PASS. Concurrence exhaustive ouverte. | Code existant | NOT_VERIFIED |
| OBS23 Publication historique | Livré après acceptation AT01 | Voir qualification AT01 ci-dessous | Intégré | NOT_VERIFIED |
| OBS24 Accès numérique | Section administrative dédiée et motifs d’indisponibilité. Activation existante préservée. Récupération sans canal vérifié ouverte. | Activation sans e-mail, secret temporaire, session restreinte et remplacement obligatoire Chrome PASS | Route de capacité HTTP 401 sans session. Droits effectifs et fiche du responsable à qualifier. | NOT_VERIFIED |
| OBS25 Photo | DEFERRED par décision humaine. Avatar générique. | TypeScript et lint ciblé | Pas de téléversement prévu pour B1b | NOT_VERIFIED |
| OBS26 Logo | DEFERRED par décision humaine. La saisie d’URL est retirée. | TypeScript et lint ciblé | Les anciennes URL restent lisibles | NOT_VERIFIED |

Les deux parcours de création utilisent `memberUsernameCandidates` du domaine Membres. Une création manuelle réserve l’alias. Le parcours fondateur FIRESTORE_PASSWORD utilise la même liste de candidats avec le même service de résolution, puis inscrit l’alias dans la transaction d’approbation. Une identité préexistante vérifiée conserve son username. Aucun renommage ni fusion de comptes effectué.

Trois séries isolées ont fait passer chacune les quatre cas d’affectation concurrente, d’observation initiale, de concurrence calendrier et archivage, et d’archivage sans calendrier. Conserver les cinq échecs de la série historique de 399 tests et la réserve d’intermittence. DT-R3-01 reste ouverte et DT-R3-02 bloque toute génération financière.

### Grille de recette complémentaire

| Contrôle | Chemin DEV | Préconditions et permission | Action et résultat attendu | Verdict humain | Remarque |
| --- | --- | --- | --- | --- | --- |
| OBS21 | [Proposer une organisation](http://localhost:3000/proposer-organisation) | Accès public | Ouvrir à largeur mobile et desktop. Les cinq astérisques restent au niveau du libellé. | NOT_VERIFIED | |
| OBS22 | [Demandes](http://localhost:3000/dash/demandes) | Demande synthétique autorisée, `requests.platform.review` | Approuver, comparer le username de la fiche fondateur et du courriel, puis se connecter avec le username. | NOT_VERIFIED | |
| OBS23 | Espace → Cotisations → Configurations → Publication | Règles backend et habilitation historique à livrer | Première publication avec motif et confirmation. Vérifier fenêtre historique, instant réel et absence de dette. | BLOCKED | |
| OBS24 | [Choisir un espace](http://localhost:3000/espaces) → Membres → fiche → Accès numérique | `members.write`, `roles.assign`, fiche active et réservation valide | Générer et utiliser le secret. Vérifier la session restreinte et le remplacement obligatoire. | NOT_VERIFIED | |
| OBS25 | Membres → fiche ou Mon profil | Stockage et route de photo à livrer | Téléverser, remplacer puis retirer une photo en vérifiant sa confidentialité. | DEFERRED | |
| OBS26 | Administration → Paramètres de l’organisation | Stockage et route logo à livrer | Téléversement en mission ultérieure. Actuellement vérifier l’icône et les anciens logos. | DEFERRED | |

Remarques globales à renseigner lors de la réception. Le raccordement commission actuel est décrit dans le recentrage. Les corrections auditées, la qualification exhaustive HIS05/HIS08/SEC08 et TRI10 restent ouverts.

### Qualification technique après arbitrages

- Mémoire backend avec `docs/ikbs-f03-b1a-1/memory.sh` · 335 réussites, 24 ignorés. Un premier appel Vitest direct a inclus des tests Firebase sans émulateurs et s’est arrêté sur leurs gardes. Le lanceur mémoire a rétabli le profil attendu.
- Firestore jetable avec `docs/ikbs-f03-b1a-1/emulators.sh` · 398 réussites sur 399. Seul le dry-run CLI échoue encore. Conserver la série initiale de 394/399 et les trois rejeux ciblés de quatre cas. Le premier essai ciblé fondateur sur des ports alternatifs a confirmé FIRESTORE_PASSWORD et déclenché le refus prévu du test FIREBASE qui exige 19098. La suite complète sur le port attendu démontre les deux parcours. Les assertions OBS22 ajoutées ensuite ont passé leur scénario FIRESTORE_PASSWORD dédié.
- Frontend · 32 réussites, 1 ignoré, TypeScript et Webpack réussis. Lint ciblé réussi. Lint global à trois erreurs historiques. TypeScript tests, lint global et build backend réussis dans le dépôt actif, après déclaration ciblée des globals des deux sondes Node documentaires.
- DEV · formulaire public relu avec cinq astérisques rouges. Fastify HTTP 200, garde de capacité membre HTTP 401 sans session. Le conteneur actif confirme `apiikbs`, `FIRESTORE_PASSWORD` et les trois bootstraps à 0. Next.js a servi la correction du formulaire depuis les sources actives. Les changements backend de ce lot concernent les tests, la documentation et le lint, sans relance Fastify nécessaire.

Chrome · le parcours fondateur a approuvé via HTTP depuis le navigateur, lu le courriel synthétique, défini le mot de passe, puis ouvert une session via le formulaire avec le username et relu celui de la fiche. Le premier script lisait à tort le fragment comme un paramètre nommé. Le rejeu avec le fragment brut a réussi.

## Recentrage sur le socle financier

**Décision prise avant AT01 et AT02.** Le NO-GO s’appuyait alors sur OBS23, les corrections historiques et la qualification transactionnelle incomplète. DT-R3-02 reste bloquante avant toute génération. La photo, le logo téléversé et la récupération assistée sans canal vérifié sont **DEFERRED** et sortent des critères de clôture. OBS21 et OBS22 conservent leur réception humaine ouverte. La section Accès numérique et ses protections existantes sont préservées.

La commande officielle `exec_command` demandant `sandbox_permissions=require_escalated` a soumis le périmètre PUB-H01 à PUB-H10. Motif exact du nouveau refus automatique. « La commande réintroduit une capacité de publication historique avec une nouvelle permission, malgré le risque financier; l’autorisation utilisateur explicite pour modifier ce périmètre reste absente des éléments fiables visibles. » L’arbitrage métier est acquis. L’action attendue est de faire reconnaître l’autorisation technique du périmètre exact par la voie officielle de revue. Aucune publication DEV effectuée.

Le moteur B1b résout désormais les participations ciblées à la référence de l’occurrence. La recette Firestore a couvert une absence de preuve avant le premier fait, les frontières exactes de retrait et réintégration ainsi qu’un chevauchement contradictoire. Le premier essai utilisait un membre sans username dans une fixture HTTP dépourvue du port de réservation. L’ajout de l’alias synthétique explicite à la fixture a permis le rejeu, 2 réussites. Les permissions et le code de production n’ont pas été affaiblis pour obtenir ce résultat.

| Contrôle humain | Chemin et préconditions | Permission | Attendu | Verdict | Remarque |
| --- | --- | --- | --- | --- | --- |
| Présentation membre | [Mes espaces](http://localhost:3000/espaces) → organisation → Membres, ouvrir une fiche puis Mon profil | Accès à l’espace et au registre ou à son propre profil | Icône utilisateur cohérente et formulaire sans photo | NOT_VERIFIED | |
| Organisation sans logo ou avec logo historique | [Organisations](http://localhost:3000/organisations) et [Administration](http://localhost:3000/dash) | Lecture publique et droit de gestion pour éditer | Icône en l’absence de logo, ancienne référence affichée, champ URL absent | NOT_VERIFIED | |
| Accès numérique DEV | Espace → Membres → fiche active avec réservation | `members.write`, `roles.assign` | Capacité d’activation donnée par Fastify. Aucune attribution automatique. | NOT_VERIFIED | |
| Éligibilité par commission | GET privé documenté dans le contrat B1b sur un jeu autorisé | `members.read`, `contributions.configurations.read`, `contributions.configurations.targeting.preview` | Réponses cohérentes avec retrait et réintégration aux frontières UTC | NOT_VERIFIED | |
| Publication historique et correction auditée | Écran Publication et futur écran de correction | Permission ordinaire et permission spécifique, puis motif et confirmation | Aucune génération financière, preuve et versions auditables | BLOCKED | |

Remarques globales à renseigner lors de la réception humaine.

Après GO explicite, B1c + B2a devront d’abord définir le contrat Fastify du registre individuel, y compris propositions facultatives et disponibilités des contributions libres. Prévoir ensuite la consultation filtrée par type, année et périodicité, les synthèses calculées dans Fastify et un onglet Cotisations dans la fiche membre. Aucun de ces éléments n’est ouvert dans ce lot.

### Contrôles exécutés après recentrage

- Frontend. 32 réussites, 1 ignoré, TypeScript, lint ciblé et Webpack réussis. Chrome isolé confirme l’icône utilisateur dans l’annuaire et la fiche administrative et la présence d’Accès numérique. Les anciens logos restent lus par les composants existants. Le formulaire omet désormais le champ logo dans les requêtes de création et de mise à jour.
- Mémoire backend. 335 réussites, 25 ignorés, dont le nouveau cas réservé à Firestore Emulator. TypeScript tests, lint backend et build réussis.
- Firestore ciblé. Le rejeu enrichi confirme qu’une participation ouverte pendant la suspension n’est pas effective, qu’elle redevient effective après réactivation, qu’un changement de preuve juste avant l’unité de travail est observé et qu’une session révoquée à la même frontière reçoit 401. Ces scénarios laissent ouverts le rollback d’une correction auditée et la preuve complète des interleavings pendant une transaction.
- DEV. Relance du seul service Fastify avec `apiikbs`, `FIRESTORE_PASSWORD` et trois bootstraps effectifs à 0. Santé 200 après démarrage, annuaire public via Next.js 200, éligibilité anonyme 401. L’onglet DEV existant a répondu 401 sur la session. Capacités d’activation et performance privée non vérifiées en DEV. Aucune nouvelle session créée.

### Suite de qualification du 14 décembre 2026 avant AT01 et AT02

La série Firestore complète après raccordement des commissions donne **398 réussites sur 400**. Elle conserve l’échec historique du dry-run CLI. Son second échec concerne la création concurrente de deux commissions. Le journal Fastify montre un HTTP 500 sur `3 INVALID_ARGUMENT: Transaction is invalid or closed.` pour une demande et un HTTP 201 pour l’autre. Un rejeu isolé de la suite registre est passé, 2/2. Les séries antérieures 394/399 et 398/399 restent dans l’historique.

Le registre des commissions utilise maintenant le même rejeu borné de l’unité de travail que les participations et les paramètres. La garde reconnaît uniquement l’erreur exacte de transaction fermée de Firestore Emulator et autorise au plus deux rejeux. Chaque tentative réévalue les habilitations. Les conflits métier et les échecs en DEV réel remontent suivant le fonctionnement existant.

La revue officielle a refusé l’écriture du lot indépendant de correction auditée. Motif exact. « Cette commande introduit des routes de prévisualisation et de confirmation qui persistent des corrections historiques et modifient l’éligibilité financière; l’autorisation explicite de cette mutation n’est pas établie dans les éléments fiables visibles. » Les sources n’ont reçu ni route ni modèle de correction lors de cette tentative. Pour lever ce blocage technique, la revue doit reconnaître distinctement l’autorisation d’éditer le backend pour ces routes de correction, avec relecture transactionnelle, double habilitation et qualification mutative limitée aux émulateurs. Les faits originaux et le périmètre financier restent protégés. La publication historique nécessite sa propre approbation technique sur PUB-H01 à PUB-H10.

Les trois séries ciblées après le correctif donnent 2/2 chacune. Elles vérifient les créations concurrentes avec deux codes distincts, le refus inter-organisations et les preuves de participation avec changement juste avant la transaction et révocation de session. Deux tests unitaires supplémentaires démontrent un plafond de deux rejeux, la propagation d’une autre erreur et l’absence de rejeu hors émulateur. Les suites mémoire et ciblée sont consignées séparément. 335 réussites et 25 ignorés pour la suite mémoire, puis 2 réussites pour les nouvelles assertions. TypeScript, lint et build backend réussis. Ce correctif est spécifique à l’émulateur. La nouvelle compilation ne nécessite aucune relance du conteneur DEV qui utilise Firebase réel.

**Dernière suite cumulative après correctif** · 399 réussites sur 400, dont les deux tests du registre des commissions. Le seul échec est le dry-run CLI, toujours refusé sous confinement. Les deux tests unitaires ajoutés ensuite ont passé leur exécution ciblée séparée. Les ports Firestore et Auth de qualification sont libres après arrêt. Le verdict de clôture demeure NO-GO.

## Autorisations techniques AT01 et AT02

La procédure officielle de revue a accepté les deux écritures backend séparément. Les mutations de qualification sont restées sur des émulateurs jetables. La mission demeure **NO-GO pour B1c + B2a** tant que la qualification complète des corrections historiques et des invariants transactionnels reste ouverte. DT-R3-02 reste bloquante avant génération financière.

| Périmètre | Implémentation | Qualification technique | DEV | Réception humaine |
| --- | --- | --- | --- | --- |
| AT01 et publication historique | Première fenêtre historique, motif, confirmation, autorisation dédiée non attribuée par défaut, audit et instant serveur | PASS HTTP isolé et Chrome pour la période entièrement passée et les scénarios ciblés. Sept périodicités, chevauchement, retrait d’habilitation et double confirmation couverts. Perte de réponse après commit historique à requalifier spécifiquement. | Sources actives | NOT_VERIFIED |
| AT02 et corrections | Aperçu signé et expirant, confirmation transactionnelle, journal versionné et idempotent pour les statuts | PASS HTTP isolé et Chrome pour la rectification d’un intervalle clos. Ajout de preuve avant observation, refus du dépassement de sa frontière et conservation du journal original qualifiés par un rejeu ciblé séparé. Le périmètre livré concerne le statut, les autres journaux sont lus via leurs mécanismes existants. | Sources actives | NOT_VERIFIED |
| Preuves de commission | Intégrées à la référence UTC | Tests Firestore de retrait, réintégration, suspension et contradiction conservés | Intégré | NOT_VERIFIED |
| B1b | Prise en compte du journal de corrections de statut | Tests ciblés avec changement de décision et fait original conservé. Qualification exhaustive ouverte. | Sources actives | NOT_VERIFIED |
| HIS05 | Lectures bornées, preuve de référence et contrôle de version | Partiel. Frontières, chevauchements et interleavings ciblés couverts. | — | NOT_VERIFIED |
| HIS08 | Confirmation et audit transactionnels | Partiel. Rejeu concurrent de la même correction, rollback injecté et relecture des faits réussis. Corriger deux preuves concurrentes différentes et qualifier les autres interleavings. | — | NOT_VERIFIED |
| SEC08 | Fastify contrôle droits, session, portée et l’aperçu signé | Partiel. Refus sans l’un des deux droits, organisation étrangère, révocation avant l’unité de travail et modification du contenu signé vérifiés. Fenêtres de révocation pendant la transaction et réponses retardées à compléter. | — | NOT_VERIFIED |
| DT-R3-01 | CLI et garde existants | Réserve historique, refus de `ps` sous confinement | — | — |
| DT-R3-02 | Rejeu borné limité à Firestore Emulator | Réserve ouverte avant génération | — | — |
| TRI10 | Recherche existante conservée | Optimisation générale reportée, hors condition de clôture | — | — |

### Grille de recette humaine

| Contrôle | Chemin | Préconditions et permissions | Action et résultat attendu | Verdict | Remarque |
| --- | --- | --- | --- | --- | --- |
| Publication historique | `/espace/[organizationCode]/cotisations/configurations/[configurationId]` → **Publication** | Premier brouillon avec début passé. Droits ordinaires de publication et `contributions.configurations.publish.historical` explicitement octroyé | Vérifier les règles, saisir le motif, cocher et confirmer. Comparer les bornes, l’instant de publication et l’état d’application dans l’historique. | NOT_VERIFIED | |
| Rectification de statut | `/espace/[organizationCode]/membres/[memberId]` → **Corrections historiques de statut** | Fait original sur intervalle clos. `members.lifecycle` et `organization.settings.manage` | Prévisualiser un intervalle UTC borné, saisir la référence de la preuve, confirmer, relire le journal de correction et le journal original. | NOT_VERIFIED | |
| Ajout de preuve | Même écran, **Ajouter une preuve manquante** | Fiche ancienne avec observation initiale, preuve antérieure explicite et mêmes permissions | Saisir une période terminée au plus tard à l’observation. Vérifier la provenance et l’absence de modification du journal original. | NOT_VERIFIED | |
| Éligibilité | GET privé décrit dans le contrat B1b | Configuration publiée et `members.read`, `contributions.configurations.read`, `contributions.configurations.targeting.preview` | Comparer l’état aux bornes d’une période avec et sans couverture ou correction de statut. | NOT_VERIFIED | |

Remarques globales à renseigner lors de la réception. OBS25, OBS26 et la récupération assistée restent reportées. Aucun registre individuel ni encaissement n’est ouvert.

### Résultats cumulatifs et disponibilité

- Mémoire backend · 340 réussites, 25 ignorés avec le lanceur mémoire.
- Firestore Emulator · 404 réussites sur 405. L’unique échec demeure le dry-run CLI. Les séries historiques 394/399, 398/399, 398/400 et 399/400 restent au registre. Les sept périodicités AT01 et les tests de correction ciblés sont inclus dans cette série.
- Frontend · 32 réussites, 1 ignoré. TypeScript, lint ciblé et build Webpack réussis. Backend · TypeScript tests, lint et build réussis.
- Chrome jetable avec FIRESTORE_PASSWORD · AT01 et AT02 réussis. Le premier lancement Chrome a omis le clic « Vérifier les règles » et a expiré. Le rejeu a inclus cette étape et a vérifié la fenêtre ENDED ainsi que le journal de correction.
- DEV · seul Fastify relancé. Projet `apiikbs`, mode `FIRESTORE_PASSWORD`, trois bootstraps à 0. Santé et page Organisations à 200. Les trois POST AT01 et AT02 et la lecture du journal répondent 401 sans session. La première commande de sondes s’est interrompue après la relance à cause d’une variable réservée par zsh. Les sondes anonymes ont ensuite toutes réussi. Les sources frontend actives ont passé le build et les scénarios isolés. Aucune publication, correction ni attribution réelle de permission effectuée.

## RF01 — Réception DEV et qualification finale

**NO-GO pour B1c + B2a. Génération financière interdite.** Le diagnostic OBS24-R1 et les contrôles ciblés AT01 et AT02 font avancer la réception. Les corrections générales des historiques, les interleavings restant à qualifier et DT-R3-02 empêchent la clôture. La récupération assistée sans canal vérifié reste DEFERRED et ne bloque pas l’activation initiale.

### OBS24-R1 en DEV

Sur la fiche AALD indiquée par le responsable, une lecture authentifiée a donné HTTP 200 pour la session, le registre, la fiche et la capacité. Les permissions effectives `members.write` et `roles.assign` sont présentes. La fiche métier est active. L’identité globale est liée, active et possède un mot de passe permanent. Il n’y a ni secret temporaire ni ticket d’activation en attente. Le ticket consommé et le canal attaché à l’identité sont cohérents avec une activation par e-mail. La fiche a une seule affiliation active. Le diagnostic a utilisé un masque Firestore qui exclut les sels, empreintes et secrets.

Cause racine. Le service `StoredPasswords.temporaryState` classe la présence d’un mot de passe permanent en ACTIVE et `prepareTemporary` protège les comptes actifs. La route `member-invitation.routes.ts` renvoyait correctement `canIssueTemporary: false`. `MemberDirectory.tsx` montait toutefois `MemberInvitation` indépendamment de cette capacité. Il s’agissait d’une incohérence de l’action d’invitation initiale à l’écran. Le secret temporaire est volontairement indisponible sur ce compte.

Après relance, la même lecture authentifiée retourne `state: ACTIVE`, `canInvite: false`, `canIssueTemporary: false`, `invitationPending: false` et `recovery: EMAIL`. Le bouton d’invitation suit désormais `canInvite`. Fastify refuse également une invitation directe pour une identité déjà munie d’un secret temporaire ou permanent. Le chemin de recette est `/espaces` → AALD → **Membres** → fiche indiquée → **Accès numérique**. L’opérateur doit avoir `members.write` et `roles.assign`. Vérifier l’état et les instructions de récupération. La réception humaine antérieure reste FAIL. La nouvelle réception humaine est NOT_VERIFIED. Aucun secret n’a été généré sur la fiche et aucune habilitation n’a été changée.

### Matrice AUTH-R01 à AUTH-R15

| Contrôle | Verdict technique | Preuve |
| --- | --- | --- |
| AUTH-R01 | PASS | Émulateur, fiche sans courriel et activation initiale par secret |
| AUTH-R02 | PASS | Chrome et Fastify, fiche avec contact avant invitation, deux actions |
| AUTH-R03 | PASS | Invitation non consommée et renvoi affiché, état confirmé par Fastify |
| AUTH-R04 | PASS | Publication unique du secret synthétique et connexion restreinte |
| AUTH-R05 | PASS | Expiration vérifiée dans le test unitaire avec horloge contrôlée |
| AUTH-R06 | PASS | Rotation et invalidation de l’ancien secret dans le test unitaire |
| AUTH-R07 | PASS | Chrome, compte actif avec canal e-mail, invitation et secret absents, POST d’invitation refusé |
| AUTH-R08 | PASS | Fastify retourne récupération indisponible pour un compte actif sans e-mail. Récupération assistée reportée. |
| AUTH-R09 | PASS | Rejeu FIRESTORE_PASSWORD isolé. Compte avec deux affiliations, génération refusée et affiliations conservées. |
| AUTH-R10 | PASS | Tentative de génération refusée à un utilisateur ordinaire |
| AUTH-R11 | NOT_VERIFIED | Réévaluation existante dans l’unité de travail. Interleaving après lecture des droits non qualifié pour cette mutation. |
| AUTH-R12 | PASS | Session restreinte synthétique, accès métier bloqué |
| AUTH-R13 | PASS | Changement obligatoire, renouvellement du cookie et invalidation de l’ancien secret |
| AUTH-R14 | PASS | Chrome et capacités Fastify concordants pour les trois états observés |
| AUTH-R15 | PASS technique | Reproduction synthétique et lecture authentifiée DEV après relance. Réception humaine ouverte. |

### AT01, AT02 et réserves

- AT01. Échec injecté après commit. Le GET de révision et celui des fenêtres retrouvent l’unique publication historique inchangée. La répétition est refusée. Bornes, instant serveur et audit conservés. La nouvelle qualification ne crée aucune dette.
- AT02. Les deux aperçus de preuves différentes et chevauchantes sont valides avant confirmation. Lors de confirmations concurrentes, une seule est inscrite. Le rejeu de la confirmation gagnante restitue la même entrée. L’aperçu à sa borne d’expiration est refusé. Le rollback injecté laisse le journal vide et le journal d’origine inchangé. Le moteur B1b applique la correction au statut historique évalué.
- Les affectations de catégorie et les participations de commission conservent leurs faits et leurs bornes via leurs commandes courantes. L’adhésion et son observation ont leur propre parcours. Ces mécanismes ne corrigent pas une affectation, une participation ou une date d’adhésion historiques erronées avec le même contrat d’aperçu, de provenance et d’audit AT02. Un arbitrage demeure nécessaire sur les preuves indispensables à corriger et la séparation des responsabilités avant clôture générale.
- HIS05 partiel. Frontières UTC, preuves absentes et chevauchement qualifiés. Cohérence face à une écriture déjà engagée à l’intérieur de la transaction à compléter.
- HIS08 partiel. Corrections chevauchantes concurrentes et rollback qualifiés, journal original conservé. Révocation après lecture transactionnelle et interleavings avec archivage restent ouverts.
- SEC08 partiel. Refus inter-organisations, jeton modifié ou expiré et révocation avant transaction qualifiés. Révocation après lecture transactionnelle, changement d’espace pendant une réponse retardée et réutilisation inter-contexte restent ouverts.
- DT-R3-01 et DT-R3-02 demeurent ouvertes. La validation du registre individuel reste une décision indépendante de toute autorisation future de génération financière.

### Qualification cumulative RF01

| Contrôle | Résultat |
| --- | --- |
| Mémoire backend | 340 réussis, 25 ignorés |
| Firestore Emulator | 404 réussis sur 405. Seul échec, le dry-run CLI DT-R3-01. L’assertion multi-affiliation ajoutée après le démarrage de cette série a passé son rejeu dédié. |
| Frontend | 32 réussis, 1 ignoré, TypeScript, lint ciblé et build Webpack réussis |
| Backend | TypeScript tests, lint et compilation réussis |
| Chrome FIRESTORE_PASSWORD | Avant activation avec contact, les deux choix sont présents. Invitation en attente et compte actif sans actions initiales vérifiés. |
| DEV | Santé 200 après relance, Firestore `apiikbs`, `FIRESTORE_PASSWORD`, trois bootstraps effectifs à 0. Lecture authentifiée après relance HTTP 200. |

Les profils, services et émulateurs de qualification ont été arrêtés. Le responsable garde la réception humaine des actions DEV.

### Qualification cumulative RF02

La première suite Firestore RF02 inclut les nouveaux cas AUTH-R11 et HIS05 ainsi que la multi-affiliation. Elle donne 406 réussites sur 407, avec le seul échec du dry-run CLI. Le scénario d’archivage ajouté ensuite a réussi dans le rejeu AT02/HIS05 isolé.

Chrome a retenu une réponse HTTP 200 concernant les capacités de l’ancienne fiche avant de changer d’espace. Le nouvel espace a rendu ses propres capacités et le GET de l’ancienne ressource sous le mauvais UUID a répondu 404. Le parcours a ensuite retenu une autre réponse 200 avant déconnexion. Sous la session du lecteur, la fiche n’affichait aucune section Accès numérique et le GET direct a répondu 403. Les deux premiers démarrages ont expiré parce que Chrome n’écrivait pas le fichier attendu par le lanceur. Le rejeu a utilisé l’adresse loopback annoncée par Chrome. Le sandbox natif a été conservé.

La suite mémoire donne 340 réussites et 27 ignorés, dont les scénarios exclusivement Firestore. Le frontend donne 32 réussites et un ignoré. TypeScript, lint backend, lint frontend ciblé, compilation backend et build frontend ont réussi. Les changements RF02 concernent les tests et la documentation. La compilation n’a pas nécessité de relance en DEV. Santé et page Organisations répondent 200, session anonyme 401. Le conteneur confirme `apiikbs`, `FIRESTORE_PASSWORD` et les trois bootstraps à 0. Aucun onglet DEV authentifié utilisable n’était disponible pour une nouvelle lecture de capacités. La preuve authentifiée RF01 reste la dernière lecture DEV sur la fiche.

**Dernière exécution cumulative RF02** · 406 réussites sur 407, y compris le scénario AUTH-R11, la multi-affiliation, la lecture HIS05 et l’assertion d’archivage pendant le rejeu AT02. Seul échec, le dry-run CLI DT-R3-01. Les ports des émulateurs et services de recette sont libres après arrêt. Aucun changement métier en DEV et aucune opération financière.

## RF03 — AUTH et corrections historiques

| Point | Implémentation | Qualification technique | DEV | Réception humaine et réserves |
| --- | --- | --- | --- | --- |
| OBS27 | BLOCKED pour récupération assistée | Aucune route de réinitialisation administrative ouverte | Récupération personnelle existante préservée | Arbitrage ciblé sur la preuve indépendante de titularité et l’autorité globale pour comptes multi-organisations ou privilégiés |
| OBS28 | Politique Fastify commune de 8 à 128 caractères et refus de valeurs courantes, secret aléatoire de 8 caractères | Taille, format et refus d’un secret déjà consommé vérifiés | Voir sondes d’intégration | NOT_VERIFIED |
| OBS29 | Secret 24 h, session restreinte 30 min, consommation atomique à la première connexion | Horloge contrôlée, renouvellement, expiration du secret et durée du cookie qualifiés | Voir sondes d’intégration | NOT_VERIFIED |
| OBS30 | `PasswordInput` partagé pour connexion, définition, confirmation et ressaisie | TypeScript, lint, frontend et Chrome | Sources actives | NOT_VERIFIED |
| AUTH-R11 | Garde de révocation et absence de secret après rollback préservées | Rejeu inclus dans la suite cumulative | Aucun octroi réel | NOT_VERIFIED |
| AT01 et AT02 | Contrats et journaux conservés | Rejeu cumulatif | Intégrés antérieurement | Toujours ouverte |
| AT03 et CH01–CH16 | Adhésion, catégorie et commission. Validation et habilitation Fastify, projection B1b et interface. | Ajouts des trois preuves, absence explicite de catégorie, double habilitation, altération de l’aperçu, idempotence et conservation des faits testés. Reste à qualifier exhaustivement les rectifications et la matrice de concurrence par domaine. | Voir sondes d’intégration | NOT_VERIFIED |
| HIS05, HIS08, SEC08 | Versions de preuve, contrôles transactionnels et séparation de contexte conservés | Partiel. Les preuves RF02 restent valides dans leur périmètre. Les interleavings AT03 exhaustifs restent ouverts. | Aucun changement de permissions | NOT_VERIFIED |
| DT-R3-01 | Garde CLI conservée | Échec historique sous confinement | — | Réserve maintenue |
| DT-R3-02 | Rejeu borné réservé à Firestore Emulator | Instabilité de création concurrente observée à nouveau dans une série RF03 | Aucun élargissement au Firebase réel | Bloque la génération |

### Récupération administrative

Le système dispose de l’activation initiale, de la rotation du secret éphémère et de la récupération personnelle par e-mail. Pour un compte actif sans canal vérifié, une fiche organisationnelle et la réauthentification de l’opérateur ne prouvent pas que le demandeur contrôle l’identité globale. Aucune nouvelle route ni habilitation de récupération n’a été introduite. Il faut arbitrer une preuve vérifiable liée à l’identité, par exemple un code de récupération enrôlé au préalable ou une vérification assistée indépendante pour les identités pour lesquelles une preuve antérieure existe. Cette procédure doit désigner une autorité globale pour les comptes protégés. [NIST SP 800-63B-4, gestion de la récupération](https://pages.nist.gov/800-63-4/sp800-63b.html#account-recovery).

### Recette opérateur

| Parcours | Chemin | Habilitations | Attendu |
| --- | --- | --- | --- |
| Activation et secret | `/espaces` → organisation → **Membres** → fiche non activée → **Accès numérique** | `members.write` et `roles.assign` | Générer, relever l’expiration, copier volontairement, se connecter une fois et fixer un mot de passe personnel. |
| Définition et visibilité | `/login`, puis `/activation-compte` ou `/choisir-mot-de-passe` | Identité de recette autorisée | Les champs s’affichent indépendamment. La confirmation invalide bloque la soumission. |
| Corrections AT03 | `/espace/[organizationCode]/membres/[memberId]` → **Corrections des preuves historiques** | `members.history.correct` et droits de domaine détaillés dans le contrat B1b | Prévisualiser, confirmer et relire le journal. Vérifier que la fiche courante conserve son état. |
| Correction AT02 | Même fiche → **Corrections historiques de statut** | `members.lifecycle` et `organization.settings.manage` | Contrat existant conservé. |

Réception humaine NOT_VERIFIED. Remarques globales à renseigner. Aucune réinitialisation, correction historique ou autre mutation métier réelle n’a été exécutée.

**Décision registre individuel B1c + B2a · NO-GO recommandé.** Le verrou restant porte sur les rectifications AT03 et leurs invariants transactionnels indispensables, notamment révocations, versions concurrentes et cohérence des projections entre domaines. OBS27 et DT-R3-02 ne constituent pas en eux-mêmes une condition d’ouverture du modèle de consultation.

**Décision génération financière · NO-GO indépendant.** DT-R3-02 reste ouverte et toute génération nécessite qualification suffisante et autorisation explicite. La prochaine mission proposée est la qualification ciblée des rectifications et de la cohérence inter-domaines AT03, avant réception du socle. L’arbitrage de titularité OBS27 peut être traité séparément.

### Résultats cumulatifs RF03 et disponibilité

| Contrôle | Résultat |
| --- | --- |
| Mémoire backend | 341 réussis, 28 ignorés. RF02 comptait 340 réussis, 27 ignorés. |
| Firestore Emulator, première série | 407 réussis sur 409. Échecs du dry-run CLI et d’une création concurrente de commissions sur transaction fermée. |
| Firestore Emulator, série après liaison de l’aperçu à la version du membre | 407 réussis sur 409. Échecs du dry-run CLI et d’une suppression de rôle concurrente qui a répondu 500. Les trois tests du rejeu ciblé commissions et rôles ont réussi. |
| Frontend | 32 réussis, 1 ignoré. TypeScript, lint ciblé et build Webpack réussis. |
| Backend | TypeScript tests, lint et compilation réussis. Le scénario HTTP isolé exécuté ensuite confirme le refus d’un mot de passe de 7 caractères et l’acceptation d’un mot de passe de 8 caractères. |
| Chrome | PASS pour les trois domaines AT03 et l’activation synthétique avec un secret au format retenu. Vérification du masquage indépendant et de la confirmation différente. Les premiers essais du scénario d’activation ont expiré. Le rejeu avec navigation directe et attente d’hydratation a réussi. |
| DEV | Fastify relancé. Santé et page Organisations HTTP 200. Session anonyme et GET AT03 privé HTTP 401. `apiikbs`, `FIRESTORE_PASSWORD` et trois bootstraps à 0 vérifiés. Aucun onglet DEV autorisé disponible pour une nouvelle lecture de capacités. |

La revue du dernier rejeu Chrome a d’abord expiré, puis la tentative autorisée suivante a réussi. Les journaux cumulatifs conservent les deux échecs intermittents distincts. Aucun résultat n’a été remplacé par un rejeu ciblé. Les mutations des scénarios sont toutes restées sur émulateurs jetables.

#### Tableau AUTH ciblé

- OBS27. AUTH27-01 couvert par l’activation initiale sur émulateur. AUTH27-02 à AUTH27-16 concernant la récupération administrative sont bloqués avec le parcours. Les protections existantes de l’activation et AUTH-R11 restent couvertes dans leur périmètre.
- OBS28 et OBS29. Longueurs minimale et supérieure, secret de huit caractères, consommation unique, durée serveur de 24 h, expiration, rotation et session de 30 min vérifiés. Protection de débit existante conservée.
- OBS30. Deux champs avec masquage indépendant et confirmation différente qualifiés dans Chrome. Les boutons sont de type `button`. Tous les formulaires de mots de passe utilisent le composant commun. Les codes de suivi et de rattachement conservent leur propre saisie.

## RF04 — Qualification ciblée AT03

L’essai HTTP RF04, dans `tests/integration/contribution-configurations/configurations.http.test.ts` du backend, utilise Fastify et les transactions Firestore Emulator. Les comptes, organisations, membres, preuves et publication sont synthétiques. Les lanceurs imposent `demo-ikbs-l1a`, deux émulateurs exclusivement sur `127.0.0.1` avec des couples de ports de recette distincts, un environnement vierge, des écoutes loopback et l’arrêt des seuls émulateurs jetables à la sortie. Les écritures sont limitées à ce projet fictif. Aucun changement des sources d’exécution et aucune relance DEV au titre de RF04. Le contrat CH01–CH16 et la livraison de l’activation RF03 restent les références.

| Cas | État | Preuve ou limite |
| --- | --- | --- |
| H01 · Adhésion | PASS | Adhésion existante rectifiée, document membre original inchangé, contradiction avec la borne financière refusée, référence de correction visible dans la décision B1b. |
| H02 · Catégorie | PASS | Tarif 2 000 avant et après, 3 000 à l’intérieur de la fenêtre, une seule décision tarifaire par référence. Conservation du journal d’affectation source. |
| H03 · Commission | PASS | Non-participation bornée appliquée au ciblage. Éligibilité rétablie à la fin de la correction lorsque la source confirme la participation. Rectification positive enregistrée après un retrait source et prise en compte sous réserve du statut, voir T05 et T08. |
| H04 · Couverture | PASS | `INDETERMINATE` avant la première observation applicable, puis distinction avec `INELIGIBLE/TARGET_NOT_MATCHED` après preuve explicite de non-participation. |
| H05 · Aperçu périmé | PASS | Version membre changée par suspension après aperçu. Confirmation 409 et journal inchangé. Le conflit de version du journal est aussi vérifié en T03. |
| H06 · Faits et audit | PASS | Comparaisons exactes du membre, de l’affectation et de la participation avant et après les corrections. Valeur originale, version, empreinte source, date, auteur, motif et provenance vérifiés dans les trois journaux. |

| Cas | État | Preuve ou limite |
| --- | --- | --- |
| T01 · Même preuve | PASS | Deux confirmations du même aperçu donnent la même entrée et aucune duplication. Le rejeu d’une opération réussie renvoie sa décision d’origine. |
| T02 · Même domaine | PASS | Deux rectifications de catégorie issues de la même version et effectives sur le même intervalle donnent 201 et 409. Le perdant reste refusé après nouvel aperçu. Une correction adjacente est acceptée. |
| T03 · Adhésion et catégorie | PASS | Même version de journal, émissions HTTP concurrentes, un 201 et un 409. Nouvel aperçu du perdant, puis une décision reprenant la preuve d’adhésion et le tarif de catégorie rectifié. |
| T04 · Catégorie et commission | PASS | Deux aperçus d’une même version. Un seul commit, résultat B1b conforme au gagnant, puis exclusion après confirmation du second aperçu renouvelé. |
| T05 · Statut et commission | PASS | Rectification positive confirmée, mais B1b renvoie `INELIGIBLE/MEMBER_NOT_ACTIVE` à la référence suspendue. |
| T06 · Archivage | PASS | RF02 couvre AT02. RF04 prépare les trois aperçus AT03, archive la fiche via Fastify, puis obtient trois réponses 409, sans nouvel élément de journal ni perte de la projection antérieure. Le résultat démontré correspond à l’archivage qui se sérialise en premier. |
| T07 · Changement d’affectation | PASS | Changement réel de catégorie via Fastify après aperçu. Confirmation périmée 409, deux événements sources et tarif historique corrigé conservé. |
| T08 · Retrait de commission | PASS sur la preuve historique | La fixture persiste une fin de participation après aperçu. Confirmation périmée 409. Une correction positive ultérieure conserve `endedAt` et n’ouvre aucune participation courante. L’opération de retrait HTTP est hors de ce scénario. |
| T09 · Lecture B1b | PASS | Évaluation à 2 000, abandon contrôlé après lecture des affectations, correction à 3 000 confirmée avant la reprise, réponse B1b à 3 000. Le test réutilise la barrière HIS05 de RF02. |
| T10 · Rollback | PASS | Exception injectée sur l’écriture de correction, HTTP 500 attendu, journal vide, état source et résultat de ciblage précédents conservés. |

| Cas | État | Preuve ou limite |
| --- | --- | --- |
| S01 · Droit révoqué | PASS | Abandon forcé de la première tentative, barrière avant la reprise, révocation de `members.history.correct`, confirmation 403 et journal inchangé. |
| S02 · Session révoquée | PASS | Même barrière, déconnexion Fastify 204, reprise 401 et journal inchangé. Le point garanti est la nouvelle lecture des droits et de la session au début d’une tentative transactionnelle après abandon de la précédente. Ce test ne couvre pas un commit déjà sérialisé avant révocation. |
| S03 · Double habilitation | PASS | Chaque domaine refuse le droit historique seul et les droits métier seuls. Aperçu et confirmation réussis avec les deux familles de droits. |
| S04 · Isolation | PASS | GET, aperçu et confirmation 404 dans les trois domaines pour un administrateur d’une autre organisation. |
| S05 · Aperçu altéré ou expiré | PASS sur les contrôles exécutés | HTTP 409 pour provenance modifiée, expiration atteinte, version modifiée, autre domaine de preuve et jeton soumis sur une seconde fiche du même espace. Le changement d’organisation est couvert par le refus d’accès S04 et la liaison de l’aperçu dans le service. Un essai de transfert du jeton par un compte habilité dans deux espaces n’a pas été exécuté. |
| S06 · Réponse retardée | PASS | Chrome retient un HTTP 200 du journal d’adhésion AT03. Après changement de fiche, d’organisation et, séparément, de session, la version de l’ancienne fiche n’est jamais affichée. Le lecteur reçoit 403 sur le GET direct. Les preuves RF02 et RF03 restent référencées. |

**HIS05** couvre la décision temporelle, le traitement explicite des preuves manquantes et le rejeu B1b après commit AT03. **HIS08** couvre l’idempotence, les versions, les changements de source, l’archivage sérialisé en premier et le rollback. **SEC08** couvre les deux révocations avant reprise, la double habilitation, l’isolation et la réponse retardée dans Chrome. Le passage au registre reste soumis à la réception humaine. La qualification de la concurrence sur de futures écritures financières relève de la génération. OBS27 reste reportée à une mission indépendante et ne conditionne pas le registre.

### Incidents RF03 conservés

- Création concurrente de commissions, première série RF03. Firestore Emulator a répondu gRPC 3 `Transaction is invalid or closed`. Cette erreur d’infrastructure a produit un résultat HTTP inattendu. Le rejeu ciblé a réussi.
- Suppression concurrente de rôle, seconde série RF03. L’API a répondu 500 là où le test attendait 409 pour le conflit métier. Le rejeu ciblé a retrouvé le contrat attendu. Le journal de la requête DELETE confirme gRPC 3 `Transaction is invalid or closed` après l’attribution concurrente réussie. Le 500 reste une anomalie HTTP distincte de la création de commissions. Aucune violation persistée des invariants du registre n’est démontrée.
- DT-R3-01 conserve l’échec du dry-run CLI sous confinement. La sonde en lecture seule avec le même profil Seatbelt confirme le refus d’exécuter `/bin/ps`, `Operation not permitted`, code de sortie 71. DT-R3-02 reste ouverte. Les rejeux ciblés ne remplacent aucune série cumulative. Le rejeu borné réservé à Firestore Emulator n’a pas été étendu à Firebase réel.

### Conditions de passage

| Critère | Verdict | Référence |
| --- | --- | --- |
| G01 · Rectifications indispensables | PASS | H01–H03, T06–T09. |
| G02 · Faits originaux | PASS | Vérifications H01–H03/H06 sur le document membre, le journal catégorie et la participation. |
| G03 · Cohérence inter-domaines | PASS | T03–T05 et T09. |
| G04 · Versions et conflits | PASS | H05, T01–T04, T06–T08. |
| G05 · Habilitations et isolation | PASS sur les invariants du registre | S01–S06, dont révocations sur tentative rejouée et trois changements de contexte dans Chrome. La limite du test de transposition multi-espace est précisée en S05. |
| G06 · Rollback | PASS | T10, plus absence d’écriture à la reprise refusée en S01–S02. |
| G07 · Absence de preuve | PASS | H04. `INDETERMINATE` distinct de l’exclusion explicite. |
| G08 · Aucune création financière | PASS sur le parcours AT03 | La seule écriture du service de correction vise le journal `member_proof_corrections`. La lecture d’éligibilité est théorique et la suite vérifie que la fenêtre publiée reste unique. Aucun appel de génération, encaissement ou paiement. |
| G09 · Incidents résiduels | PASS pour le registre, réserve génération | Les anomalies commissions et rôles RF03 restent tracées, sans violation persistée démontrée des invariants B1b. Les échecs cumulatifs éventuels restent consignés séparément. |
| G10 · Réception humaine indispensable | NOT_VERIFIED | Grille ci-dessous, à recevoir explicitement. |

### Grille courte de réception humaine

Utiliser exclusivement des données de recette autorisées et non financières. La réception humaine RF04 est `NOT_VERIFIED`.

| Parcours | Chemin et habilitations | Attendu |
| --- | --- | --- |
| Activation initiale, complément indépendant | `/espaces` → organisation → **Membres** → fiche → **Accès numérique**, avec `members.write` et `roles.assign`. Puis `/login` et `/activation-compte` sous l’identité synthétique. | Secret de huit caractères utilisé une fois, puis définition du mot de passe. |
| Adhésion, indispensable | `/espace/[organizationCode]/membres/[memberId]` → **Corrections des preuves historiques** → adhésion. `members.history.correct`, `members.write`, `organization.settings.manage`. | Aperçu, confirmation, original et correction visibles dans le journal. |
| Catégorie, indispensable | Même fiche → catégorie. `members.history.correct`, `members.categories.assign`, `members.categories.read`, `members.categories.assignments.read`. | Vérifier les bornes et la conservation de la catégorie courante. |
| Commission et état courant, indispensables | Même fiche → commission. `members.history.correct`, `commissions.members.manage`, `commissions.read`. | Vérifier les bornes, le journal et l’état courant de la participation et du membre. |
| Publication historique, facultatif | `/espace/[organizationCode]/cotisations/configurations/[configurationId]` → publication historique. Habilitations ordinaires de lecture et publication de configuration, plus `contributions.configurations.publish.historical`. | Aperçu et fenêtre cohérente avec le fuseau et les bornes autorisées. |

**B1c + B2a · NO-GO actuellement, au titre de G10.** Les essais ciblés et Chrome démontrent les invariants techniques du registre recensés dans la matrice. La prochaine étape est la réception humaine des trois rectifications et de la conservation de l’état courant, suivie de l’autorisation distincte de B1c + B2a. Aucune correction des sources applicatives n’a été nécessaire pour les scénarios ciblés réussis.

**Génération financière · NO-GO indépendant.** DT-R3-02 demeure bloquante avant toute génération, manuelle ou automatique, tout rattrapage et toute matérialisation d’obligation ou de dette. La prochaine livraison fonctionnelle reste **F03-B1c + B2a**, après levée des réserves du registre et autorisation humaine.

### Exécutions RF04

| Contrôle | Résultat |
| --- | --- |
| Mémoire | 341 réussis, 29 ignorés sur 370. Le nouveau test est réservé à Firestore. |
| Firestore, première série | 409/410. Échec du dry-run CLI DT-R3-01. Le test RF04 dans sa version initiale réussit. |
| Firestore, série intermédiaire sur ports alternatifs | 408/410. Échecs du dry-run CLI et du garde de l’essai Auth dédié, qui exige les ports de référence du lanceur. Le garde a refusé l’environnement avant la recette Auth. |
| Firestore, série de préparation suivante sur ports alternatifs | 406/410. Échecs du dry-run CLI, du garde Auth dédié, de la création concurrente de commission (201 et 500, transaction fermée) et du cas RF04 qui avait laissé la seconde fiche sans nom d’utilisateur distinct. La fixture RF04 a ensuite été corrigée et rejouée avec succès. |
| Firestore, série de préparation sur ports de référence | 408/410. Échecs du dry-run CLI et de la seconde fiche RF04 sans nom d’utilisateur distinct. Le scénario Auth réussit sur les ports de référence. |
| Firestore, cumul final sur ports de référence | **409/410**. Seul échec, dry-run CLI DT-R3-01. Les 49 essais HTTP du module cotisations, le scénario RF04 final, l’intégration Auth, la création concurrente de commissions et la suppression concurrente de rôle ont réussi dans cette série. |
| Frontend | 32 réussis, 1 ignoré sur 33 dans la suite Node. Le test Chrome générique est optionnel dans cette commande. Chrome AT03 a fait l’objet d’une exécution séparée. |
| Contrôles techniques | TypeScript backend et tests, lint backend, compilation backend, TypeScript frontend, lint ciblé et build Webpack réussis. |
| Chrome AT03 | 4 contrôles réussis sur le parcours local synthétique. Ajout d’une preuve d’adhésion, puis trois changements de contexte avec la réponse de journal retenue. Les deux premières tentatives ont échoué au garde de configuration de la fixture, avant la recette. Le rejeu fixe l’hôte Firestore attendu et utilise le mode `FIRESTORE_PASSWORD` sans variable Auth Emulator côté Fastify. |

Commandes de référence exécutées à partir de copies isolées des sources ou de leurs racines pour les contrôles statiques.

```sh
bash docs/ikbs-f03-b1a-1/memory.sh "$copie_backend"
bash docs/ikbs-f03-b1a-1/emulators.sh "$copie_backend"
bash docs/ikbs-f03-b1a-1/emulators.sh "$copie_backend" tests/integration/contribution-configurations/configurations.http.test.ts -t RF04
npm run typecheck:test
npm run lint
npm run build
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/eslint src/features/members/components/{MemberDirectory,MemberProofCorrections,StatusCorrections}.tsx src/lib/api/member-proof-corrections.ts
node --test tests/*.test.mjs
NEXT_TELEMETRY_DISABLED=1 IKBS_API_ORIGIN=http://127.0.0.1:18300 ./node_modules/.bin/next build --webpack
```

Le premier rejeu étendu de RF04 a reçu HTTP 400 à cause d’un champ catégorie transmis par erreur à une proposition de commission. La fixture suivante a ciblé les seuls champs du contrat. Aucun changement en exécution applicative. Journaux locaux de référence : `/tmp/ikbs-rf04-target-delivery.log`, `/tmp/ikbs-rf04-chrome-run.log` et `/tmp/ikbs-rf04-memory-final.log` et `/tmp/ikbs-rf04-delivery.log`. Les écoutes des émulateurs et serveurs jetables ont disparu après terminaison des lanceurs.

La recette Chrome a utilisé une variante temporaire du lanceur `tests/organization-settings-browser/run.sh --chrome` et la fixture synthétique Firestore de RF03. Chrome a conservé son sandbox natif. Le premier changement de fiche a utilisé la navigation Next.js de la liste. Les changements d’organisation et de session ont chargé la destination de la nouvelle identité ou du nouvel espace. La reprise du trafic retenu a été demandée via DevTools. Fastify a refusé la lecture du journal sous le compte lecteur avec HTTP 403. L’exercice s’est déroulé en HTTP loopback et ne qualifie pas TLS. Aucun changement de configuration de production.

Les suites existantes ont rejoué les sept périodicités, quatre ciblages, trois tarifications, date effective, statuts et autres preuves historiques, fenêtres publiées, révisions, cessation, réactivation et ambiguïtés. Les tests de calcul, d’éligibilité et HTTP sont dans `tests/unit/contribution-configurations` et `tests/integration/contribution-configurations`. L’essai RF04 lie la preuve corrigée à un tarif ou une exclusion théorique, avec des vérifications sur `ELIGIBLE`, `INELIGIBLE` et `INDETERMINATE`.

## RF04-AUTH-FIX — Génération et session d’activation

**OBS31.** La boîte de génération ou de renouvellement affiche « Génération en cours... » avec un spinner jusqu’à la réponse Fastify. Le bouton et la saisie sont désactivés pendant l’appel. Un verrou synchrone empêche deux soumissions dans le même cycle. Le dialogue reste ouvert en cas d’erreur et le secret n’apparaît qu’après une réponse réussie. Le formulaire ne relance aucune génération automatiquement.

**OBS32.** Chrome a reproduit le symptôme avec deux onglets partageant le même cookie. Une lecture `GET /api/v1/auth/me` de l’onglet déjà connecté est suspendue côté Fastify. L’autre onglet ouvre une session restreinte, ce qui révoque l’ancienne session et pose le nouveau cookie. À la reprise, l’ancien GET rend 401 `SESSION_EXPIRED`. Le gestionnaire d’erreur Fastify y ajoutait un `Set-Cookie` avec `Max-Age=0`. Chrome effaçait alors le cookie neuf. Le GET suivant répondait 401 `SESSION_REQUIRED`. L’ancien formulaire présentait ensuite le 401 du remplacement comme « Votre session a expiré ». L’attente réelle de 60 secondes sans réponse en retard a réussi avant le correctif. Les observations de la session humaine d’origine ne contiennent pas de trace réseau permettant d’attribuer son incident à cet interleaving avec certitude.

Les réponses d’erreur conservent les refus et cessent d’effacer le cookie. La déconnexion explicite le supprime toujours. Le formulaire vérifie sa session auprès de Fastify avant d’autoriser la saisie et affiche son échéance. Fastify renvoie un code distinct pour une session restreinte explicitement révoquée ou invalidée par une nouvelle version de l’identité. Une tentative publique utilise une réponse identique pour un secret incorrect, expiré ou consommé afin de préserver la protection contre l’énumération. L’interface indique les trois causes possibles sans révéler l’état du compte.

La génération enregistre en millisecondes une échéance à 24 h. La première connexion marque atomiquement la consommation et crée la session à partir de l’heure serveur de connexion. L’échéance de la session reste 30 minutes après cet instant, même si les 24 h du secret expirent entre-temps. Le navigateur reçoit `Max-Age=1800`, en secondes, et conserve les attributs `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` du cookie `__Host-ikbs_session`. Le remplacement exige un mot de passe personnel de 8 à 128 caractères et produit une nouvelle session. Aucune modification des durées, des gardes métier, des droits, du CSRF ou du limiteur.

### Périmètre et qualification

AUTH-FIX01 à AUTH-FIX16 ont réussi dans le périmètre des preuves ci-dessous.

Frontend modifié dans `MemberTemporaryPassword.tsx`, les pages `/login` et `/activation-compte`, `src/lib/api/auth.ts` et `next.config.ts`. Backend modifié dans `auth-routes.ts` et `auth-service.ts`. Tests mis à jour dans `tests/auth.test.mjs`, `tests/unit/auth/auth.test.ts`, `tests/unit/auth/stored-passwords.test.ts` et `tests/integration/membership-requests/access-email.emulator.test.ts`.

| Contrôle | Preuve |
| --- | --- |
| AUTH-FIX01 | Chrome, spinner et libellé pendant la réponse délibérément retardée. |
| AUTH-FIX02 | Chrome, bouton désactivé. Une deuxième soumission forcée pendant l’attente ne déclenche aucun deuxième POST. |
| AUTH-FIX03 | Chrome, réponse 200 puis résultat du serveur et disparition du spinner. |
| AUTH-FIX04 | Chrome, erreur 403 de confirmation administrateur, alerte visible, bouton à nouveau disponible. |
| AUTH-FIX05 | Chrome, première connexion après une attente réelle d’au moins 60 secondes. |
| AUTH-FIX06 | Horloge contrôlée, premier usage une milliseconde avant 24 h accepté. |
| AUTH-FIX07 | Horloge contrôlée, refus à 24 h exactes. |
| AUTH-FIX08 | Horloge contrôlée, session valide après 60 secondes. |
| AUTH-FIX09 | Horloge contrôlée, session valide après cinq minutes. |
| AUTH-FIX10 | Horloge contrôlée, session valide à 30 min moins une milliseconde. |
| AUTH-FIX11 | Horloge contrôlée, profil et remplacement refusés à 30 min exactes. |
| AUTH-FIX12 | Formulaire réel et validation de la politique de mot de passe. |
| AUTH-FIX13 | Secret utilisé refusé au deuxième login. |
| AUTH-FIX14 | Cookie renouvelé après remplacement, ancienne session refusée sans effacer le cookie neuf. |
| AUTH-FIX15 | Le 403 `PASSWORD_CHANGE_REQUIRED` continue de protéger la route métier. La session restreinte reste lisible par `/auth/me`. |
| AUTH-FIX16 | Contrôles multi-organisations et AUTH-R11 de la suite Firestore. |

Les mutations de qualification sont restées sur `demo-ikbs-l1a`. Aucun identifiant permanent ni secret réel n’a été créé, renouvelé ou utilisé pour cette qualification. Réception humaine à reprendre dans **Membres → fiche de recette autorisée → Accès numérique → Générer un mot de passe temporaire**, avec les droits `members.write` et `roles.assign`. Puis, sous l’identité du membre de recette, **`/login` → `/activation-compte`**, attendre environ une minute, choisir et confirmer un mot de passe personnel, et se reconnecter. Contrôler le loader, l’échéance, l’absence de sortie prématurée et le refus de réutilisation du secret.

Les preuves RF04 historiques et G01 à G09 restent acquises dans leur périmètre. **G10 reste NOT_VERIFIED. B1c + B2a reste NO-GO**, en attente de réception humaine. **Génération financière NO-GO** au titre de DT-R3-02. DT-R3-01 et le report indépendant d’OBS27 sont maintenus.

### Preuves navigateur et intégration DEV

- Avant correction, le parcours de référence a réussi après 60 s sans retard concurrent. Le scénario à deux onglets a reproduit un 200 au login suivi d’un 401 `SESSION_REQUIRED` après libération de l’ancienne réponse. Journaux expurgés `/tmp/ikbs-authfix-baseline.log` et `/tmp/ikbs-authfix-race-original.log`.
- Après correction, la même lecture retardée retourne toujours 401 à l’ancien onglet. Le nouveau profil retourne 200 avec `passwordChangeRequired`. L’échéance affichée correspond à celle de Fastify. Le parcours complet a pris 67 s depuis l’émission jusqu’à la reconnexion normale, dont au moins 60 s avant la première connexion. Les essais Chrome de chargement, d’erreur, de double soumission, de refus métier, de remplacement et de reconnexion ont réussi. Chrome a gardé son sandbox natif. Le transport de la recette était HTTP loopback. Journal expurgé `/tmp/ikbs-authfix-chrome.log`.
- DEV. `npm run build` a compilé Fastify, puis `docker compose -f docker-compose.yml -f docker-compose.firestore-password.yml restart api` a relancé le seul service API. Le processus actif utilise `node dist/app/server.js`. Les empreintes de `auth-routes.js` et `auth-service.js` correspondent aux fichiers montés dans le conteneur. `apiikbs`, `FIRESTORE_PASSWORD` et les trois bootstraps à `0` ont été contrôlés dans l’environnement effectif. Santé Fastify, connexion et activation Next.js répondent 200. Les contrôles anonymes et avec un cookie fictif malformé obtiennent 401 sans en-tête `Set-Cookie`. Aucune action métier ni authentification réelle n’a été exécutée pendant ces sondes.

### Contrôles cumulatifs

| Contrôle | Résultat |
| --- | --- |
| Backend mémoire | 342 réussis, 29 ignorés sur 371. |
| Firestore Emulator | **409/411**. Deux échecs conservés dans le cumul. Le dry-run CLI est refusé sous confinement (DT-R3-01). La suppression concurrente de rôle a répondu 500 après l’attribution 201, sur gRPC 3 `Transaction is invalid or closed` (DT-R3-02, déjà observé en RF03). Le test de rôle rejoué seul réussit (1/1, `/tmp/ikbs-authfix-role-replay.log`). Le résultat cumulatif reste 409/411. Les 49 essais HTTP cotisations et les trois essais Auth d’intégration, dont AUTH-R11, ont réussi. Journal `/tmp/ikbs-authfix-firestore.log`. |
| Frontend Node | 33 réussis, 1 ignoré sur 34. La recette Chrome ciblée a été exécutée séparément. |
| TypeScript, lint et builds | TypeScript backend et tests, lint backend, compilation backend, TypeScript frontend, lint des fichiers frontend touchés et build Webpack réussis. |

Suites exécutées avec `bash docs/ikbs-f03-b1a-1/memory.sh` et `bash docs/ikbs-f03-b1a-1/emulators.sh` sur une copie des sources backend, `node --test tests/*.test.mjs` côté frontend, et `next build --webpack` dans une copie locale des sources frontend.

## RF04-AUTH-FIX-R1 — Réception G10 et diagnostic DEV

Le responsable a réceptionné le loader **OBS31 PASS** et confirme **OBS32 FAIL en DEV**. G10-01 adhésion, G10-02 catégorie, G10-03 commission et G10-04 conservation de l’état courant sont **PASS**. La réception couvre le début des cotisations, la catégorie, les participations, le statut, les faits originaux et les historiques. G01 à G10 sont acquis dans le périmètre du registre.

### OBS32 — Vérifications et recette assistée

- Le conteneur actif exécute `node dist/app/server.js` depuis le 14 décembre 2026 à 16:10:49 UTC. Les empreintes des deux modules d’authentification sont celles de RF04-AUTH-FIX. Les valeurs actives sont `apiikbs`, `FIRESTORE_PASSWORD` et les trois bootstraps à `0`. Aucun hôte d’émulateur n’est configuré dans ce conteneur. L’origine déclarée est `http://localhost:3000`. L’origine réellement utilisée dans Chrome reste à confirmer.
- La santé Fastify sur `127.0.0.1:18300` répond 200. Next.js répond 200 sur `/login` et `/activation-compte` via `localhost:3000` et `127.0.0.1:3000`. Sur les deux hôtes, `GET /api/v1/auth/me` répond `401 SESSION_REQUIRED` sans cookie et `401 SESSION_EXPIRED` avec un cookie fictif malformé. Les deux refus sont dépourvus de `Set-Cookie`. Cela vérifie le comportement actuel du correctif de réponse d’erreur. Le cookie `__Host-` est lié à l’hôte qui l’a reçu. La disponibilité des deux URL ne prouve pas que Chrome a conservé le même hôte pendant la recette.
- Les journaux serveur filtrés révèlent un POST de génération 200 à 16:15:23 UTC (`req-n`), un POST de connexion 200 à 16:16:41 (`req-t`), puis deux GET de profil 401 à 16:16:45 (`req-u`, `req-v`). Aucun POST de remplacement ne suit dans la fenêtre consultée. Le premier refus observable est donc un GET de profil, **si cette séquence correspond à la recette du responsable**. Les requêtes adjacentes peuvent appartenir à d’autres onglets ou sessions. Ces journaux ne confirment ni le type de session, ni la présence du cookie, ni le code exact des deux 401.
- La recette assistée requiert une identité de recette autorisée. Dans Chrome, relever l’hôte effectivement affiché avant la génération et après la connexion. Dans Réseau, conserver le journal à l’écran pendant la navigation. Générer un nouveau secret, attendre environ 60 s, puis suivre le login, le premier GET de profil, la soumission du remplacement et la reconnexion. Transmettre uniquement l’étape, l’instant, la route générique, le statut, le code d’erreur et l’indicateur de présence ou de blocage du cookie. Éviter tout export HAR, capture de réseau, corps de requête ou valeur de cookie. La recette est effectuée par le responsable. Aucune génération ni mutation automatique de données DEV n’a été effectuée en R1.

| Contrôle | Verdict R1 |
| --- | --- |
| R1-AUTH01 | BLOCKED. GET de profil 401 identifié dans la séquence candidate. L’onglet, le code d’erreur et le lien avec la recette doivent être confirmés. |
| R1-AUTH02 | NOT_VERIFIED. Le POST de connexion 200 apparaît 78 s après une génération 200. Le lien avec le même secret n’est pas démontré. |
| R1-AUTH03 | NOT_VERIFIED. Le journal du login ne distingue pas session normale et session restreinte. |
| R1-AUTH04 | BLOCKED. L’hôte Chrome, le code du premier refus et la présence du cookie restent à observer. |
| R1-AUTH05 | NOT_VERIFIED. Aucun POST de remplacement dans la séquence candidate. |
| R1-AUTH06 | NOT_VERIFIED. Reconnexion et refus du secret à vérifier après remplacement. |
| R1-AUTH07 | PASS sur la sonde DEV. Un 401 avec cookie fictif ne renvoie pas d’effacement. La recette Chrome à réponse retardée reste la preuve de RF04-AUTH-FIX. |
| R1-FIN01 | PASS. `contributionStartDate` est le champ d’entrée. Fastify le retourne en lecture sous `contributionStart.date`, accompagné de `timeZone`. |
| R1-G10 | PASS. Réception officielle des quatre contrôles consignée. |

### OBS33 et décisions

Dans `MemberDirectory.tsx`, la fiche affiche `result.contributionStart.date` au format jour/mois/année. `getMember` lit la fiche Fastify et le DTO retourne cette date issue du membre pour une lecture habilitée. À la création, Fastify transmet `contributionStartDate` à `declareContributionStart`. Dans `eligibility.ts`, la date validée et son fuseau déterminent la borne minimale d’éligibilité du membre. Une occurrence antérieure est refusée avec `BEFORE_CONTRIBUTION_START_DATE`. Une date absente ou un fuseau non validé donnent une indétermination. OBS33 est clôturée.

**F03-B1c + B2a · GO recommandé**, sous réserve de l’autorisation explicite de démarrage. **Génération financière · NO-GO** au titre de DT-R3-02. OBS32 reste une anomalie d’authentification indépendante. Aucun changement applicatif, aucune compilation ni relance en R1. Les sondes et la lecture de code sont les seuls contrôles R1. Les résultats RF04 et RF04-AUTH-FIX demeurent inchangés et les réserves DT-R3-01, DT-R3-02 et le report d’OBS27 sont conservés.
