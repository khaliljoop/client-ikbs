# IKBS F03-A4a-R1-FE — Levée des réserves

## Verdict

**PASS technique**. Les quatre réserves sont soumises à la réception humaine. Le périmètre F03-A4a reste inchangé.

## Reproduction avant intervention

Le rapport F03-A4a et les composants livrés ont été relus. La reproduction sur Fastify et les émulateurs jetables a réussi dans Chrome avant modification de l’interface. Un premier lancement Chrome s’est interrompu sur une navigation en attente. La relance a préchauffé la page de connexion dans le Next.js jetable. Plusieurs essais après correction se sont aussi arrêtés à la navigation initiale. La recette finale a ouvert explicitement son onglet via DevTools et a réussi avec le profil Chrome jetable.

| Réserve | Comportement reproduit | Correction |
| --- | --- | --- |
| R01 | Le succès était un message générique dans la page, après la réponse du serveur. | Notification IKBS accessible, visible 7 secondes et adaptée aux champs sauvegardés. En cas de relecture en échec, la page conserve aussi la confirmation et une action de relecture. |
| R02 | La première configuration passait directement. Une modification ouvrait déjà la confirmation, sans préciser les deux fuseaux. | Ancien et nouveau fuseaux, effets sur les opérations suivantes et bouton « Confirmer la modification ». Une valeur IANA équivalente n’entraîne pas d’écriture. |
| R03 | La devise verrouillée était statique avec une explication. L’état ouvert n’avait pas de libellé équivalent. | Cadenas ouvert ou fermé et libellé explicite, pilotés exclusivement par `currencyLocked`. Les permissions continuent à contrôler l’édition. |
| R04 | Le lecteur voyait les valeurs statiques, sans enregistrer ni annuler. | Bandeau « Mode lecture seule » et libellés statiques. L’historique reste accessible. Aucun changement RBAC. |

## Qualification

Les tests réutilisent le lanceur A4a. Les comptes de recette et les mécanismes de panne ou de verrou concurrent concernent exclusivement le projet fictif sur les ports jetables. La simulation du verrou concurrent ajoute une garde financière à A4000001 dans Firestore jetable. Fastify produit le refus métier réel.

| Scénario | Verdict |
| --- | --- |
| R01-T01, T02 | PASS Chrome. Notifications distinctes pour la devise et le fuseau, émises après réponse. |
| R01-T03 | PASS Chrome. Relecture en échec après réussite, reprise GET seule et compteur PUT intact. |
| R01-T04 | PASS Chrome. Refus réseau et métier sans notification de succès. |
| R02-T01, T02 | PASS Chrome. Premier fuseau sans boîte, puis ancien et nouveau fuseaux affichés lors de la modification. |
| R02-T03, T04 | PASS Chrome. Annulation sans PUT, confirmation avec exactement un PUT. |
| R02-T05 | PASS Chrome. Refus de régression de date civile affiché. |
| R03-T01, T02 | PASS Chrome. Les deux états sont identifiés et le sélecteur est absent sous verrou. |
| R03-T03, T04 | PASS Chrome. Fastify renvoie le code de verrou sur une modification concurrente. Aucun bouton de verrouillage manuel. |
| R04-T01, T02 | PASS Chrome. Bandeau visible, aucun champ éditable ni bouton de mutation. |
| R04-T03, T04 | PASS Chrome. Historique accessible et PUT direct refusé par Fastify avec 403. |
| REG01 | PASS sur les parcours rejoués par le lanceur A4a. Les 15 validations humaines antérieures ne sont pas remplacées par une nouvelle réception humaine. |
| REG02 | 19 tests réussis, 1 scénario navigateur historique opt-in ignoré. Le nouveau test couvre les messages et une valeur IANA équivalente. |

TypeScript `tsc --noEmit`, ESLint ciblé, build Next.js webpack en copie isolée et `git diff --check` ont réussi. Aucun échec de compilation historique n’a été observé sur ces contrôles.

Captures Chrome de recette : [notification](ikbs-f03-a4a-r1/r01-notification.png), [confirmation du fuseau](ikbs-f03-a4a-r1/r02-confirmation-fuseau.png), [devise verrouillée](ikbs-f03-a4a-r1/r03-devise-verrouillee.png) et [mode lecture seule](ikbs-f03-a4a-r1/r04-mode-lecture-seule.png).

## Recette humaine

Depuis `client-ikbs`, démarrer dans un terminal avec `bash tests/organization-settings-browser/run.sh --manual`. Le frontend écoute sur `http://127.0.0.1:18472`, le backend sur `http://127.0.0.1:18471`. Le dossier affiché contient `fixtures.json`, protégé, avec les identifiants synthétiques.

1. Se connecter comme `admin`, ouvrir `/espace/A4000001/parametres`. Vérifier « Devise modifiable », enregistrer XOF, puis vérifier la notification. Saisir Africa/Dakar et enregistrer. La première configuration du fuseau ne demande pas de confirmation.
2. Saisir Europe/Paris et cliquer sur Enregistrer. Lire les deux fuseaux dans la boîte. Annuler et vérifier que le fuseau enregistré reste Africa/Dakar. Refaire le changement, confirmer puis vérifier la notification.
3. Toujours comme `admin`, ouvrir `/espace/A4000002/parametres`. Vérifier le cadenas fermé, « Devise verrouillée » et la valeur affichée en lecture seule.
4. Se déconnecter, ouvrir une session `reader`, revenir sur A4000001. Vérifier le bandeau, l’absence de champs éditables et de boutons de sauvegarde ou d’annulation. Ouvrir Historique.
5. Arrêter avec Ctrl-C dans le terminal du lanceur. Le fichier d’identifiants est supprimé par le nettoyage.

## Fichiers et intégrité

Sources modifiées : `src/features/organization-settings/SettingsWorkspace.tsx`, `SettingsForm.tsx`, `presentation.ts`. Tests modifiés : `tests/organization-settings.test.mjs`, `tests/organization-settings-browser/browser.mjs`,  `firestore-fixture.mjs`, `helpers.mjs` et `run.sh`. Rapports antérieurs et travaux préexistants conservés.

Fastify, Auth et Firestore de recette ont fonctionné sur boucle locale dans un environnement sans credentials réels ni import. Chrome a utilisé un profil jetable avec son sandbox natif. Cette recette n’atteste pas un confinement réseau complet du navigateur. Les services jetables sont arrêtés et leurs six ports sont libres. Aucune intervention sur le backend permanent, D1000001, Flutter ou Docker Compose. Aucun commit ni push. F03-A4c-FE attend une autorisation distincte.
