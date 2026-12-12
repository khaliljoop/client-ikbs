# F03-B1a-1-R2 — Consolidation finale de l’adhésion

## Décisions et préflight

Q01 reçoit R1 avec réserves hors intégration permanente. Q02 refuse une journée civile entièrement inexistante dans le fuseau métier. Q03 accepte une journée existante dont minuit est répété ou sauté et conserve la seule précision civile. Q04 conditionne la livraison au parc réel de consommateurs, sans prérequis de portage Flutter en l’absence de client mobile Fastify actif identifié. Q05 place R2 avant toute intégration et avant B1a-2.

Les bases `master` étaient `967e50bec200065847cdde7072cbf99d9d69ff60` côté backend (arbre propre) et `eeaac15e770ae2d7ddcc758c5e076d20582e325d` côté frontend (livrables documentaires préexistants préservés). Les deux empreintes R1 correspondent à l’inventaire R1. Application contrôlée uniquement sur des archives de HEAD avec les dépendances déjà installées, sans .env réel. Versions Node 24.18.0, TypeScript 5.9.3, Vitest 4.1.11, Fastify 5.12.1, Firebase Admin 14.3.0, Next.js 16.3.5, ICU 78.3 et tzdata 2026b.

## Corrections et qualification temporelle

Le domaine valide le format grégorien, l’existence de la journée civile et la limite future. Pour établir l’existence, il cherche une intersection d’un segment UTC projeté par l’offset ICU avec la journée civile demandée. Le milieu nominal UTC fournit un témoin rapide lorsqu’il se projette sur la date. Sinon la recherche couvre 72 heures, avec un décalage maximal d’un jour et des sondes horaires. Chaque changement d’offset détecté est localisé par dichotomie à la milliseconde, ce qui permet de reconnaître un segment de journée même court. La borne horaire s’appuie sur l’espacement des transitions dans les données IANA utilisées par le runtime. Une mise à jour ICU/tzdata doit maintenir cette hypothèse et rejouer les cas limites. Aucune liste d’exceptions ni instant d’adhésion dérivé. Le contrôle A3b de minuit unique reste dans son utilitaire distinct.

Fastify applique la même règle à la création manuelle et au fondateur, avant les écritures. Le navigateur envoie la chaîne civile. Le POST renvoie son DTO officiel de liste et l’identifiant ouvre la fiche. Un GET indépendant fournit `joinedOn`. Le PATCH personnel renvoie le détail officiel et conserve la date. La revue isole les valeurs par demande et les erreurs de lecture restent distinctes du résultat de mutation.

| ID | Verdict | Contrôle |
|---|---|---|
| TMP-R2-01–03 | PASS | Jour Dakar, bissextile 2024 et invalide 2023 dans les tests du domaine. |
| TMP-R2-04–06 | PASS | Apia 2011-12-30 refusé, jours adjacents acceptés. POST invalide sans fiche. |
| TMP-R2-07–08 | PASS | La Havane 2020-11-01 et São Paulo 2018-11-04. Refus de minuit unique par la primitive de publication, admission civile sans instant. |
| TMP-R2-09–12 | PASS | Futur, date du jour, fuseau absent et invalide. |
| TMP-R2-13–14 | PASS | Approbation Apia refusée avec inventaire inchangé. Approbation La Havane et relecture sur Firestore. |
| TMP-R2-15 | PASS | Dakar et Kiritimati autour du changement de jour sur l’horloge injectée. |
| TMP-R2-16 | PASS | Bornes ambiguë et inexistante refusées par la primitive de publication. Suites de calendrier et publication rejouées. |
| TMP-R2-17–18 | PASS | Ancienne fiche null, lecture sans écriture, déclaration et provenance relues. |

### Fondateur et réserves

| IDs | Contrôles rejoués |
|---|---|
| FON01–FON10 | Date et fuseau requis, invalides et futurs refusés, date civile différée auditée, approbation d’une demande en attente et paramètres persistés. |
| FON11–FON14 | Fiche, appartenance et rôle relus. Deux opérateurs distincts en concurrence, un seul succès. |
| FON15–FON16 | Erreur après mise en tampon des écritures, demande toujours en attente et reprise. Test d’accès et relance d’invitation sur Auth Emulator. |
| FON17–FON22 | Refus RBAC, révocation concurrente, session expirée et CSRF, demande publique et accès du fondateur. |
| LEG03, LEG04, PER08 | Inventaire avant/après GET, édition et absence de complétion automatique de la fiche ancienne. |
| SEC04, SEC05 | Révocation avant mutation, session invalide ou expirée et absence de création. |
| TMP06 | Clos par la matrice TMP-R2, sous réserve des résultats finaux consignés ci-dessous. |

## Livrables

