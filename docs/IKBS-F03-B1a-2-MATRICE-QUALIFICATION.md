# IKBS — F03-B1a-2 · Matrice de qualification

Les verdicts concernent la preuve indiquée. La réception humaine F03-B1a-2 reste **NOT_VERIFIED**. La réception antérieure INT20–24 et INT26 est reprise comme contexte. INT25 reste **FAIL** pour la recette opérateur d’origine.

## Lot A — Publication

| Contrôle | Preuve | Verdict |
| --- | --- | --- |
| Reproduction exacte AALD | Session opérateur indisponible. | BLOCKED |
| Publication et refus de dossier incomplet, de version et d’habilitation | Régression Chrome ECH et suite HTTP Fastify. | PASS |
| Succès 201, GET en échec, GET seul au nouvel essai, double clic | Chrome et interception CDP de la relecture, trace `A-GET-DOUBLE`. | PASS |
| Réponse perdue après mutation et fenêtre future | Chrome `A-RÉPONSE-PERDUE` coupe la réponse 201, constate l’avertissement puis relit l’unique fenêtre `SCHEDULED`. | PASS |

## Lot B — Username

| Contrôle | Preuve | Verdict |
| --- | --- | --- |
| Séparation fiche, identité, appartenance et registre d’alias | Lecture des repositories, du provisionnement et de la résolution de login. | PASS |
| Non-régression des alias existants | Suite mémoire d’authentification. | PASS |
| Génération, normalisation complète, collision interorganisation et écritures concurrentes | Aucun scénario de création avec réservation globale livré. | BLOCKED |
| Invitation et connexion de bout en bout avec username généré | Flux dépendant de la réservation globale. | BLOCKED |

## Lot C — Confidentialité

| Contrôle | Preuve | Verdict |
| --- | --- | --- |
| Droits explicites d’annuaire, refus sans habilitation, accès personnel et refus d’accès aux tiers | Tests HTTP et Chrome `C-ESPACE-PERSONNEL`. | PASS |
| Commissions et mandats de l’utilisateur | Test HTTP de rattachement et filtrage. | PASS |
| Isolation | Tests HTTP membres et participation, identifiants d’organisation transmis par les routes. | PASS |
| Audit exhaustif des projections et états de cycle de vie en Chrome | Seuls les scénarios indiqués ont été rejoués. | NOT_VERIFIED |

## Lot D — Fondateur

| Contrôle | Preuve | Verdict |
| --- | --- | --- |
| Approbation avec date et fuseau, sans champs, ou fuseau seul | Tests HTTP et Chrome `D-CHROME` pour le parcours sans champs. | PASS |
| Complétion personnelle après réglage du fuseau et protection contre le nouvel enregistrement | Tests HTTP et parcours Chrome. | PASS |
| Date seule, conservation d’une déclaration en attente | Refus explicite testé. Choix métier requis pour la conservation. | BLOCKED |
| Absence d’adhésion inventée et refus de génération financière | Contrats et tests d’adhésion. Génération réelle hors intégration de ce lot. | NOT_VERIFIED |

## Lot E — Ergonomie

| Contrôle | Preuve | Verdict |
| --- | --- | --- |
| Champs requis du formulaire public et formulaires existants | Revue des rendus et validations. | PASS |
| Tri global des membres avant pagination | Tests HTTP et Chrome `E-TRI-MEMBRES`. | PASS |
| Autres registres prioritaires | Couverture restante. | BLOCKED |
| Icônes et libellés des actions des fonctions | Inspection du composant et build. Vérification visuelle indépendante à faire. | NOT_VERIFIED |

## Lot F — Journal des statuts

| Contrôle | Preuve | Verdict |
| --- | --- | --- |
| Création, transitions autorisées, ordre, concurrence et rollback | Tests HTTP et repositories sur mémoire et Firestore Emulator. | PASS |
| Fiche héritée et absence d’événement initial fabriqué | Tests HTTP et Chrome `F-CHROME`. | PASS |
| Journal paginé, protection du détail d’audit et projection personnelle | Tests HTTP et parcours Chrome sur fiche. | PASS |
| Contrôles d’autorisation réévaluée pendant une course et preuve exhaustive des intervalles | Sondes dédiées incomplètes. | NOT_VERIFIED |
| Suspension complète, historique ancien, corrections | Travaux B1a-3 à B1a-5. | NOT_VERIFIED |

## Lot G — Cumul

| Contrôle | Preuve | Verdict |
| --- | --- | --- |
| Unitaire et intégration mémoire backend | 307 réussis, 23 ignorés. | PASS |
| Intégration Firestore Emulator | 367 réussis. Le CLI calendrier est refusé par son garde, échec déjà observé en INT. | FAIL |
| Frontend Node | 31 réussis, 1 ignoré. | PASS |
| TypeScript, lint ciblé, builds | Exécutés dans les copies. | PASS |
| Parcours Chrome adhésion, espace personnel et historique | Lanceur jetable, preuves listées ci-dessus. | PASS |
| Recette humaine exhaustive | Scénarios manuels préparés, réception attendue. | NOT_VERIFIED |
| Préservation des services permanents | Aucun redémarrage ni écriture de recette, mêmes PID d’écoute, Next.js 200. | PASS |
| Disponibilité finale de Fastify permanent | Sonde HTTP et moteur Docker sans réponse dans le délai observé. | NOT_VERIFIED |

## Traçabilité des observations

| Observation | Lot | Verdict | Résultat |
| --- | --- | --- | --- |
| OBS01 | E | PASS | Champs obligatoires signalés dans le formulaire public ciblé. |
| OBS02 | B | BLOCKED | Username automatique et unicité globale à terminer. |
| OBS03 | B | BLOCKED | Connexion existante couverte, parcours invitation avec nouvel alias indisponible. |
| OBS04 | C | PASS | Espace personnel et restriction de l’annuaire vérifiés. |
| OBS05 | E | BLOCKED | Tri Membres vérifié, autres registres incomplets. |
| OBS06 | D | BLOCKED | Approbation sans informations initiales vérifiée, décision date seule attendue. |
| OBS07 | E | NOT_VERIFIED | Icônes et libellés livrés, contrôle visuel indépendant à faire. |
| OBS08 | A | BLOCKED | Correction isolée qualifiée sur plusieurs cas, reproduction AALD absente. |
| OBS09 | F | NOT_VERIFIED | Rattachement au journal retenu pour la lecture de cette matrice. La mission ne fournit pas de description OBS09 permettant une réception distincte. |
| OBS10 | Futur | NOT_VERIFIED | Cotisations individuelles réservées aux jalons d’éligibilité et d’obligations. |
