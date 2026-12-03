# IKBS — F03-A4c-Q1 · Qualification complémentaire

## Réception humaine de F03-A4c-FE

**Verdict humain PASS, 21 contrôles validés sur 24**, selon le responsable du projet. La recette avec `demo.admin` a validé la navigation et l’ergonomie (4/4), la création (6/6), la recherche et la modification (5/5), puis l’archivage (5/5). Aucune anomalie fonctionnelle n’a été signalée. Le total et les sous-totaux sont ceux transmis lors de la réception.

Trois contrôles restent **non vérifiés par la recette humaine** :

- Interdiction de modifier le catalogue pour `reader`.
- Refus d’accès pour `denied`.
- Isolation des catalogues entre organisations.

## Cadre de la qualification technique

Les preuves initiales restent consultables dans le [rapport F03-A4c-FE](IKBS-F03-A4c-FE-TYPES-COTISATIONS.md), notamment la [capture du mode lecture seule](ikbs-f03-a4c/09-lecture-seule.png) et les scénarios SEC01–12. La qualification Q1 réutilise le lanceur, les fixtures et les utilitaires Chrome. Le scénario complémentaire et l’outil d’inventaire ont été préparés temporairement en dehors du dépôt.

Fastify et Next.js ont utilisé des copies locales des sources, sur les ports 18471 et 18472. Auth et Firestore ont utilisé le projet fictif `demo-ikbs-l1a` sur les ports jetables 19098 et 18082. Le lanceur vérifie les interfaces loopback, utilise un environnement nettoyé et démarre Fastify avec le bootstrap désactivé. Les comptes `admin`, `reader` et `denied` et les organisations A4300001 et A4300002 sont synthétiques. Aucun compte permanent ni D1000001 n’a été utilisé.

## ARC08 — Refus de réactivation

**PASS.** Après création et modification du type synthétique, l’administrateur autorisé l’a archivé via Fastify. Le même administrateur a envoyé un `PATCH /api/v1/organizations/:id/contribution-types/:typeId/status` avec `status: "ACTIVE"` et la version courante de l’archive. Fastify a répondu HTTP **409**, code `CONTRIBUTION_TYPE_INVALID_TRANSITION`. La relecture par UUID a retourné la même fiche, avec le même code, la même version et le statut `ARCHIVED`. Le type figurait encore dans la liste des archives.

## REG10 — Inventaire Firestore indépendant

L’inventaire utilise un processus dédié en lecture seule qui parcourt récursivement les documents et sous-collections de la base Firestore jetable. Il compare les chemins, les empreintes SHA-256 du contenu et les horodatages de dernière écriture. Le premier inventaire intervient après le provisionnement des fixtures et l’ouverture de la session administrateur, avant toute mutation du catalogue mesurée.

Une première exécution a obtenu le 409 attendu et a identifié les quatre documents du catalogue. La liste des chemins attendus de la sonde omettait le segment `metadata` réellement utilisé par le compteur et a interrompu cette exécution. La sonde temporaire a été corrigée et resserrée aux chemins attendus pour chaque étape. Aucune source applicative n’a été modifiée.

**PASS.** L’exécution finale a recensé 21 documents au départ et 25 à la fin. Les quatre nouveaux documents appartiennent au catalogue A4300001. Les empreintes et horodatages des 21 documents préexistants sont restés identiques, y compris ceux du catalogue A4300002.

| Étape mesurée | Différence constatée |
| --- | --- |
| Création | Quatre documents créés sous `ikbs_contributions_v1/{UUID de A4300001}` : `metadata/type_counter`, `type_codes/COT-000001`, la réservation `type_names` et la fiche `types`. |
| Modification de la description | Seule la fiche `types` a changé. |
| Archivage | La fiche et la réservation de libellé ont changé. Aucun document supprimé. |
| Tentative de réactivation | Aucun document créé, modifié ou supprimé. |

Aucune obligation, opération financière ni configuration n’a été créée ou modifiée aux points de mesure. La portée est celle de la base jetable observée aux frontières des quatre opérations. L’inventaire mesure l’état persistant à chaque étape.

## Contrôles RBAC rejoués

| Contrôle humain non vérifié | Résultat technique Q1 | Preuve Chrome et Fastify |
| --- | --- | --- |
| Q-RBAC01 · Lecteur | PASS | Indicateur de lecture seule, recherche par code, ouverture de la fiche, actions de création, modification et archivage absentes. POST, PATCH de détail et PATCH de statut directs tous refusés en HTTP 403. |
| Q-RBAC02 · Utilisateur sans droit | PASS | Menu Cotisations absent, route directe indiquée comme indisponible, GET directs de liste et de détail refusés en HTTP 403. |
| Q-RBAC03 · Isolation | PASS | Chrome a émis des GET de catalogue vers les UUID respectifs des deux organisations. Les types exclusifs de chaque catalogue sont restés propres à son espace. Une lecture du premier catalogue laissée en vol pendant le changement n’a pas réintroduit ses données. Le détail demandé sous l’UUID de l’autre organisation et le catalogue secondaire demandé par le lecteur hors périmètre ont reçu HTTP 404. |

Les cinq contrôles Q1 (ARC08, REG10 et Q-RBAC01–03) ont été exécutés dans la même recette finale, terminée avec un code de sortie 0. Les preuves initiales servent de référence et les trois PASS RBAC ci-dessus sont des verdicts techniques. Le résultat humain reste **21/24, PASS**.

## Nettoyage et intégrité permanente

Les ports jetables 18082, 19098, 19152, 19153, 18471 et 18472 étaient libérés au contrôle final. Les fichiers d’identifiants des deux exécutions ont été retirés. Les émulateurs permanents ont conservé leurs PID entre les relevés (`13244` sur 18081 et `13078` sur 19099). Le conteneur permanent `api-ikbs` était actif avec `IKBS_DEV_BOOTSTRAP_SUPER_ADMIN=0` à la vérification finale. La preuve de confinement repose sur les destinations utilisées et les contrôles d’écoute. Aucun inventaire des données permanentes n’a été effectué en Q1.

**Verdict technique Q1 — PASS.** Rapport soumis pour réception définitive de F03-A4c-FE. F03-A4b-FE reste en attente d’une autorisation distincte.
