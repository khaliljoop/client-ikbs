# IKBS — F03-A4b-Q1 · Qualification complémentaire

## Périmètre

Q1 reprend les huit réserves et la limite de contrat de la [livraison F03-A4b-FE](IKBS-F03-A4b-FE-CATEGORIES-AFFECTATIONS-MEMBRES.md). Les preuves Q1 sont techniques. La recette et la réception humaines restent distinctes.

La recette utilise les émulateurs jetables du projet fictif `demo-ikbs-l1a`. Auth écoute sur 19098 et Firestore sur 18082 avec ses ports auxiliaires 19152 et 19153. Next.js cible Fastify sur 18471 et sert le navigateur sur 18472. Le lanceur contrôle les écoutes loopback, les réponses locales et l’environnement nettoyé avant la recette. Les comptes et organisations A4200001 à A4200003 sont synthétiques. Les opérations mesurées utilisent les routes Fastify intégrées.

## Contrats et fixtures

- **Suspension.** F01 limite la cible du PATCH de statut à ACTIVE, INACTIVE et ARCHIVED. La fixture crée l’affectation via le service métier, puis persiste le statut SUSPENDED avec le domaine et le repository F01 lors du provisionnement. Elle utilise une période ouverte, une tête versionnée et ses gardes et événements réels. Ce changement de statut de fixture ne démontre aucune transition HTTP F01.
- **Calendrier absent.** Le calendrier historique de la fixture fournit un fuseau uniquement au service de provisionnement et utilise la garde calendaire réelle. Il produit une tête, une période ouverte, l’événement et les gardes cohérents. L’organisation A4200003 reste sans paramètres persistants. Le Fastify testé utilise son calendrier normal, qui ne voit aucun fuseau pour cette organisation.
- **Historique.** L’horloge injectée dans le service de provisionnement date les affectations synthétiques de trois jours. Fastify clôture la période avec son horloge normale. L’horloge système et les sources applicatives sont intactes.
- **Consultation par catégorie.** Le GET `/member-categories/:categoryId/assignments` renvoie uniquement les têtes courantes, sous forme `memberId, assignmentId, version`. Le curseur correspond à l’UUID du dernier membre. La fiche individuelle utilise les historiques de périodes et d’événements avec curseur numérique distinct.
- **Session.** La recette révoque la session via le logout Fastify depuis un client HTTP séparé. Chrome conserve le cookie d’origine pour que le serveur puisse refuser une requête réelle avec la session devenue invalide. Aucun cookie ni identifiant d’accès n’est enregistré dans le rapport.

La première exécution a confirmé AFF17, CAL03, CAL04 et HIS06 avant de rencontrer un refus `MEMBER_CODE_ALREADY_EXISTS` au démarrage de DET05. Les codes de membres préchargés et ceux générés par Fastify se recoupaient dans la base jetable. Les fixtures Q1 utilisent désormais une plage distincte. La génération métier n’a pas changé.

## Exécution et fichiers

```bash
bash tests/member-categories-browser/run.sh --q1
node --test tests/*.test.mjs
npx tsc --noEmit
npx eslint --max-warnings=0 tests/member-categories.test.mjs tests/member-categories-browser/*.mjs
bash -n tests/member-categories-browser/run.sh
bash -n tests/organization-settings-browser/run.sh
git diff --check
```

Le scénario `q1.mjs` réutilise le lanceur, les aides Chrome et le processus d’inventaire de la recette A4b. Le mode `--q1` sélectionne ses fixtures dans `fastify.ts.fixture`. Le lanceur partagé copie le scénario dans la copie jetable. Les modifications concernent ces fichiers de test, le point d’entrée navigateur, les lanceurs et ce rapport. L’outil d’inventaire existant reste en lecture seule.

## Résultats techniques

