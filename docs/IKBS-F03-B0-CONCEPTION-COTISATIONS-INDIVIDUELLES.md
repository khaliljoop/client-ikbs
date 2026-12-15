# IKBS F03-B0 — Conception des cotisations individuelles

## Référence et périmètre

Préflight du 11 décembre 2026. Frontend master `eeaac15e770ae2d7ddcc758c5e076d20582e325d`, backend master `967e50bec200065847cdde7072cbf99d9d69ff60`. Backend propre. Les deux rapports A5/B0 préflight et le dossier de preuves A5 étaient déjà présents et non suivis. Docker en lecture seule confirme api-ikbs actif, Auth via `host.docker.internal:19099`, Firestore via `host.docker.internal:18081`, deux bootstraps à 0. Les écoutes observées étaient Auth PID 9585, Firestore 9670, Docker 31900 sur IPv4 3000 et Next.js 68940 sur IPv6 3000. Aucune requête métier permanente exécutée.

Références normatives du projet. Les rapports F01/F02 définissent les invariants membres et commissions. A0 et A1–A3b décrivent le paramétrage et les décisions P01–P22. R2/R3 portent les décisions Q01–Q18 sur réservations et qualification. A4a à A4e et R1 décrivent les parcours Web. [A5](IKBS-F03-A5-RECETTE-GLOBALE-PARAMETRAGE.md) conserve 7 publications HTTP 201, 341 réussites backend sur émulateurs avec l’échec CLI accepté, 281 en mémoire, 31 frontend et 6 contrôles humains NOT_VERIFIED. Ces preuves portent sur F03-A.

## Architecture

```mermaid
flowchart LR
  W[Next.js] --> A[Fastify API commune]
  M[Flutter] --> A
  A --> U[Cas d’usage et autorisation]
  U --> D[Domaine calendrier et éligibilité]
  U --> P[Ports historiques et unité de travail]
  P --> F[Adaptateurs mémoire et Firestore]
  P -.-> S[Futur adaptateur SQL]
```

Fastify résout périodes, échéances, révisions, éligibilité, tarifs, obligations, habilitations, agrégations, recherche et pagination. La phase C y ajoutera soldes, impayés, allocations, reçus et exports. Les clients présentent, formatent, naviguent et valident l’ergonomie. Le relais Next.js conserve son rôle de transport. Les ports isolent toutes les écritures et preuves de persistance.

## Décisions acquises et modèle

Q-B01/02/04/05/06 imposent l’adhésion réelle, une chronologie auditée, une couverture fiable des anciennes fiches, les corrections explicites et le cycle SUSPENDED avant génération. Q-B07 bloque l’occurrence ambiguë. Q-B08/09 séparent propositions chiffrées et contributions libres des dettes. Q-B10/11 fixent le début effectif et le rattrapage explicite. Q-B12/13/14 imposent anomalies différenciées, droits distincts et garde commune. Q-B03 reste à arbitrer.

| Objet | Invariants |
|---|---|
| Obligation | Dette obligatoire FIXED ou BY_CATEGORY, principal figé. |
| Proposition | Facultative FIXED ou BY_CATEGORY, montant proposé figé, exclu de la dette. |
| Disponibilité libre | Facultative FREE, devise de référence, aucun montant. |
| Paiement / allocation | Phase C. Paiement indépendant, allocation entre paiement et obligation ou contribution, écriture inverse auditée. |
| Exécution / anomalie | Progression exploitable après fermeture du client et preuves minimales, codes stables. |

Recommandation. Entités dette et facultatif séparées, facultatif discriminé par mode, registre d’identité commun. Un modèle financier unique simplifie certaines lectures mais risque de faire entrer une proposition dans le principal. Des référentiels entièrement autonomes risquent une double matérialisation lors d’une évolution de configuration. Le registre commun couvre les trois variantes.

L’identité métier est `organizationId + configurationId + memberId + occurrenceKey`. Stocker le tuple canonique et un identifiant technique opaque. Pour Firestore, une réservation déterministe encodée sans ambiguïté ou hachée vérifie le tuple avant création. Une collision divergente bloque et alerte. En SQL, contrainte unique composite. La réservation, la matérialisation et l’entrée de résultat sont atomiques.

Chaque dette fige id, organisation, fiche, type, configuration, révision, fenêtre, clé et périodicité, dates civiles nominales et effectives avec fins exclusives, instants effectifs UTC, échéance et règle, fuseau de révision, devise ISO, montant en unités mineures, mode tarifaire, catégorie retenue, références et versions de preuves, instant et origine de génération, exécution et version de schéma. Conserver un libellé de type exploitable en historique. Les liens vers les preuves versionnées évitent la copie de coordonnées ou d’historiques complets. La proposition utilise les mêmes références temporelles. FREE omet le montant et conserve la devise figée selon P10/P21. Les agrégats séparent les devises.

