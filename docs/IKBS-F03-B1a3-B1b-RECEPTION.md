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
| OBS23 Publication historique | BLOCKED · écriture backend refusée par la revue automatique | Règles cible et recette documentées | Règle de publication précédente | NOT_VERIFIED |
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

**NO-GO pour B1c + B2a.** Les dépendances critiques sont la publication historique OBS23, les corrections historiques auditées et la qualification transactionnelle complète HIS05, HIS08 et SEC08. DT-R3-02 reste bloquante avant toute génération. La photo, le logo téléversé et la récupération assistée sans canal vérifié sont **DEFERRED** et sortent des critères de clôture. OBS21 et OBS22 conservent leur réception humaine ouverte. La section Accès numérique et ses protections existantes sont préservées.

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

### Suite de qualification du 14 décembre 2026

La série Firestore complète après raccordement des commissions donne **398 réussites sur 400**. Elle conserve l’échec historique du dry-run CLI. Son second échec concerne la création concurrente de deux commissions. Le journal Fastify montre un HTTP 500 sur `3 INVALID_ARGUMENT: Transaction is invalid or closed.` pour une demande et un HTTP 201 pour l’autre. Un rejeu isolé de la suite registre est passé, 2/2. Les séries antérieures 394/399 et 398/399 restent dans l’historique.

Le registre des commissions utilise maintenant le même rejeu borné de l’unité de travail que les participations et les paramètres. La garde reconnaît uniquement l’erreur exacte de transaction fermée de Firestore Emulator et autorise au plus deux rejeux. Chaque tentative réévalue les habilitations. Les conflits métier et les échecs en DEV réel remontent suivant le fonctionnement existant.

La revue officielle a refusé l’écriture du lot indépendant de correction auditée. Motif exact. « Cette commande introduit des routes de prévisualisation et de confirmation qui persistent des corrections historiques et modifient l’éligibilité financière; l’autorisation explicite de cette mutation n’est pas établie dans les éléments fiables visibles. » Les sources n’ont reçu ni route ni modèle de correction lors de cette tentative. Pour lever ce blocage technique, la revue doit reconnaître distinctement l’autorisation d’éditer le backend pour ces routes de correction, avec relecture transactionnelle, double habilitation et qualification mutative limitée aux émulateurs. Les faits originaux et le périmètre financier restent protégés. La publication historique nécessite sa propre approbation technique sur PUB-H01 à PUB-H10.

Les trois séries ciblées après le correctif donnent 2/2 chacune. Elles vérifient les créations concurrentes avec deux codes distincts, le refus inter-organisations et les preuves de participation avec changement juste avant la transaction et révocation de session. Deux tests unitaires supplémentaires démontrent un plafond de deux rejeux, la propagation d’une autre erreur et l’absence de rejeu hors émulateur. Les suites mémoire et ciblée sont consignées séparément. 335 réussites et 25 ignorés pour la suite mémoire, puis 2 réussites pour les nouvelles assertions. TypeScript, lint et build backend réussis. Ce correctif est spécifique à l’émulateur. La nouvelle compilation ne nécessite aucune relance du conteneur DEV qui utilise Firebase réel.

**Dernière suite cumulative après correctif** · 399 réussites sur 400, dont les deux tests du registre des commissions. Le seul échec est le dry-run CLI, toujours refusé sous confinement. Les deux tests unitaires ajoutés ensuite ont passé leur exécution ciblée séparée. Les ports Firestore et Auth de qualification sont libres après arrêt. Le verdict de clôture demeure NO-GO.
