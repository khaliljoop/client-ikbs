# F03-B1a-2 — Recette humaine de la livraison isolée

Préparer `$work/be` et `$work/fe` selon [le guide de reproduction](ikbs-f03-b1a-2/README.md). Depuis le dépôt de la documentation, lancer le scénario d’adhésion.

```bash
bash docs/ikbs-f03-b1a-2/recette.sh "$work" membres
```

Ouvrir http://127.0.0.1:18472/login. Le lanceur annonce un fichier `fixtures.json` privé contenant les profils synthétiques. Les comptes utiles sont `reviewer`, `founder`, `admin`, `reader`, `simple`, `denied` et `writer`. Ctrl-C arrête les processus jetables et efface les identifiants. L’API de contrôle est http://127.0.0.1:18471/health.

- **Approbation** — avec reviewer, ouvrir http://127.0.0.1:18472/dash/demandes et approuver l’une des demandes synthétiques existantes avec les champs vides. Se reconnecter avec founder, choisir l’organisation créée, ouvrir ses paramètres et régler le fuseau. Depuis Mon profil, compléter sa date une fois. Une date saisie sans fuseau à l’approbation est signalée.
- **Membres** — avec admin, ouvrir http://127.0.0.1:18472/espace/A4400001/membres. Vérifier le tri en cliquant deux fois sur « Nom complet », créer une fiche avec sa date réelle, puis désactiver et réactiver. L’historique doit montrer les événements, tandis que « Fiche Historique » conserve une couverture inconnue avant tout événement.
- **Confidentialité** — reviewer et admin ont des périmètres différents. Le compte `simple` accède à Mon profil et à ses commissions. Le lecteur synthétique avec le droit délégué `members.read` peut consulter l’annuaire. Le profil sans ce droit ne doit pas y accéder. Le scénario de qualification backend fournit la fixture liée de membre simple.
- **Publication** — arrêter le scénario précédent et lancer `bash docs/ikbs-f03-b1a-2/recette.sh "$work" publication`. L’espace synthétique est http://127.0.0.1:18472/espace/A4400001/cotisations/configurations. Vérifier confirmation, date d’effet et état d’application.

Le lanceur fournit des demandes présemées. L’envoi OTP public, l’activation de compte et l’invitation par username automatique ne sont pas disponibles dans cette recette manuelle consolidée. Conserver les usernames existants pendant ces essais. La réception humaine reste à effectuer.