Phase B expose l’état métier initial et la position calendaire de l’échéance selon la règle et le fuseau figés. Phase C distingue règlement non payé, partiel ou payé, retard avec solde et régularisation auditée. Les dettes passées restent consultables après archivage. Préserver paiements partiels et multiples, allocation modifiable proposée aux plus anciennes dettes, paiement anticipé sur existant, refus du surplus V1, modes paramétrables, annulations tracées, date réelle de paiement distincte de l’écriture et reçus uniques. Remises et exemptions futures s’ajoutent par écritures auditées.

## Calendrier, exécutions et anomalies

Réutiliser `domain/calendar.ts`, `domain/window-instants.ts` et les révisions immuables. DAILY suit le jour civil, WEEKLY la semaine ISO, MONTHLY le mois, QUARTERLY le trimestre, SEMI_ANNUAL le semestre, ANNUAL l’année et ONE_TIME `O:ONE`. Intersection période/fenêtre, fin exclusive, échéance calculée par la règle figée, aucun prorata. Exclure les fenêtres annulées et les trous de cessation. Une réactivation ouvre une nouvelle fenêtre. Une révision tardivement exploitée conserve ses propres règles et tarifs. Parcourir une fenêtre ouverte par horizon borné. Tester les clés candidates sur les fenêtres pertinentes même en l’absence de chevauchement UTC. Plusieurs candidats à la même clé donnent `OCCURRENCE_AMBIGUOUS`, avec références des fenêtres et escalade opérateur. Préserver les dettes existantes et poursuivre les autres clés indépendantes.

```mermaid
flowchart LR
  O[Occurrence arrivée à effet] --> C[Candidats paginés]
  R[Rattrapage confirmé] --> C
  C --> E[Preuves historiques et tarif]
  E --> T[Unité de travail et nouvelles validations]
  T --> I[Insertion idempotente]
  T --> A[Anomalie ou arrêt]
  I --> P[Progression et reprise]
  A --> P
```

Le déclencheur futur détecte des occurrences dues et délègue à une exécution persistante. Le rattrapage choisit configuration, intervalle borné et éventuellement fiches. L’aperçu fournit compteurs et anomalies avec versions et expiration. La confirmation revérifie l’autorité puis crée un traitement. Chaque lot revérifie les faits. La fiche d’exécution porte mode, périmètre canonique, acteur système ou humain, statut, lease et jeton de fencing, curseur stable, compteurs candidats/créés/existants/non-éligibles/anomalies/échecs, horodatages. Les résultats sont paginés, sans PII superflue. Prévoir une durée de conservation des détails d’exécution distincte des preuves financières.

| Classe | Codes proposés | Effet |
|---|---|---|
| Individuelle | `HISTORY_UNKNOWN`, `HISTORY_CONFLICT`, `TARIFF_MISSING` | Tracer et poursuivre selon Q-B03/Q-B12. |
| Occurrence | `OCCURRENCE_AMBIGUOUS` | Bloquer la clé, poursuivre les autres clés. |
| Configuration | `PUBLISHED_SNAPSHOT_INVALID` | Geler le périmètre jusqu’au diagnostic. |
| Transaction | `VERSION_CONFLICT` | Relecture et retries bornés puis pause. |
| Autorisation | `AUTHORIZATION_REVOKED` | Arrêt, reprise sous autorité revalidée. |
| Persistance | `PERSISTENCE_UNAVAILABLE` | Pause ou arrêt systémique, reprendre au dernier résultat durable. |

Q-B10 permet une anticipation explicite bornée. Recommandation de lancement avec anticipation désactivée tant que les preuves futures et le traitement des changements ne sont pas arbitrés. Un horizon de calendrier sert à préparer un aperçu. Une preuve de statut actuel ne prédit ni une suspension, ni une réaffectation. Préserver les données financières existantes et signaler tout écart sans correction automatique.

## Concurrence et déploiement de FutureObligations

Publication, révision, cessation, réactivation, génération et rattrapage lisent puis modifient la même garde organisation/type dans la transaction. Exemple. Si publication et génération lisent G7, la première à valider écrit G8. La seconde doit relire. Si la publication a gagné, le générateur recalcule fenêtre et révision. Si la génération a gagné, la publication voit l’obligation affectée et applique P14. La lecture seule de la garde requiert sa modification par la transaction gagnante, même lors d’une première création.

Compléter la garde de type par les versions de l’adhésion et du statut, de la tête catégorie, des preuves de participation et du statut de commission. Les mutations de ces référentiels doivent avancer des versions transactionnelles couvrant aussi les insertions auparavant absentes. Un index projeté dont le watermark est en retard ne prouve pas une absence. Le générateur reçoit des lectures bornées préparatoires, puis relit les versions et conditions critiques dans la même unité de travail et réautorise l’acteur. L’accès de l’autorité système est borné à une organisation et une exécution. Test de concurrence également pour révocation et changements historiques.