[Patches backend](IKBS-F03-B1a-1-R2-BE-CONSOLIDE.patch) et [frontend](IKBS-F03-B1a-1-R2-FE-CONSOLIDE.patch), directement applicables aux bases ci-dessus. [Empreintes et fichiers](ikbs-f03-b1a-1-r2/patches.txt), contrôle direct et inverse réussis dans les copies. [Contrats](IKBS-F03-B1a-1-R2-CONTRATS-API-WEB-MOBILE.md), [inventaire](IKBS-F03-B1a-1-R2-COMPATIBILITE-CONSOMMATEURS.md), [recette humaine](IKBS-F03-B1a-1-R2-RECETTE-HUMAINE.md) et [plan d’intégration](IKBS-F03-B1a-1-INT-PLAN-INTEGRATION-COORDONNEE.md).

## Matrice Chrome

| ID | Verdict | Observation |
|---|---|---|
| FE04 | PASS | Date future refusée, date et courriel conservés. |
| FE05 | PASS | Calendrier absent expliqué, lien conditionné au droit. |
| FE09 | PASS | Fiche renommée et date inchangée. |
| FE16 | PASS | Deux clics synchrones et une seule écriture à la création, idem sur la confirmation. |
| FE17 | PASS | Saisies conservées après refus de date et de fuseau métier. |
| FE18 | PASS | Approbation réussie, GET liste en échec injecté, relecture seule. |
| FE19 | PASS | Le lecteur consulte, l’action de modification est absente et le POST Fastify est refusé. |
| FE20 | PASS | GET interorganisation refusé. |
| FE21 | PASS | Une lecture de fiche est retenue, changement d’espace et aucune donnée obsolète affichée. |
| FE22 | PASS | Fiche Web à 390 px sans débordement. |
| R2-FE01 | PASS | Le détail officiel fournit la date après création. |
| R2-FE02 | PASS | POST réussi puis erreur de consultation injectée. |
| R2-FE03 | PASS | Relance du GET, identifiant conservé et compteur POST inchangé. |
| R2-FE04 | PASS | Apia 2011-12-30 refusé depuis le formulaire. |
| R2-FE05 | PASS | Approbation La Havane et détail du fondateur relu. |
| R2-FE06 | PASS | « Non renseignée » après édition d’une ancienne fiche. |
| R2-FE07 | PASS | Formulaire vide sur la demande suivante. |
| R2-FE08 | PASS | Lien absent pour le profil d’écriture sans droit de lecture des paramètres. |
| R2-FE09 | PASS | Charge du PATCH sans date d’adhésion. |
| R2-FE10 | PASS | Relance de lecture après approbation sans second PATCH. |

Le premier passage a montré que l’injection d’un unique GET pouvait être consommée par le cycle de montage supplémentaire de React en développement. Le scénario final maintient l’injection jusqu’à l’erreur visible et la retire avant la relance. Les trois recettes A4d, A4e et A4e-R1 ont réussi. [Traces Chrome](ikbs-f03-b1a-1-r2/chrome.txt) et [capture Web à 390 px](ikbs-f03-b1a-1-r2/fiche-adhesion-mobile.png). L’essai responsive porte sur Next.js dans Chrome.

## Résultats finaux et verdicts

| Suite | Réussis | Échoués | Ignorés |
|---|---:|---:|---:|
| Backend en mémoire | 291 | 0 | 23 |
| Backend sur Auth et Firestore Emulator | 351 | 1 | 0 |
| Frontend Node | 31 | 0 | 1 |

Dix tests calendaires supplémentaires expliquent l’écart avec R1. Les suites backend complètes ont été exécutées après le dernier changement backend et l’ajout des tests. La suite Node a été rejouée après l’ajustement final du scénario Chrome. TypeScript, ESLint ciblé et builds des deux copies réussis. L’échec DT-R3-01 a la même signature et le même périmètre que R1 dans le test CLI d’inspection `qualifies the dedicated migration command with process inspection`. Aucun nouvel échec inexpliqué. DT-R3-02, DT-R3-03, DT-A4E-01, DT-A4E-02, AFF19 et DET03 conservent leurs échéances. [Preuves des suites](ikbs-f03-b1a-1-r2/tests.txt).

Conteneur permanent et heure de démarrage identiques, mêmes PID et écoutes, deux bootstraps à 0. Aucune lecture de données métier permanentes. Ports de recette libres et fichier d’identifiants supprimé. [Avant](ikbs-f03-b1a-1-r2/services-avant.txt) et [après](ikbs-f03-b1a-1-r2/services-apres.txt).

- **Backend isolé** — PASS, avec conservation de la dette CLI historique acceptée. TMP06 clos.
- **Frontend isolé** — PASS. Les vingt contrôles Web complémentaires ont été exécutés.
- **Compatibilité** — Web et Fastify à livrer ensemble. Aucun consommateur Flutter actif de ces routes identifié dans le périmètre inspecté. Confirmation du parc externe avant bascule.
- **Réception humaine** — en attente. La matrice dédiée reste vierge.
- **Aptitude technique à l’intégration** — prête pour une fenêtre coordonnée sous les préconditions du plan.
- **Autorisation d’intégration permanente** — NON ACCORDÉE.

Arrêt après remise pour réception humaine.
