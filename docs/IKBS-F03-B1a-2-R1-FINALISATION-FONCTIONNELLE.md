# IKBS — F03-B1a-2-R1 · Finalisation fonctionnelle isolée

**Verdict global · BLOCKED.** Les parcours principaux sont livrés dans les patches. Les limites restantes touchent la fusion avec une identité préexistante, la qualification de certaines courses et la pagination bornée côté persistance. La mise en service permanente attend une autorisation distincte.

## Référence

Les deux dépôts sont sur `master`. Le backend est à `967e50bec200065847cdde7072cbf99d9d69ff60` et le frontend à `eeaac15e770ae2d7ddcc758c5e076d20582e325d`. REF copie l’arbre de travail effectif F03-B1a-1-INT, y compris ses modifications non committées. Les fichiers .env et la documentation ont été exclus de cette copie. A applique les patches B1a-2 d’empreinte vérifiée. B ajoute les changements R1. Les deux chemins d’application et d’inversion sont consignés dans les preuves.

Outils utilisés, Node 24.18.0, TypeScript 5.9.3, Vitest 4.1.11, Next.js 16.3.5. Les lockfiles continuent de porter SHA-256 backend `fc8103266ad17ab0bd02cc9a4856e7102f9d189f07761492e80b9298d2da313f` et frontend `fd2378b448379429adc3de6b542032a6c664056578635eb76ed93a069576cbdd`.

## Changements

- **Services.** Next.js permanent répond HTTP 200. La sonde de santé Fastify permanente et celle du moteur Docker expirent. Les écoutes sont présentes. Aucun service permanent n’a été redémarré.
- **Identité et invitation.** Le Fastify configuré avec Firebase génère et réserve globalement le username dans la transaction de création du membre. L’invitation reprend l’alias réservé et l’écrit dans la capture de l’e-mail. Chrome a vérifié l’activation, la connexion par username en majuscules puis par e-mail, et l’identité obtenue. Les identités préexistantes suivent les gardes historiques. La fusion d’un alias anticipé avec une autre identité reste ouverte.
- **Fondateur.** La date seule est acceptée, conservée hors de la preuve validée et confirmée après configuration du fuseau. Le test Firestore couvre aussi une journée supprimée, sa correction et la conservation de la déclaration originale. La preuve de statut actif reste distincte.
- **Ergonomie.** Les sept registres proposent des tris serveur sur des clés admises. Le tri précède le découpage de la page. Certaines lectures historiques chargent encore le périmètre du registre côté serveur avant tri. Les bornes de lecture Firestore et les curseurs liés aux filtres et au tri restent à qualifier.
- **Confidentialité.** Le droit opérationnel de choisir un membre dans une commission ou une configuration n’ouvre plus l’annuaire. Les sélecteurs utilisent une projection minimale et vérifiée par Fastify. Le membre simple garde ses accès personnels et les droits explicitement délégués restent appliqués.
- **Historique.** Les tests couvrent la première transition d’une fiche héritée, l’ordre de plusieurs transitions de même instant, les frontières déclarées, la perte d’habilitation avant la transaction et les protections concurrentes existantes. Une photographie de lecture transactionnelle du journal et une preuve de révocation au milieu de toutes les opérations restent à qualifier.
- **Publication.** Les tests isolés rejouent les scénarios de la mutation, le double clic, l’échec GET, la relance GET seule et la réponse 201 perdue. Le cas permanent AALD demeure distinct et INT25 conserve son verdict historique.

## Contrôles et livraison

Les commandes, résultats et limites figurent dans la [matrice](IKBS-F03-B1a-2-R1-MATRICE-QUALIFICATION.md) et la [traçabilité](IKBS-F03-B1a-2-R1-TRACABILITE-TESTS.md). Les dépendances DT-R3-01 et DT-R3-02 restent suivies. Aucune obligation financière n’a été générée.

- [Diagnostic des services](IKBS-F03-B1a-2-R1-DIAGNOSTIC-SERVICES.md)
- [Contrats Web et Mobile](IKBS-F03-B1a-2-R1-CONTRATS-API-WEB-MOBILE.md)
- [Identité et invitation](IKBS-F03-B1a-2-R1-IDENTITE-USERNAME-INVITATION.md) et [déclaration d’adhésion](IKBS-F03-B1a-2-R1-DECLARATION-ADHESION.md)
- [Recette humaine](IKBS-F03-B1a-2-R1-RECETTE-HUMAINE.md) et [intégration proposée](IKBS-F03-B1a-2-R1-PLAN-INTEGRATION.md)
- [Reproduction, manifestes et traces](ikbs-f03-b1a-2-r1/README.md)

Aucune migration, intervention Flutter, intégration permanente ou modification d’AALD. La mise à disposition de cette livraison isolée est soumise à réception humaine.
