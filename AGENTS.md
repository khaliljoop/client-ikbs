<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# IKBS frontend

- Next.js appelle exclusivement Fastify via les routes relatives `/api/v1`. Visibilité du menu, session et données de l’interface suivent les contrats Fastify. Ne jamais appeler Firestore ou Firebase Auth depuis un client IKBS.
- Le profil DEV confirmé utilise <http://localhost:3000> et Fastify sur <http://127.0.0.1:18300>. Suivre [le guide](docs/IKBS-GUIDE-DEMARRAGE.md) et [les profils](docs/IKBS-ENVIRONNEMENTS.md).
- Les suites automatisées utilisant Firebase ciblent des émulateurs jetables avec le projet `demo-ikbs-l1a`. Aucune suite d’écriture, migration, réinitialisation de compte ou invitation de test sur Firebase réel sans autorisation explicite.
- Préserver les fichiers d’environnement et les modifications locales. Garder les secrets hors du dépôt, des traces et des captures. Une livraison prépare les preuves, les écarts et les URL réelles sans se substituer à la réception utilisateur.
- Qualifier TypeScript, les tests, le lint applicable et le build. Réutiliser le contrat Web et Mobile de Fastify et actualiser [le registre fonctionnel](docs/IKBS-SUIVI-FONCTIONNEL.md). Aucun commit, changement de branche, push ou déploiement implicite.
- Pour F03-B1a-3 à B1b, distinguer la qualification isolée, la disponibilité DEV et la réception humaine. Consigner les opérations restantes dans le [rapport de réception](docs/IKBS-F03-B1a3-B1b-RECEPTION.md).
- Avant une évolution de requête Firestore, vérifier les signatures et états dans [l’inventaire des index DEV](docs/IKBS-INDEX-FIRESTORE-DEV.md). La création d’un index est une opération opérateur ciblée et autorisée séparément.

## Qualification IKBS

La modification du contact d’une fiche organisationnelle passe par Fastify. L’identité de connexion suit son propre parcours de vérification. Exécuter les tests mutatifs sur des émulateurs jetables et utiliser un transport de code synthétique.

Les photos et logos passent par Fastify, avec un stockage interchangeable. Réserver les essais mutatifs aux services jetables et obtenir une autorisation distincte avant toute activation Cloud Storage DEV.

Pour la clôture B1b, OBS25 et OBS26 sont reportés. Utiliser les icônes génériques et préserver la lecture des anciens logos. La récupération assistée sans canal vérifié relève d’une autre mission.

L’interface de publication suit le mode déterminé par Fastify. Pour les corrections de statut, utiliser l’aperçu signé et le contrat de confirmation Fastify. Réserver toute recette automatisée avec écritures à des émulateurs jetables.

La politique de définition des mots de passe et les durées d’activation proviennent de Fastify. Réutiliser PasswordInput pour les formulaires de mots de passe. Les corrections historiques sont validées et projetées exclusivement côté serveur.
