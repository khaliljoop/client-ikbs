# F03-B1a-2-R1 — Reproduction de la livraison isolée

- REF correspond à l’état de travail F03-B1a-1-INT. Les deux manifestes REF enregistrent les sources et les dépendances déclarées, hors secrets et documentation.
- A correspond à REF avec les deux patches B1a-2. B correspond à A avec les incréments R1.
- Les quatre patches incrémentaux et consolidés se trouvent dans le dossier parent. Leurs empreintes et celles des manifestes sont dans [empreintes.txt](empreintes.txt). La comparaison et les contrôles d’inversion sont dans [application.txt](application.txt).
- Les fichiers `R1-be-fichiers.tsv` et `R1-fe-fichiers.tsv` inventorient les modifications. Aucun artefact de build, import de données ou identifiant n’est inclus.

Depuis le dépôt frontend, lancer `bash docs/ikbs-f03-b1a-2-r1/recette.sh qualifier` pour la recette Chrome. Les modes `membres` et `publication` démarrent les scénarios interactifs. Les émulateurs, Chrome et les outils Node existants doivent être disponibles sur le Mac. Le lanceur vérifie la base puis applique les patches consolidés. Il extrait SWC du cache npm si nécessaire, après vérification de l’intégrité des octets par l’empreinte SHA-512 du lockfile. Aucun téléchargement ne fait partie de cette étape. Voir la [recette humaine](../IKBS-F03-B1a-2-R1-RECETTE-HUMAINE.md).

La qualification backend utilise `bash docs/ikbs-f03-b1a-1/memory.sh COPIE_BE` puis `bash docs/ikbs-f03-b1a-1/emulators.sh COPIE_BE`. Les suites qui partagent les ports jetables sont exécutées successivement. Les émulateurs utilisent 127.0.0.1, Auth 19098, Firestore 18082, ports auxiliaires 19152 et 19153. Fastify et Next.js de recette utilisent 18471 et 18472. Les deux bootstraps sont désactivés dans l’environnement des processus. Aucune donnée permanente n’est importée.

Les captures couvrent les champs requis des demandes et des membres, le formulaire de fonction, les états du catalogue local et la fiche mobile. Consulter les [résultats bruts expurgés](resultats.tsv) et les [contrôles Chrome](chrome-controles.txt).
