# IKBS F03-B0 — Contrats disponibles et éligibilité historique

Document de transition issu de F03-A5. Les chemins de sources ci-dessous sont relatifs à `API_IKBS`. Les contrats sont relevés dans le backend intégré. B0 reste une décision de conception soumise à réception.

## Contrats disponibles

| Composant | Contrat et sources |
|---|---|
| Fiche membre | `src/modules/members/domain/entities/member.ts` porte le statut courant et les horodatages techniques. `domain/repositories/member.repository.ts` expose des lectures par identifiant de fiche, statut et scan borné. Les adaptateurs mémoire et Firestore fournissent `readStatuses` et `scanForTargeting`. Le périmètre du repository membre est celui de l’organisation. |
| Catégorie et affectation | `src/modules/member-categories/domain/records.ts` et services du même module. Catégorie et états ACTIVE/ARCHIVED. Périodes civiles avec début inclus et fin exclusive, tête courante et événements ordonnés. Les événements portent date effective, instant d’écriture, fuseau et séquence. |
| Commission et participation | `src/modules/commissions/domain/commission.ts`, `commission-repository.ts` et `participation.ts`. Commission ACTIVE/ARCHIVED avec création et archivage horodatés. Des épisodes de participation ouverts ou terminés portent `startedAt` et `endedAt`. L’index de participation ouverte sert au ciblage actuel. |
| Configuration et révision | `src/modules/contribution-configurations/domain/records.ts` et `application/publications.ts`. Configuration versionnée, brouillon éditable, révision publiée immuable. Tarifs, devise, fréquence, ciblage et fuseau sont figés dans la révision. |
| Fenêtre et garde | `application/window-reservations.ts` et `domain/window-instants.ts`. Historique des fenêtres et événements séparé de la projection de réservations. Les bornes UTC sont persistées à côté des dates civiles. La garde de version du couple organisation/type sérialise les changements. Fin exclusive, fin ouverte possible, annulation historique conservée. |
| Calendrier et occurrence | `domain/calendar.ts`. Périodes nominales et effectives, ajustements explicites, échéance civile. Sept fréquences. Les clés nominales couvrent jour, semaine ISO, mois, trimestre, semestre, année et la clé ponctuelle `O:ONE`. Le calcul du calendrier ne persiste aucune obligation. |
| Tarification | `domain/pricing.ts`. FIXED, BY_CATEGORY et FREE. Montants en unités mineures, tarifs de catégorie explicites. Cas de tarif absent à traiter comme tel. Le calcul Free ne crée aucun montant implicite. |
| Paramètres d’organisation | `src/modules/organization-settings/application/organization-settings.ts`. Devise et fuseau persistants, versions, garde calendaire et verrou financier. Une révision utilise ses valeurs figées. |
| Habilitations | `src/modules/authorization/domain/policy.ts` et `presentation/business-access.ts`. Les droits de lecture, gestion, aperçu, publication et cycle de vie sont distincts. Les mutations actuelles réautorisent dans leur unité de travail. Les permissions de génération ou de rattrapage restent à concevoir en B0. |

## Éligibilité à une date de référence

| Donnée | Disponibilité et limite |
|---|---|
| Entrée métier du membre | Absente comme donnée métier distincte dans la fiche. `createdAt` date l’enregistrement informatique. Une entrée métier, surtout pour une fiche reprise, ne peut pas en être déduite. |
| Statut historique du membre | Le statut courant et le cycle de vie sont présents. Aucun historique temporel complet et interrogeable des transitions du membre n’a été identifié. `updatedAt` n’est pas spécifique au changement de statut. |
| Catégorie historique | Exploitable dans les périodes tracées. Hors de la couverture connue, distinguer « pas d’affectation connue » de « absence d’affectation démontrée ». Préserver les périodes closes et les événements à leur fuseau. |
| Participation historique | Les épisodes portent des instants de début et de fin. L’état actuel issu de l’index ouvert est insuffisant pour une référence passée. B0 doit qualifier si l’accès historique par période et périmètre est assez borné pour la génération et expliciter les cas hérités. |
| État historique d’une commission | Le domaine courant ne fait passer une commission que de ACTIVE à ARCHIVED. `createdAt` et `archivedAt` bornent le cycle suivi par le système. Ces métadonnées ne prouvent pas une existence antérieure au démarrage ni une date de rattachement métier. |
| Publication et fuseau | État historique exploitable à partir des révisions et fenêtres. Utiliser les instants UTC figés pour l’exclusion. Conserver dates civiles et fuseau figé pour le calendrier. La protection contre les changements de fuseau ne fournit aucune preuve sur l’état historique des référentiels. |

