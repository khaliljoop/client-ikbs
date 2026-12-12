# IKBS F03-B0 — Plan d’implémentation et qualification

## Missions, critères et points d’arrêt

| Mission | Dépendances et contenu | Réception et arrêt |
|---|---|---|
| B1a | Réception B0, arbitrages sur transitions et représentation des faits civils. Adhésion, faits de statut, suspension, couverture, initialisation et corrections. | Legacy sans date inventée, atomicité journal/tête, contrôle permissions et audit. Initialisation testée en jetable. Une migration réelle exige autorisation distincte. |
| B1b | B1a, preuve de couverture A1/F02. Résolveur et lectures historiques bornées. | Trois résultats avec preuves, frontières UTC et civiles, héritage lacunaire, quatre cibles, déduplication, tarifs manquants et concurrence. Arrêt avant effets financiers. |
| B1c | Invariants B0, contrat de preuve B1b. Registre unique, obligations, facultatifs, ports, premiers DTO de consultation. | Variantes et devise figées, idempotence inter-adaptateurs et projections correctes. Activation des écritures de génération toujours fermée. |
| B1d | B1a/b/c, Q-B03 validée et protection FutureObligations reçue. Génération, aperçu/rattrapage, lots, anomalie, reprise et garde commune. | Tests sur émulateur jetable, sept fréquences, cessation, conflits UTC, exécutions répétées. Déclencheur automatique désactivé en environnement permanent. Anticipation soumise à arbitrage. |
| B1e | B1d, qualification DT-R3-02, autorisation d’intégration séparée. | Matrice concurrence/RBAC, rollback, performances, comparaison inventaire et préflight services. Basculer le lecteur réel avant toute écriture productive, vérifier les instances et prévoir un arrêt de génération sans retrait de la garde. |
| B2a | DTO B1c qualifiés, parité de contrat Web/Mobile, DT-A4E-02 avant réception finale. | Résumé, liste/détail, facultatif, archives, erreurs, pagination et isolation sur comptes synthétiques. Aucun calcul métier client. |
| B2b | B1d/e et contrats communs. | Aperçu obsolète refusé, reprise après fermeture de l’app, confirmation idempotente, suivi des anomalies et refus RBAC. |

B1a et B1c peuvent avancer en parallèle sur les contrats validés, avec interface de preuve convenue avant intégration. B1e est un point de décision explicite avant activation. Sous-mission de qualification **B1e-TX** isolée recommandée avant l’intégration du moteur. Auth mobile, première initialisation permanente et phase C nécessitent leurs propres autorisations.

## Volumétrie et concurrence

Jeux synthétiques de 100, 1 000 et 10 000 membres, configuration unique puis types multiples, sept périodicités, historique court puis dense, journalières et rattrapage de plusieurs périodes. Dimensionner d’abord les lectures. Pour M membres, C occurrences et k preuves par candidat, le pire examen exhaustif vaut M×C candidats et jusqu’à k×M×C lectures de preuves sans regroupement. Exemple de charge, 10 000 membres × 30 occurrences quotidiennes = 300 000 évaluations avant filtrage. Mesurer les lectures des gardes et versions, les requêtes de référence groupées, lectures répétées à chaque retry, écritures utiles et auxiliaires, coût des pages vides, temps par lot p50/p95/p99, mémoire maximale, contention, durée de reprise et nombre de transactions. Une lecture groupée peut réduire les allers-retours sans diminuer les lectures facturables.

Comparer lots de tailles différentes sous charge représentative, observer limites transactionnelles, et sélectionner les bornes d’après mesures et budget. Instrumenter l’émulateur pour comparaisons et erreurs. Pour le coût réel, estimer séparément lectures, écritures, stockage, index et trafic × tarifs de la région à la date de qualification. Les mesures d’émulateur ne donnent ni prix ni latence de production. Aucune mesure B1 ou chiffrage tarifaire en B0.

DT-R3-02. Rejouer des interleavings contrôlés publication/génération et deux générateurs, mais aussi changement de statut/catégorie/commission, correction historique et révocation. Capturer `Transaction is invalid or closed`, codes, état avant/après et granularité du retry. Injecter erreurs avant validation, retryable et indisponibilité persistante; interrompre un worker après commit avant retour puis vérifier reprise/compteurs et leases. Un contrôle indépendant compare identités, écritures attendues, absence de doublon ou écriture partielle, et état inchangé sur rollback. Répétitions et seuils de stabilité à arrêter avant campagne. Une anomalie transactionnelle non maîtrisée bloque l’activation.

## Dettes de référence

| Dette | Échéance |
|---|---|
| DT-R3-01 | Avant toute migration réelle, qualifier l’inspection CLI et lever l’échec historique accepté Q15 dans ce périmètre. |
| DT-R3-02 | Avant activation de la génération, qualification B1e-TX ci-dessus. |
| DT-R3-03 | Avant recréation permanente d’api-ikbs, préflight effectif des bootstraps et preuve après recréation. |
| DT-A4E-01 | Mission d’authentification dédiée. Un rejeu HTTPS favorable en A5 ne clôt pas les dépassements historiques. |
| DT-A4E-02 | Qualification finale B2, libellés et recherche groupée selon besoin démontré. |
| AFF19 | Fondations B1a/B1b, preuve de cohérence de l’historique d’affectation. |
| DET03 | B1b si les accès historiques de commission ne couvrent pas les cas et volumes requis. |

## Matrice de conception

| Contrôle | Statut de conception | Recette future |
|---|---|---|
| B0-ARCH | PASS documentaire | Contrats Fastify uniques et clients sans logique financière. |
| B0-HIST | À ARBITRER | Transitions et fuseaux, tests B1a, preuve de couverture. |
| B0-ELIG | À ARBITRER | Q-B03, tests B1b de preuve et tarification. |
| B0-OBL | PASS documentaire | Montants figés et unicité B1c. |
| B0-OPT | À ARBITRER | Protection du facultatif sous garde et agrégats séparés. |
| B0-CAL | PASS documentaire | Sept fréquences dans la future génération, DST et trous. |
| B0-GEN | BLOCKED | Attendre Q-B03 et qualifications transactionnelles pour l’activation; anticipation à arbitrer. |
| B0-CATCH | PASS documentaire | Aperçu, revalidation et bornes B1d. |
| B0-ANO | À ARBITRER | Effet financier de l’indéterminé et seuil d’arrêt. |
| B0-IDEM | PASS documentaire | Rejeu, timeout, conflit et reprise B1e. |
| B0-CONC | PASS documentaire | Interleavings, rollback et DT-R3-02. |
| B0-FUT | À ARBITRER | Périmètre facultatif et preuve d’absence sous garde. |
| B0-API | PASS documentaire | DTO, compatibilité et conformance B1c/B2. Profil auth mobile soumis à validation dédiée. |
| B0-RBAC | PASS documentaire | Vérifier isolation et révocation transactionnelle. |
| B0-PERF | NOT_VERIFIED | Mesurer les jeux et budgéter en B1e. |
| B0-COMPAT | PASS documentaire | Paiements et allocations reportés à C. |
| B0-PLAN | PASS documentaire | Réception humaine à chaque point d’arrêt. |

Les statuts qualifient les éléments de conception et leurs dépendances. Les tests techniques B1/B2 sont NOT_VERIFIED. Les services, sources et données permanentes n’ont subi aucune intervention B0.
