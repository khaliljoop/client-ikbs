# IKBS — Contrat et moteur B1b

**B1b reste BLOCKED.** La borne financière versionnée et le service pur de décision sont présents. L’observation initiale est livrée. Une route interne évalue les publications avec les preuves persistées disponibles. Les participations ciblées sont intégrées en lecture. La correction historique de statut est raccordée. La qualification transactionnelle complète reste ouverte.

L’entrée du service doit contenir l’occurrence publiée, sa révision, sa fenêtre, le fuseau figé et des preuves versionnées d’appartenance, de statut, de catégorie, de commission et de début financier. La comparaison doit se faire au début effectif de l’occurrence. Les sept périodicités réutilisent le calendrier backend existant.

Le résultat distingue `ELIGIBLE`, `INELIGIBLE` et `INDETERMINATE`. Il indique un motif stable, des références de preuve et, lorsque la tarification est déterminée, le mode, la devise et un montant entier en unités mineures si applicable. Une cotisation libre omet le montant. Une exclusion certaine prime sur une preuve manquante. Une défaillance systémique interrompra l’évaluation concernée.

Le contrat Web et Mobile sera publié après qualification. Aucun montant, obligation, proposition, paiement ou reçu n’est généré par la livraison actuelle. DT-R3-02 reste bloquante avant génération réelle.

## Service de décision qualifié

Le port HistoricalEvidenceProvider décrit l’état prouvé exactement à la référence UTC. Une valeur KNOWN exige une référence de preuve. Une valeur INDETERMINATE signale une lacune ou une contradiction. L’appelant doit fournir l’ensemble complet des fenêtres susceptibles de produire l’occurrence nominale ainsi que leurs révisions immuables. Une lecture systémique en échec interrompt le calcul.

ContributionEligibility.evaluate réutilise le calendrier des publications et contrôle l’identité des révisions, le fuseau, les bornes UTC, l’absence de fenêtre concurrente et la date effective. Le tarif reste un résultat en mémoire. Le service distingue obligatoire, facultatif et libre, sans montant pour le libre. Il prend en compte les preuves positives d’exclusion et ne reçoit ni identité numérique, ni coordonnées, ni mécanisme d’écriture.

Les 14 tests ciblés couvrent les sept périodicités, les frontières civiles et UTC, le début au milieu d’une occurrence, le statut suspendu, les absences de preuve, le ciblage, le tarif historique, la cessation, la reprise, l’ambiguïté et l’indisponibilité d’une source. La qualification exhaustive de HIS05, HIS08 et SEC08 reste nécessaire avant réception B1b.

## Lecture intégrée

`GET /api/v1/organizations/:id/contribution-configurations/:configurationId/eligibility?memberId=<uuid>&date=<AAAA-MM-JJ>` exige `contributions.configurations.targeting.preview`, `contributions.configurations.read` et `members.read`. Les contrôles sont rejoués dans l’unité de travail. La configuration, les fenêtres, les révisions et la fiche restent dans l’organisation de la route. L’évaluation appelle le fournisseur à la référence UTC déterminée par la révision et la fenêtre publiées.

Les fenêtres sont plafonnées à 32 et les révisions distinctes sont lues par lot. Le fournisseur lit jusqu’à 101 éléments par journal de statut ou d’affectation de catégorie pour détecter le dépassement. Une rupture de chaîne ou une référence antérieure au premier événement laisse la preuve indéterminée. Une observation ne couvre que les instants à partir de son enregistrement effectif. Le retrait explicite d’une catégorie produit une valeur connue vide. Une commission reste indéterminée sans preuve résolue. Le traitement multi-membres devra disposer d’un port de lecture groupée et d’une matrice de couverture avant toute génération.

Une correction future doit conserver l’événement original et enregistrer une preuve append-only, avec auteur, instant UTC, motif, provenance et version attendue. L’aperçu doit montrer la nouvelle couverture. La confirmation doit relire les droits et les versions dans la transaction, refuser les intervalles incohérents, les chevauchements et les contradictions, puis relire le résultat. Distinguer la rectification d’un intervalle prouvé et l’ajout explicite d’une preuve auparavant absente. Aucune obligation n’est persistée.

OBS23 prévoit un mode de [publication historique](IKBS-PUBLICATION-HISTORIQUE.md) avec habilitation supplémentaire. Le mode est implémenté dans AT01. Une future fenêtre publiée historiquement fournira un intervalle de révision, tandis que l’éligibilité individuelle continuera d’exiger une couverture indépendante à la référence UTC.

### Preuves de commission et correction auditée

Les participations utilisent des intervalles UTC semi-ouverts `[startedAt, endedAt)`. Un retrait, puis une réintégration produisent des intervalles distincts. Le statut de la commission peut être établi entre sa création et son archivage. Une participation ouverte pendant une suspension reste enregistrée. L’évaluation à une référence située dans la suspension exclut le membre sur la preuve de statut. Le fournisseur actuel laisse toutes les preuves de commission indéterminées. Pour raccorder les données, qualifier une requête bornée par membre et cible, avec intégrité de l’organisation, versions et contrôle des chevauchements. Une liste partielle vide ne démontre pas l’absence. Un futur lot multi-membres devra grouper les lectures et prouver la couverture du registre. Examiner les signatures d’index en lecture seule avant toute demande de déploiement.

