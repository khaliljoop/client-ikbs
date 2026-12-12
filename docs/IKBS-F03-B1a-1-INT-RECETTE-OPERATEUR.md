# F03-B1a-1-INT — Recette opérateur

Le frontend actif et son API sont locaux. Fermer ou recharger complètement les anciens onglets pour charger les assets R2. Utiliser l’adresse localhost pour Next.js et l’adresse IPv4 explicite pour la santé Fastify.

| Destination | Adresse |
|---|---|
| Frontend | http://localhost:3000 |
| Connexion | http://localhost:3000/login |
| Santé Fastify | http://127.0.0.1:3000/health |
| IKBS DEMO | http://localhost:3000/espace/D1000001 |
| Membres | http://localhost:3000/espace/D1000001/membres |
| Revue des demandes | http://localhost:3000/dash/demandes |
| Paramètres | http://localhost:3000/espace/D1000001/parametres |
| Catégories | http://localhost:3000/espace/D1000001/membres/categories |
| Commissions | http://localhost:3000/espace/D1000001/commissions |
| Configurations de cotisations | http://localhost:3000/espace/D1000001/cotisations/configurations |

1. Ouvrir la liste avec une session opérateur habituelle et une appartenance active autorisée. Ouvrir une fiche depuis la liste. La section « Informations générales » indique la date d’adhésion enregistrée ou « Non renseignée ».
2. Avec `members.write`, ouvrir « Ajouter un membre ». Le champ « Date réelle d’adhésion » est obligatoire. Fermer le formulaire pendant la recette de lecture. Ouvrir « Modifier » sur une fiche admissible. Les champs personnels sont disponibles et le champ d’adhésion est absent.
3. Avec `requests.platform.review`, ouvrir une demande en attente si elle existe, puis « Approuver » pour afficher le formulaire sans confirmer. Les champs date réelle du fondateur et fuseau IANA doivent être vides et obligatoires.
4. Avec les droits de lecture de chaque module, ouvrir paramètres, catégories, commissions et configurations. Consulter l’historique des publications d’une configuration existante.
5. Si un profil de lecture est disponible, vérifier la consultation et l’absence des actions d’écriture selon ses droits. Respecter le périmètre de l’organisation active.

Les contrôles privés d’INT restent à recevoir par l’opérateur. La qualification automatisée a exécuté les mutations exclusivement sur des émulateurs jetables. L’historique des statuts et les cotisations individuelles restent des livraisons futures.
