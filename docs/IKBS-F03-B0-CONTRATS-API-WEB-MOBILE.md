# IKBS F03-B0 — Contrats API Web et Mobile proposés

## Conventions communes

Préfixe `/api/v1/organizations/{organizationId}`. Tous les identifiants de ressources sont des UUID métier. Dates civiles ISO YYYY-MM-DD, instants RFC 3339 UTC, fuseau IANA, montants entiers sûrs en unités mineures avec devise ISO. Pagination par curseur opaque, lié à l’organisation, à l’ordre et à l’empreinte des filtres, limite par défaut 25 et maximum proposé 100. Tri stable avec UUID de départage. Rejeter curseur incompatible ou expiré et paramètres inconnus. Représenter les tableaux vides explicitement. Les volumes maximaux définitifs relèvent de B1e.

Permissions proposées `contributions.obligations.read`, `contributions.generation.preview`, `contributions.generation.execute`, `contributions.generation.catchup`, `contributions.generation.anomalies.read`, `contributions.eligibility.correct`. Vérifier leur inscription au modèle d’autorisation existant avant tout octroi. Pas d’attribution automatique. Les routes personnelles futures déduisent le membre d’un lien identité/appartenance/fiche vérifié par Fastify. Elles ne révèlent pas les autres dossiers. Lecture archive sous droit existant et droit financier. Autorité système bornée, hors des sessions humaines. Réautoriser les mutations dans l’unité de travail.

## Consultation

| Méthode et route relative | Entrée | Réponse |
|---|---|---|
| GET /members/{memberId}/contributions/summary | Intervalle de périodes et filtres applicables | 200 `memberId,scope,asOf,aggregatesByCurrency,capabilities`. |
| GET /members/{memberId}/contributions/obligations | Filtres, curseur, limite | 200 `items,nextCursor`. Ligne avec id, type/configuration, libellés, occurrence, période, échéance, état métier et montant. |
| GET /members/{memberId}/contributions/obligations/{id} | UUID et vérification du couple org/membre | 200 ligne enrichie des dates nominales/effectives, version publiée, règle, fuseau et origine. Accès aux preuves détaillées sous droit distinct. |
| GET /members/{memberId}/contributions/optional | Filtres compatibles et pagination | 200 union `FIXED_OFFER`, `CATEGORY_OFFER`, `FREE_AVAILABILITY`. FREE omet le montant. |
| GET /members/{memberId}/contributions/anomalies | Code, état, dates, curseur, limite | 200 identifiant, occurrence, motif, état de résolution, référence d’exécution. Permission anomalies en sus de la lecture de la fiche concernée. |

Filtres serveur typés `typeId,configurationId,frequency,year,periodFrom,periodToExclusive,dueFrom,dueToExclusive,businessState`. La plage de période s’applique au début effectif civil figé. L’année utilise le même repère, les bornes explicites et l’année sont exclusives entre elles. Obligatoire ou facultatif est déterminé par la route. Phase C ajoute `settlementState` et historique financier. Un filtre indisponible rend 400. Les résumés associent montant et nombre obligatoires, nombre et total proposé facultatifs par devise, plus nombre de disponibilités libres. Absence de propriétés `paid, balance, overdueAmount` en B. La position calendaire éventuelle est fournie par Fastify.

Exemple de résumé (valeurs synthétiques).

```json
{"memberId":"b9145221-615b-4ba9-8e2b-532902749f3d","scope":{"year":2026},"asOf":"2026-12-11T10:00:00Z","aggregatesByCurrency":[{"currency":"XOF","mandatory":{"count":2,"amountMinor":4000},"optional":{"pricedCount":1,"proposedAmountMinor":500,"freeCount":1}}],"capabilities":{"canReadAnomalies":false}}
```

Les lignes fournissent les libellés financiers nécessaires à l’affichage. DT-A4E-02 concerne surtout les sélections hors page. Étudier `POST /members/lookup` en lecture logique, 1–100 UUID distincts, réponse minimale UUID, code, prénom/nom et statut. Même résultat pour absent et hors périmètre, vérification de l’organisation et des droits d’archives pour chaque fiche, aucune coordonnée ni identité d’authentification.

## Génération et rattrapage

