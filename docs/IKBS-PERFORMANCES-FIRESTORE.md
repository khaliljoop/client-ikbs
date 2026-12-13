# IKBS — Mesures Firestore DEV

Sondes HTTP non authentifiées sur `apiikbs`, avant la livraison du 13 décembre 2026. Chaque route a reçu deux appels consécutifs. Le premier appel est une première mesure, sans preuve que le SDK ou le processus était froid.

| Parcours | Premier appel | Répétition | Taille | Après livraison | Lectures Firestore |
| --- | ---: | ---: | ---: | --- | --- |
| Santé Fastify | 15 ms | 3 ms | 15 octets | À relever après relance | Sans requête métier |
| Organisations, Fastify direct | 1 045 ms | 274 ms | 346 octets | À relever après relance | Non instrumentées |
| Organisations via Next.js | 955 ms | 309 ms | 346 octets | À relever après relance | Non instrumentées |
| Page publique de demande | 82 ms | 25 ms | 35 511 octets | À relever après relance | Non instrumentées |
| Connexion et parcours privés | Non mesurés | Non mesurés | — | NOT_VERIFIED | Non instrumentées |

Le chronométrage des appels directs et relayés a été fait à des instants différents. Il ne permet pas d’attribuer leur écart à Next.js. Les trois appels réels de publication ont duré 5,91 à 6,10 secondes côté Fastify, puis échoué sur un index requis. Le profil de latence, la région Firestore, les lectures facturées et le coût des requêtes privées restent à établir.

TRI10 reste ouvert. Les sept registres doivent conserver la recherche et le tri global lorsqu’un parcours indexé et des curseurs stables seront introduits. Aucun index ni cache d’autorisation n’a été déployé. Aucun gain de performance n’est déclaré.

Après relance DEV, premières sondes publiques HTTP 200 à 3,841 s côté Fastify et 2,649 s via Next.js. Ces mesures ponctuelles ne permettent pas de conclure à un gain ou à une régression.

## Suite du 13 décembre 2026

Six sondes Firestore DEV bornées à un document ont reproduit les requêtes composites manquantes. Les refus ont été observés entre 230 ms et 1 054 ms depuis le conteneur Fastify. Ils mesurent des appels SDK réseau et Firestore qui échouent, sans mesure du rendu, du relais Next.js ni du RBAC. Voir [l’inventaire des index](IKBS-INDEX-FIRESTORE-DEV.md).

L’inspection a confirmé trois sources de coût. `FirebaseMemberRepository.findAll` lit la sous-collection complète, puis filtre, trie et pagine en mémoire. Les listes des commissions et de leurs fonctions lisent tout le sous-ensemble de statut avant les traitements applicatifs. Le profil d’autorisation résout les appartenances en parallèle et lit ensuite les définitions de rôles par identifiant, avec un coût en lectures qui croît avec le nombre d’affectations. Ces constats viennent du code. La contribution individuelle au temps DEV reste à mesurer.

Les chronométrages authentifiés sur DEV nécessitent une session existante autorisée. Une nouvelle connexion de qualification écrirait dans les sessions et le limiteur. TRI10 reste ouvert. Un passage direct à `orderBy().limit()` déplacerait la limite avant la recherche actuelle par sous-chaîne et exclurait des correspondances. Le tri persistant, l’ordre secondaire, les clés normalisées et les filtres liés au curseur doivent être qualifiés ensemble sur des données isolées.

Après consolidation, les six requêtes indexées et bornées ont répondu en lecture seule entre 275 ms et 1 600 ms pour une série. Cette mesure inclut le transport SDK depuis Fastify. Elle ne recouvre ni le RBAC ni les parcours Next.js authentifiés. Aucune amélioration de TRI10 n’a été intégrée.

## Mesures authentifiées du 13 décembre 2026

Lecture GET depuis une session DEV déjà ouverte, sans création de session ni mutation de données. Toutes les routes de cette série ont répondu 200. Durées en millisecondes, mesurées de façon séquentielle.

| Parcours | Navigateur, série initiale | Navigateur, série corrélée | Fastify, série corrélée |
| --- | ---: | ---: | ---: |
| Session | 1 447 | 1 546 | 1 514 |
| Organisation | 2 036 | 1 528 | 1 508 |
| Liste des membres | 2 077 | 1 746 | 1 740 |
| Fiche membre | 1 998 | — | — |
| Catégories | 1 511 | 1 749 | 1 744 |
| Commissions | 2 465 | 1 981 | 1 977 |
| Fonctions | 2 136 | 2 458 | 2 454 |
| Configurations | 2 588 | 1 822 | 1 816 |
| Historique des révisions | 6 017 | 4 845 | 4 840 |