`HistoricalEligibility.resolve` est déclaré dans `application/publications.ts` avec `ELIGIBLE`, `INELIGIBLE`, `INDETERMINATE`. Aucun résolveur historique raccordé n’a été identifié. `ConfigurationTargets.preview` lit les membres et catégories actuels, contrôle les participations ouvertes et renvoie explicitement `historicalEligibility: INDETERMINATE`. La pagination opaque est liée aux versions du brouillon et ne constitue pas une photographie antérieure.

## Protection des obligations futures

`FutureObligations.check(org, configuration, from)` distingue `ABSENT`, `PRESENT` et `UNAVAILABLE`. Les publications affectantes et les cessations concernées refusent les deux derniers états. La factory `src/app/app.ts` branche encore `ABSENT` au défaut tant qu’aucun générateur n’est présent. Avec un générateur, une preuve d’absence doit devenir une lecture réelle, et toute indisponibilité doit bloquer l’opération. Publication et génération devront partager le protocole transactionnel du couple organisation/type, afin d’éviter qu’une publication et une génération s’autorisent simultanément sur le même état préalable.

## Résolution bornée des références de membres

`GET /organizations/{organizationId}/members` renvoie les champs de liste nécessaires, avec une recherche par nom ou code, sans contrat de recherche par lot d’UUID. `GET .../members/{memberId}` peut inclure coordonnées et autres détails personnels si le profil possède `members.write`. Le résolveur R1 lit une page bornée de 20 fiches et garde en mémoire les choix déjà rencontrés dans la fiche d’édition. Il laisse un libellé indisponible pour un UUID absent de cette page, plutôt que de parcourir tout l’annuaire ou de lire les coordonnées.

Contrat proposé pour étude, **non implémenté**. Lecture par lot borné au maximum de sélection validé, 100 UUID de fiches distincts, pour l’organisation autorisée dans la route. Périmètre vérifié côté serveur pour chaque clé. Réponse minimale `id, code, firstName, lastName, status`; masse des absences et refus décrite sans révéler l’existence d’une fiche étrangère. Respect de la permission de lecture d’organisation et de la permission additionnelle de lecture d’archives lorsque nécessaire. Le contrat n’expose ni coordonnées, ni identifiants de connexion, ni appartenance d’authentification.

## Décisions déjà acquises et arbitrages encore nécessaires

P01–P22, Q01–Q18 et les décisions A0 continuent de s’appliquer. Les clés de périodes restent nominales. La future unicité `organisation + configuration + fiche membre + occurrenceKey` est indépendante de la révision et du fuseau. Pas de prorata automatique, pas de montant implicite, pas de rattrapage créé par une réactivation. Les révisions sont immuables et les fenêtres exclusives en UTC.

1. À la référence de **début effectif** déjà fixée par P15, définir les pièces permettant de prouver l’entrée, le statut et l’appartenance. Traiter explicitement les cas indéterminés, en particulier pour les fiches ou épisodes importés.
2. Définir le traitement des entrées et changements en cours de période dans les cas où l’historique ne suffit pas. Déterminer si une correction métier est admissible et comment elle est auditée, avec respect de l’absence de prorata implicite.
3. Lorsque deux révisions UTC disjointes touchent une même occurrence civile nominale après changement de fuseau, confirmer la règle de sélection ou le refus de la situation. Conserver la clé unique et la trace de la révision appliquée.
4. Préciser la création d’obligations facultatives, en particulier FREE, ainsi que l’autorité et la portée d’un éventuel rattrapage manuel. Distinguer un rattrapage explicite du cycle normal de réactivation.
5. Définir la stratégie d’idempotence et de reprise, les limites de lots, la garde commune, les droits opérateur, et le moment où une génération automatique serait autorisée. Faire valider ces décisions avant le changement de comportement transitoire de `FutureObligations`.

Préconditions B0. Disponibilité des modèles et preuves ci-dessus, arbitrage humain des faits insuffisants et définition d’une preuve transactionnelle de l’absence d’obligations futures. Une décision de préparation B0 ne vaut pas autorisation de générateur, d’ordonnanceur ou de paiement.