Préfixe relatif `/contributions/generation`. Un aperçu est synchrone seulement si le travail borné respecte le budget de latence. Sinon renvoyer 202 et une ressource persistée consultable. Les exécutions sont asynchrones.

| Méthode et route | Demande | Résultat et droit |
|---|---|---|
| POST /previews | configurationId, mode STANDARD/CATCHUP, periodFrom/ToExclusive, liste facultative bornée de memberIds | 200 aperçu prêt ou 202, droit preview et catchup si applicable. Contient empreinte, versions, limites, compteurs, expiration et anomalies échantillonnées. |
| GET /previews/{id} | ID | 200 aperçu et état, droits de création réévalués. |
| POST /runs | previewId, confirmation explicite, en-tête Idempotency-Key | 202 avec Location de l’exécution, droits execute et catchup pour ce mode. 409 si aperçu obsolète ou clé divergente. |
| GET /runs et GET /runs/{id} | Curseur/limite pour la liste | 200 liste ou périmètre, état, compteurs et progression. Droits génération applicables et contrôle d’organisation. |
| GET /runs/{id}/results | Outcome, période, curseur/limite | 200 résultats bornés, sans détail sensible d’anomalie. |
| GET /runs/{id}/anomalies | État/code, curseur/limite | 200, droit anomalies. |
| POST /runs/{id}/resume | Version attendue, Idempotency-Key | 202, droit execute et catchup si applicable. 409 si reprise invalide. |

Exemples de DTO génération et erreur stable.

```json
{"id":"8a72dacb-ef42-4736-9120-211ab20ed1a7","status":"RUNNING","version":3,"mode":"CATCHUP","counts":{"candidates":100,"created":20,"existing":1,"ineligible":2,"anomalies":1,"failed":0}}
```

```json
{"code":"GENERATION_PREVIEW_STALE","message":"Actualisez l’aperçu avant de confirmer."}
```

États proposés QUEUED, RUNNING, PAUSED, COMPLETED, COMPLETED_WITH_ANOMALIES, FAILED. L’ID demeure accessible après fermeture du client. HTTP 400 validation, 401 session absente/invalide, 403 périmètre organisationnel ou permission refusés, 404 ressource absente dans le périmètre et détail étranger masqué, 409 version/état/idempotence, 422 demande cohérente syntaxiquement mais métier inadmissible, 429 limite avec Retry-After, 503 dépendance indisponible. Réutiliser l’enveloppe Fastify effective à l’intégration et limiter les détails aux champs autorisés. Cache privé sans stockage partagé.

## Agrégats, transport et contrats typés

Une agrégation native indexée réduit les écritures mais peut rester coûteuse et dépend des capacités de persistance, des filtres et des sommes par devise. Une projection transactionnelle par membre, devise et dimensions validées donne une lecture bornée, au prix de contention et d’amplification. Une projection asynchrone exige watermark et cohérence explicitement affichée. Recommandation B1c/B1e. Commencer par mesurer agrégations indexées bornées et projections transactionnelles sur les filtres retenus. Si matérialisation, l’incrément intervient avec l’écriture unique, rollback ensemble, et la qualification compare la projection à l’inventaire indépendant. Jamais de total dérivé de la page de liste. Les jointures de libellés sont figées ou groupées serveur.

Web actuel. Cookie `__Host-ikbs_session`, Secure, HttpOnly, SameSite=Lax, session et protections CSRF existantes. Le navigateur garde les routes relatives. Flutter peut utiliser les routes métier selon un futur profil de session validé. Qualifier gestion native des cookies, HTTPS, persistance sécurisée, CSRF, révocation et logout. Comparer ce profil à un jeton mobile dédié avec stockage OS, renouvellement et révocation. Tout changement de transport d’identité ou de session exige une mission dédiée, sans exposition des secrets de session ni des jetons dans les journaux.

Fastify doit publier les schémas route et réponse réellement utilisés. Auditer la couverture avant export OpenAPI, documenter unions discriminées, erreurs, formats, sécurité et exemples. Un OpenAPI versionné peut alimenter TypeScript et Dart avec génération reproductible et tests de divergence. Le générateur réduit la dérive de transport mais doit être qualifié sur unions et formats numériques, et ses sorties ne portent aucune règle financière. Préférer une preuve de conformité contrat + tests pour les routes sans schémas complets. B0 n’installe aucun générateur.
