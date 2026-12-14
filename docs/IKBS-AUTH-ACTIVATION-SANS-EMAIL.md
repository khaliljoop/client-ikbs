# IKBS — Activation sans e-mail

Le profil DEV utilise `FIRESTORE_PASSWORD`. Cette livraison qualifie la création du username du nouveau fondateur, son inclusion dans l’e-mail d’approbation et le lien d’activation. Un compte déjà activé conserve son mot de passe. Une identité préexistante et vérifiée conserve son alias. Aucun rapprochement sur un e-mail fourni sans vérification n’est effectué.

**Activation sans e-mail intégrée dans DEV.** La recette synthétique HTTP et Chrome a validé la génération du secret, la session restreinte et le renouvellement après changement. La réception opérateur reste ouverte.

Le profil personnel permet de modifier téléphone, adresse et mot de passe. L’adresse de connexion est ajoutée ou modifiée via un code de vérification. Le stockage de photo est encore ouvert.

## Contrat livré en DEV

La fiche active expose l’état du compte aux titulaires de roles.assign et members.write. Pour générer un secret, l’opérateur ressaisit son mot de passe. Fastify vérifie cette preuve, applique les limiteurs existants et revalide le RBAC dans l’unité de travail qui crée l’identité et l’appartenance. Le username doit être réservé à la fiche. Une identité globale déjà activée, liée différemment ou disposant d’autres appartenances ne peut pas être prise en charge par cette opération locale.

Le secret aléatoire de 192 bits est renvoyé une seule fois avec Cache-Control no-store. La persistance conserve uniquement l’empreinte scrypt salée et l’expiration. IKBS_TEMPORARY_PASSWORD_MINUTES fixe la durée, 30 minutes par défaut et entre 5 et 120 minutes. La régénération remplace l’empreinte et change l’époque de l’identité. Le délai historique de renvoi de 60 secondes borne aussi les demandes répétées de génération. L’identité ne reçoit aucune adresse e-mail fictive.

La première connexion par username donne une session restreinte. Les routes privées Fastify répondent 403 PASSWORD_CHANGE_REQUIRED et le profil ne contient aucun espace ni octroi. La page /activation-compte utilise POST /api/v1/auth/password/temporary pour choisir un mot de passe définitif, invalider le précédent secret et obtenir un nouveau cookie. Le formulaire n’envoie aucun mot de passe dans l’URL, même en cas de soumission native.

Pour une session complète Firestore Password, Mon profil utilise POST /api/v1/auth/password/change. Il demande le mot de passe actuel et choisit un nouveau secret. La rotation de l’époque rend les anciennes sessions inutilisables. Le mode Firebase historique ne propose pas ce parcours.

L’adresse de connexion est vérifiée via POST /api/v1/auth/email/request puis POST /api/v1/auth/email/confirm. Le code expire après dix minutes. La confirmation remplace l’alias et renouvelle la session dans le même compte. La recette qualifie le transport synthétique. Aucun e-mail réel envoyé.

La section **Accès numérique** de la fiche administrative regroupe les actions existantes. Voir [Activation et récupération](IKBS-AUTH-RECUPERATION-COMPTE.md) pour les cas des anciennes fiches et des identités actives ou multi-organisations.

## RF01 — Capacités dans Accès numérique

Fastify expose `canInvite`, `canIssueTemporary`, `invitationPending`, `recovery` et un motif générique via le GET administratif de compte. Un contact organisationnel seul laisse disponibles l’invitation et le secret temporaire. Une identité déjà préparée pour l’activation par e-mail conserve ce canal et la vérification de possession de la boîte. Lorsqu’un mot de passe permanent existe, l’invitation initiale et le secret temporaire sont indisponibles. Le titulaire utilise la récupération par e-mail lorsqu’un canal est associé. Une habilitation locale ne donne aucun droit de récupération assistée de l’identité globale. Voir [la matrice RF01](IKBS-F03-B1a3-B1b-RECEPTION.md#rf01--réception-dev-et-qualification-finale).

RF02 a vérifié sur Firestore Emulator qu’un abandon après préparation transactionnelle du secret suivi d’une révocation avant reprise empêche la délivrance. Le refus ne crée ni identité, ni credential, ni octroi et conserve la réservation et les affiliations initiales.

## RF03 · Politique et durées

Fastify impose 8 à 128 caractères pour les nouveaux mots de passe personnels et écarte les valeurs d’une petite liste locale de mots de passe courants et les répétitions évidentes. La casse reste significative. Les empreintes existantes restent inchangées. L’exigence métier de huit caractères laisse un risque résiduel en facteur unique. Le référentiel NIST exige 15 caractères en facteur unique. [Exigences de longueur NIST](https://pages.nist.gov/800-63-4-Implementation-Resources/faqs/index.html).

Les nouveaux secrets temporaires comportent deux lettres minuscules et six chiffres générés cryptographiquement. Ils expirent après 24 heures et sont consommés atomiquement avec l’ouverture de la première session. La session restreinte expire après 30 minutes, indépendamment de la durée restante du secret. Les contrôles d’identité, d’origine et de débit existants restent en place. Le faible espace des secrets courts rend le limiteur et la conservation de leur confidentialité indispensables. La durée des sessions normales et des invitations suit les contrats existants.

La récupération administrative d’une identité active reste BLOCKED faute de preuve de titularité indépendante approuvée. L’activation initiale et la récupération personnelle via le canal e-mail restent séparées.

### RF04-AUTH-FIX

Dans **Accès numérique**, la génération et le renouvellement affichent un spinner jusqu’à la réponse Fastify. Une erreur permet de reprendre manuellement la saisie. Une réponse tardive à une ancienne requête `/auth/me` peut encore refuser l’ancienne session, sans effacer le cookie renouvelé d’une session en cours.

Le parcours `/login` puis `/activation-compte` vérifie la session avec Fastify et affiche son échéance. Le secret de huit caractères est utilisable une fois dans les 24 h. La session restreinte dure 30 min à partir de la première connexion et le remplacement réussi ouvre une nouvelle session. La connexion publique conserve un message commun pour un secret incorrect, expiré ou consommé. Les messages d’activation distinguent une session absente, expirée ou révoquée et une indisponibilité technique. [Recette RF04-AUTH-FIX](IKBS-F03-B1a3-B1b-RECEPTION.md#rf04-auth-fix--génération-et-session-dactivation)

### RF04-AUTH-FIX-R1

OBS31 est définitivement reçue. OBS32 reste FAIL en réception humaine DEV. La séquence candidate des journaux place deux refus du profil après un login 200. Le code des refus, l’origine Chrome et la présence du cookie doivent être corrélés avec le responsable. Les sondes DEV confirment que le 401 n’efface plus le cookie. [Diagnostic et recette assistée R1](IKBS-F03-B1a3-B1b-RECEPTION.md#rf04-auth-fix-r1--réception-g10-et-diagnostic-dev)
