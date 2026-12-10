# Preuves F03-A4e-FE

Les captures et l’inventaire concernent uniquement des données synthétiques sur émulateurs jetables. Les identifiants de connexion temporaires sont retirés par le lanceur. Les journaux ci-dessous contiennent des résumés et des comptages.

| Preuve | Contrôle |
|---|---|
| [Résumé Chrome](chrome.txt) | Ciblage, publication, cycle de vie, permissions et erreurs réseau. |
| [Inventaire](inventory-summary.json) | Différences par collection après le parcours. |
| [Ciblage](01-ciblage.png) | Sélection individuelle et aperçu serveur. |
| [Publication](02-publication.png) | Révision publiée et fenêtre civile. |
| [Fenêtres sur mobile](03-fenetres-mobile.png) | Fenêtres et états à 390 px. |
| [Archivage](04-archive.png) | Conservation des données après archivage. |
| [Avertissement](05-avertissement.png) | Portée de l’avertissement tarifaire. |

Chrome accède à Next.js sur 18472. Next.js relaie les requêtes Fastify sur 18471. Les émulateurs écoutent sur 18082, 19098, 19152 et 19153.

Le [test Chrome HTTPS historique](chrome-https-historique.txt) est distinct de la recette Fastify. Le premier échec figure avec les résultats de la référence et du rejeu.
