# IKBS — Stockage transversal des médias

**OBS25 et OBS26 · BLOCKED pour DEV.** Nouvel inventaire avec l’identité déjà configurée dans le conteneur Fastify. Projet `apiikbs`, liste des buckets HTTP 200 vide. Les noms attendus répondent 404. Lecture Cloud Billing HTTP 403. Le SDK Admin peut utiliser une référence de bucket explicite. La compatibilité avec un bucket Docker réel et les permissions objets restent à vérifier après autorisation. [SDK Admin](https://firebase.google.com/docs/storage/admin/start).

L’activation requiert un plan Blaze. Choisir la localisation avant création selon résidence des données, latence mesurée et accès du backend. Le coût dépend notamment de la région, du volume, des opérations et des transferts. Le statut de facturation de ce projet est inconnu. [Facturation](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024). [Localisations](https://firebase.google.com/docs/storage/locations).

## Conception à qualifier

Port objet commun aux logos et photos, adaptateurs Firebase Admin et mémoire privés, métadonnées indépendantes dans Firestore. Une clé générée côté serveur associe organisation, ressource et identifiant de média. Les clients utilisent Fastify. Un logo est servi publiquement uniquement si l’organisation est publique. La photo requiert une lecture authentifiée et un contrôle organisationnel, y compris sur l’accès par identifiant direct.

Plafond initial proposé de 5 Mio. Décoder JPEG, PNG et WebP avec des bornes de dimensions et de pixels, refuser les images invalides et réencoder en excluant les métadonnées sensibles. Qualifier la dépendance de décodage et la limite de corps Fastify et Next.js avant ouverture des routes. Documenter les contrats pour Flutter sans intervenir sur l’application.

Écrire l’objet validé, relire droits et version, publier la référence dans Firestore, puis nettoyer les objets non référencés en traitement borné et audité. En cas d’échec, l’ancienne référence reste utilisable. Après création d’une fiche réussie et téléversement échoué, reprendre le fichier depuis la fiche.

Les formulaires d’administration partagent un champ URL dans `organization-form.ts`. Les listes et fiches publiques lisent les anciennes URL. Conserver leur compatibilité de lecture, remplacer la saisie par un fichier lorsque le parcours est opérationnel et ne jamais importer automatiquement les adresses externes. Pour la demande publique, retenir un téléversement après approbation. Une extension anonyme nécessite quotas, expiration et preuve de rattachement.

Routes proposées, aucune exposée dans ce lot. PUT et DELETE sur `/api/v1/organizations/:id/logo`, `/api/v1/organizations/:id/members/:memberId/photo` et `/api/v1/organizations/:id/members/me/photo`. GET `/api/v1/media/:mediaId` à contrôle d’accès dynamique.

Autorisation distincte requise avant création d’un bucket privé, changement de facturation ou d’IAM. Présenter le nom cible, la région, les droits minimaux du compte Fastify et la politique de rétention avant activation.

**Décision actuelle DEFERRED.** Les propositions ci-dessus sont conservées pour une mission future, après l’intégration effective des premières organisations. Aucun stockage de remplacement n’est requis actuellement.
