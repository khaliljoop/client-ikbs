# F03-B1a-1-R2 — Recette humaine Chrome

Reconstituer les copies `$run/be` et `$run/fe` dans un répertoire temporaire à partir des patches consolidés, selon le [guide](ikbs-f03-b1a-1-r2/README.md). Depuis la copie frontend, lancer

```bash
IKBS_TEST_BACKEND="$run/be" bash tests/member-admission-browser/run.sh --manual
```

Ouvrir http://127.0.0.1:18472/login. Contrôler Fastify à http://127.0.0.1:18471/health. Le lanceur indique le fichier privé `fixtures.json` contenant les profils `admin`, `reader`, `denied`, `writer`, `reviewer` et `founder`. Arrêter avec Ctrl-C. Le lanceur ferme ses propres processus et efface le fichier d’identifiants.

| Parcours | Attendu | Verdict humain | Observation |
|---|---|---|---|
| Connexion admin et espace A4400001, Membres | Création manuelle et détail du membre, date civile affichée après relecture | | |
| Date future puis correction | Refus Fastify, saisies conservées, succès après correction | | |
| Fiche Historique puis édition | « Non renseignée » avant et après édition | | |
| Membre créé puis édition personnelle | Date inchangée et champ absent du formulaire d’édition | | |
| A4400003 sans calendrier, admin puis writer | Message explicite. Lien des paramètres pour admin seulement | | |
| A4400004 / Pacific/Apia, 2011-12-30 | Date refusée sans création | | |
| Lecteur et accès à une autre organisation | Consultation autorisée dans son organisation, création et accès hors périmètre refusés | | |
| Revue de DEM-2026-900001, date 2020-11-01 et America/Havana | Approbation valide malgré minuit répété. Relecture du fuseau et de la fiche avec founder | | |
| Ouvrir DEM-2026-900002 ensuite | Valeurs vides, aucune saisie reprise de la première demande | | |
| Largeur mobile | Interface Web lisible et utilisable | | |
| Scénarios automatisés de panne GET | Rejouer le lanceur `--chrome`, preuve que le POST et le PATCH d’approbation ne sont pas répétés | | |

L’affichage responsive qualifie le Web dans Chrome. La compatibilité du contrat API se lit dans l’inventaire et les contrats, indépendamment de la future exécution d’une application Flutter native.
