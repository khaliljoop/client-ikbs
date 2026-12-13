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
