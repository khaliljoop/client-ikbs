# IKBS — Démarrage et qualification

## Démarrage quotidien DEV

Depuis `API_IKBS`, démarrer le conteneur avec son image déjà préparée :

```bash
docker compose -f docker-compose.yml -f docker-compose.firestore-password.yml up -d --no-build api
curl --max-time 5 -fsS http://127.0.0.1:18300/health
```

Depuis `client-ikbs` :

```bash
IKBS_API_ORIGIN=http://127.0.0.1:18300 npm run dev -- --hostname 127.0.0.1
```

Pour démarrer les deux services depuis le dépôt frontend :

```bash
(cd ../../backend/API_IKBS && docker compose -f docker-compose.yml -f docker-compose.firestore-password.yml up -d --no-build api) && IKBS_API_ORIGIN=http://127.0.0.1:18300 npm run dev -- --hostname 127.0.0.1
```

Next.js recharge ses sources. Le profil DEV monte `API_IKBS/dist` en lecture seule. Au premier démarrage, ou après une modification backend, exécuter `npm run build` dans API_IKBS puis `docker compose -f docker-compose.yml -f docker-compose.firestore-password.yml restart api`. Reconstruire l’image avec `docker compose -f docker-compose.yml -f docker-compose.firestore-password.yml build api` uniquement si les dépendances ou l’image changent, puis relancer avec `up -d --no-build api`. Les données restent dans Firestore DEV.

## Qualification

Depuis le frontend, préciser le chemin d’une copie backend sans fichiers d’environnement réels :

```bash
bash docs/ikbs-f03-b1a-1/memory.sh /chemin/vers/copie-backend
bash docs/ikbs-f03-b1a-1/emulators.sh /chemin/vers/copie-backend
node --test tests/*.test.mjs
./node_modules/.bin/tsc --noEmit
npm run lint
IKBS_API_ORIGIN=http://127.0.0.1:18300 npm run build
```

Dans le backend : `npm run typecheck`, `npm run typecheck:test`, `npm run lint` et `npm run build`. Le lanceur de tests sur émulateurs vérifie ses ports et démarre ses propres processus. Arrêter une recette Chrome avant de lancer une autre suite utilisant ces mêmes ports.

## URL DEV

- Connexion : http://localhost:3000/login
- Déposer une demande : http://localhost:3000/proposer-organisation
- Revue des demandes : http://localhost:3000/dash/demandes
- Référentiel global des fonctions : http://localhost:3000/dash/fonctions
- Sélection de l’organisation autorisée : http://localhost:3000/espaces

Depuis l’espace sélectionné, ouvrir Membres, puis une fiche ou **Mon profil**. Les destinations locales sont `/espace/{code}/membres`, `/espace/{code}/membres/{memberId}`, `/espace/{code}/membres/me`, `/espace/{code}/commissions/fonctions` et `/espace/{code}/cotisations/configurations`. Les liens privés dépendent des droits du compte.

L’organisation DEV publique `C8194399` est disponible dans le catalogue. Les parcours privés, si votre compte y est habilité, démarrent depuis [son espace](http://localhost:3000/espace/C8194399), [Membres](http://localhost:3000/espace/C8194399/membres), [Mon profil](http://localhost:3000/espace/C8194399/membres/me), [Fonctions](http://localhost:3000/espace/C8194399/commissions/fonctions) ou [Configurations](http://localhost:3000/espace/C8194399/cotisations/configurations). Sélectionnez un membre dans la liste pour ouvrir sa fiche.

### Réception F03-B1a-3 à B1b

Pour DEV Firestore Password, la compilation backend précède la relance ciblée du service `api`. Vérifier les trois bootstraps à 0 dans le conteneur actif. Le [rapport de réception](IKBS-F03-B1a3-B1b-RECEPTION.md) consigne les contrôles et l’index de publication encore requis. Les écritures de qualification utilisent les émulateurs jetables.

### Index Firestore du DEV quotidien

La commande de contrôle en lecture seule est `firebase firestore:indexes --project apiikbs --database '(default)'`. Comparer le résultat à `firestore.indexes.json` côté backend et lire les états dans la console Firestore. Les changements sont des opérations opérateur ciblées. Voir [l’inventaire et la procédure](IKBS-INDEX-FIRESTORE-DEV.md).

### Recette DEV des comptes membres et des dates

Depuis localhost:3000, utiliser la fiche d’un membre actif et la section **Compte numérique** pour l’activation initiale. L’opérateur renseigne son propre mot de passe avant génération et voit le secret temporaire une seule fois. Le membre se connecte avec son username puis définit son mot de passe sur /activation-compte. Les mutations de cette recette restent sous responsabilité du responsable dans DEV. La qualification automatisée utilise les émulateurs jetables.

Le registre propose **Régulariser des dates** aux titulaires de members.write et organization.settings.manage. Choisir jusqu’à vingt fiches, vérifier l’aperçu puis confirmer. La reprise utilise le même identifiant d’opération tant que la fenêtre reste ouverte. Les anciennes dates déjà validées sont protégées.

Mon profil permet de modifier le contact de l’organisation courante. Le changement d’adresse de connexion globale suit le parcours distinct avec vérification. La recette automatisée utilise Firestore Emulator et un transport de code synthétique. [État de clôture B1b](IKBS-F03-B1a3-B1b-RECEPTION.md).

Dans une fiche administrative de membre, ouvrir **Accès numérique** pour l’invitation et le secret temporaire. La disponibilité dépend des permissions, de l’état de la fiche et des capacités renvoyées par Fastify. [Activation et récupération](IKBS-AUTH-RECUPERATION-COMPTE.md).
