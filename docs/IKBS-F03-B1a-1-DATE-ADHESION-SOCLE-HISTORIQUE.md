# IKBS F03-B1a-1 — Date réelle d’adhésion et socle historique

## Préflight

11 décembre 2026, frontend `master` à `eeaac15e770ae2d7ddcc758c5e076d20582e325d`, backend `master` à `967e50bec200065847cdde7072cbf99d9d69ff60`. Le backend était propre. Rapports et preuves A5, préflight B0 et quatre documents B0 présents sans suivi Git côté frontend, préservés. Node 24.18.0, TypeScript 5.9.3, Vitest 4.1.11. SHA-256 de `package-lock.json` `fc8103266ad17ab0bd02cc9a4856e7102f9d189f07761492e80b9298d2da313f`.

Préflight documentaire fondé sur B0 et son préflight, les parcours F01 de création, modification et archivage, les participations F02, les historiques d’affectation A1, les paramètres A2, les limites de qualification R3 et la clôture A5. Les sources utilisées pour le patch sont celles du HEAD backend, extraites sans .env actif. La référence mémoire a d’abord été exécutée sans filtre et a identifié les suites qui exigent Firestore. La comparaison mémoire rejouée isole ces suites. La référence complète jetable a été lancée sur une copie séparée avant toute modification du candidat.

Les émulateurs jetables ciblent `demo-ikbs-l1a`, Auth 19098, Firestore 18082, WebSocket 19152 et WebChannel 19153, avec contrôle des écoutes locales. Environnement nettoyé, deux bootstraps à 0, aucun import. Le contrôle permanent s’est limité à Docker et aux écoutes, sans lecture de dossiers métier. Le conteneur `api-ikbs` inspecté avait l’identifiant `8d589fa061b9162f0384d2730d9b0b40c5a3578af619d4045ebb72cb30aee6db`, démarré à `2026-12-10T20:54:21.584129222Z`, deux bootstraps à 0, Auth local via 19099 et Firestore local via 18081.

## Producteurs et compatibilité

| Producteur | Contrat observé | Traitement B1a-1 |
|---|---|---|
| Création manuelle | `POST /api/v1/organizations/:id/members`, `CreateMemberUseCase`, permission members.write et mutation réautorisée. Les clients actuels envoient prénom, nom, username et email. | `joinedOn` obligatoire sur la copie. Cas d’usage horodaté côté serveur et futur refusé. |
| Approbation fondatrice | `OrganizationEnrollment.provision` construit l’organisation et le membre, puis enregistre son rattachement. La demande et la revue ne recueillent aucune date réelle d’adhésion et l’organisation n’a pas encore de fuseau configuré. | Parcours existant conservé sur la copie. Cette nouvelle fiche ne satisfait pas encore Q-B01. Blocage d’intégration globale, décrit ci-dessous. |
| Seed de développement | `src/scripts/seed-dev.ts`, appel direct à `Member.create` pour des fixtures. | Mécanisme synthétique, aucune preuve ajoutée. |
| Bootstrap et invitation | Provisionnement des comptes et appartenances. L’invitation part d’une fiche existante. | Aucun producteur indépendant de fiche identifié dans ces flux. |
| Import de membres | Aucun producteur d’import identifié dans les sources inspectées. | Aucun paramètre d’exception exposé. Les fiches existantes restent compatibles. |

Pour le fondateur, la recommandation est de recueillir une date civile réelle et un fuseau approuvé dans la revue, puis de conserver la déclaration auditée et de valider la date avant le provisionnement transactionnel. Ajouter ces champs à la demande publique est une autre option. Elle exige de traiter la confirmation des valeurs à la revue et la compatibilité des demandes en attente. Bloquer le provisionnement des dossiers incomplets avant adaptation casserait le parcours d’approbation actuel. Dater automatiquement la fiche à l’approbation inventerait une preuve. La règle de Q-B01 reste acquise, le contrat d’entrée de ce producteur reste à définir.

## Modèle et invariants

Une déclaration civile `admission` est persistée dans le document de fiche, avec `joinedOn`, `timeZone`, `precision: CIVIL_DATE`, `source: AUTHORIZED_DECLARATION`, `recordedBy`, `recordedAt` et `version: 1`. Le fuseau résolu dans les paramètres de l’organisation fixe le jour de référence serveur au moment de la déclaration. Il accompagne la valeur civile sans attester le fuseau historique réel d’un événement ancien. Le modèle de B1a-1 ne produit aucun instant effectif, et le contrat futur doit distinguer instant attesté et conventionnel. Le statut courant conserve son propre sens. La couverture historique demeure inconnue. Un ancien document sans déclaration complète se décode sans valeur d’adhésion connue. Aucun index ou journal supplémentaire.

Le cas d’usage vérifie la date ISO réelle et refuse toute date ultérieure au jour métier du serveur. Une organisation sans fuseau ou avec un fuseau inexploitable reçoit `ORGANIZATION_CALENDAR_UNAVAILABLE`. Aucun fuseau de repli. Le changement de fuseau affecte les nouvelles validations seulement. Une date civile et son fuseau ne suffisent pas à résoudre un minuit répété ou absent. La résolution d’une frontière exacte et la qualification d’un jour civil intégralement sauté restent ouvertes pour la consommation historique.

