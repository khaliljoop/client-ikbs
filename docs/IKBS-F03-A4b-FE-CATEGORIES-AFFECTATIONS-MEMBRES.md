# IKBS — F03-A4b-FE · Catégories et affectations des membres

**Verdict de livraison — parcours principal et qualification Chrome PASS.** Les limites de contrat et les scénarios complémentaires non vérifiés figurent dans la matrice. La réception humaine reste ouverte.

## Architecture et audit

Le catalogue est disponible sous **Membres → Catégories des membres**, à `/espace/[organizationCode]/membres/categories`. Les liens de liste et de fiche membres conservent leurs chemins. Le menu utilise les capacités de la session et souligne la destination la plus précise.

L’audit a confronté les livraisons F03-A0 à A3a et les recettes A4a, A4c et Q1 aux sources intégrées. Le backend était propre au relevé Git initial. Le frontend contenait déjà les changements et preuves A4a/A4c/Q1, conservés pendant cette mission. Le module réutilise le client API privé, le CSRF, les composants existants de tableau, de modale et de notification. L’UUID de l’organisation provient de la session. Fastify prend les décisions métier et relit les droits à chaque accès. Les requêtes de lecture sont annulées à la fermeture du contexte et la session protège les routes privées.

Le catalogue prend en charge la recherche, les filtres, la pagination serveur, le détail, la création, la modification et l’archivage. Les champs réels sont le libellé et la description. Le code immuable `CAT-xxxxxx` vient de Fastify. Les libellés identiques sont autorisés. Le code affiché permet de distinguer les choix, dont la valeur métier reste l’UUID. Le refus d’archivage d’une catégorie utilisée remonte de Fastify. Les archives restent consultables.

La fiche membre affiche la catégorie actuelle et la date civile renvoyée par Fastify. Le sélecteur interroge le catalogue actif avec recherche et pagination. L’affectation initiale et le remplacement utilisent chacune un PUT. Le retrait utilise la route dédiée. Les confirmations présentent la catégorie actuelle et la nouvelle. Les conflits conservent la sélection ou la saisie et demandent une relecture avant une nouvelle décision. Une mutation confirmée reste annoncée si sa relecture échoue. La relance effectue uniquement un GET.

Le cycle de vie est géré par Fastify. Seuls les membres actifs peuvent recevoir une catégorie. Un membre inactif ou suspendu peut perdre une affectation existante. Pour les membres archivés, le panneau est consultatif si la fiche et l’historique sont autorisés. La fermeture lors de l’archivage du membre reste atomique côté backend. Les mutations utilisent le calendrier persistant et envoient uniquement les UUID et versions nécessaires. Une absence de fuseau laisse le catalogue accessible. Le lien vers les paramètres apparaît dans l’erreur d’affectation si l’utilisateur peut y accéder.

## Contrats intégrés

Les chemins ci-dessous sont relatifs à `/api/v1/organizations/:id`. Fastify exige `organization.read` pour tous ces accès.

| Chemin | Contrat | Droits supplémentaires |
| --- | --- | --- |
| GET `/member-categories` et `/member-categories/:categoryId` | Liste `page,limit,search,status`, détail et version | `members.categories.read` |
| POST `/member-categories` | `name,description` | `members.categories.read` et `members.categories.manage` |
| PATCH `/member-categories/:categoryId` et `/member-categories/:categoryId/status` | Version et champs changés ou statut `ARCHIVED` | Mêmes droits que POST |
| GET `/member-categories/:categoryId/assignments` | Têtes courantes, `limit` et `before` UUID, `nextBefore` UUID ou null | `members.categories.assignments.read`. L’accès depuis le détail suppose aussi le droit de consulter la catégorie. |
| GET `/members/:memberId/category` | État courant, version 0 avant la première affectation | `members.categories.assignments.read` |
| PUT `/members/:memberId/category` et POST `/members/:memberId/category/remove` | `{categoryId,version}` et `{version}` | `members.categories.read`, `members.categories.assignments.read`, `members.categories.assign` |
| GET `/members/:memberId/category-assignments` et `/members/:memberId/category-events` | `limit` et `before` de séquence, `nextBefore` numérique ou null | `members.categories.assignments.read`. Fiche archivée soumise à la lecture des archives F01. |

