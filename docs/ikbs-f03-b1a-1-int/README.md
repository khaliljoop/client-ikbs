# F03-B1a-1-INT — Preuves et rollback

- [Avant](permanent-avant.txt), [après](permanent-apres.txt) et [preuve de bascule](bascule.txt).
- [Empreintes](empreintes.txt), [fichiers backend](fichiers-backend.txt) et [fichiers frontend](fichiers-frontend.txt).
- [Suites](tests.txt), [assets](assets.txt) et [préflight image, dépendances et Next](preflight-runtime.txt).

Les sauvegardes locales ciblées et expurgées de tout fichier .env ont été créées sous `/tmp/ikbs-int.K7G9vi/backup/`, avec les archives `be.tar` et `fe.tar`. Les bases Git et les patches demeurent la référence reproductible. Les inventaires ne contiennent aucun résultat de lecture privée.

La procédure de rollback demande une fenêtre autorisée avec fermeture des accès. Arrêter Next et l’API ciblée. Contrôler puis inverser dans l’ordre frontend R2, backend R2, DT-R3-03-R1, ou restaurer les fichiers sauvegardés en tenant compte des fichiers introduits. Avant recréation de l’ancien Compose, remettre `/tmp/ikbs-r3.WXyCOX/safe-bootstrap.yml` comme dernier fichier Compose et vérifier 0/0 et les deux destinations émulateurs. Recréer uniquement api avec `--no-build --pull never --no-deps`. Relancer Next avec l’ancienne version compatible et vérifier santé, relais et flags effectifs. Les données métier et les émulateurs restent en dehors du rollback.

Les cas d’écriture sont reproductibles sur copies isolées avec le [lanceur R2](../ikbs-f03-b1a-1-r2/README.md) et la [préparation cumulative DT-R3-03-R1](../ikbs-dt-r3-03-r1/README.md).