Le port `MemberRepository` reste identique. La création Firestore écrit l’adhésion avec la fiche dans la même transaction que la création autorisée. Le dépôt mémoire transporte la même entité. Les mises à jour ordinaires Firestore ciblent les champs personnels modifiables et l’horodatage, avec suppression explicite des champs facultatifs effacés. Elles préservent l’adhésion et les champs historiques incomplets. L’archive et les transitions existantes conservent leur protocole. Les lectures restituent la déclaration sans migration.

## Contrat HTTP et habilitations

Le POST continue de répondre 201 avec le DTO de création existant. Schéma Zod typé. Un champ absent ou supplémentaire provoque HTTP 400 `INVALID_MEMBER_QUERY`. Une date invalide ou future remontée par le domaine utilise HTTP 409, avec `MEMBER_ADMISSION_DATE_INVALID` ou `MEMBER_ADMISSION_DATE_FUTURE` selon le gestionnaire existant. L’absence de calendrier vaut HTTP 409. L’auteur vient du principal réautorisé par Fastify. Le détail et la réponse du PATCH personnel ajoutent `joinedOn: YYYY-MM-DD | null`. Les listes gardent leur DTO minimal. La permission de lecture et l’autorisation d’archives existantes s’appliquent. Auteur, provenance détaillée et version interne restent dans le backend. Le PATCH ordinaire refuse `joinedOn`.

Le formulaire de création Next.js et les consommateurs mobiles devront recueillir une date réelle, gérer le fuseau organisationnel manquant et afficher les erreurs renvoyées par Fastify. Le POST obligatoire est incompatible avec les clients qui omettent ce champ. Coordonner une livraison des consommateurs, des paramètres et du contrat fondateur avant intégration. La déclaration historique et les corrections ultérieures devront passer par les cas d’usage habilités prévus en B1a-5.

## Patch et livrables

- [Patch isolé, 14 fichiers](IKBS-F03-B1a-1.patch), base `967e50bec200065847cdde7072cbf99d9d69ff60`, SHA-256 `1598f48ad26ed6f1e8968ba26d7a5919495d88dde730ef82f0b029a4ea270316`. Contrôle `git apply --check` sur le backend et `git apply -R --check` depuis le candidat réussis. Rollback dans la copie uniquement avec `git apply -R` après contrôle inverse.
- Sources du patch. Factory `src/app/app.ts`, création `create-member.ts`, entité `member.ts`, valeur `member-admission.ts`, mapper `member.mapper.ts`, repository `firebase-member.repository.ts`, routes `member.routes.ts`.
- Tests du patch. Approbation et invitation, création unitaire, annuaire HTTP, fonctions de commission, catégories, paramètres et configurations. Les producteurs HTTP des fixtures transmettent la date. Les scénarios de fiches sans calendrier injectent des fiches historiques en fixture pour préserver le cas métier vérifié.
- [Commandes et preuves](ikbs-f03-b1a-1/README.md), [DTO synthétiques](ikbs-f03-b1a-1/dto.json) et [transition B1a-2](IKBS-F03-B1a-2-TRANSITION-JOURNAL-STATUTS.md).

## Matrice de qualification

