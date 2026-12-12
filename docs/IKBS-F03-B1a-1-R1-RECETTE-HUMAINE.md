# F03-B1a-1-R1 — Recette humaine Chrome

## Démarrage

Appliquer les deux patches uniquement aux copies décrites dans le [guide de reproduction](ikbs-f03-b1a-1-r1/README.md). Depuis la copie frontend, exécuter

```bash
IKBS_TEST_BACKEND=/chemin/vers/copie-backend bash tests/member-admission-browser/run.sh --manual
```

Le lanceur annonce le chemin du fichier privé `fixtures.json`. Les comptes synthétiques sont `reviewer`, `founder`, `admin`, `reader` et `denied`. Le frontend est à http://127.0.0.1:18472/login. Le contrôle de santé Fastify est à http://127.0.0.1:18471/health. Ctrl-C arrête les processus du lanceur et retire le fichier d’identifiants.

## Parcours à recevoir

1. Avec `admin`, ouvrir http://127.0.0.1:18472/espace/A4400001/membres. Créer une fiche avec la date 2024-02-29. Vérifier la date affichée, modifier le nom et relire la fiche. Ouvrir « Fiche Historique » et vérifier « Non renseignée ». Essayer une date très future et vérifier la conservation de la saisie.
2. Ouvrir http://127.0.0.1:18472/espace/A4400003/membres. Tenter la création et vérifier le message de calendrier et le lien vers les paramètres. Rejouer une consultation avec `reader` puis vérifier les contrôles d’écriture avec `denied`.
3. Avec `reviewer`, ouvrir http://127.0.0.1:18472/dash/demandes, référence `DEM-2026-900001`. Dans l’approbation, constater que les champs sont vides, saisir 2024-02-29 et Africa/Dakar, puis confirmer. Vérifier qu’une seule approbation est enregistrée. Reconnecter `founder` et consulter la fiche et les paramètres de l’organisation « Fondation synthétique ».
4. Répéter sur une largeur mobile. Vérifier les formulaires publics, le changement de contexte d’organisation et les contrôles de catégories et de commissions.

La recette automatisée couvre une partie de ces étapes. La réception humaine reste à renseigner indépendamment.
