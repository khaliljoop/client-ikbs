# F03-B1a-1-R1 — Finalisation de l’adhésion

## Préflight et livraison

Backend `master`, HEAD `967e50bec200065847cdde7072cbf99d9d69ff60`, arbre propre. Frontend `master`, HEAD `eeaac15e770ae2d7ddcc758c5e076d20582e325d`, livrables A5/B0/B1a-1 préexistants préservés. Le SHA-256 B1a-1 `1598f48ad26ed6f1e8968ba26d7a5919495d88dde730ef82f0b029a4ea270316` et l’applicabilité ont été vérifiés avant extraction. Travail sur archives de HEAD en copies isolées, sans .env des dépôts.

- [Patch backend consolidé](IKBS-F03-B1a-1-R1-BE-CONSOLIDE.patch), base backend ci-dessus. Appliquer directement sur cette base.
- [Patch frontend](IKBS-F03-B1a-1-R1-FE.patch), base frontend ci-dessus.
- [Empreintes et fichiers](ikbs-f03-b1a-1-r1/patches.txt). Les contrôles d’application et de retour arrière ont réussi.
- [Contrats Web et Mobile](IKBS-F03-B1a-1-R1-CONTRATS-API-WEB-MOBILE.md), [recette humaine](IKBS-F03-B1a-1-R1-RECETTE-HUMAINE.md), [reproduction](ikbs-f03-b1a-1-r1/README.md) et [transition B1a-2](IKBS-F03-B1a-2-TRANSITION-JOURNAL-STATUTS.md).

Le formulaire de revue reçoit la date réelle du fondateur et le fuseau. Fastify valide la date civile, la référence temporelle et le fuseau, puis enregistre l’auteur issu de la réautorisation. Le service de paramètres initialise le fuseau avec devise null. En Firestore, paramètres, fiche, identité IKBS éventuelle, appartenance, rôle et état de la demande rejoignent la même unité de travail. La création Firebase Auth éventuelle et l’invitation relèvent de la reprise post-commit existante. La validation d’une demande en attente par deux opérateurs reste protégée par la transaction. Les reprises d’invitation ne changent pas la déclaration.

La revue conserve ses saisies sur erreur et garde un verrou de mutation. Une approbation réussie déclenche la notification puis la relecture de la liste. La relance de liste effectue un GET. Le formulaire public conserve son contrat. La création manuelle envoie `joinedOn` directement, avec lien de paramètres selon les droits lorsque le calendrier manque. La fiche présente la date ou « Non renseignée » et l’édition ordinaire exclut le champ. Le mapper distingue les preuves absentes et malformées pour les futurs usages internes. L’interface ne présente pas de preuve historique brute.

## Réserves B1a-1

| Contrôle | Verdict | Résultat |
|---|---|---|
| LEG03 | PASS | Instant de mise à jour et document comparés par lecture indépendante avant et après GET sur émulateur. |
| LEG04 | PASS | PATCH de fiche ancienne et relecture avec `joinedOn: null`. |
| TMP06 | BLOCKED | La sonde distingue Apia 2011-12-30 sauté et Havana 2020-11-01 à minuit répété. Les deux déclarations civiles entrent dans le modèle et la conversion en minuit unique est refusée. Arbitrer le refus du jour sauté ou une déclaration avec preuve de fuseau d’origine distincte. |
| PER08 | PASS | Le document ancien ne reçoit pas de déclaration au GET ni au PATCH personnel. |
| SEC04 | PASS | Révocation entre la décision initiale et la transaction, HTTP 404 par masquage et aucune fiche créée. |
| SEC05 | PASS | Cookie invalide et session expirée refusés à 401, absence de la fiche candidate. |

## Matrice fondateur

| ID | Verdict | Preuve |
|---|---|---|
| FON01 | PASS | Fastify et Chrome, approbation réelle. |
| FON02 | PASS | Date omise refusée. |
| FON03 | PASS | Fuseau omis refusé. |
| FON04 | PASS | Jour bissextile invalide refusé. |
| FON05 | PASS | Date future refusée. |
| FON06 | PASS | Fuseau inconnu refusé. |
| FON07 | PASS | Demande en attente déjà persistée, approuvée dans Chrome. |
| FON08 | PASS | 2024-02-29 conservé dans le détail après approbation. |
| FON09 | PASS | Déclaration du fondateur relue dans Firestore avec source et identité du réviseur. |
| FON10 | PASS | Africa/Dakar, version 1 et devise null relus. |
| FON11 | PASS | Lien entre membre du fondateur et appartenance. |
| FON12 | PASS | Rôle d’administrateur local et droits relus. |
| FON13 | PASS | Un succès et un conflit sur approbations répétées. |
| FON14 | PASS | Deux mutations concurrentes, un seul rattachement. |
| FON15 | PASS | Échec après écriture mise en tampon, demande toujours PENDING, aucun rattachement, nouvel essai possible. |
| FON16 | PASS | Rejeu après rollback et relance d’invitation contrôlée sur Auth Emulator. |
| FON17 | PASS | Demandeur refusé sur la route d’approbation. |
| FON18 | PASS | Révocation injectée avant la transaction. |
| FON19 | PASS | Session du réviseur expirée, HTTP 401. |
| FON20 | PASS | Marqueur CSRF manquant sur le PATCH, HTTP 403. |
| FON21 | PASS | Prise en charge de la soumission publique existante dans les suites de demandes. |
| FON22 | PASS | Invitation, choix de mot de passe sur émulateur et accès du fondateur. |

