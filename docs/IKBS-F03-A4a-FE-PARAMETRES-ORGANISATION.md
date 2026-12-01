# IKBS F03-A4a-FE — Paramètres de l’organisation

## Résultat

**PASS.** L’interface a été vérifiée dans Chrome avec le backend Fastify et les émulateurs de recette. Le dépôt est prêt pour la réception humaine.

La page `/espace/[organizationCode]/parametres` permet de lire les paramètres, configurer séparément la devise et le fuseau, et consulter l’historique. Elle réutilise la navigation de l’espace, la session existante, les boutons et la boîte de confirmation. Aucun nouveau paquet.

## Audit et architecture

Le frontend était propre au préflight. Le backend comportait les travaux intégrés F03-A1/A2/A3a et les rapports non committés. Les sources du backend et de Flutter n’ont pas été modifiées. Next actif et Fastify partagent le numéro 3000 sur des écoutes distinctes. La recette utilise des ports dédiés. Les guides Next Server and Client Components ont été consultés avant les modifications. La page serveur transmet le code au composant client. Le profil effectif résout le code en UUID. L’accès requiert `organization.read` et `organization.settings.read`. Le formulaire est éditable avec `organization.settings.manage` en plus. Les libellés des deux droits sont disponibles dans l’éditeur de rôles existant.

Les types, le client HTTP, l’état de page, la présentation, le formulaire et l’historique sont séparés. Les lectures sont annulées au démontage et leurs callbacks ignorent les réponses annulées. Les écrans sont remontés lorsque l’identité ou l’UUID d’organisation change. Aucun cache partagé ou stockage navigateur de données privées.

## Contrats réellement utilisés

Base `/api/v1/organizations/:organizationId/settings`, avec UUID du profil. Le client commun utilise la session, `no-store` et `X-IKBS-Request` pour PUT.

- GET retourne notamment `version`, `currencyCode`, `timeZone`, `currencyLocked`. La version 0 sans valeurs représente l’absence de document.
- PUT transmet la version et juste les valeurs modifiées qui ont été saisies. Le backend valide les contraintes de domaine. Aucun XOF ni fuseau par défaut. Une valeur déjà configurée ne peut pas être effacée.
- GET `/supported-currencies` fournit les codes et décimales. Les libellés sont traduits par Intl à partir des seuls codes reçus.
- GET `/history?limit=10&before=…` renvoie `items` et `nextBefore`. L’historique affiche date, source et changements. L’identifiant de l’auteur est affiché uniquement lorsqu’il est fourni par le DTO, sans requête d’identité supplémentaire.

Le sélecteur natif du fuseau facilite la recherche et accepte des identifiants IANA. Le navigateur valide la forme puis Fastify décide. La modification d’un fuseau déjà configuré requiert une confirmation sur la conservation des dates historiques. Une devise verrouillée est visible en lecture seule. Le statut peut changer côté backend entre lecture et mutation. Le rejet dédié reste traité.

Un conflit de version conserve les saisies et exige une relecture avant de permettre une autre mutation. Les valeurs non modifiées reprennent celles du serveur. Le verrou, la régression de date civile, la version obsolète, les refus HTTP et les échecs réseau ont des messages français distincts. La protection synchrone par référence évite deux PUT déclenchés par un double clic. Après un PUT réussi, une relecture en échec laisse affichée la réussite et propose une lecture seule, sans répétition du PUT.

## Qualification et preuve

- `node --test tests/*.test.mjs` : 18 réussites, dont 3 nouveaux tests, et 1 test navigateur historique opt-in ignoré.
- TypeScript (`tsc --noEmit`), ESLint ciblé, `next build --webpack` en copie isolée et `git diff --check` : réussis.
- Recette Chrome réelle : réussie via le lanceur ci-dessous. Le premier lancement avait omis l’adaptateur Firebase des demandes, nécessaire au montage de Fastify. Un premier contrôle de largeur avait aussi mesuré pendant une transition du layout. Les relances sur des émulateurs neufs ont validé les conditions définitives.

