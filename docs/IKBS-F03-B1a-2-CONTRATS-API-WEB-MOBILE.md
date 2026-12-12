# F03-B1a-2 — Contrats API Web et Mobile

Toutes les routes ci-dessous utilisent le préfixe `/api/v1`, la session IKBS, les gardes de périmètre et le contrôle CSRF en mutation. Les lectures privées ne sont pas conservées en cache partagé.

| Route | Contrat de la copie |
|---|---|
| PATCH /membership-requests/{id}/approve | Corps facultatif. `{}`, fuseau seul, ou date et fuseau. Un champ fourni reste validé. Une date sans fuseau retourne 400 `FOUNDER_ADMISSION_CALENDAR_REQUIRED`. Succès avec le DTO existant de demande. |
| GET /organizations/{id}/members/me | Résout la fiche depuis l’appartenance active. Renvoie le détail personnel et `canCompleteAdmission`. |
| PATCH /organizations/{id}/members/me/admission | `{"joinedOn":"2024-02-29"}`. Réservé au titulaire du droit de gestion des paramètres avec fiche fondatrice prouvée et sans déclaration. Retourne le détail. Pas de remplacement. |
| GET /organizations/{id}/members/me/commissions | Renvoie les commissions de rattachement actives et les fonctions effectives de la fiche liée, sans identification des autres membres. |
| GET /organizations/{id}/members | Droit `members.read` ou délégation de travail du registre. Tri optionnel `sort=firstName\|code\|status` et `order=asc\|desc`, appliqué par Fastify avant la pagination. |
| GET /organizations/{id}/members/{memberId} | Lecture personnelle de sa fiche ou accès au registre autorisé. Les coordonnées d’un tiers exigent toujours le droit d’écriture existant. |
| PATCH /organizations/{id}/members/{memberId}/status | Contrat F01, `expectedVersion` et `reason` facultatifs. `MEMBER_HISTORY_CONFLICT` sur version obsolète ou incohérence du dernier événement. |
| GET /organizations/{id}/members/{memberId}/status-history | `limit` 1–100 et curseur exclusif `before`. Réponse `currentStatus, version, knownFrom, items, nextBefore`. Audit complet sous `members.lifecycle`. Lecture personnelle à champs réduits. |

Le POST manuel conserve `joinedOn` obligatoire. Dans ce patch partiel, le username fourni reste obligatoire à la création manuelle. Le contrat de connexion e-mail ou alias et l’invitation existante sont conservés. L’adaptation de l’approbation remplace la règle R2 du corps obligatoire pour cette route seulement.
