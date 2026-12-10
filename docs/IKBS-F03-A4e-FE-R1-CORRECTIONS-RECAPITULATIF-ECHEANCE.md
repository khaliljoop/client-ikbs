# IKBS F03-A4e-FE-R1 — Récapitulatif et échéance

## Diagnostic

**ANO-A4E-01, défaut d’affichage reproduit.** Le récapitulatif appelait `TargetSummary` sans contexte catalogue. `PriceSummary` affichait directement `categoryId`. Les libellés sélectionnés étaient conservés dans les composants d’édition et disparaissaient au changement d’étape ou à la réouverture. Les dates, montants et références du DTO étaient corrects.

**ANO-A4E-02, blocage métier reproduit sur un brouillon incomplet.** Un brouillon synthétique enregistré sans échéance a conservé `paymentDeadlineRule: null` après le ciblage. La validation Fastify renvoie `DEADLINE_RULE_REQUIRED` sur `paymentDeadlineRule` et la publication directe retourne HTTP 409 `CONTRIBUTION_CONFIGURATION_PUBLICATION_INVALID`. Un second brouillon, complet avant ajout du ciblage, a conservé sa règle et passé la validation. Aucune perte n’a été constatée dans les scénarios synthétiques de sélection, enregistrement et relecture. La valeur présente dans le brouillon IKBS DEMO d’origine reste inconnue. Aucun brouillon permanent n’a été consulté.

Préflight réalisé en préservant les sources A4e déjà présentes dans le répertoire de travail. La preuve avant correction a été produite sur une copie de cet état avec Fastify intégré. L’API permanente est restée HTTP 200, démarrage du 10 décembre 2026 à 20:54:21 UTC. Les bootstraps super-admin et organisation sont tous deux à 0. Auth et Firestore permanents restent aux PID 9585 et 9670. Les modifications portent sur le frontend et les recettes. Le backend est resté en lecture seule.

## Correction des libellés

`BusinessReferences` mutualise les libellés dans la fiche, son éditeur et son historique. Le cache mémoire est propre à la fiche et à la session par organisation et capacités. Les choix de l’utilisateur alimentent le cache. Les lectures des références sont dédupliquées par type et UUID, avec quatre requêtes simultanées au maximum. Les récapitulatifs paginent les références par groupes de 20 et les révisions repliées ne chargent pas leurs libellés. Aucun catalogue n’est parcouru en entier. Les montants restent exprimés dans leur devise et les mutations transmettent les UUID.

Les types, catégories et commissions utilisent leurs routes de détail soumises aux droits catalogue. L’annuaire de membres fournit uniquement les champs métier de la sélection. Pour un membre relu depuis un brouillon, le résolveur consulte une page partagée de 20 fiches et réutilise les choix du sélecteur. Si la fiche est au-delà de cette page et inconnue du sélecteur, le libellé reste explicitement indisponible. La route de détail membre peut inclure des coordonnées lorsque `members.write` est accordé et elle n’est pas utilisée par ce résolveur.

Une référence archivée continue à afficher le code et le libellé accessibles avec son statut. Les révisions précisent que les libellés proviennent des catalogues actuels. Une référence absente ou un catalogue interdit a un état explicite et un identifiant secondaire. La résolution des libellés ne conditionne ni la validation ni l’autorisation de publier.

## Correction ergonomique de l’échéance

La validation officielle reste `GET /validation`. `PUT /draft` accepte des règles incomplètes, y compris une échéance nulle, tandis que la validation et la publication contrôlent la compatibilité. Les variantes observées dans le schéma actif sont `PERIOD_END`, `DAYS_AFTER_EFFECTIVE_START` avec `days` entier de 0 à 3660, et `CALENDAR_DAY` avec `day` et `monthInPeriod` selon la périodicité. Le jour hebdomadaire est limité à 1–7. Les mois dans le trimestre, semestre et l’année sont vérifiés par le domaine. Une périodicité journalière refuse le jour calendaire à la validation.

Le message de vérification dirige vers **Périodicité et calendrier**, cible le champ de règle et présente le diagnostic technique dans un détail refermable. Le blocage de publication affiche sa raison, notamment une sauvegarde nécessaire, une règle non validée, un ciblage absent ou une relecture après conflit. Le test confirme le processus d’enregistrement explicite, nouvelle validation, puis confirmation humaine. Aucune règle par défaut ni modification automatique des brouillons.

## Qualification et reproduction humaine

Lancer depuis le frontend :

```sh
bash tests/contribution-publications-browser/run.sh --manual
```

Ouvrir `http://127.0.0.1:18472/espace/A4400001/cotisations/configurations` après connexion avec l’administrateur du fichier temporaire annoncé par le lanceur. Le mode manuel crée deux brouillons dans les émulateurs jetables.

1. Ouvrir **Recette R1 — ciblage et tarifs par catégorie**, puis **Vérification**. Vérifier les deux catégories par leurs codes et libellés, leurs montants et la règle de fin de période.
2. Ouvrir **Recette R1 — échéance à compléter**, puis **Publication → Vérifier les règles**. Vérifier le refus et utiliser **Compléter la règle d’échéance**.
3. Choisir une règle, enregistrer le brouillon puis relancer la validation à l’étape Publication. Le bouton devient disponible. Une confirmation explicite reste nécessaire.
4. Arrêter avec Ctrl+C. Le lanceur retire le fichier d’identifiants et termine ses seuls services.