| ID | Verdict et preuve |
| --- | --- |
| FE01 | PASS Chrome. Connexion via formulaire, session sécurisée et accès administrateur. |
| FE02 | PASS Chrome. État vide et version logique 0. |
| FE03 | PASS Chrome. Sélection et sauvegarde de XOF. |
| FE04 | PASS Chrome. Saisie et sauvegarde d’Africa/Dakar. |
| FE05 | PASS Chrome. Devise seule et état partiel. |
| FE06 | PASS Chrome. Rechargement et valeurs relues dans le formulaire. |
| FE07 | PASS Chrome. EUR enregistré. |
| FE08 | PASS Chrome et API réelle. Sélecteur absent sous verrou et PUT manuel refusé avec le code dédié. |
| FE09 | PASS Chrome. Changement effectif avec confirmation. |
| FE10 | PASS Chrome. Garde civile synthétique, refus et message explicite. |
| FE11 | PASS Chrome. Événements affichés et historique en lecture seule. |
| FE12 | PASS Chrome. Curseur suivant après 10 résultats. |
| FE13 | PASS Chrome. Profil lecteur avec aucune action de sauvegarde. |
| FE14 | PASS Chrome et API réelle. Espace inaccessible au compte sans permission, HTTP 403. |
| FE15 | PASS Chrome et API réelle. L’organisation étrangère est refusée au lecteur. |
| FE16 | PASS Chrome. Version modifiée par un autre appel, saisie conservée, recharge puis sauvegarde explicite. |
| FE17 | PASS Chrome. Deux clics rapprochés, un seul PUT observé. |
| FE18 | PASS Chrome. Annuler rétablit la devise enregistrée. |
| FE19 | PASS Chrome. Le protocole DevTools interrompt le PUT et la saisie reste visible. |
| FE20 | PASS Chrome. Seule la relecture après PUT est interrompue, réussite affichée et reprise par GET vérifiée. |
| FE21 | PASS Chrome. Lecture de A4000001 suspendue, navigation vers A4000002 et vérification que l’ancienne réponse ne remplace pas les données affichées. |
| FE22 | PASS Chrome. Date d’inactivité rendue échue dans la fixture Firestore, cookie conservé, puis HTTP 401 réel et retour à la connexion. |
| FE23 | PASS Chrome et contrôle Firestore jetable. Consultation initiale, historique vide et document toujours absent. |
| FE24 | PASS Chrome. Largeurs 390, 768 et 1280 px, aucun débordement, navigation d’onglets à la flèche. |
| FE25 | PASS sur les suites existantes exécutées et sur les routes Membres et Commissions de la recette Chrome. Le test navigateur historique opt-in reste non exécuté. |

Captures Chrome issues des organisations synthétiques : [paramètres desktop](ikbs-f03-a4a/parametres-desktop.png), [historique mobile](ikbs-f03-a4a/historique-mobile.png) et [refus sur tablette](ikbs-f03-a4a/refus-tablette.png).

Le backend réel, Firebase Auth et Firestore de recette sont isolés sur loopback par Seatbelt. Le navigateur utilise son sandbox natif, un profil jetable, des destinations locales, un résolveur limité pour la recette et un proxy désactivé. Cet essai ne constitue pas une attestation générale du confinement réseau de Chrome. Aucun import ni credential Firebase/Google réel. Les seules écritures de configuration concernent les deux organisations synthétiques. Aucun accès SMTP ni Firebase réel. Les comptes synthétiques sont générés à chaque lancement. Aucun secret, jeton ou identifiant personnel n’est inclus dans les captures.

## Rejouer sur le Mac

Prérequis : dépendances des deux dépôts présentes, Java, Chrome, `firebase-tools` dans l’installation locale déjà utilisée et JAR Firestore Emulator 1.19.8 en cache. Exécuter depuis `client-ikbs` :

```sh
bash tests/organization-settings-browser/run.sh --manual
# Variante automatisée
bash tests/organization-settings-browser/run.sh --chrome
```

Le lanceur vérifie les ports avant démarrage. Frontend `http://127.0.0.1:18472/login`, backend `http://127.0.0.1:18471/health`. Récupérer localement les identifiants des comptes `admin` ou `reader` dans le fichier `fixtures.json` protégé du dossier affiché par le lanceur. Ouvrir `/espace/A4000001/parametres`, enregistrer XOF, saisir Africa/Dakar, recharger puis ouvrir Historique. Pour le verrou, l’administrateur peut ouvrir `/espace/A4000002/parametres`. Pour la lecture seule, se déconnecter et utiliser `reader` sur A4000001. Ctrl-C dans le terminal de lancement arrête les services jetables et efface le fichier d’identifiants. Le mode automatisé effectue cet arrêt en fin d’exécution.

Les instances jetables ont été arrêtées et les six ports dédiés ont été libérés. Les PID des émulateurs permanents ont été conservés. Le backend permanent reste en service avec le bootstrap à 0. Aucun changement des données permanentes.

## Fichiers

- `src/app/(organisation)/espace/[organizationCode]/parametres/page.tsx`
- `src/config/organization-menu.ts` et `src/components/layout/OrganizationSidebar.tsx` (un seul en-tête Administration pour les entrées classées ensemble).
- `src/lib/auth/workspaces.ts`
- `src/lib/api/organization-settings.ts`
- `src/types/organization-settings.ts`
- `src/features/organization-settings/SettingsWorkspace.tsx`, `SettingsForm.tsx`, `SettingsHistory.tsx` et `presentation.ts`
- `src/features/roles/components/RoleForm.tsx`
- `tests/organization-settings.test.mjs`
- `tests/organization-settings-browser/` (lanceur, fixture de bootstrap synthétique, pilote Chrome, helper DevTools, profil Seatbelt et lecture Firestore)
- Ce rapport et les captures.

F03-A4b-FE attend une mission distincte après réception. Aucun commit ni push.
