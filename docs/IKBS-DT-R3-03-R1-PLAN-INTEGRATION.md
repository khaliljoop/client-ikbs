# DT-R3-03-R1 — Plan d’intégration

La réception humaine de F03-B1a-1-R2 H01–H11 est acquise. Une autorisation distincte est requise pour intervenir sur les services permanents ou intégrer des patches.

1. Vérifier la base backend, l’empreinte du patch DT-R3-03-R1, les deux empreintes R2 et leur compatibilité sur une copie. Préserver toute modification préexistante et sauvegarder les sources ciblées.
2. Appliquer la correction durable dans la fenêtre autorisée. Pour une intégration coordonnée avec R2, appliquer d’abord DT-R3-03-R1, puis le patch backend R2, puis préparer le frontend R2. Vérifier les consommateurs selon le plan F03-B1a-1-INT.
3. Avant toute recréation, vérifier la fusion Compose avec le shell et les fichiers utilisés pour cette intervention. Extraire uniquement les deux valeurs, les destinations d’émulateurs et les ports utiles. Exiger `0/0` et le projet `demo-ikbs-l1a` avec les deux destinations locales attendues. Confirmer qu’aucune activation explicite en shell ou env d’interpolation ne prévaut. Conserver la surcharge temporaire de sûreté si une étape intermédiaire utilise les anciens fichiers.
4. Dans la fenêtre autorisée, recréer uniquement l’API, en conservant volumes et émulateurs. Vérifier le nouveau conteneur via inspection ciblée et contrôle de santé. La fusion Compose seule ne suffit pas. Confirmer `0/0` dans le processus actif et l’absence de message d’initialisation.
5. Avant réouverture, vérifier les lectures non mutantes, la compatibilité du Web et les contrôles après déploiement autorisés. Pour fermer DT-R3-03, vérifier un démarrage permanent avec les fichiers corrigés et sans la surcharge d’urgence, en conservant les garde-fous de la fenêtre INT.
6. En cas de rollback, arrêter la réouverture, inverser les patches sur les versions correspondantes ou restaurer les fichiers sauvegardés. Avec l’ancien Compose, rétablir l’override de sûreté `0/0` avant recréation et contrôler les valeurs effectives. Revenir aux deux contrats R2 ensemble si nécessaire. La restauration des sources ne modifie pas les données ou invitations déjà persistées.

La fermeture de la dette dépend de la preuve permanente après intégration. Aucun redémarrage permanent n’est exécuté pendant R1.
