# IKBS — F03-B1a-2-R2 · Réception DEV

**Consolidation intégrée et services DEV disponibles. Réception fonctionnelle utilisateur en attente.** Le responsable a confirmé que `apiikbs` est un environnement DEV et a autorisé l’intégration et les relances. La qualification mutative est restée limitée aux émulateurs jetables.

## Référence et bascule

Les deux dépôts sont sur `master`. Au préflight, HEAD backend était `e4fe34d6e8e7e9012802d12f06812b906f8c9312` et HEAD frontend `768334bbe245b6f9719319c61b2969a9ff671aca`. Le compte de service, l’authentification sur Firestore, SMTP et le bootstrap ponctuel du super-admin faisaient partie de la référence DEV observée. Les modifications préexistantes des packages, de l’authentification et du guide backend ont été conservées.

La comparaison par fichier a relevé 51 fichiers backend et 34 frontend auxquels les changements consolidés antérieurs pouvaient s’appliquer. Trois fichiers backend divergeaient dans la fabrique d’authentification, l’e-mail et les tests de persistance. Ils ont été réconciliés avec le mode Firestore à mots de passe. Le nom d’utilisateur réservé est transmis par ce mode jusqu’à l’identité et à l’invitation. La consolidation ajoute aussi la lecture transactionnelle autorisée du journal et l’isolation de l’état frontend par identité, session, organisation et permissions. La sauvegarde ciblée, la référence et les journaux expurgés à la livraison ont été préparés dans `/tmp/ikbs-b1a2-r2.4bJpZR`. Aucun patch intermédiaire n’a été ajouté aux dépôts.

Le build Docker a rencontré un timeout de Docker Hub. Le lockfile embarqué dans l’image locale et celui du backend actif avaient le même SHA-256. Fastify utilise donc cette image avec les sources compilées montées en lecture seule, dans le profil DEV uniquement. L’inspection du conteneur recréé confirme `apiikbs`, `FIRESTORE_PASSWORD`, 127.0.0.1:18300 et les trois flags de bootstrap à 0. Next.js a été relancé sur 127.0.0.1:3000.

## Contrôles réellement effectués

| Contrôle | Référence | R2 |
| --- | --- | --- |
| Backend mémoire | R1 déclaré 309 réussis. Base R2 rejouée, 313 réussis, 23 ignorés. | 316 réussis, 23 ignorés. |
| Firestore Emulator | R1 déclaré 370 réussis et échec historique du CLI. | Suite cumulative, 377 réussis et 1 échec. Le CLI calendrier renvoie le même refus de configuration. Rejeu ciblé final des membres et de l’authentification, 6 réussis. |
| Frontend Node | 31 réussis et 1 ignoré sur la base R2. | 31 réussis et 1 ignoré. |
| TypeScript, lint et build | Trois erreurs ESLint frontend déjà relevées. | TypeScript backend application et tests, ESLint backend et builds réussis. TypeScript frontend et lint des fichiers retouchés réussis. Lint global frontend, les trois erreurs historiques et 14 avertissements. |
| Chrome jetable | Rapports R1. | 28 lignes de contrôles réussis pour adhésion, membres et ergonomie. 29 pour publication. L’adaptateur mot de passe est couvert séparément sur mémoire et Firestore Emulator. |
| DEV actif | HTTP 200 sur les services de départ. | Fastify HTTP 200. Next.js HTTP 200 sur connexion et dépôt, cinq champs requis dans le formulaire public. Liste publique HTTP 200. Routes privées HTTP 307 et profil anonyme HTTP 401. Journal transactionnel présent dans le JavaScript chargé. |

Les contrôles DEV ci-dessus sont en lecture seule. Aucune migration, création de compte, invitation, publication, mise à jour d’index ou modification métier n’a été effectuée sur Firestore réel pendant R2. La réception opérateur des écrans authentifiés et de l’envoi SMTP utilise les [URL DEV vérifiées](IKBS-GUIDE-DEMARRAGE.md), avec un périmètre mutatif distinct si le responsable l’autorise.

## Réserves et suite

Le [registre fonctionnel](IKBS-SUIVI-FONCTIONNEL.md) porte OBS01 à OBS10. Les limites principales restent le rattachement d’identités historiques et multi-organisation après réservation, les lectures bornées et curseurs des sept registres, les scénarios concurrentiels exhaustifs de révocation et d’historique, et la recette AALD. Avant de modifier les index DEV, préciser la stratégie de recherche et pagination pour éviter de dégrader les filtres existants. DT-R3-01 reste visible. DT-R3-02 reste bloquante avant génération financière.

Après réception DEV, regrouper suspension et réactivation, initialisation et corrections historiques autour du même modèle d’audit. Qualifier ces invariants avant le moteur d’éligibilité. La première livraison financière visée reste B1c + B2a, obligations réelles et onglet Cotisations de la fiche membre. R2 n’a généré aucune obligation ni aucun paiement.

Pour stabiliser Git, conserver les références et l’inventaire des changements, relire puis valider ensemble les deux dépôts après la recette. Préparer une référence commune vérifiable avant les prochaines intégrations. Aucun commit, changement de branche ou push n’a été effectué.
