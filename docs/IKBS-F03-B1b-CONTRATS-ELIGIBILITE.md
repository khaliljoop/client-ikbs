# IKBS — Contrat et moteur B1b

**B1b reste BLOCKED.** La borne financière versionnée et le service pur de décision sont présents. L’observation initiale est livrée. Une route interne évalue les publications avec les preuves persistées disponibles. Les participations ciblées sont intégrées en lecture. La correction historique et la qualification transactionnelle complète restent ouvertes.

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

OBS23 prévoit un mode de [publication historique](IKBS-PUBLICATION-HISTORIQUE.md) avec habilitation supplémentaire. Son implémentation reste bloquée. Une future fenêtre publiée historiquement fournira un intervalle de révision, tandis que l’éligibilité individuelle continuera d’exiger une couverture indépendante à la référence UTC.

### Preuves de commission et correction auditée

Les participations utilisent des intervalles UTC semi-ouverts `[startedAt, endedAt)`. Un retrait, puis une réintégration produisent des intervalles distincts. Le statut de la commission peut être établi entre sa création et son archivage. Une participation ouverte pendant une suspension reste enregistrée. L’évaluation à une référence située dans la suspension exclut le membre sur la preuve de statut. Le fournisseur actuel laisse toutes les preuves de commission indéterminées. Pour raccorder les données, qualifier une requête bornée par membre et cible, avec intégrité de l’organisation, versions et contrôle des chevauchements. Une liste partielle vide ne démontre pas l’absence. Un futur lot multi-membres devra grouper les lectures et prouver la couverture du registre. Examiner les signatures d’index en lecture seule avant toute demande de déploiement.

Pour les corrections, proposer un journal append-only et une tête par membre et type de preuve. Chaque entrée conserve la référence du fait original, l’intervalle UTC, le type `RECTIFICATION` ou `AJOUT_DE_PREUVE`, la preuve, sa provenance, le motif, l’auteur et l’instant serveur. L’aperçu présente couverture et conflits. La confirmation compare à nouveau les versions du journal et du fait visé avant ajout. Un recouvrement contradictoire, une frontière invalide ou une version périmée interdit la confirmation. Un ajout antérieur exige sa propre provenance et sa justification. La décision B1b doit identifier la version de correction consultée. Cette procédure reste à implémenter et à qualifier.

### Raccordement des commissions

Pour un ciblage BY_COMMISSION, le moteur demande uniquement les identifiants de la cible, bornés à 100 dans le contrat. Le fournisseur lit la commission dans l’organisation courante, puis au plus 101 enregistrements par paire commission/membre. À partir de 101 entrées ou en présence d’un chevauchement, la paire devient indéterminée. Une participation effective avec un membre historiquement actif suffit à prouver le ciblage positif. Un ciblage négatif exige une preuve résolue pour chaque commission. Une liste sans fait au moment demandé laisse l’état indéterminé. Les bornes de participation et d’archivage sont évaluées en UTC.

La lecture est transactionnelle dans le parcours HTTP. Elle est conçue pour une évaluation individuelle. Le futur traitement en lot nécessitera des lectures groupées et une qualification indépendante des index et de la couverture. Aucune correction historique auditable n’est exposée.
