# IKBS — Registre de suivi fonctionnel

Le registre distingue l’implémentation, les preuves techniques, la présence dans DEV et la réception opérateur. Les rapports antérieurs restent consultables pour leurs preuves d’origine.

| ID | Observation | État d’implémentation | Preuve technique R2 | Recette opérateur et réserves |
| --- | --- | --- | --- | --- |
| OBS01 | Astérisques des champs réellement requis | Demande, ajout de membre et fonction couverts. | Labels associés testés dans Chrome jetable. | À recevoir dans DEV. |
| OBS02 | Username automatique et global | Génération et réservation atomique réutilisées par le backend à mots de passe. | Homonymes interorganisation en Chrome jetable. Protection du propriétaire et rollback sur Firestore Emulator. | À recevoir dans DEV. |
| OBS03 | Invitation, activation et login | L’adaptateur DEV reprend le username réservé dans l’e-mail et l’identité. Le lien expire et son usage est unique. | Chrome jetable pour le flux Firebase Auth historique. Capture d’invitation, empreintes et activation testées avec `StoredPasswords`. | Réception DEV en attente. USR09/USR10, rapprochement ou nouvelle appartenance d’une identité préexistante après réservation, restent bloqués jusqu’à une preuve d’identité appropriée. Les erreurs SMTP et reprises doivent encore être vérifiées en recette. |
| OBS04 | Espace d’un membre simple | Profil, commissions et fonctions propres. Annuaire soumis à des droits explicites. Sélecteurs métiers dédiés. | Tests HTTP des périmètres et Chrome avec profil synthétique. | À recevoir dans DEV. |
| OBS05 | Tri des sept registres | Demandes, membres, catégories, commissions, fonctions, types et configurations trient avant le découpage. | Bascule des en-têtes en Chrome et tests serveur sur les types et membres. | TRI10 reste ouvert. Plusieurs requêtes lisent encore le registre filtré avant tri. Introduire un parcours indexé et des curseurs liés aux filtres sans supprimer la recherche existante. Aucun nouvel index cloud propre à TRI10 n’a été créé. |
| OBS06 | Approbation avec date et fuseau facultatifs | Quatre combinaisons prises en charge. Date seule en attente, puis validable sur Mon profil. | Tests HTTP des combinaisons et Chrome pour le parcours date seule. | À recevoir dans DEV. |
| OBS07 | Icônes des fonctions | États et actions distingués avec des libellés accessibles. | Chrome du référentiel et du catalogue local sur données synthétiques. | À recevoir dans DEV. |
| OBS08 | Publication des cotisations | Notifications de résultat, date et état, relecture GET seule et résultat réseau indéterminé. | Scénarios Chrome jetables et fenêtre unique relue. | Mutation AALD bloquée faute d’autorisation de recette. INT25 historique reste FAIL. |
| OBS09 | Journal des statuts | Statut, version et historique sont lus dans une même transaction autorisée. Le frontend réinitialise sa vue si les droits ou la session changent. | Tests d’historique et de révocation avant transaction. Chrome sur fiches nouvelles et héritées. | HIS05, HIS08 et SEC08 gardent une réserve sur les interleavings exhaustifs en concurrence et les retards réseau. |
| OBS10 | Cotisations individuelles | Hors périmètre R2. | Aucune génération. | Reste à livrer après le socle historique et l’éligibilité. |

Les OBS01 à OBS09 sont intégrées dans les sources DEV chargées par le backend et le frontend. L’état de la relance et les contrôles effectués sur l’application réellement active figurent dans [la réception R2](IKBS-F03-B1a-2-R2-RECEPTION.md). Aucune observation ne vaut réception utilisateur avant confirmation de l’opérateur.

## Réception opérateur et compléments B1a-3 à B1b

Le responsable a confirmé OBS01, OBS04, OBS05, OBS07 et OBS09. OBS02 et OBS03 sont reçues avec une réserve fondateur. OBS06 et OBS08 ont été signalées en échec dans DEV. Les nouvelles preuves et les réserves de cette livraison figurent dans [la réception](IKBS-F03-B1a3-B1b-RECEPTION.md).

| ID | Observation | Couverture de la livraison |
| --- | --- | --- |
| OBS11 | Username du fondateur | Génération et attribution atomiques à une identité nouvelle. Alias des comptes vérifiés préservé. |
| OBS12 | Création avec e-mail facultatif | PASS technique et intégration DEV · fiche sans e-mail, username réservé, aucun compte créé à ce stade. Réception utilisateur ouverte. |
| OBS13 | Compléter l’e-mail à l’invitation | PASS technique et intégration DEV · saisie à l’invitation, contrôle d’identité, association transactionnelle et délai de renvoi existant. Réception utilisateur ouverte. |
| OBS14 | Lenteur DEV | Sondes publiques et neuf GET privés mesurés. Ventilation et TRI10 ouverts. |
| OBS15 | Adhésion facultative sur fiche manuelle | Création manuelle avec adhésion facultative qualifiée. Réception DEV ouverte. |
| OBS16 | Date effective de début des cotisations | Borne financière distincte, régularisation individuelle et groupée qualifiées. |
| OBS17 | Formulaire de création simplifié | Création simplifiée livrée. Photo ouverte. |
| OBS18 | Activation sans e-mail | Activation sans e-mail qualifiée sur émulateur et Chrome. |
| OBS19 | Changement obligatoire du secret temporaire | Session restreinte et remplacement obligatoire qualifiés dans Chrome. |
| OBS20 | Modifier son profil personnel | Coordonnées organisationnelles, mot de passe et adresse de connexion vérifiée livrés. Photo ouverte. |

