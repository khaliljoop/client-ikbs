# IKBS — F03-A4c-FE · Types de cotisations

## Livraison du 2 décembre 2026

**Verdict technique du catalogue et de sa recette Chrome — PASS.** La réception humaine reste à confirmer.

Le menu **Cotisations → Types de cotisations** ouvre le catalogue propre à l’organisation. Un lecteur peut rechercher, filtrer, paginer et consulter les fiches. Un gestionnaire peut également créer, modifier et archiver les types actifs. Fastify vérifie chaque accès et chaque mutation.

## Audit et architecture

Fastify expose déjà le catalogue, la génération des codes, l’unicité des libellés actifs normalisés et la garde d’usage des archives. Next.js possédait déjà le menu par permissions, le client API avec CSRF, les modales, le tableau paginé et les notifications. La livraison réutilise ces mécanismes sur la route dynamique privée `/espace/[organizationCode]/cotisations/types`. Le menu contient une seule destination. L’éditeur de rôles affiche les libellés français des deux permissions existantes `contributions.types.read` et `contributions.types.manage`.

| Méthode | Chemin sous `/api/v1/organizations/:organizationId/contribution-types` | Contrat utilisé |
| --- | --- | --- |
| GET | Racine | `page`, `limit`, `search`, `status`. Affiche les résultats et totaux Fastify. |
| GET | `/:typeId` | Détail et version courante. |
| POST | Racine | Nom obligatoire et description facultative. Fastify génère le code. |
| PATCH | `/:typeId` | Champs modifiés et version lue. |
| PATCH | `/:typeId/status` | Statut `ARCHIVED` et version lue, après confirmation. |

La recherche diffère la requête de 300 ms. Un changement de recherche ou de filtre revient à la première page. Les lectures précédentes sont annulées ou ignorées et les données de l’organisation quittée disparaissent. Le tableau affiche le code, le libellé, le statut, la modification et les actions. Les lectures privées utilisent `no-store`.

Le formulaire limite le libellé à 100 caractères et la description à 500. Fastify applique la normalisation et l’unicité. Une édition sans changement effectif est bloquée. En cas de version obsolète, le formulaire conserve les champs saisis, exige la relecture de la dernière version et bloque l’enregistrement si le type est désormais archivé. L’archivage conserve l’UUID et le code. Fastify refuse l’opération en présence d’une configuration active ou planifiée. Un brouillon référent demeure compatible avec l’archivage.

Les mutations utilisent le client CSRF existant et un verrou de soumission immédiat. Une mutation confirmée reste annoncée comme réussie si la relecture échoue. Le bouton de relance ne rejoue que le GET. Les refus réseau, RBAC, conflits et erreurs métier ont des messages distincts. Les confirmations et formulaires du catalogue gèrent le focus clavier. La pagination passe à la ligne sur mobile.

## Fichiers

- Navigation et permissions dans `src/config/routes.ts`, `src/config/organization-menu.ts`, `src/lib/auth/workspaces.ts` et `src/features/roles/components/RoleForm.tsx`.
- Route sous `src/app/(organisation)/espace/[organizationCode]/cotisations/types/`, catalogue et formulaires dans `src/features/contribution-types/`, client et DTO dans `src/lib/api/contribution-types.ts` et `src/types/contribution-types.ts`.
- Composants réutilisés dans `src/components/ui/table/DataTable.tsx`, `src/components/ui/modal/Modal.tsx` et `src/components/ui/modal/ConfirmModal.tsx`. La gestion du focus est activée par le catalogue.
- Tests dans `tests/contribution-types.test.mjs` et `tests/contribution-types-browser/`. Le lanceur partagé `tests/organization-settings-browser/run.sh` sélectionne les fixtures selon le scénario.

## Contrôles automatisés

| Contrôle | Résultat |
| --- | --- |
| `node --test tests/*.test.mjs` | 22 réussis, 0 échec, 1 scénario historique optionnel ignoré par cette commande. |
| `npx tsc --noEmit` | PASS. |
| ESLint ciblé sur les fichiers TypeScript et tests modifiés | PASS. |
| Build Next.js `--webpack` sur une copie locale de qualification | PASS. La route cotisations est dynamique. |
| `git diff --check` | PASS. |

La première exécution Chrome a mis en évidence un débordement horizontal à 390 px. Le retour à la ligne de la pagination l’a corrigé. Les lancements depuis le sandbox de l’agent ont échoué avant l’ouverture des ports car macOS refusait l’application imbriquée de Seatbelt. La recette utilise l’exécution locale autorisée avec le profil Seatbelt du lanceur.

## Procédure de recette humaine

Depuis la racine de `client-ikbs`, sur le Mac disposant déjà des dépendances des deux projets, de Chrome, Java et des émulateurs en cache :

```bash
bash tests/contribution-types-browser/run.sh --manual
```