## Matrice Web

| ID | Verdict | Preuve ou limite |
|---|---|---|
| FE01 | PASS | Création dans Chrome. |
| FE02 | PASS | Champ requis dans le formulaire et refus HTTP de l’omission. |
| FE03 | PASS | 2024-02-29 saisi et affiché 29/02/2024 après relecture. |
| FE04 | NOT_VERIFIED | Refus Fastify testé, interaction Chrome dédiée à rejouer. |
| FE05 | NOT_VERIFIED | Traitement de l’erreur et lien conditionnel livrés, parcours Chrome à rejouer. |
| FE06 | PASS | Création et navigation vers la fiche. |
| FE07 | PASS | Date relue dans Chrome. |
| FE08 | PASS | « Non renseignée » sur fixture ancienne dans Chrome. |
| FE09 | NOT_VERIFIED | Conservation vérifiée côté API, édition Chrome à rejouer. |
| FE10 | PASS | Refus HTTP du PATCH et champ absent de l’édition. |
| FE11 | PASS | Section visible dans Chrome. |
| FE12 | PASS | Fuseau IANA saisi dans Chrome. |
| FE13 | PASS | Mutation réelle via Next.js/Fastify. |
| FE14 | PASS | Fuseau relu par API dans le navigateur. |
| FE15 | PASS | Fiche du fondateur relue par API dans le navigateur. |
| FE16 | NOT_VERIFIED | Verrou de soumission en place. Race vérifiée côté API. |
| FE17–18 | NOT_VERIFIED | Saisies conservées par le formulaire et GET indépendant. Pas d’injection Chrome d’erreur ou de rafraîchissement. |
| FE19–20 | NOT_VERIFIED | Refus et isolation démontrés côté API. Scénarios Chrome lecteur et refus à compléter. |
| FE21–22 | NOT_VERIFIED | Annulation des lectures existante. Changement de contexte et mobile à recevoir. |
| FE23 | PASS | Formulaire public préservé et tests de demande rejoués. |
| FE24 | PASS | Suites catégories et commissions réussies sur émulateur. |

La réception humaine reste à effectuer séparément.

## Résultats exacts

| Suite | Réussis | Échoués | Ignorés |
|---|---:|---:|---:|
| Référence B1a-1, mémoire | 281 | 0 | 23 |
| Référence B1a-1, émulateurs | 341 | 1 | 0 |
| R1, suite mémoire | 281 | 0 | 23 |
| R1, suite émulateurs | 341 | 1 | 0 |
| R1, rejeu ciblé membres, approbation et invitation sur émulateurs | 7 | 0 | 0 |
| R1, rejeu ciblé final approbation après ajout des sondes d’expiration, CSRF et provenance | 3 | 0 | 0 |
| Frontend Node | 31 | 0 | 1 |

La référence est celle du patch isolé B1a-1 dont l’empreinte a été vérifiée. Les sondes R1 ajoutées après les suites complètes ont été rejouées spécifiquement, sans cumul des chiffres. TypeScript backend application et tests, ESLint ciblé, build backend, TypeScript frontend, ESLint ciblé et build Next.js ont réussi. Le premier build Next.js a signalé l’absence de `IKBS_API_ORIGIN` dans l’environnement vidé. Le rejeu avec l’origine loopback explicite a réussi. A4d, A4e et A4e-R1 ont été rejouées avec succès dans Chrome. Les fixtures A4e et R1 qui créent un membre transmettent la date. Les preuves principales et la capture mobile ou responsive restent distinctes. La capture livrée correspond à la fiche sur ordinateur.

L’unique échec de la suite émulateur est le contrôle CLI `qualifies the dedicated migration command with process inspection`. DT-R3-01 reste accepté dans son périmètre historique. DT-R3-02, DT-R3-03, DT-A4E-01, DT-A4E-02, AFF19 et DET03 gardent leur échéance. La preuve de tests et [la capture de la fiche](ikbs-f03-b1a-1-r1/fiche-adhesion.png) sont expurgées.

Le conteneur permanent, son heure de démarrage et les deux bootstraps à 0 sont identiques au préflight. Les écoutes habituelles ont conservé leurs PID. Les ports jetables 18082, 19098, 19152, 19153, 18471 et 18472 ont été libérés. Le dépôt backend actif est propre. Les ajouts frontend actifs sont les livrables documentaires et les preuves, avec mise à jour de la transition.

**Backend et frontend : PASS AVEC RÉSERVES en recette isolée.** Le blocage fondateur de B1a-1 est levé dans la copie isolée. **Intégrabilité permanente : BLOCKED** jusqu’à l’arbitrage TMP06, la confirmation de compatibilité des consommateurs mobiles et la réception humaine. Les scénarios Web restant à rejouer figurent dans la matrice. Arrêt avant intégration et B1a-2.
