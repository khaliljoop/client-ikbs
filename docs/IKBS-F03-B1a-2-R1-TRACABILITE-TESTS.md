# F03-B1a-2-R1 — Traçabilité des tests

Les fichiers [tests-backend.tsv](ikbs-f03-b1a-2-r1/tests-backend.tsv) et [tests-frontend.tsv](ikbs-f03-b1a-2-r1/tests-frontend.tsv) séparent la découverte statique de l’exécution. Les [fichiers Node](ikbs-f03-b1a-2-r1/tests-frontend-fichiers.txt) listent le périmètre de découverte frontend. Les relevés utilisent les noms de tests et leurs statuts, sans données de session.

| Référence | Backend mémoire | Firestore Emulator | Frontend Node |
| --- | --- | --- | --- |
| REF | 307 réussis, 23 ignorés | Référence précédente et comparaison CLI ciblée, sans nouvelle suite complète REF. | 31 réussis, 1 ignoré |
| A | 307 réussis, 23 ignorés | B1a-2 avait obtenu 367 réussis et 1 échec. Le scénario CLI ciblé a de nouveau échoué avec la même signature. | 31 réussis, 1 ignoré |
| B | 309 réussis, 23 ignorés | 370 réussis, 1 échec, aucun ignoré. | 31 réussis, 1 ignoré |

Les deux tests unitaires ajoutés couvrent la normalisation et les bornes du username ainsi que le tri, la stabilité et les valeurs absentes. Le test Firestore ajouté couvre la concurrence globale sur l’alias, la protection du propriétaire, sa non-résolution avant rattachement et le rollback. La suite mémoire exclut les fichiers Firebase selon son profil historique. Les trois nouveaux tests apparaissent dans la suite Firestore.

Les scénarios HTTP modifiés vérifient l’approbation date seule, l’état en attente, une journée civile inexistante puis corrigée, le conflit de version et la provenance. La suite membres couvre le droit distinct des sélecteurs, la perte d’habilitation avant une transition, les projections et l’ordre des événements. La suite des types vérifie le tri avant pagination. Les scénarios Chrome étendent la recette existante à l’activation et aux deux modes de connexion, ainsi qu’aux contrôles visuels et au tri. La comparaison de 330 noms de tests entre REF et A est identique. B conserve ces 330 entrées et ajoute deux tests mémoire. Aucun cas nommé n’est supprimé ou renommé dans cette comparaison.

## Contrôles techniques

- Backend, `tsc --noEmit -p tsconfig.json`, `tsc --noEmit -p tsconfig.test.json`, `eslint src tests` et `npm run build` réussis sur B.
- Frontend, `tsc --noEmit`, `node --test tests/*.test.mjs` et `next build --webpack` réussis après correction du chemin d’import de type dans les tests Node. ESLint global conserve les trois erreurs déjà présentes en A dans data-table-demo, organisations et OrganizationManagement.
- Échecs intermédiaires conservés dans le relevé de qualification. Le premier backend attendait l’ancienne projection HTTP après ajout du username à la création. Le contrat de test vérifie maintenant explicitement sa présence au bon endroit et son absence dans la projection d’annuaire. La première suite Node R1 échouait sur des imports de types compilés sans alias Next.js. La correction utilise des imports relatifs pour ces modules.
- DT-R3-01 reste visible sous `qualifies the dedicated migration command with process inspection`. REF, A et B ont donné le même refus sur ce scénario, en exécution séparée pour REF et A. La signature est `Calendar migration refused: Invalid configuration, target or operation.`. DT-R3-02 reste ouverte et bloque toute génération réelle, indépendamment du résultat d’un rejeu.

Les [codes de sortie](ikbs-f03-b1a-2-r1/resultats.tsv), les [contrôles Chrome](ikbs-f03-b1a-2-r1/chrome-controles.txt) et les captures synthétiques sont livrés avec les manifestes. Le premier test visuel vérifiait uniquement les labels englobants. Le formulaire de fonction associe son label au champ par identifiant. Le rejeu vérifie la propriété native `labels` et confirme les trois formulaires.

Le mode `qualifier` a été exécuté depuis le dépôt documentaire avec les patches consolidés. Les deux scénarios ont terminé avec un code 0. La fermeture des ports jetables et la suppression des identifiants et captures d’invitation ont été vérifiées.
