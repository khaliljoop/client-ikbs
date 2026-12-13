# IKBS — Authentification Fastify et Firestore

Le profil `FIRESTORE_PASSWORD` conserve les identités, les appartenances, les droits et les sessions IKBS. Fastify vérifie les mots de passe via scrypt et conserve uniquement une empreinte salée dans une collection dédiée. Nodemailer envoie les invitations et les liens de récupération. Un lien expire après 30 minutes. La transaction qui enregistre le nouveau mot de passe consomme le lien et invalide les anciennes sessions.

## Démarrage sur le Mac

Dans le `.env` du backend, conserver le projet et le compte de service Firestore, une clé `AUTH_RATE_LIMIT_KEY` d’au moins 32 caractères et les réglages SMTP `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_FROM`, `EMAIL_USER` et `EMAIL_PASS`. Définir `APP_PUBLIC_URL=http://localhost:3000` pour un navigateur utilisé sur le même Mac. Retirer les variables d’émulateur de ce profil. Le nouveau mode n’utilise pas `FIREBASE_AUTH_API_KEY`.

Depuis `API_IKBS`, lancer explicitement le profil local sur le port 18300. Il sélectionne le compte de service de `.env` et conserve les deux bootstraps à 0.

```bash
docker compose -f docker-compose.yml -f docker-compose.firestore-password.yml up -d --build api
curl --max-time 5 -i http://127.0.0.1:18300/health
```

Depuis `client-ikbs`, avec le port 3000 libre pour le frontend :

```bash
IKBS_API_ORIGIN=http://127.0.0.1:18300 npm run dev -- --hostname 127.0.0.1
```

Ouvrir http://localhost:3000/login et choisir **Mot de passe oublié ?**. Les comptes déjà inscrits dans le registre des identités IKBS doivent définir un nouveau mot de passe par e-mail. Un document Membre seul doit passer par le parcours d’invitation existant. Aucun e-mail de transition n’est envoyé automatiquement.

Cette configuration HTTP convient à une recette locale sur boucle. Un accès distant nécessite HTTPS. Les liens localhost s’ouvrent sur le Mac qui héberge le frontend.

## Avant une bascule de comptes réels

Vérifier que les comptes à migrer disposent d’une adresse contrôlée, que leur état actif dans le registre IKBS correspond aux décisions d’accès et que les règles Firestore déployées interdisent tout accès client aux collections d’identités, de récupération et d’empreintes. Un compte désactivé uniquement dans Firebase Authentication doit être réconcilié dans IKBS avant la bascule. Prévoir une vérification SMTP avec un destinataire de recette explicitement autorisé.
