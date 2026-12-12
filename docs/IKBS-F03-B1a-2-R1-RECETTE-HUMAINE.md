# F03-B1a-2-R1 — Recette humaine isolée

Depuis le dépôt de cette documentation, lancer un scénario à la fois. Le script vérifie les empreintes, prépare une copie, applique les patches consolidés et démarre des services jetables. Il utilise les outils locaux déjà installés.

```sh
bash docs/ikbs-f03-b1a-2-r1/recette.sh membres
bash docs/ikbs-f03-b1a-2-r1/recette.sh publication
```

Ouvrir http://127.0.0.1:18472/login. Le lanceur affiche le chemin de `fixtures.json` (mode 0600). Les messages d’invitation de la recette membres sont capturés dans des fichiers `mail-*.json` (mode 0600) du même dossier. Les ouvrir localement pour utiliser le lien d’activation. Ctrl-C ferme le scénario, supprime les fichiers d’identifiants et les captures d’invitations, puis libère les ports jetables. Le rapport de santé est disponible sur http://127.0.0.1:18471/health.

| Parcours | URL et profil synthétique | Résultat attendu |
| --- | --- | --- |
| H01 | http://127.0.0.1:18472/proposer-organisation, anonyme | Libellés et champs requis cohérents, validation de saisie. Les demandes d’approbation sont présemées. L’OTP public reste hors capture de ce lanceur. |
| H02, H03 | http://127.0.0.1:18472/dash/demandes, reviewer | Approuver DEM-2026-900002 sans informations, puis DEM-2026-900003 avec date seule. |
| H04 | Profil founder, sélectionner l’organisation créée depuis http://127.0.0.1:18472/espaces | Dans les paramètres, choisir le fuseau. Dans Mon profil, vérifier puis valider la déclaration. |
| H05, H06 | http://127.0.0.1:18472/espace/A4400001/membres, admin | Créer deux fiches de mêmes prénom et nom avec des e-mails synthétiques distincts. La réponse affiche deux aliases distincts. |
| H07, H08 | Détail du nouveau membre, admin | Inviter, lire la capture d’e-mail, définir le mot de passe par le lien. Tester les deux identifiants à la connexion et une déconnexion. |
| H09, H10 | http://127.0.0.1:18472/espace/A4400001/membres/me puis /membres, simple et reader | Le membre simple consulte sa fiche, ses commissions et fonctions. Le lecteur explicitement habilité accède à l’annuaire. |
| H11 | /dash/demandes, /espace/A4400001/membres, /membres/categories, /commissions, /commissions/fonctions, /cotisations/types, /cotisations/configurations | Depuis l’espace A4400001, activer les en-têtes de tri au clavier et vérifier l’inversion, les filtres et le retour à la première page. |
| H12 | http://127.0.0.1:18472/dash/fonctions, reviewer, puis http://127.0.0.1:18472/espace/A4400001/commissions/fonctions, admin | Créer deux fonctions, activer une seule fonction dans l’organisation et comparer libellés et icônes. |
| H13, H14 | http://127.0.0.1:18472/espace/A4400001/membres, admin | Désactiver et réactiver une fiche nouvelle. Comparer son journal à celui de la fiche héritée. |
| H15, H16 | http://127.0.0.1:18472/espace/A4400001/cotisations/configurations en scénario publication | Vérifier le message de succès, la date, l’état et les refus. Le mode qualifier couvre également les incidents GET et de transport. |
| H17 | Scénarios précédents | Vérifier la navigation et les actions sur ordinateur et mobile. |

Les rôles synthétiques et les échecs simulés restent cantonnés aux lanceurs jetables. La recette humaine demeure à réaliser. Une mutation d’AALD est hors périmètre de ce lanceur.
