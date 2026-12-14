# IKBS — Dates d’adhésion et de début des cotisations

L’approbation d’un fondateur distingue la date civile d’adhésion, sa déclaration en attente et l’instant serveur de création. Le contrat d’approbation accepte les deux champs facultatifs `founderJoinedOn` et `organizationTimeZone`. Une date seule reste une déclaration à valider après configuration du fuseau.

Le nouveau contrat pour les fiches manuelles reste à implémenter. Il doit conserver trois informations indépendantes : `joinedOn` facultatif, `createdAt` immuable et une borne civile financière obligatoire avant prise en compte. Cette borne doit porter le fuseau, l’auteur, la provenance, l’instant d’enregistrement et une version. Une valeur passée ne crée aucune dette historique. Sans calendrier, elle reste indéterminée, et les fiches anciennes gardent leur état de borne manquante. La complétion doit rester auditée et protégée par version.

**État** — Le contrat de complétion et de correction de la borne financière, le formulaire simplifié et la régularisation des anciennes fiches ne sont pas encore disponibles en DEV.

### Contrats livrés le 13 décembre

La création manuelle demande contributionStartDate. joinedOn reste facultatif. Le préremplissage vient de /organizations/:id/members/creation-defaults. Sans fuseau, le serveur conserve uniquement la date civile déclarée avec timeZone à null. La régularisation individuelle utilise un aperçu puis une écriture sous garde de version et de fuseau. Elle conserve la déclaration d’origine lors de la validation d’une date en attente. L’initialisation historique, la régularisation groupée et les corrections d’une date validée restent ouvertes.

AT03 peut compléter ou rectifier une preuve d’adhésion sans changer la date financière ni l’instant d’enregistrement. La correction est projetée par Fastify dans B1b et consultable dans le journal dédié. La fiche courante et le fait original sont conservés. Une date qui contredit la borne financière est refusée.

### RF04-AUTH-FIX-R1 · OBS33 clôturée

**Informations générales → Début des cotisations** affiche `contributionStart.date` issu du DTO Fastify. Cette date correspond au champ `contributionStartDate` déclaré dans le parcours d’écriture. Next.js en formate l’affichage. B1b applique la date avec son fuseau validé comme borne minimale d’éligibilité financière. Une occurrence antérieure est exclue. Une date absente ou un fuseau non validé laisse le résultat indéterminé.
