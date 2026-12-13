# IKBS — Réception partielle F03-B1a-3 à B1b

13 décembre 2026. Les corrections qualifiées ci-dessous sont intégrées dans DEV. La réception utilisateur reste ouverte.

| Point | Verdict | État |
| --- | --- | --- |
| CP1 · Publication, approbation et fondateur | BLOCKED | Index de lecture des fenêtres créé et vérifié. Nouvelle publication DEV réservée au responsable. Les sept index sont READY. Le brouillon porte une date d’effet passée. Les quatre combinaisons date et fuseau sont couvertes en HTTP isolé. Alias atomique et message du fondateur livrés. Approbation authentifiée dans DEV et réception SMTP NOT_VERIFIED. |
| CP2 · Membres et accès | BLOCKED | Modification personnelle du téléphone et de l’adresse, création sans e-mail et invitation avec saisie d’e-mail intégrées. Date réelle facultative, date effective obligatoire, régularisation, photo, e-mail personnel vérifié et activation sans e-mail restent à réaliser. |
| CP3 · Performances | BLOCKED | Premières mesures publiques faites. Mesures privées, pagination complète et TRI10 restent ouverts. Aucun gain mesuré. |
| CP4 · Historique et éligibilité | BLOCKED | Suspension motivée et réactivation livrées. Initialisation, corrections historiques et moteur B1b restent à réaliser. |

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

Sur <http://localhost:3000>, utiliser uniquement un compte et des données autorisés. Dans [Demandes](http://localhost:3000/dash/demandes), laisser vides la date et le fuseau, puis vérifier l’alias sur la fiche du fondateur et les instructions du courriel. Pour un fondateur doté d’un mot de passe, vérifier que l’e-mail renvoie à la connexion. Dans Membres, ouvrir la fiche puis vérifier la suspension motivée, la réactivation et l’historique. Dans Mon profil, modifier le téléphone ou l’adresse et vérifier que les autres champs demeurent protégés. Dans Cotisations, consulter l’historique et choisir une date d’effet admissible avant de rejouer une publication. Pour le parcours d’invitation, créer une fiche sans e-mail, ouvrir sa fiche et cliquer sur « Inviter ce membre ». Saisir une adresse autorisée et vérifier que le lien d’activation permet ensuite la connexion par le username réservé. La date réelle reste obligatoire dans cette livraison. La création manuelle avec date effective, l’activation sans e-mail et le calcul d’éligibilité restent ouverts.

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