La recette automatisée corrective démarre avec `bash tests/contribution-publications-r1-browser/run.sh`. Les captures et valeurs expurgées figurent dans [les preuves R1](ikbs-f03-a4e-fe-r1/README.md).

## Matrice LIB

| ID | Verdict | Preuve |
|---|---|---|
| LIB01 | PASS | Libellé et code de catégorie ciblée dans le récapitulatif. |
| LIB02 | PASS | Deux catégories ciblées, codes distincts malgré des noms identiques. |
| LIB03 | PASS | Deux catégories tarifaires et montants conservés à la publication. |
| LIB04 | PASS | Libellé de la commission ciblée. |
| LIB05 | PASS | Résolution de deux commissions dans le même récapitulatif. |
| LIB06 | PASS | Nom de fiche membre issu de l’annuaire. |
| LIB07 | PASS | Catégorie réellement archivée, référence toujours lisible dans l’historique. |
| LIB08 | PASS | Affichage explicite sur un HTTP 404 catalogue injecté uniquement pour cette lecture Chrome. |
| LIB09 | PASS | Profil publisher sans accès aux catégories, état « Informations non accessibles ». |
| LIB10 | PASS | Fiche inaccessible depuis l’autre organisation et absence du libellé précédent. |
| LIB11 | PASS | Reprise d’un brouillon complet et résolution de ses références. |
| LIB12 | PASS | Libellés de l’historique et détail publié, UUID et montants conservés. |

## Matrice ECH

| ID | Verdict | Preuve |
|---|---|---|
| ECH01 | PASS | Échéance nulle, validation défavorable, publication HTTP 409 et bouton inactif. |
| ECH02 | PASS | Fin de période relue dans le brouillon complet. |
| ECH03 | PASS | Sélection de 12 jours, requête PUT et réponse Fastify concordantes. |
| ECH04 | PASS | Enregistrement du jour calendaire 15 pour une périodicité mensuelle. |
| ECH05 | PASS | Conservation après modification du ciblage. |
| ECH06 | PASS | Conservation après modification du tarif et relecture. |
| ECH07 | PASS | Règle restituée après réouverture de la fiche. |
| ECH08 | PASS | Brouillon complet initialement sans ciblage, conservé après son ajout. |
| ECH09 | PASS | Correction explicite du brouillon historique incomplet. |
| ECH10 | PASS | Règle figée dans la révision publiée puis reprise dans le brouillon suivant. |
| ECH11 | PASS | Conflit transactionnel HTTP 409, relecture explicite et conservation. |
| ECH12 | PASS | Navigation vers l’étape calendrier et focus exact sur le sélecteur. |
| ECH13 | PASS | Activation du bouton après sauvegarde et validation favorable. |
| ECH14 | PASS | Confirmation navigateur, HTTP 201, puis lecture de la révision publiée. |
| ECH15 | PASS | Jour calendaire incompatible avec DAILY, diagnostic de validation puis publication HTTP 409. |

## Non-régression

- `node --test tests/*.test.mjs` donne 31 réussites, 0 échec et 1 scénario HTTPS conditionnel ignoré dans ce lancement. Le scénario conditionnel est exécuté séparément et reste identifiable dans les preuves.
- TypeScript, ESLint ciblé sans avertissement, build Next.js et `git diff --check` réussis.
- Recettes Chrome A4d et A4e réussies sur Fastify et émulateurs jetables. R1 a vérifié 27 contrôles sur 27. Le cas LIB08 utilise un 404 injecté côté navigateur, les autres parcours utilisent les réponses des services de recette.
- Lors du premier essai étendu R1, la création simultanée des deux commissions de préparation a reçu HTTP 500, avec la signature Firestore « Transaction is invalid or closed ». Le résultat est conservé. Le scénario R1 prépare ces commissions en série au rejeu. Aucun changement backend ou retry métier.
- Les services jetables et leurs identifiants ont été arrêtés et retirés à l’issue des recettes. Les ports sont libres.

Les changements frontend concernent `BusinessReferences.tsx`, `reference-label.ts`, `ReferencePicker.tsx`, `TargetingFields.tsx`, `PricingFields.tsx`, `PublicationHistory.tsx`, `ConfigurationEditor.tsx`, `ConfigurationChecks.tsx`, `ScheduleFields.tsx` et `presentation.ts`. La recette R1, la préparation des fixtures manuelles et les deux scripts de non-régression ont été ajustés. Les preuves n’incluent aucune donnée réelle.

**Verdict fonctionnel R1 PASS** pour la correction de libellés et l’orientation après le refus normal d’une échéance absente. La cause du cas permanent est **NOT_VERIFIED**. La recette originale d’IKBS DEMO reste hors des opérations effectuées.

## Test Chrome HTTPS historique

Les exécutions ci-dessous sont distinctes des recettes avec Fastify réel. Le test historique porte aussi sur des parcours d’authentification et d’espaces qui précèdent A4e. Les résultats bruts restent visibles.

| Passage | Résultat |
|---|---|
| Candidat R1 pendant les autres recettes | FAIL · délai maximal de 240 s atteint. |
| Candidat R1 rejoué seul | FAIL · délai maximal de 240 s atteint. |
| Référence A4e exacte avant R1, exécutée seule | FAIL · même délai maximal de 240 s atteint. |

Le symptôme est reproductible sur la référence avant R1. La cause du délai reste indéterminée. Aucune intervention sur le sélecteur multi-organisation ou sur le test historique.

Les 27 PASS des matrices sont des résultats automatisés de la mission R1. Ils ne remplacent pas les six contrôles de la recette humaine A4e marqués NOT_VERIFIED.
