# IKBS — F03-B1a-2 · Livraison fonctionnelle isolée

**Verdict global · BLOCKED pour la réception complète.** Les patches isolés couvrent la restitution de la publication, la confidentialité de l’espace personnel, l’approbation simplifiée, le tri des membres et le journal des statuts. La génération et la réservation globale du username ainsi que l’invitation avec cet alias restent à réaliser. Le tri des autres registres prioritaires reste ouvert.

## Référence de travail

| Contrôle | Observation |
| --- | --- |
| Branche backend / frontend | `master` sur les deux dépôts. |
| HEAD backend | `967e50bec200065847cdde7072cbf99d9d69ff60` |
| HEAD frontend | `eeaac15e770ae2d7ddcc758c5e076d20582e325d` |
| Sources | Copie de l’arbre de travail suivi et des fichiers non suivis pertinents, incluant les modifications F03-B1a-1-INT. Exclusion des fichiers .env et de la documentation. |
| Lockfiles SHA-256 | Backend `fc8103266ad17ab0bd02cc9a4856e7102f9d189f07761492e80b9298d2da313f`. Frontend `fd2378b448379429adc3de6b542032a6c664056578635eb76ed93a069576cbdd`. |
| Outils | Node 24.18.0, TypeScript 5.9.3, Vitest 4.1.11, Next.js 16.3.5. |
| Compose effectif | Service permanent api-ikbs, volume `api_ikbs_node_modules`, projet `demo-ikbs-l1a`, Auth port 19099, Firestore port 18081. Les deux bootstraps valent 0. |
| Santé initiale | HTTP 200 sur Fastify et Next.js. Écoutes hôte observées sur les deux familles loopback pour le port 3000, Auth et Firestore sur 127.0.0.1. |

Les manifestes de base et les empreintes des patches figurent dans [les preuves de reproductibilité](ikbs-f03-b1a-2/empreintes.txt). Les vérifications d’application utilisent l’arbre intégré, au-delà du seul HEAD. Les applications actives et les données permanentes sont restées en dehors de la qualification mutative. En fin de mission, Next.js répondait toujours HTTP 200 et les processus d’écoute des trois services permanents étaient identiques. Fastify et la sonde Docker `/_ping` n’ont toutefois pas répondu dans le délai de quatre secondes. Leur disponibilité finale reste à confirmer. Aucun redémarrage permanent n’a été effectué. La recette s’est déroulée avec des comptes synthétiques, des ports distincts et les émulateurs des lanceurs jetables.

## Changements par lot

- **A · Publication.** L’éditeur restitue le DTO de mutation avec la date d’effet et l’état. Le succès confirmé survit à un échec de relecture. La relance de consultation exécute un GET. Un résultat réseau indéterminé impose une relecture avant une nouvelle mutation. La reproduction exacte dans AALD reste indisponible faute de session opérateur autorisée.
- **B · Identité.** L’analyse des deux espaces d’unicité est livrée. L’alias global de connexion existe et sa résolution est déjà couverte par les tests. La génération globale concurrente et le raccordement à l’invitation sont incomplets. Une recherche dans le seul repository de l’organisation n’offre aucune garantie globale.
- **C · Confidentialité.** Fastify contrôle l’annuaire avec des droits explicites ou des droits opérationnels couvrant la sélection de membres. Les accès personnels utilisent exclusivement le rattachement de l’appartenance active. L’interface Mon profil présente la fiche personnelle et les commissions de l’utilisateur. Le contrôle d’annuaire reste appliqué côté API, indépendamment du menu.
- **D · Fondateur.** L’approbation accepte des champs absents. Le fondateur habilité peut compléter ses informations initiales depuis les paramètres et Mon profil. La date seule au moment de l’approbation reçoit une erreur explicite, en attendant le choix entre rejet et déclaration en attente. Aucune date d’adhésion n’est déduite.
- **E · Ergonomie.** Les libellés du formulaire public indiquent les champs requis. La liste Membres trie l’ensemble des résultats côté API avant pagination. Le catalogue des fonctions différencie les actions par leurs icônes et libellés. Les autres registres demandés restent à couvrir.
- **F · Historique.** Événements séquencés et écritures atomiques pour les nouvelles créations et transitions, consultation paginée, couverture historique explicite, journal administratif et projection personnelle. Une fiche héritée conserve une période initiale inconnue. Les mécanismes spécifiques de suspension, d’initialisation et de correction historiques restent des jalons séparés.
- **G · Qualification.** Les contrôles techniques et les recettes Chrome ont été exécutés dans les copies. Les preuves disponibles et les scénarios encore ouverts sont détaillés dans la matrice.

## Résultats techniques

| Contrôle | Résultat |
| --- | --- |
| Backend mémoire | 307 réussis, 23 ignorés. |
| Backend sur émulateurs jetables | 367 réussis, 1 échec. Le scénario du CLI de migration calendrier est refusé par son garde de configuration. La référence INT signalait déjà cet échec. |
| Frontend Node | 31 réussis, 1 ignoré. |
| TypeScript backend application et tests, TypeScript frontend | Réussis. |
| ESLint des fichiers ciblés et builds isolés | Réussis. |
| Chrome adhésion, confidentialité, tri et historique | Réussi, incluant le scénario membre personnel et le refus d’accès à l’annuaire. |
| Chrome publication | Succès confirmé suivi d’un échec GET injecté, relance GET seule et protection contre le double clic démontrés. Après perte simulée de la réponse 201, la relecture confirme une seule fenêtre planifiée. |

## Livraison et suite

- [Matrice de qualification](IKBS-F03-B1a-2-MATRICE-QUALIFICATION.md)
- [Observations, analyse AALD et décisions ouvertes](IKBS-F03-B1a-2-OBSERVATIONS-RECETTE.md)
- [Contrats API Web et Mobile](IKBS-F03-B1a-2-CONTRATS-API-WEB-MOBILE.md)
- [Modèle historique](IKBS-F03-B1a-2-MODELE-HISTORIQUE-STATUTS.md)
- [Patch backend](IKBS-F03-B1a-2-BE.patch) et [patch frontend](IKBS-F03-B1a-2-FE.patch)
- [Recette humaine](IKBS-F03-B1a-2-RECETTE-HUMAINE.md) et [plan d’intégration](IKBS-F03-B1a-2-PLAN-INTEGRATION.md)
- [Transition vers la suspension et les cotisations individuelles](IKBS-F03-B1a-3-TRANSITION-SUSPENSION.md)

La réception humaine est attendue pour le périmètre isolé effectivement livré. Le cas « date seule » demande un arbitrage. Toute intégration permanente attend une autorisation distincte.
