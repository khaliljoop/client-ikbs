# IKBS — Publication historique

**OBS23 · implémentée après acceptation AT01.** Les anciens refus de revue figurent dans le rapport de réception. Le brouillon DEV est réservé à la recette du responsable.

| Arbitrage | Contrat cible |
| --- | --- |
| PUB-H01 | Première publication uniquement, intention explicite et permission supplémentaire `contributions.configurations.publish.historical`. Pas d’octroi natif aux rôles existants. Délégation éventuelle limitée aux titulaires de cette permission. |
| PUB-H02 | Fastify enregistre l’instant UTC réel de publication issu de son horloge. |
| PUB-H03 | Une période entièrement passée conserve sa fenêtre historique et son état d’application ENDED. L’interface saisit une fin inclusive, le domaine conserve la borne exclusive. |
| PUB-H04 | Motif non vide, confirmation explicite et versions configuration/brouillon. |
| PUB-H05 | Révision, fenêtre et audit uniquement. Aucune dette. |
| PUB-H06 | Le rattrapage relève d’une future mission. |
| PUB-H07 | Chaque occurrence est comparée à la date effective de cotisation individuelle. |
| PUB-H08 | La présence d’une fenêtre passée laisse indépendante la qualification des preuves du membre. |
| PUB-H09 | Révisions successives, tarification et protection FutureObligations conservent leurs gardes. |
| PUB-H10 | Réservations voisines, chevauchements, occurrences nominales, fuseau, auteur et versions restent contrôlés dans l’unité de travail. |

Contrat qualifié. Le POST `/api/v1/organizations/:id/contribution-configurations/:configurationId/publications` reçoit `historical: { confirmed: true, reason }` et les versions existantes. Fastify calcule le caractère historique à partir de la date civile dans le fuseau de l’organisation. Le mode normal conserve son contrat. En cas de perte de réponse, utiliser uniquement la relecture GET existante avant toute nouvelle confirmation.

Recette isolée prévue. Tester aujourd’hui, demain, une année déjà terminée, le cas ponctuel, les sept périodicités, les trois tarifications, les motifs et permissions absents, les conflits de fenêtre et la concurrence. Comparer les inventaires avant et après et vérifier l’absence d’obligation. Le test du brouillon réel appartient au responsable.

## Livraison AT01

La revue technique a accepté AT01. Le POST de publication accepte le champ facultatif `historical: { confirmed: true, reason }`. Le mode est réservé à une première fenêtre commençant avant la date civile du jour dans le fuseau de l’organisation. Fastify expose le mode attendu dans la validation du brouillon déjà versionnée. Une première publication normale conserve son contrat. Les anciennes révisions, dont le mode est absent, restent lisibles.

Le catalogue présente `contributions.configurations.publish.historical`. La capacité se cumule avec les permissions ordinaires de publication. Aucun rôle ne la reçoit nativement. Les droits effectifs sont relus dans la transaction. L’audit conserve le mode, le motif, le fuseau, les deux versions, la fenêtre, la révision, l’auteur et l’instant serveur. Les réservations et `FutureObligations` sont vérifiées. Le parcours navigateur conserve le mécanisme de récupération en lecture après une réponse indéterminée.
