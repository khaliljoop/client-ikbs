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