Le 13 décembre, la requête des fenêtres de publication a été requalifiée après création de l’index ciblé. Les six autres index manquants sont documentés dans [l’inventaire DEV](IKBS-INDEX-FIRESTORE-DEV.md). OBS08 reste ouverte pour la publication complète.

Consolidation du 13 décembre · OBS15 et OBS16 passent en qualification technique pour la création et la régularisation individuelle. OBS17 reste partielle, avec création par prénom, nom et date effective, et photo ouverte. Les six index complémentaires et leurs lectures sont validés. OBS08 reste ouverte pour la publication utilisateur, dont le brouillon historique porte une date d’effet passée.

Finalisation partielle · OBS18 et OBS19 ont passé l’activation synthétique de bout en bout avec Firestore Password et Chrome. La régularisation groupée a passé la sélection de deux fiches, l’aperçu et la confirmation dans Chrome. OBS20 bénéficie du changement de mot de passe personnel. La photo et la vérification de la nouvelle adresse restent ouvertes.

Reprise du profil · OBS20 inclut l’adresse de connexion vérifiée et la rotation de session. La photo reste ouverte. Le moteur pur B1b est qualifié avec des preuves synthétiques. Le raccordement aux historiques bloque encore la réception financière.

OBS09 · L’observation initiale d’une fiche sans événement conserve une preuve à partir de l’instant du constat. L’observation est autorisée et versionnée. Le scénario de révocation avant la transaction et de deux confirmations concurrentes a été exercé. L’exhaustivité HIS05, HIS08 et SEC08, les corrections et les preuves antérieures restent ouvertes.

La clôture partielle ajoute la preuve persistée de statut et de catégorie au moteur B1b et rend modifiable le contact organisationnel dans Mon profil. Les commissions historiques, les corrections et TRI10 restent ouverts. [État de clôture B1b](IKBS-F03-B1a3-B1b-RECEPTION.md).

