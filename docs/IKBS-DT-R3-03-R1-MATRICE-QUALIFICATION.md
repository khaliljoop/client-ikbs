# DT-R3-03-R1 — Matrice de qualification

| ID | Verdict | Preuve |
|---|---|---|
| BOOT01 | PASS | Serveur démarré avec les deux variables absentes, inventaires identiques. |
| BOOT02 | PASS | Démarrage explicite à 0/0 sans écriture sous émulateurs. |
| BOOT03 | PASS | Activation explicite super-admin seul, un compte Auth. |
| BOOT04 | PASS | Activation organisation seule après le super-admin, un nouveau compte Auth et les documents attendus. |
| BOOT05 | PASS | Deux flags à 1, deux comptes et réexécution dans l’ordre historique. |
| BOOT06 | PASS | Refus avant écoute, et tests unitaires pour chacun des flags. |
| BOOT07 | PASS | Chaîne vide refusée en démarrage réel. Valeurs ambiguës et espaces refusés par tests paramétrés. |
| BOOT08 | PASS | Activation en production refusée avant écoute, inventaires inchangés. |
| BOOT09 | PASS | Projet autre que le projet fictif refusé sans accès distant. Destinations et identifiants non conformes refusés par tests unitaires. |
| BOOT10 | PASS | Fusion de la base et de la surcharge standard corrigée, démarrage d’un projet jetable sans override des flags. |
| BOOT11 | PASS | Recréation forcée du seul conteneur jetable, nouvel identifiant et HTTP 200 avec 0/0. |
| BOOT12 | PASS | Redémarrage conteneur avec 0/0, démarrages natifs répétés et inventaire inchangé, y compris après création des fixtures. |
| BOOT13 | PASS | env_file synthétique 1/1 remplacé par l’environnement Compose 0/0. Le shell à 0 prime sur une interpolation à 1. |
| BOOT14 | PASS | Les deux flags sont lus dans l’environnement de chaque conteneur jetable après démarrage, recréation et redémarrage. |
| BOOT15 | PASS | Le scénario contrôle l’absence du mot de passe de fixture et de la clé synthétique dans les journaux des processus, y compris les refus. |
| BOOT16 | PASS | Répétition simultanée des deux activations, empreintes Auth et Firestore stables. |
| BOOT17 | PASS | Inventaire Auth avant et après les démarrages normaux, à vide et après provisionnement. |
| BOOT18 | PASS | Empreinte de l’arbre Firestore et des dates de mise à jour inchangée pendant les démarrages normaux. |
| BOOT19 | PASS | Connexion des deux comptes synthétiques via Fastify et permissions globales et locales relues dans auth/me. |
| BOOT20 | PASS | Collision d’adresse injectée, arrêt avec code 1 après les tentatives prévues et inventaire inchangé. |
| BOOT21 | PASS | Application cumulative sans conflit, suites backend A/B et parcours d’adhésion. Les résultats chiffrés et les erreurs conservées figurent dans le rapport. |
| BOOT22 | PASS | Patch frontend R2, tests Node, TypeScript et 20 vérifications Chrome réussies contre B. |
| BOOT23 | PASS | Contrôles d’application sur la base et d’inversion sur A, diff sans erreur. |
| BOOT24 | PASS | Comparaison du conteneur, des deux flags, du projet, des PID et des endpoints de santé. |

Les activations positives utilisent le profil d’émulateurs jetables en boucle locale. Le test Compose couvre le démarrage normal avec réseau désactivé. Les preuves de qualification sont dans [le dossier de reproduction](ikbs-dt-r3-03-r1/README.md).
