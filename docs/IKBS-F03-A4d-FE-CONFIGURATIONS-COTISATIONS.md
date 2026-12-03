# IKBS — F03-A4d-FE · Configurations des cotisations

## Livraison

**Cotisations → Configurations des cotisations** ouvre le registre. La création et la fiche utilisent quatre étapes accessibles depuis le clavier : informations générales, périodicité et calendrier, tarification, vérification. Les brouillons incomplets sont enregistrables. Le registre utilise la recherche, les filtres et la pagination de Fastify. L’archivage définitif demande une confirmation et conserve la consultation de la fiche.

Le préflight a confirmé que le backend intégré est propre et que le frontend contient les travaux préexistants A4a, A4b, A4c et Q1. Les contrats A3a-BE et A3a-INT ont été rapprochés des routes, schémas, politiques et services réellement intégrés. Les seules modifications de sources concernent le frontend. Les réserves AFF19 et DET03 restent applicables aux livraisons précédentes.

## Contrats et décisions

Base : `/api/v1/organizations/:organizationId/contribution-configurations`. Le code public sert à la navigation. Les requêtes utilisent l’UUID renvoyé par le profil authentifié.

| Méthode et route | Dépendances et données |
| --- | --- |
| GET base | `page`, `limit`, `search`, `status`, `contributionTypeId`. La liste contient les métadonnées, dont l’UUID du type, sans règles du brouillon. |
| GET `/:id` | Métadonnées et brouillon courant. |
| POST base | `contributionTypeId`, `name`, `description`. Le serveur génère le code CFG et le brouillon initial. |
| PATCH `/:id` | Métadonnées modifiables et version de la configuration. |
| PUT `/:id/draft` | Remplacement complet des six règles, version de configuration et version du brouillon. La fin publique est inclusive. |
| GET `/:id/validation` | `CONFIGURATION_RULES`, versions évaluées, erreurs et avertissements avec leurs chemins. |
| GET `/:id/calendar` | Fenêtre civile `from`/ `to`, limite 20 utilisée côté navigateur et continuation opaque. Les fins du DTO calendrier sont exclusives. |
| PATCH `/:id/status` | Version et statut `ARCHIVED`. |

Le backend emploie **`SEMI_ANNUAL` et `ANNUAL`**, qui diffèrent des exemples de la mission. Le registre peut afficher les statuts historiques prévus par le DTO. Les actions d’écriture sont réservées aux brouillons. L’absence de périodicité et de tarification dans le DTO de liste explique leur affichage sur la fiche. Le tableau utilise la référence de type déjà connue du filtre ou son UUID, sans requête par ligne. Le détail consulte le type si la session le permet et signale une référence archivée.

La planification conserve les dates au format civil lexical. L’interface applique les bornes structurelles connues et Fastify calcule les occurrences, les fins exclusives, les échéances et les ajustements. La pagination du calendrier utilise la continuation renvoyée. Une nouvelle version du brouillon retire les résultats périmés du formulaire. Un résultat obtenu en présence de changements locaux indique qu’il concerne la version enregistrée.

La précision monétaire provient du catalogue des devises. La conversion en unités mineures passe par des chaînes et des entiers. Lors d’une modification chiffrée, le frontend relit la devise avant le PUT. Une différence bloque l’envoi et exige de confirmer la réinitialisation des montants. Les catégories ont une recherche paginée, un code distinctif et un maximum de 200 lignes. Les sélections utilisent les UUID, écartent les doublons et proposent les catégories actives. Une référence déjà enregistrée est conservée et peut être vérifiée si la session a le droit correspondant. La validation Fastify signale également les catégories archivées. Les lignes sans montant restent des saisies locales.