Les arbitrages OBS21 à OBS26 et leurs statuts actuels figurent dans la [grille de recette consolidée](IKBS-F03-B1a3-B1b-RECEPTION.md#arbitrages-obs21-à-obs26). Le formulaire public et la section Accès numérique ont été requalifiés dans Chrome isolé.

Le responsable reporte OBS25, OBS26 et la récupération assistée sans canal vérifié. Le socle financier demeure NO-GO pour B1c + B2a. Le ciblage commission est raccordé et qualifié en lecture individuelle sur émulateur. Voir [Recentrage sur le socle financier](IKBS-F03-B1a3-B1b-RECEPTION.md#recentrage-sur-le-socle-financier).

Le 14 décembre, le registre des commissions a repris le rejeu existant des transactions fermées sur Firestore Emulator. Trois exécutions ciblées valident les créations concurrentes et le lecteur historique. La revue des corrections auditées et celle de la publication historique restent bloquées.

AT01 et AT02 sont intégrés aux sources actives. Les parcours Chrome isolés vérifient une première publication historique et une rectification de statut avec relecture de l’audit. La clôture complète demeure NO-GO en raison de HIS05, HIS08, SEC08 et DT-R3-02. Voir [la grille de réception](IKBS-F03-B1a3-B1b-RECEPTION.md#autorisations-techniques-at01-et-at02).

RF01 a corrigé l’action d’invitation initiale affichée sur un compte permanent. Les capacités corrigées ont été relues après intégration sur la fiche DEV autorisée. La réception humaine de la correction demeure ouverte. Voir [RF01](IKBS-F03-B1a3-B1b-RECEPTION.md#rf01--réception-dev-et-qualification-finale).

RF02 a qualifié le rejeu après révocation AUTH-R11 et les interleavings ciblés de lecture B1b et d’archivage. L’extension AT03 attend la validation de CH01 à CH16. Voir [la matrice RF02](IKBS-F03-B1a3-B1b-RECEPTION.md#rf02--clôture-du-socle-historique).

RF03 livre la politique de mots de passe et les trois domaines AT03. La récupération assistée sans preuve indépendante reste bloquée. Les décisions registre et génération demeurent séparées. Voir [l’état de développement](IKBS-ETAT-DEVELOPPEMENT.md) et [la réception détaillée](IKBS-F03-B1a3-B1b-RECEPTION.md#rf03--auth-et-corrections-historiques).


### F03-B1b-RF04

Qualification du socle de consultation théorique B1b sur émulateurs jetables. Rectifications AT03 testées avec conservation des faits sources, respect des fenêtres, changements de statut et d’affectation, refus inter-organisations et révocations avant reprise. Chrome couvre le retour tardif du journal AT03 lors d’un changement de fiche, d’espace ou de session. La réception humaine des rectifications reste ouverte. La génération demeure NO-GO avec DT-R3-02. OBS27 reste reportée indépendamment. Voir les [résultats et la décision RF04](IKBS-F03-B1a3-B1b-RECEPTION.md#rf04--qualification-ciblée-at03).

### RF04-AUTH-FIX

OBS31 ajoute le retour de chargement et prévient la double génération. OBS32 corrige la suppression du nouveau cookie par le 401 retardé d’une ancienne requête. Le délai d’activation est affiché et les contrôles Fastify continuent de refuser les actions métier d’une session restreinte. G10 attend la réception humaine. [Résultats RF04-AUTH-FIX](IKBS-F03-B1a3-B1b-RECEPTION.md#rf04-auth-fix--génération-et-session-dactivation)

### RF04-AUTH-FIX-R1

OBS31 PASS définitif. OBS32 FAIL en réception humaine DEV et diagnostic assisté en attente. OBS33 clôturée. G10-01 à G10-04 reçus et G01 à G10 PASS pour le registre individuel. F03-B1c + B2a GO recommandé, en attente d’autorisation de démarrage. Génération financière NO-GO au titre de DT-R3-02. DT-R3-01 et le report d’OBS27 restent suivis. [Réception G10 et diagnostic DEV](IKBS-F03-B1a3-B1b-RECEPTION.md#rf04-auth-fix-r1--réception-g10-et-diagnostic-dev)

### F03-B1c + B2a

Le registre individuel apporte synthèse, listes et détail dans la fiche membre. Le droit financier est séparé de la lecture des membres. Mémoire, émulateur et Chrome qualifient les trois familles. La réception DEV reste conditionnée aux deux index et à une identité déjà habilitée. Génération financière NO-GO. [Contrats et réception](IKBS-F03-B1c-B2a-RECEPTION.md)

### F03-B1c + B2a-R1

Index DEV créés de façon ciblée, avec conservation des sept index historiques. Édition du rôle financier, absence d’onglet sans droit et refus des sessions restreintes vérifiés sur émulateur. L’attribution réelle et la réception authentifiée DEV restent en attente. Génération financière NO-GO. [Résultats R1](IKBS-F03-B1c-B2a-RECEPTION.md#r1--index-dev-habilitations-et-obs34)

Les deux index R1 sont READY. Les six lectures Firestore de contrôle ont réussi. La recette HTTP authentifiée reste en attente d’une intervention du responsable.

### F03-B1c + B2a-R2

Politique RBAC-E13 préparée et qualifiée sur copie isolée. Le droit de lecture financière devient natif, avec conservation des délégations, des rôles personnalisés et des exclusions sensibles et globales. DEV conserve sa politique active. OBS34 attend activation autorisée et réception humaine. [Rapport R2](IKBS-F03-B1c-B2a-R2-EVOLUTION-RBAC.md)

### F03-B1c + B2a-R3

Préflight du patch et consultation de l’environnement DEV effectués. Activation DEV ensuite effectuée. Droit financier effectif et délégable confirmé côté serveur pour AALD. Recette authentifiée et OBS34 ouvertes. Génération financière NO-GO. [Matrice R3](IKBS-F03-B1c-B2a-RECEPTION.md#r3--préflight-dintégration-dev)

### Clôture humaine F03-B1c + B2a-R3

AALD, 14 décembre 2026, 11/11 PASS et RAS. Registre individuel reçu en lecture seule. R1, R2 et R3 validés, OBS34 clôturée, RBAC-E13 permanente. Détail d’une obligation réelle NOT_VERIFIED. DT-R3-01 et DT-R3-02 restent ouvertes, OBS27 et OBS32 indépendantes, TRI10 reportée. Génération financière NO-GO. [Contrôles H1 à H11](IKBS-F03-B1c-B2a-RECEPTION.md#r3--réception-humaine-définitive-du-14-décembre-2026)

### F03-B1d + B2b · Qualification partielle

Le registre individuel reçu après OBS34 demeure le parcours métier disponible. Le socle isolé de génération réutilise B1b et B1c. La consultation des anomalies retient `contributions.generation.anomalies.read`. La réception du lot reste BLOCKED et la génération réelle NO-GO. DT-R3-01 et DT-R3-02 restent ouvertes. [Matrice de qualification](IKBS-F03-B1d-B2b-QUALIFICATION.md)

### F03-B1d + B2b · S2 Sélection et intégration métier

Le moteur isolé sélectionne par configuration, période et périmètre de membres, puis réutilise l'éligibilité historique B1b et le registre B1c. Le mode de publication inconnu reste indéterminé avant tout effet financier. L'aperçu est borné et paginé. La réception S2 et l'arbitrage sur les anciens modes de publication restent ouverts. Génération réelle NO-GO. [Matrice S2 et résultats](IKBS-F03-B1d-B2b-S2-SELECTION-ELIGIBILITE.md)

### F03-B1d + B2b · S3 Orchestration isolée

S2 est reçu sur son périmètre isolé. PUB-LEGACY-01 conserve un résultat indéterminé sans effet financier pour les modes anciens non attestés. S3 introduit l'aperçu global, les segments et le traitement versionné. La réception complète et l'activation restent bloquées par les preuves de cohérence et de concurrence restantes. S4 et B1e-TX attendent un mandat distinct. [Rapport S3](IKBS-F03-B1d-B2b-S3-ORCHESTRATION-TRANSACTIONS.md)

### F03-B1d + B2b · S3-R1 Diagnostic

La réception partielle S3 est conservée. R1 reproduit l'omission d'une fiche validée entre la dernière relecture et la confirmation, ainsi que le verrou résiduel Firestore après SIGKILL avant commit. Le rejeu après commit réussit. La preuve de complétude transactionnelle des writers nécessite un arbitrage. DT-R3-01 et DT-R3-02 restent ouvertes, S4 reste en attente et la génération réelle demeure NO-GO. [Rapport et matrices R1](IKBS-F03-B1d-B2b-S3-R1-COHERENCE-REPRISE.md)

### F03-B1d + B2b · S3-R2 Preuve et récupération isolées

Le jeton d'éligibilité par organisation refuse le cas de confirmation périmée reproduit en R1. La reprise bornée après SIGKILL avant commit a réussi sur la même instance d'émulateur. S3-R2 reste BLOCKED pour réception complète compte tenu des régressions cumulatives et des preuves de concurrence et de charge restantes. DT-R3-01 et DT-R3-02 restent ouvertes. Génération réelle NO-GO. [Rapport et actualisation des matrices](IKBS-F03-B1d-B2b-S3-R2-PREUVE-COHERENCE-RECUPERATION.md)

### F03-B1d + B2b · S3-R3 Qualification isolée

Les scénarios supplémentaires d'initialisation, de cohérence, de contention et de récupération sont documentés. L'architecture R2 reste la référence. Les courses mixtes, les garanties sur les writers déployés et DT-R3-01/02 maintiennent S3 BLOCKED. S4 et B1e-TX attendent un mandat distinct. Génération réelle NO-GO. [Rapport et matrices R3](IKBS-F03-B1d-B2b-S3-R3-QUALIFICATION-EXHAUSTIVE.md)

### F03-B1d + B2b · S3-R4-A Intégrité transactionnelle

R4-A ajoute les preuves des deux ordres de commit et de la concurrence mixte pour les scénarios identifiés, avec protection du registre et du jeton R2. Le patch contient uniquement des tests backend. Les writers et entrelacements encore ouverts sont inventoriés. La réception complète reste BLOCKED. Génération réelle NO-GO. [Rapport et matrice R4-A](IKBS-F03-B1d-B2b-S3-R4-A-INTEGRITE-TRANSACTIONNELLE.md)

### F03-B1d + B2b · S3-R4-A2 Clôture ciblée

A2 qualifie le rollback de l'approbation, la consolidation des appels de preuve SDK, deux positions du scellement et un entrelacement publication/matérialisation avec registre réel. Les variantes encore ouvertes maintiennent R4-A BLOCKED. Les réserves de récupération restent transférées à R4-B sans activation. Génération réelle NO-GO. [Rapport et matrice A2](IKBS-F03-B1d-B2b-S3-R4-A2-CLOTURE-INTEGRITE.md)

## R4-B · suites d'intégrité et récupération

Le bloc R4-B qualifie un Commit Firestore à réponse perdue sur le transport HTTP/2 dans les deux états durables, le retour d’un worker vivant sous un fencing périmé et les reprises après des interruptions de candidat et de segment. Les preuves R4-A incluent l’archive membre, l’observation historique entrelacée et le refus d’un tarif incompatible avec une dette réelle. La réception complète des deux blocs reste BLOCKED. Les réserves de cycle de vie, d’acquisition à RPC lents et de panne réelle du service sont documentées. L’intégration Fastify et l’inventaire des writers déployés demeurent des préconditions. Génération réelle NO-GO. [Matrices et preuves R4-B](IKBS-F03-B1d-B2b-S3-R4-B-RECUPERATION-CLOTURE.md)

## R4-C · intégrité, récupération et charge

Les trois réserves d’intégrité W09, W11 et W15 disposent de mesures ciblées. Le gel du même processus Firestore Emulator et la lecture SDK interrompue sont qualifiés. L’épuisement du budget d’admission pendant un verrou réel reste non vérifié. Les mesures de charge et le plan de première recette sont consolidés dans le rapport R4-C. DT-R3-01 et DT-R3-02 restent ouvertes. S3 reste BLOCKED pour réception complète et la génération réelle NO-GO. [Rapport, matrices et mesures R4-C](IKBS-F03-B1d-B2b-S3-R4-C-QUALIFICATION-FINALE.md)

## S4-PRE · Arrêt avant intégration HTTP

S3-30 et S3-37/GEN-36 ont réussi en qualification isolée. S3-18 échoue lorsqu’un résultat existe déjà au curseur. Le moteur refuse le pas, mais le run persiste en RUNNING sans motif et conserve sa lease. Le raccordement HTTP reste BLOCKED. Génération réelle NO-GO. [Diagnostic et reproduction S4-PRE](IKBS-F03-B1d-B2b-S4-INTEGRATION-RECETTE-ISOLEE.md)

## S4 · Recette isolée prête pour retour humain

S4-PRE-R1 corrige la transition terminale sur résultat contradictoire. Fastify, le RBAC explicite et Next.js sont raccordés dans les copies jetables. Le parcours principal réussit sur Auth et Firestore Emulator et dans Chrome, avec trois obligations de 5 000 XOF et un rejeu sans doublon. La réception humaine est en attente. DEV actif intact, génération réelle NO-GO, B1e-TX hors périmètre. [Intégration et recette](IKBS-F03-B1d-B2b-S4-INTEGRATION-RECETTE-ISOLEE.md)

## Réception humaine S4 · 18 décembre 2026

S4 est reçu sur la recette isolée, 8/8 PASS. S3 reste partiellement qualifié. B1e-TX est autorisé en copie isolée. Génération réelle NO-GO. [Procès-verbal du 18 décembre 2026](IKBS-F03-B1d-B2b-S4-RECEPTION-HUMAINE.md)

## B1e-TX · Bilan isolé

La qualification ciblée a exercé les créations concurrentes de commissions et de rôles, la matérialisation avec publication et écrivains concurrents, ainsi que la reprise sous verrou réel. La reprise a réussi au troisième appel. L’épuisement du budget nominal, la cause de DT-R3-02 et la preuve opérationnelle des chemins d’écriture externes restent ouverts. B1e et génération réelle NO-GO. [Rapport B1e-TX](IKBS-F03-B1e-TX-QUALIFICATION-TRANSACTIONNELLE.md)

### F03-B1e-PRE · Qualification isolée et décisions restantes

S4 reste reçu à 8/8. REC-13 et B-06 sont clôturés pour le nominal émulateur. PRE a exercé l’arrêt des admissions Fastify, les Commits ambigus et la restauration Firestore dans une seconde instance. DT-R3-02 conserve sa cause historique NOT_VERIFIED. L’attestation DEV en lecture seule et la procédure d’arrêt/reprise sur la topologie opérateur restent à autoriser ou qualifier. B1e-PRE global BLOCKED. B1e et F03-C en attente. Génération financière réelle NO-GO. [Dossier PRE](IKBS-F03-B1e-PRE-PREPARATION-OPERATIONNELLE.md)

### F03-B1e-PRE-R1 · Arrêt multi-processus et attestations

Arrêt de deux Fastify sur émulateur, reprise du seul run autorisé sur une instance sans socket, refus de l’ancien worker, arrêt sur divergence et rapprochement du registre qualifiés en isolation. Collecte brute forfaitaire mensuelle sur un périmètre fictif et restauration complémentaire de 50 documents réussies. Attestations DEV BLOCKED faute d’identité de lecture seule attestée. Acquittement humain et topologie pilote restent à qualifier. DT-R3-02 NOT_VERIFIED pour sa cause historique. Aucune lecture métier DEV. [Dossier PRE-R1](IKBS-F03-B1e-PRE-PREPARATION-OPERATIONNELLE.md#pre-r1--attestations-distantes-et-qualification-opérationnelle)

### F03-B1e-PRE-R2 · Attestations et sélection AALD

Neuf index reçus par preuve administrateur. CLI confirme Firestore Native en nam5, PITR désactivé et zéro programmation de sauvegarde. Règles deny-all concordantes. AALD identifié publiquement sous C8194399. UUID et catalogue privé en attente de session AALD. Recette opérateur préparée, acquittement à remettre. B1e-PRE reste BLOCKED. Génération financière réelle NO-GO. [Dossier PRE-R2](IKBS-F03-B1e-PRE-PREPARATION-OPERATIONNELLE.md#pre-r2--attestations-catalogue-aald-et-recette-opérateur)

### REAL-03-START · Consultation DEV

Fastify et Next.js disponibles en loopback pour la recette humaine AALD à [http://localhost:3000/login](http://localhost:3000/login). Catalogue C2 en lecture seule et mutations métier fermées. Cycle de session qualifié sur Emulator et attributs du cookie vérifiés dans Chrome sur HTTP localhost. Connexion réelle et réception H01 à H06 en attente du propriétaire. [Preuves, commandes et procédure d’arrêt](IKBS-F03-C4-REAL-03-START.md#arbitrage-http-et-mise-à-disposition-effective)

### REAL-03-AUTH-FIX-02 · Connexion DEV F03-C

Le fournisseur historique FIRESTORE_PASSWORD est qualifié sur Emulator et actif dans F03-C en lecture seule. Le conteneur DEV habituel a été arrêté temporairement. La reprise humaine H01 sur F03-C est en attente. [Preuves et retour arrière](IKBS-F03-C4-REAL-03-AUTH-FIX-02.md)

### REAL-03-RBAC-03 · Administration native C2

Candidat qualifié sur banc isolé pour les droits C2 natifs et le traitement du profil de consultation. Les services DEV restent sur la version précédente. La qualification navigateur et l’activation transversale attendent la réception. [Rapport et patches](IKBS-F03-C4-REAL-03-RBAC-03.md)

### REAL-03-RBAC-03 · Activation DEV

Les quatre droits C2 natifs sont actifs dans F03-C DEV. Garde de consultation et verrous conservés. T14 et T16 vérifiés dans Chrome sur contrat isolé. Les huit contrôles de réception AALD restent à reprendre par le propriétaire. [Rapport d’activation](IKBS-F03-C4-REAL-03-RBAC-03-ACTIVATION.md)

### REAL-03-RBAC-04 · Autonomie administrative

Le candidat sépare les trois droits de versement et rend natives les permissions métier validées, sous les verrous de composition inchangés. État humain reçu à 18/23, activation et cinq contrôles restants en attente. [Rapport, inventaire et patches](IKBS-F03-C4-REAL-03-RBAC-04.md)

FIX-01 reste **BLOCKED** sur le reclassement de `members.read`, qui participe aussi à l’autorisation de consulter l’éligibilité individuelle historique. Les 11 tests sur émulateur passent. Chrome confirme l’ouverture de Versements et l’absence du sélecteur pour l’administrateur natif sans ce droit. La recherche positive reste à qualifier après arbitrage. La recette humaine reste à 18/23. [Rapport FIX-01](IKBS-F03-C4-REAL-03-RBAC-04-FIX-01.md)

FIX-02 mutualise l’accès au sélecteur Versements avec l’annuaire. La recherche et la sélection sont vérifiées dans Chrome sur le contrat simulé pour un administrateur natif sans octroi direct. L’éligibilité historique et les verrous financiers gardent leurs conditions. DEV reste sur RBAC-03 et la recette humaine à 18/23. [Rapport FIX-02](IKBS-F03-C4-REAL-03-RBAC-04-FIX-02.md)

RBAC-04 + FIX-02 est activé sur DEV en lecture seule. Recette humaine AALD à 18/23, H05-01 à H05-04 et H06 à recevoir. DT-RBAC-01 ouverte sur la préparation financière. Génération et encaissement restent NO-GO. [Rapport d’activation](IKBS-F03-C4-REAL-03-RBAC-04-ACTIVATION.md)

**REAL-03 clôturé.** Réception humaine définitive 23/23 PASS. H01 3/3, H02 3/3, H03 5/5, H04 5/5, H05 4/4 et H06 3/3. La clarification valide l’absence de confirmation de versement et d’action financière interdite. Non-régressions C2 et Membres PASS. RBAC-04 + FIX-02 reçu définitivement. DT-RBAC-01 demeure ouverte.

REAL-04 prépare l’ouverture ciblée des mutations C2 sur un candidat isolé. L’activation réelle reste bloquée sur la preuve de traçabilité métier et soumise à autorisation distincte. [Rapport REAL-04](IKBS-F03-C4-REAL-04-MOYENS-DE-PAIEMENT.md)

AUDIT-01 qualifie R25 sur Firestore Emulator. REAL-04 est présenté à **28/28 PASS techniques** pour réception. L’activation réelle C2 demeure soumise à autorisation distincte. Consultation et rétention de l’audit à arbitrer. [Rapport AUDIT-01](IKBS-F03-C4-REAL-04-AUDIT-01.md)

REAL-04 + AUDIT-01 reçu techniquement à 28/28. Activation C2 AALD BLOCKED avant autorisation explicite. DT-C2-PERF-01 ouverte pour le coût des lectures avant pagination. [Préflight d’activation](IKBS-F03-C4-REAL-04-ACTIVATION.md)

GO propriétaire reçu pour l’activation C2 limitée à AALD. Le GET authentifié de vérification du pilote reste à recevoir avant intégration. [Rapport d’activation](IKBS-F03-C4-REAL-04-ACTIVATION.md)

REAL-04 + AUDIT-01 activé sur DEV pour AALD uniquement après confirmation du pilote par GET authentifié. Garde générale et verrous financiers maintenus. H01 à H15 en attente de réception. [Rapport d’activation](IKBS-F03-C4-REAL-04-ACTIVATION.md)

F03-REPRISE-01 retient les espèces pour l’encaissement V1 et conserve le catalogue paramétrable. La recette humaine C2 se poursuit en parallèle. Prochain lot proposé sur émulateur, preuve FX22 puis génération STANDARD et relecture du registre. Génération et encaissement réels NO-GO. [Plan de reprise](IKBS-F03-REPRISE-01.md)

F03-GEN-REPRISE qualifie FX22 sur le candidat exact et le chaînage STANDARD jusqu’à la fiche membre dans Chrome sur Firestore Emulator. Preuve limitée à cette composition isolée. FX23 FAIL, ARCH-PERSIST-R2 et B1e-PRE BLOCKED. Génération et encaissement réels NO-GO. [Rapport de qualification](IKBS-F03-GEN-REPRISE.md)

F03-GEN-REPRISE-02 qualifie la composition F03-C isolée sur Emulator et dans Chrome, I01 à I18 PASS. Patch de qualification limité aux tests. Les écritures et les services DEV restent inchangés. [Rapport de qualification F03-C](IKBS-F03-GEN-REPRISE-02.md)

F03-GEN-TRANSACTION-01 reproduit FX23 HTTP 200/500 dans la lecture d’historique, avec un seul événement durable et sans correction de production. PERSIST-05 et PERSIST-06 PASS dans les périmètres Emulator qualifiés. B02, ARCH-PERSIST-R2 et B1e-PRE restent BLOCKED. [Rapport transactionnel](IKBS-F03-GEN-TRANSACTION-01.md)

REAL-05-PREP-01 qualifie sur Emulator l’initialisation séparée et idempotente des projections nouvelles, le rapprochement en lecture seule et les lectures HTTP. Le mode opérationnel et la preuve réelle d’absence de paiement restent à arbitrer. [Rapport et preuves](IKBS-F03-C4-REAL-05-PREP-01.md)

F03-OPERATIONNEL-01 raccorde la sélection Versements au registre d’obligations Fastify en lecture seule. Les soldes absents sont signalés explicitement. Les scénarios Chrome sur DTO fictifs sont qualifiés. La réception DEV et les écritures financières restent en attente. [Livraison et captures](IKBS-F03-OPERATIONNEL-01.md)

F03-OPERATIONNEL-02 raccorde le calendrier publié, l’inspection d’éligibilité et la génération synthétique au détail des configurations. Le parcours Chrome avec Firestore Emulator crée trois obligations fictives et les retrouve dans le registre et Versements. Le patch backend cible la consolidation ARCH-03. Diagnostic DEV et opérations financières réelles restent fermés. [Livraison et captures](IKBS-F03-OPERATIONNEL-02.md)

F03-OPERATIONNEL-03 consolide OPERATIONNEL-02 sur ARCH-03. La recette humaine DEV rapporte un registre 2026 vide pour le membre sélectionné. Les métadonnées de neuf index DEV ont été lues, dont deux signatures du pilote confirmées READY. Le diagnostic métier reste BLOCKED par la couverture des requêtes, l’IAM effectif et le créneau stable. [Consolidation et préflight](IKBS-F03-OPERATIONNEL-03.md)

F03-OPERATIONNEL-05 ajoute le menu indépendant Génération des cotisations et la présélection depuis une configuration. Navigation, habilitations et états indisponibles vérifiés dans Chrome avec des DTO fictifs. La création de l’index pilote a reçu HTTP 403. La bascule Docker et le diagnostic métier DEV restent BLOCKED. [Livraison et matrice de réception](IKBS-F03-OPERATIONNEL-05.md)

F03-OPERATIONNEL-06 reçoit en DEV le menu indépendant et la sélection de Natte bi. Le plan D-date reste bloqué par le tri descendant de l’index créé. Les occurrences DEV et le diagnostic métier restent à vérifier. [Preuves et actions opérateur](IKBS-F03-OPERATIONNEL-06.md)

F03-OPERATIONNEL-07 confirme l’index ascendant READY et le plan D-date HTTP 200. Le diagnostic DEV attend les preuves de droits effectifs et de stabilité du créneau. [Rapport](IKBS-F03-OPERATIONNEL-07.md)

F03-OPERATIONNEL-08 confirme les permissions Firestore au niveau projet et qualifie la compilation et 19 contrôles ciblés avec le verrou OP07. La preuve IAM sur la base et le créneau stable restent nécessaires au premier diagnostic réel. [Rapport et preuves](IKBS-F03-OPERATIONNEL-08.md)

F03-OPERATIONNEL-10 livre le candidat de préflight fonctionnel borné et reproduit FX23 dans deux passages sur trois. Le premier diagnostic réel attend la preuve de stabilité des producteurs et la confirmation du créneau. [Résultats et patch](IKBS-F03-OPERATIONNEL-10.md)

F03-OPERATIONNEL-11 intègre le préflight fonctionnel et qualifie son parcours CLI sur Emulator. Le candidat d’inspection Fastify et Next.js reste en attente d’un agrégat réel. FX23 et B02 conservent leurs réserves. [Rapport et preuves](IKBS-F03-OPERATIONNEL-11.md)

F03-OPERATIONNEL-12 qualifie le candidat d’inspection sur fixtures en Chrome clair et sombre, et documente les preuves opérateur de préflight. Le diagnostic métier attend la confirmation du créneau. FX23 et B02 restent ouverts. [Rapport et preuves](IKBS-F03-OPERATIONNEL-12.md)

F03-REPRISE-METIER-01 ajoute l’historique des versements confirmés et les totaux attendus, versés et restants dans la recette isolée. Validation HTTP mémoire et Firestore Emulator. Les verrous financiers réels restent en vigueur. [Livraison et preuves](IKBS-F03-REPRISE-METIER-01.md)

### F03-REPRISE-METIER-02

Qualification isolée de la chaîne génération STANDARD, initialisation séparée Option B, deux confirmations en espèces et relecture du registre et de l’historique. Sept tests Emulator et trois tests mémoire réussis. Chrome intégré reste NOT_VERIFIED. Génération et encaissement réels NO-GO. Voir [le rapport RM02](IKBS-F03-REPRISE-METIER-02.md).

### F03-REPRISE-METIER-03

La recette Chrome intégrée Next.js, Fastify et Firestore Emulator passe les douze contrôles G14. Une obligation de 2 500 XOF est soldée par deux versements synthétiques de 1 800 et 700 XOF. La relecture indépendante confirme une projection et deux affectations. RM04 attend la réception humaine. Génération et encaissement réels NO-GO. Voir [le rapport RM03](IKBS-F03-REPRISE-METIER-03.md).

### F03-REPRISE-METIER-04

Recette isolée multi-membres et multi-obligations, affectations automatique et manuelle, rollback, concurrence et pagination réelle. Chrome RM04 15/15, Chrome RM03 12/12. Aucun accès DEV ou PROD. Génération et encaissement réels NO-GO. Voir [le rapport RM04](IKBS-F03-REPRISE-METIER-04.md).

### Point de reprise confirmé · F03-REPRISE-METIER-05A

OPERATIONNEL-13A est reçu. 13B-PREFLIGHT est PASS, 13B-REAL a obtenu HTTP 404 WITNESS_NOT_FOUND et 13C est PASS en copie isolée. 13D-PREFLIGHT reste BLOCKED sur l’échéance absolue du commit. OPERATIONNEL-12 reste BLOCKED. RM01 à RM04 sont reçus dans leur périmètre qualifié.

RM05A livre le candidat intégrable au client pour le menu Versements, l’action de la fiche membre, la recherche, les affectations et l’historique paginé. Chrome 15/15 sur Emulator. Sources actives intactes. Génération et encaissement réels NO-GO. RM05-B attend réception. [Rapport RM05A](IKBS-F03-REPRISE-METIER-05A.md)

### F03-REPRISE-METIER-05 · Point de réception

RM05-A est reçu et son patch frontend est intégré localement. Le profil financier fermé a été qualifié sur backend local. RM05-B est qualifié en copie isolée sur Firestore Emulator, avec 15 contrôles Chrome, stockage durable séparé, rollback et reprise après perte de réponse HTTP. Les verrous financiers restent actifs et RM06 attend réception. [Intégration frontend](IKBS-F03-REPRISE-METIER-05A-INTEGRATION.md) · [Persistance durable](IKBS-F03-REPRISE-METIER-05B.md)

### F03-REPRISE-METIER-05A-FIX

Le droit de lecture des obligations ouvre désormais Versements dans le client actif. Chrome valide le menu et le lien de consultation avec les capacités financières fermées. FIX-G12 attend la vérification du propriétaire. RM05-B est reçu sur Emulator et RM06 reste en attente. [Rapport du correctif](IKBS-F03-REPRISE-METIER-05A-FIX.md)

### Réception FIX-G12 et F03-REPRISE-METIER-05A-FIX-02

Le propriétaire a confirmé le menu Versements dans le client actif. FIX-G12 est PASS. FIX-02 dissocie les catalogues de types et configurations du registre individuel. La réception humaine des deux listes et l’état réel du registre d’Abib Diop restent NOT_VERIFIED. [Rapport FIX-02](IKBS-F03-REPRISE-METIER-05A-FIX-02.md)

### F03-REPRISE-METIER-05A-FIX-03

FIX-02 G12 est reçu PASS. OBS34 et OBS35 sont clôturées pour les référentiels visibles. OBS37 est corrigée dans le client actif par deux modes de période et une validation locale des bornes. OBS36 reste NOT_VERIFIED pour Abib Diop. OBS38 reste fermée sur le profil opérationnel. Aucun accès distant. [Rapport FIX-03](IKBS-F03-REPRISE-METIER-05A-FIX-03.md)

### F03-REPRISE-METIER-06A et OPERATIONNEL-13D-R1

Le candidat calendrier est PASS en recette Chrome et Emulator, huit occurrences de décembre 2026 à juillet 2027 sans droits de génération. Le `dist` monté par le conteneur actif ne contient pas la route. Les patches et la bascule attendent réception. 13D-R1 reste BLOCKED faute de garantie serveur sur l’échéance du commit. OPERATIONNEL-12 reste BLOCKED, RM06-B attend son mandat, génération et encaissement réels NO-GO. [RM06-A](IKBS-F03-REPRISE-METIER-06A.md) · [13D-R1](IKBS-OPERATIONNEL-13D-R1.md)

### Déblocage opérationnel des obligations individuelles

RM06-A est reçu sur le périmètre isolé et intégré au client actif. Le backend candidat est compilé et le calendrier protégé a été vérifié en injection Fastify. La bascule reste soumise à la revue du dist et au GO propriétaire. 13D-R2 passe ses 12 tests isolés. Son admission DEV reste BLOCKED. OP12-R1 est préparé et le résultat réel d’Abib Diop demeure NOT_VERIFIED. Les verrous financiers restent fermés. [Intégration RM06-A](IKBS-F03-REPRISE-METIER-06A-INTEGRATION.md) · [13D-R2](IKBS-OPERATIONNEL-13D-R2.md) · [OP12-R1](IKBS-OPERATIONNEL-12-R1-PROTOCOLE.md)

### RM06-A-FINALISATION

Réception visuelle du véritable client acquise dans AALD. Calendrier DEV BLOCKED sur le conteneur en service. Revue des 47 écarts du candidat complet et qualification d’un dist minimal de trois fichiers, READY_FOR_SWITCH sous GO explicite. Recette authentifiée en attente après bascule. OPERATIONNEL-12 et OPERATIONNEL-13D restent BLOCKED, RM06-B en attente. [Rapport](IKBS-F03-REPRISE-METIER-06A-FINALISATION.md)

### RM06-A-SWITCH

Bascule Docker du dist minimal PASS. Les 197 empreintes servies concordent. Santé 200, calendrier anonyme 401 et profil financier fermé préservé. La recette authentifiée des deux intervalles et la réception visuelle post-bascule sont en attente du propriétaire. OPERATIONNEL-12 et OPERATIONNEL-13D restent BLOCKED, RM06-B en attente. [Rapport](IKBS-F03-REPRISE-METIER-06A-SWITCH.md)

### Réception RM06-A et qualification RM06-B

SWITCH-G09 et SWITCH-G10 PASS sur réception humaine AALD. Décembre est conforme dans le calendrier complet. Recherche isolée de décembre NOT_VERIFIED. RM06-B confirme sur Emulator trois obligations pour 4 000 XOF, le rejeu de génération, Option B et un solde de 1 500 XOF acquitté en deux versements Chrome. Qualification navigateur PARTIAL pour les boutons de génération. Admission DEV BLOCKED. OPERATIONNEL-12 et OPERATIONNEL-13D restent BLOCKED. [RM06-B](IKBS-F03-REPRISE-METIER-06B.md) · [Guide utilisateur](IKBS-GUIDE-UTILISATEUR-COTISATIONS-VERSEMENTS.md)

### RM06-B-FINALISATION

La chaîne sur données synthétiques Firestore Emulator passe dans la composition unique. Chrome a publié, inspecté, préparé et confirmé la génération, puis affiché son historique. Une preuve devenue obsolète a été refusée. Après l’étape Option B séparée, les deux versements ont soldé l’obligation. OBS39 et OBS40 sont corrigées dans le candidat isolé. L’adaptateur d’exploitation Option B et l’admission DEV restent BLOCKED. Aucun changement des services ou du dist actif. [Rapport](IKBS-F03-REPRISE-METIER-06B-FINALISATION.md)
