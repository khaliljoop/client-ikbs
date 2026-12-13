# IKBS — Activation sans e-mail

Le profil DEV utilise `FIRESTORE_PASSWORD`. Cette livraison qualifie la création du username du nouveau fondateur, son inclusion dans l’e-mail d’approbation et le lien d’activation. Un compte déjà activé conserve son mot de passe. Une identité préexistante et vérifiée conserve son alias. Aucun rapprochement sur un e-mail fourni sans vérification n’est effectué.

**État de l’activation sans e-mail · BLOCKED.** Le pipeline actuel de vérification et de récupération utilise encore une adresse vérifiée. Autoriser un compte sans e-mail implique un contrat d’identité et de session restreinte dédié. Le secret temporaire devra être généré par Fastify, conservé sous forme d’empreinte, présenté une seule fois, expirer, être remplacé avant tout accès métier et être révoqué lors d’une nouvelle génération. REST doit contrôler l’habilitation récente de l’administrateur et préserver les identités multi-organisation. Aucun endpoint de génération temporaire n’est exposé dans cette livraison.

Le profil personnel peut modifier ses coordonnées locales autorisées, téléphone et adresse. Le parcours de vérification d’un nouvel e-mail, le changement de mot de passe en session et le stockage de photo restent ouverts.
