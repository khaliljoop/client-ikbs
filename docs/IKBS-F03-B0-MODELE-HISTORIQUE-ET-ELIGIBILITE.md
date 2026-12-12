# IKBS F03-B0 — Modèle historique et éligibilité

## Fiche et preuves

`members/domain/entities/member.ts` conserve le statut courant, `createdAt` et `updatedAt`. Proposer `joinedOn`, date civile ISO stricte et réelle, avec fuseau IANA, provenance, auteur et instant d’enregistrement auditables. Nouvelle adhésion exige date valide, sans date future proposée en V1. Import ancien accepte l’inconnu, explicite dans le DTO, et exige une provenance pour une date renseignée. Un changement de `joinedOn` utilise une correction. Une date seule ne prouve ni présence continue ni activité à cette date.

Journal immuable de faits et corrections, tête courante et projection d’intervalles `[from,to)`. Chaque fait porte identifiant, membre/org, statut précédent et nouveau, séquence, version, date et instant effectifs, fuseau, instant d’écriture, auteur, motif, provenance et référence éventuelle au fait corrigé. Une preuve de couverture indique borne de départ, lacunes et version. Séparer la chronologie effective et l’ordre d’écriture pour reconstituer ce que le système savait lors d’une décision. Comme dans A1, journal et tête/projection changent atomiquement. Le journal seul coûte trop en lectures par occurrence. La seule projection perd les preuves d’audit. Indexer voisinage temporel et version par organisation/membre.

## Cycle de vie

| Depuis | ACTIVE | INACTIVE | SUSPENDED | ARCHIVED |
|---|---|---|---|---|
| ACTIVE | — | Domaine et HTTP | Domaine, raccorder suspension | Domaine et HTTP |
| INACTIVE | Domaine et HTTP | — | Interdit | Domaine et HTTP |
| SUSPENDED | Domaine, qualifier/raccorder la levée | À arbitrer, interdit actuellement | — | Domaine, qualifier HTTP |
| ARCHIVED | Interdit | Interdit | Interdit | Terminal |

Le domaine autorise déjà ACTIVE → SUSPENDED et SUSPENDED → ACTIVE. Qualifier l’exposition effective des actions avec `members.lifecycle`, motif et date effective auditables. Proposer que suspension et levée préservent catégories, participations, sessions et appartenances. Les règles F01/F02 et leurs opérations propres continuent de s’appliquer. Le résolveur considère le statut au début effectif, jamais à partir de l’état courant seul. Les dettes antérieures subsistent. Les effets futurs après anticipation sont soumis à B0-ARB01/02.

## Initialisation et correction

1. Préflight en lecture seule par organisation et pages de fiches. Inventorier l’absence de tête historique, dates connues/inconnues et incohérences. Produire un aperçu versionné et borné.
2. Une autorité désignée confirme date de référence, preuve et périmètre. Le statut effectivement constaté fournit une borne de couverture à l’instant d’observation. Un point de départ antérieur exige une preuve contemporaine indépendante. Une fiche archivée ou suspendue est initialisée à ce statut si constaté, avec le même principe.
3. Écrire par unité de travail, après nouvelle lecture de version, un fait initial, une couverture et la tête. Clé idempotente fiche + commande d’initialisation. Reprendre avec curseur et journal de résultats. En cas de divergence, signaler et exclure la fiche du lot.
4. Pour une correction, exiger droit dédié, version attendue, justification et preuve, aperçu des périodes touchées et validation de cohérence. Ajouter un événement qui supplante explicitement la donnée corrigée. Reprojeter les périodes affectées. Les anomalies et obligations futures non créées deviennent réévaluables. Dette, paiement et proposition déjà matérialisés restent stables. Un montant ou droit contesté après matérialisation ouvre une régularisation habilitée, soumise à définition financière.

## Résolveur et accès bornés

Point de départ `HistoricalEligibility.resolve` dans `contribution-configurations/application/publications.ts`. L’aperçu `ConfigurationTargets.preview` utilise les références courantes. Il rend explicitement INDETERMINATE pour l’historique. Le nouveau résolveur reçoit organisation, membre, révision/fenêtre/occurrence et référence UTC du début effectif P15. La période nominale identifie l’occurrence. Le calendrier fixe les dates effectives et l’échéance selon le fuseau figé. Les épisodes en instants se comparent en UTC. Les preuves civiles sont interprétées avec leur fuseau d’origine et une convention de début de jour explicite. Une divergence de preuve sur la frontière relève de B0-ARB04.

| Condition | Preuve attendue |
|---|---|
| Entrée et statut | Adhésion prouvée à la référence, couverture continue du statut, ACTIVE constaté. Une entrée postérieure prouvée exclut. |
| ALL_MEMBERS | Entrée, statut et périmètre. Le tarif peut exiger en plus l’affectation historique. |
| INDIVIDUAL | UUID métier dans la sélection immuable, jamais identifiant d’identité. |
| BY_CATEGORY | Affectation effective à la date, catégorie sélectionnée et règles historiques de disponibilité. |
| BY_COMMISSION | Au moins un épisode `startedAt <= ref < endedAt` et commission admissible à la date. Dédupliquer par UUID membre. |
| Tarif | FIXED figé, BY_CATEGORY montant de la catégorie prouvée ou anomalie de tarif, FREE sans montant. |

Proposition de résultat enrichi. ELIGIBLE porte tarif ou FREE, commencement effectif, versions et références aux preuves. INELIGIBLE porte motif et preuve positive d’exclusion, comme statut inactif, entrée postérieure ou appartenance à une cible exclue par historique complet. INDETERMINATE distingue absence de couverture, contradiction, source indisponible et tarif manquant. Un tarif manquant est une anomalie tarifaire même si le ciblage a été démontré. Renvoyer l’indisponibilité pour classification au niveau du lot. Une indisponibilité généralisée bloque l’exécution. Q-B03 conditionne l’effet financier.

| Accès actuel | Extension à qualifier |
|---|---|
| Repository membres `readStatuses`, `scanForTargeting` | Pages stables de candidats et lecture groupée par UUID, statut et couverture à la référence. Inclure anciens membres pertinents même archivés au jour de génération. |
| Catégories A1, périodes, tête et événements | Lecture groupée des intervalles effectifs, preuve explicite de non-affectation dans une couverture fiable. AFF19 inclut historique à la frontière et invariants des clôtures. |
| Commission ACTIVE/ARCHIVED avec `createdAt`/`archivedAt`, épisodes et index ouvert | Accès par organisation, commission, membre et début, voisin précédent et état à la référence. Démontrer si les épisodes existants ont une couverture suffisante. Reprendre DET03 selon les lacunes mesurées. |
| Révisions, fenêtres et réservations paginées | Sélection d’une configuration et des fenêtres voisines, lecture groupée des révisions immuables et filtre borné de clés. |

Préférer pages de candidats ordonnées par identifiant stable et lectures groupées par type de preuve. Index intervalle par entité + début et index ciblage historique par commission ou catégorie si le scan borné d’organisation est trop coûteux. La pagination d’un ciblage par union doit dédupliquer durablement ou énumérer une seule fois chaque membre candidat. Qualifier les lectures et la couverture sur historiques volumineux. Une absence d’entrée dans un index courant ne prouve jamais une exclusion historique.