1. Ouvrir [la page de connexion](http://127.0.0.1:18472/login) une fois le démarrage confirmé. Le [contrôle Fastify](http://127.0.0.1:18471/health) répond sur le port 18471.
2. Consulter localement le fichier `fixtures.json` dont le lanceur affiche le chemin. Le fichier protégé contient les identifiants synthétiques de `admin`, `reader` et `denied`. Les comptes sont régénérés au démarrage.
3. Avec `admin`, ouvrir [le catalogue A4300001](http://127.0.0.1:18472/espace/A4300001/cotisations/types), créer et modifier un type, puis confirmer son archivage et le retrouver dans **Archivés**. [A4300002](http://127.0.0.1:18472/espace/A4300002/cotisations/types) possède son propre catalogue.
4. Avec `reader`, consulter A4300001 et constater que seules les actions de consultation sont disponibles. Le compte `denied` permet de vérifier l’accès direct refusé.
5. Arrêter avec **Ctrl+C** dans le terminal du lanceur. Le nettoyage arrête les processus de la recette et retire le fichier d’identifiants.

Le mode automatisé s’exécute avec `bash tests/contribution-types-browser/run.sh --chrome`.

## Isolation et suite

Le lanceur copie les sources et utilise un environnement nettoyé. Les ports jetables sont 19098 pour Auth, 18082 pour Firestore, 19152 et 19153 pour ses services auxiliaires, 18471 pour Fastify et 18472 pour Next.js. Il contrôle les sockets Firestore, y compris le socket gRPC éphémère, avant de peupler les fixtures. Le projet est `demo-ikbs-l1a`, le bootstrap est désactivé, les services applicatifs et émulateurs sont limités au loopback et les données sont synthétiques. Aucun import de données permanentes ni intervention sur Compose n’a été effectué. Cette recette navigateur locale ne constate aucun changement des statuts historiques de sécurité.

F03-A4b-FE pourra réutiliser la navigation groupée, la pagination serveur, les modales et le traitement des conflits après une autorisation distincte. Aucun écran de catégories, de configurations ou d’opérations financières ne fait partie de cette livraison.

## Matrice de recette Chrome

La recette a utilisé Next.js, Fastify et les émulateurs. Chrome DevTools a servi à retarder ou interrompre des requêtes ciblées. Les réponses des scénarios métier provenaient de Fastify.

| Scénarios | Verdict | Preuve observée |
| --- | --- | --- |
| NAV01–03 | PASS | Menu habilité, route atteinte depuis le menu, une seule destination Cotisations. |
| NAV04–05 | PASS | Menu absent et accès direct refusé pour le compte sans droit de lecture. |
| NAV06 | PASS | Navigation vers paramètres, membres, commissions et rôles. |
| LST01–08 | PASS | Catalogue vide puis alimenté, recherche par libellé et code, filtres actif et archivé, deuxième page et recherche sans résultat. |
| LST09–10 | PASS | Relance après échec réseau, réponse de l’organisation précédente écartée. |
| CRT01–04 | PASS | Créations avec et sans description, libellé vide bloqué, codes générés par Fastify. |
| CRT05–09 | PASS | Refus du doublon exact et normalisé, un seul POST sur double soumission, annulation et saisie conservée après erreur réseau. |
| CRT10–12 | PASS | Types retrouvés après navigation et via GET, paramètres non configurés en version 0, devise non verrouillée. |
| EDT01–04 | PASS | Nom et description modifiés, code et accès par UUID préservés, envoi désactivé sans changement. |
| EDT05–08 | PASS | PATCH concurrent, relecture explicite, doublon, archivage en cours d’édition et relance du GET après PATCH réussi. |
| ARC01–07 | PASS | Confirmation, annulation, statut, code et UUID conservés, archive consultable sans action de modification. |
| ARC08 | NOT_VERIFIED | Caractère terminal et actions disponibles examinés dans les sources. Aucune tentative directe de réactivation exécutée. |
| ARC09–13 | PASS | Refus sous garde d’usage planifié synthétique, archivage avec brouillon, libellé réutilisé, un seul PATCH et récupération après échec du GET. |
| SEC01–07 | PASS | Administrateur habilité, lecteur sans mutations visibles, trois mutations directes refusées en 403, utilisateur sans lecture refusé. |
| SEC08–12 | PASS | Catalogue distinct et requête directe hors périmètre en 404, changement d’organisation sous requête en vol, session expirée, POST sans CSRF en 403 et permissions présentes dans l’éditeur. |
| REG01–03 | PASS | Paramètres version 0 et historique vide dans le scénario catalogue. Suite Chrome des paramètres réussie séparément, dont confirmations et notifications. |
| REG04–06 | PASS | Ouverture des espaces Membres et Commissions et de l’éditeur de rôles. Contrôle de navigation sans mutation sur ces modules. |
| REG07–08 | PASS | Connexion des trois profils, redirection à l’expiration, largeur 390 px sans débordement de page, focus et Tab dans la modale. |
| REG09 | PASS | Aucune écriture menée vers les émulateurs permanents. Les ports de recette sont distincts. |
| REG10 | NOT_VERIFIED | Le catalogue utilise ses cinq endpoints. La recette utilise une configuration de test et une garde synthétique. Aucun inventaire séparé d’écritures financières n’a été exécuté. |

Le contrôle final a confirmé `api-ikbs` actif avec `IKBS_DEV_BOOTSTRAP_SUPER_ADMIN=0`. Les processus des émulateurs permanents sur 18081 et 19099 ont conservé leurs PID. Les six ports jetables sont libérés et les fichiers d’identifiants des deux recettes Chrome ont été retirés.

## Captures Chrome

[Menu](ikbs-f03-a4c/01-menu.png) · [Catalogue vide](ikbs-f03-a4c/02-vide.png) · [Création](ikbs-f03-a4c/03-creation.png) · [Liste](ikbs-f03-a4c/04-liste.png) · [Doublon](ikbs-f03-a4c/05-doublon.png) · [Modification](ikbs-f03-a4c/06-modification.png) · [Confirmation d’archivage](ikbs-f03-a4c/07-confirmation-archive.png) · [Archives](ikbs-f03-a4c/08-archives.png) · [Lecture seule](ikbs-f03-a4c/09-lecture-seule.png) · [Mobile 390 px](ikbs-f03-a4c/10-mobile.png)