| ID | Verdict | Preuve ou limite |
|---|---|---|
| ADH01 | PASS | POST 201 et relecture du détail. Pour le producteur fondateur, voir le blocage distinct. |
| ADH02 | PASS | Requête sans champ refusée. |
| ADH03 | PASS | 2023-02-29 refusé avec le code stable prévu. |
| ADH04 | PASS | 2026-12-11 refusé lorsque le jour serveur à Dakar est le 10. |
| ADH05 | PASS | 2024-02-29 persisté. |
| ADH06 | PASS | 2023-02-29 refusé. |
| ADH07 | PASS | 2024-02-29 distinct de l’instant technique du 10 décembre 2026. |
| ADH08 | PASS | Relecture de l’auteur, de l’instant et de la provenance serveur. |
| ADH09 | PASS | Modification du nom et des données personnelles avec conservation de la date. |
| ADH10 | PASS | PATCH direct avec date refusé. |
| LEG01 | PASS | Détail d’une fixture sans date. |
| LEG02 | PASS | Détail avec `joinedOn: null` malgré `createdAt`. |
| LEG03 | NOT_VERIFIED | GET exécuté, absence d’écriture constatée par le chemin de lecture dans les sources. Pas de comptage indépendant sur ce GET. |
| LEG04 | NOT_VERIFIED | Mise à jour héritée préservée par le repository, aucun test dédié identifié pour un PATCH personnel de fiche sans date. |
| LEG05 | PASS | La lecture conserve la précision civile, sans champ de couverture active ni génération de fait de statut. |
| LEG06 | PASS | Détail d’archive accessible avec droit, masqué sans celui-ci. |
| LEG07–08 | N/A | Aucun import/reprise membre exposé dans les sources inspectées. |
| TMP01–02 | PASS | Horloge injectée, validation métier Dakar/Kiritimati avec processus mémoire Honolulu. |
| TMP03–04 | PASS | Fuseau invalide et fuseau absent refusés avec code stable. |
| TMP05 | PASS | Changement du fuseau injecté et relecture de la déclaration précédente intacte. |
| TMP06 | NOT_VERIFIED | Aucun calcul de frontière ni test de jour civil entièrement sauté. |
| TMP07 | PASS | Déclaration persistée CIVIL_DATE et instant d’enregistrement distinct, sans assertion d’instant effectif. |
| PER01–03 | PASS | Même test d’adhésion et DTO via dépôts mémoire et Firestore. |
| PER04–05 | PASS | Fiche et déclaration réapparues ensemble après commit, absence de la fiche après rollback injecté. |
| PER06 | PASS | Version 1 relue et inchangée après modifications ordinaires. |
| PER07 | PASS | Deux POST concurrents avec même email, succès unique. Modification et concurrence de statut couvertes par la suite membres. |
| PER08 | NOT_VERIFIED | Aucune migration lancée. L’absence d’écriture au GET n’a pas été auditée indépendamment. |
| SEC01–03 | PASS | 201 autorisé, 403 sans permission et 404 interorganisation. |
| SEC04 | NOT_VERIFIED | Réautorisation existante utilisée. Aucun scénario de révocation injectée spécifiquement entre l’autorisation et la création. |
| SEC05 | NOT_VERIFIED | Requête anonyme refusée à 401. Aucun scénario de session invalide ou expirée propre au POST. |
| SEC06 | PASS | Cookie sans preuve CSRF refusé. |
| SEC07 | PASS | Auteur fourni par le client refusé. |
| SEC08 | PASS | Liste minimale, détail sans provenance brute et archive étrangère ou non autorisée masquée. |
| API01–04 | PASS | Contrats ci-dessus, tests HTTP et évaluation de la compatibilité. |
| API05–06 | PASS | Inventaire des producteurs et impacts clients documentés. Le producteur fondateur reste un blocage de réception globale. |
| REG01 | PASS | Suite membres en mémoire et Firestore, approbation et invitation sur émulateurs. |
| REG02 | PASS | Suites autorisation du candidat. L’intermittence observée dans le témoin reste une dette. |
| REG03 | PASS | Affectations et historique de catégories en mémoire et Firestore. |
| REG04 | PASS | Participations, fonctions et mandats en mémoire et Firestore. |
| REG05 | PASS | Scénarios applicatifs paramètres. Échec CLI transcrit séparément. |
| REG06 | PASS | 40 tests de configurations et publications sur émulateur. |

## Résultats et état final

| Contrôle | Référence isolée | Patch livré |
|---|---|---|
| Mémoire | 281 réussis, 23 exclus conditionnellement, 0 échec | 281 réussis, 23 exclus conditionnellement, 0 échec |
| Auth et Firestore jetables | 340 réussis, 2 échecs, 0 exclu | 341 réussis, 1 échec, 0 exclu |
| TypeScript sources et tests, build, ESLint ciblé, diff | Versions et base relevées | Réussis, contrôles ciblés sur les fichiers du patch |
| Applicabilité | Vérification sur le dépôt backend | Contrôle direct et inverse réussis |

L’échec restant est `qualifies the dedicated migration command with process inspection`, avec `Calendar migration refused: Invalid configuration, target or operation.` Il correspond au contrôle CLI historique DT-R3-01 accepté dans son périmètre. Le témoin a aussi présenté un HTTP 500 intermittent dans la course d’affectation RBAC, dans le périmètre de DT-R3-02. Le test correspondant a réussi dans le rejeu final. Le premier passage du candidat a exposé des fixtures qui utilisaient encore l’ancien contrat de création. Les fixtures ont été adaptées en conservant les assertions métier et la suite a été rejouée. Les sorties consolidées conservent ces écarts. DT-R3-03, DT-A4E-01, DT-A4E-02, AFF19 et DET03 gardent leur échéance définie en B0.

Le conteneur permanent et son heure de démarrage, ses deux bootstraps à 0, les quatre processus observés et les ports permanents sont identiques à la fin. Les ports des essais ont été libérés. Aucun patch appliqué au backend actif, aucune écriture métier permanente et aucun changement Next.js ou Flutter. [Résultats des suites](ikbs-f03-b1a-1/resultats.txt) et [état des services](ikbs-f03-b1a-1/services-apres.txt).

**Verdict technique du patch isolé sur la création manuelle et la lecture : PASS AVEC RÉSERVES. Réception complète de B1a-1 et intégration permanente : BLOCKED.** Le producteur fondateur doit disposer d’une preuve conforme de date réelle. Les consommateurs du POST devront être prêts et les contrôles NOT_VERIFIED doivent rester ouverts. Arrêt après remise pour réception humaine.