Le différentiel navigateur et Fastify est de 4 à 32 ms sur les requêtes appariées. Il agrège relais Next.js, échanges loopback et traitement côté navigateur. Fastify inclut l’authentification, le RBAC et la persistance. Les traces existantes ne permettent pas de répartir ce temps serveur entre ces coûts. La navigation déjà ouverte a donné 2 068 ms jusqu’à la première réponse et 2 185 ms jusqu’à la fin du chargement. La connexion elle-même reste NOT_VERIFIED dans DEV pour éviter toute mutation de session de qualification.

L’historique est la lecture la plus lente dans les deux séries. Côté code, l’annuaire Firestore lit encore la sous-collection avant la recherche, le tri et la découpe. Le tri utilise la collation française et la recherche une sous-chaîne sur plusieurs projections. Un remplacement direct par orderBy et limit changerait les résultats. TRI10 reste ouvert. Les futurs index cloud dépendent de la représentation choisie pour conserver ces sémantiques sur les anciennes fiches et nécessitent une autorisation distincte.

Après relance API, les huit GET comparables ont de nouveau répondu 200. Les durées navigateur et Fastify sont respectivement de 2 440/2 429 ms pour la session, 3 170/3 162 ms pour l’organisation, 3 498/3 491 ms pour les membres, 2 391/2 383 ms pour les catégories, 3 811/3 805 ms pour les commissions, 4 342/4 337 ms pour les fonctions, 4 581/4 576 ms pour les configurations et 6 953/6 943 ms pour l’historique. Une relance et deux séries ponctuelles ne permettent pas d’attribuer la hausse à un sous-système. Cette livraison ne contient aucune optimisation TRI10.

Les définitions des rôles assignés à une personne sont désormais lues par lot dans une organisation. Le chemin Firestore passe de N lectures individuelles parallèles à une requête groupée de N documents, dans l’unité de travail existante quand un contrôle est transactionnel. Un rôle manquant conserve le refus par indisponibilité. Ce changement n’introduit aucun cache. Aucun gain global de latence n’est attribué à ce changement, la série DEV ne contrôlant pas le nombre de rôles de la session.

## Arbitrage TRI10

Conserver la recherche par sous-chaîne et la collation existantes sur les sept registres. Une requête sans recherche peut exploiter un ordre persistant, une clé secondaire UUID, une projection de liste et un curseur opaque lié à l’organisation, au tri et aux filtres. Tester le comportement des anciennes fiches avant toute exigence d’un nouveau champ indexé. Pour une recherche arbitraire, un ordre et une limite côté Firestore avant filtrage changent le résultat global.

Deux suites possibles pour la recherche. Maintenir la recherche actuelle pendant la livraison séparée des parcours sans recherche. Ou matérialiser des clés normalisées et des fragments de recherche avec vérification exacte, bornes contrôlées et backfill autorisé. Mesurer les faux candidats, lectures et coût d’index avant de retenir cette projection. La recherche textuelle native dépend de l’édition Enterprise et sa tokenisation doit être comparée au contrat de sous-chaîne. [Recherche textuelle Firestore Enterprise](https://firebase.google.com/docs/firestore/enterprise/text-search).

Aucun index TRI10 demandé ou créé durant cette clôture. Les paires de mesures DEV restent des observations. Une attribution du gain RBAC demande les mêmes profils et cardinalités, des traces de temps SDK, RBAC et traitement métier, un compteur de lectures logiques et la taille des réponses. Les mesures de connexion DEV restent ouvertes.

Sur la recette Chrome synthétique, Fastify a enregistré cinq connexions HTTP 200 entre 167 et 270 ms, médiane 181 ms. Sept lectures de session HTTP 200 se situent entre 12 et 24 ms, médiane 22 ms. Mesures côté serveur sur émulateur, sans ventilation ni mesure de rendu. Aucun gain DEV ne peut en être déduit.

Les arbitrages OBS21 à OBS26 n’apportent aucune nouvelle série appariée de latence DEV. Conserver les mesures précédentes comme référence. TRI10 reste ouvert.

Le nouveau lecteur B1b limite l’historique par commission et par membre. Il n’ajoute aucun index composite. La charge peut croître avec le nombre de commissions explicitement ciblées. Prévoir un port de lecture groupée avant traitement financier de masse. TRI10 reste ouvert et ne doit pas réduire la recherche par sous-chaîne à un préfixe. Aucune nouvelle série privée DEV appariée pour cette livraison.

Reprise en lecture depuis l’onglet DEV existant. `GET /auth/me` a répondu HTTP 401 en 1 811 ms, corps de 66 octets. La série privée s’est arrêtée à ce stade. Cette mesure de refus ne permet pas de comparer les latences authentifiées ni d’attribuer un gain RBAC.