Les quatre permissions ont des libellés français dans l’éditeur de rôles. La lecture seule est visible et les actions suivent les capacités de chaque organisation. La consultation des coordonnées reste régie par F01.

**Limite du contrat de consultation par catégorie.** L’API ne renvoie que les têtes courantes, avec UUID de membre, UUID d’affectation et version. Le détail propose un lien par UUID vers la fiche soumise à F01. L’historique par catégorie est indisponible avec ce contrat. Les périodes clôturées et événements sont consultables sur la fiche membre. Les historiques respectent les curseurs natifs, la séquence et le fuseau historique des événements. Les bornes de fin sont affichées comme exclusives. Une période sans projection civile est signalée. Les catégories historiques sont identifiées par UUID lorsque le libellé ne figure pas dans les données déjà lues.

## Fichiers

- `src/features/member-categories/` pour le catalogue, le formulaire, le sélecteur, les affectations et les historiques.
- `src/types/member-categories.ts` et `src/lib/api/member-categories.ts` pour les DTO et le client.
- `src/app/(organisation)/espace/[organizationCode]/membres/categories/page.tsx` et `src/features/members/components/MemberDirectory.tsx` pour les points d’entrée.
- `src/config/routes.ts`, `src/config/organization-menu.ts`, `src/components/layout/OrganizationSidebar.tsx`, `src/lib/auth/workspaces.ts` et `src/features/roles/components/RoleForm.tsx` pour la navigation et les capacités.
- `tests/member-categories.test.mjs` et `tests/member-categories-browser/` pour la qualification, dont le script d’inventaire en lecture seule.
- Ce rapport et les captures de recette sous `docs/ikbs-f03-a4b/`.

## Recette humaine

Depuis le dépôt frontend, sur le Mac avec les dépendances, Java, Chrome et les émulateurs existants en cache :

```bash
bash tests/member-categories-browser/run.sh --manual
```

