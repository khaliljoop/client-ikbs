# Transition vers B1a-2 — Journal des statuts

B1a-1 livre un patch isolé. Le module expose `Member.admission` et les repositories le restituent avec la fiche. Dans le patch, une nouvelle création manuelle possède une déclaration civile, un fuseau métier de saisie, un auteur serveur, un instant d’enregistrement et une version initiale 1. Une fiche historique sans preuve se lit avec une adhésion inconnue. Les modifications ordinaires de la fiche et les changements de statut ne constituent pas des corrections d’adhésion.

Le modèle d’adhésion n’apporte aucune couverture de statut. Le journal, sa projection d’intervalles et leur tête versionnée demeurent à construire. Réutiliser le calendrier, l’horloge et les unités de travail d’autorisation existants. L’instant exact d’une adhésion civile demeure inconnu. Conserver séparément la date déclarée, le fuseau utilisé par la validation et la provenance auditée. Une conversion conventionnelle future devra rester identifiable comme telle.

B1a-2 devra établir le périmètre couvert, les dates effectives et l’ordre d’écriture, avec atomicité fiche/journal/projection. Les transitions courantes suivent B0-ARB02. Toute initialisation ou correction ancienne requiert sa propre autorisation et sa propre preuve. Le contrat du fondateur et l’adaptation des clients restent à recevoir avant intégration permanente de B1a-1.

## Mise à jour R1

Le patch consolidé ajoute la déclaration du fondateur issue de la revue administrative et initialise le fuseau par le service de paramètres dans la transaction d’approbation. Le consommateur historique interne peut distinguer `Member.admissionEvidence` entre DECLARED, MISSING et INVALID. Le détail public conserve `joinedOn: null` en l’absence de déclaration exploitable. Une preuve malformée doit rester visible au futur résolveur comme anomalie. La déclaration civile ne fournit toujours aucune couverture de statut. La recette TMP06 a isolé un jour sauté et un minuit répété. Le traitement métier du jour sauté reste à recevoir avant intégration.

## Mise à jour R2

Le socle distingue désormais une journée civile entièrement sautée d’une journée existante dont le minuit est répété ou absent. Une déclaration acceptée garde sa précision CIVIL_DATE, le fuseau métier et la provenance. Le futur journal devra conserver une représentation distincte des instants effectivement attestés et des conversions conventionnelles. Les fenêtres de publication continuent à exiger leurs bornes UTC selon A3b.

## Transition après intégration coordonnée

La prochaine demande d’autorisation doit associer le journal des transitions côté Fastify et sa consultation côté Next.js sur la fiche membre. Le backend fournit les dates effectives, la couverture, les références et la pagination sous les habilitations existantes ou explicitement approuvées. Le Web présente le résultat de Fastify. Une fiche héritée garde une couverture inconnue jusqu’à preuve et opération autorisée.

Trajectoire vers la première interface réelle de cotisations individuelles. B1a-2 fournit la preuve des transitions. Le cycle de suspension B1a-3, les initialisations et corrections autorisées, puis B1b doivent fournir les preuves historiques nécessaires à un résolveur. B1c définit les dettes et contributions facultatives, la clé d’unicité et les DTO de lecture. B2a consomme ces DTO de liste, résumé et détail. Une démonstration peut utiliser des obligations synthétiques sur émulateur dès que B1c et les accès de consultation sont prêts. L’alimentation réelle dépend du moteur B1d et de sa qualification B1e, notamment le traitement préalable de DT-R3-02. Aucun écran financier provisoire n’est ajouté pendant INT.