Le bouton d’enregistrement chaîne création ou modification des métadonnées et remplacement des règles selon les changements. La réponse de la première mutation fixe l’UUID et les versions pour la reprise. Après un échec partiel, seules les règles en attente sont renvoyées. Le client utilise les réponses confirmées et une relecture séparée en cas de conflit. Il conserve les champs modifiés, reprend les autres valeurs du serveur et attend une nouvelle décision. Les mutations ont un verrou de soumission. Les liens internes et la fermeture ou le rechargement de la page déclenchent une confirmation en présence de changements locaux.

## Droits et limites

Fastify exige `organization.read` et `contributions.configurations.read` pour les lectures. Les mutations exigent aussi `contributions.configurations.manage`. Les libellés correspondants sont ajoutés à l’éditeur de rôles. Les paramètres, le catalogue de types et celui des catégories restent soumis à leurs propres droits. Le lecteur sans ces droits peut lire les configurations et exécuter les contrôles autorisés, avec des références UUID lorsque les libellés sont indisponibles. La création et la saisie de montants peuvent nécessiter les droits de lecture des dépendances. Un changement de politique demanderait un arbitrage distinct.

La relecture de devise détecte le changement observé avant le PUT. Le contrat ne propose aucune condition atomique de version des paramètres dans le PUT, et la validation Fastify peut signaler une devise devenue incohérente après cet instant. Le contrat de création ne fournit pas de clé d’idempotence si la réponse POST se perd après validation côté serveur. La reprise qualifiée concerne un POST confirmé suivi d’un échec de PUT. Les liens internes et les chargements de document sont couverts par l’avertissement de sortie. Les traversées d’historique client conservant le même document restent à vérifier.

## Fichiers

- DTO et services dans `src/types/contribution-configurations.ts` et `src/lib/api/contribution-configurations.ts`.
- Registre, éditeur, champs de calendrier et de prix, sélecteur et résultats dans `src/features/contribution-configurations/`.
- Trois routes sous `src/app/(organisation)/espace/[organizationCode]/cotisations/configurations/`.
- Menu, droits et libellés dans `src/config/organization-menu.ts`, `src/config/routes.ts`, `src/lib/auth/workspaces.ts` et `src/features/roles/components/RoleForm.tsx`.
- Tests ciblés dans `tests/contribution-configurations.test.mjs`. Recette réutilisant le lanceur partagé dans `tests/contribution-configurations-browser/`.
- Captures et inventaire anonymisé dans `docs/ikbs-f03-a4d/`.

## Recette humaine

Depuis la racine de `client-ikbs`, utiliser les dépendances, Chrome, Java et les émulateurs déjà disponibles sur le Mac.

```bash
bash tests/contribution-configurations-browser/run.sh --manual
```

