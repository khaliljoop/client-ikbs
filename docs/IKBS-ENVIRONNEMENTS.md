# IKBS — Environnements

| Profil | Backend et stockage | Frontend | Protection |
| --- | --- | --- | --- |
| DEV | Fastify Docker sur 127.0.0.1:18300. Projet réel `apiikbs`, confirmé comme DEV. Firebase Admin utilise le compte de service déjà configuré. Authentification `FIRESTORE_PASSWORD` via Fastify. | Next.js sur http://localhost:3000, relais vers 127.0.0.1:18300. | Origine unique localhost:3000, cookies et contrôles d’accès existants. Données persistantes dans Firestore DEV. |
| TEST | Vitest mémoire ou Firestore Emulator sur 127.0.0.1:18082. Auth Emulator historique sur 19098 selon le scénario. Projet `demo-ikbs-l1a`. | Suites Node et Chrome sur les ports isolés 18471 et 18472. | Variables nettoyées, données synthétiques, bootstraps désactivés. Contrôles Firestore refusant un projet réel en test. |
| PROD | Aucun projet distinct configuré vérifié. Préparer un projet dédié, des secrets propres au déploiement et un compte de service à droits limités. | Origine publique HTTPS dédiée. | Bootstrap et seed automatiques désactivés. Création du projet, règles et déploiement sous autorisation distincte. |

Les réglages locaux restent dans `.env` côté backend et `.env.local` côté frontend. Les valeurs Firebase Admin, SMTP, la clé de limitation et les paramètres d’amorçage restent privés. `.env.docker`, `.env.production` et les fichiers locaux sont ignorés par Git. La valeur `FIREBASE_AUTH_API_KEY` héritée peut rester dans l’environnement DEV pour retour arrière. Le mode actuel n’utilise pas Firebase Auth. La présence des réglages SMTP a été vérifiée sans envoyer de message.

Au préflight, `api-ikbs` utilisait les fichiers `docker-compose.yml` et `docker-compose.firestore-password.yml`, exécutait `node dist/app/server.js` sans montage de sources ni volume de données et publiait seulement 127.0.0.1:18300. L’image initiale se terminait par `a4e8f66c`. Les deux bootstraps historiques étaient à 0. Le bootstrap ponctuel du super-admin était encore à 1 et le profil quotidien le fixe désormais à 0. Le compte existant est conservé. Après bascule R2, Fastify garde cette image locale et charge le dossier `dist` du backend monté en lecture seule. Le lockfile embarqué correspond au lockfile actif.

Le frontend lit `IKBS_API_ORIGIN`. Une modification de cette valeur exige une relance de Next.js pour recharger les réécritures. L’envoi d’e-mail en DEV exige un destinataire de recette autorisé. Avec une origine localhost, les liens reçus s’ouvrent sur la machine qui héberge le frontend.

### Réception F03-B1a-3 à B1b

Pour DEV Firestore Password, la compilation backend précède la relance ciblée du service `api`. Vérifier les trois bootstraps à 0 dans le conteneur actif. Le [rapport de réception](IKBS-F03-B1a3-B1b-RECEPTION.md) consigne les contrôles et l’index de publication encore requis. Les écritures de qualification utilisent les émulateurs jetables.

L’activation Firestore Password utilise IKBS_TEMPORARY_PASSWORD_MINUTES, 30 minutes par défaut et de 5 à 120 minutes. Ce paramètre ne modifie pas la durée des sessions ordinaires. Les essais d’activation et de régularisation sont mutatifs et se font uniquement sur des émulateurs jetables.

Pour B1b, conserver FIRESTORE_PASSWORD en DEV et les trois bootstraps à 0. Réserver les essais mutatifs aux émulateurs jetables. La disponibilité du stockage photo DEV reste à arbitrer. [État de clôture B1b](IKBS-F03-B1a3-B1b-RECEPTION.md).

OBS25 et OBS26 partagent la préparation d’un stockage privé servi par Fastify. Le nouvel inventaire DEV en lecture seule n’a listé aucun bucket. Voir [Stockage transversal des médias](IKBS-MEDIA-STORAGE.md).
