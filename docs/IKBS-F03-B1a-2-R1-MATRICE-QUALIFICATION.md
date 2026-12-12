# F03-B1a-2-R1 — Matrice de qualification

**Réception globale BLOCKED.** Les statuts concernent la preuve décrite. La réception humaine R1 est distincte et reste NOT_VERIFIED.

## Services

| ID | Verdict | Preuve |
| --- | --- | --- |
| SVC01 | FAIL | Contexte desktop-linux accessible, réponse de Docker `/_ping` absente après quatre secondes. |
| SVC02 | FAIL | Fastify permanent accepte l’écoute, sans réponse de santé avant le délai. |
| SVC03 | PASS | Page de connexion Next.js permanente, HTTP 200. |
| SVC04 | PASS | Les deux processus émulateurs permanents écoutent sur les ports loopback attendus. |
| SVC05 | BLOCKED | Impossible de relire l’environnement du conteneur pendant le timeout Docker. Les flags jetables sont à 0. |
| SVC06 | PASS | Sondes en lecture seule, aucun redémarrage ni écriture permanente. |

## Username et identité

| ID | Verdict | Preuve |
| --- | --- | --- |
| USR01 | PASS | Création et alias renvoyé dans Chrome, environnement jetable. |
| USR02 | PASS | Normalisation, base vide et longueur, test unitaire exécuté. |
| USR03 | PASS | Accents, prénom composé et apostrophe, unitaire et Chrome. |
| USR04 | PASS | Homonymes via HTTP et alias en majuscules résolu vers la même identité. |
| USR05 | PASS | Création simultanée de deux homonymes via Fastify dans A4400001 et A4400002, aliases distincts en Chrome. |
| USR06 | PASS | Concurrence sur le même ensemble de candidats, test Firestore de réservation et Chrome R1-USERNAME-CONCURRENCE. |
| USR07 | PASS | Abort après préparation de l’écriture et reprise du même alias sur Firestore. |
| USR08 | PASS | Test Firestore du passage de réservation à identité et parcours Auth Emulator. |
| USR09 | BLOCKED | Rapprochement vérifié avec une identité préexistante et un alias déjà réservé à finaliser. |
| USR10 | NOT_VERIFIED | Parcours complet de rattachement multi-organisation avec la nouvelle réservation non rejoué. |
| USR11 | PASS | Conservation de l’alias après renommage d’un membre créé automatiquement dans Chrome. |
| USR12 | PASS | Suites d’authentification et fiches héritées. Aucune migration. |
| USR13 | PASS | Autre propriétaire refusé et collision avec l’enregistrement direct, test Firestore. |
| USR14 | PASS | Alias non résolu à la réservation et connexion refusée avant activation. |

## Invitation et authentification

| ID | Verdict | Preuve |
| --- | --- | --- |
| INV01 | PASS | Capture synthétique Chrome du username, du nom, de l’organisation et du lien. |
| INV02 | PASS | Définition de mot de passe via Fastify et Auth Emulator. |
| INV03 | NOT_VERIFIED | Reprise après erreur forcée de livraison du message de membre. |
| INV04 | PASS | Deuxième essai immédiat refusé HTTP 429. |
| INV05 | NOT_VERIFIED | Expiration du lien d’invitation non exercée dans ce rejeu. |
| AUTH01 | PASS | Connexion avec le username généré. |
| AUTH02 | PASS | Connexion avec l’e-mail de la nouvelle identité. |
| AUTH03 | PASS | Connexion avec alias en majuscules dans Chrome. |
| AUTH04 | PASS | Suite d’authentification et refus de résolution avant rattachement. |
| AUTH05 | PASS | Contrôle d’échec des identifiants dans les suites d’authentification. |
| AUTH06 | PASS | Même ID d’identité et mêmes espaces pour les deux connexions. |
| AUTH07 | PASS | Déconnexion puis HTTP 401 dans Chrome, plus révocation transactionnelle Firestore exercée. |
| AUTH08 | PASS | Erreurs génériques et règles du flux existant couvertes par les suites. |

## Fondateur

| ID | Verdict | Preuve |
| --- | --- | --- |
| FON01 | PASS | Approbation sans informations, Chrome et HTTP. |
| FON02 | PASS | Approbation avec fuseau seul, HTTP. |
| FON03 | PASS | Approbation date seule, Chrome et HTTP. |
| FON04 | PASS | Approbation avec deux valeurs, Chrome et HTTP. |
| FON05 | PASS | Déclaration en attente avec date validée absente, Chrome et Firestore. |
| FON06 | PASS | Validation explicite dans Mon profil après réglage du fuseau. |
| FON07 | PASS | Motif séparé et conservation en cas de journée inexistante, HTTP. |
| FON08 | PASS | Correction de déclaration avant validation et audit, HTTP Firestore. |
| FON09 | PASS | Refus de date future lors d’une déclaration immédiatement validable. La branche de validation ultérieure utilise le même domaine. |
| FON10 | PASS | Journée sautée Pacific/Apia, HTTP. |
| FON11 | PASS | Date America/Havana avec minuit ambigu, Chrome et HTTP. |
| FON12 | PASS | Relecture des auteurs, entrées et dates depuis Firestore. |
| FON13 | PASS | Approbations concurrentes, conflit de version et rollback. |
| FON14 | PASS | Droits de l’approbateur et rattachement du fondateur vérifiés dans les tests. |
| FON15 | PASS | Deuxième enregistrement d’une date validée refusé. |

## Ergonomie