Pour les corrections, proposer un journal append-only et une tête par membre et type de preuve. Chaque entrée conserve la référence du fait original, l’intervalle UTC, le type `RECTIFICATION` ou `AJOUT_DE_PREUVE`, la preuve, sa provenance, le motif, l’auteur et l’instant serveur. L’aperçu présente couverture et conflits. La confirmation compare à nouveau les versions du journal et du fait visé avant ajout. Un recouvrement contradictoire, une frontière invalide ou une version périmée interdit la confirmation. Un ajout antérieur exige sa propre provenance et sa justification. La décision B1b doit identifier la version de correction consultée. Cette procédure reste à implémenter et à qualifier.

### Raccordement des commissions

Pour un ciblage BY_COMMISSION, le moteur demande uniquement les identifiants de la cible, bornés à 100 dans le contrat. Le fournisseur lit la commission dans l’organisation courante, puis au plus 101 enregistrements par paire commission/membre. À partir de 101 entrées ou en présence d’un chevauchement, la paire devient indéterminée. Une participation effective avec un membre historiquement actif suffit à prouver le ciblage positif. Un ciblage négatif exige une preuve résolue pour chaque commission. Une liste sans fait au moment demandé laisse l’état indéterminé. Les bornes de participation et d’archivage sont évaluées en UTC.

La lecture est transactionnelle dans le parcours HTTP. Elle est conçue pour une évaluation individuelle. Le futur traitement en lot nécessitera des lectures groupées et une qualification indépendante des index et de la couverture. Le contrat de correction de statut AT02 est détaillé ci-dessous.

## Livraison AT02

La revue technique a accepté AT02. Fastify expose GET `/api/v1/organizations/:id/members/:memberId/status-corrections`, POST sur le même chemin pour la confirmation, et POST `/preview` sur ce chemin pour l’aperçu. Les trois routes exigent `members.lifecycle` et `organization.settings.manage`, ainsi qu’une appartenance autorisée dans l’organisation ciblée. Les POST exigent les gardes CSRF existantes.

Le motif et la référence de provenance sont obligatoires. Le jeton d’aperçu est signé par le processus, valable dix minutes, lié à l’acteur, à l’organisation, au membre, au contenu proposé et aux trois versions de preuve. Un redémarrage ou une autre instance invalide l’aperçu. Une confirmation déjà enregistrée peut être rejouée avec le même identifiant, le même acteur et le même contenu, sous réserve des habilitations actuelles. Les entrées conservent l’identifiant, l’auteur, l’instant UTC et la référence du fait original. Le journal de statut d’origine est conservé.

Les rectifications sont limitées à l’intérieur d’un intervalle original clos et excluent un état archivé. Un ajout est accepté avant une observation initiale s’il porte une provenance explicite. Il apporte une preuve de statut sans créer de preuve indépendante d’appartenance. Le moteur peut donc rester `INDETERMINATE` pour une période pré-observation. Les corrections qui se chevauchent sont refusées et le journal est plafonné à 50 entrées par membre. Le journal ne modifie aucune obligation.

## Qualification RF01

Le rejeu AT01 a simulé la perte de réponse après commit et reconstitué le résultat par GET. Deux confirmations de corrections AT02 différentes sur la même période ont donné un seul événement enregistré. Les tests contrôlent aussi l’expiration du jeton, son contenu, le rollback et la prise en compte dans B1b.

Le journal de corrections RF01 reste spécialisé dans le statut. Les journaux de catégorie, de commission et d’adhésion n’exposent pas de mécanisme général de rectification historique équivalent. La qualification des droits après leur lecture transactionnelle et des réponses retardées reste ouverte. La génération financière reste interdite.

### RF02

Le rejeu contrôlé d’une lecture après abandon transactionnel reprend la résolution des preuves. L’archivage intervenant entre les tentatives rend périmé l’aperçu de correction de statut. Les contrôles concernent AT02. L’extension adhésion, catégorie et commission attend la validation explicite de CH01 à CH16. Aucun comportement du moteur ou contrat API n’a changé dans RF02.

### AT03

Les routes privées GET et POST `/api/v1/organizations/:id/members/:memberId/proof-corrections/{admission,category,commission}` relisent le journal et confirment une correction. POST `/preview` sur le même chemin prépare un aperçu signé valable dix minutes. L’aperçu est lié au demandeur, à la fiche, à l’organisation et à la version des faits et du journal. Fastify exige `members.history.correct`, plus les droits de domaine suivants.

- Adhésion. `members.write` et `organization.settings.manage`.
- Catégorie. `members.categories.assign`, `members.categories.read` et `members.categories.assignments.read`.
- Commission. `commissions.members.manage` et `commissions.read`.
- Statut AT02. Contrat et double habilitation existants, `members.lifecycle` et `organization.settings.manage`.

Les corrections sont enregistrées avec identifiant, motif, provenance, auteur, date serveur, version et état original. Elles ne modifient aucun journal source ni état courant. B1b projette une date d’adhésion corrigée, une catégorie y compris absence explicite, ou une preuve de participation, à la référence UTC. Une correction de commission reste soumise au statut historique du membre. Une date d’adhésion ne crée aucune autre preuve. La borne financière demeure indépendante et une contradiction avec la date corrigée est refusée. Aucune obligation financière n’est écrite.


### Qualification RF04

Le tarif et le ciblage sont évalués à la référence historique UTC et changent dans la fenêtre rectifiée. Le tarif courant et les faits sources sont conservés. Une rectification positive de commission ne remplace pas la preuve de statut. Une lecture rejouée après abandon relit les preuves de l’ensemble de la décision. Une confirmation rejouée relit les habilitations et la session avant la mutation. Voir la [matrice RF04](IKBS-F03-B1a3-B1b-RECEPTION.md#rf04--qualification-ciblée-at03).