`FutureObligations.check(org, configuration, from)` reste ternaire. Vérifier le périmètre de mutation selon le prédicat intégré et rechercher sous garde tout résultat protégé dont la période effective serait touchée, avec accès indexé borné et comparaison UTC conforme à la fenêtre. Qualifier les bornes inclusives/exclusives, occurrences en cours et ponctuelles par tests de contrat. ABSENT exige un inventaire complet dans le périmètre. PRESENT bloque. UNAVAILABLE couvre erreur, projection non qualifiée ou couverture douteuse et bloque. Le traitement des objets facultatifs et le prédicat précis de chevauchement restent à recevoir avant activation. La bascule installe d’abord le lecteur réel testé avec le générateur désactivé, puis vérifie l’absence d’instances utilisant l’adaptateur transitoire et active l’écriture. Un rollback du générateur maintient le lecteur réel dès qu’une écriture a pu exister.

L’idempotence de confirmation associe une clé client à auteur, organisation, périmètre canonique et empreinte de demande. Une répétition identique retourne l’exécution, une divergence rend 409. Deux exécutions distinctes peuvent lire le même candidat et seule la transaction gagnante crée la dette. Une relance après timeout ou interruption relit le résultat durable et avance au prochain candidat. Le résultat par candidat est unique dans l’exécution, ce qui protège compteurs et reprise. Un changement de paramètres ne réécrit jamais l’obligation existante.

## Arbitrages restant ouverts

| Identifiant | Options et compromis | Recommandation et risque financier | Impact Web/Mobile et blocage |
|---|---|---|---|
| Q-B03 | Exclure sans trace simplifie le flux mais perd la régularisation. Bloquer le lot protège contre les omissions mais bloque les dossiers valides. Anomalie régularisable préserve les preuves et crée une charge de suivi. | Anomalie, aucune dette sur preuve insuffisante, réévaluation auditée puis rattrapage éventuel. | File d’anomalies commune. Bloque l’implémentation du générateur. |
| B0-ARB01 | Reporter l’anticipation limite le paiement précoce. Prévoir des garanties futures et une régularisation financière exige des règles sur les paiements déjà reçus. | Reporter l’anticipation en V1. Une baisse de droits avant effet peut rendre injustifiée une dette ou une somme déjà payée. | Même capacité indisponible sur les deux clients. Bloque l’anticipation. |
| B0-ARB02 | Conserver tous les rattachements lors d’une suspension préserve F01/F02. Modifier automatiquement catégories, participations ou accès induit des effets sur plusieurs domaines. | Statut de fiche seul, exclusion au début effectif si suspension prouvée, dettes antérieures conservées. Examiner SUSPENDED → INACTIVE et les dates de prise d’effet. | Actions et motifs servis par l’API. Bloque le contrat de transition concerné. |
| B0-ARB03 | Protéger seulement les dettes laisse évoluer les propositions déjà présentées. Protéger aussi les propositions chiffrées réduit la flexibilité, et inclure FREE réduit encore les mutations. | Proposition de protéger les engagements chiffrés et toute disponibilité avec paiement en C. Définir le traitement de FREE et des phases prépaiement. | Erreurs communes sur les mutations de configuration. Bloque l’activation du lecteur/générateur. |
| B0-ARB04 | Référencer les faits civils dans leur fuseau de saisie préserve le sens historique. Choisir un fuseau commun pour les imports facilite les comparaisons mais requiert une preuve et peut déplacer un jour limite. | Conserver fuseau et preuve par fait, déclarer indéterminée une frontière non documentée. | Même indication de preuve insuffisante. Bloque les cas de conversion non résolus. |

Voir [historique](IKBS-F03-B0-MODELE-HISTORIQUE-ET-ELIGIBILITE.md), [API](IKBS-F03-B0-CONTRATS-API-WEB-MOBILE.md) et [plan et matrice](IKBS-F03-B0-PLAN-IMPLEMENTATION-ET-QUALIFICATION.md).

**Verdict B0 — conception avec arbitrages résiduels, soumise à réception humaine.**

## Arbitrage PUB-LEGACY-01

Une publication dépourvue de mode attesté reste indéterminée lorsque le mode est nécessaire pour décider de l'éligibilité. Le résultat porte `PUBLICATION_MODE_UNKNOWN` et conserve les références utiles. Aucun effet financier n'est créé. STANDARD exclut une publication HISTORICAL. CATCHUP la traite seulement si les autres preuves permettent l'éligibilité. Le champ absent et la date courante ne suffisent pas à qualifier le mode. Une régularisation exige des preuves, une autorisation distincte et un audit. [Application S3](IKBS-F03-B1d-B2b-S3-ORCHESTRATION-TRANSACTIONS.md#pub-legacy-01)