1. Ouvrir [Connexion](http://127.0.0.1:18472/login). Le [contrôle Fastify](http://127.0.0.1:18471/health) doit répondre.
2. Lire le fichier protégé `fixtures.json` à l’emplacement affiché par le lanceur. Il contient uniquement les accès synthétiques des profils `admin`, `reader` et `denied`.
3. Dans [A4400001](http://127.0.0.1:18472/espace/A4400001/cotisations/configurations), créer un brouillon mensuel, choisir plusieurs catégories, puis vérifier les règles et le calendrier. [A4400002](http://127.0.0.1:18472/espace/A4400002/cotisations/configurations) permet de tester EUR. [A4400003](http://127.0.0.1:18472/espace/A4400003/cotisations/configurations) permet d’enregistrer un brouillon sans paramètres. [A4400004](http://127.0.0.1:18472/espace/A4400004/cotisations/configurations) sert à vérifier l’isolation.
4. Arrêter avec **Ctrl+C**. La recette automatisée utilise `bash tests/contribution-configurations-browser/run.sh --chrome`.

## Qualification du 3 décembre 2026

**Verdict technique du parcours principal — PASS.** La qualification distingue les contrôles exécutés, les cas non rejoués et une limite de contrat sur les avertissements. Réception humaine ouverte.

| ID | Verdict | Scénario et preuve |
| --- | --- | --- |
| NAV01 | PASS | Menu autorisé, routes du registre, de la création et du détail atteintes dans Chrome. |
| NAV02 | PASS | Accès direct sans droit refusé. Affichage à 390 px contrôlé sans débordement de page. |
| NAV03 | NOT_VERIFIED | Parcours clavier complet et traversée de l’historique client avec brouillon local. Le changement d’étape positionne le focus. |
| LST01 | PASS | Registre vide, puis pagination réelle, recherche par code, filtres type et statut et ouverture d’une fiche. |
| LST02 | NOT_VERIFIED | Échec de lecture du registre suivi d’une relance. |
| CRT01 | PASS | Création CODE CFG, brouillon incomplet sans paramètres, distinction entre métadonnées et brouillon. |
| CRT02 | PASS | Interruption du PUT après un POST réussi, conservation du formulaire et reprise sur le même UUID. Un seul enregistrement trouvé. |
| CRT03 | NOT_VERIFIED | Double clic de création rejoué en conditions réelles. Le formulaire utilise un verrou de soumission. |
| EDT01 | PASS | Conflit sur les métadonnées, relecture explicite, conservation du libellé local et de la description modifiée ailleurs. |
| EDT02 | PASS | Les tests ciblés vérifient les deux versions, les six règles et le corps PUT. La suite Chrome vérifie la relecture de la fin inclusive et des tarifs. |
| EDT03 | NOT_VERIFIED | Conflit concurrent propre à la version du brouillon et confirmation de sortie sur toutes les navigations. |
| PER01 | PASS | Les sept valeurs sont vérifiées par les tests ciblés et les calendriers Fastify. Hebdomadaire et ponctuelle testées dans le parcours Chrome. |
| PER02 | PASS | Fin inclusive conservée. Prévisualisation avec périodes partielles et échéances calculées par Fastify. |
| DUE01 | PASS | Trois règles exercées via Fastify. Février ramené au 28 et délai de sept jours vérifiés. |
| DUE02 | PASS | Tests ciblés des bornes −1, 0, 3660 et 3661 et des compatibilités hebdomadaire, mensuelle, annuelle, quotidienne et ponctuelle. |
| DUE03 | NOT_VERIFIED | Ajustement d’échéance au début effectif et scénarios spécifiques de jours fériés. |
| PRI01 | PASS | Deux catégories homonymes distinguées par leur code, deux tarifs enregistrés avec UUID distincts, catégorie archivée exclue du sélecteur. |
| PRI02 | PASS | Tarif fixe, tarif libre facultatif et incompatibilité du tarif libre obligatoire, référence archivée vérifiée et remontée en validation. |
| PRI03 | NOT_VERIFIED | Plafond de 200 lignes et sélection sur plusieurs pages de catégories dans Chrome. |
| MON01 | PASS | XOF 5 000 → 5000, EUR 12,50 → 1250. Test d’excès de précision dans Chrome et test du maximum 10¹² en unités mineures. |
| MON02 | PASS | Changement EUR → XOF pendant l’édition, PUT bloqué, montant EUR enregistré intact. |
| VAL01 | PASS | Appel réel, validation réussie puis erreurs de brouillon incomplet, chemin et versions affichés. Le cas modifié localement indique la version réellement vérifiée. |
| VAL02 | BLOCKED | Le contrat expose les avertissements, mais le service intégré retourne un tableau vide. L’interface prévoit une section séparée. |
| CAL01 | PASS | Calendrier réel, fenêtre bornée, occurrence ponctuelle unique, continuation Fastify parcourue par API et dans Chrome. |
| CAL02 | PASS | Une continuation de l’ancienne version est refusée en 400 après remplacement du brouillon. La fenêtre saisie est distincte des dates de validité. |
| ARC01 | PASS | Annulation sans mutation, archivage définitif, fiche en lecture seule et réactivation refusée en 409. |
| ARC02 | NOT_VERIFIED | Lecture d’une configuration dont le type est archivé après la création. Le détail affiche l’avertissement lors de la lecture autorisée du type. |
| SEC01 | PASS | Lecteur en consultation, mutation directe 403, utilisateur sans droit refusé en lecture et accès interorganisation 404. |
| SEC02 | PASS | Mutation directe sans CSRF en 403 avec état métier inchangé. Session révoquée par logout 204 puis lecture refusée et redirection de Chrome. |
| SEC03 | NOT_VERIFIED | Changement d’organisation avec lecture intentionnellement maintenue en vol. Le changement ordinaire et l’absence de mélange sont vérifiés. |
| REG01 | PASS | 27 tests frontend réussis, aucun échec, 1 test navigateur historique opt-in ignoré. Les trois nouveaux tests passent. TypeScript, ESLint ciblé sans avertissement, build Next.js sur copie isolée, vérifications Node/Bash et `git diff --check` réussis. |
| REG02 | PASS | Chrome sur Fastify et émulateurs jetables, sortie 0. Le mode manuel répond en HTTP 200 sur Fastify et la connexion Next.js. Les identifiants sont en 0600 et sont retirés à l’arrêt. |
| REG03 | PASS | Inventaire Firestore et vérification des refus détaillés ci-dessous. |

Une relance de la recette étendue a échoué parce que la sonde tentait de renseigner la fiche avant sa lecture. Une attente explicite du champ a corrigé la sonde. La recette suivante a réussi. Deux variables inutilisées dans la sonde ont ensuite été retirées pour passer ESLint strict, sans modifier les assertions.

## Inventaire et preuves Chrome

Le processus Firestore indépendant, en lecture seule, compare les chemins, les empreintes de contenu et les horodatages d’écriture aux points de mesure. Le relevé initial suit les fixtures et la connexion. Des relevés entourent les refus CSRF et RBAC. Le changement de devise EUR → XOF, demandé séparément par la sonde, est mesuré sur ses deux chemins exacts : paramètres courants et événement. Ce sont les seuls chemins exclus du différentiel de la configuration.

L’inventaire passe de **51 à 104 documents**. Les différences observées hors changement volontaire de devise sont 15 configurations, 15 brouillons, 15 réservations de code, 3 compteurs et 6 écritures techniques de connexion ou de session. Le différentiel ne comporte aucune publication, réservation de fenêtre, garde financière, obligation, paiement ou encaissement et aucune modification implicite de paramètres, catégories ou affectations. La preuve porte sur les états persistants aux points de mesure. [Inventaire anonymisé](ikbs-f03-a4d/inventory-summary.json)

[Informations générales](ikbs-f03-a4d/01-general.png) · [Périodicité](ikbs-f03-a4d/02-calendrier-regles.png) · [Prix par catégorie](ikbs-f03-a4d/03-par-categorie.png) · [Vérification](ikbs-f03-a4d/04-verification.png) · [Calendrier](ikbs-f03-a4d/05-apercu.png) · [Mobile](ikbs-f03-a4d/06-mobile.png) · [Prix fixe](ikbs-f03-a4d/07-fixe.png) · [Montant libre](ikbs-f03-a4d/08-libre.png) · [Validation d’un brouillon incomplet](ikbs-f03-a4d/09-validation-incomplete.png)

## État final des services

La recette utilise les émulateurs jetables sur 18082, 19098 et les auxiliaires 19152 et 19153, avec Fastify sur 18471 et Next.js sur 18472. Le lanceur vérifie les écoutes loopback et le projet fictif `demo-ikbs-l1a`. Les six ports sont libres, les processus Chrome de recette arrêtés et les fichiers d’identifiants retirés. Les émulateurs permanents conservent les PID 92149 et 92325. Le conteneur permanent `api-ikbs` est actif avec le bootstrap désactivé. Le dépôt backend est propre. La recette a ciblé uniquement les organisations synthétiques jetables.

F03-A4d-FE est soumis à recette humaine. F03-A3b-BE reste en attente d’une mission distincte.
