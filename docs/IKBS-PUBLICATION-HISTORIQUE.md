# IKBS — Publication historique

**OBS23 · BLOCKED.** La revue automatique d’approbation a rejeté l’écriture du lot backend en raison de l’évolution du modèle d’autorisation et du risque financier. Le code actif conserve sa règle antérieure. Le brouillon DEV reste sous la responsabilité du responsable du projet.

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

Contrat candidat. Le POST `/api/v1/organizations/:id/contribution-configurations/:configurationId/publications` recevrait `historical: { confirmed: true, reason }` et les versions existantes. Fastify calculerait le caractère historique à partir de la date civile dans le fuseau de l’organisation. Le mode normal conserverait son contrat. En cas de perte de réponse, utiliser uniquement la relecture GET existante avant toute nouvelle confirmation.

Recette isolée prévue. Tester aujourd’hui, demain, une année déjà terminée, le cas ponctuel, les sept périodicités, les trois tarifications, les motifs et permissions absents, les conflits de fenêtre et la concurrence. Comparer les inventaires avant et après et vérifier l’absence d’obligation. Le test du brouillon réel appartient au responsable.
