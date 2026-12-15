# IKBS — Inventaire des index Firestore DEV

**État actuel · sept index READY.** Voir les identifiants et les relectures dans la consolidation ci-dessous.

## Historique avant consolidation

Le 13 décembre 2026, l’instance Fastify active a confirmé `FIREBASE_PROJECT_ID=apiikbs`, `AUTH_BACKEND=FIRESTORE_PASSWORD`, une connexion cloud et la base Native `(default)`. Les deux identités déjà disponibles, compte de service Fastify et session opérateur Firebase CLI, ont listé zéro index composite avant intervention. La création ciblée a renvoyé 403 avec le compte de service. La session opérateur a ensuite créé le seul index autorisé par l’API Firestore v1, avec la définition du fichier backend `firestore.indexes.json`. [Méthode officielle de création ciblée](https://docs.cloud.google.com/firestore/docs/reference/rest/v1/projects.databases.collectionGroups.indexes/create).

| Collection | Champs ordonnés | État historique avant consolidation | Usage observé |
| --- | --- | --- | --- |
| `publication_windows` | `configurationId ASC, sequence DESC` | READY · `CICAgOjXh4EK` | Fenêtre la plus récente avant mutation, historique des fenêtres. |
| `publication_revisions` | `configurationId ASC, number DESC` | MANQUANT · refus gRPC 9 confirmé | Historique paginé des révisions publiées. |
| `publication_reservations` | `typeId ASC, startInstantUtc ASC` | MANQUANT · refus gRPC 9 confirmé | Vérification de la prochaine période réservée. |
| `publication_reservations` | `typeId ASC, startInstantUtc DESC` | MANQUANT · refus gRPC 9 confirmé | Recherche de la période précédente ou applicable et contrôle de recouvrement. |
| `assignments` | `memberId ASC, sequence DESC` | MANQUANT · refus gRPC 9 confirmé | Historique des affectations de catégorie d’un membre. |
| `assignment_events` | `memberId ASC, sequence DESC` | MANQUANT · refus gRPC 9 confirmé | Journal des événements d’affectation. |
| `assignment_heads` | `currentCategoryId ASC, memberId DESC` | MANQUANT · refus gRPC 9 confirmé | Liste paginée des membres actuellement affectés à une catégorie. |

Les sept définitions ont une portée `COLLECTION`. Aucun index composite non déclaré ni autre construction n’a été observé lors de la liste. Les sondes des six index manquants ont reproduit leurs filtres, bornes et tris avec une limite de 1. Leur création a ensuite reçu une autorisation distincte et est consignée dans la consolidation.

Les autres requêtes examinées utilisent des accès par identifiant, des filtres simples ou des égalités combinées, ou encore un tri simple. Les repositories publics des organisations et des rôles trient respectivement par `createdAt` et `code`. L’annuaire des membres trie actuellement après lecture complète. Les index possibles de TRI10 dépendront du contrat effectif de tri, de filtre par statut et de recherche. Les tester avec les profils de requête réels avant d’ajouter une définition.

## Relecture ciblée après création

L’index a transité par `CREATING` puis `READY`. Une première sonde juste après cet état a encore renvoyé gRPC 9. La sonde suivante a exécuté avec succès le filtre `configurationId == 449b1131-f88a-4664-9193-8301c0406b55`, le tri `sequence DESC` et la limite 1. Elle est revenue vide. La configuration de l’organisation `6ff1c21c-80b9-44a4-8064-56425da75bb7` existe en `DRAFT` version 4. Les lectures directes des fenêtres, révisions publiées et événements associés ont renvoyé zéro document. Aucune publication réelle n’a été rejouée.

## Vérification courante

Depuis le dépôt backend, avec une session opérateur existante et le projet explicite, lister les spécifications cloud en lecture seule.

```sh
firebase firestore:indexes --project apiikbs --database '(default)'
```

Pour les états opérationnels, consulter l’onglet **Firestore → Index** du projet `apiikbs` ou la méthode `projects.databases.collectionGroups.indexes.list` de Firestore v1 avec une identité autorisée. Comparer par collection, portée et ordre des champs. Le champ système `__name__` implicite suit la direction du dernier champ. Documenter `CREATING`, `READY` et toute erreur séparément de la définition versionnée. Rejouer par lecture bornée chaque requête affectée après propagation. [API des index composites](https://docs.cloud.google.com/firestore/docs/reference/rest/v1/projects.databases.collectionGroups.indexes).

Versionner les signatures acceptées avec les changements de requête. Maintenir trois étapes distinctes dans chaque livraison, inventaire en lecture seule, création ciblée approuvée, puis vérification de la requête. Exécuter la création sous identité opérateur dédiée. Fastify conserve ses droits applicatifs et aucune gestion automatique d’index au démarrage. Examiner tout écart avant modification et conserver les index préexistants.

## Consolidation des six index autorisés

Le 13 décembre 2026, la base active a confirmé `projects/apiikbs/databases/(default)` en mode Native. L’opérateur a comparé les six définitions locales aux signatures autorisées et constaté leur absence avant création. L’index `publication_windows` est resté `READY` sous son identifiant d’origine `CICAgOjXh4EK`. Création par six appels ciblés à Firestore v1 via la session opérateur Firebase CLI existante. Aucune règle, suppression, modification des permissions IAM ni autre création.

| Collection et ordre | Identifiant | État final | Requête bornée |
| --- | --- | --- | --- |
| `publication_revisions` · configurationId ASC, number DESC | `CICAgJiUpoMK` | READY | PASS · zéro révision publiée |
| `publication_reservations` · typeId ASC, startInstantUtc ASC | `CICAgJim14AK` | READY | PASS · zéro réservation suivante |
| `publication_reservations` · typeId ASC, startInstantUtc DESC | `CICAgJjF9oIK` | READY | PASS · zéro réservation précédente |
| `assignments` · memberId ASC, sequence DESC | `CICAgJiUsZIK` | READY | PASS · zéro résultat sur l’identifiant synthétique |
| `assignment_events` · memberId ASC, sequence DESC | `CICAgJiUpoMJ` | READY | PASS · zéro résultat sur l’identifiant synthétique |
| `assignment_heads` · currentCategoryId ASC, memberId DESC | `CICAgJj7z4EK` | READY | PASS · zéro résultat sur l’identifiant synthétique |

Les premières sondes ont conservé le refus gRPC 9 pendant la construction. Les six lectures ont réussi après passage à `READY`. Les deux recherches de réservation ont aussi réussi pour le type de cotisation réel, avec la borne calculée à minuit dans le fuseau du brouillon.

**Relecture du brouillon PASS.** Configuration `449b1131-f88a-4664-9193-8301c0406b55` toujours en `DRAFT`, version 4, révision de travail version 4. Aucune fenêtre, révision publiée, réservation voisine ni événement associé. La relecture ne révèle ni publication partielle ni doublon. Le validateur de la configuration renvoie zéro erreur et la devise correspond. La vérification spécifique de la première publication refuse cependant la date du **13 janvier 2026**, antérieure au **13 décembre 2026** dans le calendrier de l’organisation. Le responsable devra choisir une date d’effet admissible avant sa recette. Aucune mutation de publication n’a été exécutée.

Aucun index supplémentaire créé pour OBS21 à OBS26. Les signatures de TRI10 dépendent du choix du modèle de recherche et nécessitent un accord distinct avant création cloud.

## Registre individuel · R1

Deux créations ciblées via Firestore v1 dans `apiikbs/(default)`, groupe `individual_entries`, portée COLLECTION. Aucune suppression ni modification de signature préexistante. L’inventaire de référence est passé de sept à neuf entrées.

| Préexistant | Identifiant | État avant et après |
| --- | --- | --- |
| assignment_events | CICAgJiUpoMJ | READY |
| publication_reservations | CICAgJim14AK | READY |
| publication_windows | CICAgOjXh4EK | READY |
| assignment_heads | CICAgJj7z4EK | READY |
| publication_reservations | CICAgJjF9oIK | READY |
| publication_revisions | CICAgJiUpoMK | READY |
| assignments | CICAgJiUsZIK | READY |

| Nouvel index | Identifiant | État R1 |
| --- | --- | --- |
| memberId ASC, facets ARRAY_CONTAINS, sortKey ASC | CICAgNi47oMK | READY |
| memberId ASC, facets ARRAY_CONTAINS, sortKey ASC, dueDate ASC | CICAgNiav4AK | READY |

Les inventaires JSON ordinaux et ordonnés par l’API sont conservés dans le dossier temporaire R1 signalé dans la recette. Les sondes initiales de consultation ont répondu gRPC 9 pendant la construction. [Réception du registre](IKBS-F03-B1c-B2a-RECEPTION.md#r1--index-dev-habilitations-et-obs34)

Les deux index sont passés READY. Le repository Firestore compilé a exécuté six sondes bornées sur un périmètre fictif en DEV, vues synthèse, obligations et facultatifs, chacune avec et sans échéance. Les six ont répondu sans erreur et avec zéro ligne. Inventaires et sonde dans `/tmp/ikbs-b1c-r1.yZ404I/`.
