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