| ID | Verdict | Preuve |
| --- | --- | --- |
| TRI01 | PASS | Demandes, en-tête Référence en Chrome. |
| TRI02 | PASS | Membres, régression du tri global avant pagination, HTTP et Chrome. |
| TRI03 | PASS | Catégories, bascule du libellé en Chrome. |
| TRI04 | PASS | Commissions, bascule du nom en Chrome. |
| TRI05 | PASS | Fonctions, tri du nom et deux états dans le catalogue local en Chrome. |
| TRI06 | PASS | Types, bascule du libellé en Chrome et ordre sur deux pages vérifié par l’API. |
| TRI07 | PASS | Configurations, bascule du libellé en Chrome. |
| TRI08 | PASS | Tests numériques, instants UTC et collation texte. |
| TRI09 | PASS | Tri avant pagination testé sur les membres et les types. Filtres conservés dans les requêtes. |
| TRI10 | BLOCKED | Ordre secondaire stable et page bornée. Les lectures Firestore ne sont pas toutes bornées et les curseurs liés au tri restent à mettre en place. |
| UI01 | PASS | Labels associés aux champs requis de la demande, Chrome. |
| UI02 | PASS | Champs requis du membre et username en lecture seule, Chrome. |
| UI03 | PASS | Label du nom de fonction associé au champ requis, Chrome. |
| UI04 | PASS | Les deux champs d’approbation sont facultatifs et initialement vides, Chrome. |
| UI05 | PASS | Deux états du catalogue local et capture Chrome synthétique. |
| UI06 | PASS | Libellés accessibles distincts, boutons natifs et icônes différentes. En-têtes focalisables et testés au clic en Chrome. |

## Confidentialité et historique

| ID | Verdict | Preuve |
| --- | --- | --- |
| SEC01 | PASS | Profil personnel correct en Chrome, commissions et fonctions lues par le backend. |
| SEC02 | PASS | Membre simple et gestionnaire de participations sans accès direct à l’annuaire. |
| SEC03 | PASS | Lecteur délégué conserve l’annuaire. Gestionnaire de participations dispose seulement du sélecteur correspondant. |
| SEC04 | PASS | Fiche d’un tiers refusée. |
| SEC05 | PASS | Requêtes HTTP directes contrôlées. |
| SEC06 | PASS | Isolation des données et des sélecteurs entre organisations. |
| SEC07 | PASS | Sélecteurs sans données de contact et projection personnelle du journal sans audit. |
| SEC08 | NOT_VERIFIED | Changement d’organisation pendant lecture et perte de droits avant transaction vérifiés. Couverture exhaustive du cache et des révocations concurrentes incomplète. |
| HIS01 | PASS | Événement initial et statut courant vérifiés à la création. |
| HIS02 | PASS | Transitions testées sur mémoire, Firestore et Chrome. |
| HIS03 | PASS | Fiche héritée sans événement rétrospectif. |
| HIS04 | PASS | Couverture inconnue avant la première preuve, projection Chrome. |
| HIS05 | NOT_VERIFIED | Frontières contiguës et transitions au même instant testées. Lecture cohérente concurrente et qualification exhaustive des intervalles restent ouvertes. |
| HIS06 | PASS | Deux transitions concurrentes, une prise en compte et un conflit. |
| HIS07 | PASS | Rollback ciblé sur l’écriture du journal. |
| HIS08 | NOT_VERIFIED | Révocation avant l’entrée en transaction démontrée. Interleavings pendant transition et archivage à compléter. |
| HIS09 | PASS | Pagination par séquence, test HTTP Firestore. |
| HIS10 | PASS | Historique personnel, droits administratifs et projection expurgée. |
| HIS11 | PASS | Première transition d’une ancienne fiche sans fabrication d’un état passé. |

## Publication

| ID | Verdict | Preuve |
| --- | --- | --- |
| PUB01 | PASS | Publication immédiate confirmée dans la qualification isolée. |
| PUB02 | PASS | Publication future et fenêtre SCHEDULED relues. |
| PUB03 | PASS | Refus métier, contrôles Chrome ECH et API. |
| PUB04 | PASS | Conflit de version et habilitations dans les suites HTTP et Chrome. |
| PUB05 | PASS | Double soumission, une seule mutation. |
| PUB06 | PASS | Succès confirmé conservé après échec GET. |
| PUB07 | PASS | Relance de lecture seule, sans répétition de mutation. |
| PUB08 | PASS | Réponse 201 perdue, résultat annoncé indéterminé jusqu’à la relecture. |
| PUB09 | PASS | Une seule fenêtre observée après la perte de réponse. |
| PUB10 | BLOCKED | AALD indisponible sans session opérateur explicitement fournie. INT25 reste FAIL. |

## Observations opérateur

| ID | Verdict | Traçabilité |
| --- | --- | --- |
| OBS01 | PASS | UI01 à UI03. |
| OBS02 | PASS | USR01 à USR08 pour les nouveaux membres. USR09 et USR10 restent ouverts pour les identités existantes. |
| OBS03 | PASS | Parcours nominal INV01 et INV02, AUTH01 à AUTH08. Les scénarios de reprise et d’expiration restent ouverts. |
| OBS04 | PASS | SEC01 à SEC07 avec la réserve SEC08. |
| OBS05 | BLOCKED | Interactions TRI01 à TRI07 réussies. La borne côté persistance et les curseurs restent à terminer. |
| OBS06 | PASS | FON01 à FON15, qualification de l’approbation et de la complétion. |
| OBS07 | PASS | UI05 et UI06 en Chrome. |
| OBS08 | PASS | PUB01 à PUB09 sur données synthétiques. La réserve AALD reste distincte. |
| OBS09 | PASS | Journal des statuts qualifié sur les parcours indiqués. HIS05 et HIS08 restent partiels. |
| OBS10 | NOT_VERIFIED | Cotisations individuelles hors périmètre et non implémentées. |