| Contrôle | Verdict | Preuve |
| --- | --- | --- |
| AFF17 | PASS | Chrome montre la catégorie actuelle et le retrait disponible. PUT de remplacement refusé en 409 `CATEGORY_ASSIGNMENT_MEMBER_INELIGIBLE`. Le POST `/category/remove` aboutit en 200, ferme la période, incrémente la version et conserve les événements de retrait et d’affectation. Le statut reste SUSPENDED. |
| AFF19 | NOT_VERIFIED | Le PATCH F01 d’ACTIVE vers SUSPENDED est refusé en 400. Chrome et Fastify retrouvent la catégorie ouverte et l’événement initial sur la fixture suspendue. Cette preuve couvre la consultation d’un état existant. |
| CAL03 | PASS | PUT de remplacement refusé en 409 `ORGANIZATION_CALENDAR_UNAVAILABLE`. Chrome affiche l’explication et le lien Paramètres pour l’administrateur. |
| CAL04 | PASS | POST `/category/remove` refusé en 409 avec le même code. Chrome affiche l’explication sans lien pour le gestionnaire d’affectations. Le GET direct aux paramètres est refusé en 403. L’état, la version, les périodes et les événements sont identiques après les deux refus. |
| HIS06 | PASS | Le remplacement clôture l’ancienne période à la date civile du début de la nouvelle, borne exclusive. Le texte « fin exclue » est visible dans Chrome. Les deux événements gardent leur ordre et leur fuseau. Un retrait le même jour donne une période sans projection civile, affichée explicitement. |
| DET04 | PASS | Le PATCH F01 ACTIVE → INACTIVE réussit. Le membre reste dans les têtes courantes sous forme de référence UUID. Le lien de la catégorie ouvre sa fiche et montre le statut Inactif. |
| DET05 | PASS | Le GET renvoie 10 puis 2 membres, avec un curseur UUID et un curseur final nul. Les résultats réunis correspondent exactement aux 12 UUID attendus. Chrome charge la suite, réinitialise la liste lors du changement de catégorie et écarte la requête précédente laissée en attente. Un gestionnaire de catalogue sans droit sur les affectations reçoit 403. |
| SEC12 | PASS | Logout effectif en 204, GET et PUT suivants en 401 avec le cookie révoqué. Le navigateur envoie une seule mutation, redirige vers la connexion et quitte la modale et les données privées. L’inventaire confirme l’absence de mutation métier. |
| DET03 | BLOCKED | Le détail affiche « Affectations actuelles » et renvoie vers les historiques individuels. L’historique global d’une catégorie nécessite un contrat backend dédié. Reporter son étude dans la feuille de route. |
| Q1-REG01 | PASS | Inventaire et contrôles par groupe de refus détaillés ci-dessous. |
| Q1-REG02 | PASS | 24 tests frontend réussis, 0 échec, 1 navigateur historique opt-in ignoré. TypeScript, ESLint ciblé sans avertissement, syntaxe Node/Bash et `git diff --check` réussis. La suite Chrome Q1 a terminé avec le code 0. |
| Q1-REG03 | PASS | Processus, ports jetables et fichiers d’identifiants contrôlés après l’arrêt. |

## Inventaires et preuves

L’outil indépendant inventorie récursivement les chemins, les empreintes du contenu et l’horodatage de dernière écriture. Le relevé commence après le provisionnement et la connexion initiale. Des relevés supplémentaires entourent les refus métier, les refus RBAC et l’usage du cookie révoqué. Le test refuse les écritures métier sur ces chemins de refus. Le contrôle porte sur l’état persistant observé à ces points de mesure.

La base jetable passe de **64 à 123 documents**, avec 68 chemins différents et aucune suppression observée. Les différences couvrent 14 têtes, 15 périodes, 15 événements, 2 gardes d’usage, 1 garde calendaire, 12 fiches membres, 1 compteur de codes membres, 4 documents de limitation de connexion et 4 documents de session. Aucune obligation, paiement, configuration implicite, révision publiée ou garde financière n’apparaît dans le différentiel.

[Inventaire anonymisé](ikbs-f03-a4b-q1/q1-inventory.json) · [Membre suspendu](ikbs-f03-a4b-q1/q1-suspended.png) · [Refus du calendrier](ikbs-f03-a4b-q1/q1-calendar.png) · [Fin exclusive](ikbs-f03-a4b-q1/q1-exclusive.png) · [Pagination](ikbs-f03-a4b-q1/q1-pagination.png)

## Arrêt et proposition de réception

Les six ports jetables sont libres, les processus Chrome Q1 sont arrêtés et les fichiers d’identifiants ont été supprimés. Les émulateurs permanents ont conservé leurs PID 92149 pour Auth et 92325 pour Firestore. `api-ikbs` est actif avec `IKBS_DEV_BOOTSTRAP_SUPER_ADMIN=0`. Le dépôt backend est propre. Le contrôle de permanence porte sur les services et le confinement de la recette. Aucune donnée permanente n’a été inventoriée pour Q1.

**Verdict de la qualification Q1 — PASS avec deux réserves explicites.** Soumis à réception définitive de F03-A4b-FE avec AFF19 NOT_VERIFIED et DET03 BLOCKED. F03-A4d-FE reste en attente d’une mission distincte.
