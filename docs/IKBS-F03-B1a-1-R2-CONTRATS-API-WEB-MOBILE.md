# F03-B1a-1-R2 — Contrats API Web et Mobile

Préfixe `/api/v1`. Toutes les mutations utilisent la session IKBS et le contrôle CSRF existants. Fastify résout le périmètre et réautorise dans l’unité de travail. Les dates d’adhésion sont transmises comme chaînes civiles, sans conversion en UTC côté client.

| Méthode et route | Corps | Réponse |
|---|---|---|
| POST /organizations/{id}/members | `firstName,lastName,username,email,joinedOn` obligatoires, `phone,address,gender` facultatifs selon le contrat existant. | 201, `id,code,firstName,lastName,status`. |
| GET /organizations/{id}/members/{memberId} | Aucun. | 200, champs de liste, `joinedOn: string ou null`, `personal` uniquement sous habilitation. |
| PATCH /organizations/{id}/members/{memberId} | Au moins un des champs `firstName,lastName,email,phone,address,gender`. `phone,address,gender` acceptent null. | 200, détail avec `joinedOn` préservé. |
| PATCH /membership-requests/{id}/approve | `founderJoinedOn,organizationTimeZone` obligatoires. | 200, DTO existant de demande avec statut APPROVED, `organizationId` et état d’invitation éventuel. |

Exemples synthétiques.

```json
{"firstName":"Awa","lastName":"Démo","username":"awa.demo","email":"awa@example.test","joinedOn":"2024-02-29"}
```

```json
{"id":"8e9d6d58-7fb0-425d-ac59-9bb05ad74af4","code":"MBR-2026-000001","firstName":"Awa","lastName":"Démo","status":"ACTIVE","joinedOn":"2024-02-29"}
```

```json
{"founderJoinedOn":"2024-02-29","organizationTimeZone":"Africa/Dakar"}
```

La création et le PATCH exigent les droits membres existants. La consultation suit la lecture d’organisation et les droits supplémentaires d’archives et de données personnelles. L’approbation requiert `requests.platform.review`. Une session invalide ou expirée obtient 401, une permission manquante ou une protection CSRF déclenchée 403, une ressource absente ou hors périmètre peut être masquée à 404. `INVALID_MEMBER_QUERY` et `INVALID_FOUNDER_ADMISSION` valent 400 pour corps non conforme ou fuseau invalide à l’approbation. Les codes `MEMBER_ADMISSION_DATE_INVALID`, `MEMBER_ADMISSION_DATE_FUTURE`, `ORGANIZATION_CALENDAR_UNAVAILABLE` et les conflits de demande valent 409. Le corps d’erreur reste `error,message`.

Le fournisseur SMTP et Firebase Auth interviennent après la mutation d’approbation pour l’invitation, selon le mécanisme de reprise existant. Une relance de lecture n’envoie aucune mutation. Le fuseau est initialisé dans les paramètres et la devise reste null.

Le nouveau POST membre et le PATCH d’approbation sont incompatibles avec les anciens clients qui omettent ces champs. Le Web est adapté dans le patch séparé. Le Flutter historique reste en lecture seule. Son raccordement à Fastify doit prendre en charge les champs civils, les erreurs et les sessions avant mise en service d’un consommateur mobile actif. Déployer ensemble les consommateurs compatibles et le backend après réception, en conservant les demandes en attente.

R2 confirme le DTO de création sans date d’adhésion. Le client prend l’identifiant du POST et consulte le détail via GET. Le PATCH personnel n’accepte pas de champ de date d’adhésion. Une journée civile inexistante dans le fuseau métier répond avec le code `MEMBER_ADMISSION_DATE_INVALID`, HTTP 409, comme une date grégorienne invalide. Une journée existante reste admissible si son minuit est répété ou sauté, et sa précision demeure CIVIL_DATE. Le cas futur se résout selon l’horloge serveur et le fuseau métier. Une approbation valide conserve la même réponse qu’en R1.

Exemple de réponse de création et d’erreur.

```json
{"id":"8e9d6d58-7fb0-425d-ac59-9bb05ad74af4","code":"MBR-2026-000001","firstName":"Awa","lastName":"Démo","status":"ACTIVE"}
```

```json
{"error":"MEMBER_ADMISSION_DATE_INVALID","message":"Admission date does not exist in the organization time zone"}
```

L’[inventaire R2](IKBS-F03-B1a-1-R2-COMPATIBILITE-CONSOMMATEURS.md) détaille les consommateurs effectivement identifiés.
