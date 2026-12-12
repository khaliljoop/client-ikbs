# IKBS F03-B1a-1-INT — Intégration coordonnée

**Verdict technique permanent — PASS AVEC RÉSERVES.** Les trois patches réceptionnés sont intégrés. Fastify et Next.js sont opérationnels. Les contrôles privés restent à recevoir par l’opérateur.

## Préflight et qualification

Le backend part de master `967e50bec200065847cdde7072cbf99d9d69ff60`, arbre propre. Next.js part de master `eeaac15e770ae2d7ddcc758c5e076d20582e325d`, avec les livrables documentaires préexistants préservés. Node 24.18.0 sur l’hôte et 22.23.5 dans l’image API. TypeScript 5.9.3, Vitest 4.1.11, Next.js 16.3.5. Les lockfiles restent aux SHA-256 backend `fc8103266ad17ab0bd02cc9a4856e7102f9d189f07761492e80b9298d2da313f` et frontend `fd2378b448379429adc3de6b542032a6c664056578635eb76ed93a069576cbdd`. Les [trois empreintes](ikbs-f03-b1a-1-int/empreintes.txt) correspondent aux livraisons réceptionnées.

Next.js était le consommateur déployé identifié pour les écritures membres et la revue d’approbation, via `IKBS_API_ORIGIN=http://127.0.0.1:3000`. L’inventaire R2 et la confirmation Q04 ne révèlent aucun autre consommateur incompatible actif. Cette vérification couvre le périmètre des dépôts et de la configuration accessible. Flutter historique reste hors intervention.

| Qualification cumulative préalable | Réussis | Échoués | Ignorés |
|---|---:|---:|---:|
| Backend mémoire | 307 | 0 | 23 |
| Backend émulateurs | 366 | 2 | 0 |
| Frontend Node | 31 | 0 | 1 |
| Chrome adhésion | 20 | 0 | 0 |

TypeScript application et tests, ESLint backend sur sources et tests, builds backend et frontend et TypeScript frontend ont réussi sur les copies. Compose jetable à 0/0 a réussi le démarrage, la recréation et le redémarrage. Sur émulateurs, l’échec CLI DT-R3-01 a la signature historique. L’autre est le même test concurrent du registre des commissions déjà consigné pendant DT-R3-03-R1, deux créations avec réponses 201 et 500 et gRPC 3 « Transaction is invalid or closed ». Son résultat est conservé, avec la référence cumulative antérieure de 367 réussites et un échec CLI. Aucune répétition n’a été utilisée pour effacer l’écart. DT-R3-02 reste ouverte et bloquante avant la génération réelle. [Preuves](ikbs-f03-b1a-1-int/tests.txt).

## Bascule et état effectif

Les fichiers concernés ont été sauvegardés sous `/tmp/ikbs-int.K7G9vi/backup`. L’ancien processus Next et l’API ont été arrêtés avant les modifications. Les patches ont été appliqués dans l’ordre DT-R3-03-R1, backend R2 puis frontend R2. Chaque fichier intégré a été comparé octet pour octet à la copie qualifiée et les diffs vérifiés. [Backend](ikbs-f03-b1a-1-int/fichiers-backend.txt) et [frontend](ikbs-f03-b1a-1-int/fichiers-frontend.txt).

| Contrôle permanent | Après bascule |
|---|---|
| Conteneur | `api-ikbs`, nouvel ID dans la preuve de démarrage, démarrage UTC 2026-12-11T22:38:34.811450045Z |
| Image | SHA identique à l’image précédente, dépendances résolues dans le volume conservé |
| Compose | Deux fichiers standards corrigés, projet `api_ikbs`, réseau `api_ikbs_default`, volume `api_ikbs_node_modules` |
| Firebase | Projet `demo-ikbs-l1a`, Auth `host.docker.internal:19099`, Firestore `host.docker.internal:18081` |
| Bootstraps | 0/0 dans la fusion et le conteneur, aucune exécution détectée dans ses journaux |
| Émulateurs | PID Auth 9585 et Firestore 9670, mêmes écoutes et destinations |
| Fastify | http://127.0.0.1:3000/health HTTP 200 |
| Next.js | http://localhost:3000/login HTTP 200, processus PID 65539 sur IPv6 loopback, asset HTTP 200 |
| Contrats actifs | Relais anonyme auth/me HTTP 401. Espaces privés HTTP 307 sans session. Route publique de D1000001 HTTP 200. |

**DT-R3-03 est close.** Le nouveau démarrage permanent a été vérifié sans la surcharge d’urgence, avec 0/0 effectif. **DT-R3-03-IMG reste ouverte** pour la reconstruction de l’image. Q03 a été appliquée avec conservation de l’image et du volume actifs. La surcharge d’urgence demeure disponible pour le rollback vers l’ancien Compose. [État avant](ikbs-f03-b1a-1-int/permanent-avant.txt), [bascule](ikbs-f03-b1a-1-int/bascule.txt) et [état après](ikbs-f03-b1a-1-int/permanent-apres.txt).

Aucune session opérateur n’a été fournie à l’agent. Les vérifications fonctionnelles privées permanentes INT20 à INT26 restent NOT_VERIFIED et les écritures de recette sont restées isolées. Les ports jetables ont été libérés. Aucun changement des lockfiles, aucune migration, aucun accès Firebase réel, aucun commit ni push. Les dettes DT-R3-01, DT-R3-02, DT-A4E-01, DT-A4E-02, AFF19 et DET03 restent ouvertes dans leurs périmètres.

[Recette opérateur et liens](IKBS-F03-B1a-1-INT-RECETTE-OPERATEUR.md) · [Matrice INT](IKBS-F03-B1a-1-INT-MATRICE-QUALIFICATION.md) · [Rollback](ikbs-f03-b1a-1-int/README.md) · [Transition B1a-2](IKBS-F03-B1a-2-TRANSITION-JOURNAL-STATUTS.md).

Arrêt après intégration. B1a-2 attend la réception opérateur.
