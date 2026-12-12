# F03-B1a-2-R1 — Déclaration de date d’adhésion

| Date | Fuseau | Résultat |
| --- | --- | --- |
| Absente | Absent | Approbation et informations initiales inconnues. |
| Absente | Valide | Approbation et création du calendrier. Date inconnue. |
| ISO valide | Absent | Approbation et déclaration en attente. `joinedOn` reste null. |
| ISO valide | Valide | Approbation après vérification de la journée civile et de la borne de date. |

Le backend rejette une valeur fournie et mal formée. Le document membre conserve la déclaration séparément de la preuve historique. Il enregistre la date civile, la provenance FOUNDER_APPROVAL, l’auteur, l’instant, la version et un éventuel motif de correction. L’historique interne des déclarations conserve la valeur initiale et les corrections autorisées. Une limite de 25 entrées borne les écritures du document.

Après configuration du fuseau, le fondateur habilité soumet la version courante depuis Mon profil. La validation applique de nouveau les contrôles calendaires de Fastify. Une date future ou une journée inexistante conserve la déclaration et retourne CORRECTION_REQUIRED. Le calendrier déjà configuré reste valide. Une correction autorisée produit une nouvelle entrée avant validation. Une date validée est ensuite protégée contre une nouvelle complétion.

Le DTO personnel n’expose ni l’auteur initial ni les entrées d’audit. Le journal des statuts conserve l’activation effectivement prouvée à la création. Aucun calcul de cotisations individuelles n’est effectué. La date validée demeure une date civile.
