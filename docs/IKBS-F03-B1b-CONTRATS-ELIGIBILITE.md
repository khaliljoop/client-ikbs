# IKBS — Contrat B1b proposé

**B1b reste BLOCKED.** Le moteur dépend de la borne financière versionnée et des commandes d’initialisation et de correction historiques, encore indisponibles. Ce document décrit le contrat à qualifier, sans endpoint ni implémentation financière.

L’entrée du service doit contenir l’occurrence publiée, sa révision, sa fenêtre, le fuseau figé et des preuves versionnées d’appartenance, de statut, de catégorie, de commission et de début financier. La comparaison doit se faire au début effectif de l’occurrence. Les sept périodicités réutilisent le calendrier backend existant.

Le résultat distingue `ELIGIBLE`, `INELIGIBLE` et `INDETERMINATE`. Il indique un motif stable, des références de preuve et, lorsque la tarification est déterminée, le mode, la devise et un montant entier en unités mineures si applicable. Une cotisation libre omet le montant. Une exclusion certaine prime sur une preuve manquante. Une défaillance systémique interrompra l’évaluation concernée.

Le contrat Web et Mobile sera publié après qualification. Aucun montant, obligation, proposition, paiement ou reçu n’est généré par la livraison actuelle. DT-R3-02 reste bloquante avant génération réelle.