1. Ouvrir [Connexion](http://127.0.0.1:18472/login). Le lanceur indique le chemin du fichier local protégé `fixtures.json`. Ce fichier contient les comptes synthétiques et les UUID des membres d’essai. Le [contrôle Fastify](http://127.0.0.1:18471/health) doit répondre.
2. Avec `admin`, ouvrir [le catalogue principal](http://127.0.0.1:18472/espace/A4200001/membres/categories) et créer deux catégories. Dans la [liste des membres](http://127.0.0.1:18472/espace/A4200001/membres), ouvrir **Membre actif**, affecter la première catégorie, puis la remplacer par la deuxième.
3. Ouvrir les périodes et les événements sur la fiche. Dans le catalogue, tenter d’archiver la catégorie actuellement utilisée. Revenir à la fiche, retirer l’affectation et réessayer l’archivage. Recharger les pages et vérifier les dates, les événements et la conservation de l’archive.
4. `reader` peut lire le catalogue et les affectations. `history` peut lire l’historique depuis une fiche sans gérer le catalogue ni voir les coordonnées. `catalogue` peut gérer le catalogue et `assigner` peut affecter des catégories existantes. `denied` sert au contrôle d’accès direct.
5. Comparer le catalogue principal avec le [catalogue secondaire](http://127.0.0.1:18472/espace/A4200002/membres/categories). Dans [le catalogue sans fuseau](http://127.0.0.1:18472/espace/A4200003/membres/categories), créer une catégorie avec `admin`, puis la sélectionner depuis la fiche **Membre sansfuseau**. L’affectation doit être refusée avec le lien vers les paramètres.
6. Arrêter le lanceur par **Ctrl+C**. Le mode automatisé est `bash tests/member-categories-browser/run.sh --chrome`.

F03-A4d-FE pourra reprendre les sélecteurs paginés et les conflits de version à réception d’une mission distincte.

## Qualification automatisée et Chrome

| Contrôle | Résultat |
| --- | --- |
| `node --test tests/*.test.mjs` | PASS · 24 réussis, 0 échec, 1 scénario navigateur historique opt-in ignoré. Deux nouveaux tests couvrent les 11 appels du module, les curseurs, les versions, le CSRF, les erreurs et les changements effectifs. |
| `npx tsc --noEmit` | PASS. |
| ESLint ciblé (`--max-warnings=0`) | PASS. |
| Build Next.js (`--webpack`, copie locale) | PASS. Le catalogue et la fiche sont dynamiques. |
| `git diff --check` et syntaxe du lanceur | PASS. |
| `bash tests/member-categories-browser/run.sh --chrome` | PASS · Chrome et vraies réponses Fastify/émulateurs, code de sortie 0. |

Une première recette a mis en évidence un compteur de sonde qui ignorait les PUT d’affectation. Le journal Fastify en contenait un seul. La sonde a été corrigée. Une exécution suivante a décelé une collision de clé React lors du passage des périodes aux événements. L’historique utilise désormais des clés distinctes, puis son parcours a réussi. Les relances ont aussi stabilisé l’attente du bouton après l’annulation et la désactivation de l’interception réseau de Chrome. Le dernier run a réussi avec les scénarios réseau et de changement de contexte activés.

| Scénarios | Verdict | Contrôle effectué |
| --- | --- | --- |
| CAT01–18 | PASS | Accès menu, vide, créations avec et sans description, codes générés, libellé obligatoire, doublon autorisé, recherche et pagination serveur, édition versionnée, filtres, refus d’archive utilisée, archive après retrait et refus HTTP 409 de réactivation. Création autorisée sans fuseau. |
| AFF01–03, AFF05–11 | PASS | État vide version 0, affectation, deuxième page, exclusion d’une archive, remplacement en un PUT et une version, option actuelle désactivée, retrait, annulation, double clic et conflit d’affectation avec relecture. |
| AFF04 | PASS | Deux libellés identiques dans le sélecteur, distingués par code. Le GET après affectation confirme l’UUID choisi. |
| AFF12–13 | PASS | Catégorie archivée et membre désactivé pendant la sélection, refus Fastify et relecture bloquant l’action devenue invalide. |
| AFF14–16, AFF18, AFF20–23 | PASS | Attribution interdite à un membre inactif ou suspendu, conservation après désactivation, retrait d’un inactif puis réactivation sans réaffectation, clôture atomique à l’archivage et événement conservé. Relecture après navigation. |
| AFF17, AFF19 | NOT_VERIFIED | La fixture suspendue est sans catégorie et la route de statut F01 ne propose pas la transition vers `SUSPENDED`. |
| CAL01–02, CAL05–06 | PASS | Affectation avec fuseau persistant, refus et lien Paramètres en l’absence de fuseau. Les corps contrôlés ne contiennent aucune date. |
| CAL03–04 | NOT_VERIFIED | Les données de recette sans fuseau n’avaient pas d’affectation préexistante à remplacer ou retirer. Le contrat de paramètres empêche d’effacer un fuseau déjà configuré. |
| HIS01–05, HIS07–09, HIS11 | PASS | Périodes et événements distincts, changement d’onglet, plusieurs transitions le même jour, curseurs numériques vérifiés via Fastify, archive et écran consultatif. |
| HIS06 | NOT_VERIFIED | La période du même jour sans projection civile a été vérifiée dans Chrome. Une clôture sur une autre date civile n’a pas été produite. |
| HIS10 | PASS | Fuseau passé à Europe/Paris après écriture. Les événements Fastify sont identiques et l’historique affiche toujours Africa/Dakar. |
| DET01–02, DET06–08 | PASS | Détail, tête courante, UUID explicite, absence de nom et coordonnées dans le DTO, aucun compteur global. La lecture de fiche sans droit personnel exclut les coordonnées. |
| DET03 | BLOCKED | Le contrat par catégorie retourne uniquement les têtes courantes. Les périodes ouvertes et clôturées sont distinguées sur la fiche individuelle. |
| DET04–05 | NOT_VERIFIED | Conservation d’une affectation après désactivation vérifiée sur la fiche. La liste par catégorie n’a pas été paginée avec plusieurs têtes dans Chrome. Son curseur UUID est contrôlé en test ciblé. |
| SEC01–11, SEC13–15 | PASS | Parcours administrateur, lecteur, gestionnaire de catalogue, gestionnaire d’affectations, lecteur d’historique et utilisateur sans droit. Refus directs 403 et 404, refus sans CSRF, changement d’organisation et de membre sous GET en vol, libellés dans les rôles et coordonnées absentes pour le lecteur. |
| SEC12 | NOT_VERIFIED | Aucun scénario d’expiration de session rejoué dans le catalogue catégories. |
| ERR01–04 | PASS | GET relancé après panne, saisie de création conservée après coupure, notification conservée après un PUT réussi puis un GET échoué, un seul PUT malgré double clic et relance GET. |
| REG01–02 | PASS | Les lanceurs Chrome existants des paramètres et du registre des types ont réussi séparément. |
| REG03–09 | PASS | Navigation vers les fonctions existantes, contrôle de cycle de vie avec les routes F01, libellés de rôles, connexions des profils, affichages desktop/tablette/mobile et navigation clavier dans la modale. Membres, Commissions et Rôles ont été revisités sans rejouer tous leurs parcours historiques. |
| REG10–11 | PASS | Inventaire Firestore indépendant détaillé ci-dessous. |

## Inventaire et preuves

Le processus indépendant en lecture seule a parcouru tous les documents et sous-collections de la base jetable avant et après le parcours principal. Le premier relevé intervient après les fixtures et la connexion. Les empreintes incluent le contenu et l’horodatage de mise à jour. Le test refuse toute suppression et tout chemin touché hors des chemins attendus. Le bilan anonymisé est conservé dans [l’inventaire Firestore](ikbs-f03-a4b/inventory-summary.json).

42 documents étaient présents au départ et 82 à la fin. Les 42 différences concernent 11 catégories, 11 réservations de code, 1 compteur, 5 périodes, 1 tête, 8 événements, 3 gardes d’usage, 1 garde calendaire et 1 fiche membre dont le statut a été testé. Aucun document d’obligation, paiement, configuration implicite ou garde financière n’a varié entre les deux relevés. Les cas de calendrier sans fuseau et RBAC de fin de recette ont été exécutés après ce relevé.

[Menu Membres](ikbs-f03-a4b/01-menu.png) · [Catalogue vide](ikbs-f03-a4b/02-catalogue-vide.png) · [Création](ikbs-f03-a4b/03-creation.png) · [Catalogue](ikbs-f03-a4b/04-catalogue.png) · [Fiche sans catégorie](ikbs-f03-a4b/05-membre-sans-categorie.png) · [Sélecteur](ikbs-f03-a4b/06-selecteur.png) · [Refus d’archive](ikbs-f03-a4b/07-refus-archive.png) · [Remplacement](ikbs-f03-a4b/08-remplacement.png) · [Périodes](ikbs-f03-a4b/09-periodes.png) · [Événements](ikbs-f03-a4b/10-evenements.png) · [Retrait](ikbs-f03-a4b/11-retrait.png) · [Archives](ikbs-f03-a4b/12-archives.png) · [Refus calendrier](ikbs-f03-a4b/13-calendrier.png) · [Lecture seule](ikbs-f03-a4b/14-lecture-seule.png) · [Mobile](ikbs-f03-a4b/15-mobile.png) · [Tablette](ikbs-f03-a4b/desktop-tablette.png)

## Isolation et arrêt

**REG12 — PASS.** Les deux émulateurs jetables utilisaient le projet `demo-ikbs-l1a`, Firestore sur 18082 et Auth sur 19098. Les ports auxiliaires Firestore étaient 19152 et 19153. Le lanceur contrôle les écoutes loopback, les destinations et la configuration Firebase avant les écritures. Fastify et Next.js utilisent des copies de travail avec environnement nettoyé et le bootstrap désactivé. La recette a utilisé uniquement les comptes et organisations synthétiques.

Le mode manuel a été vérifié séparément. Fastify et la connexion Next.js ont répondu en HTTP 200, le fichier `fixtures.json` était en mode 0600 et l’arrêt du lanceur l’a supprimé. Les six ports jetables sont libérés et aucun Chrome de la recette ne subsiste. Auth et Firestore permanents ont conservé leurs PID 92149 et 92325. `api-ikbs` était actif avec `IKBS_DEV_BOOTSTRAP_SUPER_ADMIN=0` au contrôle final. Le dépôt backend est propre. Les données permanentes n’ont pas été lues ni modifiées pour cette qualification.
