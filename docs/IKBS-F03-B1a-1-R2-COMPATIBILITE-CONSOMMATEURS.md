# F03-B1a-1-R2 — Compatibilité des consommateurs

| Consommateur | Endpoint et transport | État et compatibilité | Preuve et action |
|---|---|---|---|
| Next.js, formulaire membre | POST membres Fastify via relais relatif | Actif, incompatible avant patch, compatible dans la copie R2 | `src/lib/api/members.ts` et `src/features/members/components/MemberForm.tsx`. Livrer avec Fastify. |
| Next.js, revue des demandes | PATCH approbation Fastify via relais relatif | Actif, incompatible avant patch, compatible dans la copie R2 | `src/lib/api/membership-requests.ts` et `src/features/membership-requests/RequestReview.tsx`. Livrer avec Fastify. |
| Flutter historique | Le code inspecté utilise Firebase direct pour ses parcours historiques | Historique. Aucun consommateur mobile de ces routes Fastify identifié dans `lib`. | `lib/services/firebase/firebaseservice.dart` et `collection.dart`. Aucun changement Flutter. Toute future migration de ce transport devra adopter l’API Fastify. |
| Seed membre et bootstrap | Repository interne du backend | Développement, hors contrat HTTP | `src/scripts/seed-dev.ts` crée des fixtures. Les bootstraps et invitations traitent les identités et appartenances. |
| Tests membres, approbation, invitation, catégories et commissions | Fastify via injection ou via Next.js synthétique | Test, fixtures adaptées | Fichiers de tests des patches BE et FE et commandes de reproduction. |
| Clients HTTP et collections | Recherche des deux routes et des fichiers Postman, OpenAPI et .http dans les périmètres des dépôts | Aucun autre consommateur opérationnel identifié. Utilisation externe indéterminée. | Les références de routes trouvées sont l’application Next.js, les tests et la documentation. Confirmer le parc des intégrations internes avant bascule. |
| Documentation API | DTO proposés dans les rapports existants | Documentation, contrats R2 consolidés | [Contrats communs](IKBS-F03-B1a-1-R2-CONTRATS-API-WEB-MOBILE.md). |

La recherche a porté sur les appels `createMember`, `reviewMembershipRequest`, les routes d’approbation et membres, et les références Fastify / `api/v1` du Flutter historique. L’inventaire ne couvre pas des clients externes impossibles à identifier depuis les dépôts. Le raccordement futur de Flutter ne bloque pas à lui seul l’intégration au titre de Q04. Si un client actif utilisant les anciens POST/PATCH est identifié avant bascule, le rendre compatible dans la même fenêtre ou reporter la mise en service.
